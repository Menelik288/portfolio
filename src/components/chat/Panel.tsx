import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowUp, CalendarDays, Mail, RotateCcw, Square, X } from 'lucide-react'
import type { AssistantStart } from '../../lib/assistant'
import { MAX_INPUT, type Card } from '../../lib/chatTypes'
import CardView from './cards'
import Markdown from './Markdown'
import type { useChat } from './useChat'

const isPhone = () => window.matchMedia('(max-width: 639px)').matches

const starters = [
  { label: 'Is Menelik a fit for my role?', prefill: 'Here is the job description. How well does Menelik fit, and where are the gaps?\n\n' },
  { label: 'Help me plan a project', send: 'I have an idea for a project. Help me plan a first version.' },
  { label: 'How does NOTFLIX work under the hood?', send: 'How does NOTFLIX work under the hood? Look at the actual code.' },
  { label: 'በአማርኛ እናውራ', send: 'በአማርኛ እናውራ። ሜኒሊክ ምን ዓይነት ሥራ ይሠራል?' },
]

export default function Panel({ chat, onClose, start, section }: { chat: ReturnType<typeof useChat>; onClose: () => void; start: { at: number; what: AssistantStart }; section: string }) {
  const { messages, status, busy, send, retry, show, note, stop, clear } = chat
  const [draft, setDraft] = useState('')
  const box = useRef<HTMLTextAreaElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const follow = useRef(true)
  const handled = useRef(0)
  const navigate = useNavigate()

  const leave = useCallback(() => {
    if (isPhone()) onClose()
  }, [onClose])
  // On a phone the panel covers the page, so the visitor follows the link when ready
  const onCard = useCallback((c: Card) => {
    if (c.kind === 'goto' && !isPhone()) navigate(c.to)
  }, [navigate])

  const book = useCallback(() => {
    follow.current = true
    show('Pick a time that suits you.', { kind: 'booking' })
  }, [show])

  useEffect(() => {
    if (start.what !== 'booking' || handled.current === start.at) return
    handled.current = start.at
    book()
  }, [start, book])

  useEffect(() => {
    if (!isPhone()) box.current?.focus({ preventScroll: true })
    const esc = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])

  // Stay at the newest content as it grows, unless the visitor has scrolled up to read
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      if (follow.current && list.current) list.current.scrollTop = list.current.scrollHeight
    })
    observer.observe(content.current!)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const el = box.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }, [draft])

  const submit = (text: string) => {
    if (!text.trim() || busy) return
    follow.current = true
    send(text, section, onCard)
    setDraft('')
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submit(draft)
    }
  }
  const last = messages.at(-1)

  return (
    <motion.section
      role="dialog"
      aria-label="Chat with Menelik’s assistant"
      className="fixed inset-0 z-[60] flex flex-col bg-surface text-ink sm:inset-auto sm:right-6 sm:bottom-6 sm:h-[min(720px,calc(100dvh-3rem))] sm:w-[430px] sm:rounded-3xl sm:shadow-[0_24px_80px_rgb(0_0_0/0.45)]"
      style={{ transformOrigin: 'bottom right' }}
      initial={{ opacity: 0, scale: 0.92, y: 24 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 16 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <img src="/profile.jpeg" alt="" className="size-10 rounded-full object-cover object-[50%_20%]" />
        <div className="min-w-0 flex-1 leading-tight">
          <h2 className="text-lg font-bold">Ask about Menelik</h2>
          <p className="text-sm text-muted">AI, can make mistakes</p>
        </div>
        {messages.length > 0 && (
          <button type="button" onClick={clear} className="icon-btn" aria-label="Start a new chat" title="Start a new chat"><RotateCcw size={18} /></button>
        )}
        <button type="button" onClick={onClose} className="icon-btn" aria-label="Close chat"><X size={22} /></button>
      </header>

      <div
        ref={list}
        data-lenis-prevent
        role="log"
        aria-busy={busy}
        onScroll={(e) => {
          const el = e.currentTarget
          follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
        }}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        <div ref={content} className="space-y-5 px-4 py-5">
        {messages.length === 0 && (
          <div>
            <p className="text-2xl leading-tight font-bold text-balance">What would you like to know?</p>
            <p className="mt-3 text-muted">
              Ask about Menelik’s work and code, get help with your own project, or paste a job description for an honest comparison.
            </p>
            <ul className="mt-6">
              {starters.map((s) => (
                <li key={s.label} className="border-t border-line">
                  <button
                    type="button"
                    className="min-h-12 w-full py-3 text-left font-semibold transition-[padding,color] duration-300 hover:pl-2 hover:text-accent"
                    onClick={() => {
                      if (s.send) return submit(s.send)
                      setDraft(s.prefill!)
                      box.current?.focus()
                    }}
                  >
                    {s.label}
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-muted">Answers come from Google’s Gemini. Please don’t share private details.</p>
          </div>
        )}
        {messages.map((m) =>
          m.role === 'user' ? (
            <p key={m.id} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-accent px-4 py-2.5 break-words whitespace-pre-wrap text-bg">{m.text}</p>
          ) : (
            <div key={m.id} className="space-y-3 break-words">
              <Markdown text={m.text} />
              {m.cards.map((c, i) => (
                <CardView key={`${c.kind}-${i}`} card={c} done={m.done} onNote={(n, done) => note(m.id, n, done)} onLeave={leave} />
              ))}
              {m.failed && m === last && (
                <button type="button" onClick={() => retry(section, onCard)} className="btn btn-ghost">Try again</button>
              )}
            </div>
          ),
        )}
        {status && <p role="status" className="animate-pulse text-muted">{status}…</p>}
        </div>
      </div>

      <footer className="border-t border-line px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mb-2 flex gap-5 font-semibold">
          <button type="button" onClick={book} className="inline-flex min-h-11 items-center gap-2 hover:text-accent"><CalendarDays size={18} /> Book a call</button>
          <button
            type="button"
            onClick={() => {
              follow.current = true
              show('Write your message here and I’ll address it to Menelik.', { kind: 'message', message: '' })
            }}
            className="inline-flex min-h-11 items-center gap-2 hover:text-accent"
          >
            <Mail size={18} /> Send a message
          </button>
        </div>
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault()
            submit(draft)
          }}
          className="flex items-end gap-2 rounded-3xl bg-bg p-1.5 pl-4 focus-within:ring-2 focus-within:ring-accent"
        >
          <textarea
            ref={box}
            data-lenis-prevent
            rows={1}
            maxLength={MAX_INPUT}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKey}
            aria-label="Your question"
            placeholder="Ask anything"
            className="max-h-40 min-h-11 flex-1 resize-none bg-transparent py-2.5 text-base leading-6 text-ink !outline-none placeholder:text-muted"
          />
          {busy ? (
            <button type="button" onClick={stop} aria-label="Stop answering" className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-bg"><Square size={16} fill="currentColor" /></button>
          ) : (
            <button type="submit" disabled={!draft.trim()} aria-label="Send" className="grid size-11 shrink-0 place-items-center rounded-full bg-accent text-bg disabled:opacity-40"><ArrowUp size={20} /></button>
          )}
        </form>
      </footer>
    </motion.section>
  )
}
