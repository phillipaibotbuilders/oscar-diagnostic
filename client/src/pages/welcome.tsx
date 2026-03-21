import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, ArrowLeft, ShieldCheck, Layers, PauseCircle, Focus } from "lucide-react";
import { motion } from "framer-motion";
import { vortexFetch } from "@/lib/vortex";
import { setActiveSessionId } from "@/lib/session";

export default function Welcome() {
  const [, setLocation] = useLocation();
  const [isPreparing, setIsPreparing] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleBegin = async () => {
    setIsPreparing(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
    setIsPreparing(false);
    setIsStarting(true);
    setError(null);

    try {
      const { status, bodyText, json } = await vortexFetch("POST", "/api/oscar/diagnostic/start", { origin: "WELCOME_GATE" });

      if (status < 200 || status >= 300) {
        throw new Error(`Vortex returned ${status}: ${bodyText.slice(0, 200)}`);
      }

      const conversationId = json?.conversation_id || json?.conversationId || json?.id;
      if (!conversationId) {
        throw new Error("No conversationId in response");
      }

      setActiveSessionId(conversationId);
      setLocation(`/chat/${conversationId}`);
    } catch (err: any) {
      setError(err.message || "Unknown error starting diagnostic");
      setIsStarting(false);
    }
  };

  const handleExit = () => {
    setLocation("/");
  };

  const principles = [
    {
      icon: ShieldCheck,
      title: "Governance-first diagnostic",
      description: "This is not a chatbot. Oscar is a governed diagnostic — every interaction follows a structured protocol designed to protect leadership decision-making sovereignty. Nothing is automated, forwarded, or acted upon without your explicit consent.",
    },
    {
      icon: Layers,
      title: "Staged flow",
      description: "The diagnostic moves through deliberate stages. Each stage builds on what you share and contributes to your final leadership report, including governance readiness, hidden AI influence signals, and recommended next steps. The structure exists so nothing important is skipped or rushed.",
    },
    {
      icon: PauseCircle,
      title: "Pause and resume",
      description: "This is not a stateless conversation. Your session is retained so you can pause at any point and return later without losing context.",
    },
    {
      icon: Focus,
      title: "Clarity over speed",
      description: "Oscar asks one question at a time and waits for your response before continuing. This is intentional — the goal is a clear leadership diagnostic, not a fast one.",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/30 flex flex-col items-center justify-center px-4 py-10 sm:p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="max-w-2xl w-full"
      >
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary/10 mb-5">
            <span className="font-display font-bold text-xl text-primary">O</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold font-display text-foreground mb-3 tracking-tight" data-testid="text-welcome-title">
            Your diagnostic starts now
          </h1>
          <p className="text-muted-foreground text-base max-w-md mx-auto leading-relaxed mb-2">
            This diagnostic operates under a different principle from most AI systems. Here is what to expect.
          </p>
          <p className="text-sm text-foreground/70 font-medium max-w-sm mx-auto" data-testid="text-answer-guidance">
            Answer directly. Don't overthink. Clarity comes from honesty.
          </p>
        </div>

        {/* Time commitment */}
        <div className="mb-7 px-1">
          <div className="border-l-2 border-primary/25 pl-4 py-0.5 space-y-1.5" data-testid="text-time-commitment">
            <p className="text-sm sm:text-base text-foreground font-medium leading-relaxed">
              This is a structured leadership diagnostic.
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Set aside approximately 30 to 40 minutes without interruption.
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">
              The quality of the outcome depends on the clarity of your responses.
            </p>
          </div>
        </div>

        {/* Principle cards */}
        <div className="space-y-3 mb-8">
          {principles.map((p, i) => (
            <motion.div
              key={p.title}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 * (i + 1) }}
            >
              <Card className="border-border/40 shadow-none" data-testid={`card-principle-${i}`}>
                <CardContent className="p-4 flex gap-3.5 items-start">
                  <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary/8 flex items-center justify-center mt-0.5">
                    <p.icon className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground text-sm mb-1">{p.title}</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">{p.description}</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* CTA block */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.6 }}
          className="text-center"
        >
          <p className="text-sm text-muted-foreground leading-relaxed mb-3" data-testid="text-leadership-sentence">
            This diagnostic is designed for leadership decision-makers and board-level responsibility — not operational experimentation.
          </p>

          <p className="text-sm text-muted-foreground font-medium mb-3" data-testid="text-consent-prompt">
            Are you ready to begin?
          </p>

          <p className="text-sm text-foreground/60 mb-6" data-testid="text-commitment-trigger">
            This diagnostic will challenge how you currently see your business.
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button
              onClick={handleBegin}
              disabled={isPreparing || isStarting}
              size="lg"
              className="group text-base px-8 py-5 rounded-xl shadow-lg shadow-primary/20 w-full sm:w-auto"
              data-testid="button-ready-to-begin"
            >
              {isPreparing ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  Preparing your diagnostic...
                </span>
              ) : isStarting ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  Starting...
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  Start Diagnostic
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </span>
              )}
            </Button>
            <Button
              onClick={handleExit}
              variant="outline"
              size="lg"
              className="text-sm px-6 py-5 rounded-xl w-full sm:w-auto"
              data-testid="button-not-now"
            >
              <span className="flex items-center justify-center gap-2">
                <ArrowLeft className="w-4 h-4" />
                Not now — save and exit
              </span>
            </Button>
          </div>

          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl text-left max-w-md mx-auto" data-testid="welcome-error-banner">
              <p className="text-sm font-semibold text-red-700 mb-1">Could not start diagnostic</p>
              <p className="text-xs text-red-600 font-mono break-all whitespace-pre-wrap">{error}</p>
            </div>
          )}

          <p className="text-xs text-muted-foreground/40 pt-5">
            No data is shared, forwarded, or acted upon without your explicit consent.
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}
