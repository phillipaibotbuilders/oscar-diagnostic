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
