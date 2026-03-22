import { db } from "../../db";
import { rileyState } from "@shared/schema";
import { eq } from "drizzle-orm";
import type { RileyStateRecord } from "./types";

export async function getRileyState(conversationId: number): Promise<RileyStateRecord | null> {
  const [row] = await db
    .select()
    .from(rileyState)
    .where(eq(rileyState.conversationId, conversationId));
  return row ?? null;
}

export async function upsertRileyState(
  values: Omit<RileyStateRecord, "updatedAt">
): Promise<void> {
  await db
    .insert(rileyState)
    .values({ ...values, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: rileyState.conversationId,
      set: {
        nextStateKey: values.nextStateKey,
        outcome: values.outcome,
        latestChoice: values.latestChoice ?? null,
        isTerminal: values.isTerminal,
        updatedAt: new Date(),
      },
    });
}
