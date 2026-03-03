import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useCreateConversation } from "@/hooks/use-chat";
import { ArrowRight, BrainCircuit, Sparkles, RotateCcw, History } from "lucide-react";
import { motion } from "framer-motion";
import { useLocation } from "wouter";
import { getActiveSessionId, clearActiveSession } from "@/lib/session";
import { buildUrl, api } from "@shared/routes";

type LandingState = "loading" | "fresh" | "active_session" | "prior_completed";

const VORTEX_API_BASE_URL = import.meta.env.VITE_VORTEX_API_BASE_URL || "";
const OSCAR_UI_SHARED_KEY = import.meta.env.VITE_OSCAR_UI_SHARED_KEY || "";

const getVortexHeaders = () => ({
  "Content-Type": "application/json",
  "X-OSCAR-UI-KEY": OSCAR_UI_SHARED_KEY,
});

export default function Landing() {
  const createConversation = useCreateConversation();
  const [, setLocation] = useLocation();
  const [landingState, setLandingState] = useState<LandingState>("loading");
  const [activeSessionId, setActiveSessionIdLocal] = useState<number | null>(null);
  const [priorCompletedId, setPriorCompletedId] = useState<number | null>(null);

  useEffect(() => {
    const storedId = getActiveSessionId();

    if (storedId) {
      const url = buildUrl(api.conversations.get.path, { id: storedId });
      fetch(`${VORTEX_API_BASE_URL}${url}`, { 
        headers: getVortexHeaders() 
      })
        .then((res) => {
          if (res.ok) return res.json();
          throw new Error("not found");
        })
        .then((data) => {
          if (data && !data.isComplete) {
            setActiveSessionIdLocal(storedId);
            setLandingState("active_session");
          } else {
            clearActiveSession();
            checkForCompletedSessions();
          }
        })
        .catch(() => {
          clearActiveSession();
          checkForCompletedSessions();
        });
    } else {
      checkForCompletedSessions();
    }
  }, []);

  function checkForCompletedSessions() {
    fetch(`${VORTEX_API_BASE_URL}/api/conversations/latest-completed`, { 
      headers: getVortexHeaders() 
    })
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error("none");
      })
      .then((data) => {
        if (data && data.id) {
          setPriorCompletedId(data.id);
          setLandingState("prior_completed");
        } else {
          setLandingState("fresh");
        }
      })
      .catch(() => {
        setLandingState("fresh");
      });
  }

  const handleStart = () => {
    clearActiveSession();
    createConversation.mutate({});
  };

  const handleResume = () => {
    if (activeSessionId) {
      setLocation(`/chat/${activeSessionId}`);
    }
  };

  const handleStartFresh = () => {
    clearActiveSession();
    setActiveSessionIdLocal(null);
    setPriorCompletedId(null);
    createConversation.mutate({});
  };

  const handleContinueFromPrior = () => {
    if (priorCompletedId) {
      clearActiveSession();
      createConversation.mutate({ priorConversationId: priorCompletedId });
    }
  };

  if (landingState === "loading") {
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

            {landingState === "active_session" && (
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
            )}

            {landingState === "prior_completed" && (
              <div className="flex flex-col items-center gap-4 w-full max-w-sm">
                <Button
                  onClick={handleContinueFromPrior}
                  size="lg"
                  disabled={createConversation.isPending}
                  className="group text-lg px-8 py-6 rounded-xl shadow-lg shadow-primary/20 w-full"
                  data-testid="button-continue-prior"
                >
                  {createConversation.isPending ? (
                    <span className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 animate-spin" />
                      Resuming...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <RotateCcw className="w-5 h-5" />
                      Continue from Last Session
                    </span>
                  )}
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
                  Last time we explored some of your situation. How would you like to proceed?
                </p>
              </div>
            )}

            {landingState === "fresh" && (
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

                {createConversation.isError && (
                  <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl text-left max-w-sm w-full" data-testid="diag-error-banner">
                    <p className="text-sm font-semibold text-red-700 mb-1">Create conversation failed:</p>
                    <p className="text-xs text-red-600 font-mono break-all whitespace-pre-wrap">
                      {(() => {
                        const msg = createConversation.error?.message || "Unknown error";
                        if (msg.startsWith("DIAG_CORS_OR_NETWORK|")) {
                          const parts = msg.split("|");
                          return `Network or CORS rejection detected.\n${parts.slice(1).join("\n")}`;
                        }
                        if (msg.startsWith("DIAG_HTTP_ERROR|")) {
                          const parts = msg.split("|");
                          return `HTTP error from backend.\n${parts.slice(1).join("\n")}`;
                        }
                        if (msg.startsWith("DIAG_FETCH_ERROR|")) {
                          const parts = msg.split("|");
                          return `Fetch error.\n${parts.slice(1).join("\n")}`;
                        }
                        return msg;
                      })()}
                    </p>
                  </div>
                )}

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
