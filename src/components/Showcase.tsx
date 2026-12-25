import { useEffect, useRef, useState } from 'react'
import type { Project } from '../data/content'
import { prefersReducedMotion } from '../lib/env'
import Shot from './Shot'

const frame = 'overflow-hidden rounded-[clamp(8px,0.9vw,14px)] shadow-[0_24px_60px_-18px_rgb(0_0_0/0.65)]'

const Phone = ({ src, alt, className = '' }: { src: string; alt: string; className?: string }) => (
  <span className={`block aspect-[9/19] overflow-hidden rounded-[clamp(12px,1.5vw,22px)] border-[3px] border-[#0b0f0e] shadow-[0_24px_60px_-18px_rgb(0_0_0/0.7)] md:border-[5px] ${className}`}>
    <Shot src={src} alt={alt} sizes="(min-width: 1024px) 15vw, 35vw" className="bg-top object-top" />
  </span>
)

/** Screenshots that wipe from one to the next: by pointer position, and once by themselves as they come into view. */
function Wipe({ shots, title }: { shots: string[]; title: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [shot, setShot] = useState(0)
  // The covered shots are invisible, so lazy loading would only fetch each one as it wipes in
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el || shots.length < 2 || prefersReducedMotion()) return
    let timer = 0
    const io = new IntersectionObserver(
      ([e]) => {
        clearInterval(timer)
        if (!e.isIntersecting) return
        setSeen(true)
        let i = 0
        timer = window.setInterval(() => {
          i += 1
          setShot(i % shots.length)
          if (i >= shots.length) clearInterval(timer)
        }, 1300)
      },
      { threshold: 0.75 },
    )
    io.observe(el)
    const panel = el.closest<HTMLElement>('[data-mat]')
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      clearInterval(timer)
      const r = el.getBoundingClientRect()
      const at = Math.floor(((e.clientX - r.left) / r.width) * shots.length)
      setShot(Math.min(shots.length - 1, Math.max(0, at)))
    }
    const leave = () => setShot(0)
    panel?.addEventListener('pointermove', move)
    panel?.addEventListener('pointerleave', leave)
    return () => {
      clearInterval(timer)
      io.disconnect()
      panel?.removeEventListener('pointermove', move)
      panel?.removeEventListener('pointerleave', leave)
    }
  }, [shots])

  return (
    <span ref={ref} className="relative block h-full w-full">
      {shots.map((src, i) => (
        <Shot
          key={src}
          src={src}
          eager={seen}
          alt={i ? '' : `${title} screenshot`}
          sizes="(min-width: 1024px) 50vw, 88vw"
          className="absolute inset-0 bg-left-top object-left-top transition-[clip-path] duration-700 ease-out-3"
          style={{ clipPath: i <= shot ? 'inset(0 0 0 0)' : 'inset(0 0 0 100%)' }}
        />
      ))}
    </span>
  )
}

/**
 * A project's screenshots arranged on a coloured panel. The arrangement follows
 * from what the project has: wide shots, phone shots or both. `narrow` is for
 * panels closer to square, where two wide shots overlap instead of taking turns.
 */
export default function Showcase({ project: p, narrow = false, className = '' }: { project: Project; narrow?: boolean; className?: string }) {
  const phones = p.phones ?? []
  const [lead, second] = p.gallery

  let art
  if (lead && phones.length) {
    art = (
      <span className="relative block aspect-[16/9.4] w-[min(88%,calc(var(--mat-h)*1.35))]">
        <span className={`absolute top-0 left-0 block aspect-video w-[88%] transition-transform duration-700 ease-out-3 group-hover:-translate-x-2 ${frame}`}>
          <Wipe shots={p.gallery.slice(0, 1)} title={p.title} />
        </span>
        <Phone src={phones[0]} alt={`${p.title} on a phone`} className="absolute right-0 bottom-0 w-[22%] transition-transform duration-700 ease-out-3 group-hover:-translate-y-3" />
      </span>
    )
  } else if (phones.length) {
    art = (
      <span className="flex h-[78%] items-center justify-center gap-[4%]">
        {phones.slice(0, narrow ? 2 : 3).map((src, i) => (
          <Phone
            key={src}
            src={src}
            alt={`${p.title} screen ${i + 1}`}
            className={`h-full transition-transform duration-700 ease-out-3 ${i % 2 ? 'translate-y-[6%] group-hover:translate-y-[2%]' : '-translate-y-[2%] group-hover:translate-y-[2%]'}`}
          />
        ))}
      </span>
    )
  } else if (narrow && second) {
    art = (
      <span className="relative block h-[76%] w-[86%]">
        <span className={`absolute top-0 right-0 block aspect-[16/10] w-[78%] transition-transform duration-700 ease-out-3 group-hover:translate-x-2 group-hover:-translate-y-2 ${frame}`}>
          <Shot src={second} alt="" sizes="(min-width: 1024px) 28vw, 70vw" className="bg-top object-top" />
        </span>
        <span className={`absolute bottom-0 left-0 block aspect-[16/10] w-[78%] transition-transform duration-700 ease-out-3 group-hover:-translate-x-2 group-hover:translate-y-2 ${frame}`}>
          <Shot src={lead} alt={`${p.title} screenshot`} sizes="(min-width: 1024px) 28vw, 70vw" className="bg-left-top object-left-top" />
        </span>
      </span>
    )
  } else if (lead) {
    art = (
      <span className={`block aspect-video w-[min(88%,calc(var(--mat-h)*1.42))] transition-transform duration-700 ease-out-3 group-hover:scale-[1.02] ${frame}`}>
        <Wipe shots={p.gallery} title={p.title} />
      </span>
    )
  }

  return (
    <span data-mat data-ufo="beam" className={`mat mat-${p.mat} relative flex h-[var(--mat-h)] items-center justify-center overflow-hidden rounded-3xl ${className}`}>
      {art}
    </span>
  )
}
