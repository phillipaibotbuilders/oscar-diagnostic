import type { RileyContinuationInput, RileyContinuationOutput } from "../types";

// Handles the nested continuation from Outcome A → Choice B (preview_shown state).
// continuationKey "continue" → begin the detailed walkthrough
// continuationKey "leave"   → graceful close

export const OUTCOME_A_B_STATE_KEY = "riley.outcome_a.choice_b.preview_shown";

export function handleOutcomeABContinuation(
  input: RileyContinuationInput
): RileyContinuationOutput {
  const base = {
    conversationId: input.conversationId,
    stateKey: input.stateKey,
    continuationKey: input.continuationKey,
  };

  switch (input.continuationKey) {
    case "continue":
      return {
        ...base,
        message:
          "Good. Let's work through it.\n\n" +
          "Walk me through your current client acquisition — from first contact to paid client. " +
          "Don't clean it up. I want the real version.",
        nextStateKey: "riley.outcome_a.choice_b.continuation.in_progress",
        isTerminal: false,
      };

    case "leave":
    default:
      return {
        ...base,
        message:
          "That's fine. Your session is saved. When you're ready to move forward, " +
          "the next step will be here.",
        nextStateKey: "riley.outcome_a.choice_b.continuation.terminal",
        isTerminal: true,
      };
  }
}
