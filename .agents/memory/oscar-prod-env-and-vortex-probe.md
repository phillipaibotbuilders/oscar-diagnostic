---
name: OSCAR prod DB separation + Vortex route-existence probe
description: Production deployment uses a different DB than the workspace, and how to verify a Vortex route exists without a session/key.
---

# Production database is SEPARATE from the workspace (dev) database
- A `founder_access_token` set in the workspace DB (`system_settings`) does NOT apply to production.
- Symptom: prod `/api/internal/admin/token-info?token=<workspace-token>` and `/api/internal/founder-start` return 403 even though the same token works (or was just set) in dev.
- Dev server diag line on mismatch: `[FOUNDER_ENTRY_DIAG] ... exact_match:false ... fail_reason:'mismatch'`.
- **Why:** the autoscale deployment runs with its own DATABASE_URL. Token/state changes in the workspace do not propagate to prod.
- **How to apply:** to run a *production* controlled founder session you need a token valid in the PROD DB — minting/rotating one is a secret/state change and is out of scope for verification-only tasks. Don't assume the dev token works on prod.

# Vortex route-existence probe (keyless, no session, no payment)
- Registered Vortex API route → `HTTP 401 application/json {"error":"UNAUTHORIZED","message":"Missing or invalid X-OSCAR-UI-KEY"}` (it reached auth; a real browser sends the key).
- UNregistered path → `HTTP 200 text/html` SPA index fallback (same as a deliberately bogus control route).
- **Why:** lets you prove a completion/route fix points at a real Vortex route vs a SPA-fallback 404 without needing the UI key, a token, or a live session.
- **How to apply:** `curl -X POST <vortex>/<path>/complete` with a bogus id and NO key; 401-JSON = real route, 200-HTML = not a route. The corrected completion route is `/api/oscar/diagnostic/:id/complete`; the broken old one was `/api/conversations/:id/complete` (SPA-200).
