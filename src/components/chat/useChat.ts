import { useCallback, useEffect, useRef, useState } from 'react'
import { site } from '../../data/content'
import { track } from '../../lib/analytics'
import { MAX_INPUT, type Card, type ChatEvent, type ChatRequest } from '../../lib/chatTypes'

export type Message = {
  id: string
  role: 'user' | 'assistant'
  text: string
  cards: Card[]
  /** Something the visitor did in a card, told to the assistant with their next message. */
  note?: string
  /** Shown in place of a card's form once it has been completed. */
  done?: string
  failed?: boolean
}

const KEY = 'assistant-chat'
const id = () => Math.random().toString(36).slice(2)

function restore(): Message[] {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? '[]')
  } catch {
    return []
  }
}

const cardNotes: Record<Card['kind'], string> = {
  projects: 'project cards',
  booking: 'the booking card',
  message: 'a message draft',
  goto: 'a link to another part of the site',
  sources: 'web sources',
}

/** The model sees text only, so cards and what happened in them are described in the next visitor turn. */
function toHistory(messages: Message[]): ChatRequest['messages'] {
  const out: ChatRequest['messages'] = []
  let notes: string[] = []
  for (const m of messages) {
    if (m.role === 'user') {
      const prefix = notes.length ? `[Site: ${notes.join(' ')}]\n\n` : ''
      out.push({ role: 'user', content: prefix + m.text })
      notes = []
      continue
    }
    if (m.cards.length) notes.push(`You showed ${m.cards.map((c) => cardNotes[c.kind]).join(', ')}.`)
    if (m.note) notes.push(m.note)
    if (m.text.trim() && !m.failed && out.length) out.push({ role: 'assistant', content: m.text.slice(0, 20_000) })
  }
  return out
}

const ERRORS = {
  offline: `The AI part of this chat isn’t available right now. You can still book a call or send a message below, or email ${site.contact.email}.`,
  busy: 'The assistant is getting more messages than it can answer right now. Try again in a few minutes, or use the buttons below.',
  failed: 'Something went wrong on the way. Please try again.',
}

export function useChat() {
  const [messages, setMessages] = useState<Message[]>(restore)
  const [status, setStatus] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const abort = useRef<AbortController | null>(null)
  const latest = useRef(messages)

  useEffect(() => {
    latest.current = messages
    try {
      sessionStorage.setItem(KEY, JSON.stringify(messages))
    } catch {
      /* storage unavailable */
    }
  }, [messages])
  useEffect(() => () => abort.current?.abort(), [])

  const patch = useCallback((mid: string, change: (m: Message) => Message) => {
    setMessages((all) => all.map((m) => (m.id === mid ? change(m) : m)))
  }, [])

  const run = useCallback(
    async (history: Message[], section: string, onCard?: (c: Card) => void) => {
      const answer: Message = { id: id(), role: 'assistant', text: '', cards: [] }
      setMessages([...history, answer])
      setStatus('Thinking')
      setBusy(true)
      const controller = new AbortController()
      abort.current = controller
      const fail = (code: keyof typeof ERRORS) =>
        patch(answer.id, (m) => ({ ...m, failed: true, text: `${m.text}${m.text ? '\n\n' : ''}${ERRORS[code]}` }))

      const handle = (e: ChatEvent) => {
        if (e.t === 'text') {
          setStatus(null)
          patch(answer.id, (m) => ({ ...m, text: m.text + e.d }))
        } else if (e.t === 'status') setStatus(e.d)
        else if (e.t === 'card') {
          patch(answer.id, (m) => ({ ...m, cards: [...m.cards.filter((c) => c.kind !== e.card.kind || c.kind === 'goto'), e.card] }))
          onCard?.(e.card)
        } else if (e.t === 'error') fail(e.code)
      }

      try {
        const payload: ChatRequest = {
          messages: toHistory(history),
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          path: window.location.pathname,
          section,
        }
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: controller.signal,
        })
        if (!res.ok || !res.body) return fail(res.status === 503 ? 'offline' : res.status === 429 ? 'busy' : 'failed')
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
        let buffer = ''
        let ended = false
        for (;;) {
          const { value, done } = await reader.read()
          if (done) break
          const lines = (buffer + value).split('\n')
          buffer = lines.pop()!
          for (const line of lines) {
            if (!line) continue
            const event = JSON.parse(line) as ChatEvent
            if (event.t === 'done' || event.t === 'error') ended = true
            handle(event)
          }
        }
        if (!ended) fail('failed')
      } catch {
        if (!controller.signal.aborted) fail('failed')
      } finally {
        if (abort.current === controller) {
          abort.current = null
          setStatus(null)
          setBusy(false)
        }
        // Stopped before anything arrived: leave no empty bubble
        setMessages((all) => all.filter((m) => m.id !== answer.id || m.text || m.cards.length))
      }
    },
    [patch],
  )

  const send = useCallback(
    (text: string, section: string, onCard?: (c: Card) => void) => {
      const clean = text.trim().slice(0, MAX_INPUT)
      if (!clean || abort.current) return
      track('assistant_message')
      void run([...latest.current, { id: id(), role: 'user', text: clean, cards: [] }], section, onCard)
    },
    [run],
  )

  const retry = useCallback(
    (section: string, onCard?: (c: Card) => void) => {
      const last = latest.current.findLastIndex((m) => m.role === 'user')
      if (last >= 0 && !abort.current) void run(latest.current.slice(0, last + 1), section, onCard)
    },
    [run],
  )

  /** Shows a card without asking the model, so booking and messaging work even when the AI is down. */
  const show = useCallback((text: string, card: Card) => {
    setMessages((all) => [...all, { id: id(), role: 'assistant', text, cards: [card] }])
  }, [])

  const note = useCallback((mid: string, text: string, done: string) => patch(mid, (m) => ({ ...m, note: text, done })), [patch])
  const stop = useCallback(() => abort.current?.abort(), [])
  const clear = useCallback(() => {
    abort.current?.abort()
    setMessages([])
  }, [])

  return { messages, status, busy, send, retry, show, note, stop, clear }
}
