import { cookies } from "next/headers";
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { readers, sessions } from "@/db/schema";
import type { Reader } from "./types";

const cookieOptions = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 };
const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const supplied = scryptSync(password, salt, 64);
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

export async function getUser(): Promise<Reader | null> {
  const jar = await cookies();
  const token = jar.get("bb_session")?.value;
  if (!token) return null;
  const [result] = await db.select({ id: readers.id, name: readers.name, email: readers.email })
    .from(sessions).innerJoin(readers, eq(readers.id, sessions.readerId))
    .where(and(eq(sessions.token, tokenHash(token)), gt(sessions.expiresAt, new Date()))).limit(1);
  return result ?? null;
}

export async function getIdentity() {
  const user = await getUser();
  if (user) return { key: `reader:${user.id}`, user };
  const jar = await cookies();
  let guest = jar.get("bb_guest")?.value;
  if (!guest || !/^[0-9a-f-]{36}$/.test(guest)) {
    guest = randomUUID();
    jar.set("bb_guest", guest, cookieOptions);
  }
  return { key: `guest:${guest}`, user: null };
}

export async function createSession(readerId: string) {
  const token = randomBytes(32).toString("hex");
  await db.insert(sessions).values({ token: tokenHash(token), readerId, expiresAt: new Date(Date.now() + 30 * 86400000) });
  (await cookies()).set("bb_session", token, cookieOptions);
}

export async function deleteSession() {
  const jar = await cookies();
  const token = jar.get("bb_session")?.value;
  if (token) await db.delete(sessions).where(eq(sessions.token, tokenHash(token)));
  jar.delete("bb_session");
}
