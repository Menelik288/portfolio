/**
 * Basic abuse protection for public endpoints. Counts live in memory, so each
 * warm server instance keeps its own: this slows a casual abuser down. The hard
 * stop is the quota or budget on the Gemini key itself.
 */
const hits = new Map<string, number[]>()

export function limited(request: Request, bucket: string, max: number, minutes: number) {
  const now = Date.now()
  const window = minutes * 60_000
  const key = `${bucket}:${request.headers.get('x-real-ip') ?? 'local'}`
  const recent = (hits.get(key) ?? []).filter((t) => now - t < window)
  if (recent.length >= max) return true
  recent.push(now)
  hits.set(key, recent)
  if (hits.size > 5000) hits.delete(hits.keys().next().value!)
  return false
}

/** Browsers always send Origin on a POST, so other sites cannot embed this API. */
export function sameOrigin(request: Request) {
  const origin = request.headers.get('origin')
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  try {
    return !!origin && new URL(origin).host === host
  } catch {
    return false
  }
}

export function validTimeZone(tz: unknown): string {
  try {
    return new Intl.DateTimeFormat('en', { timeZone: String(tz) }).resolvedOptions().timeZone
  } catch {
    return 'UTC'
  }
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
