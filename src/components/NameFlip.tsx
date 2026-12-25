import { useEffect, useRef, type PointerEvent } from 'react'
import { site } from '../data/content'
import { pulseAt } from '../lib/stage'

const [first, ...rest] = site.name.split(' ')
const LINES = [
  { latin: first, amharic: 'ምኒልክ' },
  { latin: rest.join(' '), amharic: 'ዓለማየሁ' },
]

/**
 * The name, which turns into Amharic under the pointer. The letter that was
 * touched flips first and the change spreads outwards from it; leaving sends
 * the Latin letters back the same way. On touch screens a tap toggles it.
 */
export function NameFlip({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  const flip = (on: boolean, x: number, y: number) => {
    const el = ref.current
    if (!el || el.classList.contains('is-amharic') === on) return
    // Each letter waits in proportion to its distance from the pointer
    const letters = [...el.querySelectorAll<HTMLElement>('.flip')].map((l) => ({ l, r: l.parentElement!.getBoundingClientRect(), left: l.offsetLeft, w: l.offsetWidth }))
    letters.forEach(({ l, r, left, w }) => {
      const far = Math.hypot(r.left + left + w / 2 - x, (r.top + r.height / 2 - y) * 0.7)
      l.style.setProperty('--wait', `${Math.round((far / el.offsetWidth) * 520)}ms`)
    })
    el.classList.toggle('is-amharic', on)
    if (on) pulseAt(x, y, 0.55)
  }

  const enter = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    clearTimeout(timer.current)
    flip(true, e.clientX, e.clientY)
  }
  const leave = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    const { clientX, clientY } = e
    // Crossing from one line to the other must not count as leaving
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => flip(false, clientX, clientY), 160)
  }

  return (
    <h1 ref={ref} aria-label={site.name} className={`name-display ${className}`}>
      {LINES.map(({ latin, amharic }) => (
        <span
          key={latin}
          className="name-line"
          aria-hidden="true"
          onPointerEnter={enter}
          onPointerLeave={leave}
          onPointerUp={(e) => {
            // A scroll that starts here ends in pointercancel, so this is a real tap
            if (e.pointerType === 'touch') flip(!ref.current?.classList.contains('is-amharic'), e.clientX, e.clientY)
          }}
        >
          {[...latin].map((ch, i) => (
            <span key={i} className="flip flip-latin">
              <span data-char>{ch}</span>
            </span>
          ))}
          <span className="name-amharic" lang="am">
            {[...amharic].map((ch, i) => (
              <span key={i} className="flip flip-amharic">
                {ch}
              </span>
            ))}
          </span>
        </span>
      ))}
    </h1>
  )
}
