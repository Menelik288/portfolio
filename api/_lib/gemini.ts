import { GoogleGenAI, type Interactions } from '@google/genai'
import { z } from 'zod'

/** Tried in order: the best first, then the next when one is overloaded, out of quota or silent for longer than `wait` ms. */
const MODELS = [
  { model: 'gemini-helium', wait: 7_000 },
  { model: 'gemini-3.5-flash-lite', wait: 9_000 },
  { model: 'gemini-3.5-flash-lite', wait: 9_000 },
  { model: 'gemini-3.5-flash', wait: 25_000 },
]
/** A model that just failed is skipped for a while, so the next visitor doesn't wait for it too. */
const REST = 2 * 60_000
/** Longest silence allowed once an answer is under way. */
const STALL = 20_000
const restingUntil = new Map<string, number>()

/** Google Search is not part of Gemini's free tier, so it stays off unless the key has billing and this is set. */
export const WEB = process.env.GEMINI_WEB_SEARCH === 'on'

export type Tool = { declaration: Interactions.Tool; run: (input: unknown) => Promise<string> }

/** A function the model can call. Its input is checked against the schema before run() sees it. */
export function tool<S extends z.ZodType>(name: string, description: string, schema: S, run: (input: z.output<S>) => Promise<string>): [string, Tool] {
  const { $schema: _, ...parameters } = z.toJSONSchema(schema)
  return [name, { declaration: { type: 'function', name, description, parameters }, run: async (input) => run(schema.parse(input)) }]
}

type Handlers = {
  onText: (text: string) => void
  /** The model has used its tools and is about to continue. */
  onRound: () => void
  onStatus: (status: string) => void
  onSource: (url: string, title: string) => void
}

/** Rebuilds the model's steps from the stream. Tool calls and thought signatures must go back to the API exactly as they came. */
function collect() {
  const steps = new Map<number, Record<string, unknown>>()
  const args = new Map<number, string>()
  return {
    add(event: Interactions.InteractionSSEEvent) {
      if (event.event_type === 'step.start') steps.set(event.index, structuredClone(event.step) as Record<string, unknown>)
      if (event.event_type !== 'step.delta') return
      const step = steps.get(event.index)
      if (!step) return
      const delta = event.delta as { type: string } & Record<string, unknown>
      if (delta.type === 'arguments_delta') args.set(event.index, (args.get(event.index) ?? '') + ((delta.arguments as string) ?? ''))
      else if (delta.type === 'thought_signature') step.signature = delta.signature
      else if (delta.type === 'thought_summary') step.summary = [...((step.summary as unknown[]) ?? []), delta.content]
      else if (delta.type === 'text') {
        const content = (step.content ??= []) as { type: string; text: string }[]
        const last = content.at(-1)
        if (last?.type === 'text') last.text += delta.text as string
        else content.push({ type: 'text', text: delta.text as string })
      } else if (delta.type === step.type) {
        // Built-in tools send their arguments, result and signature whole
        const { type: _, ...rest } = delta
        Object.assign(step, rest)
      }
    },
    /** Throws if a call's arguments are not complete JSON. */
    finish() {
      for (const [index, text] of args) if (text) steps.get(index)!.arguments = JSON.parse(text)
      return [...steps].sort(([a], [b]) => a - b).map(([, step]) => step) as unknown as Interactions.Step[]
    },
  }
}

const problem = (e: unknown) => {
  const { status, body, code, message } = (e ?? {}) as { status?: number; body?: unknown; code?: unknown; message?: string }
  return { status, detail: [status, code, typeof body === 'string' && body ? body.replace(/\s+/g, ' ').slice(0, 600) : message].filter(Boolean).join(' ') }
}

/** Google says how long a used-up quota lasts, e.g. "Please retry in 22h28m59s". */
function restFor(detail: string) {
  const [, h, m, sec] = /retry in (?:(\d+)h)?(?:(\d+)m)?(?:([\d.]+)s)?/i.exec(detail) ?? []
  return Math.max(REST, ((Number(h) || 0) * 3600 + (Number(m) || 0) * 60 + (Number(sec) || 0)) * 1000)
}

type Request = Omit<Interactions.CreateModelInteractionParamsStreaming, 'model' | 'stream'>

/** Rejects when a promise takes too long. The SDK stops listening to our signal once a stream is open, so silence is timed here. */
function within<T>(promise: Promise<T>, ms: number, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const stop = () => reject(signal.reason)
    const timer = setTimeout(() => reject(Object.assign(new Error(`silent for ${ms} ms`), { status: 503 })), ms)
    signal.addEventListener('abort', stop)
    promise.then(resolve, reject).finally(() => {
      clearTimeout(timer)
      signal.removeEventListener('abort', stop)
    })
  })
}

/** Starts a reply on the first model that responds. Nothing has reached the visitor yet, so switching is invisible. */
async function open(ai: GoogleGenAI, request: Request, signal: AbortSignal) {
  const rested = MODELS.filter((m) => (restingUntil.get(m.model) ?? 0) < Date.now())
  let last: unknown
  for (const { model, wait } of rested.length ? rested : MODELS) {
    const attempt = new AbortController()
    try {
      const stream = await within(ai.interactions.create({ ...request, model, stream: true }, { signal: AbortSignal.any([signal, attempt.signal]), maxRetries: 0 }), wait, signal)
      const events = stream[Symbol.asyncIterator]()
      const early: Interactions.InteractionSSEEvent[] = []
      // Overload can also show up as an error, or as silence, after the stream has opened
      for (;;) {
        const { value, done } = await within(events.next(), wait, signal)
        if (done) break
        if (value.event_type === 'error') throw Object.assign(new Error(value.error?.message ?? 'Stream error'), { code: value.error?.code })
        early.push(value)
        // Thinking doesn't count as an answer: models have gone quiet in the middle of it
        if ((value.event_type === 'step.start' && value.step.type !== 'thought') || value.event_type === 'interaction.completed') break
      }
      if (!early.length) throw new Error('Empty stream')
      return (async function* () {
        try {
          yield* early
          for (;;) {
            const next = await within(events.next(), STALL, signal)
            if (next.done) return
            yield next.value
          }
        } finally {
          attempt.abort()
        }
      })()
    } catch (e) {
      attempt.abort()
      if (signal.aborted) throw e
      const { status, detail } = problem(e)
      // A bad key or a malformed request fails the same way on every model
      if (status && status < 500 && status !== 429 && status !== 404) throw e
      last = e
      console.warn(`${model} unavailable:`, detail.slice(0, 200))
      restingUntil.set(model, Date.now() + restFor(detail))
    }
  }
  throw last
}

const MAX_ROUNDS = 8

/** Runs one reply: streams text, runs the tools the model asks for, and repeats until it has finished. */
export async function converse(
  { system, messages, tools, signal }: { system: string; messages: { role: 'user' | 'assistant'; content: string }[]; tools: Map<string, Tool>; signal: AbortSignal },
  { onText, onRound, onStatus, onSource }: Handlers,
) {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
  const input: Interactions.Step[] = messages.map((m) => ({
    type: m.role === 'user' ? ('user_input' as const) : ('model_output' as const),
    content: [{ type: 'text' as const, text: m.content }],
  }))

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const stream = await open(
      ai,
      {
        system_instruction: system,
        input,
        tools: [...[...tools.values()].map((t) => t.declaration), ...(WEB ? [{ type: 'google_search' as const }, { type: 'url_context' as const }] : [])],
        generation_config: {
          max_output_tokens: 8000,
          thinking_level: 'low',
          // Required by the API when its own tools are mixed with ours; the last round has to answer in words
          ...(round === MAX_ROUNDS - 1 ? { tool_choice: 'none' as const } : WEB ? { tool_choice: 'validated' as const } : {}),
        },
        // Google keeps no copy of the conversation as a session; the full history is sent each time
        store: false,
      },
      signal,
    )

    const collected = collect()
    let status: string | undefined
    for await (const event of stream) {
      collected.add(event)
      if (event.event_type === 'step.start') {
        if (event.step.type === 'google_search_call') onStatus('Searching the web')
        if (event.step.type === 'url_context_call') onStatus('Reading that page')
        // The first words can arrive with the step itself
        if (event.step.type === 'model_output') for (const c of event.step.content ?? []) if (c.type === 'text' && c.text) onText(c.text)
      } else if (event.event_type === 'step.delta') {
        if (event.delta.type === 'text') onText(event.delta.text)
        if (event.delta.type === 'text_annotation_delta')
          for (const a of event.delta.annotations ?? []) if (a.type === 'url_citation' && 'url' in a && a.url) onSource(a.url, a.title || a.url)
      } else if (event.event_type === 'interaction.completed') status = event.interaction.status
      else if (event.event_type === 'error') throw Object.assign(new Error(event.error?.message ?? 'Stream error'), { code: event.error?.code })
    }

    if (status === 'failed') throw new Error('The interaction failed')
    // Cut off by the token limit: a half-written call must not run
    if (status === 'incomplete') return
    const steps = collected.finish()
    const calls = steps.filter((s): s is Interactions.FunctionCallStep => s.type === 'function_call')
    if (!calls.length) return

    const results = await Promise.all(
      calls.map(async (call): Promise<Interactions.FunctionResultStep> => {
        const base = { type: 'function_result' as const, name: call.name, call_id: call.id }
        try {
          const found = tools.get(call.name)
          if (!found) throw new Error('There is no such tool.')
          return { ...base, result: await found.run(call.arguments) }
        } catch (e) {
          return { ...base, is_error: true, result: e instanceof Error ? e.message : 'The tool failed.' }
        }
      }),
    )
    input.push(...steps, ...results)
    onRound()
  }
}

/** What went wrong, in the terms the chat panel understands. The SDK keeps Google's own explanation in `body`. */
export function failure(e: unknown): { code: 'offline' | 'busy' | 'failed'; detail: string } {
  const { status, detail } = problem(e)
  if (status === 401 || status === 403 || /API_KEY_INVALID|API key/i.test(detail)) return { code: 'offline', detail }
  if (status === 429 || status === 503 || /RESOURCE_EXHAUSTED|quota|service_unavailable|high demand/i.test(detail)) return { code: 'busy', detail }
  return { code: 'failed', detail }
}
