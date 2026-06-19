import { randomUUID } from "node:crypto";
import { userEvents } from "@db/schema";
import { getDb } from "./queries/connection";

type UserEventInput = {
  userId: number;
  movieId?: number;
  eventType: string;
  eventWeight?: number;
  source?: string;
  metadata?: Record<string, unknown>;
};

export async function logUserEvent({
  userId,
  movieId,
  eventType,
  eventWeight = 1,
  source = "app",
  metadata = {},
}: UserEventInput) {
  try {
    await getDb().insert(userEvents).values({
      eventKey: randomUUID(),
      userId,
      movieId: movieId ?? null,
      eventType,
      eventWeight,
      source,
      metadata,
      createdAt: new Date(),
    });
  } catch (error) {
    console.warn(`Failed to write analytics event "${eventType}":`, error);
  }
}
