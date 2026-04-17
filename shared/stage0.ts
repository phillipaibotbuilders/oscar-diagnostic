// ─── Stage 0 Context Contract v1.0 ────────────────────────────────────────────
//
// Canonical, read-only context object passed to Vortex at session creation.
// This is a NON-CAUSAL context handoff only.
//
// Governance constraints:
//   ✗  Must NOT influence scoring
//   ✗  Must NOT influence classification
//   ✗  Must NOT influence routing or lane assignment
//   ✗  Must NOT influence report outcomes
//   ✓  May be used by Vortex for continuity and question-deduplication only
//
// Missing fields:
//   Set to null when not collected by the entry point.
//   Do NOT simulate, guess, or infer missing values.
//
// Consistency:
//   All entry paths that collect participant data must use this exact shape.
//   Fields must not be flattened into root payload — kept separate as stage_0_context.

export interface Stage0Context {
  participant_name:        string | null;
  organisation_name:       string | null;
  industry_description:    string | null;
  website_url:             string | null;
  diagnostic_trigger:      string | null;
  ai_accountability_owner: string | null;
  report_email:            string | null;
}

/**
 * Audit log helper — logs field presence without exposing full PII values.
 * Safe for development logs. Never surfaces to participant UI.
 */
export function auditStage0Context(
  label: string,
  ctx: Stage0Context,
): void {
  console.log(`[STAGE-0] ${label}:`, {
    participant_name:        ctx.participant_name        ? `[SET ${ctx.participant_name.length}ch]`        : null,
    organisation_name:       ctx.organisation_name       ? `[SET ${ctx.organisation_name.length}ch]`       : null,
    industry_description:    ctx.industry_description    ? `[SET ${ctx.industry_description.length}ch]`    : null,
    website_url:             ctx.website_url             ? "[SET]"  : null,
    diagnostic_trigger:      ctx.diagnostic_trigger      ? "[SET]"  : null,
    ai_accountability_owner: ctx.ai_accountability_owner ? "[SET]"  : null,
    report_email:            ctx.report_email            ? "[SET]"  : null,
  });
}
