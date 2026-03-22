import type { RileyInput, RileyHandlerOutput } from "../types";

export function handleOutcomeB(_input: RileyInput): RileyHandlerOutput {
  return {
    message:
      "You're closer than most. But a few of the fundamentals need to be stable before pace becomes useful.\n\n" +
      "Moving quickly on unclear foundations tends to compound the problem rather than solve it.",
    options: [
      { key: "A", label: "Walk through that with you" },
      { key: "B", label: "Show you a simple structure you can follow" },
      { key: "C", label: "Leave it here" },
    ],
    nextStateKey: "riley.outcome_b.awaiting_choice",
  };
}
