import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { MessageCircle } from 'lucide-react'
import { track } from '../../lib/analytics'
import { openAssistant, type AssistantStart } from '../../lib/assistant'

import { useChat } from './useChat'

const loadPanel = () => import('./Panel')
const Panel = lazy(loadPanel)

export default function Assistant({ section }: { section: string }) {
  // Lives here so an answer keeps arriving while the panel is closed
  const chat = useChat()
  const [open, setOpen] = useState(false)
  const [start, setStart] = useState<{ at: number; what: AssistantStart }>({ at: 0, what: undefined })
  const [past, setPast] = useState(false)
  const opener = useRef<Element | null>(null)

  // The hero keeps its own corner free; there the chat opens from the nav
  useEffect(() => {
    const on = () => setPast(window.scrollY > window.innerHeight * 0.6)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  useEffect(() => {
    const on = (e: Event) => {
      track('assistant_open')
      opener.current = document.activeElement
      setStart({ at: Date.now(), what: (e as CustomEvent<AssistantStart>).detail })
      setOpen(true)
    }
    window.addEventListener('assistant:open', on)
    return () => window.removeEventListener('assistant:open', on)
  }, [])

  const close = useCallback(() => {
    setOpen(false)
    setStart({ at: 0, what: undefined })
    if (opener.current instanceof HTMLElement) opener.current.focus({ preventScroll: true })
  }, [])

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-label="Ask me anything: open chat"
        onPointerEnter={() => void loadPanel()}
        onClick={() => openAssistant()}
        className={`btn btn-primary !fixed right-4 bottom-4 z-30 min-h-14 shadow-[0_8px_30px_rgb(0_0_0/0.35)] ring-2 ring-bg max-sm:w-14 max-sm:px-0 sm:right-6 sm:bottom-6 transition-[opacity,visibility] ${open || !past ? 'invisible opacity-0' : ''}`}
      >
        <MessageCircle size={22} /> <span className="max-sm:hidden">Ask me anything</span>
      </button>
      <Suspense fallback={null}>
        <AnimatePresence>{open && <Panel key="panel" chat={chat} onClose={close} start={start} section={section} />}</AnimatePresence>
      </Suspense>
    </>
  )
}
