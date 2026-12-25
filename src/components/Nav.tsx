import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, useScroll } from 'framer-motion'
import { Contrast, Menu, MessageCircle, X } from 'lucide-react'
import { nav, site } from '../data/content'
import { openAssistant } from '../lib/assistant'
import { lockScroll } from '../lib/scroll'
import type { Theme } from '../lib/theme'
import { Decode } from './ui'

export default function Nav({ theme, onToggleTheme, active }: { theme: Theme; onToggleTheme: () => void; active: string }) {
  const { pathname } = useLocation()
  const { scrollYProgress } = useScroll()
  const [hidden, setHidden] = useState(false)
  const [solid, setSolid] = useState(false)
  const [open, setOpen] = useState(false)
  const lastY = useRef(0)

  // Slides away going down, comes back going up
  useEffect(() => {
    const on = () => {
      const y = window.scrollY
      setSolid(y > 60)
      if (Math.abs(y - lastY.current) > 6) {
        setHidden(y > lastY.current && y > 300)
        lastY.current = y
      }
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (!open) return
    lockScroll(true)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', esc)
    return () => {
      lockScroll(false)
      window.removeEventListener('keydown', esc)
    }
  }, [open])

  return (
    <>
      <header
        onFocus={() => setHidden(false)}
        className={`fixed inset-x-0 top-0 z-50 transition-transform duration-500 ease-out-3 ${hidden && !open ? '-translate-y-full' : ''}`}
      >
        <div
          aria-hidden="true"
          className={`absolute inset-0 -z-10 bg-bg transition-opacity duration-300 ${solid || open ? 'opacity-95' : 'opacity-0'}`}
        />
        <div className="container-x flex h-[72px] items-center justify-between">
          <Link to="/" className="flex items-center gap-3 font-semibold" aria-label={`${site.name}, home`}>
            <img src="/profile.jpeg" alt="" className="size-10 rounded-full object-cover object-[50%_20%]" />
            <span className="hidden sm:inline">{site.name}</span>
          </Link>

          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
            {nav.map((n) => {
              const on = pathname === '/' && active === n.hash
              return (
                <Link
                  key={n.hash}
                  to={`/#${n.hash}`}
                  aria-current={on ? 'true' : undefined}
                  className={`relative rounded-full px-4 py-2 font-medium ${on ? 'text-bg' : 'text-ink'}`}
                >
                  {on && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 -z-10 rounded-full bg-accent"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  )}
                  <Decode text={n.label} />
                </Link>
              )
            })}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                openAssistant()
              }}
              aria-label="Ask me anything: open chat"
              className="icon-btn"
            >
              <MessageCircle size={20} />
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'orange' : 'dark'} theme`}
              className="icon-btn hover:rotate-180"
            >
              <Contrast size={20} />
            </button>
            <button
              type="button"
              className="icon-btn lg:hidden"
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
        <motion.div aria-hidden="true" className="h-[3px] origin-left bg-accent" style={{ scaleX: scrollYProgress }} />
      </header>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-menu"
            aria-label="Mobile"
            className="fixed inset-0 z-40 flex flex-col justify-end bg-bg px-5 pt-24 pb-10 lg:hidden"
            initial={{ clipPath: 'circle(0% at calc(100% - 42px) 36px)' }}
            animate={{ clipPath: 'circle(150% at calc(100% - 42px) 36px)' }}
            exit={{ clipPath: 'circle(0% at calc(100% - 42px) 36px)' }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            {nav.map((n, i) => (
              <motion.div
                key={n.hash}
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12 + i * 0.05, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              >
                <Link to={`/#${n.hash}`} onClick={() => setOpen(false)} className="h-section block py-1.5">
                  {n.label}
                </Link>
              </motion.div>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  )
}
