import { experience } from '../data/content'
import { useReveal } from '../lib/useReveal'
import { SectionHeading } from './ui'

export default function Timeline() {
  const ref = useReveal<HTMLElement>()
  return (
    <section ref={ref} id="experience" data-tone="night" data-stop="tower" data-anchor="#tower" className="section">
      <div className="container-x">
        <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:gap-20">
          <div>
            <SectionHeading title="What I’m building now." placeholder={experience.some((e) => e.placeholder)} />
            <ol>
              {experience.map((e, i) => (
                <li key={i} className="border-t border-line py-10 md:py-14">
                  <p data-reveal className="font-semibold text-accent">
                    {e.period}
                  </p>
                  <h3 data-split className="h-item mt-3 !text-[clamp(1.75rem,1.1rem+2.2vw,3.25rem)]">
                    {e.role}
                  </h3>
                  <p data-reveal className="mt-4 text-lg font-semibold">
                    {e.org}
                  </p>
                  <p data-reveal className="mt-3 max-w-2xl text-lg text-muted">
                    {e.text}
                  </p>
                </li>
              ))}
            </ol>
          </div>
          {/* A tower under construction; on phones it stands above the text */}
          <div aria-hidden="true" className="max-lg:order-first">
            <div id="tower" className="h-[46svh] lg:sticky lg:top-[14svh] lg:h-[74svh]" />
          </div>
        </div>
      </div>
    </section>
  )
}
