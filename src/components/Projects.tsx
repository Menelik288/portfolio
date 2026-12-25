import { Link } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { projects } from '../data/content'
import { useReveal } from '../lib/useReveal'
import Showcase from './Showcase'
import { PlaceholderTag, SectionHeading } from './ui'

/** The first project spans the page; the rest pair up, wide beside narrow, swapping sides each row. */
const isNarrow = (i: number) => i > 0 && (i % 4 === 2 || i % 4 === 3)

export default function Projects() {
  const ref = useReveal<HTMLElement>()
  return (
    <section ref={ref} id="work" data-tone="night" data-stop="wave" data-dim="0.4" className="section">
      <div className="container-x">
        <SectionHeading title="What I’ve built." placeholder={projects.some((p) => p.placeholder)} />
        <ul className="grid gap-x-8 gap-y-16 lg:grid-cols-12 lg:gap-y-24">
          {projects.map((p, i) => (
            <li
              key={p.slug}
              data-reveal
              className={i === 0 ? 'mat-lead lg:col-span-12' : isNarrow(i) ? 'lg:col-span-5' : 'lg:col-span-7'}
            >
              <article>
                {/* The title below is the link that is read out; this one is for the pointer */}
                <Link to={`/work/${p.slug}`} tabIndex={-1} aria-hidden="true" className="group block">
                  <Showcase project={p} narrow={isNarrow(i)} />
                </Link>
                <div className={i === 0 ? 'mt-6 grid gap-x-12 gap-y-3 lg:grid-cols-[1fr_1fr]' : 'mt-6'}>
                  <div>
                    <PlaceholderTag show={!!p.placeholder} />
                    <h3 className="h-item !text-[clamp(1.75rem,1.2rem+1.7vw,2.9rem)]">
                      <Link to={`/work/${p.slug}`} className="transition-colors hover:text-accent">
                        {p.title}
                      </Link>
                    </h3>
                  </div>
                  <div className={i === 0 ? '' : 'mt-3'}>
                    <p className="max-w-[52ch] text-muted">{p.summary}</p>
                    <p className="mt-3 flex flex-wrap gap-x-6 font-semibold">
                      {[
                        p.liveUrl && { label: 'Live site', url: p.liveUrl },
                        p.repoUrl && { label: p.repoLabel ?? 'Code', url: p.repoUrl },
                        p.extraRepo,
                      ].map(
                        (l) =>
                          l && (
                            <a
                              key={l.url}
                              href={l.url}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`${p.title}: ${l.label}`}
                              className="inline-flex min-h-11 items-center gap-1 transition-colors hover:text-accent"
                            >
                              {l.label} <ArrowUpRight size={16} />
                            </a>
                          ),
                      )}
                    </p>
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
