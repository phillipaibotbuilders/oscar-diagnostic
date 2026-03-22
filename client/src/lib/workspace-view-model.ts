import type { ReportData } from "./report";
import type { RileyStateRecord } from "@shared/schema";

// ─── Execution Priority ───────────────────────────────────────────────────────

export type OutcomeKey = "A" | "B" | "C";

export interface PathwayStep {
  index: number;
  label: string;
  sublabel: string;
}

export interface ExecutionPriorityVM {
  outcome: OutcomeKey;
  label: string;
  sublabel: string;
  pathway: PathwayStep[];
  isTerminal: boolean;
  currentStateKey: string;
  latestChoice: string | null;
}

const OUTCOME_META: Record<OutcomeKey, { label: string; sublabel: string; pathway: PathwayStep[] }> = {
  A: {
    label: "Execute Now",
    sublabel: "Foundations in place — execution is the priority.",
    pathway: [
      { index: 1, label: "Clear offer", sublabel: "What you're selling is precisely defined." },
      { index: 2, label: "Defined entry point", sublabel: "How people enter your acquisition flow." },
      { index: 3, label: "Consistent outreach", sublabel: "A repeatable way of reaching the right people." },
      { index: 4, label: "Structured conversion", sublabel: "A defined process from conversation to commitment." },
      { index: 5, label: "Tracked outcome", sublabel: "You know which steps are working and which aren't." },
    ],
  },
  B: {
    label: "Stabilise First",
    sublabel: "Commercial fundamentals need to be stable before AI makes sense.",
    pathway: [
      { index: 1, label: "Stable offer", sublabel: "A specific, deliverable promise to a specific person." },
      { index: 2, label: "Defined customer", sublabel: "One clear customer type — not a category." },
      { index: 3, label: "Repeatable reach", sublabel: "A way of consistently finding more of the right people." },
    ],
  },
  C: {
    label: "Define First",
    sublabel: "The starting point needs to be established before anything else.",
    pathway: [
      { index: 1, label: "Who exactly has this problem", sublabel: "Name the precise person, not the category." },
      { index: 2, label: "What the problem costs them", sublabel: "In time, money, or missed opportunity." },
      { index: 3, label: "What resolution looks like", sublabel: "In their terms — not in product terms." },
    ],
  },
};

// ─── State Anchor ─────────────────────────────────────────────────────────────

export interface StateAnchorVM {
  outcome: OutcomeKey | null;
  currentStateKey: string;
  isTerminal: boolean;
  latestChoice: string | null;
  updatedAt: string;
  readableState: string;
}

function formatStateKey(key: string): string {
  // "riley.outcome_a.choice_b.preview_shown" → "Outcome A — Preview shown"
  const parts = key.replace("riley.", "").split(".");
  const outcomePart = parts[0]?.replace("outcome_", "Outcome ").toUpperCase() || "";
  const choicePart = parts[1]?.replace("choice_", "Choice ").toUpperCase() || "";
  const statePart = parts.slice(2).join(" ").replace(/_/g, " ");
  const display = [outcomePart, choicePart, statePart].filter(Boolean).join(" — ");
  return display.charAt(0).toUpperCase() + display.slice(1);
}

function formatUpdatedAt(d: Date | string): string {
  const date = d instanceof Date ? d : new Date(d);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

// ─── Ambient Support ──────────────────────────────────────────────────────────

export type AmbientTone = "confident" | "grounded" | "supportive" | "neutral";

export interface AmbientSupportVM {
  headline: string;
  body: string;
  tone: AmbientTone;
}

const AMBIENT_COPY: Record<OutcomeKey, AmbientSupportVM> = {
  A: {
    headline: "The picture is clear enough to move.",
    body: "The diagnostic has found that your foundations are sufficiently stable. The priority is working through the execution sequence — starting at the first join that isn't visible yet. This is not a planning exercise. It is an execution one.",
    tone: "confident",
  },
  B: {
    headline: "The sequence matters more than the speed.",
    body: "The diagnostic has identified that the commercial fundamentals need to be stable before an AI layer adds value. Offer clarity, customer definition, and repeatable reach — in that order. The most useful next step is usually external challenge on the offer, because internal assessment tends to be overly charitable.",
    tone: "grounded",
  },
  C: {
    headline: "The right starting point changes everything.",
    body: "The diagnostic has identified that the starting point — who exactly your customer is — needs to be established before any commercial or AI conversation makes sense. This is not a setback. It is the diagnostic doing what it is designed to do: finding the real question before it gets buried under tactics.",
    tone: "supportive",
  },
};

const AMBIENT_FALLBACK: AmbientSupportVM = {
  headline: "Your diagnostic is complete.",
  body: "The full governance analysis is available in the report below. Review the sections for the detailed breakdown of signals, risk domains, and recommended actions.",
  tone: "neutral",
};

// ─── Report Sections ──────────────────────────────────────────────────────────

export interface ReportSectionVM {
  id: string;
  title: string;
  anchor: string;
  hasContent: boolean;
}

const REPORT_SECTION_DEFS: Array<{ id: string; title: string; anchor: string; field: keyof ReportData | null }> = [
  { id: "executive", title: "Executive Summary", anchor: "section-executive", field: "executiveNarrative" },
  { id: "signals", title: "Key Signals Observed", anchor: "section-signals", field: "keySignals" },
  { id: "distribution", title: "Signal Distribution", anchor: "section-distribution", field: "signalDistribution" },
  { id: "personality", title: "AI Adoption Personality", anchor: "section-personality", field: "adoptionPersonality" },
  { id: "reality", title: "OSCAR Reality Summary", anchor: "section-reality", field: "realitySummary" },
  { id: "radar", title: "Governance Domain Assessment", anchor: "section-radar", field: null },
  { id: "risk", title: "Highest-Risk Domains", anchor: "section-risk", field: "highestRiskDomains" },
  { id: "tensions", title: "Governance Tensions Detected", anchor: "section-tensions", field: "governanceTensions" },
  { id: "observations", title: "Domain Observations", anchor: "section-observations", field: "domainObservations" },
  { id: "actions", title: "Recommended Actions", anchor: "section-actions", field: "recommendedActions" },
  { id: "next-move", title: "Your Next Governance Move", anchor: "section-next-move", field: "nextGovernanceMove" },
  { id: "reflection", title: "Leadership Reflection", anchor: "section-reflection", field: "reflectionQuestion" },
];

function sectionHasContent(field: keyof ReportData | null, report: ReportData): boolean {
  if (field === null) return true;
  const val = report[field];
  if (typeof val === "string") return val.trim().length > 0;
  if (Array.isArray(val)) return val.length > 0;
  return false;
}

// ─── ViewModel ───────────────────────────────────────────────────────────────

export interface WorkspaceViewModel {
  conversationId: number;
  executionPriority: ExecutionPriorityVM | null;
  stateAnchor: StateAnchorVM | null;
  ambientSupport: AmbientSupportVM;
  reportSections: ReportSectionVM[];
  reportData: ReportData;
}

export function buildWorkspaceViewModel(
  report: ReportData,
  rileyState: RileyStateRecord | null
): WorkspaceViewModel {
  const outcome = rileyState?.outcome as OutcomeKey | null;
  const meta = outcome && OUTCOME_META[outcome] ? OUTCOME_META[outcome] : null;

  const executionPriority: ExecutionPriorityVM | null = meta && outcome
    ? {
        outcome,
        label: meta.label,
        sublabel: meta.sublabel,
        pathway: meta.pathway,
        isTerminal: rileyState?.isTerminal ?? false,
        currentStateKey: rileyState?.nextStateKey ?? "",
        latestChoice: rileyState?.latestChoice ?? null,
      }
    : null;

  const stateAnchor: StateAnchorVM | null = rileyState
    ? {
        outcome,
        currentStateKey: rileyState.nextStateKey,
        isTerminal: rileyState.isTerminal,
        latestChoice: rileyState.latestChoice ?? null,
        updatedAt: formatUpdatedAt(rileyState.updatedAt),
        readableState: formatStateKey(rileyState.nextStateKey),
      }
    : null;

  const ambientSupport: AmbientSupportVM =
    outcome && AMBIENT_COPY[outcome] ? AMBIENT_COPY[outcome] : AMBIENT_FALLBACK;

  const reportSections: ReportSectionVM[] = REPORT_SECTION_DEFS.map((def) => ({
    id: def.id,
    title: def.title,
    anchor: def.anchor,
    hasContent: sectionHasContent(def.field, report),
  }));

  return {
    conversationId: report.conversationId,
    executionPriority,
    stateAnchor,
    ambientSupport,
    reportSections,
    reportData: report,
  };
}
