import { useEffect, useState, useCallback } from "react";
import { useLocation, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { setActiveSessionId } from "@/lib/session";

const SUPPORT_EMAIL = "oscar@humanheartbeatai.co.uk";

type ClaimStatus =
  | "claiming"
  | "missing_token"
  | "not_found"
  | "expired"
  | "already_used"
  | "verify_unavailable"
  | "start_failed"
  | "unknown_error";

function OscarMark() {
  return (
    <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/10">
      <span className="font-display font-bold text-base text-primary">O</span>
    </div>
  );
}

function SupportLine() {
  return (
    <p className="text-sm text-muted-foreground" data-testid="text-claim-support">
      For support, contact{" "}
      <a
        href={`mailto:${SUPPORT_EMAIL}`}
        className="underline underline-offset-4 hover:text-foreground transition-colors"
        data-testid="link-claim-support-email"
      >
        {SUPPORT_EMAIL}
      </a>
    </p>
  );
}

export default function OscarClaim() {
  const [, setLocation] = useLocation();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const token = params.get("t") || "";

  const [status, setStatus] = useState<ClaimStatus>(
    token ? "claiming" : "missing_token"
  );
  const [attempt, setAttempt] = useState(0);

  const claim = useCallback(async () => {
    if (!token) {
      setStatus("missing_token");
      return;
    }

    setStatus("claiming");

    try {
      const res = await fetch("/api/oscar/access/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });

      let json: any = null;
      try { json = await res.json(); } catch {}

      if (res.status === 200 && json?.conversationId) {
        const id = Number(json.conversationId);
        if (Number.isFinite(id)) {
          setActiveSessionId(id);
          setLocation(`/chat/${id}`);
          return;
        }
        setStatus("start_failed");
        return;
      }

      const error: string = json?.error || "";

      if (res.status === 404 || error === "access_token.not_found") {
        setStatus("not_found");
      } else if (res.status === 410 || error === "access_token.expired") {
        setStatus("expired");
      } else if (res.status === 409 || error === "access_token.already_used") {
        setStatus("already_used");
      } else if (res.status === 503 || error === "access_token.verify_unavailable") {
        setStatus("verify_unavailable");
      } else if (res.status === 502 || error === "diagnostic.start_failed") {
        setStatus("start_failed");
      } else {
        setStatus("unknown_error");
      }
    } catch {
      setStatus("verify_unavailable");
    }
  }, [token, setLocation]);

  useEffect(() => {
    claim();
  }, [attempt]);

  const retry = () => setAttempt((n) => n + 1);

  if (status === "claiming") {
    return (
      <div
        className="min-h-screen bg-background text-foreground flex items-center justify-center px-6"
        data-testid="page-oscar-claim-loading"
      >
        <div className="max-w-sm w-full flex flex-col items-center gap-5 text-center">
          <OscarMark />
          <div
            className="w-6 h-6 border-2 border-primary/20 border-t-primary rounded-full animate-spin"
            data-testid="status-claim-spinner"
          />
          <p className="text-sm text-muted-foreground" data-testid="status-claim-text">
            Preparing your diagnostic…
          </p>
        </div>
      </div>
    );
  }

  if (status === "missing_token") {
    return (
      <div
        className="min-h-screen bg-background text-foreground flex items-center justify-center px-6"
        data-testid="page-oscar-claim-missing"
      >
        <div className="max-w-sm w-full flex flex-col items-center gap-6 text-center">
          <OscarMark />
          <div className="flex flex-col gap-3">
            <p className="text-base font-semibold text-foreground" data-testid="text-claim-headline">
              This link is incomplete.
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-claim-body">
              Your diagnostic access link should have arrived by email. Check
              your inbox for a message from{" "}
              <span className="font-medium">{SUPPORT_EMAIL}</span> and use the
              link included there.
            </p>
          </div>
          <SupportLine />
        </div>
      </div>
    );
  }

  if (status === "not_found") {
    return (
      <div
        className="min-h-screen bg-background text-foreground flex items-center justify-center px-6"
        data-testid="page-oscar-claim-not-found"
      >
        <div className="max-w-sm w-full flex flex-col items-center gap-6 text-center">
          <OscarMark />
          <div className="flex flex-col gap-3">
            <p className="text-base font-semibold text-foreground" data-testid="text-claim-headline">
              This access link is not valid.
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-claim-body">
              The link may have been entered incorrectly or has already expired.
              Check your email for the original link.
            </p>
          </div>
          <SupportLine />
        </div>
      </div>
    );
  }

  if (status === "expired") {
    return (
      <div
        className="min-h-screen bg-background text-foreground flex items-center justify-center px-6"
        data-testid="page-oscar-claim-expired"
      >
        <div className="max-w-sm w-full flex flex-col items-center gap-6 text-center">
          <OscarMark />
          <div className="flex flex-col gap-3">
            <p className="text-base font-semibold text-foreground" data-testid="text-claim-headline">
              This access link has expired.
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-claim-body">
              Diagnostic access links are valid for 72 hours from the time of
              issue. Yours has passed this window. Contact support to request a
              new link.
            </p>
          </div>
          <SupportLine />
        </div>
      </div>
    );
  }

  if (status === "already_used") {
    return (
      <div
        className="min-h-screen bg-background text-foreground flex items-center justify-center px-6"
        data-testid="page-oscar-claim-used"
      >
        <div className="max-w-sm w-full flex flex-col items-center gap-6 text-center">
          <OscarMark />
          <div className="flex flex-col gap-3">
            <p className="text-base font-semibold text-foreground" data-testid="text-claim-headline">
              This diagnostic link has already been used.
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-claim-body">
              Each access link is single-use. If you started your diagnostic
              and need to return to it, check your email for a session link.
              If you did not use this link yourself, contact support.
            </p>
          </div>
          <SupportLine />
        </div>
      </div>
    );
  }

  if (status === "verify_unavailable") {
    return (
      <div
        className="min-h-screen bg-background text-foreground flex items-center justify-center px-6"
        data-testid="page-oscar-claim-unavailable"
      >
        <div className="max-w-sm w-full flex flex-col items-center gap-6 text-center">
          <OscarMark />
          <div className="flex flex-col gap-3">
            <p className="text-base font-semibold text-foreground" data-testid="text-claim-headline">
              We could not verify your access at this moment.
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-claim-body">
              This is a temporary issue. Please wait a few minutes and try
              your link again.
            </p>
          </div>
          <Button
            onClick={retry}
            size="sm"
            data-testid="button-claim-retry"
          >
            Try again
          </Button>
          <SupportLine />
        </div>
      </div>
    );
  }

  if (status === "start_failed") {
    return (
      <div
        className="min-h-screen bg-background text-foreground flex items-center justify-center px-6"
        data-testid="page-oscar-claim-start-failed"
      >
        <div className="max-w-sm w-full flex flex-col items-center gap-6 text-center">
          <OscarMark />
          <div className="flex flex-col gap-3">
            <p className="text-base font-semibold text-foreground" data-testid="text-claim-headline">
              Your session could not be started.
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-claim-body">
              Your access is confirmed but we encountered a technical issue
              starting your diagnostic. Please try again — your link remains
              valid.
            </p>
          </div>
          <Button
            onClick={retry}
            size="sm"
            data-testid="button-claim-retry"
          >
            Try again
          </Button>
          <SupportLine />
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-background text-foreground flex items-center justify-center px-6"
      data-testid="page-oscar-claim-error"
    >
      <div className="max-w-sm w-full flex flex-col items-center gap-6 text-center">
        <OscarMark />
        <div className="flex flex-col gap-3">
          <p className="text-base font-semibold text-foreground" data-testid="text-claim-headline">
            Something went wrong.
          </p>
          <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-claim-body">
            We were unable to process your access link. Please try again or
            contact support.
          </p>
        </div>
        <Button
          onClick={retry}
          size="sm"
          data-testid="button-claim-retry"
        >
          Try again
        </Button>
        <SupportLine />
      </div>
    </div>
  );
}
