
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { openai } from "./replit_integrations/image/client"; // reusing client from integration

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
5. CLOSING (MANDATORY):
   - When the diagnostic is complete or the conversation naturally ends, you MUST output this EXACT text:
   "Based on what you’ve shared, further intervention *may* be justified — but it isn’t required.

   If you want to think this through with a human, you can choose to speak directly with Phil.

   That decision is entirely yours."

6. CONSTRAINTS:
   - Do NOT optimise copy.
   - Do NOT add suggestions or alternatives.
   - Do NOT unify with the paid Oscar.
   - Observe separation of purpose.
`;

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.post(api.conversations.create.path, async (req, res) => {
    try {
      const input = api.conversations.create.input.parse(req.body);
      const conversation = await storage.createConversation(input);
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

  app.post(api.conversations.sendMessage.path, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const input = api.conversations.sendMessage.input.parse(req.body);

      // 1. Save user message
      await storage.addMessage(id, "user", input.content);

      // 2. Get history
      const history = await storage.getMessages(id);
      const messages = [
        { role: "system" as const, content: SYSTEM_PROMPT },
        ...history.map(m => ({ role: m.role as "user" | "assistant", content: m.content }))
      ];

      // 3. Get AI response
      const response = await openai.chat.completions.create({
        model: "gpt-5.1",
        messages: messages,
        temperature: 0.7, // Controlled but conversational
      });

      const aiContent = response.choices[0].message.content || "I apologize, I couldn't generate a response.";

      // 4. Save AI message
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
