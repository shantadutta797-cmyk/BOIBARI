import { db } from "@/db";
import { books } from "@/db/schema";
import { asc, eq } from "drizzle-orm";
import catalog from "./catalog-data.json";
import type { Book } from "./types";

let seedPromise: Promise<void> | null = null;
export function ensureCatalog() {
  if (!seedPromise) {
    seedPromise = db.insert(books).values(catalog).onConflictDoNothing().then(() => {}).catch((error) => {
      seedPromise = null;
      throw error;
    });
  }
  return seedPromise;
}

export async function getBooks(): Promise<Book[]> {
  await ensureCatalog();
  return db.select().from(books).orderBy(asc(books.position));
}

export async function getBook(id: string): Promise<Book | undefined> {
  await ensureCatalog();
  const [book] = await db.select().from(books).where(eq(books.id, id)).limit(1);
  return book;
}
