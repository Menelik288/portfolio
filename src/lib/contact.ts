import { site } from '../data/content'

export type ContactFields = { name: string; email: string; message: string }
type Outgoing = ContactFields & { kind?: 'message' | 'call'; website?: string }

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())

/** Emails Menelik from the server. Throws if it could not be sent. */
export async function sendContact({ kind = 'message', ...values }: Outgoing) {
  const res = await fetch(site.contactEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ kind, ...values }),
    signal: AbortSignal.timeout(30_000),
  })
  if (!res.ok) throw new Error(String(res.status))
}

/** The same message for the visitor's own email app: the way out when sending fails. */
export const mailtoLink = ({ kind = 'message', name, email, message }: Outgoing) =>
  `mailto:${site.contact.email}?subject=${encodeURIComponent(`${kind === 'call' ? 'Call request' : 'Portfolio message'} from ${name}`)}&body=${encodeURIComponent(`${message}\n\n${name} (${email})`)}`
