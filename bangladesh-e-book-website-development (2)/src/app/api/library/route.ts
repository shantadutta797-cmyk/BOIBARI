import { db } from "@/db";
import { savedBooks, readingProgress } from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { getIdentity } from "@/lib/auth";
import { ensureCatalog, getBook } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export async function GET() {
  await ensureCatalog();
  const { key, user } = await getIdentity();
  const [saved, progress] = await Promise.all([
    db.select({ bookId: savedBooks.bookId }).from(savedBooks).where(eq(savedBooks.readerKey, key)).orderBy(desc(savedBooks.savedAt)),
    db.select({ bookId: readingProgress.bookId, page: readingProgress.page, updatedAt: readingProgress.updatedAt }).from(readingProgress).where(eq(readingProgress.readerKey, key)).orderBy(desc(readingProgress.updatedAt)),
  ]);
  return Response.json({ user, saved: saved.map((item) => item.bookId), progress });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (typeof body.bookId !== "string" || !["save", "unsave", "progress"].includes(body.action)) {
      return Response.json({ error: "Invalid library request." }, { status: 400 });
    }
    if (!(await getBook(body.bookId))) return Response.json({ error: "This book could not be found." }, { status: 404 });
    const { key } = await getIdentity();
    if (body.action === "save") {
      await db.insert(savedBooks).values({ readerKey: key, bookId: body.bookId }).onConflictDoNothing();
    } else if (body.action === "unsave") {
      await db.delete(savedBooks).where(and(eq(savedBooks.readerKey, key), eq(savedBooks.bookId, body.bookId)));
    } else {
      if (!Number.isInteger(body.page) || body.page < 1 || body.page > 5000) return Response.json({ error: "Enter a page between 1 and 5000." }, { status: 400 });
      await db.insert(readingProgress).values({ readerKey: key, bookId: body.bookId, page: body.page }).onConflictDoUpdate({ target: [readingProgress.readerKey, readingProgress.bookId], set: { page: body.page, updatedAt: new Date() } });
    }
    return Response.json({ ok: true });
  } catch (error) {
    console.error("Library update failed", error);
    return Response.json({ error: "Your changes couldn't be saved. Please try again." }, { status: 500 });
  }
}
