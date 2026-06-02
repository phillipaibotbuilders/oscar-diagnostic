---
name: OSCAR paywall / paidUnlocked boundary
description: Where payment-gating lives (Vortex, not OSCAR UI) and the paidUnlocked-vs-paymentStatus desync that causes "PAID but locked" reports.
---

# OSCAR UI has NO client-side payment gating
The OSCAR UI repo references `paidUnlocked` / `paymentStatus` / `402` **nowhere** — confirmed by repo grep and by 0 occurrences in the production bundle.
- `analysis.tsx` is a pure timed animation that always auto-forwards to `/reveal/:id` (no data fetch, no gate).
- `reveal.tsx` and `report.tsx` both get content via `fetchReportData(id)` in `client/src/lib/report.ts`, which does `vortexFetch GET /api/conversations/:id/report` and only checks `status===200 && valid JSON shape`. On anything else it throws `NO_DATA`; reveal then routes to `/report/:id` incomplete state ("do not fabricate data").

**Conclusion:** any paywall / unlock behavior is **Vortex Runtime-side**, never OSCAR UI. If asked "where does paidUnlocked block the report," the answer is: not in this repo — it's a Vortex concern.

# paidUnlocked vs paymentStatus can desync
Observed on a real Vortex conversation: `paymentStatus: "PAID"` but `paidUnlocked: false` simultaneously. The two fields are **not auto-synced** by Vortex. This is the likely root cause of "buyer paid but report stays locked" — Vortex report-unlock keys off `paidUnlocked`, which is not being set true when payment completes.
**Why:** payment (Stripe/Manus) sets `paymentStatus`; a separate Vortex step must flip `paidUnlocked`. If that step doesn't run, PAID buyers stay locked.
**How to apply:** when a paid buyer can't see their report, check the Vortex conversation's `paidUnlocked` flag first — do not look for a fix in the OSCAR UI. Fix belongs in Vortex (out of OSCAR-UI agent scope).

# Read-only Vortex verification technique
`VITE_OSCAR_UI_SHARED_KEY` is a **public** frontend key baked into the prod bundle (minified var), sent as header `X-OSCAR-UI-KEY`; base is `VITE_VORTEX_API_BASE_URL` (https://core-vortex-run-time.replit.app). You can replicate browser GETs for read-only verification (do not print the key value).
- `GET /api/conversations/:id` → conversation metadata incl. `isComplete`, `paidUnlocked`, `paymentStatus`, `tier`, `layer`, `onboardingStep`.
- `GET /api/conversations/:id/report` → returns **404** until the session is completed (NOT a 402); a real paywall would not look like a 404. fetchReportData turns that 404 into the incomplete-report UI state.
- Keyless request → 401 JSON if the route is registered (vs 200 SPA HTML if unregistered) — the standard route-registration probe.
