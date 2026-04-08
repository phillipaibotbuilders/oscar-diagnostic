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
}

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

// ─── Report fetcher ───────────────────────────────────────────────────────────
//
// Fetches structured report from Vortex Runtime only.
//
// Contract:
// - Returns ReportData only when Vortex returns a valid structured report.
// - If Vortex returns no structured report → throws "NO_DATA".
// - No content is derived, inferred, or fabricated by this layer.

export async function fetchReportData(conversationId: number): Promise<ReportData> {
  const { status, json } = await vortexFetch(
    "GET",
    `/api/conversations/${conversationId}/report`
  );

  if (
    status === 200 &&
    json &&
    typeof json === "object" &&
    !json.message?.includes?.("not found")
  ) {
    const {
      sentinelAudit, sentinel_audit,
      sentinelVeto, sentinel_veto,
      traceId, trace_id,
      markerId, marker_id,
      ...safeJson
    } = json;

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

    return {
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
    };
  }

  // Vortex did not return a structured report.
  // Do not derive, infer, or generate content — signal incomplete state.
  throw new Error("NO_DATA");
}
