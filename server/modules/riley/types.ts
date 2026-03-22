export type CommercialStrength = "weak" | "moderate" | "strong";
export type OutcomeKey = "A" | "B" | "C";
export type ReadinessLevel = "low" | "medium" | "high";

export type RileyInput = {
  conversationId: number;
  outcome: OutcomeKey;
  commercial: {
    offer_clarity: CommercialStrength;
    customer_definition: CommercialStrength;
    lead_generation: CommercialStrength;
    conversion: CommercialStrength;
    systems_tracking: CommercialStrength;
    overall_tier: CommercialStrength;
  };
  readinessLevel?: ReadinessLevel;
};

export type RileyOption = {
  // Top-level choices use "A" | "B" | "C".
  // Nested continuation options use semantic keys ("continue" | "leave") to
  // prevent ambiguity with top-level outcome choice routing.
  key: string;
  label: string;
};

export type RileyHandlerOutput = {
  message: string;
  options: RileyOption[];
  nextStateKey: string;
};

export type RileyOutput = {
  conversationId: number;
  outcome: OutcomeKey;
} & RileyHandlerOutput;

// ── Choice Layer ────────────────────────────────────────────────────────────

export type RileyChoiceInput = {
  conversationId: number;
  outcome: OutcomeKey;  // which Riley outcome was assigned (A / B / C)
  choice: OutcomeKey;   // which option the user selected (A / B / C)
};

export type RileyChoiceOutput = {
  conversationId: number;
  outcome: OutcomeKey;
  choice: OutcomeKey;
  message: string;
  options?: RileyOption[];  // present only when the path continues with a next step
  nextStateKey: string;
  isTerminal: boolean;      // true for "Leave it here" paths — no further action expected
};

// ── State Layer ──────────────────────────────────────────────────────────────

export type { RileyStateRecord } from "@shared/schema";

// ── Continuation Layer ────────────────────────────────────────────────────────

export type RileyContinuationInput = {
  conversationId: number;
  stateKey: string;        // current nextStateKey the caller believes they are at
  continuationKey: string; // semantic key ("continue" | "leave")
};

export type RileyContinuationOutput = {
  conversationId: number;
  stateKey: string;
  continuationKey: string;
  message: string;
  nextStateKey: string;
  isTerminal: boolean;
};
