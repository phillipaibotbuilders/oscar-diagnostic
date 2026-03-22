import type { RileyInput, RileyOutput } from "./types";
import { handleOutcomeA } from "./outcome-handlers/outcome-a";
import { handleOutcomeB } from "./outcome-handlers/outcome-b";
import { handleOutcomeC } from "./outcome-handlers/outcome-c";

const HANDLERS = {
  A: handleOutcomeA,
  B: handleOutcomeB,
  C: handleOutcomeC,
} as const;

export function orchestrate(input: RileyInput): RileyOutput {
  const handler = HANDLERS[input.outcome];

  if (!handler) {
    throw new Error(`Riley orchestrator: unknown outcome "${input.outcome}"`);
  }

  const result = handler(input);

  return {
    conversationId: input.conversationId,
    outcome: input.outcome,
    ...result,
  };
}
