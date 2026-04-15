export const LANE_ROUTES: Record<string, string> = {
  LANE_1: "/implementation-blueprint",
  LANE_2: "/governance-preparation",
  LANE_3: "/book-governance-briefing",
};

export function getLaneRoute(lane: string | undefined | null): string | null {
  if (!lane) return null;
  return LANE_ROUTES[lane.toUpperCase()] ?? null;
}

export interface CtaClickedPayload {
  lane: string;
  cta: string;
  conversationId: string;
}

export function emitCtaClicked(payload: CtaClickedPayload): void {
  console.log("[CTA_CLICKED]", payload);
  try {
    window.dispatchEvent(
      new CustomEvent("CTA_CLICKED", { detail: payload, bubbles: true })
    );
  } catch {
    // non-critical — tracking must not block navigation
  }
}

// ─── Execution Sprint destination ─────────────────────────────────────────────
//
// Single real external destination for all commercial CTAs in the report layer.
// Configured via VITE_EXECUTION_SPRINT_URL environment variable.
//
// If the variable is absent, executionSprintEnabled() returns false.
// Callers must disable commercial CTAs and show the inline fallback note —
// never leave a button that navigates nowhere.
//
// Usage:
//   1. Call logEvent() with the appropriate event name.
//   2. Call navigateToExecutionSprint() with source, intent, and any context.
//      The function appends lightweight query params to the destination URL
//      and opens it in a new tab.

const EXECUTION_SPRINT_URL = import.meta.env.VITE_EXECUTION_SPRINT_URL || "";

export function executionSprintEnabled(): boolean {
  return !!EXECUTION_SPRINT_URL;
}

export type ExecutionSprintIntent =
  | "execution_sprint"
  | "guided_walkthrough"
  | "guided_sprint"
  | "full_implementation";

export interface ExecutionSprintParams {
  source: string;
  intent: ExecutionSprintIntent;
  reportId?: number | string;
  routeContext?: string;
}

// Builds the destination URL with query params attached.
// Returns null if VITE_EXECUTION_SPRINT_URL is absent or malformed.
export function buildExecutionSprintUrl(
  params: ExecutionSprintParams
): string | null {
  if (!EXECUTION_SPRINT_URL) return null;
  try {
    const url = new URL(EXECUTION_SPRINT_URL);
    url.searchParams.set("source", params.source);
    url.searchParams.set("intent", params.intent);
    if (params.reportId != null)
      url.searchParams.set("report_id", String(params.reportId));
    if (params.routeContext)
      url.searchParams.set("route", params.routeContext);
    return url.toString();
  } catch {
    // malformed base URL — treat as not configured
    return null;
  }
}

// Navigates to the Execution Sprint URL in a new tab.
// Callers are responsible for firing logEvent() before calling this.
// If the URL is not configured or malformed, this is a no-op —
// the UI must gate on executionSprintEnabled() before calling.
export function navigateToExecutionSprint(
  params: ExecutionSprintParams
): void {
  const url = buildExecutionSprintUrl(params);
  if (!url) return;
  window.open(url, "_blank", "noopener,noreferrer");
}
