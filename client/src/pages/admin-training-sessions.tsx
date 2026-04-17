import { useSearch } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { ConversationEvent } from "@shared/schema";

type TrainingMeta = {
  name?: string;
  businessName?: string;
  industry?: string;
  website?: string | null;
  entry_mode?: string;
  payment_status?: string;
  source?: string;
};

function formatDate(value: string | Date): string {
  const d = new Date(value);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }) + " " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export default function AdminTrainingSessions() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const token = params.get("t") || "";

  const { data, isLoading, error } = useQuery<{ sessions: ConversationEvent[] }>({
    queryKey: ["/api/admin/training-sessions", token],
    queryFn: async () => {
      const res = await fetch(`/api/admin/training-sessions?t=${encodeURIComponent(token)}`);
      if (res.status === 403) throw new Error("access_denied");
      if (!res.ok) throw new Error("fetch_failed");
      return res.json();
    },
    enabled: !!token,
    staleTime: 60_000,
    retry: false,
  });

  if (!token) {
    return (
      <div
        className="min-h-screen bg-background flex items-center justify-center"
        data-testid="page-training-sessions-inactive"
      >
        <p className="text-muted-foreground text-sm" data-testid="text-inactive">
          This page is not currently active.
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div
        className="min-h-screen bg-background flex items-center justify-center"
        data-testid="page-training-sessions-loading"
      >
        <p className="text-muted-foreground text-sm" data-testid="text-loading">
          Loading training sessions…
        </p>
      </div>
    );
  }

  if (error) {
    const isDenied = (error as Error).message === "access_denied";
    return (
      <div
        className="min-h-screen bg-background flex items-center justify-center"
        data-testid="page-training-sessions-error"
      >
        <p className="text-sm text-destructive" data-testid="text-error">
          {isDenied
            ? "Access denied. Please check your access token."
            : "Failed to load training sessions. Please try again."}
        </p>
      </div>
    );
  }

  const sessions = data?.sessions ?? [];

  return (
    <div
      className="min-h-screen bg-background text-foreground p-6 sm:p-10"
      data-testid="page-training-sessions"
    >
      <div className="max-w-5xl mx-auto space-y-8">

        {/* Header */}
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">
            Oscar — Admin
          </p>
          <h1
            className="text-xl font-display font-semibold"
            data-testid="text-page-heading"
          >
            Training Session History
          </h1>
          <p className="text-sm text-muted-foreground mt-1" data-testid="text-page-subheading">
            All participants who have completed the founder onboarding diagnostic.
          </p>
        </div>

        {/* Empty state */}
        {sessions.length === 0 && (
          <div
            className="rounded-lg border border-border/50 p-8 text-center"
            data-testid="text-empty"
          >
            <p className="text-muted-foreground text-sm">
              No training sessions recorded yet.
            </p>
          </div>
        )}

        {/* Sessions table */}
        {sessions.length > 0 && (
          <section data-testid="section-sessions">
            <p className="text-xs text-muted-foreground mb-3" data-testid="text-count">
              {sessions.length} session{sessions.length !== 1 ? "s" : ""} recorded
            </p>
            <div className="border border-border/50 rounded-lg overflow-hidden">
              <table className="w-full text-sm" data-testid="table-sessions">
                <thead>
                  <tr className="border-b border-border/50 bg-secondary/30">
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                      Participant
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                      Business
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                      Industry
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((session, i) => {
                    const meta = (session.metadata ?? {}) as TrainingMeta;
                    return (
                      <tr
                        key={session.id}
                        className={`border-b border-border/30 last:border-0 ${i % 2 === 0 ? "" : "bg-secondary/10"}`}
                        data-testid={`row-session-${i}`}
                      >
                        <td className="px-4 py-3 font-medium" data-testid={`text-name-${i}`}>
                          {meta.name || <span className="text-muted-foreground">—</span>}
                        </td>
                        <td className="px-4 py-3 text-foreground/80" data-testid={`text-business-${i}`}>
                          {meta.businessName || <span className="text-muted-foreground">—</span>}
                        </td>
                        <td className="px-4 py-3 text-foreground/80" data-testid={`text-industry-${i}`}>
                          {meta.industry || <span className="text-muted-foreground">—</span>}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-xs font-mono" data-testid={`text-date-${i}`}>
                          {formatDate(session.createdAt)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

      </div>
    </div>
  );
}
