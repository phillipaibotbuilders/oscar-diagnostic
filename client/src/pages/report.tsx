import { useEffect, useState, useCallback } from "react";
import { useParams, Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Copy, Check, Home, FileText, AlertTriangle, Target,
  BarChart3, Shield, Eye, Lightbulb, ArrowRight, HelpCircle, Layers,
} from "lucide-react";
import { motion } from "framer-motion";
import { GovernanceRadar } from "@/components/radar-chart";
import { fetchReportData, type ReportData } from "@/lib/report";
import { getLaneRoute, emitCtaClicked } from "@/lib/cta-router";
import { logEvent } from "@/lib/telemetry";

const fade = (delay = 0) => ({
  initial: { opacity: 0, y: 12 } as const,
  animate: { opacity: 1, y: 0 } as const,
  transition: { duration: 0.5, delay, ease: "easeOut" as const },
});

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

  // ─── Report ────────────────────────────────────────────────────────────────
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
