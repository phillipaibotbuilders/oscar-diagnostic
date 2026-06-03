---
name: OSCAR Vortex terminal/phase envelope
description: Vortex message-send can return a non-chat terminal control envelope; the UI must surface it, not treat it as a no-response failure.
---

# Vortex terminal diagnostic envelope

When the diagnostic message cap is reached, the Vortex message-send response
(`POST /api/conversations/:id/messages`) is NOT a normal assistant reply. It is a
control envelope: `{ status: "DIAGNOSTIC_COMPLETE", message, next: "ANALYSIS_PHASE" }`.
It carries no streamed assistant chat content.

**Rule:** the OSCAR UI SSE reader (`vortexFetchSSE`) must detect this envelope and
surface `status`/`next` to the page; it must NOT throw the empty-stream
`OSCAR_NO_RESPONSE_MESSAGE` when a terminal signal was seen, or the buyer gets a
false retry banner / silence.

**Why:** `vortexFetchSSE` historically returned only concatenated content text and
discarded the control envelope. A terminal-but-empty stream therefore either threw
no-response (retry banner) or produced silence — no completion card, input left
active inviting typing into a finished chat.

**How to apply:** terminal detection is bounded to `status=DIAGNOSTIC_COMPLETE` or
`next=ANALYSIS_PHASE` (extend the small allow-lists if Vortex adds phases). On
terminal, the chat page stops expecting a reply, hides retry/pending UI, shows a
completion card, replaces the input with a "Continue to analysis" action, and
hands off to the existing `/analysis/:id` route (Vortex has already completed the
session server-side, so no extra complete call is made).
