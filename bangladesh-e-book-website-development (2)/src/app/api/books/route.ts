import { getBooks } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const query = (params.get("q") ?? "").trim().toLowerCase();
  let books = await getBooks();
  if (query) books = books.filter((book) => `${book.title} ${book.titleBn} ${book.subject} class ${book.grade} NCTB`.toLowerCase().includes(query));
  for (const key of ["grade", "subject", "language", "level"] as const) {
    const value = params.get(key);
    if (value) books = books.filter((book) => book[key] === value);
  }
  const sort = params.get("sort");
  if (sort === "title") books.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === "downloads") books.sort((a, b) => b.downloads - a.downloads);
  return Response.json({ books, total: books.length });
}
