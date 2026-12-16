import { getBooks } from "@/lib/catalog";
import LibraryApp from "@/components/library-app";

export const dynamic = "force-dynamic";
export default async function HomePage() {
  const books = await getBooks();
  return <LibraryApp initialBooks={books} />;
}
