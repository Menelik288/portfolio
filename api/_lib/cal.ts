import { booking } from '../../src/data/content.js'
import type { SlotDays } from '../../src/lib/chatTypes.js'

const API = 'https://api.cal.com/v2'

/** Free start times (ISO), grouped by date in the visitor's time zone. */
export async function getSlots(from: Date, days: number, timeZone: string): Promise<SlotDays> {
  if (!booking.calUsername) throw new Error('Live calendar not connected')
  const query = new URLSearchParams({
    username: booking.calUsername,
    eventTypeSlug: booking.eventSlug,
    start: from.toISOString(),
    end: new Date(from.getTime() + days * 86_400_000).toISOString(),
    timeZone,
  })
  const res = await fetch(`${API}/slots?${query}`, {
    headers: { 'cal-api-version': '2024-09-04' },
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error(`Calendar answered ${res.status}`)
  const { data } = (await res.json()) as { data: Record<string, { start: string }[]> }
  return Object.fromEntries(
    Object.entries(data)
      .map(([day, slots]) => [day, slots.map((s) => new Date(s.start).toISOString())] as const)
      .filter(([, slots]) => slots.length),
  )
}

export type BookingInput = { start: string; name: string; email: string; topic: string; timeZone: string }

export async function createBooking(b: BookingInput) {
  const res = await fetch(`${API}/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'cal-api-version': '2026-02-25' },
    body: JSON.stringify({
      start: b.start,
      username: booking.calUsername,
      eventTypeSlug: booking.eventSlug,
      attendee: { name: b.name, email: b.email, timeZone: b.timeZone },
      ...(b.topic && { bookingFieldsResponses: { notes: b.topic } }),
    }),
    signal: AbortSignal.timeout(20_000),
  })
  if (!res.ok) {
    console.error('cal.com booking failed', res.status, (await res.text()).slice(0, 500))
    return { ok: false as const, status: res.status }
  }
  const { data } = (await res.json()) as { data: { status: string; start: string; location?: string } }
  return {
    ok: true as const,
    pending: data.status !== 'accepted',
    start: data.start,
    location: /^https:\/\//.test(data.location ?? '') ? data.location : undefined,
  }
}
