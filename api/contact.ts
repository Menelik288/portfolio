import { createHash } from 'node:crypto'
import nodemailer from 'nodemailer'
import { z } from 'zod'
import { site } from '../src/data/content.js'
import { json, limited, sameOrigin } from './_lib/guard.js'

const Body = z.object({
  kind: z.enum(['message', 'call']),
  name: z.string().trim().min(2).max(100),
  email: z.email().max(200),
  message: z.string().trim().min(10).max(7000),
  /** Hidden from people; only bots fill it in. */
  website: z.string().max(500).optional(),
})

/** Messages that just went out, so pressing send twice delivers one email. */
const delivered = new Map<string, number>()

/** Emails the owner from the owner's own Gmail account. The recipient is fixed here, so this can never be used to write to anyone else. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403)
  const body = Body.safeParse(await request.json().catch(() => null))
  if (!body.success) return json({ error: 'invalid' }, 400)
  const { kind, name, email, message, website } = body.data
  // A bot gets the same answer as a person, so it has nothing to learn from
  if (website) {
    console.warn('contact: dropped a message with the hidden field filled in')
    return json({ ok: true })
  }
  // Google shows app passwords in groups of four; the spaces are not part of them
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s/g, '')
  if (!pass) {
    console.error('contact: GMAIL_APP_PASSWORD is not set')
    return json({ error: 'not_connected' }, 503)
  }
  if (limited(request, 'contact', 8, 60)) return json({ error: 'busy' }, 429)

  const id = createHash('sha256').update(JSON.stringify([kind, name, email, message])).digest('hex')
  if (Date.now() - (delivered.get(id) ?? 0) < 10 * 60_000) return json({ ok: true })

  const user = process.env.GMAIL_USER || site.contact.email
  const oneLine = name.replace(/\s+/g, ' ')
  const transport = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user, pass },
    connectionTimeout: 8_000,
    greetingTimeout: 8_000,
    socketTimeout: 12_000,
  })
  try {
    await transport.sendMail({
      from: { name: `${oneLine} (portfolio)`, address: user },
      to: site.contact.email,
      // Pressing Reply writes to the visitor
      replyTo: { name: oneLine, address: email },
      subject: `${kind === 'call' ? 'Call request' : 'Portfolio message'} from ${oneLine}`,
      text: `${message}\n\n--\n${oneLine}\n${email}\nSent from your portfolio. Reply to this email to answer them.`,
    })
    if (delivered.size > 500) delivered.clear()
    delivered.set(id, Date.now())
    return json({ ok: true })
  } catch (e) {
    const { code, message: detail } = e as { code?: string; message?: string }
    console.error('contact:', code, detail?.slice(0, 300))
    return json({ error: 'unavailable' }, 502)
  }
}
