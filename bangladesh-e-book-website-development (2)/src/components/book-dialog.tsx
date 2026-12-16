"use client";

import { useState } from "react";
import { ArrowUpRight, Bookmark, BookOpen, Check, Download, ExternalLink, FileText, ShieldCheck } from "lucide-react";
import type { Book } from "@/lib/types";
import Modal from "./modal";
import BookCover from "./book-cover";

type Props = { book: Book; saved: boolean; startingPage: number; readImmediately: boolean; onClose: () => void; onSave: (id: string) => Promise<void>; onProgress: (id: string, page: number) => Promise<boolean>; bn: boolean };

export default function BookDialog({ book, saved, startingPage, readImmediately, onClose, onSave, onProgress, bn }: Props) {
  const [reading, setReading] = useState(readImmediately);
  const [page, setPage] = useState(startingPage);
  const [savingPage, setSavingPage] = useState(false);
  const [pageSaved, setPageSaved] = useState(false);
  const [savingBook, setSavingBook] = useState(false);
  const t = (en: string, bangla: string) => bn ? bangla : en;
  const read = () => { setReading(true); void onProgress(book.id, startingPage); };
  const savePage = async () => { setSavingPage(true); const ok = await onProgress(book.id, page); setPageSaved(ok); setSavingPage(false); };
  return <Modal onClose={onClose} titleId="book-dialog-title" className={reading ? "reader-modal" : "book-modal"}>
    {reading ? <>
      <div className="reader-header"><span className="reader-logo"><BookOpen size={23}/></span><div><h2 id="book-dialog-title">{bn ? book.titleBn : book.title}</h2><p>Class {book.grade} <span>·</span> {book.language} <span>·</span> NCTB {book.year}</p></div></div>
      <div className="reader-toolbar"><button className="text-button" onClick={() => setReading(false)}>{t("Book details", "বইয়ের বিবরণ")}</button><form className="page-bookmark" onSubmit={(e) => { e.preventDefault(); void savePage(); }}><label htmlFor="reading-page">{t("My page bookmark", "আমার পৃষ্ঠা বুকমার্ক")}</label><input id="reading-page" type="number" min="1" max="5000" required value={page} onChange={(e) => { setPage(Number(e.target.value)); setPageSaved(false); }}/><button className="small-button" disabled={savingPage}>{pageSaved ? <Check size={14}/> : <Bookmark size={14}/>} {pageSaved ? t("Saved", "সংরক্ষিত") : t("Save", "রাখুন")}</button></form><a className="text-button" href={`/api/books/${book.id}/download`} target="_blank" rel="noopener noreferrer"><Download size={16}/><span>{t("Download PDF", "পিডিএফ ডাউনলোড")}</span></a></div>
      <div className="pdf-frame"><iframe src={`https://drive.google.com/file/d/${encodeURIComponent(book.driveId)}/preview`} title={`${book.title} — NCTB textbook PDF`} allow="fullscreen"/></div>
      <div className="reader-note"><span>{t("Save a page bookmark above to remember where you left off.", "পড়া মনে রাখতে উপরে পৃষ্ঠা নম্বর সংরক্ষণ করুন।")}</span><a href={`https://drive.google.com/file/d/${book.driveId}/view`} target="_blank" rel="noopener noreferrer">{t("PDF not loading? Open original", "মূল পিডিএফ খুলুন")} <ExternalLink size={13}/></a></div>
    </> : <>
      <div className="book-detail-layout"><div className={`detail-cover-stage stage-${book.cover}`}><BookCover book={book} large/><span className="detail-cover-caption">BoiBari cover illustration</span></div><div className="book-detail-info"><span className="eyebrow"><ShieldCheck size={13}/>{t("NCTB TEXTBOOK", "এনসিটিবি পাঠ্যবই")}</span><h2 id="book-dialog-title" className={bn ? "bengali" : ""}>{bn ? book.titleBn : book.title}</h2>{book.titleBn !== book.title && <p className="detail-bangla bengali">{bn ? book.title : book.titleBn}</p>}<p className="detail-publisher">National Curriculum & Textbook Board</p><div className="book-facts"><div><span>{t("Class", "শ্রেণি")}</span><strong>{book.grade}</strong></div><div><span>{t("Language", "ভাষা")}</span><strong>{book.language}</strong></div><div><span>{t("Edition", "সংস্করণ")}</span><strong>{book.year}</strong></div><div><span>{t("Format", "ধরন")}</span><strong>PDF · Free</strong></div></div><div className="detail-actions"><button className="primary-button" onClick={read}><BookOpen size={17}/>{t("Read online", "অনলাইনে পড়ুন")}</button><a className="secondary-button" href={`/api/books/${book.id}/download`} target="_blank" rel="noopener noreferrer"><Download size={17}/>{t("Download PDF", "ডাউনলোড")}</a></div><button className={`save-book-button ${saved ? "is-saved" : ""}`} disabled={savingBook} onClick={async () => { setSavingBook(true); await onSave(book.id); setSavingBook(false); }}>{saved ? <Check size={16}/> : <Bookmark size={16}/>} {saved ? t("Saved to your library", "আপনার লাইব্রেরিতে সংরক্ষিত") : t("Save to my library", "আমার লাইব্রেরিতে রাখুন")}</button></div></div>
      <div className="detail-description"><h3>{t("A little about this book", "বইটি সম্পর্কে")}</h3><p>{book.description}</p><div className="detail-tags"><span>{book.subject}</span><span>{book.level}</span><span>2026 curriculum</span></div></div><div className="source-note"><FileText size={18}/><p>{t("Free educational resources, straight from the source. Textbook content belongs to NCTB. Illustrated covers are by BoiBari.", "এনসিটিবির বিনামূল্যের পাঠ্যবই। প্রচ্ছদটি বইবাড়ির নিজস্ব অলংকরণ।")}</p><a href={book.sourceUrl} target="_blank" rel="noopener noreferrer">{t("Official source", "অফিশিয়াল উৎস")}<ArrowUpRight size={15}/></a></div>
    </>}
  </Modal>;
}
