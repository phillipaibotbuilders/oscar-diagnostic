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

// ─── Execution Focus Mapping ──────────────────────────────────────────────────
//
// Maps available route/lane context to the canonical Pillar 1 focus values.
// Three valid values: CAPTURE | CONTROL | SENSE.
//
// Mapping logic (applied in order of preference):
//   1. If routeContext is already one of the three canonical values, pass through
//      unchanged. This handles the case where the Vortex runtime emits CAPTURE,
//      CONTROL, or SENSE directly in ns.lane / routeContext.
//   2. All other values (LANE_1/LANE_2/LANE_3, GUIDED, FULL_IMPLEMENTATION, …)
//      → null. Callers must treat null as "focus unknown — omit from URL."
//
// Do NOT extend this mapping with assumed lane↔focus assignments unless the
// runtime's lane taxonomy is formally documented and stable.

export type ExecutionFocus = "CAPTURE" | "CONTROL" | "SENSE";

export function mapExecutionFocus(
  routeContext?: string | null
): ExecutionFocus | null {
  if (!routeContext) return null;
  const v = routeContext.toUpperCase();
  if (v === "CAPTURE" || v === "CONTROL" || v === "SENSE") {
    return v as ExecutionFocus;
  }
  return null;
}

// ─── Execution Sprint destination ─────────────────────────────────────────────
//
// Single configured destination for all commercial CTAs in the report layer.
// Configured via VITE_EXECUTION_SPRINT_URL environment variable.
//
// Supports both local routes and external URLs:
//   Local route  (starts with "/"): navigates same-tab via window.location.href
//   External URL (starts with "http"): opens in a new tab via window.open
//
// Currently configured to: https://REPLACE_WITH_MANUS_DECIDE_URL/execution-sprint/decide
// Navigation mode: new tab (external URL)
//
// If the variable is absent, executionSprintEnabled() returns false.
// Callers must disable commercial CTAs and show the inline fallback note —
// never leave a button that navigates nowhere.
//
// Usage:
//   1. Call logEvent() with the appropriate event name.
//   2. Call navigateToExecutionSprint() with source, intent, and any context.
//      The function appends lightweight query params to the destination URL
//      and navigates accordingly.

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
  // Canonical Pillar 1 focus. Derived by callers via mapExecutionFocus().
  // Omitted when no deterministic mapping exists — booking page handles absence safely.
  focus?: ExecutionFocus;
}

// Builds the destination URL with query params attached.
// Handles both local paths ("/...") and absolute external URLs ("https://...").
// Uses window.location.origin as base when the configured value is a local path.
// Returns null if VITE_EXECUTION_SPRINT_URL is absent or malformed.
export function buildExecutionSprintUrl(
  params: ExecutionSprintParams
): string | null {
  if (!EXECUTION_SPRINT_URL) return null;
  try {
    // new URL(path, base) resolves both relative paths and absolute URLs correctly.
    // For local routes ("/execution-sprint/decide"), window.location.origin is the base.
    // For absolute URLs ("https://..."), the base is ignored by the URL constructor.
    const url = new URL(EXECUTION_SPRINT_URL, window.location.origin);
    url.searchParams.set("source", params.source);
    url.searchParams.set("intent", params.intent);
    if (params.reportId != null)
      url.searchParams.set("report_id", String(params.reportId));
    if (params.routeContext)
      url.searchParams.set("route", params.routeContext);
    if (params.focus)
      url.searchParams.set("focus", params.focus);
    return url.toString();
  } catch {
    // malformed value — treat as not configured
    return null;
  }
}

// Navigates to the Execution Sprint destination.
// Callers are responsible for firing logEvent() before calling this.
//
// Navigation mode:
//   Local route  (EXECUTION_SPRINT_URL starts with "/"): same-tab (window.location.href)
//   External URL (EXECUTION_SPRINT_URL starts with "http"): new tab (window.open)
//
// If the URL is not configured or malformed, this is a no-op —
// the UI must gate on executionSprintEnabled() before calling.
export function navigateToExecutionSprint(
  params: ExecutionSprintParams
): void {
  const url = buildExecutionSprintUrl(params);
  if (!url) return;
  if (EXECUTION_SPRINT_URL.startsWith("/")) {
    // Local route — same-tab navigation preserves back-button context.
    window.location.href = url;
  } else {
    // External URL — new tab so the user does not leave the report.
    window.open(url, "_blank", "noopener,noreferrer");
  }
}
