---
name: OSCAR Vortex stream resilience
description: How the OSCAR UI handles empty/stalled Vortex SSE replies, and why client-side retry on the send path is not safe to dedupe alone.
---

# OSCAR Vortex SSE streaming — silent-failure class and retry constraint

The OSCAR UI sends diagnostic answers to Vortex Runtime over an SSE stream. A
recurring failure class: Vortex returns HTTP 200 with `text/event-stream` but
emits **no content** (or stalls mid-stream). Treat this as a first-class error,
not a success.

**Rules now enforced in `vortexFetchSSE`:**
- A completed stream (or non-SSE 2xx) with no content throws a single sentinel
  message (`OSCAR_NO_RESPONSE_MESSAGE`), so the UI can show a dedicated retry
  state instead of a silent blank reply.
- An idle watchdog (AbortController, re-armed on each chunk) aborts a stalled
  stream rather than hanging `isPending` forever.

**Why:** Without these, a buyer mid-diagnostic sees nothing, inputs re-enable,
and every subsequent send repeats the blank cycle — a silent freeze on the live
paid path. The empty/stall ORIGINATES in Vortex (e.g. terse directive deep in a
session producing an empty completion); the silent-failure UX was the UI gap.

**How to apply / open risk:** Client-side retry re-sends the same answer text. If
the first attempt actually reached/persisted in Vortex but the client stream
timed out, retry can **duplicate a turn**. There is no safe client-only dedupe —
true fix needs **server-side idempotency** (a client-generated attempt id in the
Vortex send contract). Until Vortex supports that, keep retry copy from
promising "progress saved" and treat duplicate-turn risk as residual. The
empty-completion root cause itself must be fixed in the Vortex Runtime repo, not
here.
