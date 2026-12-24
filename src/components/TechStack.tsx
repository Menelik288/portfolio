import { useEffect, useRef, useState } from 'react'
import { techStack } from '../data/content'
import { stage } from '../lib/stage'
import { useReveal } from '../lib/useReveal'
import { SectionHeading } from './ui'

export default function TechStack() {
  const ref = useReveal<HTMLElement>()
  const list = useRef<HTMLUListElement>(null)
  const [active, setActive] = useState(0)

  // Whichever group is nearest the middle of the screen lifts its layer in the 3D stack
  useEffect(() => {
    const on = () => {
      const mid = window.innerHeight * 0.5
      let best = 0
      let away = Infinity
      list.current?.querySelectorAll(':scope > li').forEach((li, i) => {
        const r = li.getBoundingClientRect()
        const d = Math.abs(r.top + r.height / 2 - mid)
        if (d < away) {
          away = d
          best = i
        }
      })
      stage.focus = best
      setActive(best)
    }
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])

  return (
    <section ref={ref} id="stack" data-tone="ember" data-stop="slabs" data-anchor="#slabs" data-dim="0.95" className="section">
      <div className="container-x">
        <SectionHeading title="Tools I build with." intro="The languages, frameworks and platforms behind the projects above." />
        <div className="grid lg:grid-cols-[1fr_1.3fr] lg:gap-16">
          <div aria-hidden="true" className="max-lg:mb-12 max-lg:h-[36svh]">
            <div id="slabs" className="h-full lg:sticky lg:top-[calc(50svh-min(30svh,17vw))] lg:h-[min(60svh,34vw)]" />
          </div>
          <ul ref={list}>
            {techStack.map((g, i) => (
              <li
                key={g.group}
                className={`border-t border-line py-9 transition-opacity duration-500 md:py-14 ${i === active ? 'opacity-100' : 'lg:opacity-55'}`}
              >
                <h3 className="label !text-lg">{g.group}</h3>
                <ul className="mt-4 flex flex-wrap gap-x-[0.7em] gap-y-1 text-[clamp(1.6rem,1rem+2vw,2.9rem)] leading-[1.12] font-extrabold tracking-[-0.01em] [font-stretch:78%]">
                  {g.items.map((t) => (
                    <li key={t} data-reveal>
                      <span className="inline-block transition-transform duration-300 ease-out-3 hover:-translate-y-1 hover:-rotate-3">{t}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
