import { useEffect, useState, useCallback } from "react";
import { useParams, Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Copy, Check, Home, FileText, Target, BarChart3,
  ArrowRight, Zap, Activity, Compass, Tag, ChevronDown, ChevronUp,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { GovernanceRadar } from "@/components/radar-chart";
import {
  fetchReportData, fetchSummaryRoute,
  type ReportData, type ReportRetrievalResult, type ImmediateSummary,
  type OperationalInterpretation, type RecommendedPath,
} from "@/lib/report";
import {
  getLaneRoute, emitCtaClicked,
  navigateToExecutionSprint, executionSprintEnabled,
  mapExecutionFocus,
  type ExecutionSprintIntent,
} from "@/lib/cta-router";
import { logEvent } from "@/lib/telemetry";

// ─── Animation helper ─────────────────────────────────────────────────────────

const fade = (delay = 0) => ({
  initial: { opacity: 0, y: 10 } as const,
  animate: { opacity: 1, y: 0 } as const,
  transition: { duration: 0.5, delay, ease: "easeOut" as const },
});

// ─── ReportSection ────────────────────────────────────────────────────────────
//
// Document-style section block.
// No card, no icon, no shadow. Hairline top border + generous padding.
// Authority comes from typography and spacing, not decoration.

function ReportSection({
  title,
  children,
  delay = 0,
  testId,
}: {
  title: string;
  children: React.ReactNode;
  delay?: number;
  testId: string;
}) {
  return (
    <motion.div
      {...fade(delay)}
      data-testid={testId}
      className="border-t border-border/30 pt-10"
    >
      <h2 className="text-lg sm:text-xl font-display font-semibold text-foreground mb-4 tracking-tight">
        {title}
      </h2>
      <div className="text-base text-foreground/75 leading-8">
        {children}
      </div>
    </motion.div>
  );
}

// ─── BulletList ───────────────────────────────────────────────────────────────

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3 mt-1">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-3">
          <span className="flex-shrink-0 mt-[11px] w-1 h-1 rounded-full bg-foreground/30" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

// ─── InterpretationBlock ──────────────────────────────────────────────────────
//
// Sub-block inside the Operational Interpretation panel.
// Slightly softer than a report section — explanatory, not authoritative.

function InterpretationBlock({
  icon: Icon,
  label,
  children,
  testId,
}: {
  icon: React.ElementType;
  label: string;
  children: React.ReactNode;
  testId: string;
}) {
  return (
    <div
      data-testid={testId}
      className="border-t border-border/20 pt-7"
    >
      <div className="flex items-center gap-2 mb-3">
        <Icon className="w-3.5 h-3.5 text-foreground/35 flex-shrink-0" />
        <span className="text-[11px] font-semibold uppercase tracking-widest text-foreground/40">
          {label}
        </span>
      </div>
      <div className="text-sm sm:text-base text-foreground/65 leading-7">
        {children}
      </div>
    </div>
  );
}

// ─── Report → Execution Sprint Bridge ────────────────────────────────────────
//
// Static UI block. No report data is read.
// Renders only when interpretation is null (conditional in parent).

function ReportBridge({ id }: { id: number }) {
  const [decidedLater, setDecidedLater] = useState(false);
  const sprintEnabled = executionSprintEnabled();

  const handleSprint = () => {
    logEvent(id, "bridge_cta_clicked", {
      sectionId: "bridge",
      metadata: { choice: "execution_sprint" },
    });
    if (sprintEnabled) {
      navigateToExecutionSprint({
        source: "oscar_report",
        intent: "execution_sprint",
        reportId: id,
      });
    }
  };

  const handleWalkthrough = () => {
    logEvent(id, "bridge_cta_clicked", {
      sectionId: "bridge",
      metadata: { choice: "guided_walkthrough" },
    });
    if (sprintEnabled) {
      navigateToExecutionSprint({
        source: "oscar_report",
        intent: "guided_walkthrough",
        reportId: id,
      });
    }
  };

  const handleDecideLater = () => {
    logEvent(id, "bridge_cta_clicked", {
      sectionId: "bridge",
      metadata: { choice: "decide_later" },
    });
    setDecidedLater(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      data-testid="block-report-bridge"
      className="border-t border-border/30 pt-10"
    >
      <p className="text-[11px] font-semibold uppercase tracking-widest text-foreground/30 mb-5">
        Next Steps
      </p>
      <h2 className="text-xl sm:text-2xl font-display font-semibold text-foreground mb-5 tracking-tight">
        What happens next
      </h2>
      <div className="space-y-3 text-base text-foreground/65 leading-8 mb-10" data-testid="bridge-block-transition">
        <p>The diagnostic has now done its job.</p>
        <p>
          You have a clearer view of how decisions are currently happening inside the
          business, where pressure is building, and where the real constraint sits.
        </p>
        <p>
          The next step is not whether the issue exists.
          The next step is whether you want to act on it alone, or with structured support.
        </p>
      </div>

      {/* Two path options */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8"
        data-testid="bridge-block-paths"
      >
        {[
          {
            icon: FileText,
            title: "Take the report and move forward independently",
            body: "You may prefer to review the report internally, decide your own priorities, and act in your own time.",
          },
          {
            icon: Zap,
            title: "Use the Execution Sprint",
            body: "If you want to convert the diagnostic into a defined first move, the Execution Sprint provides a focused implementation layer built around the findings already surfaced.",
          },
        ].map(({ icon: Icon, title, body }) => (
          <div
            key={title}
            className="rounded-lg border border-border/40 p-5"
          >
            <div className="flex items-center gap-2 mb-2.5">
              <Icon className="w-3.5 h-3.5 text-foreground/35 flex-shrink-0" />
              <p className="text-sm font-display font-semibold text-foreground leading-snug">
                {title}
              </p>
            </div>
            <p className="text-sm text-foreground/55 leading-relaxed">{body}</p>
          </div>
        ))}
      </div>

      {/* Execution Sprint detail block */}
      <div
        className="rounded-lg border border-border/40 p-6 mb-8"
        data-testid="bridge-block-sprint-card"
      >
        <p className="text-[10px] font-semibold uppercase tracking-widest text-primary/60 mb-4">
          Execution Sprint
        </p>
        <p className="text-sm sm:text-base text-foreground/75 leading-relaxed mb-4">
          A focused implementation step for organisations that do not want the diagnostic
          to remain theoretical.
        </p>
        <p className="text-sm text-foreground/60 leading-relaxed mb-3">
          The Sprint is designed to help you turn the report into:
        </p>
        <ul className="space-y-2 mb-4">
          {[
            "one clarified operational priority",
            "one agreed direction",
            "one first practical implementation step",
          ].map((item) => (
            <li key={item} className="flex items-start gap-3 text-sm text-foreground/65">
              <span className="flex-shrink-0 mt-[11px] w-1 h-1 rounded-full bg-foreground/30" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <p className="text-sm text-foreground/50 leading-relaxed">
          It is structured, contained, and directly connected to the diagnostic
          you have just completed.
        </p>
      </div>

      {/* CTAs */}
      <div
        className="flex flex-col sm:flex-row gap-3 flex-wrap"
        data-testid="bridge-block-cta"
      >
        <Button
          variant="outline"
          size="sm"
          className="gap-2"
          onClick={handleSprint}
          disabled={!sprintEnabled}
          data-testid="button-bridge-sprint"
        >
          <Zap className="w-3.5 h-3.5" />
          Proceed with Execution Sprint
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="gap-2 text-foreground/60 hover:text-foreground"
          onClick={handleWalkthrough}
          disabled={!sprintEnabled}
          data-testid="button-bridge-walkthrough"
        >
          Book a guided walkthrough
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-foreground"
          onClick={handleDecideLater}
          data-testid="button-bridge-later"
        >
          Keep the report and decide later
        </Button>
      </div>

      {!sprintEnabled && (
        <p
          className="mt-3 text-xs text-muted-foreground/50"
          data-testid="text-bridge-sprint-unconfigured"
        >
          Execution Sprint entry is not configured.
        </p>
      )}

      {decidedLater && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="mt-4 text-sm text-muted-foreground"
          data-testid="text-bridge-decide-later-confirm"
        >
          Understood. You can return to this report whenever you're ready.
        </motion.p>
      )}
    </motion.div>
  );
}

// ─── OperationalInterpretationPanel ──────────────────────────────────────────
//
// Renders only when report.interpretation is non-null.
// Visually distinct from canonical report: faint background, labelled.
// All content sourced from result.interpretation.operational only.

function OperationalInterpretationPanel({
  interpretation,
}: {
  interpretation: OperationalInterpretation;
}) {
  const { operational_scale, pathway_recommendation, offer_mapping } = interpretation;

  const classificationLabel: Record<string, string> = {
    SME_SIMPLE:  "SME — Simple",
    SME_GROWING: "SME — Growing",
    MID_MARKET:  "Mid-Market",
    ENTERPRISE:  "Enterprise",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      data-testid="panel-operational-interpretation"
    >
      {/* Layer transition — visual signal that what follows is derived meaning */}
      <div className="border-t border-border/30 pt-10 mb-8">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-foreground/30 mb-2">
          Interpretation
        </p>
        <div className="flex items-center gap-2.5">
          <Activity className="w-4 h-4 text-foreground/30" />
          <h2 className="text-lg sm:text-xl font-display font-semibold text-foreground tracking-tight">
            Operational Interpretation
          </h2>
        </div>
        <p className="text-sm text-foreground/45 leading-relaxed mt-2">
          What Oscar's findings mean in the context of how your organisation operates.
        </p>
      </div>

      {/* Sub-blocks in a contained panel */}
      <div className="rounded-xl border border-border/30 bg-muted/20 px-6 sm:px-8 pb-8">

        {/* A — Operational Scale */}
        <InterpretationBlock
          icon={BarChart3}
          label="Operational Scale"
          testId="card-operational-scale"
        >
          {operational_scale.classification && (
            <p
              className="text-xs font-medium text-foreground/40 mb-2"
              data-testid="text-scale-classification"
            >
              {classificationLabel[operational_scale.classification] ?? operational_scale.classification}
            </p>
          )}
          <p data-testid="text-scale-narrative">
            {operational_scale.narrative}
          </p>
        </InterpretationBlock>

        {/* B — Suggested Pathway */}
        <InterpretationBlock
          icon={Compass}
          label="Suggested Pathway"
          testId="card-pathway-recommendation"
        >
          <p className="mb-3" data-testid="text-pathway-narrative">
            {pathway_recommendation.narrative}
          </p>
          {pathway_recommendation.recommendation_basis && (
            <p
              className="text-xs text-foreground/40 leading-relaxed border-t border-border/20 pt-3 mt-3"
              data-testid="text-pathway-basis"
            >
              {pathway_recommendation.recommendation_basis}
            </p>
          )}
        </InterpretationBlock>

        {/* C — Typical Implementation Range */}
        <InterpretationBlock
          icon={Tag}
          label="Typical Implementation Range"
          testId="card-offer-mapping"
        >
          <p data-testid="text-offer-pricing-band">
            {offer_mapping.pricing_band}
          </p>
          {offer_mapping.delivery_scope && (
            <p
              className="text-sm text-foreground/45 leading-relaxed mt-2"
              data-testid="text-offer-delivery-scope"
            >
              {offer_mapping.delivery_scope}
            </p>
          )}
        </InterpretationBlock>

      </div>
    </motion.div>
  );
}

// ─── DecisionPathwaysPanel ────────────────────────────────────────────────────
//
// Renders only when report.interpretation is non-null.
// Three equal-weight cards — no card is visually dominant.
// Recommended path: subtle "Suggested" label only, no size/weight change.
// SELF_DIRECTED → inline confirmation. GUIDED/FULL → inline expansion.

type PathKey = "SELF_DIRECTED" | "GUIDED" | "FULL_IMPLEMENTATION";

interface PathConfig {
  key: PathKey;
  title: string;
  body: string;
  buttonLabel: string;
  testId: string;
  buttonTestId: string;
}

const PATHWAY_CONFIGS: PathConfig[] = [
  {
    key: "SELF_DIRECTED",
    title: "Resolve this independently",
    body: "You have enough clarity to act without external support. This path relies on disciplined execution rather than system redesign.",
    buttonLabel: "Continue on your own",
    testId: "card-pathway-self-directed",
    buttonTestId: "button-pathway-self-directed",
  },
  {
    key: "GUIDED",
    title: "Structured intervention",
    body: "Work with us to remove the constraint directly. Focused, time-bound, and aligned to your current system.",
    buttonLabel: "Explore guided sprint",
    testId: "card-pathway-guided",
    buttonTestId: "button-pathway-guided",
  },
  {
    key: "FULL_IMPLEMENTATION",
    title: "System-level intervention",
    body: "This requires deeper structural change across your business. Designed for complex environments where constraints are embedded.",
    buttonLabel: "Discuss full implementation",
    testId: "card-pathway-full-implementation",
    buttonTestId: "button-pathway-full-implementation",
  },
];

const EXPANSION_CONTENT: Record<"GUIDED" | "FULL_IMPLEMENTATION", string> = {
  GUIDED:
    "This is a structured, time-bound engagement directly connected to the constraint identified in your diagnostic. It is designed to move you from understanding to a defined first action — without requiring a full organisational commitment.",
  FULL_IMPLEMENTATION:
    "This is for organisations where the constraint is structurally embedded across multiple systems or decision layers. It involves a deeper redesign process and is scoped to your specific operational context. No standard package applies — it is assessed individually.",
};

function DecisionPathwaysPanel({
  id,
  recommendedPath,
}: {
  id: number;
  recommendedPath: RecommendedPath | null;
}) {
  const [selfDirectedConfirmed, setSelfDirectedConfirmed] = useState(false);
  const [expandedCard, setExpandedCard] = useState<"GUIDED" | "FULL_IMPLEMENTATION" | null>(null);
  const sprintEnabled = executionSprintEnabled();

  const handlePathClick = (key: PathKey) => {
    logEvent(id, "operational_pathway_clicked", {
      sectionId: "decision_panel",
      metadata: {
        selected_path: key,
        recommended_path: recommendedPath,
      },
    });

    if (key === "SELF_DIRECTED") {
      setSelfDirectedConfirmed(true);
      return;
    }

    if (key === "GUIDED" || key === "FULL_IMPLEMENTATION") {
      const intent: ExecutionSprintIntent =
        key === "GUIDED" ? "guided_sprint" : "full_implementation";
      if (sprintEnabled) {
        navigateToExecutionSprint({
          source: "oscar_report",
          intent,
          reportId: id,
          routeContext: key,
        });
        return;
      }
      // Sprint not configured — fall through to inline expansion as informational fallback
      setExpandedCard((prev) => (prev === key ? null : key));
      return;
    }

    setExpandedCard((prev) => (prev === key ? null : key));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      data-testid="panel-decision-pathways"
      className="border-t border-border/30 pt-10"
    >
      {/* Intro */}
      <div className="mb-8" data-testid="decision-panel-intro">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-foreground/30 mb-4">
          Decision
        </p>
        <p className="text-lg sm:text-xl font-display font-medium text-foreground mb-2 tracking-tight">
          You now have a clear view of the constraint.
        </p>
        <p className="text-base text-foreground/55 leading-relaxed">
          There are three ways to move forward — depending on how you want to approach it.
        </p>
      </div>

      {/* Three equal-weight cards */}
      <div
        className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-7"
        data-testid="decision-panel-cards"
      >
        {PATHWAY_CONFIGS.map((cfg) => {
          const isSuggested = recommendedPath === cfg.key;
          const isExpanded = expandedCard === cfg.key;
          const isSelfDirected = cfg.key === "SELF_DIRECTED";
          const isExpandable = cfg.key === "GUIDED" || cfg.key === "FULL_IMPLEMENTATION";

          return (
            <div key={cfg.key} data-testid={cfg.testId} className="flex flex-col">
              <div
                className={`rounded-lg border flex-1 flex flex-col p-5 transition-colors ${
                  isSuggested
                    ? "border-primary/25 bg-primary/[0.025]"
                    : "border-border/40 bg-card"
                }`}
              >
                {isSuggested && (
                  <span
                    className="self-start text-[9px] font-semibold uppercase tracking-widest text-primary/60 bg-primary/8 px-2 py-0.5 rounded-full mb-3"
                    data-testid={`badge-suggested-${cfg.key.toLowerCase()}`}
                  >
                    Suggested
                  </span>
                )}

                <h3 className="text-sm font-display font-semibold text-foreground mb-2 leading-snug">
                  {cfg.title}
                </h3>
                <p className="text-xs text-foreground/55 leading-relaxed mb-5 flex-1">
                  {cfg.body}
                </p>

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full gap-1.5 text-xs border-border/50 text-foreground/70 hover:text-foreground"
                  onClick={() => handlePathClick(cfg.key)}
                  disabled={!sprintEnabled && (cfg.key === "GUIDED" || cfg.key === "FULL_IMPLEMENTATION")}
                  data-testid={cfg.buttonTestId}
                >
                  {cfg.buttonLabel}
                  {isExpandable && !sprintEnabled && (
                    isExpanded
                      ? <ChevronUp className="w-3 h-3" />
                      : <ChevronDown className="w-3 h-3" />
                  )}
                </Button>

                {isSelfDirected && selfDirectedConfirmed && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                    className="mt-3 text-xs text-muted-foreground text-center leading-relaxed"
                    data-testid="text-self-directed-confirm"
                  >
                    You can return to this report at any time.
                  </motion.p>
                )}
              </div>

              {/* Inline expansion — GUIDED / FULL_IMPLEMENTATION */}
              {isExpandable && (
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      key={`expansion-${cfg.key}`}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25, ease: "easeOut" }}
                      className="overflow-hidden"
                    >
                      <div
                        className="mt-2 p-4 rounded-lg border border-border/30 bg-muted/25 text-xs text-foreground/60 leading-relaxed"
                        data-testid={`expansion-${cfg.key.toLowerCase()}`}
                      >
                        {EXPANSION_CONTENT[cfg.key as "GUIDED" | "FULL_IMPLEMENTATION"]}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              )}
            </div>
          );
        })}
      </div>

      {!sprintEnabled && (
        <p
          className="mb-5 text-xs text-muted-foreground/50"
          data-testid="text-decision-sprint-unconfigured"
        >
          Execution Sprint entry is not configured.
        </p>
      )}

      {/* Outro */}
      <p
        className="text-xs text-foreground/35 leading-relaxed"
        data-testid="decision-panel-outro"
      >
        There is no obligation to proceed. You remain in control of what happens next.
      </p>
    </motion.div>
  );
}

// ─── Report Page ──────────────────────────────────────────────────────────────

export default function Report() {
  const params = useParams();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const [result, setResult] = useState<ReportRetrievalResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  // fetchedSummary — populated from the dedicated summary route when the report is
  // UNDER_REVIEW and no summary was embedded in the report response. This is the
  // persistence path: allows the summary to survive page refresh or revisit.
  const [fetchedSummary, setFetchedSummary] = useState<ImmediateSummary | null>(null);

  // Derived — null unless the runtime returned a released report.
  // All report-section renders below consume this value.
  const report: ReportData | null = result?.state === "READY" ? result.report : null;

  useEffect(() => {
    if (!id || isNaN(id)) {
      setLoading(false);
      return;
    }

    fetchReportData(id)
      .then(setResult)
      .catch((err: Error) => {
        console.warn("[REPORT] Report not available:", err?.message);
        setResult({ state: "INCOMPLETE" });
      })
      .finally(() => setLoading(false));
  }, [id]);

  // Dedicated summary fetch — fires only when UNDER_REVIEW and no embedded summary.
  // Prefers the embedded summary (present on /complete response); falls back to the
  // dedicated GET /api/oscar/summary/:id route for refresh/revisit persistence.
  // Failure is silent and must not alter the UNDER_REVIEW or ACCESS_DENIED classification.
  useEffect(() => {
    if (result?.state !== "UNDER_REVIEW" || !id || isNaN(id)) return;
    if (result.immediateSummary) return;
    fetchSummaryRoute(id)
      .then((s) => { if (s) setFetchedSummary(s); })
      .catch(() => {/* silent */});
  }, [result?.state, id]);

  useEffect(() => {
    if (report) {
      logEvent(report.conversationId, "report_opened", { sectionId: "governance_report" });
    }
  }, [report?.conversationId]);

  const handleCopy = useCallback(() => {
    if (!report) return;

    const lines: string[] = ["OSCAR GOVERNANCE REPORT", ""];

    if (report.executiveNarrative) lines.push("Executive Summary", report.executiveNarrative, "");
    if (report.keySignals.length > 0) lines.push("Key Signals Observed", ...report.keySignals.map((s) => `• ${s}`), "");
    if (report.signalDistribution) lines.push("Signal Distribution", report.signalDistribution, "");
    if (report.adoptionPersonality) lines.push("AI Adoption Personality", report.adoptionPersonality, "");
    if (report.realitySummary) lines.push("OSCAR Reality Summary", report.realitySummary, "");
    if (report.positioning) lines.push("Positioning", report.positioning, "");
    if (report.hasRealDomainScores && report.domainScores.length > 0) {
      lines.push("Domain Scores", ...report.domainScores.map((d) => `• ${d.domain}: ${d.score}/${d.max}`), "");
    }
    if (report.highestRiskDomains.length > 0) lines.push("Highest-Risk Domains", ...report.highestRiskDomains.map((d) => `• ${d}`), "");
    if (report.governanceTensions.length > 0) lines.push("Governance Tensions", ...report.governanceTensions.map((t) => `• ${t}`), "");
    if (report.domainObservations.length > 0) lines.push("Domain Observations", ...report.domainObservations.map((o) => `• ${o}`), "");
    if (report.structuralPatternAlignment) lines.push("Structural Pattern Alignment", report.structuralPatternAlignment, "");
    if (report.recommendedActions.length > 0) lines.push("Recommended Actions", ...report.recommendedActions.map((a) => `• ${a}`), "");
    if (report.nextGovernanceMove) lines.push("Your Next Governance Move", report.nextGovernanceMove, "");
    if (report.reflectionQuestion) lines.push("Leadership Reflection", report.reflectionQuestion, "");
    if (report.nextStep?.message) lines.push("Next Step", report.nextStep.message, "");

    navigator.clipboard.writeText(lines.join("\n")).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }, [report]);

  // ─── Loading ───────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-10 h-10 border-[3px] border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  // ─── Incomplete state ──────────────────────────────────────────────────────
  // Interpretation and decision panels must not render here.
  // Only shown when the diagnostic itself has not completed — not for under-review.

  if (!result || result.state === "INCOMPLETE") {
    return (
      <div
        className="min-h-screen bg-background flex items-center justify-center p-6"
        data-testid="page-report-incomplete"
      >
        <div className="max-w-md w-full text-center space-y-6">
          <p className="font-display font-semibold text-primary text-xl">O</p>
          <p
            className="text-foreground/75 leading-relaxed"
            data-testid="text-incomplete-state"
          >
            The diagnostic has not reached a complete state yet.
          </p>
          {id && !isNaN(id) ? (
            <Button
              onClick={() => setLocation(`/chat/${id}`)}
              data-testid="button-continue-diagnostic"
            >
              Continue diagnostic
            </Button>
          ) : (
            <Link href="/">
              <Button variant="outline" data-testid="button-return-home-incomplete">
                Return Home
              </Button>
            </Link>
          )}
        </div>
      </div>
    );
  }

  // ─── Access denied state ──────────────────────────────────────────────────
  // Generic 403 without a recognised under-review signal.
  // Must not display Founder Review wording or imply the diagnostic is incomplete.

  if (result.state === "ACCESS_DENIED") {
    return (
      <div
        className="min-h-screen bg-background flex items-center justify-center p-6"
        data-testid="page-report-access-denied"
      >
        <div className="max-w-md w-full text-center space-y-6">
          <p className="font-display font-semibold text-primary text-xl">O</p>
          <p
            className="text-foreground/75 leading-relaxed"
            data-testid="text-access-denied-message"
          >
            This report is not currently accessible.
          </p>
          <Link href="/">
            <Button variant="outline" data-testid="button-access-denied-home">
              Return Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // ─── Under-review state ────────────────────────────────────────────────────
  //
  // Two render modes controlled by result.reviewMode:
  //
  //   FOUNDER_REVIEW      — response contained report_under_review:true.
  //                         Show strong Founder Review / Human Decision Gate wording.
  //                         Show delivery timeframe.
  //
  //   NEUTRAL_PREPARATION — response only carried status:"UNDER_REVIEW" or another
  //                         governed signal without explicit Founder Review confirmation.
  //                         Show neutral "being prepared" wording.
  //                         Do NOT claim Founder Review is underway.
  //
  // Immediate summary shown in both modes when available (embedded or fetched).
  // Does not render full-report components in either mode.

  if (result.state === "UNDER_REVIEW") {
    const { immediateSummary, reviewMode } = result;
    const isFounderReview = reviewMode === "FOUNDER_REVIEW";
    const displaySummary = immediateSummary ?? fetchedSummary;

    return (
      <div
        className="min-h-screen bg-background flex items-center justify-center p-6"
        data-testid="page-report-under-review"
        data-review-mode={reviewMode}
      >
        <div className="max-w-xl w-full space-y-8">
          <p className="font-display font-semibold text-primary text-xl" data-testid="text-under-review-logo">
            O
          </p>

          {isFounderReview ? (
            <div className="space-y-3" data-testid="block-under-review-founder">
              <p
                className="text-lg font-display font-semibold text-foreground tracking-tight"
                data-testid="text-under-review-heading"
              >
                Your immediate summary is ready
              </p>
              <p
                className="text-foreground/65 leading-relaxed"
                data-testid="text-under-review-status"
              >
                Your full OSCAR report is now undergoing Founder Review. This Human
                Decision Gate ensures the final client-facing report is checked
                before release.
              </p>
            </div>
          ) : (
            <div className="space-y-3" data-testid="block-under-review-neutral">
              <p
                className="text-lg font-display font-semibold text-foreground tracking-tight"
                data-testid="text-under-review-heading"
              >
                Your report is being prepared
              </p>
              <p
                className="text-foreground/65 leading-relaxed"
                data-testid="text-under-review-status"
              >
                Your full report is being prepared and is not yet available.
              </p>
            </div>
          )}

          {displaySummary?.content && (
            <div
              className="border border-border/40 rounded-lg p-6 space-y-3"
              data-testid="block-immediate-summary"
            >
              <p className="text-[11px] font-semibold uppercase tracking-widest text-foreground/35">
                Immediate Summary
              </p>
              <p
                className="text-base text-foreground/75 leading-relaxed"
                data-testid="text-immediate-summary-content"
              >
                {displaySummary.content}
              </p>
            </div>
          )}

          {isFounderReview && (
            <p
              className="text-sm text-foreground/55 leading-relaxed"
              data-testid="text-under-review-delivery"
            >
              Your reviewed full report will be released within 3 working days.
            </p>
          )}

          <Link href="/">
            <Button variant="outline" size="sm" data-testid="button-under-review-home">
              Return Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // ─── Derived values ────────────────────────────────────────────────────────
  // All non-READY states (INCOMPLETE, ACCESS_DENIED, UNDER_REVIEW) return early above.
  // This guard is unreachable at runtime but gives TypeScript full null-narrowing
  // for every `report.xxx` reference in the render section below.
  if (!report) return null;

  const interpretation = report.interpretation ?? null;
  const recommendedPath = interpretation?.pathway_recommendation.recommended_path ?? null;

  // ─── Document ──────────────────────────────────────────────────────────────
  // Render order:
  // 1. Canonical report sections (Layer 1)
  // 2. Operational Interpretation panel (Layer 2) — if interpretation non-null
  // 3. Decision Pathways panel (Layer 3) — if interpretation non-null
  // 4. ReportBridge — if interpretation null
  // 5. Footer

  return (
    <div className="min-h-screen bg-background">

      {/* ── Quiet top bar ──────────────────────────────────────────────────── */}
      <div className="border-b border-border/30 bg-background sticky top-0 z-10 backdrop-blur-sm">
        <div className="max-w-[740px] mx-auto px-6 sm:px-8 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-display font-semibold text-sm text-primary leading-none">O</span>
            <span className="text-sm font-display font-medium text-foreground">Oscar</span>
          </div>
          <span className="text-xs text-muted-foreground tracking-wide">Diagnostic Report</span>
        </div>
      </div>

      {/* ── Document body ───────────────────────────────────────────────────── */}
      <div className="max-w-[740px] mx-auto px-6 sm:px-8 py-14 sm:py-20">

        {/* ── Hero ──────────────────────────────────────────────────────────── */}
        <motion.div {...fade(0)} className="mb-16" data-testid="text-report-title">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-foreground/30 mb-5">
            OSCAR · AI Governance Diagnostic
          </p>
          <h1 className="text-3xl sm:text-4xl font-display font-semibold text-foreground leading-tight tracking-tight mb-0">
            Governance Report
          </h1>
        </motion.div>

        {/* ── LAYER 1: Canonical report sections ─────────────────────────────
            All content sourced from result.report only.
            No interpretation, no pricing, no decision content here.         */}

        {/* Executive Summary */}
        {report.executiveNarrative && (
          <ReportSection title="Executive Summary" delay={0.05} testId="section-executive">
            <p className="whitespace-pre-line">{report.executiveNarrative}</p>
          </ReportSection>
        )}

        {/* Key Signals Observed */}
        {report.keySignals.length > 0 && (
          <ReportSection title="Key Signals Observed" delay={0.1} testId="section-signals">
            <BulletList items={report.keySignals} />
          </ReportSection>
        )}

        {/* Signal Distribution */}
        {report.signalDistribution && (
          <ReportSection title="Signal Distribution" delay={0.15} testId="section-distribution">
            <p>{report.signalDistribution}</p>
          </ReportSection>
        )}

        {/* AI Adoption Personality */}
        {report.adoptionPersonality && (
          <ReportSection title="AI Adoption Personality" delay={0.2} testId="section-personality">
            <p>{report.adoptionPersonality}</p>
          </ReportSection>
        )}

        {/* OSCAR Reality Summary */}
        {report.realitySummary && (
          <ReportSection title="OSCAR Reality Summary" delay={0.25} testId="section-reality">
            <p className="whitespace-pre-line">{report.realitySummary}</p>
          </ReportSection>
        )}

        {/* Positioning */}
        {report.positioning && (
          <ReportSection title="Positioning" delay={0.28} testId="section-positioning">
            <p className="whitespace-pre-line">{report.positioning}</p>
          </ReportSection>
        )}

        {/* Governance Domain Assessment — only when real scores provided */}
        {report.hasRealDomainScores && report.domainScores.length > 0 && (
          <motion.div
            {...fade(0.3)}
            data-testid="section-radar"
            className="border-t border-border/30 pt-10"
          >
            <h2 className="text-lg sm:text-xl font-display font-semibold text-foreground mb-6 tracking-tight">
              Governance Domain Assessment
            </h2>
            <div className="rounded-xl border border-border/30 p-6 sm:p-8 bg-card">
              <GovernanceRadar scores={report.domainScores} indicative={false} />
            </div>
          </motion.div>
        )}

        {/* Highest-Risk Domains */}
        {report.highestRiskDomains.length > 0 && (
          <ReportSection title="Highest-Risk Domains" delay={0.35} testId="section-risk">
            <BulletList items={report.highestRiskDomains} />
          </ReportSection>
        )}

        {/* Governance Tensions */}
        {report.governanceTensions.length > 0 && (
          <ReportSection title="Governance Tensions Detected" delay={0.4} testId="section-tensions">
            <BulletList items={report.governanceTensions} />
          </ReportSection>
        )}

        {/* Domain Observations */}
        {report.domainObservations.length > 0 && (
          <ReportSection title="Domain Observations" delay={0.45} testId="section-observations">
            <BulletList items={report.domainObservations} />
          </ReportSection>
        )}

        {/* Structural Pattern Alignment */}
        {report.structuralPatternAlignment && (
          <ReportSection title="Structural Pattern Alignment" delay={0.47} testId="section-structural-pattern">
            <p className="whitespace-pre-line">{report.structuralPatternAlignment}</p>
          </ReportSection>
        )}

        {/* Recommended Actions */}
        {report.recommendedActions.length > 0 && (
          <ReportSection title="Recommended Actions" delay={0.5} testId="section-actions">
            <BulletList items={report.recommendedActions} />
          </ReportSection>
        )}

        {/* Next Governance Move */}
        {report.nextGovernanceMove && (
          <ReportSection title="Your Next Governance Move" delay={0.55} testId="section-next-move">
            <p className="whitespace-pre-line">{report.nextGovernanceMove}</p>
          </ReportSection>
        )}

        {/* Leadership Reflection */}
        {report.reflectionQuestion && (
          <ReportSection title="Leadership Reflection" delay={0.6} testId="section-reflection">
            <p className="font-display font-medium text-base sm:text-lg italic leading-8 text-foreground/80">
              "{report.reflectionQuestion}"
            </p>
          </ReportSection>
        )}

        {/* Section 7 — Next Step: Single Action Anchor, render exactly as provided */}
        {(() => {
          const ns = report.nextStep;
          if (!ns?.lane || !ns?.message || !ns?.ctaText) return null;
          const laneRoute = getLaneRoute(ns.lane);
          const hasCtaUrl = !!ns.ctaUrl;
          // Block renders if there is a ctaUrl, a known lane route, or execution sprint is enabled.
          // If none of the above, there is genuinely nowhere to send the user — suppress the block.
          if (!hasCtaUrl && !laneRoute) return null;

          const sprintEnabled = executionSprintEnabled();
          // Button is actionable if: ctaUrl is present OR execution sprint is configured for lane.
          const ctaActionable = hasCtaUrl || sprintEnabled;

          const handleCtaClick = () => {
            logEvent(id, "cta_clicked", {
              sectionId: ns.lane,
              metadata: { cta: ns.ctaText },
            });
            emitCtaClicked({
              lane: ns.lane,
              cta: ns.ctaText,
              conversationId: String(id),
            });
            // ctaUrl from runtime takes priority — use as-is.
            if (hasCtaUrl) {
              window.open(ns.ctaUrl, "_blank", "noopener,noreferrer");
              return;
            }
            // Lane route maps to an unimplemented local path —
            // redirect to Execution Sprint with lane as route context instead.
            // mapExecutionFocus passes CAPTURE/CONTROL/SENSE through unchanged;
            // LANE_1/2/3 and other values return null (focus param omitted).
            if (laneRoute && sprintEnabled) {
              navigateToExecutionSprint({
                source: "oscar_report",
                intent: "execution_sprint",
                reportId: id,
                routeContext: ns.lane,
                focus: mapExecutionFocus(ns.lane) ?? undefined,
              });
            }
          };

          return (
            <motion.div
              {...fade(0.63)}
              data-testid="section-next-step"
              className="border-t border-border/30 pt-10"
            >
              <p className="text-[10px] font-semibold uppercase tracking-widest text-primary/60 mb-4">
                Next Step
              </p>
              {ns.nextStepText && (
                <p className="text-sm text-foreground/55 leading-relaxed mb-3">
                  {ns.nextStepText}
                </p>
              )}
              <p className="text-base sm:text-lg text-foreground leading-8 mb-6 whitespace-pre-line">
                {ns.message}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={handleCtaClick}
                disabled={!ctaActionable}
                data-testid="button-next-step-cta"
                data-lane={ns.lane}
              >
                {ns.ctaText}
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
              {!ctaActionable && (
                <p
                  className="mt-3 text-xs text-muted-foreground/50"
                  data-testid="text-next-step-sprint-unconfigured"
                >
                  Execution Sprint entry is not configured.
                </p>
              )}
              {ns.subtext && (
                <p className="text-xs text-muted-foreground mt-4 leading-relaxed">
                  {ns.subtext}
                </p>
              )}
            </motion.div>
          );
        })()}

        {/* ── LAYER 2: Operational Interpretation ─────────────────────────── */}
        {/* Condition: interpretation non-null only.                           */}
        {/* No report content mixed in. Visual signal: labelled + bg panel.   */}
        {interpretation && (
          <div className="mt-14">
            <OperationalInterpretationPanel interpretation={interpretation} />
          </div>
        )}

        {/* ── LAYER 3: Decision Pathways ───────────────────────────────────── */}
        {/* Condition: interpretation non-null only.                           */}
        {/* Three equal-weight cards. Sole interactive zone.                   */}
        {interpretation && (
          <div className="mt-14">
            <DecisionPathwaysPanel id={id} recommendedPath={recommendedPath} />
          </div>
        )}

        {/* ── Bridge ──────────────────────────────────────────────────────── */}
        {/* Suppressed when interpretation is present.                         */}
        {/* Renders unchanged when interpretation is null.                     */}
        {!interpretation && (
          <div className="mt-14">
            <ReportBridge id={id} />
          </div>
        )}

        {/* ── Footer ──────────────────────────────────────────────────────── */}
        <div className="mt-14 border-t border-border/30 pt-10 space-y-8">

          {/* Sovereignty note */}
          <p className="text-sm text-foreground/45 leading-relaxed">
            This report exists for you. Nothing has been shared, forwarded, or acted upon.
            Choosing whether to involve another person — and what they see — is a human decision.
            You remain in control at every stage.
          </p>

          {/* Navigation actions */}
          <motion.div
            {...fade(0.7)}
            className="flex flex-col sm:flex-row gap-3 flex-wrap"
          >
            <Button
              variant="outline"
              size="sm"
              className="gap-2"
              onClick={handleCopy}
              data-testid="button-copy-report"
            >
              {copied ? (
                <><Check className="w-3.5 h-3.5" />Copied</>
              ) : (
                <><Copy className="w-3.5 h-3.5" />Copy Report</>
              )}
            </Button>
            <Link href={`/summary/${id}`}>
              <Button
                variant="ghost"
                size="sm"
                className="gap-2 text-foreground/60 hover:text-foreground"
                data-testid="button-view-transcript"
              >
                <FileText className="w-3.5 h-3.5" />
                View Transcript
              </Button>
            </Link>
            <Link href="/">
              <Button
                variant="ghost"
                size="sm"
                className="gap-2 text-foreground/60 hover:text-foreground"
                data-testid="button-return-home"
              >
                <Home className="w-3.5 h-3.5" />
                Return Home
              </Button>
            </Link>
          </motion.div>

          {/* Workspace entry */}
          <div className="pt-2 pb-2" data-testid="block-workspace-entry">
            <p className="text-xs text-muted-foreground/50 mb-1.5">
              Your execution priority and pathway are in the workspace.
            </p>
            <Link href={`/workspace/${id}`}>
              <a
                className="text-xs text-primary hover:text-primary/70 font-medium transition-colors"
                data-testid="link-open-workspace"
              >
                Open workspace →
              </a>
            </Link>
          </div>

          {/* Oscar mark */}
          <div className="pt-4 pb-2">
            <p className="font-display font-semibold text-sm text-foreground/50 mb-0.5">Oscar</p>
            <p className="text-xs text-muted-foreground/40">AI Reality Diagnostic</p>
          </div>

        </div>

      </div>
    </div>
  );
}
