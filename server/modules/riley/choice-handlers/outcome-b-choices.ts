import type { RileyChoiceInput, RileyChoiceOutput } from "../types";

// Outcome B — close but not ready, stabilise fundamentals
// Choice A: Walk me through that
// Choice B: Show me a simple structure you can follow
// Choice C: Leave it here

export function handleOutcomeBChoices(input: RileyChoiceInput): RileyChoiceOutput {
  const base = {
    conversationId: input.conversationId,
    outcome: input.outcome,
    choice: input.choice,
  } as const;

  switch (input.choice) {
    case "A":
      return {
        ...base,
        message:
          "Let's work through it.\n\n" +
          "At your stage, the priority is getting three things stable before you move at pace: " +
          "a clear offer, a defined customer, and a repeatable way to reach them.\n\n" +
          "Which of those feels least clear to you right now?",
        nextStateKey: "riley.outcome_b.choice_a.walkthrough_in_progress",
        isTerminal: false,
      };

    case "B":
      return {
        ...base,
        message:
          "Here's a simple way to think about it.\n\n" +
          "There are three things that need to be stable before anything else is worth optimising:\n\n" +
          "01 — A clear offer. One thing, clearly described, with a specific result.\n" +
          "02 — A defined customer. Not a broad demographic — a specific type of person or business.\n" +
          "03 — A repeatable reach. A consistent way to get in front of that customer.\n\n" +
          "When all three are clear, the rest of the work becomes significantly more straightforward.\n\n" +
          "Where does yours currently sit?",
        nextStateKey: "riley.outcome_b.choice_b.structure_shown",
        isTerminal: false,
      };

    case "C":
    default:
      return {
        ...base,
        message:
          "That's fine. The priority when you return is stabilising the fundamentals — " +
          "not accelerating past them.\n\n" +
          "Your session is saved.",
        nextStateKey: "riley.outcome_b.choice_c.terminal",
        isTerminal: true,
      };
  }
}
