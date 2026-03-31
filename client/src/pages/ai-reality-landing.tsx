import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import { ArrowRight, Eye, Hand, FileText, Shield, Layers, EyeOff, User } from "lucide-react";

const fade = (delay = 0) => ({
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-40px" },
  transition: { duration: 0.5, delay, ease: "easeOut" },
});

const Eyebrow = ({ text }: { text: string }) => (
  <p className="text-[10px] uppercase tracking-[0.2em] text-primary/50 font-semibold mb-4">
    {text}
  </p>
);

const SectionDivider = () => (
  <div className="h-px bg-gradient-to-r from-transparent via-border/50 to-transparent" />
);

const realities = [
  {
    icon: Shield,
    title: "AI Governed Reality",
    description: "AI is present and leadership has established governance boundaries.",
  },
  {
    icon: Layers,
    title: "AI Emerging Reality",
    description: "AI activity is increasing but governance structures are still forming.",
  },
  {
    icon: EyeOff,
    title: "AI Unseen Reality",
    description: "AI influence is likely present but leadership visibility is limited.",
  },
  {
    icon: User,
    title: "Human-Only Reality",
    description: "Little or no AI activity is currently influencing operations.",
  },
];

const diagnosticOutputs = [
  "Strategic concern statement",
  "Governance readiness analysis",
  "Shadow AI signals",
  "Three Ables assessment",
  "Leadership implications",
  "Recommended next steps",
];

const diagnosticReveals = [
  "how AI may already be influencing decisions",
  "whether governance foundations exist to manage that influence",
  "whether leadership accountability is clearly defined",
  "whether AI use is visible, traceable, and controllable",
];

export default function AIRealityLanding() {
  const [, setLocation] = useLocation();

  const handleBeginDiagnostic = () => {
    setLocation("/welcome");
  };

  const CtaBlock = ({ testId }: { testId: string }) => (
    <div className="flex flex-col items-center gap-0 text-center w-full">
      <p className="text-sm text-muted-foreground mb-5" data-testid="text-momentum-signal">
        You'll receive a structured outcome — not generic advice.
      </p>
      <Button
        onClick={handleBeginDiagnostic}
        size="lg"
        className="group text-base font-semibold py-5 rounded-xl shadow-lg shadow-primary/20 w-full"
        data-testid={testId}
      >
        <span className="flex items-center justify-center gap-2.5">
          Start now
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </span>
      </Button>
      <button
        onClick={() => setLocation("/book-governance-briefing")}
        className="mt-4 text-sm text-muted-foreground hover:text-foreground transition-colors underline-offset-4 hover:underline"
        data-testid="button-schedule"
      >
        Or schedule properly
      </button>
      <p className="text-xs text-muted-foreground/50 mt-1.5">
        Set a time you can give this your full attention.
      </p>
    </div>
  );

  return (
    <div className="min-h-screen bg-background text-foreground">

      {/* ── ENTRY CONFIRMATION ────────────────────────────────── */}
      <section className="px-6 sm:px-8 pt-12 pb-8 text-center" data-testid="block-entry-confirmation">
        <motion.div {...fade(0)} className="max-w-2xl mx-auto">
          <h2
            className="text-2xl sm:text-3xl font-display font-bold tracking-tight mb-3"
            data-testid="text-entry-headline"
          >
            You've Taken the First Step — Now We Do This Properly
          </h2>
          <p className="text-base text-foreground/80 leading-relaxed mb-3" data-testid="text-entry-subtext">
            You've taken the correct first step. This diagnostic will show how decisions are actually happening inside your organisation — before anything changes.
          </p>
          <p className="text-sm text-muted-foreground" data-testid="text-entry-clarity">
            Nothing will be implemented. Nothing will change. This is purely clarity.
          </p>
          <p className="text-sm text-muted-foreground mt-2" data-testid="text-entry-control">
            You remain in control at every stage.
          </p>
        </motion.div>
      </section>

      {/* ── HERO ──────────────────────────────────────────────── */}
      <section className="min-h-[70vh] flex flex-col items-center justify-center px-6 sm:px-8 py-14 sm:py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,hsl(var(--primary)/0.05),transparent)]" />
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />

        <motion.div {...fade(0)} className="relative z-10 max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 mb-8" data-testid="hero-logo">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10">
              <span className="font-display font-bold text-sm text-primary">O</span>
            </div>
            <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-medium">
              Oscar — Leadership Diagnostic
            </span>
          </div>

          <h1
            className="text-4xl sm:text-5xl md:text-6xl font-display font-bold tracking-tight leading-[1.08] mb-6"
            data-testid="text-hero-headline"
          >
            The AI Reality Leadership
            <br />
            <span className="text-primary">Diagnostic</span>
          </h1>

          <div className="w-12 h-px bg-primary/30 mx-auto mb-6" />

          <p
            className="text-base sm:text-lg text-foreground/75 leading-relaxed max-w-xl mx-auto"
            data-testid="text-hero-subheadline"
          >
            See how AI is already influencing decisions inside your organisation —
            before it becomes difficult to trace, control, or explain.
          </p>
        </motion.div>
      </section>

      <SectionDivider />

      {/* ── TRANSITION INSERT ─────────────────────────────────── */}
      <div className="px-6 sm:px-8 py-6 text-center">
        <motion.p
          {...fade()}
          className="text-sm text-muted-foreground"
          data-testid="text-duration"
        >
          Set aside around 40–45 minutes. Not for speed — but for clarity.
        </motion.p>
        <motion.p
          {...fade(0.1)}
          className="text-sm text-muted-foreground mt-3"
          data-testid="text-guidance-signal"
        >
          You'll be guided through this step-by-step. You won't need to figure anything out alone.
        </motion.p>
      </div>

      <SectionDivider />

      {/* ── THE PROBLEM ───────────────────────────────────────── */}
      <section className="px-6 sm:px-8 py-12 sm:py-20">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <Eyebrow text="The Problem" />
          <p className="text-2xl sm:text-3xl font-display font-bold tracking-tight leading-snug mb-6" data-testid="text-context-opener">
            AI is entering organisations quietly.
          </p>

          <div className="space-y-3 text-foreground/80 text-base leading-relaxed mb-8">
            <p>
              Through everyday tools. Not official systems.
              Well-meaning teams using AI to draft, analyse, and decide.
            </p>
            <p className="text-foreground font-medium">None of this is inherently wrong.</p>
            <p>But most organisations cannot currently answer three critical questions:</p>
          </div>

          <div className="space-y-0 border-t border-border/40">
            {[
              { num: "01", icon: Eye, text: "How would we trace it?" },
              { num: "02", icon: Hand, text: "How would we stop it?" },
              { num: "03", icon: FileText, text: "How would we explain it?" },
            ].map((q, i) => (
              <motion.div
                key={q.text}
                {...fade(0.1 * (i + 1))}
                className="flex items-center gap-5 py-4 border-b border-border/40"
              >
                <span className="text-[11px] font-mono text-primary/40 font-semibold w-6 flex-shrink-0">
                  {q.num}
                </span>
                <p className="text-xl sm:text-2xl font-display font-bold tracking-tight" data-testid={`text-question-${i}`}>
                  {q.text}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      <SectionDivider />

      {/* ── LEADERSHIP WARNING ────────────────────────────────── */}
      <section className="px-6 sm:px-8 py-12 sm:py-20 bg-secondary/40">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <Eyebrow text="Leadership Warning" />
          <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight mb-5" data-testid="text-warning-heading">
            The gap between assumption and reality
          </h2>
          <div className="space-y-3 text-foreground/80 text-base leading-relaxed">
            <p>
              Most leadership teams assume they know how AI is being used inside their business.
            </p>
            <p>
              This diagnostic reveals what is actually happening —
              and whether your governance is ready to manage it.
            </p>
          </div>
        </motion.div>
      </section>

      <SectionDivider />

      {/* ── EARLY DECISION TRIGGER ────────────────────────────── */}
      <section className="px-6 sm:px-8 py-12 sm:py-16 bg-primary/[0.02]">
        <motion.div {...fade()} className="max-w-xl mx-auto text-center">
          <p className="text-base sm:text-lg font-display font-semibold text-foreground mb-8 leading-snug" data-testid="text-early-trigger">
            At this point, you already know if something isn't fully visible inside your business.
          </p>
          <CtaBlock testId="button-early-cta" />
        </motion.div>
      </section>

      <SectionDivider />

      {/* ── THREE CONDITIONS ──────────────────────────────────── */}
      <section className="px-6 sm:px-8 py-12 sm:py-20">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <Eyebrow text="Three Conditions" />
          <p className="text-2xl sm:text-3xl font-display font-bold tracking-tight leading-snug mb-8">
            Responsible AI operates under three conditions.
          </p>

          <div className="space-y-6">
            {[
              { label: "Traceable", desc: "Every AI-influenced output can be identified and its origin understood." },
              { label: "Stoppable", desc: "Leadership can pause, disable, or roll back AI influence when risk is detected." },
              { label: "Explainable", desc: "AI-assisted decisions can be communicated clearly and defended with confidence." },
            ].map((item, i) => (
              <motion.div key={item.label} {...fade(0.1 * (i + 1))} className="flex gap-6">
                <div className="flex-shrink-0 w-0.5 bg-primary/50 rounded-full" />
                <div>
                  <p className="font-display font-bold text-xl tracking-tight mb-1" data-testid={`text-able-${i}`}>
                    {item.label}
                  </p>
                  <p className="text-foreground/75 text-sm leading-relaxed">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      <SectionDivider />

      {/* ── DIAGNOSTIC SCOPE ──────────────────────────────────── */}
      <section className="px-6 sm:px-8 py-12 sm:py-20 bg-secondary/40">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <Eyebrow text="Diagnostic Scope" />
          <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight mb-3" data-testid="text-reveals-heading">
            What the diagnostic reveals
          </h2>
          <p className="text-foreground/75 text-sm mb-6">
            This diagnostic examines:
          </p>
          <div className="border-l-2 border-primary/20 pl-6 space-y-3">
            {diagnosticReveals.map((item, i) => (
              <motion.p
                key={i}
                {...fade(0.08 * (i + 1))}
                className="text-foreground text-base leading-relaxed"
                data-testid={`text-reveal-${i}`}
              >
                {item}
              </motion.p>
            ))}
          </div>
          <motion.p {...fade(0.5)} className="mt-6 text-foreground/75 text-sm leading-relaxed">
            The outcome is a structured leadership report identifying your organisation's current AI reality.
          </motion.p>
        </motion.div>
      </section>

      <SectionDivider />

      {/* ── FOUR REALITIES ────────────────────────────────────── */}
      <section className="px-6 sm:px-8 py-12 sm:py-20">
        <motion.div {...fade()} className="max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <Eyebrow text="Your Current Position" />
            <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight" data-testid="text-realities-heading">
              Four AI Realities
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {realities.map((r, i) => (
              <motion.div key={r.title} {...fade(0.1 * (i + 1))}>
                <Card
                  className="border-border/50 shadow-none h-full bg-background hover:border-primary/30 transition-colors duration-200"
                  data-testid={`card-reality-${i}`}
                >
                  <CardContent className="p-5">
                    <div className="flex items-center gap-3 mb-2.5">
                      <div className="w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center flex-shrink-0">
                        <r.icon className="w-3.5 h-3.5 text-primary" />
                      </div>
                      <h3 className="font-display font-bold text-sm tracking-tight">{r.title}</h3>
                    </div>
                    <p className="text-foreground/75 text-sm leading-relaxed">
                      {r.description}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
          <motion.p {...fade(0.5)} className="mt-6 text-center text-xs uppercase tracking-[0.15em] text-muted-foreground/80 font-medium">
            Each reality demands a different leadership response.
          </motion.p>
        </motion.div>
      </section>

      <SectionDivider />

      {/* ── WHAT YOU RECEIVE ──────────────────────────────────── */}
      <section className="px-6 sm:px-8 py-12 sm:py-20 bg-secondary/40">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <Eyebrow text="What You Receive" />
          <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight mb-3" data-testid="text-output-heading">
            Diagnostic output
          </h2>
          <p className="text-foreground/75 text-sm mb-6">
            Your leadership report includes:
          </p>
          <div className="space-y-3">
            {diagnosticOutputs.map((item, i) => (
              <motion.div
                key={i}
                {...fade(0.08 * (i + 1))}
                className="flex items-baseline gap-5"
              >
                <span className="text-[11px] font-mono text-primary/40 font-semibold tabular-nums w-5 flex-shrink-0">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="text-foreground text-base" data-testid={`text-output-${i}`}>{item}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      <SectionDivider />

      {/* ── LEADERSHIP REALITY + MID CTA ──────────────────────── */}
      <section className="px-6 sm:px-8 py-12 sm:py-20">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <Eyebrow text="Leadership Reality" />
          <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight mb-5" data-testid="text-leadership-reality-heading">
            The priority that gets reversed
          </h2>
          <div className="space-y-3 text-foreground/80 text-base leading-relaxed mb-10">
            <p>
              Most organisations focus first on what AI can do.
            </p>
            <p>
              Responsible ones first understand how it is already influencing decisions.
            </p>
          </div>

          <p className="text-sm text-foreground/75 mb-6" data-testid="text-authority-line">
            Built for SME founders, operators, and decision-makers.
          </p>
          <CtaBlock testId="button-mid-cta" />
        </motion.div>
      </section>

      <SectionDivider />

      {/* ── THE REPORT ────────────────────────────────────────── */}
      <section className="px-6 sm:px-8 py-12 sm:py-20 bg-secondary/40">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <Eyebrow text="The Report" />
          <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight mb-5" data-testid="text-report-value-heading">
            What this diagnostic is for
          </h2>
          <div className="space-y-3 text-foreground/80 text-base leading-relaxed" data-testid="text-report-value">
            <p>
              This diagnostic surfaces how AI is already influencing decisions, recommendations,
              and information flows inside your organisation.
            </p>
            <p>
              The resulting report shows where that influence exists and whether your governance
              is ready to manage it.
            </p>
          </div>
        </motion.div>
      </section>

      <SectionDivider />

      {/* ── FINAL DECISION BLOCK ──────────────────────────────── */}
      <section className="px-6 sm:px-8 py-16 sm:py-24">
        <motion.div {...fade()} className="max-w-2xl mx-auto text-center">
          <Eyebrow text="Your Decision" />

          <p
            className="text-2xl sm:text-3xl font-display font-bold tracking-tight leading-snug mb-6"
            data-testid="text-final-cta"
          >
            The question is no longer whether AI is influencing your business.
          </p>

          <div className="mb-10" data-testid="block-onboarding-confirmation">
            <p className="text-lg sm:text-xl text-foreground/75 leading-relaxed mb-2">
              It already is.
            </p>
            <p
              className="text-xl sm:text-2xl font-display font-bold text-primary"
              data-testid="text-onboarding-heading"
            >
              The question is whether you can see it clearly.
            </p>
          </div>

          <p className="text-sm text-muted-foreground mb-8" data-testid="text-access-confirmation">
            You now have access. This diagnostic will show you what's actually happening inside your business.
          </p>

          <CtaBlock testId="button-begin-diagnostic" />
        </motion.div>
      </section>

      {/* ── MICRO SUPPORT SIGNAL ──────────────────────────────── */}
      <div className="px-6 sm:px-8 py-8 text-center border-t border-border/20">
        <motion.p
          {...fade()}
          className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed"
          data-testid="text-support-signal"
        >
          If at any point something feels unclear, you can request guidance. You're not expected to figure this out alone.
        </motion.p>
      </div>

      {/* ── FOOTER ────────────────────────────────────────────── */}
      <footer className="px-6 sm:px-8 py-10 sm:py-14 border-t border-border/40">
        <motion.div {...fade()} className="max-w-2xl mx-auto text-center">
          <div className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-primary/8 mb-4">
            <span className="font-display font-bold text-base text-primary">O</span>
          </div>
          <p className="font-display font-bold text-base mb-0.5" data-testid="text-signature-name">Oscar</p>
          <p className="text-muted-foreground text-xs tracking-wide mb-4">AI Reality Diagnostic</p>
          <p className="text-xs text-muted-foreground/60 uppercase tracking-[0.15em]" data-testid="text-signature-tagline">
            AI with a Human Heartbeat
          </p>
        </motion.div>
      </footer>
    </div>
  );
}
