
import { db } from "./db";
import { conversations, messages, conversationEvents, systemSettings, type CreateConversationRequest, type Conversation, type Message, type ConversationEvent } from "@shared/schema";
import { eq, asc, desc } from "drizzle-orm";

export interface IStorage {
  createConversation(conversation: CreateConversationRequest): Promise<Conversation>;
  getConversation(id: number): Promise<Conversation | undefined>;
  getMessages(conversationId: number): Promise<Message[]>;
  addMessage(conversationId: number, role: string, content: string): Promise<Message>;
  markConversationComplete(id: number): Promise<void>;
  getLatestCompletedConversation(): Promise<Conversation | undefined>;
  getEvents(conversationId: string): Promise<ConversationEvent[]>;
  getTrainingSessions(): Promise<ConversationEvent[]>;
  logEvent(event: {
    conversationId: string;
    eventType: string;
    questionId?: string;
    sectionId?: string;
    timeSpentMs?: number;
    metadata?: any;
  }): Promise<void>;
  getSystemSetting(key: string): Promise<string | null>;
  setSystemSetting(key: string, value: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async createConversation(conversation: CreateConversationRequest): Promise<Conversation> {
    const [newConversation] = await db.insert(conversations).values({
      title: conversation.title || "New Diagnostic",
    }).returning();
    return newConversation;
  }

  async getConversation(id: number): Promise<Conversation | undefined> {
    const [conversation] = await db.select().from(conversations).where(eq(conversations.id, id));
    return conversation;
  }

  async getMessages(conversationId: number): Promise<Message[]> {
    return await db.select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(asc(messages.createdAt));
  }

  async addMessage(conversationId: number, role: string, content: string): Promise<Message> {
    const [newMessage] = await db.insert(messages).values({
      conversationId,
      role,
      content,
    }).returning();
    return newMessage;
  }

  async markConversationComplete(id: number): Promise<void> {
    await db.update(conversations).set({ isComplete: true }).where(eq(conversations.id, id));
  }

  async getLatestCompletedConversation(): Promise<Conversation | undefined> {
    const [conversation] = await db.select()
      .from(conversations)
      .where(eq(conversations.isComplete, true))
      .orderBy(desc(conversations.createdAt))
      .limit(1);
    return conversation;
  }

  async getEvents(conversationId: string): Promise<ConversationEvent[]> {
    return await db
      .select()
      .from(conversationEvents)
      .where(eq(conversationEvents.conversationId, conversationId))
      .orderBy(asc(conversationEvents.createdAt));
  }

  async getTrainingSessions(): Promise<ConversationEvent[]> {
    return await db
      .select()
      .from(conversationEvents)
      .where(eq(conversationEvents.eventType, "founder_training_entry"))
      .orderBy(desc(conversationEvents.createdAt));
  }

  async logEvent(event: {
    conversationId: string;
    eventType: string;
    questionId?: string;
    sectionId?: string;
    timeSpentMs?: number;
    metadata?: any;
  }): Promise<void> {
    try {
      await db.insert(conversationEvents).values({
        conversationId: event.conversationId,
        eventType: event.eventType,
        questionId: event.questionId ?? null,
        sectionId: event.sectionId ?? null,
        timeSpentMs: event.timeSpentMs ?? null,
        metadata: event.metadata ?? null,
      });
    } catch {
      // fail silently — telemetry must never break the main flow
    }
  }

  async getSystemSetting(key: string): Promise<string | null> {
    const [row] = await db.select().from(systemSettings).where(eq(systemSettings.key, key));
    return row?.value ?? null;
  }

  async setSystemSetting(key: string, value: string): Promise<void> {
    await db
      .insert(systemSettings)
      .values({ key, value, updatedAt: new Date() })
      .onConflictDoUpdate({ target: systemSettings.key, set: { value, updatedAt: new Date() } });
  }
}

export const storage = new DatabaseStorage();
