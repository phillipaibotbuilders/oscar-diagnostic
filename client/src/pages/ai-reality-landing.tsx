import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";
import { vortexFetch } from "@/lib/vortex";
import { setActiveSessionId } from "@/lib/session";
import { type Stage0Context, auditStage0Context } from "@shared/stage0";
import { AiPresenceSelector, type AiPresenceLevel } from "@/components/ai-presence-selector";

const fade = (delay = 0) => ({
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, delay, ease: "easeOut" },
});

const contextSchema = z.object({
  firstName: z.string().min(1, "Required"),
  organisation: z.string().min(1, "Required"),
  sector: z.string().min(1, "Required"),
  website: z.string().optional(),
});

type ContextValues = z.infer<typeof contextSchema>;

export default function AIRealityLanding() {
  const [, setLocation] = useLocation();
  const [clientAiUseSelfAssessment, setClientAiUseSelfAssessment] = useState<AiPresenceLevel | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const busy = isPreparing || isStarting;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContextValues>({
    resolver: zodResolver(contextSchema),
    defaultValues: { firstName: "", organisation: "", sector: "", website: "" },
  });

  const onSubmit = async (values: ContextValues) => {
    setIsPreparing(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
    setIsPreparing(false);
    setIsStarting(true);
    setError(null);

    try {
      // Stage 0 context — all 7 fields required by validateStage0ExtContext.
      // diagnostic_trigger and ai_accountability_owner derived from entry context.
      // report_email not collected on this form — sentinel value used.
      const stage0: Stage0Context = {
        participant_name:        values.firstName,
        organisation_name:       values.organisation,
        industry_description:    values.sector,
        website_url:             values.website || null,
        diagnostic_trigger:      "AI Reality Leadership Diagnostic",
        ai_accountability_owner: values.firstName,
        report_email:            "not-provided@oscar-diagnostic.app",
      };

      auditStage0Context("LANDING_ACTIVATION", stage0);

      const { status, bodyText, json } = await vortexFetch(
        "POST",
        "/api/oscar/diagnostic/start",
        {
          origin: "LANDING_ACTIVATION",
          stage_0_context: stage0,
          ai_presence_gate: clientAiUseSelfAssessment,
        }
      );

      if (status < 200 || status >= 300) {
        throw new Error(`Vortex returned ${status}: ${bodyText.slice(0, 200)}`);
      }

      const conversationId =
        json?.conversation_id || json?.conversationId || json?.id;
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
    <div className="min-h-screen bg-background text-foreground flex flex-col">

      {/* ── ACTIVATION SCREEN ─────────────────────────────────── */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 sm:px-8 py-16 sm:py-24">
        <motion.div
          {...fade(0)}
          className="w-full max-w-sm flex flex-col items-center text-center"
        >
          {/* Logo badge */}
          <div className="inline-flex items-center gap-2 mb-10" data-testid="hero-logo">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10">
              <span className="font-display font-bold text-sm text-primary">O</span>
            </div>
            <span className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground font-medium">
              Oscar — Leadership Diagnostic
            </span>
          </div>

          {/* Headline */}
          <motion.h1
            {...fade(0.05)}
            className="text-4xl sm:text-5xl font-display font-bold tracking-tight mb-3"
            data-testid="text-hero-headline"
          >
            You're in.
          </motion.h1>

          <motion.p
            {...fade(0.1)}
            className="text-base text-foreground/80 font-medium mb-10"
            data-testid="text-primary-support"
          >
            Now we do this properly.
          </motion.p>

          {/* Orientation blocks */}
          <motion.div
            {...fade(0.15)}
            className="w-full space-y-5 mb-10 text-left border-t border-border/30 pt-8"
            data-testid="block-orientation"
          >
            <div data-testid="block-expectation">
              <p className="text-sm text-foreground/70 leading-relaxed">This is not a survey.</p>
              <p className="text-sm text-foreground/70 leading-relaxed">This is a structured diagnostic.</p>
            </div>

            <div className="h-px bg-border/30" />

            <div data-testid="block-control">
              <p className="text-sm text-foreground/70 leading-relaxed">You remain in control at every stage.</p>
              <p className="text-sm text-foreground/70 leading-relaxed">No action is taken without your decision.</p>
            </div>

            <div className="h-px bg-border/30" />

            <div data-testid="block-time">
              <p className="text-sm text-foreground/70 leading-relaxed">~40–45 minutes.</p>
              <p className="text-sm text-foreground/70 leading-relaxed">Not for speed — for clarity.</p>
            </div>
          </motion.div>

          {/* Context capture form */}
          <motion.form
            {...fade(0.2)}
            onSubmit={handleSubmit(onSubmit)}
            className="w-full text-left"
            data-testid="form-context"
            noValidate
          >
            <p className="text-xs text-muted-foreground mb-4" data-testid="text-form-microcopy">
              This gives Oscar context.
            </p>

            <div className="space-y-3 mb-8">
              <div>
                <Input
                  {...register("firstName")}
                  placeholder="First name"
                  disabled={busy}
                  className="bg-background"
                  data-testid="input-first-name"
                />
                {errors.firstName && (
                  <p className="text-xs text-red-500 mt-1 pl-1" data-testid="error-first-name">
                    {errors.firstName.message}
                  </p>
                )}
              </div>

              <div>
                <Input
                  {...register("organisation")}
                  placeholder="Organisation"
                  disabled={busy}
                  className="bg-background"
                  data-testid="input-organisation"
                />
                {errors.organisation && (
                  <p className="text-xs text-red-500 mt-1 pl-1" data-testid="error-organisation">
                    {errors.organisation.message}
                  </p>
                )}
              </div>

              <div>
                <Input
                  {...register("sector")}
                  placeholder="Sector"
                  disabled={busy}
                  className="bg-background"
                  data-testid="input-sector"
                />
                {errors.sector && (
                  <p className="text-xs text-red-500 mt-1 pl-1" data-testid="error-sector">
                    {errors.sector.message}
                  </p>
                )}
              </div>

              <Input
                {...register("website")}
                placeholder="Website (optional)"
                disabled={busy}
                className="bg-background"
                data-testid="input-website"
              />
            </div>

            {/* AI Presence Gate */}
            <div className="mb-8" data-testid="block-ai-presence-gate">
              <p className="text-sm font-medium text-foreground mb-1">
                Is AI currently being used anywhere in your business?
              </p>
              <p className="text-xs text-muted-foreground mb-3">
                Select one — this gives OSCAR your starting view. The diagnostic will test perception against evidence.
              </p>
              <AiPresenceSelector
                value={clientAiUseSelfAssessment}
                onChange={setClientAiUseSelfAssessment}
                disabled={busy}
              />
            </div>

            {/* Primary CTA */}
            <div className="flex flex-col items-center gap-0 text-center">
              <Button
                type="submit"
                disabled={busy || !clientAiUseSelfAssessment}
                size="lg"
                className="text-base font-semibold py-5 rounded-xl shadow-lg shadow-primary/20 w-full"
                data-testid="button-begin-diagnostic"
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

              {/* Secondary CTA */}
              <button
                type="button"
                onClick={handleExit}
                disabled={busy}
                className="mt-5 text-sm text-muted-foreground hover:text-foreground transition-colors underline-offset-4 hover:underline disabled:opacity-40"
                data-testid="button-save-exit"
              >
                Save and exit
              </button>

              {/* API error */}
              {error && (
                <div
                  className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xl text-left w-full"
                  data-testid="landing-error-banner"
                >
                  <p className="text-sm font-semibold text-red-700 mb-1">Could not start diagnostic</p>
                  <p className="text-xs text-red-600 font-mono break-all whitespace-pre-wrap">{error}</p>
                </div>
              )}
            </div>
          </motion.form>

        </motion.div>
      </main>

      {/* ── FOOTER ────────────────────────────────────────────── */}
      <footer className="px-6 sm:px-8 py-10 border-t border-border/40">
        <div className="max-w-2xl mx-auto text-center">
          <div className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-primary/8 mb-4">
            <span className="font-display font-bold text-base text-primary">O</span>
          </div>
          <p className="font-display font-bold text-base mb-0.5" data-testid="text-signature-name">Oscar</p>
          <p className="text-muted-foreground text-xs tracking-wide mb-4">AI Reality Diagnostic</p>
          <p className="text-xs text-muted-foreground/60 uppercase tracking-[0.15em]" data-testid="text-signature-tagline">
            AI with a Human Heartbeat
          </p>
        </div>
      </footer>

    </div>
  );
}
