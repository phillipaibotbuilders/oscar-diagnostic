import type { RileyChoiceInput, RileyChoiceOutput } from "../types";

// Outcome A — foundations in place, execution focus
// Choice A: Map that out with you now
// Choice B: Show you what that would look like first
// Choice C: Leave it here for now

export function handleOutcomeAChoices(input: RileyChoiceInput): RileyChoiceOutput {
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
          "Good. Let's work through it.\n\n" +
          "Start here: what does your current client acquisition look like? " +
          "Walk me through the steps you take from first contact to paid client — " +
          "and don't clean it up. I want the real version.",
        nextStateKey: "riley.outcome_a.choice_a.mapping_in_progress",
        isTerminal: false,
      };

    case "B":
      return {
        ...base,
        message:
          "Here's what a clean execution sequence looks like at your stage.\n\n" +
          "Typically it runs: clear offer → defined entry point → consistent outreach → " +
          "structured conversion → tracked outcome.\n\n" +
          "Most businesses have most of these — but not in that order, and not with the " +
          "joins between them visible. The diagnostic suggests yours is close to being there.\n\n" +
          "Do you want to work through where the joins are currently unclear?",
        options: [
          { key: "continue", label: "Yes — walk me through it" },
          { key: "leave", label: "Leave it here for now" },
        ],
        nextStateKey: "riley.outcome_a.choice_b.preview_shown",
        isTerminal: false,
      };

    case "C":
    default:
      return {
        ...base,
        message:
          "That's fine. What you've shared has been useful and the picture is reasonably clear.\n\n" +
          "Your session is saved. When you're ready to move forward, the next step will be here.",
        nextStateKey: "riley.outcome_a.choice_c.terminal",
        isTerminal: true,
      };
  }
}
