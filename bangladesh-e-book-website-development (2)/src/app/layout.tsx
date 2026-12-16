import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "BoiBari — A world of knowledge, closer to you",
  description: "Your free digital bookshelf for Bangladesh. Explore NCTB textbooks for Classes 1–12 in Bangla and English, read online, download PDFs, and build your personal library.",
  applicationName: "BoiBari",
  keywords: ["NCTB", "Bangladesh", "textbooks", "ebooks", "Bangla books", "free PDF", "2026"],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
