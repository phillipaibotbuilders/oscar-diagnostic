import { useEffect, useState } from "react";
import { useSearch } from "wouter";

// Public token-based endpoint — must NOT send X-OSCAR-UI-KEY.
// Uses the same Vortex base URL as the rest of the app but calls fetch directly.
const VORTEX_BASE = import.meta.env.VITE_VORTEX_API_BASE_URL || "";

type DeploymentStatus =
  | "awaiting_manual_deploy"
  | "ready"
  | "delivered"
  | "expired"
  | "failed";

interface DeploymentData {
  status: DeploymentStatus;
  liveUrl?: string;
}

const STATUS_COPY: Record<DeploymentStatus, string> = {
  awaiting_manual_deploy: "We're preparing your first system.",
  ready: "Your first system is ready.",
  delivered: "Your first system has been delivered and is live.",
  expired: "This delivery window has expired. Please contact us to continue.",
  failed: "There was a problem preparing this step. We'll resolve it directly.",
};

export default function ExecutionProgress() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const deploymentId = params.get("d");
  const token = params.get("t");

  const [data, setData] = useState<DeploymentData | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!deploymentId || !token) {
      setErrorMessage("Required access parameters are missing.");
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchStatus() {
      const url =
        `${VORTEX_BASE}/api/orchestrator/deployment-status` +
        `?id=${encodeURIComponent(deploymentId!)}&token=${encodeURIComponent(token!)}`;

      try {
        const res = await fetch(url);
        if (cancelled) return;

        let json: any = null;
        try {
          json = await res.json();
        } catch {}

        if (res.status === 200 && json) {
          setData(json as DeploymentData);
        } else if (res.status === 403) {
          setErrorMessage("Access invalid.");
        } else if (res.status === 404) {
          setErrorMessage("Not found.");
        } else {
          setErrorMessage("Unable to retrieve status right now.");
        }
      } catch {
        if (!cancelled) {
          setErrorMessage("Unable to retrieve status right now.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchStatus();

    return () => {
      cancelled = true;
    };
  }, [deploymentId, token]);

  const statusMessage =
    data?.status && STATUS_COPY[data.status]
      ? STATUS_COPY[data.status]
      : data
      ? "Status unknown."
      : null;

  return (
    <div
      className="min-h-screen bg-background text-foreground flex items-center justify-center px-6"
      data-testid="page-execution-progress"
    >
      <div className="max-w-sm w-full flex flex-col items-center gap-6 text-center">

        {loading && (
          <p
            className="text-sm text-muted-foreground"
            data-testid="status-loading"
          >
            Retrieving your status…
          </p>
        )}

        {!loading && errorMessage && (
          <p
            className="text-sm text-muted-foreground"
            data-testid="status-error"
          >
            {errorMessage}
          </p>
        )}

        {!loading && data && (
          <>
            <p
              className="text-base font-medium leading-relaxed text-foreground"
              data-testid="status-message"
            >
              {statusMessage}
            </p>

            {data.liveUrl && (
              <a
                href={data.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-6 py-3 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity"
                data-testid="button-open-system"
              >
                Open your system
              </a>
            )}
          </>
        )}

      </div>
    </div>
  );
}
