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
    description:
      "Artificial intelligence is present and leadership has established governance boundaries.",
  },
  {
    icon: Layers,
    title: "AI Emerging Reality",
    description:
      "AI activity is increasing but governance structures are still forming.",
  },
  {
    icon: EyeOff,
    title: "AI Unseen Reality",
    description:
      "AI influence is likely present but leadership visibility is limited.",
  },
  {
    icon: User,
    title: "Human-Only Reality",
    description:
      "Little or no AI activity is currently influencing operations.",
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
  "how artificial intelligence may already be influencing decisions",
  "whether governance foundations exist to manage that influence",
  "whether leadership accountability is clearly defined",
  "whether AI use is visible, traceable, and controllable",
];

export default function AIRealityLanding() {
  const [, setLocation] = useLocation();

  const handleBeginDiagnostic = () => {
    setLocation("/welcome");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">

      {/* ── HERO ──────────────────────────────────────────────── */}
      <section className="min-h-[70vh] flex flex-col items-center justify-center px-6 sm:px-8 py-14 sm:py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,hsl(var(--primary)/0.05),transparent)]" />
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />

        <motion.div {...fade(0)} className="relative z-10 max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 mb-8" data-testid="hero-logo">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10">
              <span className="font-display font-bold text-sm text-primary">O</span>
            </div>
            <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground/60 font-medium">
              Oscar — Leadership Diagnostic
            </span>
          </div>

          <h1
            className="text-4xl sm:text-5xl md:text-6xl font-display font-semibold tracking-tight leading-[1.08] mb-6"
            data-testid="text-hero-headline"
          >
            The AI Reality Leadership
            <br />
            <span className="text-primary">Diagnostic</span>
          </h1>

          <div className="w-12 h-px bg-primary/30 mx-auto mb-6" />

          <p
            className="text-lg sm:text-xl text-muted-foreground leading-relaxed max-w-xl mx-auto"
            data-testid="text-hero-subheadline"
          >
            Understand how artificial intelligence is already influencing decisions inside your
            organisation — before that influence becomes difficult to trace, control, or explain.
          </p>
        </motion.div>
      </section>

      <SectionDivider />

      {/* ── THE PROBLEM ───────────────────────────────────────── */}
      <section className="px-6 sm:px-8 py-14 sm:py-20">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <Eyebrow text="The Problem" />
          <p className="text-2xl sm:text-3xl font-display font-semibold tracking-tight leading-snug mb-8" data-testid="text-context-opener">
            Artificial intelligence is entering organisations quietly.
          </p>

          <div className="space-y-4 text-muted-foreground text-base sm:text-lg leading-relaxed mb-10">
            <p>
              Not always through official systems —
              often through everyday tools used by well-meaning teams.
            </p>
            <p>
              Documents drafted with AI assistance. Analysis influenced by AI systems.
              Decisions shaped by AI recommendations.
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
                <p className="text-xl sm:text-2xl font-display font-semibold tracking-tight" data-testid={`text-question-${i}`}>
                  {q.text}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      <SectionDivider />

      {/* ── LEADERSHIP WARNING ────────────────────────────────── */}
      <section className="px-6 sm:px-8 py-14 sm:py-20 bg-secondary/40">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <Eyebrow text="Leadership Warning" />
          <h2 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight mb-6" data-testid="text-warning-heading">
            The gap between assumption and reality
          </h2>
          <div className="space-y-4 text-muted-foreground text-base sm:text-lg leading-relaxed">
            <p>
              Many organisations assume they understand how artificial intelligence is being used inside their teams.
            </p>
            <p>
              In reality, AI influence often enters through everyday tools and informal experimentation long before leadership becomes aware of it.
            </p>
            <p>
              By the time it is visible, it may already be shaping analysis, recommendations, and decisions.
            </p>
          </div>
        </motion.div>
      </section>

      <SectionDivider />

      {/* ── THREE CONDITIONS ──────────────────────────────────── */}
      <section className="px-6 sm:px-8 py-14 sm:py-20">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <Eyebrow text="Three Conditions" />
          <p className="text-2xl sm:text-3xl font-display font-semibold tracking-tight leading-snug mb-10">
            Responsible AI operates under three leadership conditions.
          </p>

          <div className="space-y-8">
            {[
              { label: "Traceable", desc: "Every AI-influenced output can be identified and its origin understood." },
              { label: "Stoppable", desc: "Leadership retains the ability to pause, disable, or roll back AI influence when risk is detected." },
              { label: "Explainable", desc: "AI-assisted decisions can be communicated clearly and defended with confidence." },
            ].map((item, i) => (
              <motion.div key={item.label} {...fade(0.1 * (i + 1))} className="flex gap-6">
                <div className="flex-shrink-0 w-0.5 bg-primary/50 rounded-full" />
                <div>
                  <p className="font-display font-bold text-xl tracking-tight mb-1.5" data-testid={`text-able-${i}`}>
                    {item.label}
                  </p>
                  <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>

          <motion.p {...fade(0.4)} className="mt-10 text-xs uppercase tracking-[0.15em] text-muted-foreground/50 font-medium">
            These three conditions define responsible artificial intelligence.
          </motion.p>
        </motion.div>
      </section>

      <SectionDivider />

      {/* ── DIAGNOSTIC SCOPE ──────────────────────────────────── */}
      <section className="px-6 sm:px-8 py-14 sm:py-20 bg-secondary/40">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <Eyebrow text="Diagnostic Scope" />
          <h2 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight mb-3" data-testid="text-reveals-heading">
            What the diagnostic reveals
          </h2>
          <p className="text-muted-foreground text-base sm:text-lg mb-8 leading-relaxed">
            This leadership diagnostic examines:
          </p>
          <div className="border-l-2 border-primary/20 pl-6 space-y-4">
            {diagnosticReveals.map((item, i) => (
              <motion.p
                key={i}
                {...fade(0.08 * (i + 1))}
                className="text-foreground text-base sm:text-lg leading-relaxed"
                data-testid={`text-reveal-${i}`}
              >
                {item}
              </motion.p>
            ))}
          </div>
          <motion.p {...fade(0.5)} className="mt-8 text-muted-foreground text-sm leading-relaxed">
            The outcome is a structured leadership report identifying your
            organisation's current AI reality.
          </motion.p>
        </motion.div>
      </section>

      <SectionDivider />

      {/* ── FOUR REALITIES ────────────────────────────────────── */}
      <section className="px-6 sm:px-8 py-14 sm:py-20">
        <motion.div {...fade()} className="max-w-3xl mx-auto">
          <div className="text-center mb-10">
            <Eyebrow text="Your Current Position" />
            <h2 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight" data-testid="text-realities-heading">
              Four AI Realities
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {realities.map((r, i) => (
              <motion.div
                key={r.title}
                {...fade(0.1 * (i + 1))}
              >
                <Card
                  className="border-border/50 shadow-none h-full bg-background hover:border-primary/30 transition-colors duration-200"
                  data-testid={`card-reality-${i}`}
                >
                  <CardContent className="p-5 sm:p-6">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center flex-shrink-0">
                        <r.icon className="w-3.5 h-3.5 text-primary" />
                      </div>
                      <h3 className="font-display font-semibold text-sm tracking-tight">{r.title}</h3>
                    </div>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {r.description}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
          <motion.p {...fade(0.5)} className="mt-8 text-center text-xs uppercase tracking-[0.15em] text-muted-foreground/50 font-medium">
            Each reality demands a different level of leadership response.
          </motion.p>
        </motion.div>
      </section>

      <SectionDivider />

      {/* ── WHAT YOU RECEIVE ──────────────────────────────────── */}
      <section className="px-6 sm:px-8 py-14 sm:py-20 bg-secondary/40">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <Eyebrow text="What You Receive" />
          <h2 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight mb-3" data-testid="text-output-heading">
            Diagnostic output
          </h2>
          <p className="text-muted-foreground text-base sm:text-lg mb-8 leading-relaxed">
            The diagnostic produces a structured leadership report including:
          </p>
          <div className="space-y-4">
            {diagnosticOutputs.map((item, i) => (
              <motion.div
                key={i}
                {...fade(0.08 * (i + 1))}
                className="flex items-baseline gap-5"
              >
                <span className="text-[11px] font-mono text-primary/40 font-semibold tabular-nums w-5 flex-shrink-0">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="text-foreground text-base sm:text-lg leading-snug" data-testid={`text-output-${i}`}>{item}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      <SectionDivider />

      {/* ── LEADERSHIP REALITY ────────────────────────────────── */}
      <section className="px-6 sm:px-8 py-14 sm:py-20">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <Eyebrow text="Leadership Reality" />
          <h2 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight mb-6" data-testid="text-leadership-reality-heading">
            The priority that gets reversed
          </h2>
          <div className="space-y-4 text-muted-foreground text-base sm:text-lg leading-relaxed">
            <p>
              Most organisations introducing artificial intelligence focus first on what it can do.
            </p>
            <p>
              Responsible organisations first ensure they understand how it is already influencing decisions.
            </p>
          </div>
        </motion.div>
      </section>

      <SectionDivider />

      {/* ── REPORT VALUE ──────────────────────────────────────── */}
      <section className="px-6 sm:px-8 py-14 sm:py-20 bg-secondary/40">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <Eyebrow text="The Report" />
          <h2 className="text-2xl sm:text-3xl font-display font-semibold tracking-tight mb-6" data-testid="text-report-value-heading">
            What this diagnostic is for
          </h2>
          <div className="space-y-4 text-muted-foreground text-base sm:text-lg leading-relaxed" data-testid="text-report-value">
            <p>
              The purpose of this diagnostic is not to promote artificial intelligence.
            </p>
            <p>
              It is to surface the reality of how AI may already be influencing decisions, recommendations, and information flows inside your organisation.
            </p>
            <p>
              The resulting leadership report provides a clear view of where that influence exists and whether governance structures are ready to manage it responsibly.
            </p>
          </div>
        </motion.div>
      </section>

      <SectionDivider />

      {/* ── FINAL CTA ─────────────────────────────────────────── */}
      <section className="px-6 sm:px-8 py-16 sm:py-24">
        <motion.div {...fade()} className="max-w-2xl mx-auto text-center">
          <Eyebrow text="Begin" />

          <p className="text-2xl sm:text-3xl font-display font-semibold tracking-tight leading-snug mb-4" data-testid="text-final-cta">
            Are you ready to understand the real AI influence inside your organisation?
          </p>

          <div className="mb-12">
            <p className="text-base sm:text-lg text-muted-foreground leading-relaxed mb-2">
              Most organisations believe they know how AI is being used inside their teams.
            </p>
            <p className="text-xl sm:text-2xl font-display font-semibold text-primary">
              Very few can actually prove it.
            </p>
          </div>

          <motion.div
            {...fade(0.2)}
            className="border border-border/50 rounded-2xl p-6 sm:p-8 mb-8 text-left bg-primary/[0.015]"
            data-testid="block-onboarding-confirmation"
          >
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-1.5 h-1.5 rounded-full bg-primary/60" />
              <span className="text-[10px] uppercase tracking-[0.2em] text-primary/50 font-semibold">
                Session Ready
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-display font-semibold tracking-tight text-foreground mb-4" data-testid="text-onboarding-heading">
              Your diagnostic session is ready
            </h3>
            <div className="space-y-3 text-muted-foreground text-base leading-relaxed">
              <p data-testid="text-onboarding-body-1">
                You are about to begin a structured leadership diagnostic designed to reveal how artificial intelligence is influencing decisions inside your organisation.
              </p>
              <p data-testid="text-onboarding-body-2">
                This process is deliberate, sequential, and requires considered input.
              </p>
            </div>
          </motion.div>

          <p className="text-sm text-muted-foreground/60 mb-7" data-testid="text-access-confirmation">
            You now have access. This diagnostic will show you what's actually happening inside your business.
          </p>

          <Button
            onClick={handleBeginDiagnostic}
            size="lg"
            className="group text-base px-10 py-5 rounded-xl shadow-lg shadow-primary/20 w-full sm:w-auto min-w-[220px]"
            data-testid="button-begin-diagnostic"
          >
            <span className="flex items-center justify-center gap-2.5">
              Start Diagnostic
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </span>
          </Button>
        </motion.div>
      </section>

      {/* ── FOOTER ────────────────────────────────────────────── */}
      <footer className="px-6 sm:px-8 py-10 sm:py-14 border-t border-border/40">
        <motion.div {...fade()} className="max-w-2xl mx-auto text-center">
          <div className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-primary/8 mb-4">
            <span className="font-display font-bold text-base text-primary">O</span>
          </div>
          <p className="font-display font-semibold text-base mb-0.5" data-testid="text-signature-name">Oscar</p>
          <p className="text-muted-foreground text-xs tracking-wide mb-4">AI Reality Diagnostic</p>
          <p className="text-xs text-muted-foreground/40 uppercase tracking-[0.15em]" data-testid="text-signature-tagline">
            AI with a Human Heartbeat
          </p>
        </motion.div>
      </footer>
    </div>
  );
}
