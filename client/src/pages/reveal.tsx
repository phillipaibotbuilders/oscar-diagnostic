import { useEffect, useState, useMemo, useCallback } from "react";
import { useParams, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, ChevronRight } from "lucide-react";
import { GuidedRadar, type RadarPhase } from "@/components/guided-radar";
import { fetchReportData, type ReportData, type DomainScore, type ReportRetrievalResult } from "@/lib/report";

interface DomainFrame {
  key: string;
  full: string[];
  medium: string[];
  brief: string;
}

// DOMAIN_FRAMES: Hardcoded interpretive framing per canonical domain name.
// These paragraphs are authored in source code and are NOT supplied by Vortex Runtime.
// If Vortex returns a domain name that does not match a key here, fallback copy is used.
// Replacing this with runtime-supplied framing requires a separate scoped task and Founder HDG.
// Do not edit these paragraphs without explicit Founder instruction.
const DOMAIN_FRAMES: DomainFrame[] = [
  {
    key: "Executive Accountability",
    full: [
      "Let's begin with executive accountability.",
      "This domain looks at whether AI decision-making in your organisation has identifiable executive owners — people whose responsibility extends beyond approving budgets or initiating experiments.",
      "Where executive accountability is absent or informal, AI initiatives tend to expand in scope without formal review, often operating in a grey zone between innovation and risk. The most common pattern is that accountability is assumed to exist at multiple levels simultaneously — which in practice often means it exists at none.",
    ],
    medium: [
      "This domain looks at whether AI decision-making in your organisation has identifiable executive owners.",
      "Where executive accountability is informal, AI initiatives tend to expand beyond their original scope without formal review.",
    ],
    brief: "This domain captures whether AI decision-making has clear executive ownership and escalation paths.",
  },
  {
    key: "Decision Accountability",
    full: [
      "Next: decision accountability.",
      "This domain examines whether individual AI-influenced decisions can be traced to a responsible person or team and reviewed after the fact.",
      "Decision accountability is most commonly identified as a gap after something goes wrong — which means its value is greatest before errors occur, not in response to them. Systems without this in place become difficult to govern retrospectively, particularly when they are embedded in recurring operational processes.",
    ],
    medium: [
      "This domain examines whether individual AI-influenced decisions are attributable to a person or team and can be audited.",
      "Decision accountability matters most before errors occur, not after — yet it is rarely formalised until a specific problem surfaces.",
    ],
    brief: "This domain examines whether AI-influenced decisions are individually attributable and auditable.",
  },
  {
    key: "Governance Framework",
    full: [
      "Now: your governance framework.",
      "This domain reflects whether formal AI governance structures exist — not just policies on paper, but active oversight mechanisms with defined roles, accountabilities, and review cycles.",
      "Governance frameworks for AI are often initiated in response to a specific pressure point: a regulatory inquiry, a board question, or a reputational incident. The absence of a framework does not prevent AI adoption — it shifts the governance reckoning to a later point, when adoption is already deeply embedded in operations.",
    ],
    medium: [
      "This domain reflects whether formal AI governance structures exist — active oversight mechanisms, not just documentation.",
      "The absence of a framework does not prevent AI adoption — it shifts the governance reckoning to a later point when adoption is already embedded.",
    ],
    brief: "This domain captures whether formal AI governance structures, policies, and oversight mechanisms are in place.",
  },
  {
    key: "Operational Control",
    full: [
      "Operational control.",
      "This domain looks at whether AI systems in operation have appropriate monitoring, intervention, and rollback capabilities in place.",
      "Operational controls are what distinguish AI as a managed capability from AI as an autonomous process that has outpaced your ability to respond.",
    ],
    medium: [
      "This domain looks at whether AI systems in operation have monitoring, intervention, and rollback capabilities.",
      "Operational controls are what distinguish AI as a managed capability from AI as an uncontrolled process.",
    ],
    brief: "This domain looks at whether AI systems in production have monitoring and control mechanisms.",
  },
  {
    key: "Governance Discipline",
    full: [
      "Governance discipline.",
      "This domain measures whether governance practices are applied consistently across teams, tools, and use cases — or selectively, depending on who is asking.",
      "Inconsistent application is often more telling than outright absence. It signals that governance is understood to be necessary, but not yet structurally embedded.",
    ],
    medium: [
      "This domain measures whether governance practices are applied consistently across the organisation or selectively.",
      "Inconsistent application signals that governance is understood to be necessary, but not yet structurally enforced.",
    ],
    brief: "This domain measures whether governance practices are applied consistently, not just selectively.",
  },
  {
    key: "Shadow AI Activity",
    full: [
      "Shadow AI activity.",
      "This domain captures signals of unsanctioned AI tool usage occurring outside approved channels — a pattern present in most organisations regardless of their official AI posture.",
      "Shadow AI is not usually a compliance problem at its origin. It is typically a resourcing and enablement signal: people using available tools to do their work faster, in the absence of sanctioned alternatives.",
    ],
    medium: [
      "This domain captures signals of unsanctioned AI tool usage outside approved channels.",
      "Shadow AI typically emerges as a resourcing signal — people using available tools in the absence of sanctioned alternatives.",
    ],
    brief: "This domain captures signals of unsanctioned AI tool usage occurring outside approved channels.",
  },
  {
    key: "Data Exposure Risk",
    full: [
      "Finally: data exposure risk.",
      "This domain examines whether data being introduced to AI tools is appropriately classified, and whether exposure limits are defined and enforced.",
      "Data exposure risk in AI is often latent — the problem exists before it is visible, and becomes visible only when a specific incident or audit surfaces it.",
    ],
    medium: [
      "This domain examines whether data used with AI tools is classified and whether exposure limits are enforced.",
      "Data exposure risk in AI is often latent — it becomes visible only when an incident or audit surfaces it.",
    ],
    brief: "This domain examines whether data used with AI tools is appropriately classified and exposure-controlled.",
  },
];

interface IndexedScore extends DomainScore {
  originalIndex: number;
  priorityOrder: number;
}

const CANONICAL_KEY_TOKENS: Record<string, string[]> = {
  "Executive Accountability": ["executive accountability", "executive"],
  "Decision Accountability": ["decision accountability", "decision"],
  "Governance Framework": ["governance framework", "framework"],
  "Operational Control": ["operational control", "operational"],
  "Governance Discipline": ["governance discipline", "discipline"],
  "Shadow AI Activity": ["shadow ai activity", "shadow ai", "shadow"],
  "Data Exposure Risk": ["data exposure risk", "data exposure", "exposure"],
};

function normalizeStr(s: string): string {
  return s.toLowerCase().trim().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ");
}

function domainMatch(runtimeStr: string, domainName: string): boolean {
  const normalized = normalizeStr(runtimeStr);
  const domainNorm = normalizeStr(domainName);
  if (normalized === domainNorm) return true;
  if (normalized.includes(domainNorm)) return true;
  const tokens = CANONICAL_KEY_TOKENS[domainName];
  if (tokens) {
    return tokens.some((token) => normalized.includes(token));
  }
  const firstTwoWords = domainName.toLowerCase().split(" ").slice(0, 2).join(" ");
  return normalized.includes(firstTwoWords);
}

function prioritizeAndIndex(
  scores: DomainScore[],
  highestRiskDomains: string[],
  governanceTensions: string[]
): IndexedScore[] {
  const indexed = scores.map((s, i) => ({
    ...s,
    originalIndex: i,
    priorityOrder: 99,
  }));

  return indexed.sort((a, b) => {
    const aHigh = highestRiskDomains.some((h) => domainMatch(h, a.domain));
    const bHigh = highestRiskDomains.some((h) => domainMatch(h, b.domain));
    const aTension = governanceTensions.some((t) => domainMatch(t, a.domain));
    const bTension = governanceTensions.some((t) => domainMatch(t, b.domain));

    if (aHigh && !bHigh) return -1;
    if (!aHigh && bHigh) return 1;
    if (aTension && !bTension) return -1;
    if (!aTension && bTension) return 1;
    return a.originalIndex - b.originalIndex;
  });
}

function getDomainFrame(domain: string): DomainFrame {
  return (
    DOMAIN_FRAMES.find((f) => f.key === domain) || {
      key: domain,
      full: [`This domain — ${domain} — captures governance patterns identified during the diagnostic.`],
      medium: [`This domain captures governance signals related to ${domain}.`],
      brief: `Signals were assessed in the ${domain} domain.`,
    }
  );
}

function getInterpretation(
  frame: DomainFrame,
  tier: "full" | "medium" | "brief",
  isElevated: boolean
): string[] {
  let lines: string[] = [];
  if (tier === "full") lines = frame.full.filter(Boolean);
  else if (tier === "medium") lines = frame.medium.filter(Boolean);
  else lines = [frame.brief];

  if (isElevated) {
    lines = [
      ...lines,
      "The signals identified in this domain were among those flagged for elevated attention.",
    ];
  }
  return lines;
}

const STEP_FRAMING = 0;
const STEP_MUTED = 1;

export default function Reveal() {
  const params = useParams();
  const id = Number(params.id);
  const [, setLocation] = useLocation();

  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState(STEP_FRAMING);

  useEffect(() => {
    if (!id || isNaN(id)) {
      setLocation("/");
      return;
    }
    fetchReportData(id)
      .then((retrieval: ReportRetrievalResult) => {
        if (
          retrieval.state === "UNDER_REVIEW" ||
          retrieval.state === "INCOMPLETE" ||
          retrieval.state === "ACCESS_DENIED"
        ) {
          // Full report not released, diagnostic not complete, or access denied.
          // Route to report page which renders the correct state for each.
          setLocation(`/report/${id}`);
          return;
        }
        setReport(retrieval.report);
      })
      .catch(() => {
        // Unexpected fetch error — route to report page which handles the state.
        setLocation(`/report/${id}`);
      })
      .finally(() => setLoading(false));
  }, [id, setLocation]);

  const orderedDomains = useMemo<IndexedScore[]>(() => {
    if (!report) return [];
    return prioritizeAndIndex(
      report.domainScores,
      report.highestRiskDomains,
      report.governanceTensions
    );
  }, [report]);

  const N = orderedDomains.length;
  const STEP_FULL = STEP_MUTED + N + 1;
  const STEP_CTA = STEP_FULL + 1;

  const radarPhase: RadarPhase = useMemo(() => {
    if (step <= STEP_FRAMING) return "muted";
    if (step === STEP_MUTED) return "muted";
    if (step >= STEP_MUTED + 1 && step <= STEP_MUTED + N) return "sector";
    return "full";
  }, [step, N]);

  const sectorStepIndex = step - STEP_MUTED - 1;
  const activeDomain =
    radarPhase === "sector" && sectorStepIndex >= 0
      ? orderedDomains[sectorStepIndex]
      : null;
  const activeSectorIndex = activeDomain?.originalIndex ?? -1;

  const getTier = useCallback(
    (orderIdx: number): "full" | "medium" | "brief" => {
      if (orderIdx < 3) return "full";
      if (orderIdx < 5) return "medium";
      return "brief";
    },
    []
  );

  const handleNext = useCallback(() => {
    if (step >= STEP_CTA) {
      setLocation(`/report/${id}`);
    } else {
      setStep((s) => s + 1);
    }
  }, [step, STEP_CTA, id, setLocation]);

  const nextButtonLabel = useMemo(() => {
    if (step === STEP_FRAMING) return "Show me the radar";
    if (step === STEP_MUTED) return "Begin interpretation";
    if (step > STEP_MUTED && step < STEP_FULL) {
      const remaining = STEP_FULL - step - 1;
      return remaining > 0 ? "Continue" : "Complete interpretation";
    }
    return null;
  }, [step, STEP_FRAMING, STEP_MUTED, STEP_FULL]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const showRadar = step >= STEP_MUTED;
  const isFullPhase = step >= STEP_FULL;
  const isCTAPhase = step >= STEP_CTA;

  const highestRiskSet = new Set(
    report?.highestRiskDomains.map((h) => h.toLowerCase()) || []
  );

  return (
    <div className="min-h-screen bg-background flex flex-col py-8 sm:py-12 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto w-full flex flex-col flex-1">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-between mb-8 sm:mb-10"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/8 flex items-center justify-center">
              <span className="font-display font-bold text-lg text-primary">O</span>
            </div>
            <div>
              <p className="font-display font-semibold text-sm text-foreground">Oscar</p>
              <p className="text-[10px] text-muted-foreground/60 uppercase tracking-widest">
                Governance Radar Interpretation
              </p>
            </div>
          </div>

          {N > 0 && step > STEP_MUTED && step <= STEP_FULL && (
            <div className="flex items-center gap-1.5" data-testid="reveal-progress">
              {orderedDomains.map((_, i) => {
                const active = i === sectorStepIndex;
                const done = i < sectorStepIndex;
                return (
                  <div
                    key={i}
                    className={`h-1.5 rounded-full transition-all duration-500 ${
                      active
                        ? "w-6 bg-primary"
                        : done
                        ? "w-2 bg-primary/40"
                        : "w-2 bg-muted-foreground/20"
                    }`}
                  />
                );
              })}
            </div>
          )}
        </motion.div>

        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 flex-1">
          <div className="w-full lg:w-1/2 flex flex-col">
            <AnimatePresence mode="wait">
              {step === STEP_FRAMING && (
                <motion.div
                  key="framing"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.5 }}
                  className="flex flex-col flex-1 justify-center"
                  data-testid="reveal-framing"
                >
                  <p className="text-2xl sm:text-3xl font-display font-semibold text-foreground leading-tight mb-6">
                    "What you're about to see isn't a judgement of your organisation — it's a map of the signals your answers produced."
                  </p>
                  <p className="text-base text-foreground/60 leading-relaxed">
                    Some organisations are surprised by what appears here — not because it is wrong, but because the patterns were invisible before.
                  </p>
                </motion.div>
              )}

              {step === STEP_MUTED && (
                <motion.div
                  key="muted-text"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.5 }}
                  className="flex flex-col flex-1 justify-center"
                  data-testid="reveal-muted-text"
                >
                  <p className="text-xl sm:text-2xl font-display font-medium text-foreground leading-snug mb-4">
                    This is your governance radar.
                  </p>
                  <p className="text-base text-foreground/60 leading-relaxed mb-4">
                    Seven domains. Each one reflects a different layer of how AI is owned, controlled, and governed in your organisation.
                  </p>
                  <p className="text-base text-foreground/60 leading-relaxed">
                    We'll walk through each domain together before you see the full picture.
                  </p>
                </motion.div>
              )}

              {radarPhase === "sector" && activeDomain && (
                <motion.div
                  key={`sector-${sectorStepIndex}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.4 }}
                  className="flex flex-col flex-1 justify-center"
                  data-testid={`reveal-sector-${sectorStepIndex}`}
                >
                  <div className="flex items-center gap-2 mb-5">
                    <div className="flex-shrink-0 w-2 h-2 rounded-full bg-primary" />
                    <p
                      className="text-xs text-primary font-display font-medium uppercase tracking-widest"
                      data-testid="text-sector-label"
                    >
                      {activeDomain.domain}
                    </p>
                    {sectorStepIndex < 3 &&
                      report?.highestRiskDomains.some((h) =>
                        domainMatch(h, activeDomain.domain)
                      ) && (
                        <span className="ml-1 text-[9px] uppercase tracking-widest text-amber-600 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5 font-medium">
                          Elevated
                        </span>
                      )}
                  </div>

                  <div className="space-y-4">
                    {getInterpretation(
                      getDomainFrame(activeDomain.domain),
                      getTier(sectorStepIndex),
                      highestRiskSet.size > 0 &&
                        Array.from(highestRiskSet).some((h) =>
                          domainMatch(h, activeDomain.domain)
                        )
                    ).map((line, i) => (
                      <motion.p
                        key={i}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.12, duration: 0.4 }}
                        className={
                          i === 0
                            ? "text-xl sm:text-2xl font-display font-medium text-foreground leading-snug"
                            : "text-base text-foreground/70 leading-relaxed"
                        }
                      >
                        {line}
                      </motion.p>
                    ))}
                  </div>
                </motion.div>
              )}

              {isFullPhase && !isCTAPhase && (
                <motion.div
                  key="full-activation"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.5 }}
                  className="flex flex-col flex-1 justify-center"
                  data-testid="reveal-full-activation"
                >
                  <p className="text-2xl sm:text-3xl font-display font-semibold text-foreground leading-tight mb-6">
                    Now you can see the full governance picture your answers produced.
                  </p>
                  <p className="text-base text-foreground/60 leading-relaxed">
                    I've prepared your full governance briefing. It expands on the signals we've just discussed and outlines the recommended next steps.
                  </p>
                </motion.div>
              )}

              {isCTAPhase && (
                <motion.div
                  key="cta"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.5 }}
                  className="flex flex-col flex-1 justify-center"
                  data-testid="reveal-cta"
                >
                  <p className="text-xl sm:text-2xl font-display font-medium text-foreground leading-snug mb-4">
                    Your full governance briefing is ready.
                  </p>
                  <p className="text-base text-foreground/60 leading-relaxed mb-8">
                    It expands on every domain we've discussed, outlines governance tensions, and gives you a clear recommended next move.
                  </p>
                  <Button
                    size="lg"
                    className="gap-2 w-full sm:w-auto"
                    onClick={() => setLocation(`/report/${id}`)}
                    data-testid="button-view-full-report"
                  >
                    View Full Governance Report
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="w-full lg:w-1/2 flex flex-col items-center justify-center">
            <AnimatePresence>
              {showRadar && (
                <motion.div
                  key="radar"
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.7, ease: "easeOut" }}
                  className="w-full"
                  data-testid="reveal-radar-container"
                >
                  <GuidedRadar
                    scores={report?.domainScores || []}
                    phase={radarPhase}
                    activeSectorIndex={activeSectorIndex}
                    indicative={!report?.hasRealDomainScores}
                  />

                  {radarPhase === "muted" && (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.6 }}
                      className="text-center text-xs text-muted-foreground/50 mt-2"
                      data-testid="text-radar-muted-label"
                    >
                      Interpretation begins shortly
                    </motion.p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {nextButtonLabel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="mt-8 sm:mt-10 flex justify-end"
          >
            <Button
              size="lg"
              variant={step === STEP_FRAMING ? "default" : "outline"}
              className="gap-2"
              onClick={handleNext}
              data-testid="button-reveal-next"
            >
              {nextButtonLabel}
              <ChevronRight className="w-4 h-4" />
            </Button>
          </motion.div>
        )}

        {isFullPhase && !isCTAPhase && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="mt-8 sm:mt-10 flex justify-end"
          >
            <Button
              size="lg"
              className="gap-2"
              onClick={handleNext}
              data-testid="button-reveal-unlock"
            >
              View Full Governance Report
              <ArrowRight className="w-4 h-4" />
            </Button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
