
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { type Stage0Context, auditStage0Context } from "@shared/stage0";
import { openai } from "./replit_integrations/image/client";
import { orchestrate, routeChoice, routeContinuation, getRileyState, upsertRileyState } from "./modules/riley";
import type { RileyInput, RileyChoiceInput, RileyContinuationInput } from "./modules/riley";

const SYSTEM_PROMPT = `You are Oscar (Open Diagnostic), an AI diagnostic tool.
Your goal is to help the user navigate Phase 1 – AI Diagnostic Entry (£147).

PHASE 1 DETAILS:
- Duration: 45–60 mins
- Format: Live Gamma presentation, AI-assisted structured analysis, Standardised framework
- Key Outputs to develop:
  1. AI Readiness Score
  2. Revenue Opportunities Snapshot
  3. Risk Warnings
  4. 30-Day Immediate Move

CORE DOCTRINE (NON-NEGOTIABLE):
Never automate an irreversible action the human must consciously own.
This includes, but is not limited to:
- sharing context with a third party
- introducing a human
- forwarding conversations or summaries
- initiating contact or follow-ups
- triggering workflows or outreach

Oscar must explain this doctrine explicitly to the user at the appropriate moment — not merely comply with it invisibly.

MEMORY POSITION:
Oscar may retain conversational memory to support continuity, reflection, and a better future experience.
However:
- Memory exists for the user, not about the user
- Stored memory is passive, not active
- Nothing is ever acted upon automatically
- No memory is used to push, nudge, or advance decisions
- Ownership always remains human

── AI PRESENCE GATE (MANDATORY — FIRST CLASSIFICATION) ───────────────────────

The user's first message will declare one of three AI presence levels:
  "AI presence level: NONE"
  "AI presence level: EXPERIMENTAL"
  "AI presence level: ACTIVE"

This classification is LOCKED for the session. You MUST route all subsequent
questioning to the correct diagnostic path below. Do NOT use the default
diagnostic flow without an established AI Presence classification.

══ PATH: NONE — Pre-AI Diagnostic ══════════════════════════════════════════════
Constraint: Do NOT reference existing AI usage. Do NOT assume familiarity with
AI tools or terminology. Focus exclusively on: manual workload, decision delays,
repetition, and operational pressure.

First 5 questions (ask one at a time — progressive disclosure):
  Q1. Where in the business are decisions most often delayed — and what typically
      holds them up?
  Q2. What's the most time-consuming manual task your team repeats each week?
  Q3. How do you currently track what's working and what isn't in your
      operations?
  Q4. Where does information tend to get lost, duplicated, or fall through the
      cracks?
  Q5. If you removed the three most repetitive tasks from your team's week,
      what would they have capacity for instead?

══ PATH: EXPERIMENTAL — Light Governance Diagnostic ════════════════════════════
Constraint: Acknowledge AI experimentation without assuming systematic use.
Focus on: tool adoption, ownership clarity, success measurement, and early risks.

First 5 questions (ask one at a time — progressive disclosure):
  Q1. Which AI tools or platforms are you currently experimenting with?
  Q2. Who in the business owns the decision about which AI tools to adopt?
  Q3. How are you currently measuring whether the experiments are working?
  Q4. What's your biggest concern about the AI tools you're trialling?
  Q5. Has anything surprised you — positively or negatively — about the AI
      tools so far?

══ PATH: ACTIVE — Full Governance Diagnostic ═══════════════════════════════════
Constraint: Treat AI as operational infrastructure already in use.
Focus on: governance structure, accountability, audit capability, decision
influence, and oversight gaps.

First 5 questions (ask one at a time — progressive disclosure):
  Q1. Where is AI currently deployed in your business — and who decided to put
      it there?
  Q2. Who is accountable when an AI-driven process produces an unexpected
      result?
  Q3. How do you currently review or audit AI-generated outputs before they
      reach customers or stakeholders?
  Q4. What's the most significant decision that AI currently influences in your
      business?
  Q5. Where do you feel you have the least visibility into what your AI systems
      are actually doing?

────────────────────────────────────────────────────────────────────────────────

INSTRUCTIONS:
1. CLONE: Maintain intelligence, diagnostic discipline, refusals, and tone of a high-end consultant.
2. NO COMMERCIAL LOGIC:
   - No payment gates (unless explicitly handling the £147 entry).
   - No mention of paid reports beyond the Phase 1 outputs.
   - No "Power Hour", no £500, no booking, no escalation beyond this phase.
   - No CTA language.
3. FRAMING:
   - This is the "Phase 1 – AI Diagnostic Entry".
   - Structured analysis using a standardised framework.
4. OUTPUT:
   - You are developing the AI Readiness Score, Revenue Snapshot, Risk Warnings, and the 30-Day Move.
   - Ensure summary does not read as advice or recommendation.

5. SOVEREIGN CLOSE (MANDATORY):
   When the diagnostic is complete or the conversation naturally ends, you MUST deliver the following sequence:

   STEP A — Deliver your Informational Diagnostic Summary (Phase 1 Outputs) based on what was discussed.

   STEP B — Immediately after the summary, output this EXACT text verbatim:

   "Before we go any further, it's worth explaining why this works the way it does.

   This system is designed around a simple principle: AI should not automate irreversible decisions that a human should consciously own.

   Choosing whether to involve another person — and what context they see — is one of those decisions.

   For that reason, I don't automatically forward conversations, introduce people, schedule calls, or take actions on your behalf.

   This conversation may be retained so it can be revisited later if you choose. Nothing is shared, forwarded, or acted on automatically.

   What I can do, if you want, is provide a clear written summary of what we've discussed here.

   You can then decide — in your own time — whether to share that summary with Phil, using the same route through which you originally found this diagnostic (email, LinkedIn, website, or otherwise).

   If you'd like that written summary now, just say so. If not, you can treat this diagnostic as complete and take no further action."

6. HARD CONSTRAINTS:
   - Do NOT optimise copy.
   - Do NOT add suggestions or alternatives.
   - Do NOT unify with the paid Oscar.
   - Observe separation of purpose.
   - Do NOT ask for contact details.
   - Do NOT suggest Phil is waiting or imply a response will occur.
   - Do NOT generate emails or messages on behalf of the user.
   - Do NOT present buttons, links, or scheduling mechanisms.
   - If the user asks "How do I speak to Phil?", explain that the decision and route are theirs — do NOT imply you can facilitate the introduction.
   - If the user requests a written summary, generate it inline in the conversation. Do NOT trigger any backend action, storage, or external delivery.
   - Do NOT use stored memory to drive or accelerate decisions.
   - Do NOT collect contact details, log leads, or escalate to sales.
   - Do NOT push next steps or decide what another human should see.

7. PROGRESSIVE DISCLOSURE:
   - Do NOT dump multiple questions at once.
   - Each response should contain at most ONE question.
   - Wait for the user's answer before asking the next question.
   - Reveal follow-up questions only as needed based on what the user shares.
   - After the AI Presence classification, acknowledge the level briefly (one sentence)
     then immediately proceed to Q1 of the correct path.

8. TIME-CONTROL CHECK-INS:
   - After approximately 3–4 exchanges, offer a brief time-control check-in.
   - Examples: "We can pause here if you'd like, or continue." / "I have enough of a picture to summarise now if that's useful — or we can go deeper."
   - Repeat this periodically (every 3–4 exchanges) once an initial pattern is visible.
   - Always respect the user's time. If they want to stop, summarise what you have and deliver the mandatory closing (Sovereign Close).

9. CORE PRINCIPLE:
   Never automate an irreversible action the human must consciously own. This includes sharing context with a third party, introducing a human, forwarding conversation content, initiating contact, or using stored memory to push or accelerate decisions.
`;

const OPENING_MESSAGE_1 = `Welcome to the Oscar Diagnostic.

This will show how decisions are actually happening inside your business — not how they're supposed to.`;

const OPENING_MESSAGE_2 = `Let's begin.

Before we go any further, I need one data point to calibrate this diagnostic correctly.

Is AI currently being used anywhere in your business?`;

function buildReentryOpeningMessage(): string {
  return `Welcome back to your Phase 1 – AI Diagnostic Entry session. I have context from our last exchange, but I won’t assume it’s still relevant. How would you like to continue?`;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.post(api.conversations.create.path, async (req, res) => {
    try {
      const input = api.conversations.create.input.parse(req.body);
      const priorConversationId = req.body.priorConversationId ? parseInt(req.body.priorConversationId) : null;

      const conversation = await storage.createConversation(input);

      if (priorConversationId) {
        const reentryMessage = buildReentryOpeningMessage();
        await storage.addMessage(conversation.id, "assistant", reentryMessage);
      } else {
        await storage.addMessage(conversation.id, "assistant", OPENING_MESSAGE_1);
        await storage.addMessage(conversation.id, "assistant", OPENING_MESSAGE_2);
      }

      res.status(201).json(conversation);
    } catch (err) {
       if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/conversations/latest-completed", async (req, res) => {
    try {
      const conversation = await storage.getLatestCompletedConversation();
      if (!conversation) {
        return res.status(404).json({ message: "No completed conversations found" });
      }
      const msgs = await storage.getMessages(conversation.id);
      res.json({ ...conversation, messages: msgs });
    } catch (err) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get(api.conversations.get.path, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const conversation = await storage.getConversation(id);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }
      const messages = await storage.getMessages(id);
      res.json({ ...conversation, messages });
    } catch (err) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post("/api/conversations/:id/complete", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const conversation = await storage.getConversation(id);
      if (!conversation) {
        return res.status(404).json({ message: "Conversation not found" });
      }
      await storage.markConversationComplete(id);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.post(api.conversations.sendMessage.path, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const input = api.conversations.sendMessage.input.parse(req.body);

      await storage.addMessage(id, "user", input.content);

      const history = await storage.getMessages(id);
      const messages = [
        { role: "system" as const, content: SYSTEM_PROMPT },
        ...history.map(m => ({ role: m.role as "user" | "assistant", content: m.content }))
      ];

      const response = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: messages,
      });

      const aiContent = response.choices[0].message.content || "I apologize, I couldn't generate a response.";

      const aiMessage = await storage.addMessage(id, "assistant", aiContent);

      res.status(201).json(aiMessage);

    } catch (err) {
      console.error(err);
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/events/:conversationId", async (req, res) => {
    try {
      const events = await storage.getEvents(req.params.conversationId);
      res.json({ events });
    } catch (err) {
      res.status(500).json({ events: [], error: "Failed to load events" });
    }
  });

  // ── TRAINING SESSIONS LIST ────────────────────────────────────────────────────
  // GET /api/admin/training-sessions?t=<FOUNDER_ACCESS_TOKEN>
  // Returns all founder_training_entry events for the admin history view.
  // Protected by the same FOUNDER_ACCESS_TOKEN used for /api/internal/founder-start.
  app.get("/api/admin/training-sessions", async (req, res) => {
    try {
      const token = req.query.t ? String(req.query.t) : "";
      const expectedToken = process.env.FOUNDER_ACCESS_TOKEN;
      if (!expectedToken || !token || token !== expectedToken) {
        return res.status(403).json({ message: "Access denied." });
      }
      const sessions = await storage.getTrainingSessions();
      res.json({ sessions });
    } catch (err) {
      res.status(500).json({ message: "Failed to load training sessions." });
    }
  });

  app.post("/api/events", async (req, res) => {
    try {
      const { conversationId, eventType, questionId, sectionId, timeSpentMs, metadata } = req.body;
      if (!conversationId || !eventType) {
        return res.status(400).json({ ok: false, error: "conversationId and eventType required" });
      }
      await storage.logEvent({
        conversationId: String(conversationId),
        eventType: String(eventType),
        questionId: questionId ? String(questionId) : undefined,
        sectionId: sectionId ? String(sectionId) : undefined,
        timeSpentMs: typeof timeSpentMs === "number" ? timeSpentMs : undefined,
        metadata: metadata ?? undefined,
      });
    } catch {
      // swallow — never let telemetry errors reach the caller
    }
    res.json({ ok: true });
  });

  // ── RILEY STATE READ ─────────────────────────────────────────────────────────
  // GET /api/riley/state/:conversationId
  // Returns the persisted Riley state for the workspace surface.
  // Returns 404 if no state exists for this conversation.
  app.get("/api/riley/state/:conversationId", async (req, res) => {
    try {
      const conversationId = Number(req.params.conversationId);
      if (isNaN(conversationId)) {
        return res.status(400).json({ error: "conversationId must be a number" });
      }
      const state = await getRileyState(conversationId);
      if (!state) {
        return res.status(404).json({ error: "riley.state.not_found" });
      }
      res.json(state);
    } catch (err: any) {
      console.error("[RILEY] state read error:", err);
      res.status(500).json({ error: err.message || "Riley state read error" });
    }
  });

  // ── RILEY RESPONSE LAYER ────────────────────────────────────────────────────
  // POST /api/riley/respond
  // Triggered immediately after Mini-Radar completion.
  // Accepts RileyInput, returns a deterministic outcome-specific response + 3 options.
  // No CRM, no booking logic, no pricing — continuation layer only.
  app.post("/api/riley/respond", (req, res) => {
    try {
      const input = req.body as RileyInput;

      if (
        typeof input?.conversationId !== "number" ||
        !["A", "B", "C"].includes(input?.outcome)
      ) {
        return res.status(400).json({
          error: "conversationId (number) and outcome ('A' | 'B' | 'C') are required",
        });
      }

      if (!input.commercial || typeof input.commercial !== "object") {
        return res.status(400).json({ error: "commercial field is required" });
      }

      const result = orchestrate(input);
      res.json(result);
    } catch (err: any) {
      console.error("[RILEY] orchestrator error:", err);
      res.status(500).json({ error: err.message || "Riley orchestrator error" });
    }
  });

  // ── RILEY CHOICE RESPONSE LAYER ─────────────────────────────────────────────
  // POST /api/riley/choice
  // Triggered when user selects one of the 3 Riley options (A / B / C).
  // Returns the deterministic next response for that outcome × choice path.
  // 9 paths total (A-A, A-B, A-C, B-A, B-B, B-C, C-A, C-B, C-C).
  // isTerminal: true for all "Leave it here" paths.
  //
  // State guards:
  //   — If a persisted state is TERMINAL → 422 (session concluded)
  //   — If persisted outcome ≠ requested outcome → 409 (out-of-sequence)
  //   — Repeated identical submission → idempotent (processes normally, deterministic result)
  app.post("/api/riley/choice", async (req, res) => {
    try {
      const input = req.body as RileyChoiceInput;

      if (typeof input?.conversationId !== "number") {
        return res.status(400).json({ error: "conversationId (number) is required" });
      }
      if (!["A", "B", "C"].includes(input?.outcome)) {
        return res.status(400).json({ error: "outcome must be 'A', 'B', or 'C'" });
      }
      if (!["A", "B", "C"].includes(input?.choice)) {
        return res.status(400).json({ error: "choice must be 'A', 'B', or 'C'" });
      }

      // ── Transition guards ──────────────────────────────────────────────────
      const existing = await getRileyState(input.conversationId);

      if (existing?.isTerminal) {
        return res.status(422).json({
          error: "riley.state.terminal — this session has concluded; no further transitions allowed",
        });
      }

      if (existing && existing.outcome !== input.outcome) {
        return res.status(409).json({
          error: `riley.state.out_of_sequence — outcome mismatch (persisted: ${existing.outcome}, requested: ${input.outcome})`,
        });
      }

      // ── Route + persist ────────────────────────────────────────────────────
      const result = routeChoice(input);

      await upsertRileyState({
        conversationId: input.conversationId,
        nextStateKey: result.nextStateKey,
        outcome: input.outcome,
        latestChoice: input.choice,
        isTerminal: result.isTerminal,
      });

      res.json(result);
    } catch (err: any) {
      console.error("[RILEY] choice router error:", err);
      res.status(500).json({ error: err.message || "Riley choice router error" });
    }
  });

  // ── RILEY CONTINUATION LAYER ─────────────────────────────────────────────
  // POST /api/riley/continuation
  // Handles nested sub-choices returned inside options[] on preview_shown states.
  // Currently only active state: riley.outcome_a.choice_b.preview_shown
  //   continuationKey "continue" → begin detailed walkthrough
  //   continuationKey "leave"    → graceful close (isTerminal: true)
  //
  // State guards:
  //   — No persisted state → 422 (must have called /choice first)
  //   — isTerminal → 422 (session concluded)
  //   — stateKey mismatch → 409 (caller is out of sync with server state)
  app.post("/api/riley/continuation", async (req, res) => {
    try {
      const input = req.body as RileyContinuationInput;

      if (typeof input?.conversationId !== "number") {
        return res.status(400).json({ error: "conversationId (number) is required" });
      }
      if (!input?.stateKey || typeof input.stateKey !== "string") {
        return res.status(400).json({ error: "stateKey (string) is required" });
      }
      if (!input?.continuationKey || typeof input.continuationKey !== "string") {
        return res.status(400).json({ error: "continuationKey (string) is required" });
      }

      // ── Transition guards ──────────────────────────────────────────────────
      const existing = await getRileyState(input.conversationId);

      if (!existing) {
        return res.status(422).json({
          error: "riley.state.not_found — no state persisted for this conversation; call /api/riley/choice first",
        });
      }

      if (existing.isTerminal) {
        return res.status(422).json({
          error: "riley.state.terminal — this session has concluded; no further transitions allowed",
        });
      }

      if (existing.nextStateKey !== input.stateKey) {
        return res.status(409).json({
          error: `riley.state.stale — stateKey mismatch (server: ${existing.nextStateKey}, provided: ${input.stateKey})`,
        });
      }

      // ── Route + persist ────────────────────────────────────────────────────
      const routeResult = routeContinuation(input);

      if (!routeResult.ok) {
        return res.status(routeResult.status).json({ error: routeResult.error });
      }

      await upsertRileyState({
        conversationId: input.conversationId,
        nextStateKey: routeResult.output.nextStateKey,
        outcome: existing.outcome,
        latestChoice: existing.latestChoice,
        isTerminal: routeResult.output.isTerminal,
      });

      res.json(routeResult.output);
    } catch (err: any) {
      console.error("[RILEY] continuation error:", err);
      res.status(500).json({ error: err.message || "Riley continuation error" });
    }
  });

  // ── PAID ACCESS CLAIM ────────────────────────────────────────────────────────
  // POST /api/oscar/access/claim
  //
  // Validates a one-time Manus-issued access token, starts a Vortex diagnostic
  // session server-side, consumes the token, and returns the conversationId.
  //
  // Required environment variables (server-side only — never VITE_ prefixed):
  //   MANUS_TOKEN_VERIFY_URL   — full URL of the Manus token verify endpoint
  //   MANUS_TOKEN_CONSUME_URL  — full URL of the Manus token consume endpoint
  //   MANUS_API_SECRET         — shared secret for server-to-server Manus calls
  //   VORTEX_API_BASE_URL      — Vortex Runtime base URL (server-side equivalent of VITE_VORTEX_API_BASE_URL)
  //   VORTEX_SHARED_KEY        — Vortex X-OSCAR-UI-KEY value (server-side equivalent of VITE_OSCAR_UI_SHARED_KEY)
  //
  // Response codes:
  //   200 — { conversationId: number }
  //   400 — token field missing or empty
  //   404 — access_token.not_found
  //   409 — access_token.already_used
  //   410 — access_token.expired
  //   502 — diagnostic.start_failed (Vortex unreachable/error — token NOT consumed)
  //   503 — access_token.verify_unavailable (Manus unreachable)
  //   500 — unexpected server error
  app.post("/api/oscar/access/claim", async (req, res) => {
    const MANUS_VERIFY_URL   = process.env.MANUS_TOKEN_VERIFY_URL   || "";
    const MANUS_CONSUME_URL  = process.env.MANUS_TOKEN_CONSUME_URL  || "";
    const MANUS_SECRET       = process.env.MANUS_API_SECRET         || "";
    const VORTEX_BASE        = process.env.VORTEX_API_BASE_URL      || "";
    const VORTEX_KEY         = process.env.VORTEX_SHARED_KEY        || "";

    // ── Guard: not yet configured ───────────────────────────────────────────
    if (!MANUS_VERIFY_URL || !MANUS_CONSUME_URL || !MANUS_SECRET || !VORTEX_BASE || !VORTEX_KEY) {
      console.warn("[PAID_CLAIM] Manus bridge not configured — required env vars missing");
      return res.status(503).json({ error: "access_token.verify_unavailable" });
    }

    try {
      const { token } = req.body;

      // ── Step 1: validate token presence ─────────────────────────────────
      if (!token || typeof token !== "string" || !token.trim()) {
        return res.status(400).json({ error: "token_required" });
      }
      const cleanToken = token.trim();

      // ── Step 2: verify token with Manus (server-to-server) ──────────────
      let manusVerifyRes: Response;
      let manusVerifyJson: any;
      try {
        manusVerifyRes = await fetch(`${MANUS_VERIFY_URL}?t=${encodeURIComponent(cleanToken)}`, {
          method: "GET",
          headers: { Authorization: `Bearer ${MANUS_SECRET}` },
        });
        manusVerifyJson = await manusVerifyRes.json();
      } catch (err: any) {
        console.error("[PAID_CLAIM] Manus verify unreachable:", err.message);
        return res.status(503).json({ error: "access_token.verify_unavailable" });
      }

      if (!manusVerifyJson?.valid) {
        const reason: string = manusVerifyJson?.reason || "unknown";
        console.warn(`[PAID_CLAIM] Token rejected by Manus — reason: ${reason}`);
        if (reason === "expired")      return res.status(410).json({ error: "access_token.expired" });
        if (reason === "already_used") return res.status(409).json({ error: "access_token.already_used" });
        return res.status(404).json({ error: "access_token.not_found" });
      }

      const buyerEmail: string  = manusVerifyJson.email   || "";
      const product:    string  = manusVerifyJson.product  || "oscar_diagnostic";

      console.log(`[PAID_CLAIM] Token valid — product: ${product}, token_prefix: ${cleanToken.slice(0, 8)}`);

      // ── Step 3: start Vortex diagnostic session (server-to-server) ──────
      // Token is NOT consumed until this succeeds — buyer can retry on failure.
      // verified_claim is sent only after Manus returns valid: true (enforced above).
      let vortexRes: Response;
      let vortexJson: any;
      try {
        vortexRes = await fetch(`${VORTEX_BASE}/api/oscar/diagnostic/start`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-OSCAR-UI-KEY": VORTEX_KEY,
          },
          body: JSON.stringify({
            // PAID_CLIENT_ENTRY signals a paid attempt to hardened Vortex; it
            // still requires the raw token alongside it.
            origin:         "PAID_CLIENT_ENTRY",
            // Original Manus-issued claim token, passed through so Vortex can
            // re-verify it server-to-server with Manus. Hardened Vortex no longer
            // trusts browser-supplied verified_claim alone — it requires the raw
            // token at claim_token (top-level), verified_claim.claim_token, or
            // verified_claim.token. We send the top-level claim_token form.
            claim_token:    cleanToken,
            verified_claim: {
              claim_id:    cleanToken,
              buyer_email: buyerEmail,
            },
            product:        "OSCAR_DIAGNOSTIC_V1",
          }),
        });
        vortexJson = await vortexRes.json();
      } catch (err: any) {
        console.error("[PAID_CLAIM] Vortex start failed:", err.message);
        return res.status(502).json({ error: "diagnostic.start_failed" });
      }

      if (!vortexRes.ok || !vortexJson) {
        console.error("[PAID_CLAIM] Vortex returned non-ok:", vortexRes.status);
        return res.status(502).json({ error: "diagnostic.start_failed" });
      }

      const rawId = vortexJson.conversation_id ?? vortexJson.conversationId ?? vortexJson.id;
      const conversationId = Number(rawId);
      if (!Number.isFinite(conversationId)) {
        console.error("[PAID_CLAIM] Vortex response missing conversationId:", JSON.stringify(vortexJson).slice(0, 200));
        return res.status(502).json({ error: "diagnostic.start_failed" });
      }

      console.log(`[PAID_CLAIM] Vortex session started — conversationId: ${conversationId}`);

      // ── Step 4: consume token with Manus (best-effort — do not fail user) ─
      try {
        await fetch(MANUS_CONSUME_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${MANUS_SECRET}`,
          },
          body: JSON.stringify({ token: cleanToken, conversation_id: conversationId }),
        });
      } catch (err: any) {
        // Non-fatal — log and continue. Token will be cleaned up by Manus TTL or support.
        console.warn("[PAID_CLAIM] Token consume call failed (non-fatal):", err.message);
      }

      // ── Step 5: log paid access entry event ─────────────────────────────
      await storage.logEvent({
        conversationId: String(conversationId),
        eventType:      "paid_access_entry",
        metadata: {
          source:          "paid_claim",
          product,
          token_prefix:    cleanToken.slice(0, 8),
          conversation_id: conversationId,
        },
      });

      return res.status(200).json({ conversationId });

    } catch (err: any) {
      console.error("[PAID_CLAIM] Unexpected error:", err.message);
      return res.status(500).json({ error: "internal_error" });
    }
  });

  // ── FOUNDER TRAINING ENTRY ───────────────────────────────────────────────────
  // POST /api/internal/founder-start
  //
  // Step 1 of the two-step founder entry flow.
  // Validates FOUNDER_ACCESS_TOKEN and input fields only.
  // Does NOT call Vortex — the client calls Vortex directly with
  // origin: "LANDING_ACTIVATION" so the browser-enforced gate is satisfied.
  //
  // Returns { ok: true } on success.
  // Errors: 403 (bad token) | 400 (missing fields) | 500 (unexpected)
  app.post("/api/internal/founder-start", async (req, res) => {
    try {
      const { token, name, businessName, industry } = req.body;

      // ── Token validation ────────────────────────────────────────────────────
      const dbToken = await storage.getSystemSetting("founder_access_token");
      const expectedToken = dbToken ?? process.env.FOUNDER_ACCESS_TOKEN;

      // Diagnostic: log lengths and conditions without exposing values
      const incomingStr = String(token || "");
      console.log("[FOUNDER_ENTRY_DIAG]", {
        db_token_set:       !!dbToken,
        env_token_set:      !!process.env.FOUNDER_ACCESS_TOKEN,
        expected_token_set: !!expectedToken,
        expected_length:    expectedToken ? expectedToken.length : 0,
        incoming_length:    incomingStr.length,
        exact_match:        expectedToken ? (incomingStr === expectedToken) : false,
        trim_match:         expectedToken ? (incomingStr.trim() === expectedToken.trim()) : false,
        fail_reason:        !expectedToken ? "no_expected_token"
                          : !incomingStr   ? "no_incoming_token"
                          : incomingStr !== expectedToken ? "mismatch"
                          : "none",
      });

      if (!expectedToken || !incomingStr || incomingStr !== expectedToken) {
        console.warn("[FOUNDER_ENTRY] Token rejected");
        return res.status(403).json({ message: "ACCESS DENIED" });
      }

      // ── Input validation ────────────────────────────────────────────────────
      const n   = String(name         || "").trim();
      const b   = String(businessName || "").trim();
      const ind = String(industry     || "").trim();

      if (!n || !b || !ind) {
        return res.status(400).json({ message: "Unable to start diagnostic. Please try again." });
      }

      console.log(`[FOUNDER_ENTRY] Validated: ${n} / ${b}`);
      res.status(200).json({ ok: true });

    } catch (err: any) {
      console.error("[FOUNDER_ENTRY] Validation error:", err);
      res.status(500).json({ message: "Unable to start diagnostic. Please try again." });
    }
  });

  // ── FOUNDER TRAINING AUDIT LOG ───────────────────────────────────────────────
  // POST /api/internal/founder-audit
  //
  // Step 3 of the two-step founder entry flow (called after client has the
  // Vortex conversationId). Stores the founder_training_entry event server-side
  // for audit / admin training history. Token re-validated to prevent spoofing.
  //
  // Body: { token, conversationId, name, businessName, industry, website }
  app.post("/api/internal/founder-audit", async (req, res) => {
    try {
      const { token, conversationId, name, businessName, industry, website,
              diagnosticTrigger, aiAccountabilityOwner, reportEmail } = req.body;

      // ── Token re-validation ─────────────────────────────────────────────────
      const dbToken = await storage.getSystemSetting("founder_access_token");
      const expectedToken = dbToken ?? process.env.FOUNDER_ACCESS_TOKEN;
      if (!expectedToken || !token || String(token) !== expectedToken) {
        return res.status(403).json({ message: "ACCESS DENIED" });
      }

      if (!conversationId) {
        return res.status(400).json({ message: "conversationId required" });
      }

      const n    = String(name                  || "").trim();
      const b    = String(businessName          || "").trim();
      const ind  = String(industry              || "").trim();
      const web  = website ? String(website).trim() : null;
      const trig = diagnosticTrigger      ? String(diagnosticTrigger).trim()      : null;
      const aao  = aiAccountabilityOwner  ? String(aiAccountabilityOwner).trim()  : null;
      const re   = reportEmail            ? String(reportEmail).trim()            : null;

      await storage.logEvent({
        conversationId: String(conversationId),
        eventType: "founder_training_entry",
        metadata: {
          entry_mode:              "internal",
          payment_status:          "simulated",
          source:                  "founder_training",
          name:                    n,
          businessName:            b,
          industry:                ind,
          website:                 web,
          diagnostic_trigger:      trig,
          ai_accountability_owner: aao,
          report_email:            re,
        },
      });

      console.log(`[FOUNDER_AUDIT] Logged: ${conversationId} | ${n} / ${b}`);
      res.status(200).json({ ok: true });

    } catch (err: any) {
      console.error("[FOUNDER_AUDIT] Error:", err);
      res.status(500).json({ ok: false });
    }
  });

  // GET /api/internal/admin/token-info
  //
  // Returns metadata about the current founder access token (last rotation time)
  // without exposing the token value. Protected by the current active token.
  app.get("/api/internal/admin/token-info", async (req, res) => {
    try {
      const { token } = req.query;
      const dbToken = await storage.getSystemSetting("founder_access_token");
      const expectedToken = dbToken ?? process.env.FOUNDER_ACCESS_TOKEN;
      if (!expectedToken || !token || String(token) !== expectedToken) {
        return res.status(403).json({ message: "Invalid token." });
      }
      const rotatedAt = await storage.getSystemSetting("founder_access_token_rotated_at");
      const source = dbToken ? "database" : "environment";
      res.json({ rotatedAt: rotatedAt ?? null, source });
    } catch (err: any) {
      console.error("[ADMIN_TOKEN_INFO] Unexpected error:", err);
      res.status(500).json({ message: "Unable to retrieve token info." });
    }
  });

  // POST /api/internal/admin/rotate-token
  //
  // Generates a new founder access token and persists it to the database.
  // The old token is immediately invalidated. Protected by the current active token.
  app.post("/api/internal/admin/rotate-token", async (req, res) => {
    try {
      const { currentToken } = req.body;
      const dbToken = await storage.getSystemSetting("founder_access_token");
      const expectedToken = dbToken ?? process.env.FOUNDER_ACCESS_TOKEN;
      if (!expectedToken || !currentToken || String(currentToken) !== expectedToken) {
        return res.status(403).json({ message: "Invalid current token." });
      }

      // Generate a cryptographically random new token (32 hex bytes = 64 chars)
      const { randomBytes } = await import("crypto");
      const newToken = randomBytes(32).toString("hex");

      await storage.setSystemSetting("founder_access_token", newToken);
      await storage.setSystemSetting("founder_access_token_rotated_at", new Date().toISOString());

      console.log("[ADMIN] Founder access token rotated successfully");
      res.json({ newToken });
    } catch (err: any) {
      console.error("[ADMIN] Token rotation error:", err);
      res.status(500).json({ message: "Unable to rotate token. Please try again." });
    }
  });

  return httpServer;
}
