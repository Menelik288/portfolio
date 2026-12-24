import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ArrowRight, ArrowUpRight, X } from 'lucide-react'
import { projects, type Project } from '../data/content'
import { lockScroll } from '../lib/scroll'
import { useReveal } from '../lib/useReveal'
import { PlaceholderTag, SectionHeading, Thumb } from './ui'

gsap.registerPlugin(ScrollTrigger)

function ProjectModal({ project, onClose }: { project: Project; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    lockScroll(true)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key !== 'Tab' || !panel.current) return
      // Keep focus inside the dialog
      const f = panel.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')
      const first = f[0]
      const last = f[f.length - 1]
      if (e.shiftKey && document.activeElement === first) (e.preventDefault(), last.focus())
      else if (!e.shiftKey && document.activeElement === last) (e.preventDefault(), first.focus())
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      lockScroll(false)
      prev?.focus()
    }
  }, [onClose])

  const gallery = project.gallery.length ? project.gallery : [null, null, null]

  return (
    <motion.div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/75 md:items-center md:p-8"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-modal-title"
        data-lenis-prevent
        className="relative max-h-[92svh] w-full max-w-5xl overflow-y-auto rounded-t-3xl bg-surface md:rounded-3xl"
        initial={{ y: 48, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 32, opacity: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Close project details"
          className="absolute top-4 right-4 z-10 icon-btn bg-bg"
        >
          <X size={18} />
        </button>
        <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto p-3" tabIndex={0} aria-label="Project gallery">
          {gallery.map((g, i) => (
            <div key={i} className="aspect-video w-[85%] shrink-0 snap-center overflow-hidden rounded-xl md:w-[70%]">
              <Thumb src={g} hue={project.hue + i * 25} label={`${project.title} screenshot ${i + 1}`} />
            </div>
          ))}
        </div>
        <div className="p-6 md:p-10">
          <PlaceholderTag show={!!project.placeholder} />
          <h3 id="project-modal-title" className="h-item mt-2">
            {project.title}
          </h3>
          <p className="mt-3 text-muted">{project.tags.join(', ')}</p>
          <div className="mt-8 grid gap-8 md:grid-cols-2">
            <div>
              <h4 className="label">Problem</h4>
              <p className="mt-3 text-muted">{project.problem}</p>
            </div>
            <div>
              <h4 className="label">Solution</h4>
              <p className="mt-3 text-muted">{project.solution}</p>
            </div>
            <div>
              <h4 className="label">Stack</h4>
              <p className="mt-3 text-muted">{project.stack.join(', ')}</p>
            </div>
            <div>
              <h4 className="label">Results</h4>
              <ul className="mt-3 space-y-2 text-muted">
                {project.results.map((r, i) => (
                  <li key={i} className="flex gap-3">
                    <span className="mt-[0.7em] size-1.5 shrink-0 rounded-full bg-accent" />
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-wrap gap-4">
            <Link to={`/work/${project.slug}`} className="btn btn-primary">
              Read case study <ArrowRight size={16} />
            </Link>
            {project.liveUrl && (
              <a href={project.liveUrl} target="_blank" rel="noreferrer" className="btn btn-ghost">
                Live site <ArrowUpRight size={16} />
              </a>
            )}
            {project.repoUrl && (
              <a href={project.repoUrl} target="_blank" rel="noreferrer" className="btn btn-ghost">
                Source <ArrowUpRight size={16} />
              </a>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

/** Screenshots you scrub through by moving the pointer across them. */
function Peek({ project, onOpen }: { project: Project; onOpen: () => void }) {
  const [shot, setShot] = useState(0)
  const shots = project.gallery.length ? project.gallery : [null]
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      aria-label={`Quick look at ${project.title}`}
      className="group relative block aspect-[16/10] w-full overflow-hidden rounded-2xl bg-surface-2 lg:aspect-auto lg:h-full"
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return
        const r = e.currentTarget.getBoundingClientRect()
        setShot(Math.min(shots.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * shots.length))))
      }}
      onPointerLeave={() => setShot(0)}
    >
      <span data-shot className="absolute inset-0 block origin-left scale-110">
        {shots.map((g, i) => (
          <span
            key={i}
            className="absolute inset-0 block transition-[clip-path] duration-700 ease-out-3"
            style={{ clipPath: i <= shot ? 'inset(0 0 0 0)' : 'inset(0 0 0 100%)' }}
          >
            <Thumb src={g} hue={project.hue} label={i ? '' : project.title} className="object-left-top" />
          </span>
        ))}
      </span>
      {shots.length > 1 && (
        <span aria-hidden="true" className="absolute inset-x-5 bottom-5 flex gap-2 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          {shots.map((_, i) => (
            <span key={i} className={`h-1 flex-1 rounded-full transition-colors ${i === shot ? 'bg-[#ff6a00]' : 'bg-white/45'}`} />
          ))}
        </span>
      )}
    </button>
  )
}

export default function Projects() {
  const ref = useReveal<HTMLElement>()
  const deck = useRef<HTMLUListElement>(null)
  const [open, setOpen] = useState<Project | null>(null)

  // Cards pin and stack (CSS sticky); as the next one slides over, the one beneath sinks back.
  useEffect(() => {
    const mm = gsap.matchMedia()
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const items = gsap.utils.toArray<HTMLElement>(':scope > li', deck.current)
      items.forEach((li, i) => {
        gsap.fromTo(
          li.querySelector('[data-shot]'),
          { yPercent: -5 },
          { yPercent: 5, ease: 'none', scrollTrigger: { trigger: li, start: 'top bottom', end: 'bottom top', scrub: true } },
        )
        const next = items[i + 1]
        if (!next) return
        const st = { trigger: next, start: 'top bottom', end: 'top 12%', scrub: true }
        gsap.to(li.querySelector('article'), { scale: 0.9, rotateX: -7, y: -30, ease: 'none', scrollTrigger: st })
        gsap.to(li.querySelector('[data-shade]'), { opacity: 0.72, ease: 'none', scrollTrigger: { ...st } })
      })
    })
    return () => mm.revert()
  }, [])

  return (
    <section ref={ref} id="work" data-tone="night" data-stop="wave" data-dim="0.55" className="section">
      <div className="container-x">
        <SectionHeading title="Selected projects." placeholder={projects.some((p) => p.placeholder)} />
        <ul ref={deck} className="space-y-6 lg:space-y-[14svh]">
          {projects.map((p) => (
            <li key={p.slug} className="lg:sticky lg:top-[12svh] lg:[perspective:1400px]">
              <article className="relative grid origin-top gap-6 overflow-hidden rounded-3xl bg-surface p-3 md:p-4 lg:h-[78svh] lg:grid-cols-[1.55fr_1fr] lg:gap-10">
                <Peek project={p} onOpen={() => setOpen(p)} />
                <div className="flex flex-col p-3 pb-5 lg:py-8 lg:pr-8 lg:pl-0">
                  <p className="text-muted">{p.tags.join(', ')}</p>
                  <h3 className="h-item mt-4 !text-[clamp(2rem,1rem+2.7vw,3.6rem)] break-words">{p.title}</h3>
                  <p className="mt-5 text-lg">{p.summary}</p>
                  <ul className="mt-6 space-y-2 border-t border-line pt-5 text-muted max-lg:hidden [@media(max-height:760px)]:hidden">
                    {p.results.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                  <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4 lg:mt-auto">
                    <Link to={`/work/${p.slug}`} className="btn btn-primary">
                      Case study <ArrowRight size={18} />
                    </Link>
                    <button type="button" onClick={() => setOpen(p)} aria-haspopup="dialog" className="link-line font-semibold">
                      Quick look
                    </button>
                  </div>
                </div>
                <div data-shade aria-hidden="true" className="pointer-events-none absolute inset-0 bg-bg opacity-0" />
              </article>
            </li>
          ))}
        </ul>
      </div>
      <AnimatePresence>{open && <ProjectModal project={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </section>
  )
}
