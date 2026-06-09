import { vortexFetch } from "./vortex";

export interface DomainScore {
  domain: string;
  score: number;
  max: number;
}

export interface NextStep {
  lane: string;
  message: string;
  ctaText: string;
  subtext?: string;
  nextStepText?: string;
  ctaUrl?: string;
}

// ─── Operational Interpretation types ─────────────────────────────────────────
//
// Consumed from Vortex result.interpretation.operational.
// These types are rendering contracts only — no content is derived here.

export interface OperationalScaleDimensions {
  TEAM_COMPLEXITY: number;
  DECISION_LAYERS: number;
  SYSTEM_DENSITY: number;
  OPERATIONAL_LOAD: number;
  RISK_EXPOSURE: number;
}

export interface OperationalScale {
  score: number;
  classification: "SME_SIMPLE" | "SME_GROWING" | "MID_MARKET" | "ENTERPRISE";
  dimensions: OperationalScaleDimensions;
  narrative: string;
}

export type RecommendedPath = "SELF_DIRECTED" | "GUIDED" | "FULL_IMPLEMENTATION";

export interface PathwayRecommendation {
  recommended_path: RecommendedPath;
  recommendation_basis: string;
  narrative: string;
}

export interface OfferMapping {
  pricing_band: string;
  delivery_scope: string;
}

export interface OperationalInterpretation {
  operational_scale: OperationalScale;
  pathway_recommendation: PathwayRecommendation;
  offer_mapping: OfferMapping;
}

/**
 * Report data as returned by Vortex Runtime.
 *
 * All fields are populated directly from the runtime response.
 * Empty string means runtime returned empty — the UI renders nothing.
 * Empty array means runtime returned no items — the section is not rendered.
 *
 * positioning     = Section 6 — render exactly if present
 * nextStep        = Section 7 — Single Action Anchor, render exactly if present
 * structuralPatternAlignment — render full block if present; omit entirely if null/absent
 * interpretation  = null when runtime did not return interpretation data;
 *                   OperationalInterpretationPanel and DecisionPathwaysPanel
 *                   must not render when null.
 */
export interface ReportData {
  conversationId: number;
  hasRealDomainScores: boolean;
  executiveNarrative: string;
  keySignals: string[];
  signalDistribution: string;
  adoptionPersonality: string;
  realitySummary: string;
  positioning: string;
  domainScores: DomainScore[];
  highestRiskDomains: string[];
  governanceTensions: string[];
  domainObservations: string[];
  structuralPatternAlignment: string | null;
  recommendedActions: string[];
  nextGovernanceMove: string;
  reflectionQuestion: string;
  nextStep?: NextStep;
  interpretation: OperationalInterpretation | null;
}

// ─── Founder Review lifecycle types ───────────────────────────────────────────
//
// ImmediateSummary — returned by Vortex on /complete and on /report while
//   the full report is under Founder Review.
// ReportRetrievalResult — discriminated union for all report-fetch outcomes.
//   Consumers must switch on `.state` before accessing any report content.

export interface ImmediateSummary {
  content: string;
  status: string;
  version: number;
}

export type ReportRetrievalResult =
  | { state: "READY"; report: ReportData }
  | { state: "UNDER_REVIEW"; immediateSummary: ImmediateSummary | null; reportStatus: string }
  | { state: "INCOMPLETE" };

// ─── Canonical domain label set ───────────────────────────────────────────────
// Used for radar chart axis labels only.
// Scores always come from Vortex — these labels are not fabricated.
export const CANONICAL_DOMAIN_NAMES = [
  "Executive Accountability",
  "Decision Accountability",
  "Governance Framework",
  "Operational Control",
  "Governance Discipline",
  "Shadow AI Activity",
  "Data Exposure Risk",
] as const;

// ─── Trace-tag sanitisation ───────────────────────────────────────────────────
// Strips internal runtime audit markers from display strings.
// This does not alter diagnostic content — it removes non-display metadata.
const TRACE_PATTERNS = [
  /\[trace:[^\]]*\]/gi,
  /\[sentinel:[^\]]*\]/gi,
  /\[marker:[^\]]*\]/gi,
  /\[audit:[^\]]*\]/gi,
  /\bsentinel_id\s*[:=]\s*\S+/gi,
  /\btrace_id\s*[:=]\s*\S+/gi,
  /\bmarker_id\s*[:=]\s*\S+/gi,
];

function sanitizeString(val: unknown): string {
  if (typeof val !== "string") return "";
  let result = val;
  for (const pattern of TRACE_PATTERNS) {
    result = result.replace(pattern, "");
  }
  return result.replace(/\s{2,}/g, " ").trim();
}

function sanitizeStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .map((item) => sanitizeString(item))
    .filter((s) => s.length > 0);
}

function isValidDomainScores(val: unknown): val is DomainScore[] {
  if (!Array.isArray(val)) return false;
  return val.every(
    (item) =>
      item &&
      typeof item === "object" &&
      typeof item.domain === "string" &&
      typeof item.score === "number" &&
      typeof item.max === "number"
  );
}

// ─── Immediate summary extractor ──────────────────────────────────────────────
//
// Safely extracts ImmediateSummary from an unknown runtime value.
// Returns null if the value is absent or structurally invalid.

function extractImmediateSummary(raw: unknown): ImmediateSummary | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, any>;
  if (typeof r.content !== "string" || r.content.trim() === "") return null;
  return {
    content: sanitizeString(r.content),
    status:  typeof r.status  === "string" ? r.status  : "",
    version: typeof r.version === "number" ? r.version : 0,
  };
}

// ─── Under-review detector ────────────────────────────────────────────────────
//
// Recognises both forms of an under-review response that Vortex may return:
//   • full_report_available === false
//   • report_status === "AWAITING_FOUNDER_REVIEW"
//   • report_under_review === true

function isUnderReview(j: Record<string, any>): boolean {
  return (
    j.full_report_available === false ||
    j.report_under_review === true ||
    j.report_status === "AWAITING_FOUNDER_REVIEW"
  );
}

// ─── Interpretation extractor ─────────────────────────────────────────────────
//
// Extracts OperationalInterpretation from the Vortex response.
// Returns null on any structural mismatch — never fabricates content.
// Handles both camelCase and snake_case Vortex field names.

const VALID_CLASSIFICATIONS = new Set([
  "SME_SIMPLE",
  "SME_GROWING",
  "MID_MARKET",
  "ENTERPRISE",
]);

const VALID_PATHS = new Set([
  "SELF_DIRECTED",
  "GUIDED",
  "FULL_IMPLEMENTATION",
]);

function extractInterpretation(raw: unknown): OperationalInterpretation | null {
  if (!raw || typeof raw !== "object") return null;

  const r = raw as Record<string, any>;
  const op = r.operational ?? null;

  if (!op || typeof op !== "object") return null;

  const o = op as Record<string, any>;

  const scale = o.operational_scale ?? o.operationalScale ?? null;
  const pathway = o.pathway_recommendation ?? o.pathwayRecommendation ?? null;
  const offer = o.offer_mapping ?? o.offerMapping ?? null;

  if (!scale || !pathway || !offer) return null;
  if (typeof scale !== "object" || typeof pathway !== "object" || typeof offer !== "object") return null;

  const sc = scale as Record<string, any>;
  const pw = pathway as Record<string, any>;
  const of_ = offer as Record<string, any>;

  // Minimum required fields — reject if any are missing or wrong type
  if (
    typeof sc.score !== "number" ||
    typeof sc.classification !== "string" ||
    !VALID_CLASSIFICATIONS.has(sc.classification) ||
    typeof sc.narrative !== "string" ||
    typeof pw.recommended_path !== "string" ||
    !VALID_PATHS.has(pw.recommended_path) ||
    typeof pw.recommendation_basis !== "string" ||
    typeof pw.narrative !== "string" ||
    typeof of_.pricing_band !== "string" ||
    typeof of_.delivery_scope !== "string"
  ) {
    return null;
  }

  const dims = sc.dimensions && typeof sc.dimensions === "object"
    ? sc.dimensions as Record<string, any>
    : {};

  return {
    operational_scale: {
      score: sc.score,
      classification: sc.classification as OperationalScale["classification"],
      dimensions: {
        TEAM_COMPLEXITY:  typeof dims.TEAM_COMPLEXITY  === "number" ? dims.TEAM_COMPLEXITY  : 0,
        DECISION_LAYERS:  typeof dims.DECISION_LAYERS  === "number" ? dims.DECISION_LAYERS  : 0,
        SYSTEM_DENSITY:   typeof dims.SYSTEM_DENSITY   === "number" ? dims.SYSTEM_DENSITY   : 0,
        OPERATIONAL_LOAD: typeof dims.OPERATIONAL_LOAD === "number" ? dims.OPERATIONAL_LOAD : 0,
        RISK_EXPOSURE:    typeof dims.RISK_EXPOSURE    === "number" ? dims.RISK_EXPOSURE    : 0,
      },
      narrative: sanitizeString(sc.narrative),
    },
    pathway_recommendation: {
      recommended_path:     pw.recommended_path as RecommendedPath,
      recommendation_basis: sanitizeString(pw.recommendation_basis),
      narrative:            sanitizeString(pw.narrative),
    },
    offer_mapping: {
      pricing_band:   sanitizeString(of_.pricing_band),
      delivery_scope: sanitizeString(of_.delivery_scope),
    },
  };
}

// ─── Report fetcher ───────────────────────────────────────────────────────────
//
// Fetches structured report from Vortex Runtime only.
//
// Returns a ReportRetrievalResult discriminated union — callers must switch
// on `.state` before accessing report content.
//
// Contract:
// - READY         — Vortex returned a valid structured report.
// - UNDER_REVIEW  — Report exists but is withheld pending Founder Review.
//                   Recognised on HTTP 403 (with or without body) and on
//                   HTTP 200 carrying under-review envelope fields.
// - INCOMPLETE    — Diagnostic has not yet produced a retrievable report.
//
// No content is derived, inferred, or fabricated by this layer.

export async function fetchReportData(conversationId: number): Promise<ReportRetrievalResult> {
  const { status, json } = await vortexFetch(
    "GET",
    `/api/conversations/${conversationId}/report`
  );

  // ── 403: report withheld — may carry under-review envelope ──────────────────
  if (status === 403) {
    const body = json && typeof json === "object" ? (json as Record<string, any>) : null;
    return {
      state: "UNDER_REVIEW",
      immediateSummary: extractImmediateSummary(body?.immediate_summary ?? null),
      reportStatus: typeof body?.report_status === "string"
        ? body.report_status
        : "AWAITING_FOUNDER_REVIEW",
    };
  }

  if (
    status === 200 &&
    json &&
    typeof json === "object" &&
    !json.message?.includes?.("not found")
  ) {
    const j = json as Record<string, any>;

    // ── 200 with under-review envelope ────────────────────────────────────────
    if (isUnderReview(j)) {
      return {
        state: "UNDER_REVIEW",
        immediateSummary: extractImmediateSummary(j.immediate_summary ?? null),
        reportStatus: typeof j.report_status === "string"
          ? j.report_status
          : "AWAITING_FOUNDER_REVIEW",
      };
    }

    // ── 200 with valid structured report ──────────────────────────────────────
    const {
      sentinelAudit, sentinel_audit,
      sentinelVeto, sentinel_veto,
      traceId, trace_id,
      markerId, marker_id,
      ...safeJson
    } = j;

    const rawScores = safeJson.domainScores || safeJson.domain_scores;
    const hasRealDomainScores = isValidDomainScores(rawScores);

    // next_step / nextStep — primary: leadership_briefing.closing_sequence
    const closingSeq = safeJson.leadership_briefing?.closing_sequence;
    const rawNextStep = closingSeq || safeJson.nextStep || safeJson.next_step;
    const rawLane: string = rawNextStep?.lane || "";
    const rawCtaText = sanitizeString(rawNextStep?.cta || rawNextStep?.ctaText || rawNextStep?.cta_text);
    const rawMessage = sanitizeString(rawNextStep?.message || rawNextStep?.cta_message);
    const rawSubtext = sanitizeString(rawNextStep?.subtext);
    const rawNextStepText = sanitizeString(safeJson.leadership_briefing?.next_step_text);

    const nextStep: NextStep | undefined =
      rawLane && rawCtaText && rawMessage
        ? {
            lane:         rawLane,
            message:      rawMessage,
            ctaText:      rawCtaText,
            subtext:      rawSubtext   || undefined,
            nextStepText: rawNextStepText || undefined,
            ctaUrl:       rawNextStep?.ctaUrl || rawNextStep?.cta_url || undefined,
          }
        : undefined;

    const spaVal = safeJson.structural_pattern_alignment ?? safeJson.structuralPatternAlignment ?? null;

    // Interpretation — null if runtime did not return it or if it fails validation
    const interpretation = extractInterpretation(
      safeJson.interpretation ?? null
    );

    return {
      state: "READY",
      report: {
        conversationId,
        hasRealDomainScores,
        executiveNarrative:        sanitizeString(safeJson.executiveNarrative || safeJson.executive_narrative),
        keySignals:                sanitizeStringArray(safeJson.keySignals || safeJson.key_signals),
        signalDistribution:        sanitizeString(safeJson.signalDistribution || safeJson.signal_distribution),
        adoptionPersonality:       sanitizeString(safeJson.adoptionPersonality || safeJson.adoption_personality),
        realitySummary:            sanitizeString(safeJson.realitySummary || safeJson.reality_summary),
        positioning:               sanitizeString(safeJson.positioning),
        domainScores:              hasRealDomainScores ? rawScores : [],
        highestRiskDomains:        sanitizeStringArray(safeJson.highestRiskDomains || safeJson.highest_risk_domains),
        governanceTensions:        sanitizeStringArray(safeJson.governanceTensions || safeJson.governance_tensions),
        domainObservations:        sanitizeStringArray(safeJson.domainObservations || safeJson.domain_observations),
        structuralPatternAlignment: spaVal ? sanitizeString(spaVal) : null,
        recommendedActions:        sanitizeStringArray(safeJson.recommendedActions || safeJson.recommended_actions),
        nextGovernanceMove:        sanitizeString(safeJson.nextGovernanceMove || safeJson.next_governance_move),
        reflectionQuestion:        sanitizeString(safeJson.reflectionQuestion || safeJson.reflection_question),
        nextStep,
        interpretation,
      },
    };
  }

  // Vortex did not return a structured report.
  // Do not derive, infer, or generate content — signal incomplete state.
  return { state: "INCOMPLETE" };
}
