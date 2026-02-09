import type { Message } from "@shared/schema";

let storedTranscript: Message[] | null = null;

export function storeTranscript(messages: Message[]): void {
  storedTranscript = [...messages];
}

export function getTranscript(): Message[] | null {
  return storedTranscript;
}

export function clearTranscript(): void {
  storedTranscript = null;
}
