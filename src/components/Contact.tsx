import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, CheckCircle2, Download, MapPin, Send } from 'lucide-react'
import { site } from '../data/content'
import { track } from '../lib/analytics'
import { pulseAt } from '../lib/stage'
import { useReveal } from '../lib/useReveal'
import { Magnetic, PlaceholderTag, SectionHeading } from './ui'

type Fields = { name: string; email: string; message: string }
const empty: Fields = { name: '', email: '', message: '' }

function validate(v: Fields) {
  const e: Partial<Fields> = {}
  if (v.name.trim().length < 2) e.name = 'Please enter your name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = 'Please enter a valid email address.'
  if (v.message.trim().length < 10) e.message = 'Please write at least 10 characters.'
  return e
}

export default function Contact() {
  const ref = useReveal<HTMLElement>()
  const [values, setValues] = useState(empty)
  const [errors, setErrors] = useState<Partial<Fields>>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')
  const c = site.contact

  async function onSubmit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const e = validate(values)
    setErrors(e)
    if (Object.keys(e).length) {
      const first = Object.keys(e)[0]
      ev.currentTarget.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
      return
    }
    setStatus('sending')
    try {
      if (site.contactEndpoint) {
        const res = await fetch(site.contactEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(values),
        })
        if (!res.ok) throw new Error(String(res.status))
      } else {
        // No endpoint configured: hand the message to the visitor's own email app.
        const subject = encodeURIComponent(`Portfolio enquiry from ${values.name}`)
        const body = encodeURIComponent(`${values.message}\n\n— ${values.name} (${values.email})`)
        window.location.href = `mailto:${c.email}?subject=${subject}&body=${body}`
      }
      track('contact_submit')
      pulseAt(window.innerWidth / 2, window.innerHeight / 2, 2)
      setStatus('sent')
      setValues(empty)
    } catch {
      setStatus('failed')
    }
  }

  const field = (name: keyof Fields, label: string, props: Record<string, unknown> = {}) => {
    const Tag = name === 'message' ? 'textarea' : 'input'
    const err = errors[name]
    return (
      <div>
        <label htmlFor={`cf-${name}`} className="block font-semibold">
          {label}
        </label>
        <Tag
          id={`cf-${name}`}
          name={name}
          value={values[name]}
          onChange={(e: { target: { value: string } }) => {
            setValues((v) => ({ ...v, [name]: e.target.value }))
            if (err) setErrors((x) => ({ ...x, [name]: undefined }))
          }}
          aria-invalid={!!err}
          aria-describedby={err ? `cf-${name}-err` : undefined}
          className={`field ${err ? '!border-danger' : ''}`}
          {...props}
        />
        <AnimatePresence>
          {err && (
            <motion.p
              id={`cf-${name}-err`}
              role="alert"
              className="mt-2 text-sm text-danger"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              {err}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    )
  }

  const links = [
    { label: 'LinkedIn', href: c.linkedin },
    { label: 'GitHub', href: c.github },
    ...(c.instagram ? [{ label: 'Instagram', href: c.instagram }] : []),
  ]

  return (
    <section ref={ref} id="contact" data-tone="night" data-stop="disk" data-anchor="#disk" className="section relative overflow-x-clip">
      <div id="disk" aria-hidden="true" className="absolute top-[7svh] left-1/2 h-[36svh] w-[36svh] -translate-x-1/2 md:top-[4svh] md:left-[72%] md:h-[70svh] md:w-[70svh]" />
      <div data-drifter aria-hidden="true" className="absolute top-[12svh] right-[4vw] h-[16svh] w-[16svh] md:top-[10svh] md:right-[8vw] md:h-[24svh]" />
      <div className="container-x relative">
        <SectionHeading
          title="Have a project in mind?"
          intro="I’m always up for talking about software, open source, AI and building useful products."
          placeholder={c.placeholder}
          className="flex flex-col max-md:pt-[36svh] md:min-h-[62svh] md:justify-center"
        />
        <div className="grid gap-16 lg:grid-cols-[1fr_1.1fr] lg:gap-24">
          <div data-reveal>
            <a href={`mailto:${c.email}`} className="link-line text-[clamp(1.15rem,0.8rem+1.5vw,2rem)] font-bold tracking-[-0.02em] break-all">
              {c.email}
            </a>
            <ul className="mt-10">
              {links.map(({ label, href }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between border-t border-line py-5 text-2xl font-semibold transition-[padding,color] duration-500 ease-out-3 hover:pl-4 hover:text-accent"
                  >
                    {label}
                    <ArrowUpRight className="transition-transform duration-500 ease-out-3 group-hover:rotate-45" />
                  </a>
                </li>
              ))}
              {c.location && (
                <li className="flex items-center gap-3 border-t border-line py-5 text-muted">
                  <MapPin size={20} /> {c.location}
                </li>
              )}
            </ul>
            {site.resumeUrl ? (
              <a href={site.resumeUrl} download className="btn btn-ghost mt-6">
                <Download size={18} /> Download résumé
              </a>
            ) : (
              <div className="mt-6">
                <PlaceholderTag label="Résumé PDF not added yet" />
              </div>
            )}
          </div>

          <div data-reveal>
            <AnimatePresence mode="wait" initial={false}>
              {status === 'sent' ? (
                <motion.div
                  key="ok"
                  role="status"
                  className="flex min-h-[380px] flex-col items-start justify-center"
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <CheckCircle2 size={56} className="text-accent" />
                  <h3 className="h-item mt-6">{site.contactEndpoint ? 'Thanks — message received.' : 'Almost there.'}</h3>
                  <p className="mt-4 max-w-sm text-muted">
                    {site.contactEndpoint
                      ? 'I’ll get back to you soon.'
                      : `Your email app should have opened with the message ready to send. If it didn’t, email ${c.email} directly.`}
                  </p>
                  <button type="button" className="btn btn-ghost mt-8" onClick={() => setStatus('idle')}>
                    Send another
                  </button>
                </motion.div>
              ) : (
                <motion.form key="form" noValidate onSubmit={onSubmit} className="space-y-9" exit={{ opacity: 0, y: -40 }}>
                  <div className="grid gap-9 sm:grid-cols-2">
                    {field('name', 'Name', { type: 'text', autoComplete: 'name', placeholder: 'Your name' })}
                    {field('email', 'Email', { type: 'email', autoComplete: 'email', placeholder: 'you@company.com' })}
                  </div>
                  {field('message', 'Message', { rows: 4, placeholder: 'What are you working on?' })}
                  {status === 'failed' && (
                    <p role="alert" className="text-danger">
                      Something went wrong sending your message. Please try again or email me directly.
                    </p>
                  )}
                  <Magnetic>
                    <button type="submit" disabled={status === 'sending'} className="btn btn-primary min-h-14 px-8 text-lg disabled:opacity-60">
                      {status === 'sending' ? 'Sending…' : 'Send message'} <Send size={18} />
                    </button>
                  </Magnetic>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}
