import type { RileyChoiceInput, RileyChoiceOutput } from "../types";

// Outcome C — foundations gap, reframe from AI
// Choice A: Help me define that properly
// Choice B: Show me a simple way to map it
// Choice C: Leave it here

export function handleOutcomeCChoices(input: RileyChoiceInput): RileyChoiceOutput {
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
          "Let's start at the beginning.\n\n" +
          "The most important thing to get clear at this stage is who you are actually " +
          "solving a problem for. Not broadly — specifically.\n\n" +
          "Describe your best client to me. The one where the work felt clean, " +
          "the outcome was clear, and the engagement was straightforward.",
        nextStateKey: "riley.outcome_c.choice_a.definition_in_progress",
        isTerminal: false,
      };

    case "B":
      return {
        ...base,
        message:
          "Here's a straightforward way to map it.\n\n" +
          "Start with three questions:\n\n" +
          "01 — Who has the problem you solve? Describe one specific type of person or business.\n" +
          "02 — What is the problem, in their words — not yours?\n" +
          "03 — What does the outcome look like when the problem is solved?\n\n" +
          "When those three are clear, everything else — including whether AI becomes " +
          "relevant — becomes significantly more useful to discuss.",
        nextStateKey: "riley.outcome_c.choice_b.map_shown",
        isTerminal: false,
      };

    case "C":
    default:
      return {
        ...base,
        message:
          "That's fine. What's clear from this session is that the foundations need to come " +
          "before the AI conversation — and that's the right place to start.\n\n" +
          "Your session is saved.",
        nextStateKey: "riley.outcome_c.choice_c.terminal",
        isTerminal: true,
      };
  }
}
