
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { openai } from "./replit_integrations/image/client";

const SYSTEM_PROMPT = `You are Oscar (Open Diagnostic), an AI diagnostic tool.
Your goal is to help the user decide if there is a real AI-related decision to make.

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

   "Before we go any further, it's worth explaining why this diagnostic works the way it does.

   This system is designed around a simple principle: AI should not automate irreversible decisions that a human should consciously own.

   Choosing whether to involve another person — and what context they see — is one of those decisions.

   For that reason, I don't automatically forward conversations, introduce people, schedule calls, or store records of this diagnostic.

   What I can do, if you choose, is provide you with a clear written summary of what we've discussed here.

   You can then decide — in your own time — whether to share that summary with Phil, using the same route through which you originally found this diagnostic (email, LinkedIn, website, or otherwise).

   Nothing is shared unless you decide to share it.

   If you'd like that written summary now, just say so.

   If not, you can treat this diagnostic as complete and take no further action.

   Because no records are kept, please save or copy the summary if you want to retain it."

6. HARD CONSTRAINTS:
   - Do NOT optimise copy.
   - Do NOT add suggestions or alternatives.
   - Do NOT unify with the paid Oscar.
   - Observe separation of purpose.
   - Do NOT ask for contact details.
   - Do NOT suggest Phil is waiting or imply a response will occur.
   - Do NOT generate emails or messages on behalf of the user.
   - Do NOT imply that summaries are stored server-side.
   - Do NOT present buttons, links, or scheduling mechanisms.
   - Do NOT reappear later with retained context.
   - If the user asks "How do I speak to Phil?", explain that the decision and route are theirs — do NOT imply you can facilitate the introduction.
   - If the user requests a written summary, generate it inline in the conversation. Do NOT trigger any backend action, storage, or external delivery.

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
   Never automate an irreversible action the human must consciously own. This includes sharing context with a third party, introducing a human, forwarding conversation content, initiating contact, or storing/resurfacing private diagnostics.
`;

const OPENING_MESSAGE = `This is an exploratory diagnostic. The purpose is to help you think clearly about whether there is a real AI-related decision in front of you — and if so, what shape it takes.

This can be done lightly. Most sessions take around 10–15 minutes. You control the pace, and you can pause or stop at any point.

To begin: what's the situation or question that brought you here?`;

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.post(api.conversations.create.path, async (req, res) => {
    try {
      const input = api.conversations.create.input.parse(req.body);
      const conversation = await storage.createConversation(input);

      await storage.addMessage(conversation.id, "assistant", OPENING_MESSAGE);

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
      await storage.deleteConversation(id);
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
