// ─── Oscar Entry Bootstrap Contract v1.0 ──────────────────────────────────────
//
// Implements client-side bootstrap for GUIDED_SCENARIO entry into Oscar.
//
// DETERMINISTIC FIREWALL DECLARATION
// -----------------------------------
// SdobMetadata is typed and namespaced as non-authoritative, non-scoring
// metadata. It MUST NOT be passed to or accessed by any deterministic path:
//   ✗  scoring functions
//   ✗  domain quality logic
//   ✗  readiness logic
//   ✗  lane classification
//   ✗  report builder
//   ✗  marker emission logic
//   ✗  trajectory logic
//   ✗  any deterministic outcome path
//
// ONLY ALLOWED CONSUMER:
//   ✓  tone / phrasing wrapper layer at early interaction stage (Vortex-side)
//
// INFLUENCE DECAY
// ---------------
// SDOB influence expires after early interaction phase completes.
// Runtime expiry is enforced by Vortex Runtime.
// sdob_expired is set to false at bootstrap time; Vortex flips it true
// after early interaction phase. This repo declares the contract only.
//
// AUDIT
// -----
// auditBootstrap() logs governance fields to console (not participant UI).
// These fields enable non-interference verification.

// ─── Canonical Types ──────────────────────────────────────────────────────────

export type EntryMode = "DIRECT" | "GUIDED_SCENARIO";

export type ScenarioId =
  | "scenario-01"
  | "scenario-02"
  | "scenario-03"
  | "scenario-04"
  | "scenario-05"
  | "scenario-06"
  | "scenario-07";

export type DecisionSignal = "accept" | "explore" | "resist";

export type PressureHint =
  | "operator_dependency"
  | "scaling_constraint"
  | "market_absence"
  | "reactive_instability"
  | "margin_erosion"
  | "inconsistent_execution"
  | "strategic_fragmentation";

export type PostureHint = "aware" | "curious" | "defensive";
export type ConfidenceHint = "high" | "medium" | "low";

/**
 * SDOB metadata — subjective, non-authoritative, non-scoring.
 *
 * Firewall: this type must not be imported or referenced by any module
 * responsible for scoring, classification, lane logic, readiness, or
 * report generation.
 *
 * _firewall is a structural brand tag removed before Vortex serialisation.
 */
export interface SdobMetadata {
  readonly _firewall: "sdob_non_scoring_metadata";
  readonly mode: "guided_scenario";
  readonly source: "guided_scenarios";
  readonly scenario_id: ScenarioId;
  readonly decision_signal: DecisionSignal;
  readonly pressure_hint: PressureHint;
  readonly posture_hint: PostureHint;
  readonly confidence_hint: ConfidenceHint;
}

/** Safe outbound shape — _firewall brand stripped for Vortex handoff */
export type VortexEntryContext = Omit<SdobMetadata, "_firewall">;

export interface DirectEntry {
  readonly entry_mode: "DIRECT";
  readonly entry_context: null;
}

export interface GuidedScenarioEntry {
  readonly entry_mode: "GUIDED_SCENARIO";
  readonly entry_context: SdobMetadata;
  /**
   * Influence decay flag.
   * Starts false at bootstrap time.
   * Vortex Runtime sets to true after early interaction phase completes.
   * SDOB influence must not persist beyond that boundary.
   */
  readonly sdob_expired: false;
}

export type EntryBootstrap = DirectEntry | GuidedScenarioEntry;

// ─── Mappings ─────────────────────────────────────────────────────────────────

const VALID_SCENARIOS = new Set<ScenarioId>([
  "scenario-01",
  "scenario-02",
  "scenario-03",
  "scenario-04",
  "scenario-05",
  "scenario-06",
  "scenario-07",
]);

const VALID_DECISIONS = new Set<DecisionSignal>(["accept", "explore", "resist"]);

const SCENARIO_TO_PRESSURE: Record<ScenarioId, PressureHint> = {
  "scenario-01": "operator_dependency",
  "scenario-02": "scaling_constraint",
  "scenario-03": "market_absence",
  "scenario-04": "reactive_instability",
  "scenario-05": "margin_erosion",
  "scenario-06": "inconsistent_execution",
  "scenario-07": "strategic_fragmentation",
};

const DECISION_TO_POSTURE: Record<DecisionSignal, PostureHint> = {
  accept:  "aware",
  explore: "curious",
  resist:  "defensive",
};

const DECISION_TO_CONFIDENCE: Record<DecisionSignal, ConfidenceHint> = {
  accept:  "high",
  explore: "medium",
  resist:  "low",
};

// ─── Builder ──────────────────────────────────────────────────────────────────

const DIRECT: DirectEntry = { entry_mode: "DIRECT", entry_context: null };

/**
 * Build a typed entry bootstrap from raw URL query params.
 *
 * Rules:
 * - All three params (scenario, decision, source) must be present and valid.
 * - Any invalid, unknown, or missing value → DIRECT entry, no entry_context.
 * - Never throws. Fail-safe always returns a usable bootstrap.
 */
export function buildEntryBootstrap(
  rawScenario: string | null | undefined,
  rawDecision: string | null | undefined,
  rawSource:   string | null | undefined,
): EntryBootstrap {
  try {
    const scenario = rawScenario as ScenarioId;
    const decision = rawDecision as DecisionSignal;

    if (
      !VALID_SCENARIOS.has(scenario) ||
      !VALID_DECISIONS.has(decision) ||
      rawSource !== "guided_scenarios"
    ) {
      return DIRECT;
    }

    return {
      entry_mode:   "GUIDED_SCENARIO",
      sdob_expired: false,
      entry_context: {
        _firewall:        "sdob_non_scoring_metadata",
        mode:             "guided_scenario",
        source:           "guided_scenarios",
        scenario_id:      scenario,
        decision_signal:  decision,
        pressure_hint:    SCENARIO_TO_PRESSURE[scenario],
        posture_hint:     DECISION_TO_POSTURE[decision],
        confidence_hint:  DECISION_TO_CONFIDENCE[decision],
      },
    };
  } catch {
    return DIRECT;
  }
}

// ─── Vortex Handoff Serialiser ────────────────────────────────────────────────
//
// Strips the _firewall brand tag before sending to Vortex.
// Produces the outbound contract payload fields only.
//
// Contract:
//   DIRECT          → { origin: "OSCAR_DIRECT" }
//   GUIDED_SCENARIO → { origin: "OSCAR_GUIDED_SCENARIO", entry_context: {...} }
//
// entry_context in the outbound payload is:
//   - context metadata only
//   - NOT a scoring input
//   - NOT an outcome input
// Vortex Runtime is responsible for enforcing firewall on its side.

export function serialiseBootstrapForVortex(
  bootstrap: EntryBootstrap,
): { origin: string; entry_context?: VortexEntryContext } {
  if (bootstrap.entry_mode === "DIRECT" || !bootstrap.entry_context) {
    return { origin: "OSCAR_DIRECT" };
  }

  const { _firewall, ...safeContext } = bootstrap.entry_context;
  void _firewall;

  return {
    origin:        "OSCAR_GUIDED_SCENARIO",
    entry_context: safeContext,
  };
}

// ─── Audit Logger ────────────────────────────────────────────────────────────
//
// Governance verification log — internal only, never surfaced to participant UI.
// Fields enable auditing of non-interference with deterministic paths.

export function auditBootstrap(bootstrap: EntryBootstrap): void {
  const sdob_present = bootstrap.entry_mode === "GUIDED_SCENARIO";
  const ctx =
    bootstrap.entry_mode === "GUIDED_SCENARIO" ? bootstrap.entry_context : null;

  console.log("[OSCAR-BOOTSTRAP] audit:", {
    entry_mode:          bootstrap.entry_mode,
    sdob_present,
    scenario_id:         ctx?.scenario_id    ?? null,
    decision_signal:     ctx?.decision_signal ?? null,
    sdob_used_in:        sdob_present ? ["tone_wrapper"] : [],
    sdob_firewall_active: true,
    sdob_expired:        sdob_present
                           ? (bootstrap as GuidedScenarioEntry).sdob_expired
                           : null,
  });
}
