/** Shared by the chat API and the chat panel. */

/** Interactive cards the assistant can put in the conversation. Nothing in a card is sent until the visitor presses its button. */
export type Card =
  | { kind: 'projects'; slugs: string[] }
  | { kind: 'booking'; topic?: string; name?: string; email?: string; start?: string }
  | { kind: 'message'; name?: string; email?: string; message: string }
  | { kind: 'goto'; to: string; label: string }
  | { kind: 'sources'; items: { title: string; url: string }[] }

/** One line of the newline-delimited JSON stream from POST /api/chat. */
export type ChatEvent =
  | { t: 'text'; d: string }
  | { t: 'status'; d: string }
  | { t: 'card'; card: Card }
  | { t: 'error'; code: 'offline' | 'busy' | 'failed'; d: string }
  | { t: 'done' }

export type ChatRequest = {
  messages: { role: 'user' | 'assistant'; content: string }[]
  timeZone: string
  path: string
  section: string
}

export const MAX_INPUT = 8000

export type SlotDays = Record<string, string[]>
