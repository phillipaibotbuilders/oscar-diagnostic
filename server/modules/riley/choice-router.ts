import type { RileyChoiceInput, RileyChoiceOutput } from "./types";
import { handleOutcomeAChoices } from "./choice-handlers/outcome-a-choices";
import { handleOutcomeBChoices } from "./choice-handlers/outcome-b-choices";
import { handleOutcomeCChoices } from "./choice-handlers/outcome-c-choices";

const CHOICE_HANDLERS = {
  A: handleOutcomeAChoices,
  B: handleOutcomeBChoices,
  C: handleOutcomeCChoices,
} as const;

export function routeChoice(input: RileyChoiceInput): RileyChoiceOutput {
  const handler = CHOICE_HANDLERS[input.outcome];

  if (!handler) {
    throw new Error(
      `Riley choice router: unknown outcome "${input.outcome}". Must be A, B, or C.`
    );
  }

  if (!["A", "B", "C"].includes(input.choice)) {
    throw new Error(
      `Riley choice router: unknown choice "${input.choice}". Must be A, B, or C.`
    );
  }

  return handler(input);
}
