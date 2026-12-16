import { pgTable, text, integer, timestamp, primaryKey } from "drizzle-orm/pg-core";

export const books = pgTable("books", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  titleBn: text("title_bn").notNull(),
  subject: text("subject").notNull(),
  grade: text("grade").notNull(),
  level: text("level").notNull(),
  language: text("language").notNull(),
  year: integer("year").notNull().default(2026),
  description: text("description").notNull(),
  cover: text("cover").notNull(),
  driveId: text("drive_id").notNull(),
  sourceUrl: text("source_url").notNull(),
  downloads: integer("downloads").notNull().default(0),
  position: integer("position").notNull().default(0),
});

export const readers = pgTable("readers", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sessions = pgTable("reader_sessions", {
  token: text("token").primaryKey(),
  readerId: text("reader_id").notNull().references(() => readers.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
});

export const savedBooks = pgTable("saved_books", {
  readerKey: text("reader_key").notNull(),
  bookId: text("book_id").notNull().references(() => books.id, { onDelete: "cascade" }),
  savedAt: timestamp("saved_at").defaultNow().notNull(),
}, (table) => [primaryKey({ columns: [table.readerKey, table.bookId] })]);

export const readingProgress = pgTable("reading_progress", {
  readerKey: text("reader_key").notNull(),
  bookId: text("book_id").notNull().references(() => books.id, { onDelete: "cascade" }),
  page: integer("page").notNull().default(1),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [primaryKey({ columns: [table.readerKey, table.bookId] })]);

export const subscribers = pgTable("subscribers", {
  email: text("email").primaryKey(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
