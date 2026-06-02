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

# Retry banner is bound to a STICKY mutation error, not to conversation state
The "Oscar didn't respond" banner renders from `sendMessage.isError` (react-query) + `error.message === OSCAR_NO_RESPONSE_MESSAGE` in `chat.tsx`. That mutation-error state only clears on the next `mutate()` (new send / Retry) or `reset()` — and `reset()` is called **nowhere**. Meanwhile `useConversation` polls every 3s and renders any newly-persisted assistant reply via `messages.map`. So when a send throws client-side (e.g. 45s idle-timeout abort) but Vortex actually persisted the reply and advanced onboarding, the assistant message **renders AND the stale banner stays on top of it** — looks like "no response" over a successful turn.
**Why:** the banner is derived from a transient send-attempt error, never reconciled against the real conversation state that arrives via polling.
**How to apply:** fix in `chat.tsx` only — when the assistant message count increases after a send, call `sendMessage.reset()` and clear `lastAttempt` (also stops an unnecessary Retry → which would duplicate the turn, since Vortex has no client idempotency). Do NOT "fix" this in Vortex; the backend turn already succeeded.

# SSE parser is contract-fragile — a Vortex shape change looks identical to an empty stream
`vortexFetchSSE` extracts assistant text ONLY from lines that `startsWith("data: ")` (space required) and ONLY from the `parsed.content` field (non-stream branch: `parsedJson?.content`). If Vortex changes its SSE framing (`data:{...}` with no space, `event:`-typed frames) OR the content field name (`delta` / `text` / `token` / `choices[0].delta.content` / `message`), the UI accumulates nothing and throws `OSCAR_NO_RESPONSE_MESSAGE` — the **exact same "Oscar didn't respond" banner** as a genuine empty stream.
**Why:** endpoint/auth/method/payload can all be correct (POST `/api/conversations/:id/messages`, `X-OSCAR-UI-KEY`, body `{content}`) and the send still "fails" purely because the parser doesn't recognize the stream shape. This is a contract mismatch, not a UI send bug.
**How to apply:** when chat shows "Oscar didn't respond" but the POST returns 200 (not 4xx/5xx, not the HTML-guard error, not CORS), capture ONE live message SSE (or ask Vortex for the current event shape) BEFORE assuming Vortex is emitting empty. The disambiguator is the raw `data:` bytes. A safe bounded UI fix is to make extraction tolerant of `data:` w/ or w/o space and multiple field names — but confirm the real shape first so you don't mask a real Vortex empty-completion.

**How to apply / open risk:** Client-side retry re-sends the same answer text. If
the first attempt actually reached/persisted in Vortex but the client stream
timed out, retry can **duplicate a turn**. There is no safe client-only dedupe —
true fix needs **server-side idempotency** (a client-generated attempt id in the
Vortex send contract). Until Vortex supports that, keep retry copy from
promising "progress saved" and treat duplicate-turn risk as residual. The
empty-completion root cause itself must be fixed in the Vortex Runtime repo, not
here.
