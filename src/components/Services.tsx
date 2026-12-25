import { useEffect } from 'react'
import gsap from 'gsap'
import { services, type ServiceIcon } from '../data/content'
import { useReveal } from '../lib/useReveal'
import { SectionHeading } from './ui'

/** The 3D form that stands for each service. */
const form: Record<ServiceIcon, string> = { layout: 'browser', box: 'phone', server: 'database', sparkles: 'hub' }

export default function Services() {
  const ref = useReveal<HTMLElement>()

  // Phones: the text holds under the shape, then fades before it would cross it
  useEffect(() => {
    const mm = gsap.matchMedia()
    mm.add('(max-width: 1023px)', () => {
      gsap.utils.toArray<HTMLElement>('[data-step]', ref.current).forEach((el) =>
        gsap.to(el, {
          opacity: 0,
          ease: 'none',
          scrollTrigger: { trigger: el.parentElement, start: 'bottom 74%', end: 'bottom 60%', scrub: true },
        }),
      )
    })
    return () => mm.revert()
  }, [ref])

  return (
    <section ref={ref} id="services" data-tone="ember" className="pt-24 md:pt-40">
      <div className="container-x">
        <SectionHeading
          title="What I can do for you."
          intro="One developer who can take a product from idea to production, or slot into your team wherever the gap is."
          className="!mb-0"
        />
        <div className="grid lg:grid-cols-[1fr_1.15fr] lg:gap-10">
          {/* The particles build each service here while the text scrolls past */}
          <div aria-hidden="true" className="sticky top-0 h-[52svh] lg:order-2 lg:h-svh">
            <div id="service-form" className="absolute inset-x-0 top-[20%] h-[72%] lg:top-[17%] lg:h-[68%]" />
          </div>
          <ul className="lg:order-1">
            {services.map((s) => (
              <li
                key={s.title}
                data-stop={form[s.icon]}
                data-anchor="#service-form"
                data-dim="1.15"
                className="min-h-[95svh] lg:flex lg:min-h-svh lg:items-center"
              >
                <div data-step className="max-lg:sticky max-lg:top-[56svh]">
                  <h3 data-split className="h-item !text-[clamp(2.5rem,1.2rem+4.4vw,6rem)]">
                    {s.title}
                  </h3>
                  <p data-reveal className="mt-5 max-w-md text-xl leading-normal text-ink">
                    {s.text}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
