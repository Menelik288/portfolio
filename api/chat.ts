import { z } from 'zod'
import { booking, nav } from '../src/data/content.js'
import { MAX_INPUT, type Card, type ChatEvent } from '../src/lib/chatTypes.js'
import { getSlots } from './_lib/cal.js'
import { converse, failure, tool } from './_lib/gemini.js'
import { listRepos, readRepo } from './_lib/github.js'
import { json, limited, sameOrigin, validTimeZone } from './_lib/guard.js'
import { realProjects, sections, slugs, SYSTEM } from './_lib/knowledge.js'

/** Older turns beyond this many characters are left out, which caps the cost of one reply. */
const MAX_HISTORY = 40_000

const Body = z.object({
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().trim().min(1).max(MAX_INPUT * 3) }))
    .min(1)
    .max(200),
  timeZone: z.string().max(80),
  path: z.string().max(200),
  section: z.string().max(40),
})

function trimHistory(messages: z.infer<typeof Body>['messages']) {
  let size = 0
  let from = messages.length
  while (from > 0 && size + messages[from - 1].content.length <= MAX_HISTORY) size += messages[--from].content.length
  while (messages[from]?.role === 'assistant') from++
  return messages.slice(from)
}

type Send = (e: ChatEvent) => void

function buildTools(send: Send, timeZone: string) {
  const card = (c: Card, note: string) => {
    send({ t: 'card', card: c })
    return note
  }
  const optional = (what: string) => z.string().max(300).optional().describe(what)

  return new Map([
    tool(
      'open_booking',
      'Shows the appointment card. The visitor picks the time and confirms it.',
      z.object({
        topic: optional('What the call is about, in one line'),
        name: optional('The visitor’s name. Leave out unless they told you'),
        email: optional('The visitor’s email. Leave out unless they told you'),
        start: optional(booking.calUsername ? 'ISO start time from find_times, if the visitor already chose one' : 'The time they asked for, if any, in their local time: YYYY-MM-DDTHH:mm'),
      }),
      async (input) => card({ kind: 'booking', ...input }, 'The booking card is on screen. Nothing is booked until the visitor confirms.'),
    ),
    tool(
      'draft_message',
      'Shows an editable message addressed to Menelik, for the visitor to check and send.',
      z.object({
        message: z.string().min(1).max(4000).describe('The full message, written as the visitor'),
        name: optional('The visitor’s name. Leave out unless they told you'),
        email: optional('The visitor’s email. Leave out unless they told you'),
      }),
      async (input) => card({ kind: 'message', ...input }, 'The draft is on screen. Nothing is sent until the visitor sends it.'),
    ),
    tool(
      'show_projects',
      'Shows project cards with a picture, a summary and links.',
      z.object({ slugs: z.array(z.enum(slugs)).min(1).max(4) }),
      async (input) => card({ kind: 'projects', ...input }, 'The project cards are on screen.'),
    ),
    tool(
      'go_to',
      'Takes the visitor to a section of the home page or to a project case study.',
      z.object({ target: z.enum([...sections, ...slugs]) }),
      async ({ target }) => {
        const project = realProjects.find((p) => p.slug === target)
        return card(
          project
            ? { kind: 'goto', to: `/work/${target}`, label: `${project.title} case study` }
            : { kind: 'goto', to: `/#${target}`, label: nav.find((n) => n.hash === target)!.label },
          'The page is moving there now.',
        )
      },
    ),
    tool(
      'github_repos',
      'Lists all of Menelik’s public GitHub repositories, including ones not shown on this site.',
      z.object({}),
      async () => {
        send({ t: 'status', d: 'Looking through GitHub' })
        return listRepos()
      },
    ),
    tool(
      'github_read',
      'Reads one of Menelik’s public repositories. Without a path: the README and file list. With a path: that file’s source code.',
      z.object({
        repo: z.string().describe('Repository name, e.g. NOTFLIX-web'),
        path: z.string().optional().describe('File path from the file list'),
      }),
      async ({ repo, path }) => {
        send({ t: 'status', d: path ? `Reading ${path.split('/').pop()}` : `Opening ${repo}` })
        return readRepo(repo, path)
      },
    ),
    ...(booking.calUsername
      ? [
          tool(
            'find_times',
            'Menelik’s free appointment times, from the live calendar, in the visitor’s time zone.',
            z.object({
              from: z.iso.date().describe('First day to check'),
              days: z.number().int().min(1).max(14),
            }),
            async ({ from, days }) => {
              send({ t: 'status', d: 'Checking the calendar' })
              const start = new Date(Math.max(Date.now(), Date.parse(from)))
              const found = Object.values(await getSlots(start, days, timeZone)).flat()
              if (!found.length) return 'No free times in that range.'
              const label = new Intl.DateTimeFormat('en-GB', { timeZone, dateStyle: 'full', timeStyle: 'short' })
              return found.slice(0, 80).map((iso) => `${label.format(new Date(iso))} = ${iso}`).join('\n')
            },
          ),
        ]
      : []),
  ])
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403)
  const body = Body.safeParse(await request.json().catch(() => null))
  if (!body.success) return json({ error: 'invalid' }, 400)
  const messages = trimHistory(body.data.messages)
  if (messages.at(-1)?.role !== 'user') return json({ error: 'invalid' }, 400)
  if (!process.env.GEMINI_API_KEY) return json({ error: 'offline' }, 503)
  if (limited(request, 'chat', 20, 10) || limited(request, 'chat-day', 100, 1440)) return json({ error: 'busy' }, 429)

  const timeZone = validTimeZone(body.data.timeZone)
  const now = new Intl.DateTimeFormat('en-GB', { timeZone, dateStyle: 'full', timeStyle: 'short' }).format(new Date())
  // Only values from our own lists go into the instructions, never raw text from the request
  const slug = slugs.find((s) => body.data.path === `/work/${s}`)
  const section = sections.find((s) => s === body.data.section)
  const where = slug ? `the ${slug} case study` : section ? `the ${section} section of the home page` : 'the home page'

  const abort = new AbortController()
  request.signal.addEventListener('abort', () => abort.abort())
  const encoder = new TextEncoder()

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send: Send = (e) => {
        if (!abort.signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(e) + '\n'))
      }
      try {
        await reply(send, abort.signal, messages, timeZone, `Visitor's local time: ${now} (${timeZone}). They are looking at ${where}.`)
        send({ t: 'done' })
      } catch (e) {
        if (!abort.signal.aborted) {
          const { code, detail } = failure(e)
          console.error('chat failed:', detail)
          send({ t: 'error', code, d: '' })
        }
      } finally {
        if (!abort.signal.aborted) controller.close()
      }
    },
    cancel: () => abort.abort(),
  })

  return new Response(stream, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' },
  })
}

async function reply(send: Send, signal: AbortSignal, messages: { role: 'user' | 'assistant'; content: string }[], timeZone: string, context: string) {
  const sources = new Map<string, string>()
  let wrote = false
  let showed = false
  let gap = false
  const fromTool: Send = (e) => {
    if (e.t === 'card') showed = true
    send(e)
  }
  await converse(
    { system: `${SYSTEM}\n\n<now>\n${context}\n</now>`, messages, tools: buildTools(fromTool, timeZone), signal },
    {
      onText: (d) => {
        // Text after a tool call starts a new paragraph
        send({ t: 'text', d: (gap ? '\n\n' : '') + d })
        gap = false
        wrote = true
      },
      onRound: () => (gap = wrote),
      onStatus: (d) => send({ t: 'status', d }),
      onSource: (url, title) => sources.set(url, title),
    },
  )
  if (sources.size) send({ t: 'card', card: { kind: 'sources', items: [...sources].slice(0, 5).map(([url, title]) => ({ url, title })) } })
  else if (!wrote && !showed) send({ t: 'text', d: 'I can’t help with that one. Is there something else you’d like to know?' })
}
