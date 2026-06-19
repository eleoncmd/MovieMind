import { and, eq, or } from "drizzle-orm";
import * as schema from "@db/schema";
import type { InsertUser, User } from "@db/schema";
import { getDb } from "./connection";
import { env } from "../lib/env";

export type SafeUser = Omit<User, "passwordHash">;

function toSafeUser(user: User): SafeUser {
  const { passwordHash: _passwordHash, ...safeUser } = user;
  return safeUser;
}

export async function findUserById(id: number): Promise<SafeUser | undefined> {
  const rows = await getDb()
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, id))
    .limit(1);

  const user = rows.at(0);
  return user ? toSafeUser(user) : undefined;
}

export async function findUserByEmail(email: string): Promise<User | undefined> {
  const rows = await getDb()
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1);

  return rows.at(0);
}

export async function findUserByUnionId(unionId: string): Promise<User | undefined> {
  const rows = await getDb()
    .select()
    .from(schema.users)
    .where(eq(schema.users.unionId, unionId))
    .limit(1);

  return rows.at(0);
}

export async function createUser(data: InsertUser): Promise<SafeUser> {
  const values = { ...data };
  if (
    values.role === undefined &&
    values.unionId &&
    values.unionId === env.ownerUnionId
  ) {
    values.role = "admin";
  }

  const rows = await getDb().insert(schema.users).values(values).returning();
  return toSafeUser(rows[0]);
}

export async function touchUserSignIn(id: number): Promise<void> {
  await getDb()
    .update(schema.users)
    .set({
      lastSignInAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(schema.users.id, id));
}

export async function emailOrUnionIdExists(email: string, unionId: string): Promise<boolean> {
  const rows = await getDb()
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(
      or(eq(schema.users.email, email), eq(schema.users.unionId, unionId)),
    )
    .limit(1);

  return rows.length > 0;
}

export async function upsertUser(data: InsertUser) {
  const existing = data.email
    ? await findUserByEmail(data.email)
    : data.unionId
      ? await findUserByUnionId(data.unionId)
      : undefined;

  if (existing) {
    await getDb()
      .update(schema.users)
      .set({
        ...data,
        lastSignInAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(schema.users.id, existing.id),
          eq(schema.users.unionId, existing.unionId),
        ),
      );
    return;
  }

  await createUser(data);
}
