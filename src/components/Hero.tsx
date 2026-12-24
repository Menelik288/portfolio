import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ArrowDown } from 'lucide-react'
import { site } from '../data/content'
import { prefersReducedMotion } from '../lib/env'
import { Magnetic } from './ui'

export default function Hero() {
  const root = useRef<HTMLElement>(null)
  const [first, ...rest] = site.name.split(' ')
  const lines = [first, rest.join(' ')]

  useEffect(() => {
    if (prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      gsap
        .timeline({ defaults: { ease: 'expo.out' } })
        .from('[data-char]', { yPercent: 120, rotate: 14, duration: 1.3, stagger: 0.035, delay: 0.35 })
        .from('[data-hero]', { y: 28, opacity: 0, duration: 1, stagger: 0.1 }, 0.95)
      // Leaving: the two halves of the name slide apart
      gsap.utils.toArray<HTMLElement>('.name-line').forEach((el, i) =>
        gsap.to(el, {
          xPercent: i ? 22 : -22,
          ease: 'none',
          scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.5 },
        }),
      )
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section
      ref={root}
      id="top"
      data-tone="night"
      data-stop="planet"
      data-anchor="#planet"
      className="relative flex min-h-svh flex-col justify-end overflow-x-clip pt-28 pb-8 md:pb-10"
    >
      <div
        id="planet"
        aria-hidden="true"
        className="planet-fallback absolute top-[9svh] left-1/2 h-[52svh] w-[52svh] max-md:-translate-x-1/2 md:top-[4svh] md:left-auto md:right-[7vw] md:h-[86svh] md:w-[86svh]"
      />
      <div
        data-drifter
        aria-hidden="true"
        className="absolute top-[18svh] left-[30%] h-[34svh] w-[40%] md:top-[14svh] md:right-[14vw] md:left-auto md:h-[52svh] md:w-[34vw]"
      />

      <div className="container-x relative">
        <h1 aria-label={site.name} className="name-display text-[min(11.6vw,13rem)] whitespace-nowrap md:text-[min(12.4vw,13rem)]">
          {lines.map((l) => (
            <span key={l} className="name-line" aria-hidden="true">
              {[...l].map((ch, i) => (
                <span key={i} data-char>
                  {ch}
                </span>
              ))}
            </span>
          ))}
        </h1>
        <div className="mt-6 grid gap-6 md:mt-8 md:grid-cols-[auto_1fr_auto] md:items-end md:gap-12">
          <p data-hero className="text-2xl leading-tight font-bold text-accent md:text-3xl">
            {site.role}
          </p>
          <p data-hero className="max-w-md text-ink">
            {site.tagline}
          </p>
          <div data-hero className="flex gap-3">
            <Magnetic>
              <Link to="/#work" className="btn btn-primary">
                View work <ArrowDown size={18} />
              </Link>
            </Magnetic>
            <Magnetic>
              <Link to="/#contact" className="btn btn-ghost">
                Contact
              </Link>
            </Magnetic>
          </div>
        </div>
      </div>
    </section>
  )
}
