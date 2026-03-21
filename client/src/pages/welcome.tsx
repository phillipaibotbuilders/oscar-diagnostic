import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight, ArrowLeft } from "lucide-react";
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

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/30 flex flex-col items-center justify-center px-4 py-10 sm:p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="max-w-lg w-full"
      >
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary/10 mb-5">
            <span className="font-display font-bold text-xl text-primary">O</span>
          </div>
          <h1
            className="text-3xl sm:text-4xl font-bold font-display text-foreground mb-3 tracking-tight"
            data-testid="text-welcome-title"
          >
            Your diagnostic is ready
          </h1>
          <p className="text-sm text-foreground/70 font-medium max-w-sm mx-auto" data-testid="text-answer-guidance">
            Answer directly. Don't overthink. Clarity comes from honesty.
          </p>
        </div>

        {/* CTA block */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="text-center"
        >
          <p className="text-sm text-foreground/60 mb-2" data-testid="text-commitment-trigger">
            This diagnostic will challenge how you currently see your business.
          </p>
          <p className="text-sm text-muted-foreground mb-8" data-testid="text-orientation-line">
            This will show how decisions are actually happening inside your business.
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
        </motion.div>
      </motion.div>
    </div>
  );
}
