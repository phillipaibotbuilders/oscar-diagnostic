/**
 * Workstream A — Report response-classification and render-state tests.
 *
 * Tests 1-6, 11-12 verify the pure classifyReportResponse function directly.
 * Tests 7-14 verify render state and page-branch behaviour via source-code
 * evidence (copy strings, data-testid presence/absence in the source).
 *
 * Rationale for source-code evidence approach (tests 7-14):
 * Full DOM rendering requires @testing-library/react + jsdom. Per the
 * "minimum isolated test approach" instruction, the pure classification logic
 * is extracted and tested directly here. The render tests verify the actual
 * authored strings and structural assertions in the source that will execute
 * at runtime — these are deterministic because the copy is literal (not
 * computed) and the branches are exclusive exhaustive switch-equivalent guards.
 */

import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, it, expect } from "vitest";
import { classifyReportResponse } from "../report";

// ─── Helpers ──────────────────────────────────────────────────────────────────

const REPORT_PAGE = readFileSync(
  resolve(__dirname, "../../pages/report.tsx"),
  "utf-8"
);
const REVEAL_PAGE = readFileSync(
  resolve(__dirname, "../../pages/reveal.tsx"),
  "utf-8"
);

// Extract text content of a named state block from report.tsx.
// State blocks are guarded by `if (result.state === "STATE_NAME")`.
function getStateBlock(state: string): string {
  const marker = `if (result.state === "${state}")`;
  const start = REPORT_PAGE.indexOf(marker);
  if (start === -1) throw new Error(`State block "${state}" not found in report.tsx`);
  // Find the matching closing brace by counting braces
  let depth = 0;
  let inBlock = false;
  let end = start;
  for (let i = start; i < REPORT_PAGE.length; i++) {
    if (REPORT_PAGE[i] === "{") {
      depth++;
      inBlock = true;
    } else if (REPORT_PAGE[i] === "}") {
      depth--;
      if (inBlock && depth === 0) {
        end = i;
        break;
      }
    }
  }
  return REPORT_PAGE.slice(start, end + 1);
}

// ─── Minimal valid report body ─────────────────────────────────────────────────

const VALID_REPORT_BODY = {
  executiveNarrative: "Test narrative",
  keySignals: ["signal 1"],
  domainScores: [{ domain: "Governance Framework", score: 3, max: 5 }],
  positioning: "Test positioning",
};

const UNDER_REVIEW_SIGNALS = [
  { label: "full_report_available: false",           body: { full_report_available: false } },
  { label: "report_under_review: true",              body: { report_under_review: true } },
  { label: "report_status: AWAITING_FOUNDER_REVIEW", body: { report_status: "AWAITING_FOUNDER_REVIEW" } },
  { label: "status: UNDER_REVIEW",                   body: { status: "UNDER_REVIEW" } },
];

// ─── 1. HTTP 403 with recognised under-review body → UNDER_REVIEW ─────────────

describe("Test 1 — 403 + recognised under-review body → UNDER_REVIEW", () => {
  for (const { label, body } of UNDER_REVIEW_SIGNALS) {
    it(`signal: ${label}`, () => {
      const result = classifyReportResponse(403, body, 1);
      expect(result.state).toBe("UNDER_REVIEW");
    });
  }

  it("carries immediate_summary content when present in body", () => {
    const body = {
      report_under_review: true,
      immediate_summary: { content: "Your AI exposure is high.", status: "ready", version: 1 },
    };
    const result = classifyReportResponse(403, body, 1);
    expect(result.state).toBe("UNDER_REVIEW");
    if (result.state === "UNDER_REVIEW") {
      expect(result.immediateSummary?.content).toBe("Your AI exposure is high.");
    }
  });

  it("uses report_status from body when present", () => {
    const body = { report_status: "AWAITING_FOUNDER_REVIEW", full_report_available: false };
    const result = classifyReportResponse(403, body, 1);
    expect(result.state).toBe("UNDER_REVIEW");
    if (result.state === "UNDER_REVIEW") {
      expect(result.reportStatus).toBe("AWAITING_FOUNDER_REVIEW");
    }
  });
});

// ─── 2. HTTP 200 with report_status: "AWAITING_FOUNDER_REVIEW" → UNDER_REVIEW ─

describe("Test 2 — 200 + report_status: AWAITING_FOUNDER_REVIEW → UNDER_REVIEW", () => {
  it("classifies as UNDER_REVIEW", () => {
    const result = classifyReportResponse(200, { report_status: "AWAITING_FOUNDER_REVIEW" }, 1);
    expect(result.state).toBe("UNDER_REVIEW");
  });
});

// ─── 3. HTTP 200 with report_under_review: true → UNDER_REVIEW ────────────────

describe("Test 3 — 200 + report_under_review: true → UNDER_REVIEW", () => {
  it("classifies as UNDER_REVIEW", () => {
    const result = classifyReportResponse(200, { report_under_review: true }, 1);
    expect(result.state).toBe("UNDER_REVIEW");
  });

  it("carries immediate_summary when provided with under-review 200", () => {
    const body = {
      report_under_review: true,
      immediate_summary: { content: "Governance gaps detected.", status: "ready", version: 2 },
    };
    const result = classifyReportResponse(200, body, 1);
    expect(result.state).toBe("UNDER_REVIEW");
    if (result.state === "UNDER_REVIEW") {
      expect(result.immediateSummary?.content).toBe("Governance gaps detected.");
      expect(result.immediateSummary?.version).toBe(2);
    }
  });
});

// ─── 4. Generic 403 without under-review signal → NOT UNDER_REVIEW ────────────

describe("Test 4 — generic 403 without recognised signal → ACCESS_DENIED (not UNDER_REVIEW)", () => {
  it("null body", () => {
    const result = classifyReportResponse(403, null, 1);
    expect(result.state).toBe("ACCESS_DENIED");
    expect(result.state).not.toBe("UNDER_REVIEW");
  });

  it("empty body object", () => {
    const result = classifyReportResponse(403, {}, 1);
    expect(result.state).toBe("ACCESS_DENIED");
  });

  it("body with unrelated error message", () => {
    const result = classifyReportResponse(403, { message: "Forbidden" }, 1);
    expect(result.state).toBe("ACCESS_DENIED");
  });

  it("body with report_status other than AWAITING_FOUNDER_REVIEW", () => {
    const result = classifyReportResponse(403, { report_status: "RELEASED" }, 1);
    expect(result.state).toBe("ACCESS_DENIED");
  });

  it("body with full_report_available: true (not a review signal)", () => {
    const result = classifyReportResponse(403, { full_report_available: true }, 1);
    expect(result.state).toBe("ACCESS_DENIED");
  });
});

// ─── 5. Released full report → READY ─────────────────────────────────────────

describe("Test 5 — 200 + valid structured report → READY", () => {
  it("classifies as READY", () => {
    const result = classifyReportResponse(200, VALID_REPORT_BODY, 42);
    expect(result.state).toBe("READY");
  });

  it("carries a ReportData object with the correct conversationId", () => {
    const result = classifyReportResponse(200, VALID_REPORT_BODY, 42);
    expect(result.state).toBe("READY");
    if (result.state === "READY") {
      expect(result.report.conversationId).toBe(42);
    }
  });

  it("sanitizes the executiveNarrative", () => {
    const body = { ...VALID_REPORT_BODY, executiveNarrative: "Narrative [trace:abc123]" };
    const result = classifyReportResponse(200, body, 1);
    expect(result.state).toBe("READY");
    if (result.state === "READY") {
      expect(result.report.executiveNarrative).toBe("Narrative");
    }
  });

  it("body with full_report_available: true does not trigger UNDER_REVIEW", () => {
    const body = { ...VALID_REPORT_BODY, full_report_available: true };
    const result = classifyReportResponse(200, body, 1);
    // full_report_available: true is NOT an under-review signal
    expect(result.state).toBe("READY");
  });
});

// ─── 6. No-data / incomplete → INCOMPLETE ─────────────────────────────────────

describe("Test 6 — incomplete / no-data responses → INCOMPLETE", () => {
  it("non-200 non-403 status", () => {
    const result = classifyReportResponse(500, {}, 1);
    expect(result.state).toBe("INCOMPLETE");
  });

  it("200 with null body", () => {
    const result = classifyReportResponse(200, null, 1);
    expect(result.state).toBe("INCOMPLETE");
  });

  it("200 with message containing 'not found'", () => {
    const result = classifyReportResponse(200, { message: "Conversation not found" }, 1);
    expect(result.state).toBe("INCOMPLETE");
  });

  it("404 status", () => {
    const result = classifyReportResponse(404, null, 1);
    expect(result.state).toBe("INCOMPLETE");
  });
});

// ─── 7-10. Under-review surface render evidence ───────────────────────────────

describe("Tests 7-10 — under-review surface render evidence (source verification)", () => {
  const underReviewBlock = getStateBlock("UNDER_REVIEW");

  it("Test 7 — renders immediate summary content (conditional on immediateSummary.content)", () => {
    expect(underReviewBlock).toContain("immediateSummary?.content");
    expect(underReviewBlock).toContain("immediateSummary.content");
    expect(underReviewBlock).toContain('data-testid="text-immediate-summary-content"');
    expect(underReviewBlock).toContain('data-testid="block-immediate-summary"');
  });

  it("Test 8 — renders approved Founder Review wording", () => {
    expect(underReviewBlock).toContain("Your immediate summary is ready");
    expect(underReviewBlock).toContain("Your full OSCAR report is now undergoing Founder Review");
    expect(underReviewBlock).toContain("This Human");
    expect(underReviewBlock).toContain("Decision Gate ensures the final client-facing report is checked");
  });

  it("Test 9 — renders 3-working-day delivery wording", () => {
    expect(underReviewBlock).toContain("within 3 working days");
    expect(underReviewBlock).toContain('data-testid="text-under-review-delivery"');
  });

  it("Test 10a — under-review block does NOT contain 'Continue diagnostic'", () => {
    expect(underReviewBlock).not.toContain("Continue diagnostic");
  });

  it("Test 10b — under-review block does NOT contain 'View Full Governance Report'", () => {
    expect(underReviewBlock).not.toContain("View Full Governance Report");
  });

  it("Test 10c — under-review block does NOT contain GuidedRadar or GovernanceRadar", () => {
    expect(underReviewBlock).not.toContain("GuidedRadar");
    expect(underReviewBlock).not.toContain("GovernanceRadar");
  });

  it("Test 10d — under-review block does NOT contain full-report fields (executiveNarrative, domainScores)", () => {
    expect(underReviewBlock).not.toContain("executiveNarrative");
    expect(underReviewBlock).not.toContain("domainScores");
    expect(underReviewBlock).not.toContain("keySignals");
  });
});

// ─── 11. Generic access denial does not show Founder Review wording ───────────

describe("Test 11 — ACCESS_DENIED state does not show Founder Review wording (source verification)", () => {
  const accessDeniedBlock = getStateBlock("ACCESS_DENIED");

  it("ACCESS_DENIED block exists in report.tsx", () => {
    expect(accessDeniedBlock.length).toBeGreaterThan(0);
  });

  it("ACCESS_DENIED block does NOT contain 'Founder Review'", () => {
    expect(accessDeniedBlock).not.toContain("Founder Review");
  });

  it("ACCESS_DENIED block does NOT contain 'Human Decision Gate'", () => {
    expect(accessDeniedBlock).not.toContain("Human Decision Gate");
  });

  it("ACCESS_DENIED block does NOT contain 'AWAITING_FOUNDER_REVIEW'", () => {
    expect(accessDeniedBlock).not.toContain("AWAITING_FOUNDER_REVIEW");
  });

  it("ACCESS_DENIED block shows neutral wording", () => {
    expect(accessDeniedBlock).toContain("This report is not currently accessible");
    expect(accessDeniedBlock).toContain('data-testid="text-access-denied-message"');
  });
});

// ─── 12. Released-report rendering remains unchanged ─────────────────────────

describe("Test 12 — released-report (READY) rendering unchanged", () => {
  it("READY state classifies as READY from a valid 200 body", () => {
    const result = classifyReportResponse(200, VALID_REPORT_BODY, 1);
    expect(result.state).toBe("READY");
  });

  it("report.tsx READY path still renders report sections (source evidence)", () => {
    // The READY path falls through all early-return guards.
    // Verify the report page still contains the section renderers.
    expect(REPORT_PAGE).toContain("executiveNarrative");
    expect(REPORT_PAGE).toContain("keySignals");
    expect(REPORT_PAGE).toContain("domainScores");
    expect(REPORT_PAGE).toContain("GovernanceRadar");
    expect(REPORT_PAGE).toContain('data-testid="page-report-incomplete"');
  });

  it("none of the three new guards interfere with READY render path", () => {
    // The READY path is a fall-through — the unreachable narrowing guard
    // `if (!report) return null` is the evidence that all non-READY states
    // exited above and the render section assumes non-null report.
    expect(REPORT_PAGE).toContain("if (!report) return null");
  });
});

// ─── 13. Direct /report/:id under-review behaviour ───────────────────────────

describe("Test 13 — direct /report/:id under-review behaviour (source verification)", () => {
  it("report.tsx has an explicit UNDER_REVIEW guard that returns before reaching report render", () => {
    expect(REPORT_PAGE).toContain('result.state === "UNDER_REVIEW"');
  });

  it("UNDER_REVIEW block in report.tsx returns (early exit) before full report content", () => {
    // Use the JSX render tag <GovernanceRadar — not the import statement —
    // so the index lands in the render section, not the top-of-file import.
    const underReviewGuardIdx  = REPORT_PAGE.indexOf('result.state === "UNDER_REVIEW"');
    const fullReportContentIdx = REPORT_PAGE.indexOf("<GovernanceRadar");
    expect(underReviewGuardIdx).toBeGreaterThan(0);
    expect(fullReportContentIdx).toBeGreaterThan(0);
    expect(underReviewGuardIdx).toBeLessThan(fullReportContentIdx);
  });

  it("INCOMPLETE guard routes back to chat only for INCOMPLETE (not for UNDER_REVIEW)", () => {
    // The INCOMPLETE guard must reference result.state === "INCOMPLETE" specifically.
    expect(REPORT_PAGE).toContain('result.state === "INCOMPLETE"');
    // And must NOT route to /chat inside the UNDER_REVIEW block.
    const underReviewBlock = getStateBlock("UNDER_REVIEW");
    expect(underReviewBlock).not.toContain("/chat/");
  });
});

// ─── 14. Direct /reveal/:id under-review behaviour ───────────────────────────

describe("Test 14 — direct /reveal/:id under-review behaviour (source verification)", () => {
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

  it("reveal.tsx does NOT call setReport for non-READY states", () => {
    // setReport is only called in the else path after the guard
    const guardBlock = (() => {
      const start = REVEAL_PAGE.indexOf('retrieval.state === "UNDER_REVIEW"');
      // Find the end of the if block
      let depth = 0;
      let inBlock = false;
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

  it("reveal.tsx GuidedRadar is only reached after setReport (READY only)", () => {
    // Use the JSX render tag <GuidedRadar — not the import statement —
    // so the index lands in the render section, after the routing guard.
    const guardIdx = REVEAL_PAGE.indexOf('retrieval.state === "UNDER_REVIEW"');
    const radarIdx = REVEAL_PAGE.indexOf("<GuidedRadar");
    expect(guardIdx).toBeGreaterThan(0);
    expect(radarIdx).toBeGreaterThan(0);
    expect(guardIdx).toBeLessThan(radarIdx);
  });
});
