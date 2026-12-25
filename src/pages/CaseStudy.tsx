import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react'
import Shot from '../components/Shot'
import Showcase from '../components/Showcase'
import { PlaceholderTag } from '../components/ui'
import { projects } from '../data/content'
import { useReveal } from '../lib/useReveal'
import { useSeo } from '../lib/useSeo'
import NotFound from './NotFound'

export default function CaseStudy() {
  const { slug } = useParams()
  const i = projects.findIndex((p) => p.slug === slug)
  const p = projects[i]
  const ref = useReveal<HTMLElement>()
  useSeo(p?.title, p?.summary)
  if (!p) return <NotFound />
  const prev = projects[(i - 1 + projects.length) % projects.length]
  const next = projects[(i + 1) % projects.length]
  const sections = [
    ['Challenge', p.caseStudy.challenge],
    ['Process', p.caseStudy.process],
    ['Outcome', p.caseStudy.outcome],
  ]

  return (
    <article ref={ref} data-tone="night" data-stop="wave" data-dim="0.5" className="pt-[72px]">
      <header className="container-x py-14 md:py-20">
        <Link to="/#work" className="mt-4 inline-flex items-center gap-2 text-muted hover:text-accent">
          <ArrowLeft size={14} /> All projects
        </Link>
        <div className="mt-12">
          <PlaceholderTag show={!!p.placeholder} />
        </div>
        <h1 key={p.slug} data-split className="h-section max-w-[14ch]">
          {p.title}
        </h1>
        <p className="mt-8 max-w-2xl text-xl">{p.summary}</p>
        <p className="mt-4 text-muted">{p.tags.join(', ')}</p>
        <div className="mt-8 flex flex-wrap gap-4">
          {p.liveUrl && (
            <a href={p.liveUrl} target="_blank" rel="noreferrer" className="btn btn-primary">
              Visit live site <ArrowUpRight size={16} />
            </a>
          )}
          {p.repoUrl && (
            <a href={p.repoUrl} target="_blank" rel="noreferrer" className="btn btn-ghost">
              {p.repoLabel ?? 'Source on GitHub'} <ArrowUpRight size={16} />
            </a>
          )}
          {p.extraRepo && (
            <a href={p.extraRepo.url} target="_blank" rel="noreferrer" className="btn btn-ghost">
              {p.extraRepo.label} <ArrowUpRight size={16} />
            </a>
          )}
        </div>
      </header>
      <div className="container-x">
        <div data-reveal>
          <Showcase project={p} className="mat-hero" />
        </div>
      </div>
      {p.gallery.length > 1 && (
        <div className="container-x mt-5 grid gap-5 sm:grid-cols-2">
          {p.gallery.slice(1).map((g) => (
            <div key={g} data-reveal className="aspect-video overflow-hidden rounded-3xl">
              <Shot src={g} alt={`${p.title} screenshot`} sizes="(min-width: 640px) 48vw, 92vw" className="bg-left-top object-left-top" />
            </div>
          ))}
        </div>
      )}
      {p.gallery.length > 0 && !!p.phones?.length && (
        <div className="container-x mt-5 grid grid-cols-3 gap-3 md:gap-5">
          {p.phones.map((g) => (
            <div key={g} data-reveal className="aspect-[9/19] overflow-hidden rounded-2xl md:rounded-3xl">
              <Shot src={g} alt={`${p.title} on a phone`} sizes="32vw" className="bg-top object-top" />
            </div>
          ))}
        </div>
      )}
      <div className="container-x section grid gap-12 lg:grid-cols-[240px_1fr]">
        <aside data-reveal>
          <h2 className="label">Stack</h2>
          <ul className="mt-4 text-lg text-muted">
            {p.stack.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </aside>
        <div className="max-w-2xl space-y-14">
          {sections.map(([title, text]) => (
            <section key={title} data-reveal>
              <h2 className="h-item">{title}</h2>
              <p className="mt-5 text-lg text-muted">{text}</p>
            </section>
          ))}
        </div>
      </div>
      <nav aria-label="More projects" className="border-t border-line">
        <div className="container-x grid sm:grid-cols-2">
          <Link to={`/work/${prev.slug}`} className="group py-10 sm:border-r sm:border-line sm:pr-8">
            <span className="flex items-center gap-2 text-muted">
              <ArrowLeft size={14} /> Previous
            </span>
            <span className="mt-2 block h-item !text-[clamp(1.5rem,1rem+2vw,3rem)] group-hover:text-accent">{prev.title}</span>
          </Link>
          <Link to={`/work/${next.slug}`} className="group py-10 sm:pl-8 sm:text-right">
            <span className="flex items-center gap-2 text-muted sm:justify-end">
              Next <ArrowRight size={14} />
            </span>
            <span className="mt-2 block h-item !text-[clamp(1.5rem,1rem+2vw,3rem)] group-hover:text-accent">{next.title}</span>
          </Link>
        </div>
      </nav>
    </article>
  )
}
