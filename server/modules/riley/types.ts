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
  key: "A" | "B" | "C";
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
