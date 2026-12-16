import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { readers, savedBooks, readingProgress } from "@/db/schema";
import { createSession, deleteSession, getUser, hashPassword, verifyPassword } from "@/lib/auth";

export const dynamic = "force-dynamic";
const attempts = new Map<string, { count: number; until: number }>();

export async function GET() { return Response.json({ user: await getUser() }); }
export async function DELETE() { await deleteSession(); return Response.json({ ok: true }); }

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
    const limit = attempts.get(ip);
    if (limit && limit.until > Date.now() && limit.count >= 20) {
      return Response.json({ error: "Too many attempts. Please try again in 15 minutes." }, { status: 429 });
    }
    attempts.set(ip, limit && limit.until > Date.now() ? { ...limit, count: limit.count + 1 } : { count: 1, until: Date.now() + 900000 });
    if (attempts.size > 5000) for (const [key, item] of attempts) if (item.until < Date.now()) attempts.delete(key);
    const body = await request.json();
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || password.length < 8 || password.length > 128) {
      return Response.json({ error: "Enter a valid email and a password of 8–128 characters." }, { status: 400 });
    }
    if (body.mode !== "register" && body.mode !== "login") return Response.json({ error: "Invalid request." }, { status: 400 });
    let user: { id: string; name: string; email: string };
    if (body.mode === "register") {
      const name = typeof body.name === "string" ? body.name.trim() : "";
      if (name.length < 2 || name.length > 80) return Response.json({ error: "Please enter a name between 2 and 80 characters." }, { status: 400 });
      const [created] = await db.insert(readers).values({ id: randomUUID(), name, email, passwordHash: hashPassword(password) }).onConflictDoNothing().returning({ id: readers.id, name: readers.name, email: readers.email });
      if (!created) return Response.json({ error: "An account with this email already exists. Please sign in." }, { status: 409 });
      user = created;
    } else {
      const [existing] = await db.select().from(readers).where(eq(readers.email, email)).limit(1);
      if (!existing || !verifyPassword(password, existing.passwordHash)) return Response.json({ error: "Your email or password is incorrect. Please try again." }, { status: 401 });
      user = { id: existing.id, name: existing.name, email: existing.email };
    }
    const guest = (await cookies()).get("bb_guest")?.value;
    if (guest) {
      await db.transaction(async (tx) => {
        const saved = await tx.select().from(savedBooks).where(eq(savedBooks.readerKey, `guest:${guest}`));
        if (saved.length) await tx.insert(savedBooks).values(saved.map((item) => ({ ...item, readerKey: `reader:${user.id}` }))).onConflictDoNothing();
        const progress = await tx.select().from(readingProgress).where(eq(readingProgress.readerKey, `guest:${guest}`));
        if (progress.length) await tx.insert(readingProgress).values(progress.map((item) => ({ ...item, readerKey: `reader:${user.id}` }))).onConflictDoNothing();
      });
    }
    await createSession(user.id);
    attempts.delete(ip);
    return Response.json({ user });
  } catch (error) {
    if (error instanceof SyntaxError) return Response.json({ error: "Invalid request." }, { status: 400 });
    console.error("Authentication failed", error);
    return Response.json({ error: "We couldn't complete your request. Please try again." }, { status: 500 });
  }
}
