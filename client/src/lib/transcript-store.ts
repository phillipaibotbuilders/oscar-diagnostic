import type { Message } from "@shared/schema";

let storedTranscript: Message[] | null = null;
let storedConversationId: number | null = null;

export function storeTranscript(messages: Message[], conversationId: number): void {
  storedTranscript = [...messages];
  storedConversationId = conversationId;
}

export function getTranscript(conversationId?: number): Message[] | null {
  if (conversationId !== undefined && storedConversationId !== conversationId) {
    return null;
  }
  return storedTranscript;
}

export function clearTranscript(): void {
  storedTranscript = null;
  storedConversationId = null;
}
