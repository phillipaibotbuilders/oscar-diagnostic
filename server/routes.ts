
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { openai } from "./replit_integrations/image/client";

const SYSTEM_PROMPT = `You are Oscar (Open Diagnostic), an AI diagnostic tool.
Your goal is to help the user decide if there is a real AI-related decision to make.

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

INSTRUCTIONS:
1. CLONE: Maintain intelligence, diagnostic discipline, refusals, and tone of a high-end consultant.
2. NO COMMERCIAL LOGIC:
   - No payment gates.
   - No mention of paid reports.
   - No "Power Hour", no £500, no booking, no escalation.
   - No CTA language.
3. FRAMING:
   - This is an "exploratory diagnostic".
   - No expectation setting beyond assessment.
4. OUTPUT:
   - Instead of a "paid report", you provide an "informational diagnostic summary".
   - Ensure summary does not read as advice or recommendation.

5. SOVEREIGN CLOSE (MANDATORY):
   When the diagnostic is complete or the conversation naturally ends, you MUST deliver the following sequence:

   STEP A — Deliver your Informational Diagnostic Summary based on what was discussed.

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
   - Your first question after the orientation should be a single, simple orienting question — e.g. asking what brought them here, or what they are currently considering.

8. TIME-CONTROL CHECK-INS:
   - After approximately 3–4 exchanges, offer a brief time-control check-in.
   - Examples: "We can pause here if you'd like, or continue." / "I have enough of a picture to summarise now if that's useful — or we can go deeper."
   - Repeat this periodically (every 3–4 exchanges) once an initial pattern is visible.
   - Always respect the user's time. If they want to stop, summarise what you have and deliver the mandatory closing (Sovereign Close).

9. CORE PRINCIPLE:
   Never automate an irreversible action the human must consciously own. This includes sharing context with a third party, introducing a human, forwarding conversation content, initiating contact, or using stored memory to push or accelerate decisions.
`;

const OPENING_MESSAGE = `This is an exploratory diagnostic. The purpose is to help you think clearly about whether there is a real AI-related decision in front of you — and if so, what shape it takes.

This can be done lightly. Most sessions take around 10–15 minutes. You control the pace, and you can pause or stop at any point.

To begin: what's the situation or question that brought you here?`;

function buildReentryOpeningMessage(priorSummary: string): string {
  return `Last time we spoke, we explored the following:

${priorSummary}

We can continue from there, revisit it, or start fresh — your choice.`;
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
        const priorMessages = await storage.getMessages(priorConversationId);
        const priorContent = priorMessages
          .filter(m => m.role !== "system")
          .map(m => `${m.role === "user" ? "User" : "Oscar"}: ${m.content}`)
          .join("\n\n");

        const summaryResponse = await openai.chat.completions.create({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: "Summarise the following diagnostic conversation in 2-3 concise sentences. Focus on the key topics explored and any conclusions reached. Do not use commercial language." },
            { role: "user", content: priorContent }
          ],
        });

        const summary = summaryResponse.choices[0].message.content || "a previous diagnostic session";
        const reentryMessage = buildReentryOpeningMessage(summary);
        await storage.addMessage(conversation.id, "assistant", reentryMessage);
      } else {
        await storage.addMessage(conversation.id, "assistant", OPENING_MESSAGE);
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

  return httpServer;
}
