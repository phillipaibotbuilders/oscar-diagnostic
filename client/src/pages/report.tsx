import { useEffect, useState, useCallback } from "react";
import { useParams, Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Copy, Check, Home, FileText, AlertTriangle, Target,
  BarChart3, Shield, Eye, Lightbulb, ArrowRight, HelpCircle,
  Layers, Zap, Activity, Compass, Tag, ChevronDown, ChevronUp,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { GovernanceRadar } from "@/components/radar-chart";
import {
  fetchReportData, type ReportData, type OperationalInterpretation,
  type RecommendedPath,
} from "@/lib/report";
import { getLaneRoute, emitCtaClicked } from "@/lib/cta-router";
import { logEvent } from "@/lib/telemetry";

const fade = (delay = 0) => ({
  initial: { opacity: 0, y: 12 } as const,
  animate: { opacity: 1, y: 0 } as const,
  transition: { duration: 0.5, delay, ease: "easeOut" as const },
});

// ─── Shared sub-components ────────────────────────────────────────────────────

function ReportSection({
  title,
  icon: Icon,
  children,
  accent = false,
  delay = 0,
  testId,
}: {
  title: string;
  icon: React.ElementType;
  children: React.ReactNode;
  accent?: boolean;
  delay?: number;
  testId: string;
}) {
  return (
    <motion.div {...fade(delay)} data-testid={testId}>
      <Card
        className={`border-border/50 shadow-sm overflow-hidden ${
          accent ? "border-l-4 border-l-primary/40" : ""
        }`}
      >
        <CardContent className="p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center flex-shrink-0">
              <Icon className="w-4 h-4 text-primary" />
            </div>
            <h2 className="text-lg font-display font-semibold text-foreground">{title}</h2>
          </div>
          <div className="text-sm sm:text-base text-foreground/80 leading-relaxed">
            {children}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-3">
          <div className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-primary/50 mt-2" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

// ─── Report → Execution Sprint Bridge ────────────────────────────────────────
//
// Static UI block — all text fixed as specified.
// No report data is read. No scores, lane, or results referenced.
// Neutral, optional, non-coercive.

function ReportBridge({ id }: { id: number }) {
  const [decidedLater, setDecidedLater] = useState(false);

  // Bridge telemetry uses "choice" — not "lane".
  // "lane" is reserved for the formal runtime lane-classification system.
  const handleSprint = () => {
    logEvent(id, "bridge_cta_clicked", {
      sectionId: "bridge",
      metadata: { choice: "execution_sprint" },
    });
  };

  const handleWalkthrough = () => {
    logEvent(id, "bridge_cta_clicked", {
      sectionId: "bridge",
      metadata: { choice: "guided_walkthrough" },
    });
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
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
      data-testid="block-report-bridge"
    >
      {/* Visual separator */}
      <div className="pt-10 mb-10 border-t border-border/40" />

      {/* Block 1 — Transition */}
      <div className="mb-10" data-testid="bridge-block-transition">
        <h2 className="text-2xl sm:text-3xl font-display font-semibold text-foreground mb-6 tracking-tight">
          What happens next
        </h2>
        <div className="space-y-4 text-base text-foreground/70 leading-relaxed">
          <p>
            The diagnostic has now done its job.
          </p>
          <p>
            You have a clearer view of how decisions are currently happening inside the business, where pressure is building, and where the real constraint sits.
          </p>
          <p>
            The next step is not whether the issue exists.<br />
            The next step is whether you want to act on it alone, or with structured support.
          </p>
        </div>
      </div>

      {/* Block 2 — Two Path Options */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8"
        data-testid="bridge-block-paths"
      >
        <Card className="border-border/50 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-3">
              <FileText className="w-4 h-4 text-foreground/40 flex-shrink-0" />
              <p className="text-sm font-display font-semibold text-foreground leading-snug">
                Take the report and move forward independently
              </p>
            </div>
            <p className="text-sm text-foreground/60 leading-relaxed">
              You may prefer to review the report internally, decide your own priorities, and act in your own time.
            </p>
          </CardContent>
        </Card>

        <Card className="border-border/50 shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-4 h-4 text-primary/60 flex-shrink-0" />
              <p className="text-sm font-display font-semibold text-foreground leading-snug">
                Use the Execution Sprint
              </p>
            </div>
            <p className="text-sm text-foreground/60 leading-relaxed">
              If you want to convert the diagnostic into a defined first move, the Execution Sprint provides a focused implementation layer built around the findings already surfaced.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Block 3 — Execution Sprint Card */}
      <Card
        className="border-border/60 shadow-sm mb-8"
        data-testid="bridge-block-sprint-card"
      >
        <CardContent className="p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center flex-shrink-0">
              <Zap className="w-4 h-4 text-primary" />
            </div>
            <p className="text-[10px] font-semibold uppercase tracking-widest text-primary/70">
              Execution Sprint
            </p>
          </div>
          <p className="text-sm sm:text-base text-foreground/80 leading-relaxed mb-5">
            A focused implementation step for organisations that do not want the diagnostic to remain theoretical.
          </p>
          <p className="text-sm text-foreground/70 leading-relaxed mb-4">
            The Sprint is designed to help you turn the report into:
          </p>
          <ul className="space-y-2 mb-0">
            {[
              "one clarified operational priority",
              "one agreed direction",
              "one first practical implementation step",
            ].map((item) => (
              <li key={item} className="flex items-start gap-3 text-sm text-foreground/70">
                <div className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-primary/50 mt-2" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <p className="text-sm text-foreground/60 leading-relaxed mt-5">
            It is structured, contained, and directly connected to the diagnostic you have just completed.
          </p>
        </CardContent>
      </Card>

      {/* Block 4 — CTA Options */}
      <div
        className="flex flex-col sm:flex-row gap-3 flex-wrap"
        data-testid="bridge-block-cta"
      >
        <Button
          size="lg"
          className="gap-2 shadow-sm shadow-primary/10"
          onClick={handleSprint}
          data-testid="button-bridge-sprint"
        >
          <Zap className="w-4 h-4" />
          Proceed with Execution Sprint
        </Button>
        <Button
          variant="outline"
          size="lg"
          className="gap-2"
          onClick={handleWalkthrough}
          data-testid="button-bridge-walkthrough"
        >
          Book a guided walkthrough
        </Button>
        <Button
          variant="ghost"
          size="lg"
          className="text-muted-foreground hover:text-foreground"
          onClick={handleDecideLater}
          data-testid="button-bridge-later"
        >
          Keep the report and decide later
        </Button>
      </div>

      {/* Decide-later confirmation — appears only after button click */}
      {decidedLater && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35 }}
          className="mt-4 text-sm text-muted-foreground"
          data-testid="text-bridge-decide-later-confirm"
        >
          Understood. You can return to this report whenever you're ready.
        </motion.p>
      )}
    </motion.div>
  );
}

// ─── Operational Interpretation Panel ─────────────────────────────────────────
//
// Renders only when report.interpretation is non-null.
// All content comes directly from result.interpretation.operational.
// No report section content is mixed in here.
// Styled softer than the canonical report to signal "explanatory, not authoritative".

function OperationalInterpretationPanel({
  interpretation,
}: {
  interpretation: OperationalInterpretation;
}) {
  const { operational_scale, pathway_recommendation, offer_mapping } = interpretation;

  const classificationLabel: Record<string, string> = {
    SME_SIMPLE:       "SME — Simple",
    SME_GROWING:      "SME — Growing",
    MID_MARKET:       "Mid-Market",
    ENTERPRISE:       "Enterprise",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.05, ease: "easeOut" }}
      data-testid="panel-operational-interpretation"
    >
      {/* Section divider */}
      <div className="pt-10 mb-10 border-t border-border/40" />

      {/* Section header */}
      <div className="mb-7">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-8 h-8 rounded-lg bg-muted/60 flex items-center justify-center flex-shrink-0">
            <Activity className="w-4 h-4 text-foreground/50" />
          </div>
          <h2 className="text-xl sm:text-2xl font-display font-semibold text-foreground tracking-tight">
            Operational Interpretation
          </h2>
        </div>
        <p className="text-sm text-foreground/50 leading-relaxed pl-11">
          What Oscar's findings mean in the context of how your organisation operates.
        </p>
      </div>

      <div className="space-y-4">

        {/* A — Operational Scale */}
        <Card
          className="border-border/40 shadow-sm bg-muted/20"
          data-testid="card-operational-scale"
        >
          <CardContent className="p-6 sm:p-7">
            <div className="flex items-center gap-2.5 mb-3">
              <BarChart3 className="w-4 h-4 text-foreground/40 flex-shrink-0" />
              <h3 className="text-sm font-display font-semibold text-foreground">
                Operational Scale
              </h3>
              {/* Classification meta — shown if present, purely informational */}
              {operational_scale.classification && (
                <span
                  className="ml-auto text-[10px] font-medium uppercase tracking-wider text-foreground/40 bg-muted/60 px-2 py-0.5 rounded-full"
                  data-testid="text-scale-classification"
                >
                  {classificationLabel[operational_scale.classification] ?? operational_scale.classification}
                </span>
              )}
            </div>
            <p
              className="text-sm sm:text-base text-foreground/70 leading-relaxed"
              data-testid="text-scale-narrative"
            >
              {operational_scale.narrative}
            </p>
          </CardContent>
        </Card>

        {/* B — Suggested Pathway */}
        <Card
          className="border-border/40 shadow-sm bg-muted/20"
          data-testid="card-pathway-recommendation"
        >
          <CardContent className="p-6 sm:p-7">
            <div className="flex items-center gap-2.5 mb-3">
              <Compass className="w-4 h-4 text-foreground/40 flex-shrink-0" />
              <h3 className="text-sm font-display font-semibold text-foreground">
                Suggested Pathway
              </h3>
            </div>
            <p
              className="text-sm sm:text-base text-foreground/70 leading-relaxed mb-3"
              data-testid="text-pathway-narrative"
            >
              {pathway_recommendation.narrative}
            </p>
            {pathway_recommendation.recommendation_basis && (
              <p
                className="text-xs text-foreground/45 leading-relaxed border-t border-border/30 pt-3 mt-3"
                data-testid="text-pathway-basis"
              >
                {pathway_recommendation.recommendation_basis}
              </p>
            )}
          </CardContent>
        </Card>

        {/* C — Typical Delivery Range */}
        <Card
          className="border-border/40 shadow-sm bg-muted/20"
          data-testid="card-offer-mapping"
        >
          <CardContent className="p-6 sm:p-7">
            <div className="flex items-center gap-2.5 mb-3">
              <Tag className="w-4 h-4 text-foreground/40 flex-shrink-0" />
              <h3 className="text-sm font-display font-semibold text-foreground">
                Typical Delivery Range
              </h3>
            </div>
            <p
              className="text-sm sm:text-base text-foreground/70 leading-relaxed"
              data-testid="text-offer-pricing-band"
            >
              {offer_mapping.pricing_band}
            </p>
            {offer_mapping.delivery_scope && (
              <p
                className="text-sm text-foreground/50 leading-relaxed mt-2"
                data-testid="text-offer-delivery-scope"
              >
                {offer_mapping.delivery_scope}
              </p>
            )}
          </CardContent>
        </Card>

      </div>
    </motion.div>
  );
}

// ─── Decision Pathways Panel ──────────────────────────────────────────────────
//
// Renders only when report.interpretation is non-null.
// Three equal-weight cards. No card is visually dominant.
// recommended_path gets a subtle "Suggested" badge only — no size/weight change.
// SELF_DIRECTED → confirmation message in-place (no navigation).
// GUIDED / FULL_IMPLEMENTATION → inline expansion panel.
// Telemetry: operational_pathway_clicked with selected_path + recommended_path.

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

    // GUIDED / FULL_IMPLEMENTATION — toggle inline expansion
    setExpandedCard((prev) => (prev === key ? null : key));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.1, ease: "easeOut" }}
      data-testid="panel-decision-pathways"
    >
      {/* Section divider */}
      <div className="pt-10 mb-10 border-t border-border/40" />

      {/* Intro */}
      <div className="mb-8" data-testid="decision-panel-intro">
        <p className="text-base sm:text-lg font-display font-medium text-foreground mb-2">
          You now have a clear view of the constraint.
        </p>
        <p className="text-sm text-foreground/60 leading-relaxed">
          There are three ways to move forward — depending on how you want to approach it.
        </p>
      </div>

      {/* Three equal-weight cards */}
      <div
        className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8"
        data-testid="decision-panel-cards"
      >
        {PATHWAY_CONFIGS.map((cfg) => {
          const isSuggested = recommendedPath === cfg.key;
          const isExpanded = expandedCard === cfg.key;
          const isSelfDirected = cfg.key === "SELF_DIRECTED";
          const isExpandable = cfg.key === "GUIDED" || cfg.key === "FULL_IMPLEMENTATION";

          return (
            <div key={cfg.key} data-testid={cfg.testId} className="flex flex-col">
              <Card
                className={`border-border/50 shadow-sm flex-1 transition-colors ${
                  isSuggested
                    ? "border-primary/30 bg-primary/[0.03]"
                    : "bg-card"
                }`}
              >
                <CardContent className="p-6 flex flex-col h-full">
                  {/* Suggested badge — subtle, no size change */}
                  {isSuggested && (
                    <span
                      className="self-start text-[10px] font-semibold uppercase tracking-widest text-primary/70 bg-primary/8 px-2 py-0.5 rounded-full mb-3"
                      data-testid={`badge-suggested-${cfg.key.toLowerCase()}`}
                    >
                      Suggested
                    </span>
                  )}

                  <h3 className="text-sm font-display font-semibold text-foreground mb-2 leading-snug">
                    {cfg.title}
                  </h3>
                  <p className="text-xs text-foreground/60 leading-relaxed mb-5 flex-1">
                    {cfg.body}
                  </p>

                  {/* Button — identical size/weight across all three cards */}
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full gap-1.5 text-xs"
                    onClick={() => handlePathClick(cfg.key)}
                    data-testid={cfg.buttonTestId}
                  >
                    {cfg.buttonLabel}
                    {isExpandable && (
                      isExpanded
                        ? <ChevronUp className="w-3 h-3" />
                        : <ChevronDown className="w-3 h-3" />
                    )}
                  </Button>

                  {/* SELF_DIRECTED confirmation — inline, below button */}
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
                </CardContent>
              </Card>

              {/* Inline expansion — GUIDED / FULL_IMPLEMENTATION */}
              {isExpandable && (
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      key={`expansion-${cfg.key}`}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3, ease: "easeOut" }}
                      className="overflow-hidden"
                    >
                      <div
                        className="mt-2 p-5 rounded-lg border border-border/40 bg-muted/30 text-xs text-foreground/65 leading-relaxed"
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

      {/* Outro */}
      <p
        className="text-xs text-foreground/40 leading-relaxed text-center"
        data-testid="decision-panel-outro"
      >
        There is no obligation to proceed.
        You remain in control of what happens next.
      </p>
    </motion.div>
  );
}

// ─── Report Page ──────────────────────────────────────────────────────────────

export default function Report() {
  const params = useParams();
  const id = Number(params.id);
  const [, setLocation] = useLocation();
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id || isNaN(id)) {
      setLoading(false);
      return;
    }

    fetchReportData(id)
      .then(setReport)
      .catch((err: Error) => {
        console.warn("[REPORT] Report not available:", err?.message);
        // report stays null — incomplete state rendered
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (report) {
      logEvent(report.conversationId, "report_opened", { sectionId: "governance_report" });
    }
  }, [report?.conversationId]);

  const handleCopy = useCallback(() => {
    if (!report) return;

    const lines: string[] = ["OSCAR GOVERNANCE REPORT", ""];

    if (report.executiveNarrative) {
      lines.push("Executive Summary", report.executiveNarrative, "");
    }
    if (report.keySignals.length > 0) {
      lines.push("Key Signals Observed", ...report.keySignals.map((s) => `• ${s}`), "");
    }
    if (report.signalDistribution) {
      lines.push("Signal Distribution", report.signalDistribution, "");
    }
    if (report.adoptionPersonality) {
      lines.push("AI Adoption Personality", report.adoptionPersonality, "");
    }
    if (report.realitySummary) {
      lines.push("OSCAR Reality Summary", report.realitySummary, "");
    }
    if (report.positioning) {
      lines.push("Positioning", report.positioning, "");
    }
    if (report.hasRealDomainScores && report.domainScores.length > 0) {
      lines.push(
        "Domain Scores",
        ...report.domainScores.map((d) => `• ${d.domain}: ${d.score}/${d.max}`),
        ""
      );
    }
    if (report.highestRiskDomains.length > 0) {
      lines.push("Highest-Risk Domains", ...report.highestRiskDomains.map((d) => `• ${d}`), "");
    }
    if (report.governanceTensions.length > 0) {
      lines.push("Governance Tensions", ...report.governanceTensions.map((t) => `• ${t}`), "");
    }
    if (report.domainObservations.length > 0) {
      lines.push("Domain Observations", ...report.domainObservations.map((o) => `• ${o}`), "");
    }
    if (report.structuralPatternAlignment) {
      lines.push("Structural Pattern Alignment", report.structuralPatternAlignment, "");
    }
    if (report.recommendedActions.length > 0) {
      lines.push("Recommended Actions", ...report.recommendedActions.map((a) => `• ${a}`), "");
    }
    if (report.nextGovernanceMove) {
      lines.push("Your Next Governance Move", report.nextGovernanceMove, "");
    }
    if (report.reflectionQuestion) {
      lines.push("Leadership Reflection", report.reflectionQuestion, "");
    }
    if (report.nextStep?.message) {
      lines.push("Next Step", report.nextStep.message, "");
    }

    navigator.clipboard.writeText(lines.join("\n")).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  }, [report]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  // ─── Incomplete state ──────────────────────────────────────────────────────
  // Shown when runtime has not returned a complete report.
  // DO NOT generate report content. DO NOT fill gaps.
  // Interpretation and decision panels must not render here.
  if (!report) {
    return (
      <div
        className="min-h-screen bg-background flex items-center justify-center p-6"
        data-testid="page-report-incomplete"
      >
        <div className="max-w-md w-full text-center space-y-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary/8">
            <span className="font-display font-bold text-2xl text-primary">O</span>
          </div>
          <p
            className="text-foreground/80 leading-relaxed"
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

  // ─── Render order ──────────────────────────────────────────────────────────
  // 1. Canonical report sections (from result.report)
  // 2. Operational Interpretation panel (from result.interpretation.operational) — if non-null
  // 3. Decision Pathways panel (same condition as #2) — if non-null
  // 4. Report Bridge (static, always)
  // 5. Footer

  const interpretation = report.interpretation ?? null;
  const recommendedPath = interpretation?.pathway_recommendation.recommended_path ?? null;

  return (
    <div className="min-h-screen bg-background py-10 sm:py-16 px-4 sm:px-8">
      <div className="max-w-3xl mx-auto space-y-6">

        <motion.div {...fade(0)} className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary/8 mb-5">
            <span className="font-display font-bold text-2xl text-primary">O</span>
          </div>
          <h1
            className="text-3xl sm:text-4xl font-display font-semibold text-foreground mb-2 tracking-tight"
            data-testid="text-report-title"
          >
            OSCAR Governance Report
          </h1>
        </motion.div>

        {/* ── LAYER 1: Canonical report sections ──────────────────────────── */}

        {/* Executive Summary */}
        {report.executiveNarrative && (
          <ReportSection title="Executive Summary" icon={FileText} delay={0.05} testId="section-executive" accent>
            <p className="whitespace-pre-line">{report.executiveNarrative}</p>
          </ReportSection>
        )}

        {/* Key Signals Observed */}
        {report.keySignals.length > 0 && (
          <ReportSection title="Key Signals Observed" icon={Eye} delay={0.1} testId="section-signals">
            <BulletList items={report.keySignals} />
          </ReportSection>
        )}

        {/* Signal Distribution */}
        {report.signalDistribution && (
          <ReportSection title="Signal Distribution" icon={BarChart3} delay={0.15} testId="section-distribution" accent>
            <p>{report.signalDistribution}</p>
          </ReportSection>
        )}

        {/* AI Adoption Personality */}
        {report.adoptionPersonality && (
          <ReportSection title="AI Adoption Personality" icon={Lightbulb} delay={0.2} testId="section-personality">
            <p>{report.adoptionPersonality}</p>
          </ReportSection>
        )}

        {/* OSCAR Reality Summary */}
        {report.realitySummary && (
          <ReportSection title="OSCAR Reality Summary" icon={Shield} delay={0.25} testId="section-reality" accent>
            <p className="whitespace-pre-line">{report.realitySummary}</p>
          </ReportSection>
        )}

        {/* Section 6 — Positioning: render exactly as provided */}
        {report.positioning && (
          <ReportSection title="Positioning" icon={Target} delay={0.28} testId="section-positioning" accent>
            <p className="whitespace-pre-line">{report.positioning}</p>
          </ReportSection>
        )}

        {/* Governance Domain Assessment — only when real scores provided */}
        {report.hasRealDomainScores && report.domainScores.length > 0 && (
          <motion.div {...fade(0.3)} data-testid="section-radar">
            <Card className="border-border/50 shadow-sm overflow-hidden">
              <CardContent className="p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center flex-shrink-0">
                    <Target className="w-4 h-4 text-primary" />
                  </div>
                  <h2 className="text-lg font-display font-semibold text-foreground">
                    Governance Domain Assessment
                  </h2>
                </div>
                <GovernanceRadar scores={report.domainScores} indicative={false} />
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Highest-Risk Domains */}
        {report.highestRiskDomains.length > 0 && (
          <ReportSection title="Highest-Risk Domains" icon={AlertTriangle} delay={0.35} testId="section-risk" accent>
            <BulletList items={report.highestRiskDomains} />
          </ReportSection>
        )}

        {/* Governance Tensions */}
        {report.governanceTensions.length > 0 && (
          <ReportSection title="Governance Tensions Detected" icon={Shield} delay={0.4} testId="section-tensions">
            <BulletList items={report.governanceTensions} />
          </ReportSection>
        )}

        {/* Domain Observations */}
        {report.domainObservations.length > 0 && (
          <ReportSection title="Domain Observations" icon={Eye} delay={0.45} testId="section-observations" accent>
            <BulletList items={report.domainObservations} />
          </ReportSection>
        )}

        {/* Structural Pattern Alignment — full block if present; nothing if null */}
        {report.structuralPatternAlignment && (
          <ReportSection title="Structural Pattern Alignment" icon={Layers} delay={0.47} testId="section-structural-pattern" accent>
            <p className="whitespace-pre-line">{report.structuralPatternAlignment}</p>
          </ReportSection>
        )}

        {/* Recommended Actions */}
        {report.recommendedActions.length > 0 && (
          <ReportSection title="Recommended Actions" icon={Lightbulb} delay={0.5} testId="section-actions">
            <BulletList items={report.recommendedActions} />
          </ReportSection>
        )}

        {/* Next Governance Move */}
        {report.nextGovernanceMove && (
          <ReportSection title="Your Next Governance Move" icon={ArrowRight} delay={0.55} testId="section-next-move" accent>
            <p className="whitespace-pre-line">{report.nextGovernanceMove}</p>
          </ReportSection>
        )}

        {/* Leadership Reflection */}
        {report.reflectionQuestion && (
          <ReportSection title="Leadership Reflection" icon={HelpCircle} delay={0.6} testId="section-reflection">
            <p className="text-foreground font-display font-medium text-base sm:text-lg italic leading-relaxed">
              "{report.reflectionQuestion}"
            </p>
          </ReportSection>
        )}

        {/* Section 7 — Next Step (Single Action Anchor): render exactly as provided */}
        {(() => {
          const ns = report.nextStep;
          if (!ns?.lane || !ns?.message || !ns?.ctaText) return null;
          const laneRoute = getLaneRoute(ns.lane);
          const hasCtaUrl = !!ns.ctaUrl;
          if (!laneRoute && !hasCtaUrl) return null;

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
            if (laneRoute) {
              setLocation(laneRoute);
            } else if (hasCtaUrl) {
              window.open(ns.ctaUrl, "_blank", "noopener,noreferrer");
            }
          };

          return (
            <motion.div {...fade(0.63)} data-testid="section-next-step">
              <Card className="border-primary/30 border-l-4 border-l-primary shadow-sm overflow-hidden">
                <CardContent className="p-6 sm:p-8">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-primary/70 mb-4">
                    Next Step
                  </p>
                  {ns.nextStepText && (
                    <p className="text-sm text-foreground/60 leading-relaxed mb-3">
                      {ns.nextStepText}
                    </p>
                  )}
                  <p className="text-base sm:text-lg text-foreground leading-relaxed mb-6 whitespace-pre-line">
                    {ns.message}
                  </p>
                  <Button
                    size="lg"
                    className="gap-2 shadow-md shadow-primary/15"
                    onClick={handleCtaClick}
                    data-testid="button-next-step-cta"
                    data-lane={ns.lane}
                  >
                    {ns.ctaText}
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                  {ns.subtext && (
                    <p className="text-xs text-muted-foreground mt-4 leading-relaxed">
                      {ns.subtext}
                    </p>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          );
        })()}

        {/* ── LAYER 2: Operational Interpretation ─────────────────────────── */}
        {/* Renders only when runtime returned interpretation data.            */}
        {/* No report content is mixed in. Styled softer than report.          */}
        {interpretation && (
          <OperationalInterpretationPanel interpretation={interpretation} />
        )}

        {/* ── LAYER 3: Decision Pathways Panel ────────────────────────────── */}
        {/* Renders only when runtime returned interpretation data.            */}
        {/* Three equal-weight cards. Recommended path gets subtle badge only. */}
        {interpretation && (
          <DecisionPathwaysPanel id={id} recommendedPath={recommendedPath} />
        )}

        {/* ── Bridge (suppressed when interpretation is present) ─────────── */}
        {/* When interpretation is null: renders as before.                  */}
        {/* When interpretation is non-null: suppressed — Decision Pathways  */}
        {/* panel (Layer 3) is the sole "what next" surface.                 */}
        {!interpretation && <ReportBridge id={id} />}

        <motion.div {...fade(0.65)} className="pt-4">
          <Card className="border-border/50 shadow-sm">
            <CardContent className="p-6">
              <p className="text-sm text-foreground/60 leading-relaxed">
                This report exists for you. Nothing has been shared, forwarded, or acted upon.
                Choosing whether to involve another person — and what they see — is a human decision.
                This report is retained so it can be revisited later if you choose.
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          {...fade(0.7)}
          className="flex flex-col sm:flex-row gap-4 justify-center pt-4 flex-wrap"
        >
          <Button
            variant="outline"
            size="lg"
            className="w-full sm:w-auto gap-2"
            onClick={handleCopy}
            data-testid="button-copy-report"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Copy Report
              </>
            )}
          </Button>
          <Link href={`/summary/${id}`}>
            <Button
              variant="ghost"
              size="lg"
              className="w-full sm:w-auto gap-2"
              data-testid="button-view-transcript"
            >
              <FileText className="w-4 h-4" />
              View Transcript
            </Button>
          </Link>
          <Link href="/">
            <Button
              variant="ghost"
              size="lg"
              className="w-full sm:w-auto gap-2"
              data-testid="button-return-home"
            >
              <Home className="w-4 h-4" />
              Return Home
            </Button>
          </Link>
        </motion.div>

        <motion.div {...fade(0.72)} className="pt-2 pb-2 text-center" data-testid="block-workspace-entry">
          <p className="text-xs text-muted-foreground/60 mb-1.5">
            Your execution priority and pathway are in the workspace.
          </p>
          <Link href={`/workspace/${id}`}>
            <a
              className="text-xs text-primary hover:text-primary/75 font-medium transition-colors"
              data-testid="link-open-workspace"
            >
              Open workspace →
            </a>
          </Link>
        </motion.div>

        <motion.div {...fade(0.75)} className="pt-6 pb-8">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-primary/8 mb-3">
              <span className="font-display font-bold text-lg text-primary">O</span>
            </div>
            <p className="font-display font-semibold text-base mb-0.5">Oscar</p>
            <p className="text-muted-foreground text-xs mb-2">AI Reality Diagnostic</p>
            <p className="text-[10px] text-muted-foreground/40 italic">AI with a Human Heartbeat</p>
          </div>
        </motion.div>

      </div>
    </div>
  );
}
