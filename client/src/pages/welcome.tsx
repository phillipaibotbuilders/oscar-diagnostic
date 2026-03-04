import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, ArrowLeft, ShieldCheck, Layers, PauseCircle, Focus } from "lucide-react";
import { motion } from "framer-motion";

const VORTEX_API_BASE_URL = import.meta.env.VITE_VORTEX_API_BASE_URL || "";
const OSCAR_UI_SHARED_KEY = import.meta.env.VITE_OSCAR_UI_SHARED_KEY || "";

export default function Welcome() {
  const [, setLocation] = useLocation();
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleBegin = async () => {
    setIsStarting(true);
    setError(null);

    try {
      const res = await fetch(`${VORTEX_API_BASE_URL}/api/oscar/diagnostic/start`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-OSCAR-UI-KEY": OSCAR_UI_SHARED_KEY,
        },
        body: JSON.stringify({}),
      });

      if (!res.ok) {
        const body = await res.text().catch(() => "");
        let parsed: any = null;
        try { parsed = JSON.parse(body); } catch {}
        const detail = parsed?.message || parsed?.error || body.slice(0, 200) || `Status ${res.status}`;
        throw new Error(`Vortex returned ${res.status}: ${detail}`);
      }

      const data = await res.json();
      const conversationId = data.conversationId || data.id;
      if (!conversationId) {
        throw new Error("No conversationId in response");
      }

      setLocation(`/chat/${conversationId}`);
    } catch (err: any) {
      const msg = err instanceof TypeError && err.message.includes("Failed to fetch")
        ? "Unable to reach the diagnostic service. This may be a network or CORS issue."
        : err.message || "Unknown error starting diagnostic";
      setError(msg);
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
      description: "This is not a chatbot. Oscar is a governed diagnostic — every interaction follows a structured protocol designed to protect your decision-making sovereignty. Nothing is automated, forwarded, or acted upon without your explicit consent.",
    },
    {
      icon: Layers,
      title: "Staged flow",
      description: "The diagnostic moves through deliberate stages. Each stage builds on what you share, developing your AI Readiness Score, Revenue Opportunities, Risk Warnings, and 30-Day Immediate Move. The structure exists so nothing important gets skipped or rushed.",
    },
    {
      icon: PauseCircle,
      title: "Pause and resume",
      description: "This is not a stateless conversation. Your session is retained so you can pause at any point and return later without losing context. Nothing disappears when you close the tab.",
    },
    {
      icon: Focus,
      title: "Clarity over speed",
      description: "Oscar asks one question at a time. It waits for your answer before moving on. This is intentional — the goal is a clear, usable diagnostic, not a fast one. You control the pace entirely.",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/30 flex flex-col items-center justify-center p-4 sm:p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="max-w-2xl w-full"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary/10 mb-6">
            <span className="font-display font-bold text-2xl text-primary">O</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold font-display text-foreground mb-3 tracking-tight" data-testid="text-welcome-title">
            Before we begin
          </h1>
          <p className="text-muted-foreground text-base sm:text-lg max-w-lg mx-auto leading-relaxed">
            This diagnostic is designed differently from most AI tools. Here is what to expect.
          </p>
        </div>

        <div className="space-y-4 mb-8">
          {principles.map((p, i) => (
            <motion.div
              key={p.title}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 * (i + 1) }}
            >
              <Card className="border-border/50 shadow-sm hover:shadow-md transition-shadow" data-testid={`card-principle-${i}`}>
                <CardContent className="p-5 flex gap-4 items-start">
                  <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center mt-0.5">
                    <p.icon className="w-4.5 h-4.5 text-primary" />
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

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.6 }}
          className="text-center space-y-4"
        >
          <p className="text-sm text-muted-foreground font-medium mb-6" data-testid="text-consent-prompt">
            Are you ready to begin?
          </p>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button
              onClick={handleBegin}
              disabled={isStarting}
              size="lg"
              className="group text-base px-8 py-6 rounded-xl shadow-lg shadow-primary/20"
              data-testid="button-ready-to-begin"
            >
              {isStarting ? (
                <span className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  Starting...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  I'm ready to begin
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </span>
              )}
            </Button>
            <Button
              onClick={handleExit}
              variant="outline"
              size="lg"
              className="text-base px-6 py-6 rounded-xl"
              data-testid="button-not-now"
            >
              <span className="flex items-center gap-2">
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

          <p className="text-xs text-muted-foreground/50 pt-4">
            No data is shared, forwarded, or acted upon without your explicit consent.
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}
