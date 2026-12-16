import { getBook } from "@/lib/catalog";
import { db } from "@/db";
import { books } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const book = await getBook(id);
  if (!book) return Response.json({ error: "Book not found." }, { status: 404 });
  await db.update(books).set({ downloads: sql`${books.downloads} + 1` }).where(eq(books.id, id));
  return Response.redirect(`https://drive.google.com/uc?export=download&id=${encodeURIComponent(book.driveId)}`, 302);
}
