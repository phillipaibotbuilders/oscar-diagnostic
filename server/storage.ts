
import { db } from "./db";
import { conversations, messages, type CreateConversationRequest, type Conversation, type Message } from "@shared/schema";
import { eq, asc } from "drizzle-orm";

export interface IStorage {
  createConversation(conversation: CreateConversationRequest): Promise<Conversation>;
  getConversation(id: number): Promise<Conversation | undefined>;
  getMessages(conversationId: number): Promise<Message[]>;
  addMessage(conversationId: number, role: string, content: string): Promise<Message>;
  deleteConversation(id: number): Promise<void>;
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

  async deleteConversation(id: number): Promise<void> {
    await db.delete(messages).where(eq(messages.conversationId, id));
    await db.delete(conversations).where(eq(conversations.id, id));
  }
}

export const storage = new DatabaseStorage();
