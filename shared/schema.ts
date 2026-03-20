
import { pgTable, text, serial, integer, boolean, timestamp, uuid, jsonb, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===
export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  title: text("title").notNull().default("New Diagnostic"),
  isComplete: boolean("is_complete").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").notNull().references(() => conversations.id),
  role: text("role").notNull(), // 'user', 'assistant', 'system'
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const conversationEvents = pgTable("conversation_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  conversationId: text("conversation_id").notNull(),
  eventType: text("event_type").notNull(),
  questionId: text("question_id"),
  sectionId: text("section_id"),
  timeSpentMs: integer("time_spent_ms"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("idx_conversation_events_conversation_id").on(table.conversationId),
]);

// === BASE SCHEMAS ===
export const insertConversationSchema = createInsertSchema(conversations).omit({ id: true, createdAt: true });
export const insertMessageSchema = createInsertSchema(messages).omit({ id: true, createdAt: true });

// === EXPLICIT API CONTRACT TYPES ===
export type Conversation = typeof conversations.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type ConversationEvent = typeof conversationEvents.$inferSelect;

export type CreateConversationRequest = {
  title?: string;
};

export type CreateMessageRequest = {
  content: string;
};

export type ConversationResponse = Conversation & {
  messages?: Message[];
};

export type MessageResponse = Message;
