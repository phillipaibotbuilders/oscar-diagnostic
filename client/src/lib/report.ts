import { vortexFetch } from "./vortex";
import { buildUrl, api } from "@shared/routes";
import { getTranscript } from "./transcript-store";
import type { Message } from "@shared/schema";

export interface DomainScore {
  domain: string;
  score: number;
  max: number;
}

export interface ReportData {
  conversationId: number;
  structured: boolean;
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
  transcript: Message[];
}

const DEFAULT_DOMAINS: DomainScore[] = [
  { domain: "Governance Foundations", score: 50, max: 100 },
  { domain: "Leadership Accountability", score: 50, max: 100 },
  { domain: "AI Visibility", score: 50, max: 100 },
  { domain: "Operational Controls", score: 50, max: 100 },
];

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
      const domainScores = isValidDomainScores(rawScores) ? rawScores : DEFAULT_DOMAINS;

      return {
        conversationId,
        structured: true,
        executiveNarrative: json.executiveNarrative || json.executive_narrative || "",
        keySignals: Array.isArray(json.keySignals || json.key_signals) ? (json.keySignals || json.key_signals) : [],
        signalDistribution: json.signalDistribution || json.signal_distribution || "",
        adoptionPersonality: json.adoptionPersonality || json.adoption_personality || "",
        realitySummary: json.realitySummary || json.reality_summary || "",
        domainScores,
        highestRiskDomains: Array.isArray(json.highestRiskDomains || json.highest_risk_domains) ? (json.highestRiskDomains || json.highest_risk_domains) : [],
        governanceTensions: Array.isArray(json.governanceTensions || json.governance_tensions) ? (json.governanceTensions || json.governance_tensions) : [],
        domainObservations: Array.isArray(json.domainObservations || json.domain_observations) ? (json.domainObservations || json.domain_observations) : [],
        recommendedActions: Array.isArray(json.recommendedActions || json.recommended_actions) ? (json.recommendedActions || json.recommended_actions) : [],
        nextGovernanceMove: json.nextGovernanceMove || json.next_governance_move || "",
        reflectionQuestion: json.reflectionQuestion || json.reflection_question || "",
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
