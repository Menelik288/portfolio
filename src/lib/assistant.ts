/** Lets any part of the page open the chat, optionally straight on a card. */
export type AssistantStart = 'booking' | undefined

export const openAssistant = (start?: AssistantStart) =>
  window.dispatchEvent(new CustomEvent<AssistantStart>('assistant:open', { detail: start }))
