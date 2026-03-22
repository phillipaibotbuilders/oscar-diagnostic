import type { RileyContinuationInput, RileyContinuationOutput } from "./types";
import {
  handleOutcomeABContinuation,
  OUTCOME_A_B_STATE_KEY,
} from "./continuation-handlers/outcome-a-b-continuation";

// Maps persisted stateKeys that have nested continuation options
// to their handlers. Only states with options[] need entries here.
const CONTINUATION_HANDLERS: Record<
  string,
  (input: RileyContinuationInput) => RileyContinuationOutput
> = {
  [OUTCOME_A_B_STATE_KEY]: handleOutcomeABContinuation,
};

export type ContinuationRouterResult =
  | { ok: true; output: RileyContinuationOutput }
  | { ok: false; status: number; error: string };

export function routeContinuation(
  input: RileyContinuationInput
): ContinuationRouterResult {
  const handler = CONTINUATION_HANDLERS[input.stateKey];

  if (!handler) {
    return {
      ok: false,
      status: 422,
      error: `riley.continuation.no_handler — stateKey "${input.stateKey}" does not have continuation options`,
    };
  }

  if (!input.continuationKey || typeof input.continuationKey !== "string") {
    return {
      ok: false,
      status: 400,
      error: "continuationKey is required",
    };
  }

  return { ok: true, output: handler(input) };
}
