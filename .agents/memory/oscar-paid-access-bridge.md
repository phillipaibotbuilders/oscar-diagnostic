---
name: OSCAR paid-access bridge config
description: Diagnostic signatures for the Manus→OSCAR→Vortex claim bridge config failures (server-side secrets)
---

# OSCAR paid-access claim bridge — config failure signatures

The claim handler (`POST /api/oscar/access/claim`) chain is: Manus verify → Vortex
session start → Manus consume → access. All five server-side secrets must be the
raw value only. Three distinct config-entry failures were seen and each maps to a
specific log/HTTP signature:

- **`503 access_token.verify_unavailable` + log `Failed to parse URL from <KEY> https://...`**
  → the secret's VALUE has the variable NAME (plus a space) prepended. Caused by
  pasting a whole `KEY value` line into the value field. Fix: re-enter value only.
- **`503` + log `Manus bridge not configured — required env vars missing`**
  → one or more of the 5 vars is absent from the store. Note: re-entering secrets
  can silently drop some keys — always re-confirm presence with viewEnvVars after.
- **`502 diagnostic.start_failed` + log `Vortex start failed: Unexpected token '<', "<!DOCTYPE"... is not valid JSON`**
  → `VORTEX_API_BASE_URL` points at a SPA app domain (e.g. the OSCAR UI
  `oscar-diagnostic.replit.app`) instead of the Vortex Runtime
  (`core-vortex-run-time.replit.app`). The POST hits the SPA fallback and gets
  index.html. **Why:** server posts to `<VORTEX_API_BASE_URL>/api/oscar/diagnostic/start`;
  must equal the same host as the frontend's `VITE_VORTEX_API_BASE_URL`.

**How to apply / safe verification without printing secrets:**
- Confirm presence with `viewEnvVars({type:"secret", keys:[...]})` (existence only).
- Confirm URL parse + host/path with a `node -e 'new URL(process.env.X)'` one-liner
  that prints host/path only.
- Token is consumed ONLY after a successful Vortex start. So a failing verify/start
  leaves the token valid — safe to retry. Confirm consume worked by re-submitting
  the SAME token once: `409 already_used` = consume succeeded; a second `200` would
  mean silent consume failure.
- Replit Secrets are global (shared dev+prod), but the running processes still need
  restart (dev) / redeploy (prod) to pick up new values.

## Vortex entitlement contract — raw claim_token must be passed through

Hardened Vortex `POST /api/oscar/diagnostic/start` no longer trusts a
browser/UI-supplied `verified_claim` alone for paid classification. It looks for the
raw Manus claim token in one of: `claim_token` (top-level), `verified_claim.claim_token`,
or `verified_claim.token`. Sending only `verified_claim.claim_id` (an arbitrary
metadata field, NOT one of the accepted names) means the token never arrives in a
recognised slot → the session lands `accessSource=UNKNOWN paymentStatus=UNPAID
paidUnlocked=false` even though Manus verify succeeded UI-side.
**Why:** Vortex re-verifies the raw token server-to-server with Manus itself; it won't
accept the UI's word that the claim is valid. **How to apply:** the OSCAR UI claim
route (`/api/oscar/access/claim`) must set `origin: "PAID_CLIENT_ENTRY"` AND include
the original token as top-level `claim_token` in the Vortex start payload
(verified_claim can stay as supplementary metadata). `origin: "PAID_CLIENT_ENTRY"`
signals a paid attempt but still requires the token. Manus consume happens AFTER a
successful Vortex start (no ordering conflict with Vortex verify). Never log the full
token — prefix only.
