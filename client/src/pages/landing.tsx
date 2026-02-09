import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useCreateConversation } from "@/hooks/use-chat";
import { ArrowRight, BrainCircuit, Sparkles, RotateCcw } from "lucide-react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { getActiveSessionId, clearActiveSession } from "@/lib/session";
import { buildUrl, api } from "@shared/routes";

export default function Landing() {
  const createConversation = useCreateConversation();
  const [, setLocation] = useLocation();
  const [activeSessionId, setActiveSessionIdState] = useState<number | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    const storedId = getActiveSessionId();
    if (!storedId) {
      setCheckingSession(false);
      return;
    }

    const url = buildUrl(api.conversations.get.path, { id: storedId });
    fetch(url, { credentials: "include" })
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error("not found");
      })
      .then((data) => {
        if (data && !data.isComplete) {
          setActiveSessionIdState(storedId);
        } else {
          clearActiveSession();
        }
      })
      .catch(() => {
        clearActiveSession();
      })
      .finally(() => {
        setCheckingSession(false);
      });
  }, []);

  const handleStart = () => {
    clearActiveSession();
    createConversation.mutate();
  };

  const handleResume = () => {
    if (activeSessionId) {
      setLocation(`/chat/${activeSessionId}`);
    }
  };

  const handleStartFresh = () => {
    clearActiveSession();
    setActiveSessionIdState(null);
    createConversation.mutate();
  };

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-secondary/30 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/30 flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="max-w-3xl w-full">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="glass-panel rounded-3xl p-8 sm:p-16 text-center shadow-2xl shadow-primary/5 border border-primary/10 relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />
          <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-primary/5 rounded-full blur-3xl" />

          <div className="relative z-10 flex flex-col items-center">
            <div className="bg-primary/5 p-4 rounded-2xl mb-8 shadow-inner">
              <BrainCircuit className="w-12 h-12 text-primary" strokeWidth={1.5} />
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-foreground mb-6 tracking-tight">
              Oscar
              <span className="block text-xl sm:text-2xl font-light text-muted-foreground mt-2 font-body tracking-normal">
                (Open Diagnostic)
              </span>
            </h1>

            <p className="text-lg sm:text-xl text-muted-foreground mb-10 max-w-xl mx-auto leading-relaxed">
              This is an exploratory diagnostic to help you decide whether there is a real AI-related decision to make.
            </p>

            {activeSessionId ? (
              <div className="flex flex-col items-center gap-4 w-full max-w-sm">
                <Button
                  onClick={handleResume}
                  size="lg"
                  className="group text-lg px-8 py-6 rounded-xl shadow-lg shadow-primary/20 w-full"
                  data-testid="button-resume-session"
                >
                  <span className="flex items-center gap-2">
                    <RotateCcw className="w-5 h-5" />
                    Continue Diagnostic
                  </span>
                </Button>
                <Button
                  onClick={handleStartFresh}
                  variant="outline"
                  size="lg"
                  disabled={createConversation.isPending}
                  className="text-base px-6 py-4 rounded-xl w-full"
                  data-testid="button-start-fresh"
                >
                  {createConversation.isPending ? (
                    <span className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 animate-spin" />
                      Initializing...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      Start Fresh
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  )}
                </Button>
                <p className="text-xs text-muted-foreground/60 mt-2">
                  You have an active session in progress.
                </p>
              </div>
            ) : (
              <>
                <Button
                  onClick={handleStart}
                  disabled={createConversation.isPending}
                  size="lg"
                  className="group text-lg px-8 py-6 rounded-xl shadow-lg shadow-primary/20"
                  data-testid="button-start-diagnostic"
                >
                  {createConversation.isPending ? (
                    <span className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 animate-spin" />
                      Initializing...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      Start Diagnostic
                      <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </span>
                  )}
                </Button>

                <p className="mt-8 text-xs text-muted-foreground/60 max-w-sm mx-auto">
                  A preliminary assessment tool. No payment required.
                </p>
              </>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
