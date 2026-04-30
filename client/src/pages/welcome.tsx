import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { vortexFetch } from "@/lib/vortex";
import { setActiveSessionId } from "@/lib/session";
import { AiPresenceSelector, type AiPresenceLevel } from "@/components/ai-presence-selector";

export default function Welcome() {
  const [, setLocation] = useLocation();
  const [clientAiUseSelfAssessment, setClientAiUseSelfAssessment] = useState<AiPresenceLevel | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleBegin = async () => {
    if (!clientAiUseSelfAssessment || isPreparing || isStarting) return;

    setIsPreparing(true);
    await new Promise((resolve) => setTimeout(resolve, 600));
    setIsPreparing(false);
    setIsStarting(true);
    setError(null);

    try {
      const { status, bodyText, json } = await vortexFetch("POST", "/api/oscar/diagnostic/start", {
        origin: "WELCOME_GATE",
        ai_presence_gate: clientAiUseSelfAssessment,
      });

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

  const busy = isPreparing || isStarting;

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/30 flex flex-col items-center justify-center px-4 py-10 sm:p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="max-w-lg w-full"
      >
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary/10 mb-5">
            <span className="font-display font-bold text-xl text-primary">O</span>
          </div>

          <h1
            className="text-3xl sm:text-4xl font-bold font-display text-foreground mb-3 tracking-tight"
            data-testid="text-welcome-title"
          >
            You're in.
          </h1>

          <p className="text-base text-foreground/80 font-medium mb-6" data-testid="text-primary-support">
            Now we do this properly.
          </p>

          <div className="flex flex-col gap-1 text-sm text-foreground/60 font-medium" data-testid="text-answer-guidance">
            <span>Answer directly.</span>
            <span>Don't overthink it.</span>
            <span>Clarity comes from honesty.</span>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="flex flex-col gap-6"
        >
          <div
            className="rounded-2xl border border-border/60 bg-white/60 backdrop-blur-sm p-5"
            data-testid="block-ai-presence-gate"
          >
            <p className="text-sm font-medium text-foreground mb-1">
              Is AI currently being used anywhere in your business?
            </p>
            <p className="text-xs text-muted-foreground mb-4">
              Select one — this gives OSCAR your starting view. The diagnostic will test perception against evidence.
            </p>
            <AiPresenceSelector
              value={clientAiUseSelfAssessment}
              onChange={setClientAiUseSelfAssessment}
              disabled={busy}
            />
          </div>

          <AnimatePresence>
            {clientAiUseSelfAssessment && (
              <motion.div
                key="gate-confirmed"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="flex flex-col items-center gap-0 text-center"
                data-testid="block-gate-confirmed"
              >
                <p className="text-xs text-muted-foreground/60 mb-5" data-testid="text-orientation-line">
                  This will show how decisions are actually being made inside your business.
                </p>

                <Button
                  onClick={handleBegin}
                  disabled={busy}
                  size="lg"
                  className="text-base font-semibold py-5 rounded-xl shadow-lg shadow-primary/20 w-full"
                  data-testid="button-ready-to-begin"
                >
                  {isPreparing ? (
                    <span className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                      Preparing your diagnostic…
                    </span>
                  ) : isStarting ? (
                    <span className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                      Starting…
                    </span>
                  ) : (
                    "Begin Diagnostic"
                  )}
                </Button>

                <p className="text-xs text-muted-foreground/50 mt-2 mb-5" data-testid="text-primary-microcopy">
                  No action is taken beyond the diagnostic without your decision.
                </p>

                <button
                  onClick={handleExit}
                  disabled={busy}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors underline-offset-4 hover:underline disabled:opacity-40"
                  data-testid="button-not-now"
                >
                  Save and exit
                </button>

                <p className="text-xs text-muted-foreground/40 mt-1.5" data-testid="text-secondary-microcopy">
                  You can return when you're ready to continue.
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-left w-full" data-testid="welcome-error-banner">
              <p className="text-sm font-semibold text-red-700 mb-1">Could not start diagnostic</p>
              <p className="text-xs text-red-600 font-mono break-all whitespace-pre-wrap">{error}</p>
            </div>
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}
