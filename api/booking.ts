import { z } from 'zod'
import { booking } from '../src/data/content.js'
import { createBooking, getSlots } from './_lib/cal.js'
import { json, limited, sameOrigin, validTimeZone } from './_lib/guard.js'

/** Free times for the next two weeks. */
export async function GET(request: Request) {
  if (!booking.calUsername) return json({ error: 'not_connected' }, 503)
  if (limited(request, 'slots', 60, 10)) return json({ error: 'busy' }, 429)
  const timeZone = validTimeZone(new URL(request.url).searchParams.get('timeZone'))
  try {
    return json({ days: await getSlots(new Date(), 14, timeZone) })
  } catch (e) {
    console.error(e)
    return json({ error: 'unavailable' }, 502)
  }
}

const Body = z.object({
  start: z.iso.datetime(),
  name: z.string().trim().min(2).max(100),
  email: z.email().max(200),
  topic: z.string().trim().max(1000),
  timeZone: z.string().max(80),
})

/** Books a time. Only ever called by the visitor pressing the button, never by the model. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403)
  if (!booking.calUsername) return json({ error: 'not_connected' }, 503)
  const body = Body.safeParse(await request.json().catch(() => null))
  if (!body.success || new Date(body.data.start) < new Date()) return json({ error: 'invalid' }, 400)
  if (limited(request, 'book', 5, 60)) return json({ error: 'busy' }, 429)
  try {
    const result = await createBooking({ ...body.data, timeZone: validTimeZone(body.data.timeZone) })
    if (result.ok) return json(result)
    return json({ error: result.status < 500 ? 'taken' : 'unavailable' }, result.status < 500 ? 409 : 502)
  } catch (e) {
    console.error(e)
    return json({ error: 'unavailable' }, 502)
  }
}
