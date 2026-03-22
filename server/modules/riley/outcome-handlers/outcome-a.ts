import type { RileyInput, RileyHandlerOutput } from "../types";

export function handleOutcomeA(_input: RileyInput): RileyHandlerOutput {
  return {
    message:
      "What you've shared points clearly. The foundations are in place — the question now is execution sequence.\n\n" +
      "There's a logical order to this. Getting it right at the start saves significant effort later.",
    options: [
      { key: "A", label: "Map that out with you now" },
      { key: "B", label: "Show you what that would look like first" },
      { key: "C", label: "Leave it here for now" },
    ],
    nextStateKey: "riley.outcome_a.awaiting_choice",
  };
}
