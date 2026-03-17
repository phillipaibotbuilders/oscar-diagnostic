import { vortexFetch } from "./vortex";
import { buildUrl, api } from "@shared/routes";
import { getTranscript } from "./transcript-store";
import type { Message } from "@shared/schema";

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

export interface ReportData {
  conversationId: number;
  structured: boolean;
  hasRealDomainScores: boolean;
  executiveNarrative: string;
  keySignals: string[];
  signalDistribution: string;
  adoptionPersonality: string;
  realitySummary: string;
  domainScores: DomainScore[];
  highestRiskDomains: string[];
  governanceTensions: string[];
  domainObservations: string[];
  recommendedActions: string[];
  nextGovernanceMove: string;
  reflectionQuestion: string;
  nextStep?: NextStep;
  transcript: Message[];
}

export const CANONICAL_DOMAIN_NAMES = [
  "Executive Accountability",
  "Decision Accountability",
  "Governance Framework",
  "Operational Control",
  "Governance Discipline",
  "Shadow AI Activity",
  "Data Exposure Risk",
] as const;

const DEFAULT_DOMAINS: DomainScore[] = CANONICAL_DOMAIN_NAMES.map((domain) => ({
  domain,
  score: 50,
  max: 100,
}));

const TRACE_PATTERNS = [
  /\[trace:[^\]]*\]/gi,
  /\[sentinel:[^\]]*\]/gi,
  /\[marker:[^\]]*\]/gi,
  /\[audit:[^\]]*\]/gi,
  /\bsentinel_id\s*[:=]\s*\S+/gi,
  /\btrace_id\s*[:=]\s*\S+/gi,
  /\bmarker_id\s*[:=]\s*\S+/gi,
];

function sanitizeString(val: string): string {
  let result = val;
  for (const pattern of TRACE_PATTERNS) {
    result = result.replace(pattern, "");
  }
  return result.replace(/\s{2,}/g, " ").trim();
}

function sanitizeStringArray(arr: string[]): string[] {
  return arr.map(sanitizeString).filter((s) => s.length > 0);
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

function extractFromTranscript(messages: Message[]): Partial<ReportData> {
  const assistantMessages = messages.filter((m) => m.role === "assistant");
  const lastAssistant = assistantMessages[assistantMessages.length - 1];
  const content = lastAssistant?.content || "";

  const allAssistantText = assistantMessages.map((m) => m.content).join("\n\n");

  return {
    executiveNarrative: content
      ? content.split("\n\n").slice(0, 2).join("\n\n")
      : "Diagnostic analysis is based on the governance signals identified during your conversation with Oscar.",
    keySignals: extractBulletPoints(allAssistantText, [
      "signal",
      "identified",
      "detected",
      "observed",
    ]),
    signalDistribution:
      "Signal distribution was assessed across governance, accountability, visibility, and operational control domains.",
    adoptionPersonality:
      "Your organisation's AI adoption profile has been assessed based on the patterns identified during the diagnostic conversation.",
    realitySummary: extractSection(allAssistantText, [
      "reality",
      "readiness",
      "score",
      "assessment",
    ]),
    highestRiskDomains: extractBulletPoints(allAssistantText, [
      "risk",
      "concern",
      "warning",
      "gap",
    ]),
    governanceTensions: extractBulletPoints(allAssistantText, [
      "tension",
      "conflict",
      "challenge",
      "governance",
    ]),
    domainObservations: extractBulletPoints(allAssistantText, [
      "observation",
      "finding",
      "noted",
      "evident",
    ]),
    recommendedActions: extractBulletPoints(allAssistantText, [
      "recommend",
      "action",
      "next step",
      "immediate",
      "30-day",
    ]),
    nextGovernanceMove: extractSection(allAssistantText, [
      "next",
      "move",
      "immediate",
      "30-day",
    ]),
    reflectionQuestion:
      "What would change in your organisation if every AI-influenced decision had to be traceable, stoppable, and explainable?",
  };
}

function extractBulletPoints(text: string, keywords: string[]): string[] {
  if (!text) return [];
  const lines = text.split("\n");
  const relevant: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (
      (trimmed.startsWith("-") || trimmed.startsWith("•") || /^\d+[.)]\s/.test(trimmed)) &&
      keywords.some((kw) => trimmed.toLowerCase().includes(kw))
    ) {
      relevant.push(trimmed.replace(/^[-•]\s*/, "").replace(/^\d+[.)]\s*/, ""));
    }
  }

  if (relevant.length === 0) {
    return keywords
      .slice(0, 3)
      .map(
        (kw) =>
          `Assessment of ${kw}-related patterns is based on the conversation conducted.`
      );
  }

  return relevant.slice(0, 6);
}

function extractSection(text: string, keywords: string[]): string {
  if (!text) return "Based on the diagnostic conversation, a detailed assessment has been prepared.";
  const paragraphs = text.split("\n\n");
  for (const para of paragraphs) {
    if (keywords.some((kw) => para.toLowerCase().includes(kw))) {
      return para.trim().slice(0, 500);
    }
  }
  return "Based on the diagnostic conversation, a detailed assessment has been prepared.";
}

export async function fetchReportData(conversationId: number): Promise<ReportData> {
  let messages: Message[] = [];

  const cached = getTranscript(conversationId);
  if (cached && cached.length > 0) {
    messages = cached;
  }

  try {
    const { status, json } = await vortexFetch(
      "GET",
      `/api/conversations/${conversationId}/report`
    );

    if (status === 200 && json && typeof json === "object" && !json.message?.includes?.("not found")) {
      const rawScores = json.domainScores || json.domain_scores;
      const hasRealScores = isValidDomainScores(rawScores);
      const domainScores = hasRealScores ? rawScores : DEFAULT_DOMAINS;

      const { sentinelAudit, sentinel_audit, sentinelVeto, sentinel_veto, traceId, trace_id, markerId, marker_id, ...safeJson } = json;

      // Primary: leadership_briefing.closing_sequence (new runtime schema)
      // Fallback: nextStep / next_step (legacy runtime schema)
      const closingSeq = safeJson.leadership_briefing?.closing_sequence;
      const rawNextStep = closingSeq || safeJson.nextStep || safeJson.next_step;
      const rawLane: string = rawNextStep?.lane || "";
      const rawCtaText = sanitizeString(rawNextStep?.cta || rawNextStep?.ctaText || rawNextStep?.cta_text || "");
      const rawMessage = sanitizeString(rawNextStep?.message || rawNextStep?.cta_message || "");
      const rawSubtext = sanitizeString(rawNextStep?.subtext || "");
      const rawNextStepText = sanitizeString(safeJson.leadership_briefing?.next_step_text || "");
      const nextStep: NextStep | undefined =
        rawLane && rawCtaText && rawMessage
          ? {
              lane: rawLane,
              message: rawMessage,
              ctaText: rawCtaText,
              subtext: rawSubtext || undefined,
              nextStepText: rawNextStepText || undefined,
              ctaUrl: rawNextStep?.ctaUrl || rawNextStep?.cta_url || undefined,
            }
          : undefined;

      return {
        conversationId,
        structured: true,
        hasRealDomainScores: hasRealScores,
        executiveNarrative: sanitizeString(safeJson.executiveNarrative || safeJson.executive_narrative || ""),
        keySignals: sanitizeStringArray(Array.isArray(safeJson.keySignals || safeJson.key_signals) ? (safeJson.keySignals || safeJson.key_signals) : []),
        signalDistribution: sanitizeString(safeJson.signalDistribution || safeJson.signal_distribution || ""),
        adoptionPersonality: sanitizeString(safeJson.adoptionPersonality || safeJson.adoption_personality || ""),
        realitySummary: sanitizeString(safeJson.realitySummary || safeJson.reality_summary || ""),
        domainScores,
        highestRiskDomains: sanitizeStringArray(Array.isArray(safeJson.highestRiskDomains || safeJson.highest_risk_domains) ? (safeJson.highestRiskDomains || safeJson.highest_risk_domains) : []),
        governanceTensions: sanitizeStringArray(Array.isArray(safeJson.governanceTensions || safeJson.governance_tensions) ? (safeJson.governanceTensions || safeJson.governance_tensions) : []),
        domainObservations: sanitizeStringArray(Array.isArray(safeJson.domainObservations || safeJson.domain_observations) ? (safeJson.domainObservations || safeJson.domain_observations) : []),
        recommendedActions: sanitizeStringArray(Array.isArray(safeJson.recommendedActions || safeJson.recommended_actions) ? (safeJson.recommendedActions || safeJson.recommended_actions) : []),
        nextGovernanceMove: sanitizeString(safeJson.nextGovernanceMove || safeJson.next_governance_move || ""),
        reflectionQuestion: sanitizeString(safeJson.reflectionQuestion || safeJson.reflection_question || ""),
        nextStep,
        transcript: messages,
      };
    }
  } catch {
    // fall through to transcript-based extraction
  }

  if (messages.length === 0) {
    try {
      const path = buildUrl(api.conversations.get.path, { id: conversationId });
      const { status, json } = await vortexFetch("GET", path);
      if (status === 200 && json?.messages) {
        messages = json.messages;
      }
    } catch {
      // fall through
    }
  }

  if (messages.length === 0) {
    throw new Error("NO_DATA");
  }

  const extracted = extractFromTranscript(messages);

  return {
    conversationId,
    structured: false,
    hasRealDomainScores: false,
    executiveNarrative: extracted.executiveNarrative || "",
    keySignals: extracted.keySignals || [],
    signalDistribution: extracted.signalDistribution || "",
    adoptionPersonality: extracted.adoptionPersonality || "",
    realitySummary: extracted.realitySummary || "",
    domainScores: DEFAULT_DOMAINS,
    highestRiskDomains: extracted.highestRiskDomains || [],
    governanceTensions: extracted.governanceTensions || [],
    domainObservations: extracted.domainObservations || [],
    recommendedActions: extracted.recommendedActions || [],
    nextGovernanceMove: extracted.nextGovernanceMove || "",
    reflectionQuestion: extracted.reflectionQuestion || "",
    transcript: messages,
  };
}
