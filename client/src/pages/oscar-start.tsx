import { useEffect, useState, useCallback, useMemo } from "react";
import { useLocation, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { vortexFetch } from "@/lib/vortex";
import { setActiveSessionId } from "@/lib/session";
import {
  buildEntryBootstrap,
  serialiseBootstrapForVortex,
  auditBootstrap,
} from "@/lib/entry-bootstrap";

type StartStatus = "starting" | "error";

export default function OscarStart() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);

  const rawScenario = params.get("scenario") || null;
  const rawDecision = params.get("decision") || null;
  const rawSource   = params.get("source")   || null;

  // Bootstrap is stable for the lifetime of this page load (URL params don't change)
  const bootstrap = useMemo(
    () => buildEntryBootstrap(rawScenario, rawDecision, rawSource),
    [rawScenario, rawDecision, rawSource],
  );

  const [status, setStatus]           = useState<StartStatus>("starting");
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [attempt, setAttempt]         = useState(0);

  const startSession = useCallback(async () => {
    setStatus("starting");
    setErrorDetail(null);

    // Governance audit — internal only, not exposed to participant UI
    auditBootstrap(bootstrap);

    try {
      const vortexPayload = serialiseBootstrapForVortex(bootstrap);

      console.log("[OSCAR-START] starting session with payload:", JSON.stringify(vortexPayload));

      const { status: httpStatus, bodyText, json } = await vortexFetch(
        "POST",
        "/api/oscar/diagnostic/start",
        vortexPayload,
      );

      console.log("[OSCAR-START] API status:", httpStatus);
      console.log("[OSCAR-START] API body:", bodyText.slice(0, 500));

      // Guard 1: HTTP success range
      if (httpStatus < 200 || httpStatus >= 300) {
        console.log("[OSCAR-START] navigation allowed: false (non-2xx status)");
        throw new Error(`API returned ${httpStatus}: ${bodyText.slice(0, 200)}`);
      }

      // Guard 2: body must parse to an object
      if (!json || typeof json !== "object") {
        console.log("[OSCAR-START] navigation allowed: false (unparseable body)");
        throw new Error(`Response body could not be parsed. Raw: ${bodyText.slice(0, 200)}`);
      }

      // Guard 3: conversationId field must exist
      const rawId =
        (json as any).conversation_id ??
        (json as any).conversationId ??
        (json as any).id;

      console.log("[OSCAR-START] resolved conversationId:", rawId);

      if (rawId === null || rawId === undefined || rawId === "") {
        console.log("[OSCAR-START] navigation allowed: false (no conversationId field)");
        throw new Error(`No conversationId in response. Body: ${JSON.stringify(json)}`);
      }

      // Guard 4: must be a finite number
      const conversationId = Number(rawId);
      if (!Number.isFinite(conversationId)) {
        console.log("[OSCAR-START] navigation allowed: false (non-finite conversationId:", rawId, ")");
        throw new Error(`conversationId is not a valid number: ${rawId}`);
      }

      // All guards passed
      console.log("[OSCAR-START] navigation allowed: true → /chat/" + conversationId);
      setActiveSessionId(conversationId);
      setLocation(`/chat/${conversationId}`);

    } catch (err: any) {
      console.error("[OSCAR-START] Session start failed:", err.message);
      setErrorDetail(err.message ?? "Unknown error");
      setStatus("error");
    }
  }, [bootstrap, setLocation]);

  useEffect(() => {
    startSession();
  }, [attempt]);

  const retry = () => setAttempt((n) => n + 1);

  if (status === "error") {
    return (
      <div
        className="min-h-screen bg-background text-foreground flex items-center justify-center px-6"
        data-testid="page-oscar-start-error"
      >
        <div className="max-w-sm w-full flex flex-col items-center gap-5 text-center">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10">
            <span className="font-display font-bold text-base text-primary">O</span>
          </div>
          <p className="text-sm text-foreground/80 font-medium" data-testid="status-error-title">
            Session could not be started. Try again.
          </p>
          {errorDetail && (
            <p
              className="text-xs text-muted-foreground font-mono break-all"
              data-testid="status-error-detail"
            >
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

  return (
    <div
      className="min-h-screen bg-background text-foreground flex items-center justify-center px-6"
      data-testid="page-oscar-start-loading"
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
