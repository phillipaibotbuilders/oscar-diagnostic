import type { RileyInput, RileyHandlerOutput } from "../types";

export function handleOutcomeC(_input: RileyInput): RileyHandlerOutput {
  return {
    message:
      "This isn't an AI problem yet. What's showing up here is a foundations gap — and that's the right thing to address first.\n\n" +
      "Clarity on the fundamentals makes everything else, including AI, significantly more useful.",
    options: [
      { key: "A", label: "Help you define that properly" },
      { key: "B", label: "Show you a simple way to map it" },
      { key: "C", label: "Leave it here" },
    ],
    nextStateKey: "riley.outcome_c.awaiting_choice",
  };
}
