// SECURITY NOTE: This route is currently unprotected.
// Founder HDG required before this route is accessible in any live or production environment.
// Do not remove this note without explicit Founder instruction.

import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { ConversationEvent } from "@shared/schema";

function fmt(ms: number): string {
  return (ms / 1000).toFixed(1) + "s";
}

function timeColor(ms: number): string {
  if (ms < 5000) return "text-green-600";
  if (ms <= 10000) return "text-amber-600";
  return "text-red-600";
}

function timeBg(ms: number): string {
  if (ms < 5000) return "bg-green-50 border-green-200";
  if (ms <= 10000) return "bg-amber-50 border-amber-200";
  return "bg-red-50 border-red-200";
}

function timeLabel(ms: number): string {
  if (ms < 5000) return "Fast";
  if (ms <= 10000) return "Moderate";
  return "Slow";
}

function ts(createdAt: string | Date): string {
  const d = new Date(createdAt);
  return d.toISOString().replace("T", " ").slice(0, 19);
}

export default function AdminSession() {
  const { conversationId } = useParams<{ conversationId: string }>();

  const { data, isLoading, error } = useQuery<{ events: ConversationEvent[] }>({
    queryKey: ["/api/events", conversationId],
    queryFn: async () => {
      const res = await fetch(`/api/events/${conversationId}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    },
    enabled: !!conversationId,
    staleTime: 30_000,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground text-sm" data-testid="text-loading">Loading session events…</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-sm text-red-600" data-testid="text-error">
          Failed to load events for session <code>{conversationId}</code>
        </p>
      </div>
    );
  }

  const events = data.events;

  if (events.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground text-sm" data-testid="text-empty">
          No events recorded for session <code>{conversationId}</code>
        </p>
      </div>
    );
  }

  // ── Derived data ──────────────────────────────────────────────
  const answered = events.filter((e) => e.eventType === "question_answered");
  const reportOpened = events.some((e) => e.eventType === "report_opened");
  const ctaClicked = events.some((e) => e.eventType === "cta_clicked");

  const firstTs = new Date(events[0].createdAt).getTime();
  const lastTs = new Date(events[events.length - 1].createdAt).getTime();
  const totalMs = lastTs - firstTs;

  const timelineEvents = events.filter(
    (e) => e.eventType === "question_answered" || e.eventType === "report_opened" || e.eventType === "cta_clicked"
  );

  let qIndex = 0;

  return (
    <div className="min-h-screen bg-background text-foreground p-6 sm:p-10" data-testid="page-admin-session">
      <div className="max-w-4xl mx-auto space-y-10">

        {/* Header */}
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">
            Oscar — Session Viewer
          </p>
          <h1 className="text-xl font-display font-semibold" data-testid="text-session-id">
            Session: <code className="font-mono text-primary">{conversationId}</code>
          </h1>
        </div>

        {/* 1. TIMELINE */}
        <section data-testid="section-timeline">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">Timeline</h2>
          <div className="flex flex-wrap items-center gap-2" data-testid="timeline-row">
            {timelineEvents.map((e, i) => {
              const isFirst = i === 0;
              let label = "";
              let className = "";

              if (e.eventType === "question_answered") {
                qIndex++;
                const ms = e.timeSpentMs ?? 0;
                const warn = ms > 5000 ? " ⚠️" : "";
                label = `Q${qIndex} (${fmt(ms)}${warn})`;
                className = `px-2 py-1 rounded text-xs font-mono border ${timeBg(ms)} ${timeColor(ms)}`;
              } else if (e.eventType === "report_opened") {
                label = "Report";
                className = "px-2 py-1 rounded text-xs font-mono bg-blue-50 border border-blue-200 text-blue-700";
              } else if (e.eventType === "cta_clicked") {
                label = "CTA";
                className = "px-2 py-1 rounded text-xs font-mono bg-violet-50 border border-violet-200 text-violet-700";
              }

              return (
                <span key={e.id} className="flex items-center gap-2" data-testid={`timeline-node-${i}`}>
                  {!isFirst && <span className="text-muted-foreground/40 text-xs">→</span>}
                  <span className={className}>{label}</span>
                </span>
              );
            })}
          </div>
        </section>

        {/* 2. QUESTION BREAKDOWN */}
        {answered.length > 0 && (
          <section data-testid="section-questions">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">
              Question Breakdown
            </h2>
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
              {answered.map((e, i) => {
                const ms = e.timeSpentMs ?? 0;
                return (
                  <div
                    key={e.id}
                    className={`rounded-lg border p-4 ${timeBg(ms)}`}
                    data-testid={`card-question-${i}`}
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">
                      Q{i + 1}
                    </p>
                    <p className={`text-2xl font-display font-bold ${timeColor(ms)}`}>
                      {fmt(ms)}
                    </p>
                    <p className={`text-xs mt-1 ${timeColor(ms)}`}>{timeLabel(ms)}</p>
                    {e.questionId && (
                      <p className="text-[10px] text-muted-foreground font-mono mt-2 truncate" title={e.questionId}>
                        id: {e.questionId}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 3. OUTCOME PANEL */}
        <section data-testid="section-outcome">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">Outcome</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="rounded-lg border border-border/60 p-4 bg-secondary/20" data-testid="outcome-total-time">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">Total Time</p>
              <p className="text-2xl font-display font-bold">{fmt(totalMs)}</p>
            </div>
            <div
              className={`rounded-lg border p-4 ${reportOpened ? "bg-green-50 border-green-200" : "bg-secondary/20 border-border/60"}`}
              data-testid="outcome-report-opened"
            >
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">Report Opened</p>
              <p className={`text-2xl font-display font-bold ${reportOpened ? "text-green-600" : "text-muted-foreground"}`}>
                {reportOpened ? "Yes" : "No"}
              </p>
            </div>
            <div
              className={`rounded-lg border p-4 ${ctaClicked ? "bg-violet-50 border-violet-200" : "bg-secondary/20 border-border/60"}`}
              data-testid="outcome-cta-clicked"
            >
              <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">CTA Clicked</p>
              <p className={`text-2xl font-display font-bold ${ctaClicked ? "text-violet-600" : "text-muted-foreground"}`}>
                {ctaClicked ? "Yes" : "No"}
              </p>
            </div>
          </div>
        </section>

        {/* 4. RAW EVENT FEED */}
        <section data-testid="section-raw-events">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-4">
            Raw Event Feed ({events.length})
          </h2>
          <div className="border border-border/50 rounded-lg overflow-hidden">
            <table className="w-full text-xs font-mono" data-testid="table-events">
              <thead>
                <tr className="border-b border-border/50 bg-secondary/30">
                  <th className="text-left px-3 py-2 text-muted-foreground font-medium">Timestamp</th>
                  <th className="text-left px-3 py-2 text-muted-foreground font-medium">Event</th>
                  <th className="text-left px-3 py-2 text-muted-foreground font-medium">Question ID</th>
                  <th className="text-right px-3 py-2 text-muted-foreground font-medium">Time Spent</th>
                </tr>
              </thead>
              <tbody>
                {events.map((e, i) => (
                  <tr
                    key={e.id}
                    className={`border-b border-border/30 last:border-0 ${i % 2 === 0 ? "" : "bg-secondary/10"}`}
                    data-testid={`row-event-${i}`}
                  >
                    <td className="px-3 py-2 text-muted-foreground">{ts(e.createdAt)}</td>
                    <td className="px-3 py-2">
                      <span className={
                        e.eventType === "question_rendered" ? "text-foreground/70" :
                        e.eventType === "question_answered" ? "text-green-700 font-semibold" :
                        e.eventType === "report_opened" ? "text-blue-700 font-semibold" :
                        e.eventType === "cta_clicked" ? "text-violet-700 font-semibold" :
                        "text-foreground"
                      }>
                        {e.eventType}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-muted-foreground truncate max-w-[160px]" title={e.questionId ?? ""}>
                      {e.questionId ?? "—"}
                    </td>
                    <td className={`px-3 py-2 text-right ${e.timeSpentMs != null ? timeColor(e.timeSpentMs) : "text-muted-foreground"}`}>
                      {e.timeSpentMs != null ? fmt(e.timeSpentMs) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

      </div>
    </div>
  );
}
