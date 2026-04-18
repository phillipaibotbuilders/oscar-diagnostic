import { useEffect, useState, useCallback } from "react";
import { useLocation, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { vortexFetch } from "@/lib/vortex";
import { setActiveSessionId } from "@/lib/session";
import { type Stage0Context, auditStage0Context } from "@shared/stage0";

type StartStatus = "initialising" | "error";

export default function SystemDemo() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);

  // Pillar must be from the exact allowed set — anything else is silently dropped
  const VALID_PILLARS = new Set([
    "capture", "control", "sense", "respond",
    "admin", "allocate", "schedule", "commercial", "knowledge",
  ]);
  const rawPillar = params.get("pillar") || undefined;
  const pillar    = rawPillar && VALID_PILLARS.has(rawPillar) ? rawPillar : undefined;
  const firstName    = params.get("firstName")    || undefined;
  const organisation = params.get("organisation") || undefined;
  const sector       = params.get("sector")       || undefined;
  const website      = params.get("website")      || undefined;

  // Stage 0 context is pre-supplied; use LANDING_ACTIVATION so Vortex
  // skips onboarding and acknowledges the provided participant data.
  const origin = "LANDING_ACTIVATION";

  const [status, setStatus] = useState<StartStatus>("initialising");
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const startSession = useCallback(async () => {
    setStatus("initialising");
    setErrorDetail(null);

    try {
      // Stage 0 context — all 7 fields required by validateStage0ExtContext.
      // Primary fields from URL params; deterministic defaults fill the rest.
      const stage0: Stage0Context = {
        participant_name:        firstName        || null,
        organisation_name:       organisation     || null,
        industry_description:    sector           || null,
        website_url:             website          || null,
        diagnostic_trigger:      pillar ? `AI governance — ${pillar} pillar` : "System demonstration",
        ai_accountability_owner: firstName        || "Demo user",
        report_email:            "not-provided@oscar-diagnostic.app",
      };

      auditStage0Context("SYSTEM-DEMO", stage0);

      // Build payload — stage_0_context carries participant fields; pillar stays at root.
      // ai_presence_gate defaults to ACTIVE for system demos (full governance context).
      const payload: Record<string, unknown> = {
        origin,
        ...(pillar ? { pillar } : {}),
        stage_0_context: stage0,
        ai_presence_gate: "ACTIVE",
      };

      console.log("[SYSTEM-DEMO] starting session with payload:", JSON.stringify({
        ...payload,
        stage_0_context: "[see STAGE-0 audit log]",
      }));

      const { status: httpStatus, bodyText, json } = await vortexFetch(
        "POST",
        "/api/oscar/diagnostic/start",
        payload
      );

      console.log("[SYSTEM-DEMO] API status:", httpStatus);
      console.log("[SYSTEM-DEMO] API body:", bodyText.slice(0, 500));

      // Guard 1: HTTP success range
      if (httpStatus < 200 || httpStatus >= 300) {
        console.log("[SYSTEM-DEMO] navigation allowed: false (non-2xx status)");
        throw new Error(`API returned ${httpStatus}: ${bodyText.slice(0, 200)}`);
      }

      // Guard 2: response body must parse to an object
      if (!json || typeof json !== "object") {
        console.log("[SYSTEM-DEMO] navigation allowed: false (unparseable body)");
        throw new Error(`Response body could not be parsed. Raw: ${bodyText.slice(0, 200)}`);
      }

      // Guard 3: conversationId field must exist
      const rawId = json.conversation_id ?? json.conversationId ?? json.id;
      console.log("[SYSTEM-DEMO] resolved conversationId:", rawId);

      if (rawId === null || rawId === undefined || rawId === "") {
        console.log("[SYSTEM-DEMO] navigation allowed: false (no conversationId field)");
        throw new Error(`No conversationId in response. Body: ${JSON.stringify(json)}`);
      }

      // Guard 4: must be a finite number
      const conversationId = Number(rawId);
      if (!Number.isFinite(conversationId)) {
        console.log("[SYSTEM-DEMO] navigation allowed: false (non-finite conversationId:", rawId, ")");
        throw new Error(`conversationId is not a valid number: ${rawId}`);
      }

      // All guards passed — store and navigate
      console.log("[SYSTEM-DEMO] navigation allowed: true → /chat/" + conversationId);
      setActiveSessionId(conversationId);
      setLocation(`/chat/${conversationId}`);

    } catch (err: any) {
      console.error("[SYSTEM-DEMO] Session start failed:", err.message);
      setErrorDetail(err.message ?? "Unknown error");
      setStatus("error");
    }
  }, [origin, pillar, firstName, organisation, sector, website, setLocation]);

  useEffect(() => {
    startSession();
  }, [attempt]);

  const retry = () => setAttempt((n) => n + 1);

  if (status === "error") {
    return (
      <div
        className="min-h-screen bg-background text-foreground flex items-center justify-center px-6"
        data-testid="page-system-demo-error"
      >
        <div className="max-w-sm w-full flex flex-col items-center gap-5 text-center">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10">
            <span className="font-display font-bold text-base text-primary">O</span>
          </div>
          <p className="text-sm text-foreground/80 font-medium" data-testid="status-error-title">
            Session could not be started. Try again.
          </p>
          {errorDetail && (
            <p className="text-xs text-muted-foreground font-mono break-all" data-testid="status-error-detail">
              {errorDetail}
            </p>
          )}
          <Button
            onClick={retry}
            size="sm"
            className="mt-2"
            data-testid="button-retry"
          >
            Try again
          </Button>
          <button
            onClick={() => setLocation("/")}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors underline-offset-4 hover:underline"
            data-testid="button-exit"
          >
            Return to start
          </button>
        </div>
      </div>
    );
  }

  // Initialising state — auto-starting
  return (
    <div
      className="min-h-screen bg-background text-foreground flex items-center justify-center px-6"
      data-testid="page-system-demo-loading"
    >
      <div className="max-w-sm w-full flex flex-col items-center gap-5 text-center">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10">
          <span className="font-display font-bold text-base text-primary">O</span>
        </div>
        <div
          className="w-6 h-6 border-2 border-primary/20 border-t-primary rounded-full animate-spin"
          data-testid="status-loading-spinner"
        />
        <p
          className="text-sm text-muted-foreground"
          data-testid="status-loading-text"
        >
          Preparing your session…
        </p>
      </div>
    </div>
  );
}
