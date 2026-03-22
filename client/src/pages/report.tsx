import { useEffect, useState, useCallback } from "react";
import { useParams, Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Copy, Check, Home, FileText, AlertTriangle, Target, BarChart3, Shield, Eye, Lightbulb, ArrowRight, HelpCircle } from "lucide-react";
import { motion } from "framer-motion";
import { GovernanceRadar } from "@/components/radar-chart";
import { fetchReportData, type ReportData, CANONICAL_DOMAIN_NAMES } from "@/lib/report";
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
      <Card className={`border-border/50 shadow-sm overflow-hidden ${accent ? "border-l-4 border-l-primary/40" : ""}`}>
        <CardContent className="p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center flex-shrink-0">
              <Icon className="w-4 h-4 text-primary" />
            </div>
            <h2 className="text-lg font-display font-semibold text-foreground">{title}</h2>
          </div>
          <div className="text-sm sm:text-base text-foreground/80 leading-relaxed">{children}</div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function BulletList({ items, emptyText }: { items: string[]; emptyText: string }) {
  if (!items || items.length === 0) {
    return <p className="text-muted-foreground italic">{emptyText}</p>;
  }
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
        if (err?.message === "NO_DATA") {
          setReport({
            conversationId: id,
            structured: false,
            hasRealDomainScores: false,
            executiveNarrative: "",
            keySignals: [],
            signalDistribution: "",
            adoptionPersonality: "",
            realitySummary: "",
            domainScores: CANONICAL_DOMAIN_NAMES.map((domain) => ({
              domain,
              score: 50,
              max: 100,
            })),
            highestRiskDomains: [],
            governanceTensions: [],
            domainObservations: [],
            recommendedActions: [],
            nextGovernanceMove: "",
            reflectionQuestion: "",
            transcript: [],
          });
        } else {
          console.warn("[REPORT] Failed to load report:", err?.message);
        }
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

    const sections = [
      "OSCAR GOVERNANCE REPORT",
      "",
      "Executive Summary",
      report.executiveNarrative,
      "",
      "Key Signals Observed",
      ...report.keySignals.map((s) => `• ${s}`),
      "",
      "Signal Distribution",
      report.signalDistribution,
      "",
      "AI Adoption Personality",
      report.adoptionPersonality,
      "",
      "OSCAR Reality Summary",
      report.realitySummary,
      "",
      "Domain Scores",
      ...report.domainScores.map((d) => `• ${d.domain}: ${d.score}/${d.max}`),
      "",
      "Highest-Risk Domains",
      ...report.highestRiskDomains.map((d) => `• ${d}`),
      "",
      "Governance Tensions",
      ...report.governanceTensions.map((t) => `• ${t}`),
      "",
      "Domain Observations",
      ...report.domainObservations.map((o) => `• ${o}`),
      "",
      "Recommended Actions",
      ...report.recommendedActions.map((a) => `• ${a}`),
      "",
      "Your Next Governance Move",
      report.nextGovernanceMove,
      "",
      "Leadership Reflection",
      report.reflectionQuestion,
    ];

    navigator.clipboard.writeText(sections.join("\n")).then(() => {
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

  if (!report) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Report data could not be loaded.</p>
          <Link href="/">
            <Button variant="outline">Return Home</Button>
          </Link>
        </div>
      </div>
    );
  }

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
          <p className="text-muted-foreground text-sm">
            Your diagnostic session has been analysed. This report exists for you alone.
          </p>
          {!report.structured && (
            <p className="text-[10px] text-muted-foreground/40 mt-2 uppercase tracking-widest" data-testid="text-report-source">
              Derived from diagnostic conversation
            </p>
          )}
        </motion.div>

        <ReportSection title="Executive Summary" icon={FileText} delay={0.05} testId="section-executive" accent>
          <p className="whitespace-pre-line">
            {report.executiveNarrative || "Your diagnostic session has been analysed. The executive summary will detail key governance patterns identified during the conversation."}
          </p>
        </ReportSection>

        <ReportSection title="Key Signals Observed" icon={Eye} delay={0.1} testId="section-signals">
          <BulletList items={report.keySignals} emptyText="No specific signals were isolated during this session." />
        </ReportSection>

        <ReportSection title="Signal Distribution" icon={BarChart3} delay={0.15} testId="section-distribution" accent>
          <p>
            {report.signalDistribution || "Signal distribution was assessed across governance, accountability, visibility, and operational control domains."}
          </p>
        </ReportSection>

        <ReportSection title="AI Adoption Personality" icon={Lightbulb} delay={0.2} testId="section-personality">
          <p>
            {report.adoptionPersonality || "Your organisation's AI adoption profile has been assessed based on the patterns identified during the diagnostic conversation."}
          </p>
        </ReportSection>

        <ReportSection title="OSCAR Reality Summary" icon={Shield} delay={0.25} testId="section-reality" accent>
          <p className="whitespace-pre-line">
            {report.realitySummary || "Based on the diagnostic conversation, a detailed governance assessment has been prepared covering your organisation's AI readiness."}
          </p>
        </ReportSection>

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
              <GovernanceRadar scores={report.domainScores} indicative={!report.hasRealDomainScores} />
            </CardContent>
          </Card>
        </motion.div>

        <ReportSection title="Highest-Risk Domains" icon={AlertTriangle} delay={0.35} testId="section-risk" accent>
          <BulletList items={report.highestRiskDomains} emptyText="No elevated risk domains were identified during this session." />
        </ReportSection>

        <ReportSection title="Governance Tensions Detected" icon={Shield} delay={0.4} testId="section-tensions">
          <BulletList items={report.governanceTensions} emptyText="No specific governance tensions were detected." />
        </ReportSection>

        <ReportSection title="Domain Observations" icon={Eye} delay={0.45} testId="section-observations" accent>
          <BulletList items={report.domainObservations} emptyText="Detailed domain observations will be available with a completed diagnostic." />
        </ReportSection>

        <ReportSection title="Recommended Actions" icon={Lightbulb} delay={0.5} testId="section-actions">
          <BulletList items={report.recommendedActions} emptyText="Recommended actions are generated based on identified governance signals." />
        </ReportSection>

        <ReportSection title="Your Next Governance Move" icon={ArrowRight} delay={0.55} testId="section-next-move" accent>
          <p className="whitespace-pre-line">
            {report.nextGovernanceMove || "Your next governance move will be informed by the full diagnostic analysis."}
          </p>
        </ReportSection>

        <ReportSection title="Leadership Reflection" icon={HelpCircle} delay={0.6} testId="section-reflection">
          <p className="text-foreground font-display font-medium text-base sm:text-lg italic leading-relaxed">
            "{report.reflectionQuestion || "What would change in your organisation if every AI-influenced decision had to be traceable, stoppable, and explainable?"}"
          </p>
        </ReportSection>

        {(() => {
          const ns = report.nextStep;
          if (!ns?.lane || !ns?.message || !ns?.ctaText) return null;
          const laneRoute = getLaneRoute(ns.lane);
          const hasCtaUrl = !!ns.ctaUrl;
          if (!laneRoute && !hasCtaUrl) return null;

          const handleCtaClick = () => {
            logEvent(id, "cta_clicked", { sectionId: ns.lane, metadata: { cta: ns.ctaText } });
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

        <motion.div {...fade(0.7)} className="flex flex-col sm:flex-row gap-4 justify-center pt-4 flex-wrap">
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
            <Button variant="ghost" size="lg" className="w-full sm:w-auto gap-2" data-testid="button-view-transcript">
              <FileText className="w-4 h-4" />
              View Transcript
            </Button>
          </Link>
          <Link href="/">
            <Button variant="ghost" size="lg" className="w-full sm:w-auto gap-2" data-testid="button-return-home">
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
