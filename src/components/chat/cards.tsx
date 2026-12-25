import { useEffect, useId, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, CalendarCheck, CheckCircle2 } from 'lucide-react'
import { booking, projects } from '../../data/content'
import Shot from '../Shot'
import { track } from '../../lib/analytics'
import type { Card, SlotDays } from '../../lib/chatTypes'
import { isEmail, mailtoLink, sendContact } from '../../lib/contact'

const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
const zoneName = zone.replace(/_/g, ' ')
const fmt = (iso: string | Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(undefined, options).format(new Date(iso))
const full = (iso: string | Date) => fmt(iso, { dateStyle: 'full', timeStyle: 'short' })

const panel = 'rounded-2xl bg-bg p-4'
const chip = 'min-h-11 rounded-full px-4 text-base font-semibold ring-[1.5px] ring-inset transition-colors'
const chipOff = 'ring-line hover:ring-ink'
const chipOn = 'bg-accent text-bg ring-accent'

function Field({ label, error, children }: { label: string; error?: string; children: (props: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-e` : undefined })}
      {error && <p id={`${id}-e`} role="alert" className="mt-1 text-sm text-danger">{error}</p>}
    </div>
  )
}

const input = 'field !py-2 !text-base'

function Done({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="status" className={`${panel} flex gap-3`}>
      <CheckCircle2 className="mt-0.5 shrink-0 text-accent" />
      <div>
        <p className="font-bold">{title}</p>
        <div className="mt-1 text-muted">{children}</div>
      </div>
    </div>
  )
}

/** Nothing typed is lost when sending fails: the form stays, and this offers the visitor's own email app. */
const NotSent = ({ mailto }: { mailto: string }) => (
  <p role="alert" className="text-sm text-danger">
    That didn’t send. Please try again, or <a className="underline" href={mailto}>send it from your own email app</a>.
  </p>
)

type CardProps<K extends Card['kind']> = { card: Extract<Card, { kind: K }>; done?: string; onNote: (note: string, done: string) => void }

/** A date as a datetime-local field wants it: local time, no zone. */
const localInput = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)

function BookingCard({ card, done, onNote }: CardProps<'booking'>) {
  const [mode, setMode] = useState<'loading' | 'live' | 'request'>(booking.calUsername ? 'loading' : 'request')
  const [days, setDays] = useState<SlotDays>({})
  const [day, setDay] = useState('')
  const [slot, setSlot] = useState('')
  // The time the visitor mentioned in the chat, if it is usable
  const [wish, setWish] = useState(() => {
    const at = new Date(card.start ?? '')
    return at.getTime() > Date.now() ? localInput(at) : ''
  })
  const [name, setName] = useState(card.name ?? '')
  const [email, setEmail] = useState(card.email ?? '')
  const [topic, setTopic] = useState(card.topic ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle')
  const [problem, setProblem] = useState('')
  const [booked, setBooked] = useState<{ start: string; pending: boolean; location?: string } | null>(null)
  const [reload, setReload] = useState(0)
  const [unsent, setUnsent] = useState('')

  useEffect(() => {
    if (!booking.calUsername) return
    const abort = new AbortController()
    fetch(`/api/booking?timeZone=${encodeURIComponent(zone)}`, { signal: abort.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status))
        const found = ((await r.json()) as { days: SlotDays }).days
        if (!Object.keys(found).length) throw new Error('no free times')
        setDays(found)
        const wanted = card.start && new Date(card.start).toISOString()
        const match = wanted && Object.keys(found).find((d) => found[d].includes(wanted))
        setDay(match || Object.keys(found)[0])
        setSlot(match ? wanted : '')
        setMode('live')
      })
      .catch(() => {
        if (!abort.signal.aborted) setMode('request')
      })
    return () => abort.abort()
  }, [card.start, reload])

  const earliest = useMemo(() => {
    return localInput(new Date(Date.now() + 3_600_000))
  }, [])

  async function submit(e: FormEvent) {
    e.preventDefault()
    const found: Record<string, string> = {}
    if (mode === 'live' && !slot) found.time = 'Please pick a time.'
    if (mode === 'request' && !(new Date(wish).getTime() > Date.now())) found.time = 'Please pick a time in the future.'
    if (name.trim().length < 2) found.name = 'Please enter your name.'
    if (!isEmail(email)) found.email = 'Please enter a valid email address.'
    setErrors(found)
    setProblem('')
    setUnsent('')
    if (Object.keys(found).length) return
    setState('sending')
    try {
      if (mode === 'request') {
        const at = new Date(wish)
        const utc = at.toISOString().slice(0, 16).replace('T', ' ')
        const request = {
          kind: 'call' as const,
          name: name.trim(),
          email: email.trim(),
          message: `I’d like to book a ${booking.minutes}-minute call.\n\nPreferred time: ${full(at)} (${zoneName})\nIn UTC: ${utc}${topic ? `\nAbout: ${topic}` : ''}`,
        }
        try {
          await sendContact(request)
        } catch {
          setUnsent(mailtoLink(request))
          setState('idle')
          return
        }
        onNote(`The visitor sent a call request for ${full(at)} (${zone}). Menelik still has to confirm it.`, `Call requested for ${full(at)}`)
        setBooked({ start: at.toISOString(), pending: true })
      } else {
        const res = await fetch('/api/booking', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ start: slot, name: name.trim(), email: email.trim(), topic, timeZone: zone }),
        })
        const data = await res.json()
        if (!res.ok) {
          setState('idle')
          if (data.error === 'taken') {
            setProblem('That time couldn’t be booked, it may have just been taken. Here are the current free times.')
            setSlot('')
            setReload((n) => n + 1)
          } else setProblem('The booking didn’t go through. Please try again in a moment.')
          return
        }
        onNote(`The visitor booked a call for ${full(data.start)} (${zone})${data.pending ? ', waiting for Menelik to confirm' : ''}.`, `Call booked for ${full(data.start)}`)
        setBooked(data)
      }
      track('appointment', { mode })
      setState('done')
    } catch {
      setState('idle')
      setProblem('Something went wrong. Please try again.')
    }
  }

  if (state === 'done' && booked) {
    if (mode === 'request') {
      return (
        <Done title="Request sent">
          <p>{full(booked.start)}, {zoneName}.</p>
          <p className="mt-2">Menelik will confirm by email.</p>
        </Done>
      )
    }
    return (
      <Done title={booked.pending ? 'Request sent' : 'You’re booked'}>
        <p>{full(booked.start)}, {zoneName}.</p>
        <p className="mt-2">{booked.pending ? 'You’ll get an email once Menelik confirms.' : `A calendar invite is on its way to ${email}.`}</p>
        {booked.location && <a href={booked.location} target="_blank" rel="noreferrer" className="mt-2 inline-block font-semibold text-ink underline">Meeting link</a>}
      </Done>
    )
  }

  if (done) return <Done title={done}>{zoneName}</Done>

  return (
    <form noValidate onSubmit={submit} className={`${panel} space-y-4`}>
      <p className="flex items-center gap-2 font-bold"><CalendarCheck size={20} /> {booking.minutes}-minute call with Menelik</p>

      {mode === 'loading' && <p role="status" className="text-muted">Loading free times…</p>}

      {mode === 'live' && (
        <fieldset className="min-w-0">
          <legend className="text-sm text-muted">Times shown in {zoneName}</legend>
          <div data-lenis-prevent className="mt-2 flex gap-2 overflow-x-auto pb-2">
            {Object.keys(days).map((d) => (
              <button key={d} type="button" aria-pressed={d === day} onClick={() => { setDay(d); setSlot('') }} className={`${chip} shrink-0 ${d === day ? chipOn : chipOff}`}>
                {fmt(days[d][0], { weekday: 'short', day: 'numeric', month: 'short' })}
              </button>
            ))}
          </div>
          <div data-lenis-prevent className="mt-1 flex max-h-44 flex-wrap gap-2 overflow-y-auto">
            {(days[day] ?? []).map((s) => (
              <button key={s} type="button" aria-pressed={s === slot} onClick={() => setSlot(s)} className={`${chip} ${s === slot ? chipOn : chipOff}`}>
                {fmt(s, { timeStyle: 'short' })}
              </button>
            ))}
          </div>
          {errors.time && <p role="alert" className="mt-2 text-sm text-danger">{errors.time}</p>}
        </fieldset>
      )}

      {mode === 'request' && (
        <Field label={`Preferred time (${zoneName})`} error={errors.time}>
          {(p) => <input {...p} type="datetime-local" min={earliest} value={wish} onChange={(e) => setWish(e.target.value)} className={`${input} [color-scheme:dark] [[data-tone=ember]_&]:[color-scheme:light]`} />}
        </Field>
      )}

      {mode !== 'loading' && (
        <>
          <Field label="Name" error={errors.name}>
            {(p) => <input {...p} autoComplete="name" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} className={input} />}
          </Field>
          <Field label="Email" error={errors.email}>
            {(p) => <input {...p} type="email" autoComplete="email" maxLength={200} value={email} onChange={(e) => setEmail(e.target.value)} className={input} />}
          </Field>
          <Field label="What’s it about? (optional)">
            {(p) => <input {...p} maxLength={1000} value={topic} onChange={(e) => setTopic(e.target.value)} className={input} />}
          </Field>
          {unsent && <NotSent mailto={unsent} />}
          {problem && <p role="alert" className="text-sm text-danger">{problem}</p>}
          <button type="submit" disabled={state === 'sending'} className="btn btn-primary w-full disabled:opacity-60">
            {state === 'sending' ? 'One moment…' : mode === 'live' ? 'Book this time' : 'Request this time'}
          </button>
        </>
      )}
    </form>
  )
}

function MessageCard({ card, done, onNote }: CardProps<'message'>) {
  const [values, setValues] = useState({ name: card.name ?? '', email: card.email ?? '', message: card.message })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'failed'>('idle')
  const set = (key: keyof typeof values) => (e: { target: { value: string } }) => setValues((v) => ({ ...v, [key]: e.target.value }))

  async function submit(e: FormEvent) {
    e.preventDefault()
    const found: Record<string, string> = {}
    if (values.name.trim().length < 2) found.name = 'Please enter your name.'
    if (!isEmail(values.email)) found.email = 'Please enter a valid email address.'
    if (values.message.trim().length < 10) found.message = 'Please write at least 10 characters.'
    setErrors(found)
    if (Object.keys(found).length) return
    setState('sending')
    try {
      await sendContact({ ...values, name: values.name.trim(), email: values.email.trim() })
      track('contact_submit', { from: 'assistant' })
      onNote('The visitor sent the message.', 'Message sent')
      setState('done')
    } catch {
      setState('failed')
    }
  }

  if (state === 'done') {
    return <Done title="Message sent">Menelik will reply by email.</Done>
  }
  if (done) return <Done title={done}>Menelik will reply by email.</Done>
  return (
    <form noValidate onSubmit={submit} className={`${panel} space-y-4`}>
      <Field label="Message to Menelik" error={errors.message}>
        {(p) => <textarea {...p} data-lenis-prevent rows={6} maxLength={5000} value={values.message} onChange={set('message')} className={`${input} resize-y`} />}
      </Field>
      <Field label="Your name" error={errors.name}>
        {(p) => <input {...p} autoComplete="name" value={values.name} onChange={set('name')} className={input} />}
      </Field>
      <Field label="Your email" error={errors.email}>
        {(p) => <input {...p} type="email" autoComplete="email" value={values.email} onChange={set('email')} className={input} />}
      </Field>
      {state === 'failed' && <NotSent mailto={mailtoLink(values)} />}
      <button type="submit" disabled={state === 'sending'} className="btn btn-primary w-full disabled:opacity-60">
        {state === 'sending' ? 'Sending…' : 'Send message'}
      </button>
    </form>
  )
}

function ProjectCards({ slugs, onLeave }: { slugs: string[]; onLeave: () => void }) {
  return slugs.map((slug) => {
    const p = projects.find((x) => x.slug === slug)
    if (!p) return null
    return (
      <article key={slug} className="overflow-hidden rounded-2xl bg-bg">
        {p.thumbnail && <div className="aspect-[2/1]"><Shot src={p.thumbnail} alt="" sizes="400px" className="bg-top object-top" /></div>}
        <div className="p-4">
          <h3 className="text-xl font-bold">{p.title}</h3>
          <p className="mt-2 text-muted">{p.summary}</p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 font-semibold">
            <Link to={`/work/${slug}`} onClick={onLeave} className="inline-flex min-h-11 items-center gap-1 hover:text-accent">Case study <ArrowRight size={16} /></Link>
            {p.liveUrl && <a href={p.liveUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 hover:text-accent">Live site <ArrowUpRight size={16} /></a>}
            {p.repoUrl && <a href={p.repoUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1 hover:text-accent">Code <ArrowUpRight size={16} /></a>}
          </div>
        </div>
      </article>
    )
  })
}

/** `onLeave` runs when a link moves the page behind the panel. */
export default function CardView({ card, done, onNote, onLeave }: { card: Card; done?: string; onNote: (note: string, done: string) => void; onLeave: () => void }) {
  switch (card.kind) {
    case 'booking':
      return <BookingCard card={card} done={done} onNote={onNote} />
    case 'message':
      return <MessageCard card={card} done={done} onNote={onNote} />
    case 'projects':
      return <ProjectCards slugs={card.slugs} onLeave={onLeave} />
    case 'goto':
      return (
        <Link to={card.to} onClick={onLeave} className={`${chip} ${chipOff} inline-flex items-center gap-2`}>
          {card.label} <ArrowRight size={16} />
        </Link>
      )
    case 'sources':
      return (
        <ul className="space-y-1 text-sm text-muted" aria-label="Sources">
          {card.items.filter((s) => /^https?:\/\//.test(s.url)).map((s) => (
            <li key={s.url} className="truncate">
              <a href={s.url} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-ink">{s.title}</a>
            </li>
          ))}
        </ul>
      )
  }
}
