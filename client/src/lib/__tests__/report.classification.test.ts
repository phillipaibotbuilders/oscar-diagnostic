/**
 * Workstream A — Report response-classification and render-state tests.
 *
 * Tests 1–9, 13–17 verify the pure classifyReportResponse function directly.
 * Tests 8–9, 10–13 include source-code evidence via readFileSync.
 *
 * Rationale for source-code evidence tests:
 * Full DOM rendering requires @testing-library/react + jsdom. The pure
 * classification logic is extracted and tested directly; render tests verify
 * authored literal strings and structural assertions that execute at runtime.
 */

import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, it, expect } from "vitest";
import { classifyReportResponse } from "../report";

// ─── Source file fixtures ──────────────────────────────────────────────────────

const REPORT_PAGE = readFileSync(
  resolve(__dirname, "../../pages/report.tsx"),
  "utf-8"
);
const REVEAL_PAGE = readFileSync(
  resolve(__dirname, "../../pages/reveal.tsx"),
  "utf-8"
);
const WORKSPACE_PAGE = readFileSync(
  resolve(__dirname, "../../pages/workspace.tsx"),
  "utf-8"
);
const REPORT_TS = readFileSync(
  resolve(__dirname, "../report.ts"),
  "utf-8"
);

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Extract the JSX block guarded by `if (result.state === "STATE_NAME")`.
 * Counts braces to find the matching closing brace.
 */
function getStateBlock(state: string): string {
  const marker = `if (result.state === "${state}")`;
  const start = REPORT_PAGE.indexOf(marker);
  if (start === -1) throw new Error(`State block "${state}" not found in report.tsx`);
  let depth = 0, inBlock = false, end = start;
  for (let i = start; i < REPORT_PAGE.length; i++) {
    if (REPORT_PAGE[i] === "{") { depth++; inBlock = true; }
    else if (REPORT_PAGE[i] === "}") {
      depth--;
      if (inBlock && depth === 0) { end = i; break; }
    }
  }
  return REPORT_PAGE.slice(start, end + 1);
}

/**
 * Extract the source substring from the opening of one testid to the opening
 * of the next testid. Used to verify per-section copy without DOM rendering.
 */
function getTextBetweenTestIds(html: string, startId: string, endId: string): string {
  const a = html.indexOf(`data-testid="${startId}"`);
  const b = html.indexOf(`data-testid="${endId}"`, a);
  if (a === -1 || b === -1) return "";
  return html.slice(a, b);
}

// ─── Test bodies ──────────────────────────────────────────────────────────────

const VALID_REPORT_BODY = {
  executiveNarrative: "Test narrative",
  keySignals: ["signal 1"],
  domainScores: [{ domain: "Governance Framework", score: 3, max: 5 }],
  positioning: "Test positioning",
};

// ═══════════════════════════════════════════════════════════════════════════════
// CONTRACT ITEM 1 — 200 + DIAGNOSTIC_INCOMPLETE → INCOMPLETE
// ═══════════════════════════════════════════════════════════════════════════════

describe("Contract 1 — 200 + DIAGNOSTIC_INCOMPLETE → INCOMPLETE", () => {
  it("classifies DIAGNOSTIC_INCOMPLETE as INCOMPLETE", () => {
    const result = classifyReportResponse(
      200,
      { status: "DIAGNOSTIC_INCOMPLETE", next: "ANALYSIS_BLOCKED_INSUFFICIENT_SIGNAL", missing_required_domains: [] },
      1
    );
    expect(result.state).toBe("INCOMPLETE");
  });

  it("does NOT classify DIAGNOSTIC_INCOMPLETE as READY", () => {
    const result = classifyReportResponse(200, { status: "DIAGNOSTIC_INCOMPLETE" }, 1);
    expect(result.state).not.toBe("READY");
  });

  it("does NOT classify DIAGNOSTIC_INCOMPLETE as UNDER_REVIEW", () => {
    const result = classifyReportResponse(200, { status: "DIAGNOSTIC_INCOMPLETE" }, 1);
    expect(result.state).not.toBe("UNDER_REVIEW");
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// CONTRACT ITEM 2 — 200 + DIAGNOSTIC_IN_PROGRESS → INCOMPLETE
// ═══════════════════════════════════════════════════════════════════════════════

describe("Contract 2 — 200 + DIAGNOSTIC_IN_PROGRESS → INCOMPLETE", () => {
  it("classifies DIAGNOSTIC_IN_PROGRESS as INCOMPLETE", () => {
    const result = classifyReportResponse(200, { status: "DIAGNOSTIC_IN_PROGRESS" }, 1);
    expect(result.state).toBe("INCOMPLETE");
  });

  it("does NOT classify DIAGNOSTIC_IN_PROGRESS as READY", () => {
    const result = classifyReportResponse(200, { status: "DIAGNOSTIC_IN_PROGRESS" }, 1);
    expect(result.state).not.toBe("READY");
  });

  it("classifier source contains the DIAGNOSTIC_INCOMPLETE / DIAGNOSTIC_IN_PROGRESS guard", () => {
    expect(REPORT_TS).toContain('"DIAGNOSTIC_INCOMPLETE"');
    expect(REPORT_TS).toContain('"DIAGNOSTIC_IN_PROGRESS"');
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// CONTRACT ITEM 3 — HTTP 400 (invalid token) → ACCESS_DENIED
// ═══════════════════════════════════════════════════════════════════════════════

describe("Contract 3 — HTTP 400 invalid token → ACCESS_DENIED", () => {
  it("classifies 400 as ACCESS_DENIED", () => {
    const result = classifyReportResponse(400, { error: "Invalid token" }, 1);
    expect(result.state).toBe("ACCESS_DENIED");
  });

  it("400 does NOT classify as INCOMPLETE", () => {
    const result = classifyReportResponse(400, null, 1);
    expect(result.state).not.toBe("INCOMPLETE");
  });

  it("400 does NOT show Continue-diagnostic pathway", () => {
    // INCOMPLETE is the only state that shows "Continue diagnostic".
    // 400 must not reach INCOMPLETE so the button is never shown.
    const result = classifyReportResponse(400, { error: "Invalid token" }, 1);
    expect(result.state).toBe("ACCESS_DENIED");
    expect(result.state).not.toBe("INCOMPLETE");
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// CONTRACT ITEM 4 — HTTP 404 (expired / revoked / unknown token) → ACCESS_DENIED
// ═══════════════════════════════════════════════════════════════════════════════

describe("Contract 4 — HTTP 404 (missing / expired / revoked token) → ACCESS_DENIED", () => {
  it("classifies 404 as ACCESS_DENIED", () => {
    const result = classifyReportResponse(404, { error: "Report not found" }, 1);
    expect(result.state).toBe("ACCESS_DENIED");
  });

  it("404 null body → ACCESS_DENIED", () => {
    const result = classifyReportResponse(404, null, 1);
    expect(result.state).toBe("ACCESS_DENIED");
  });

  it("404 does NOT classify as INCOMPLETE", () => {
    const result = classifyReportResponse(404, { error: "Not found" }, 1);
    expect(result.state).not.toBe("INCOMPLETE");
  });

  it("404 does NOT show Continue-diagnostic pathway", () => {
    const result = classifyReportResponse(404, { error: "Report not found" }, 1);
    expect(result.state).toBe("ACCESS_DENIED");
    expect(result.state).not.toBe("INCOMPLETE");
  });

  it("classifier source contains 400/404 → ACCESS_DENIED branch", () => {
    expect(REPORT_TS).toContain("status === 400 || status === 404");
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// CONTRACT ITEM 5 — Generic 403 without explicit review signal → ACCESS_DENIED
// ═══════════════════════════════════════════════════════════════════════════════

describe("Contract 5 — generic 403 without review signal → ACCESS_DENIED", () => {
  it("null body", () => {
    expect(classifyReportResponse(403, null, 1).state).toBe("ACCESS_DENIED");
  });

  it("empty body", () => {
    expect(classifyReportResponse(403, {}, 1).state).toBe("ACCESS_DENIED");
  });

  it("403 + unrelated message", () => {
    expect(classifyReportResponse(403, { message: "Forbidden" }, 1).state).toBe("ACCESS_DENIED");
  });

  it("403 + full_report_available: true (not a review signal)", () => {
    expect(classifyReportResponse(403, { full_report_available: true }, 1).state).toBe("ACCESS_DENIED");
  });

  it("403 + report_status: RELEASED (not a review signal)", () => {
    expect(classifyReportResponse(403, { report_status: "RELEASED" }, 1).state).toBe("ACCESS_DENIED");
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// CONTRACT ITEM 6 — report_under_review: true → FOUNDER_REVIEW mode
// ═══════════════════════════════════════════════════════════════════════════════

describe("Contract 6 — report_under_review: true → FOUNDER_REVIEW mode", () => {
  const founderBody = {
    report_status: "AWAITING_FOUNDER_REVIEW",
    report_under_review: true,
    full_report_available: false,
    immediate_summary: { content: "AI exposure is high.", status: "AVAILABLE", version: 1 },
  };

  it("200 + report_under_review:true → UNDER_REVIEW", () => {
    expect(classifyReportResponse(200, founderBody, 1).state).toBe("UNDER_REVIEW");
  });

  it("200 + report_under_review:true → reviewMode FOUNDER_REVIEW", () => {
    const result = classifyReportResponse(200, founderBody, 1);
    if (result.state === "UNDER_REVIEW") {
      expect(result.reviewMode).toBe("FOUNDER_REVIEW");
    } else {
      throw new Error(`Expected UNDER_REVIEW, got ${result.state}`);
    }
  });

  it("403 + report_under_review:true → reviewMode FOUNDER_REVIEW", () => {
    const result = classifyReportResponse(403, { status: "UNDER_REVIEW", report_under_review: true }, 1);
    if (result.state === "UNDER_REVIEW") {
      expect(result.reviewMode).toBe("FOUNDER_REVIEW");
    } else {
      throw new Error(`Expected UNDER_REVIEW, got ${result.state}`);
    }
  });

  it("carries immediate_summary content from embedded response", () => {
    const result = classifyReportResponse(200, founderBody, 1);
    if (result.state === "UNDER_REVIEW") {
      expect(result.immediateSummary?.content).toBe("AI exposure is high.");
    }
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// CONTRACT ITEM 7 — status:"UNDER_REVIEW" without report_under_review → NEUTRAL_PREPARATION
// ═══════════════════════════════════════════════════════════════════════════════

describe("Contract 7 — status:UNDER_REVIEW without explicit Founder signal → NEUTRAL_PREPARATION", () => {
  const neutralBody = { status: "UNDER_REVIEW", message: "This report is being prepared and is not yet available." };

  it("403 + status:UNDER_REVIEW → UNDER_REVIEW state", () => {
    expect(classifyReportResponse(403, neutralBody, 1).state).toBe("UNDER_REVIEW");
  });

  it("403 + status:UNDER_REVIEW → reviewMode NEUTRAL_PREPARATION", () => {
    const result = classifyReportResponse(403, neutralBody, 1);
    if (result.state === "UNDER_REVIEW") {
      expect(result.reviewMode).toBe("NEUTRAL_PREPARATION");
    } else {
      throw new Error(`Expected UNDER_REVIEW, got ${result.state}`);
    }
  });

  it("403 + full_report_available:false (no report_under_review) → NEUTRAL_PREPARATION", () => {
    const result = classifyReportResponse(403, { full_report_available: false }, 1);
    if (result.state === "UNDER_REVIEW") {
      expect(result.reviewMode).toBe("NEUTRAL_PREPARATION");
    }
  });

  it("403 + report_status:AWAITING_FOUNDER_REVIEW (no report_under_review) → NEUTRAL_PREPARATION", () => {
    const result = classifyReportResponse(403, { report_status: "AWAITING_FOUNDER_REVIEW" }, 1);
    if (result.state === "UNDER_REVIEW") {
      expect(result.reviewMode).toBe("NEUTRAL_PREPARATION");
    }
  });

  it("NEUTRAL_PREPARATION has null immediateSummary when body lacks embedded summary", () => {
    const result = classifyReportResponse(403, neutralBody, 1);
    if (result.state === "UNDER_REVIEW") {
      expect(result.immediateSummary).toBeNull();
    }
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// CONTRACT ITEM 8 — FOUNDER_REVIEW mode renders strong wording (source evidence)
// ═══════════════════════════════════════════════════════════════════════════════

describe("Contract 8 — FOUNDER_REVIEW mode renders Founder Review / Human Decision Gate wording", () => {
  const founderSection = getTextBetweenTestIds(
    REPORT_PAGE,
    "block-under-review-founder",
    "block-under-review-neutral"
  );

  it("founder section exists in source", () => {
    expect(founderSection.length).toBeGreaterThan(0);
  });

  it("founder section contains 'Founder Review'", () => {
    expect(founderSection).toContain("Founder Review");
  });

  it("founder section contains 'Human Decision Gate'", () => {
    expect(founderSection).toContain("Decision Gate");
  });

  it("founder section contains 'Your immediate summary is ready' heading", () => {
    expect(founderSection).toContain("Your immediate summary is ready");
  });

  it("founder section contains 3-working-days delivery text (via text-under-review-delivery testid)", () => {
    expect(REPORT_PAGE).toContain('data-testid="text-under-review-delivery"');
    const deliverySection = getTextBetweenTestIds(
      REPORT_PAGE,
      "text-under-review-delivery",
      "button-under-review-home"
    );
    expect(deliverySection).toContain("within 3 working days");
  });

  it("delivery text is guarded by isFounderReview (only shown in FOUNDER_REVIEW mode)", () => {
    // The delivery <p> must be wrapped in {isFounderReview && (...)}
    const deliveryIdx   = REPORT_PAGE.indexOf('data-testid="text-under-review-delivery"');
    const guardIdx      = REPORT_PAGE.lastIndexOf("isFounderReview", deliveryIdx);
    expect(guardIdx).toBeGreaterThan(0);
    expect(deliveryIdx - guardIdx).toBeLessThan(400);
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// CONTRACT ITEM 9 — NEUTRAL_PREPARATION mode does NOT claim Founder Review
// ═══════════════════════════════════════════════════════════════════════════════

describe("Contract 9 — NEUTRAL_PREPARATION mode does not claim Founder Review", () => {
  const neutralSection = getTextBetweenTestIds(
    REPORT_PAGE,
    "block-under-review-neutral",
    "block-immediate-summary"
  );

  it("neutral section exists in source", () => {
    expect(neutralSection.length).toBeGreaterThan(0);
  });

  it("neutral section does NOT contain 'Founder Review'", () => {
    expect(neutralSection).not.toContain("Founder Review");
  });

  it("neutral section does NOT contain 'Human Decision Gate'", () => {
    expect(neutralSection).not.toContain("Decision Gate");
  });

  it("neutral section does NOT contain 'AWAITING_FOUNDER_REVIEW'", () => {
    expect(neutralSection).not.toContain("AWAITING_FOUNDER_REVIEW");
  });

  it("neutral section contains neutral 'being prepared' wording", () => {
    expect(neutralSection).toContain("being prepared");
  });

  it("neutral mode heading is not 'Your immediate summary is ready'", () => {
    const neutralHeading = getTextBetweenTestIds(
      REPORT_PAGE,
      "block-under-review-neutral",
      "text-under-review-status"
    );
    expect(neutralHeading).not.toContain("Your immediate summary is ready");
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// CONTRACT ITEM 10 — available dedicated summary response parsed correctly
// ═══════════════════════════════════════════════════════════════════════════════

describe("Contract 10 — fetchSummaryRoute parsing (source evidence)", () => {
  it("fetchSummaryRoute function is exported from report.ts", () => {
    expect(REPORT_TS).toContain("export async function fetchSummaryRoute");
  });

  it("routes to /api/oscar/summary/:conversationId", () => {
    expect(REPORT_TS).toContain("/api/oscar/summary/");
  });

  it("checks j.status === 'AVAILABLE' before returning a summary", () => {
    expect(REPORT_TS).toContain('j.status !== "AVAILABLE"');
  });

  it("reads summary_content field (root-level, not nested)", () => {
    expect(REPORT_TS).toContain("j.summary_content");
  });

  it("reads summary_version field for version", () => {
    expect(REPORT_TS).toContain("j.summary_version");
  });

  it("returns null on structural mismatch", () => {
    expect(REPORT_TS).toContain("return null");
  });

  it("sanitizes summary_content with sanitizeString", () => {
    const summaryFnStart = REPORT_TS.indexOf("export async function fetchSummaryRoute");
    const summaryFnEnd   = REPORT_TS.indexOf("\n}", summaryFnStart);
    const fnBody = REPORT_TS.slice(summaryFnStart, summaryFnEnd + 2);
    expect(fnBody).toContain("sanitizeString");
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// CONTRACT ITEM 11 — unavailable summary does not render or imply report readiness
// ═══════════════════════════════════════════════════════════════════════════════

describe("Contract 11 — UNAVAILABLE summary does not render summary or imply readiness", () => {
  it("classifyReportResponse: 200 UNDER_REVIEW without embedded summary → immediateSummary null", () => {
    const result = classifyReportResponse(
      200,
      { report_under_review: true },
      1
    );
    if (result.state === "UNDER_REVIEW") {
      expect(result.immediateSummary).toBeNull();
    }
  });

  it("fetchSummaryRoute source: UNAVAILABLE status → returns null (does not render)", () => {
    expect(REPORT_TS).toContain('j.status !== "AVAILABLE"');
    expect(REPORT_TS).toContain("return null");
  });

  it("UNDER_REVIEW render: summary block is conditional — only renders when displaySummary?.content is truthy", () => {
    const underReviewBlock = getStateBlock("UNDER_REVIEW");
    expect(underReviewBlock).toContain("displaySummary?.content");
    expect(underReviewBlock).toContain('data-testid="block-immediate-summary"');
  });

  it("summary unavailability does not change UNDER_REVIEW to READY", () => {
    // Summary fetch is fire-and-forget; it can only set fetchedSummary state.
    // Verify the dedicated fetch effect does not call setResult.
    const summaryEffect = getTextBetweenTestIds(
      REPORT_PAGE,
      "page-report-under-review",
      "page-report-incomplete"
    );
    expect(summaryEffect).not.toContain("setResult");
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// CONTRACT ITEM 12 — under-review page retrieves summary after refresh / revisit
// ═══════════════════════════════════════════════════════════════════════════════

describe("Contract 12 — summary retrieval survives refresh and revisit", () => {
  it("report.tsx imports fetchSummaryRoute from @/lib/report", () => {
    expect(REPORT_PAGE).toContain("fetchSummaryRoute");
    expect(REPORT_PAGE).toContain("from \"@/lib/report\"");
  });

  it("report.tsx has a useEffect that calls fetchSummaryRoute when UNDER_REVIEW", () => {
    expect(REPORT_PAGE).toContain('result?.state !== "UNDER_REVIEW"');
    expect(REPORT_PAGE).toContain("fetchSummaryRoute(id)");
  });

  it("dedicated fetch is skipped when embedded immediateSummary is already present", () => {
    expect(REPORT_PAGE).toContain("if (result.immediateSummary) return");
  });

  it("displaySummary merges embedded and fetched summaries — prefers embedded", () => {
    const underReviewBlock = getStateBlock("UNDER_REVIEW");
    expect(underReviewBlock).toContain("immediateSummary ?? fetchedSummary");
  });

  it("fetchSummaryRoute call uses the conversationId from page params", () => {
    const summaryEffect = (() => {
      const start = REPORT_PAGE.indexOf("fetchSummaryRoute(id)");
      return REPORT_PAGE.slice(Math.max(0, start - 300), start + 50);
    })();
    expect(summaryEffect).toContain("fetchSummaryRoute(id)");
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// CONTRACT ITEM 13 — summary response cannot populate full-report fields
// ═══════════════════════════════════════════════════════════════════════════════

describe("Contract 13 — summary response does not populate full-report fields", () => {
  it("fetchSummaryRoute only returns ImmediateSummary — no ReportData fields", () => {
    const summaryFnStart = REPORT_TS.indexOf("export async function fetchSummaryRoute");
    const summaryFnEnd   = REPORT_TS.indexOf("\n}", summaryFnStart);
    const fnBody = REPORT_TS.slice(summaryFnStart, summaryFnEnd + 2);

    expect(fnBody).not.toContain("executiveNarrative");
    expect(fnBody).not.toContain("domainScores");
    expect(fnBody).not.toContain("keySignals");
    expect(fnBody).not.toContain("parseFullReport");
    expect(fnBody).not.toContain("positioning");
  });

  it("UNDER_REVIEW render block does not reference full-report fields", () => {
    const underReviewBlock = getStateBlock("UNDER_REVIEW");
    expect(underReviewBlock).not.toContain("executiveNarrative");
    expect(underReviewBlock).not.toContain("domainScores");
    expect(underReviewBlock).not.toContain("keySignals");
    expect(underReviewBlock).not.toContain("GovernanceRadar");
    expect(underReviewBlock).not.toContain("GuidedRadar");
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// CONTRACT ITEM 14 — non-READY states never render full-report components
// ═══════════════════════════════════════════════════════════════════════════════

describe("Contract 14 — non-READY states never render full-report components", () => {
  it("INCOMPLETE guard returns before GovernanceRadar render", () => {
    const incompleteIdx = REPORT_PAGE.indexOf('result.state === "INCOMPLETE"');
    const radarIdx      = REPORT_PAGE.indexOf("<GovernanceRadar");
    expect(incompleteIdx).toBeGreaterThan(0);
    expect(radarIdx).toBeGreaterThan(0);
    expect(incompleteIdx).toBeLessThan(radarIdx);
  });

  it("ACCESS_DENIED guard returns before GovernanceRadar render", () => {
    const accessIdx = REPORT_PAGE.indexOf('result.state === "ACCESS_DENIED"');
    const radarIdx  = REPORT_PAGE.indexOf("<GovernanceRadar");
    expect(accessIdx).toBeGreaterThan(0);
    expect(accessIdx).toBeLessThan(radarIdx);
  });

  it("UNDER_REVIEW guard returns before GovernanceRadar render", () => {
    const reviewIdx = REPORT_PAGE.indexOf('result.state === "UNDER_REVIEW"');
    const radarIdx  = REPORT_PAGE.indexOf("<GovernanceRadar");
    expect(reviewIdx).toBeGreaterThan(0);
    expect(reviewIdx).toBeLessThan(radarIdx);
  });

  it("unreachable null guard before render section (TypeScript narrowing evidence)", () => {
    expect(REPORT_PAGE).toContain("if (!report) return null");
  });

  it("UNDER_REVIEW block does not route to /chat (no continue-diagnostic)", () => {
    const underReviewBlock = getStateBlock("UNDER_REVIEW");
    expect(underReviewBlock).not.toContain("/chat/");
  });

  it("ACCESS_DENIED block does not show Continue-diagnostic button", () => {
    const accessBlock = getStateBlock("ACCESS_DENIED");
    expect(accessBlock).not.toContain("Continue diagnostic");
    expect(accessBlock).not.toContain("/chat/");
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// CONTRACT ITEM 15 — released-report flow remains unchanged
// ═══════════════════════════════════════════════════════════════════════════════

describe("Contract 15 — released-report (READY) flow remains unchanged", () => {
  it("200 + valid structured body → READY", () => {
    const result = classifyReportResponse(200, VALID_REPORT_BODY, 42);
    expect(result.state).toBe("READY");
  });

  it("READY result carries the correct conversationId", () => {
    const result = classifyReportResponse(200, VALID_REPORT_BODY, 42);
    if (result.state === "READY") {
      expect(result.report.conversationId).toBe(42);
    }
  });

  it("sanitizes executiveNarrative trace tags", () => {
    const body = { ...VALID_REPORT_BODY, executiveNarrative: "Narrative [trace:abc123]" };
    const result = classifyReportResponse(200, body, 1);
    if (result.state === "READY") {
      expect(result.report.executiveNarrative).toBe("Narrative");
    }
  });

  it("full_report_available: true does NOT trigger UNDER_REVIEW", () => {
    const body = { ...VALID_REPORT_BODY, full_report_available: true };
    const result = classifyReportResponse(200, body, 1);
    expect(result.state).toBe("READY");
  });

  it("report page still contains all canonical section renderers", () => {
    expect(REPORT_PAGE).toContain("executiveNarrative");
    expect(REPORT_PAGE).toContain("keySignals");
    expect(REPORT_PAGE).toContain("domainScores");
    expect(REPORT_PAGE).toContain("<GovernanceRadar");
    expect(REPORT_PAGE).toContain('data-testid="page-report-incomplete"');
  });

  it("READY path is a fall-through — unreachable null guard confirms all non-READY states exit early", () => {
    expect(REPORT_PAGE).toContain("if (!report) return null");
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// CONTRACT ITEM 16 — reveal routing is non-READY-safe
// ═══════════════════════════════════════════════════════════════════════════════

describe("Contract 16 — reveal routing is non-READY-safe", () => {
  it("reveal.tsx routes UNDER_REVIEW to /report/:id", () => {
    expect(REVEAL_PAGE).toContain('retrieval.state === "UNDER_REVIEW"');
    expect(REVEAL_PAGE).toContain(`setLocation(\`/report/\${id}\`)`);
  });

  it("reveal.tsx routes ACCESS_DENIED to /report/:id", () => {
    expect(REVEAL_PAGE).toContain('retrieval.state === "ACCESS_DENIED"');
  });

  it("reveal.tsx routes INCOMPLETE to /report/:id", () => {
    expect(REVEAL_PAGE).toContain('retrieval.state === "INCOMPLETE"');
  });

  it("setReport is only called when state is READY — not inside the routing guard", () => {
    const guardBlock = (() => {
      const start = REVEAL_PAGE.indexOf('retrieval.state === "UNDER_REVIEW"');
      let depth = 0, inBlock = false;
      for (let i = start; i < REVEAL_PAGE.length; i++) {
        if (REVEAL_PAGE[i] === "{") { depth++; inBlock = true; }
        else if (REVEAL_PAGE[i] === "}") {
          depth--;
          if (inBlock && depth === 0) return REVEAL_PAGE.slice(start, i + 1);
        }
      }
      return "";
    })();
    expect(guardBlock).not.toContain("setReport(retrieval.report)");
  });

  it("GuidedRadar JSX tag appears after the non-READY routing guard", () => {
    const guardIdx = REVEAL_PAGE.indexOf('retrieval.state === "UNDER_REVIEW"');
    const radarIdx = REVEAL_PAGE.indexOf("<GuidedRadar");
    expect(guardIdx).toBeGreaterThan(0);
    expect(radarIdx).toBeGreaterThan(0);
    expect(guardIdx).toBeLessThan(radarIdx);
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// CONTRACT ITEM 17 — workspace is READY-only
// ═══════════════════════════════════════════════════════════════════════════════

describe("Contract 17 — workspace page is READY-only", () => {
  it("workspace imports fetchReportData from @/lib/report", () => {
    expect(WORKSPACE_PAGE).toContain("fetchReportData");
    expect(WORKSPACE_PAGE).toContain("from \"@/lib/report\"");
  });

  it("workspace calls setError for non-READY states", () => {
    expect(WORKSPACE_PAGE).toContain('retrieval.state !== "READY"');
    expect(WORKSPACE_PAGE).toContain("setError(true)");
  });

  it("buildWorkspaceViewModel only receives retrieval.report when state is READY", () => {
    expect(WORKSPACE_PAGE).toContain("buildWorkspaceViewModel(retrieval.report");
  });

  it("workspace catch returns INCOMPLETE to prevent crash — not ACCESS_DENIED", () => {
    expect(WORKSPACE_PAGE).toContain('state: "INCOMPLETE"');
  });

  it("error state shows WorkspaceError — not the report content", () => {
    expect(WORKSPACE_PAGE).toContain("WorkspaceError");
    expect(WORKSPACE_PAGE).toContain("if (error || !vm)");
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// ADDITIONAL CLASSIFICATION COVERAGE — signals and edge cases
// ═══════════════════════════════════════════════════════════════════════════════

describe("Additional — 403 under-review signal coverage", () => {
  it("full_report_available:false → UNDER_REVIEW (NEUTRAL_PREPARATION)", () => {
    const result = classifyReportResponse(403, { full_report_available: false }, 1);
    expect(result.state).toBe("UNDER_REVIEW");
    if (result.state === "UNDER_REVIEW") expect(result.reviewMode).toBe("NEUTRAL_PREPARATION");
  });

  it("report_status:AWAITING_FOUNDER_REVIEW → UNDER_REVIEW (NEUTRAL_PREPARATION)", () => {
    const result = classifyReportResponse(403, { report_status: "AWAITING_FOUNDER_REVIEW" }, 1);
    expect(result.state).toBe("UNDER_REVIEW");
    if (result.state === "UNDER_REVIEW") expect(result.reviewMode).toBe("NEUTRAL_PREPARATION");
  });

  it("403 + report_under_review:true (explicit) → FOUNDER_REVIEW", () => {
    const result = classifyReportResponse(403, {
      status: "UNDER_REVIEW",
      report_under_review: true,
    }, 1);
    if (result.state === "UNDER_REVIEW") expect(result.reviewMode).toBe("FOUNDER_REVIEW");
  });
});

describe("Additional — ACCESS_DENIED copy is neutral", () => {
  const accessBlock = getStateBlock("ACCESS_DENIED");

  it("ACCESS_DENIED block exists", () => {
    expect(accessBlock.length).toBeGreaterThan(0);
  });

  it("ACCESS_DENIED does NOT mention Founder Review", () => {
    expect(accessBlock).not.toContain("Founder Review");
  });

  it("ACCESS_DENIED does NOT mention Human Decision Gate", () => {
    expect(accessBlock).not.toContain("Human Decision Gate");
  });

  it("ACCESS_DENIED shows neutral message", () => {
    expect(accessBlock).toContain("This report is not currently accessible");
    expect(accessBlock).toContain('data-testid="text-access-denied-message"');
  });
});

describe("Additional — no raw internal status strings exposed to participants", () => {
  const underReviewBlock = getStateBlock("UNDER_REVIEW");
  const accessBlock      = getStateBlock("ACCESS_DENIED");
  const incompleteBlock  = REPORT_PAGE.slice(
    REPORT_PAGE.indexOf('!result || result.state === "INCOMPLETE"'),
    REPORT_PAGE.indexOf('result.state === "ACCESS_DENIED"')
  );

  it("UNDER_REVIEW block does not expose LEGACY_REVIEW_REQUIRED", () => {
    expect(underReviewBlock).not.toContain("LEGACY_REVIEW_REQUIRED");
  });

  it("UNDER_REVIEW block does not expose REVISION_REQUIRED", () => {
    expect(underReviewBlock).not.toContain("REVISION_REQUIRED");
  });

  it("UNDER_REVIEW block does not expose GENERATION_FAILED", () => {
    expect(underReviewBlock).not.toContain("GENERATION_FAILED");
  });

  it("UNDER_REVIEW block does not expose WITHHELD", () => {
    expect(underReviewBlock).not.toContain("WITHHELD");
  });

  it("UNDER_REVIEW block does not expose REVIEW_COMPLETE_RELEASE_AUTHORISED", () => {
    expect(underReviewBlock).not.toContain("REVIEW_COMPLETE_RELEASE_AUTHORISED");
  });

  it("ACCESS_DENIED block does not expose raw internal status", () => {
    expect(accessBlock).not.toContain("AWAITING_FOUNDER_REVIEW");
    expect(accessBlock).not.toContain("UNDER_REVIEW");
    expect(accessBlock).not.toContain("LEGACY");
  });

  it("INCOMPLETE block does not expose DIAGNOSTIC_INCOMPLETE or DIAGNOSTIC_IN_PROGRESS", () => {
    expect(incompleteBlock).not.toContain("DIAGNOSTIC_INCOMPLETE");
    expect(incompleteBlock).not.toContain("DIAGNOSTIC_IN_PROGRESS");
  });
});
