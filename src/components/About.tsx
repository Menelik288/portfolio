import { useEffect, useRef, useState } from 'react'
import { animate, useInView, useReducedMotion } from 'framer-motion'
import gsap from 'gsap'
import { about, site } from '../data/content'
import { hasWebGL } from '../lib/env'
import { useReveal } from '../lib/useReveal'
import { SectionHeading } from './ui'

function Stat({ value, suffix, label, detail }: { value: number; suffix: string; label: string; detail: string }) {
  const ref = useRef<HTMLLIElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.6 })
  const reduce = useReducedMotion()
  const [n, setN] = useState(0)

  useEffect(() => {
    if (!inView) return
    if (reduce) return setN(value)
    const c = animate(0, value, { duration: 1.8, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => setN(Math.round(v)) })
    return () => c.stop()
  }, [inView, value, reduce])

  return (
    <li ref={ref} data-reveal className="grid grid-cols-[minmax(8rem,auto)_1fr] items-center gap-6 border-t border-line py-6 md:grid-cols-[17rem_1fr]">
      <p className="text-[clamp(3rem,2rem+3vw,5.5rem)] font-extrabold [font-stretch:75%] leading-none text-accent tabular-nums">
        {n}
        {suffix}
      </p>
      <div>
        <h3 className="text-xl leading-tight font-bold">{label}</h3>
        <p className="mt-1.5 text-muted">{detail}</p>
      </div>
    </li>
  )
}

export default function About() {
  const ref = useReveal<HTMLElement>()
  const photo = useRef<HTMLImageElement>(null)

  // The portrait is drawn in particles first; then the real photo opens over it.
  // Without the 3D stage or with reduced motion the photo is simply there.
  useEffect(() => {
    if (!hasWebGL()) return
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.fromTo(
        photo.current,
        { clipPath: 'circle(0% at 52% 34%)' },
        {
          clipPath: 'circle(100% at 52% 34%)',
          ease: 'none',
          scrollTrigger: { trigger: photo.current, start: 'center 34%', end: '+=70%', scrub: 0.5 },
        },
      )
    })
    return () => mm.revert()
  }, [])

  return (
    <section ref={ref} id="about" data-tone="night" data-stop="portrait" data-anchor="#portrait" data-dim="1" className="section">
      <div className="container-x">
        <SectionHeading title="Building across the whole stack." placeholder={!about.photo} />
        <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
          <div>
            <figure id="portrait" className="aspect-[1240/1269] w-full max-w-[640px] lg:sticky lg:top-[calc(50svh-min(320px,24vw))]">
              {about.photo && (
                <img
                  ref={photo}
                  src={about.photo}
                  alt={`Portrait of ${site.name}`}
                  className="h-full w-full rounded-3xl object-cover"
                />
              )}
            </figure>
          </div>
          <div className="lg:pt-[18svh] lg:pb-[12svh]">
            {about.bio.map((p) => (
              <p key={p} data-lit className="mb-[0.9em] text-[clamp(1.35rem,1rem+1.25vw,2.1rem)] leading-[1.28] font-medium tracking-[-0.01em]">
                {p.split(' ').map((w, i) => (
                  <span key={i}>{w} </span>
                ))}
              </p>
            ))}
            <ul className="mt-20">
              {about.stats.map((s) => (
                <Stat key={s.label} value={s.value} suffix={s.suffix} label={s.label} detail={s.detail} />
              ))}
            </ul>
            <div data-reveal className="mt-12 border-t border-line pt-8">
              <h3 className="label">Currently exploring</h3>
              <p className="mt-3 text-2xl leading-snug text-muted">
                {about.exploring.map((x, i) => (
                  <span key={x}>
                    <span className="transition-colors duration-300 hover:text-accent">{x}</span>
                    {i < about.exploring.length - 1 ? ', ' : ''}
                  </span>
                ))}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
