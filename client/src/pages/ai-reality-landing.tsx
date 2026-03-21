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
      <section className="min-h-[70vh] flex flex-col items-center justify-center px-6 sm:px-8 py-14 sm:py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/[0.03] via-transparent to-transparent" />
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent" />

        <motion.div {...fade(0)} className="relative z-10 max-w-3xl text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-primary/8 mb-6" data-testid="hero-logo">
            <span className="font-display font-bold text-xl text-primary">O</span>
          </div>

          <h1
            className="text-4xl sm:text-5xl md:text-6xl font-display font-semibold tracking-tight leading-[1.1] mb-5"
            data-testid="text-hero-headline"
          >
            The AI Reality Leadership
            <br />
            Diagnostic
          </h1>

          <p
            className="text-lg sm:text-xl text-muted-foreground leading-relaxed max-w-2xl mx-auto"
            data-testid="text-hero-subheadline"
          >
            Understand how artificial intelligence is already influencing decisions inside your
            organisation — before that influence becomes difficult to trace, control, or explain.
          </p>
        </motion.div>
      </section>

      <section className="px-6 sm:px-8 py-12 sm:py-20">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <p className="text-2xl sm:text-3xl font-display font-medium leading-snug mb-6" data-testid="text-context-opener">
            Artificial intelligence is entering organisations quietly.
          </p>

          <div className="space-y-5 text-muted-foreground text-base sm:text-lg leading-relaxed">
            <p>
              Not always through official systems.
              <br />
              Often through everyday tools used by well-meaning teams.
            </p>
            <p>
              Documents drafted with AI assistance.
              <br />
              Analysis influenced by AI systems.
              <br />
              Decisions shaped by AI recommendations.
            </p>
            <p className="text-foreground font-medium">None of this is inherently wrong.</p>
            <p>
              But most organisations cannot currently answer three critical
              questions:
            </p>
          </div>

          <div className="mt-10 space-y-4">
            {[
              { icon: Eye, text: "How would we trace it?" },
              { icon: Hand, text: "How would we stop it?" },
              { icon: FileText, text: "How would we explain it?" },
            ].map((q, i) => (
              <motion.div
                key={q.text}
                {...fade(0.1 * (i + 1))}
                className="flex items-center gap-4 py-2"
              >
                <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-primary/8 flex items-center justify-center">
                  <q.icon className="w-4 h-4 text-primary" />
                </div>
                <p className="text-lg sm:text-xl font-display font-medium" data-testid={`text-question-${i}`}>
                  {q.text}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      <section className="px-6 sm:px-8 py-12 sm:py-20 bg-secondary/30">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-display font-semibold mb-6" data-testid="text-warning-heading">
            Leadership Warning
          </h2>
          <div className="space-y-5 text-muted-foreground text-base sm:text-lg leading-relaxed">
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

      <section className="px-6 sm:px-8 py-12 sm:py-20">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <p className="text-lg sm:text-xl text-muted-foreground leading-relaxed mb-7">
            Responsible organisations ensure artificial intelligence operates under three leadership conditions.
          </p>

          <div className="space-y-6">
            {[
              { label: "Traceable", desc: "Every AI-influenced output can be identified and its origin understood." },
              { label: "Stoppable", desc: "Leadership retains the ability to pause, disable, or roll back AI influence when risk is detected." },
              { label: "Explainable", desc: "AI-assisted decisions can be communicated clearly and defended with confidence." },
            ].map((item, i) => (
              <motion.div key={item.label} {...fade(0.1 * (i + 1))} className="flex gap-5">
                <div className="flex-shrink-0 w-1 bg-primary/30 rounded-full" />
                <div>
                  <p className="font-display font-semibold text-lg mb-1" data-testid={`text-able-${i}`}>{item.label}</p>
                  <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>

          <motion.p {...fade(0.4)} className="mt-7 text-sm text-muted-foreground/70">
            These three conditions define responsible artificial intelligence.
          </motion.p>
        </motion.div>
      </section>

      <section className="px-6 sm:px-8 py-12 sm:py-20">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-display font-semibold mb-4" data-testid="text-reveals-heading">
            What the diagnostic reveals
          </h2>
          <p className="text-muted-foreground text-base sm:text-lg mb-6 leading-relaxed">
            This leadership diagnostic examines:
          </p>
          <div className="space-y-4">
            {diagnosticReveals.map((item, i) => (
              <motion.div
                key={i}
                {...fade(0.08 * (i + 1))}
                className="flex items-start gap-3.5"
              >
                <div className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-primary/50 mt-2.5" />
                <p className="text-foreground text-base sm:text-lg leading-relaxed" data-testid={`text-reveal-${i}`}>{item}</p>
              </motion.div>
            ))}
          </div>
          <motion.p {...fade(0.5)} className="mt-7 text-muted-foreground text-sm sm:text-base leading-relaxed">
            The outcome is a structured leadership report identifying your
            organisation's current AI reality.
          </motion.p>
        </motion.div>
      </section>

      <section className="px-6 sm:px-8 py-12 sm:py-20 bg-secondary/30">
        <motion.div {...fade()} className="max-w-3xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-display font-semibold mb-8 text-center" data-testid="text-realities-heading">
            Four AI Realities
          </h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {realities.map((r, i) => (
              <motion.div
                key={r.title}
                {...fade(0.1 * (i + 1))}
              >
                <Card className="border-border/60 shadow-sm h-full" data-testid={`card-reality-${i}`}>
                  <CardContent className="p-6 sm:p-7">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-9 h-9 rounded-lg bg-primary/8 flex items-center justify-center">
                        <r.icon className="w-4 h-4 text-primary" />
                      </div>
                      <h3 className="font-display font-semibold text-base">{r.title}</h3>
                    </div>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {r.description}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
          <motion.p {...fade(0.5)} className="mt-7 text-center text-muted-foreground text-sm sm:text-base">
            Each reality demands a different level of leadership response.
          </motion.p>
        </motion.div>
      </section>

      <section className="px-6 sm:px-8 py-12 sm:py-20">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-display font-semibold mb-4" data-testid="text-output-heading">
            Diagnostic output
          </h2>
          <p className="text-muted-foreground text-base sm:text-lg mb-6 leading-relaxed">
            The diagnostic produces a structured leadership report including:
          </p>
          <div className="space-y-3.5">
            {diagnosticOutputs.map((item, i) => (
              <motion.div
                key={i}
                {...fade(0.08 * (i + 1))}
                className="flex items-start gap-3.5"
              >
                <div className="flex-shrink-0 w-1.5 h-1.5 rounded-full bg-primary/50 mt-2.5" />
                <p className="text-foreground text-base sm:text-lg" data-testid={`text-output-${i}`}>{item}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </section>

      <section className="px-6 sm:px-8 py-12 sm:py-20 bg-secondary/30">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-display font-semibold mb-6" data-testid="text-leadership-reality-heading">
            Leadership Reality
          </h2>
          <div className="space-y-5 text-muted-foreground text-base sm:text-lg leading-relaxed">
            <p>
              Most organisations introducing artificial intelligence focus first on what it can do.
            </p>
            <p>
              Responsible organisations first ensure they understand how it is already influencing decisions.
            </p>
          </div>
        </motion.div>
      </section>

      <section className="px-6 sm:px-8 py-12 sm:py-20">
        <motion.div {...fade()} className="max-w-2xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-display font-semibold mb-6" data-testid="text-report-value-heading">
            Leadership Report Value
          </h2>
          <div className="space-y-5 text-muted-foreground text-base sm:text-lg leading-relaxed" data-testid="text-report-value">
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

      <section className="px-6 sm:px-8 py-12 sm:py-20">
        <motion.div {...fade()} className="max-w-2xl mx-auto text-center">
          <p className="text-xl sm:text-2xl font-display font-medium leading-relaxed mb-10" data-testid="text-final-cta">
            Are you ready to understand the real AI influence inside your
            organisation?
          </p>
          <div className="space-y-4 mb-10">
            <p className="text-lg sm:text-xl text-muted-foreground leading-relaxed">
              Most organisations believe they know how AI is being used inside their teams.
            </p>
            <p className="text-lg sm:text-xl text-foreground font-medium leading-relaxed">
              Very few can actually prove it.
            </p>
          </div>

          <motion.div
            {...fade(0.2)}
            className="border border-border/60 rounded-xl p-6 sm:p-8 mb-8 text-left"
            data-testid="block-onboarding-confirmation"
          >
            <h3 className="text-xl sm:text-2xl font-display font-semibold text-foreground mb-5" data-testid="text-onboarding-heading">
              Your diagnostic session is ready
            </h3>
            <div className="space-y-4 text-muted-foreground text-base sm:text-lg leading-relaxed">
              <p data-testid="text-onboarding-body-1">
                You are about to begin a structured leadership diagnostic designed to reveal how artificial intelligence is influencing decisions inside your organisation.
              </p>
              <p data-testid="text-onboarding-body-2">
                This process is deliberate, sequential, and requires considered input.
              </p>
            </div>
          </motion.div>

          <p className="text-sm text-muted-foreground/60 mb-6" data-testid="text-access-confirmation">
            You now have access. This diagnostic will show you what's actually happening inside your business.
          </p>

          <Button
            onClick={handleBeginDiagnostic}
            size="lg"
            className="group text-base px-8 py-5 rounded-xl shadow-lg shadow-primary/20 w-full sm:w-auto"
            data-testid="button-begin-diagnostic"
          >
            <span className="flex items-center gap-2.5">
              Start Diagnostic
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </span>
          </Button>
        </motion.div>
      </section>

      <footer className="px-6 sm:px-8 py-10 sm:py-14 border-t border-border/40">
        <motion.div {...fade()} className="max-w-2xl mx-auto text-center">
          <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-primary/8 mb-5">
            <span className="font-display font-bold text-lg text-primary">O</span>
          </div>
          <p className="font-display font-semibold text-lg mb-1" data-testid="text-signature-name">Oscar</p>
          <p className="text-muted-foreground text-sm mb-4">AI Reality Diagnostic</p>
          <p className="text-xs text-muted-foreground/50 italic" data-testid="text-signature-tagline">
            AI with a Human Heartbeat
          </p>
        </motion.div>
      </footer>
    </div>
  );
}
