import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import * as cookie from "cookie";
import { Session } from "@contracts/constants";
import { signSessionToken, verifySessionToken } from "./kimi/session";
import { getSessionCookieOptions } from "./lib/cookies";
import { findUserById, type SafeUser } from "./queries/users";

const scrypt = promisify(scryptCallback);

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = (await scrypt(password, salt, 64)) as Buffer;
  return `${salt}:${derivedKey.toString("hex")}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const [salt, expectedHash] = storedHash.split(":");
  if (!salt || !expectedHash) {
    return false;
  }

  const derivedKey = (await scrypt(password, salt, 64)) as Buffer;
  const expectedBuffer = Buffer.from(expectedHash, "hex");
  return (
    derivedKey.length === expectedBuffer.length &&
    timingSafeEqual(derivedKey, expectedBuffer)
  );
}

export async function createSessionCookie(
  userId: number,
  headers: Headers,
): Promise<string> {
  const token = await signSessionToken({ userId });
  const opts = getSessionCookieOptions(headers);

  return cookie.serialize(Session.cookieName, token, {
    httpOnly: opts.httpOnly,
    path: opts.path,
    sameSite: opts.sameSite?.toLowerCase() as "lax" | "none",
    secure: opts.secure,
    maxAge: Math.floor(Session.maxAgeMs / 1000),
  });
}

export async function authenticateRequest(
  headers: Headers,
): Promise<SafeUser | undefined> {
  const cookieHeader = headers.get("cookie");
  if (!cookieHeader) {
    return undefined;
  }

  const cookies = cookie.parse(cookieHeader);
  const token = cookies[Session.cookieName];
  if (!token) {
    return undefined;
  }

  const session = await verifySessionToken(token);
  if (!session) {
    return undefined;
  }

  return findUserById(session.userId);
}
