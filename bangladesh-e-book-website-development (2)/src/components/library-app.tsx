"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Bell, Bookmark, BookOpen, Check, CheckCheck, ChevronDown, ChevronRight, CircleHelp, Compass, Download, FileText, Globe2, GraduationCap, Heart, Layers3, LibraryBig, LoaderCircle, Menu, Search, ShieldCheck, SlidersHorizontal, Sparkles, Sprout, University, UserRound, WifiOff, X } from "lucide-react";
import type { Book, Progress, Reader } from "@/lib/types";
import BookCover from "./book-cover";
import BookDialog from "./book-dialog";
import AuthDialog from "./auth-dialog";
import InfoDialog, { type InfoType } from "./info-dialog";

type View = "discover" | "browse" | "nctb" | "library" | "collections" | "primary" | "secondary" | "higher";
const gradeOptions = ["1", "2", "3", "4", "5", "6", "7", "8", "9–10", "11–12"];
const levelForView: Partial<Record<View, string>> = { primary: "Primary", secondary: "Secondary", higher: "Higher secondary" };
const subjectBn: Record<string, string> = { "Bangla": "বাংলা", "English": "ইংরেজি", "Mathematics": "গণিত", "Science": "বিজ্ঞান", "Bangladesh & Global Studies": "বাংলাদেশ ও বিশ্বপরিচয়", "ICT": "তথ্য ও যোগাযোগ প্রযুক্তি", "Religion & Ethics": "ধর্ম ও নৈতিক শিক্ষা", "Business Studies": "ব্যবসায় শিক্ষা", "Arts & Life Skills": "শিল্প ও জীবনদক্ষতা" };

export default function LibraryApp({ initialBooks }: { initialBooks: Book[] }) {
  const [view, setView] = useState<View>("discover");
  const [bn, setBn] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const [grade, setGrade] = useState("");
  const [subject, setSubject] = useState("");
  const [level, setLevel] = useState("");
  const [language, setLanguage] = useState("");
  const [sort, setSort] = useState("recommended");
  const [limit, setLimit] = useState(20);
  const [saved, setSaved] = useState<string[]>([]);
  const [progress, setProgress] = useState<Progress[]>([]);
  const [user, setUser] = useState<Reader | null>(null);
  const [libraryTab, setLibraryTab] = useState("saved");
  const [libraryReady, setLibraryReady] = useState(false);
  const [libraryError, setLibraryError] = useState(false);
  const [selected, setSelected] = useState<{ book: Book; reading: boolean } | null>(null);
  const [auth, setAuth] = useState(false);
  const [info, setInfo] = useState<InfoType | null>(null);
  const [toast, setToast] = useState<{ message: string; error?: boolean } | null>(null);
  const [email, setEmail] = useState("");
  const [subscribing, setSubscribing] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const [pendingBooks, setPendingBooks] = useState<string[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const booksRef = useRef<HTMLElement>(null);
  const t = (en: string, bangla: string) => bn ? bangla : en;

  const notify = useCallback((message: string, error = false) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, error }); toastTimer.current = setTimeout(() => setToast(null), 4400);
  }, []);

  const loadLibrary = useCallback(async () => {
    try {
      const response = await fetch("/api/library", { cache: "no-store" });
      if (!response.ok) throw new Error("Library unavailable");
      const data = await response.json();
      setSaved(data.saved); setProgress(data.progress); setUser(data.user); setLibraryError(false); setLibraryReady(true);
    } catch { setLibraryError(true); setLibraryReady(true); }
  }, []);

  useEffect(() => {
    void loadLibrary();
    try { setBn(localStorage.getItem("boibari-language") === "bn"); } catch {}
    const id = new URLSearchParams(window.location.search).get("book");
    if (id) { const book = initialBooks.find((b) => b.id === id); if (book) setSelected({ book, reading: false }); }
    return () => { if (toastTimer.current) clearTimeout(toastTimer.current); };
  }, [initialBooks, loadLibrary]);

  useEffect(() => { document.documentElement.lang = bn ? "bn" : "en"; }, [bn]);
  useEffect(() => { setLimit(20); }, [view, query, grade, subject, level, language, sort, libraryTab]);

  function changeLanguage(value: boolean) { setBn(value); try { localStorage.setItem("boibari-language", value ? "bn" : "en"); } catch {} }
  function navigate(next: View) {
    setView(next); setInput(""); setQuery(""); setGrade(""); setSubject(""); setLevel(levelForView[next] ?? ""); setLanguage(""); setSort("recommended"); setLimit(20); setMobileMenu(false); setNotifications(false); setLibraryTab("saved"); window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function browseCollection(filter: { grade?: string; subject?: string; level?: string }) {
    navigate("browse"); setGrade(filter.grade ?? ""); setSubject(filter.subject ?? ""); setLevel(filter.level ?? "");
  }
  function clearFilters() { setInput(""); setQuery(""); setGrade(""); setSubject(""); setLevel(levelForView[view] ?? ""); setLanguage(""); setSort("recommended"); }
  function search(event?: FormEvent) { event?.preventDefault(); setQuery(input.trim()); if (view === "collections") setView("browse"); requestAnimationFrame(() => booksRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })); }
  function quickSearch(kind: string) {
    setInput(""); setQuery(""); setGrade(kind === "Class 9–10" ? "9–10" : ""); setSubject(kind === "Class 9–10" ? "" : kind); setLevel(""); requestAnimationFrame(() => booksRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function toggleSaved(id: string) {
    if (pendingBooks.includes(id)) return;
    setPendingBooks((value) => [...value, id]);
    const wasSaved = saved.includes(id);
    try {
      const response = await fetch("/api/library", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: wasSaved ? "unsave" : "save", bookId: id }) });
      if (!response.ok) throw new Error("Please try again.");
      setSaved((current) => wasSaved ? current.filter((item) => item !== id) : [...current.filter((item) => item !== id), id]);
      notify(wasSaved ? (bn ? "লাইব্রেরি থেকে সরানো হয়েছে" : "Book removed from your library") : (bn ? "আপনার লাইব্রেরিতে সংরক্ষিত" : "A new addition to your little bookshelf"));
    } catch { notify(bn ? "সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।" : "Couldn't save this book. Please try again.", true); }
    finally { setPendingBooks((value) => value.filter((item) => item !== id)); }
  }

  async function saveProgress(id: string, page: number) {
    try {
      const response = await fetch("/api/library", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "progress", bookId: id, page }) });
      if (!response.ok) throw new Error("Unable to save");
      setProgress((current) => [{ bookId: id, page, updatedAt: new Date().toISOString() }, ...current.filter((p) => p.bookId !== id)]); return true;
    } catch { notify("Couldn't save your page bookmark. Please try again.", true); return false; }
  }
  function openBook(book: Book, reading = false) { setSelected({ book, reading }); if (reading) void saveProgress(book.id, progress.find((p) => p.bookId === book.id)?.page ?? 1); }
  async function signOut() { const response = await fetch("/api/auth", { method: "DELETE" }); if (!response.ok) throw new Error("Sign out failed"); await loadLibrary(); notify("You're signed out. Happy reading!"); }
  async function subscribe(event: FormEvent) {
    event.preventDefault(); setSubscribing(true);
    try { const response = await fetch("/api/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) }); const result = await response.json(); if (!response.ok) throw new Error(result.error); setSubscribed(true); }
    catch (error) { notify(error instanceof Error ? error.message : "Couldn't subscribe. Please try again.", true); }
    finally { setSubscribing(false); }
  }
  async function share() {
    try { const url = window.location.origin; if (navigator.share) await navigator.share({ title: "BoiBari — Books for everyone", text: "A free digital bookshelf for Bangladesh.", url }); else { await navigator.clipboard.writeText(url); notify("Library link copied. Share a little knowledge!"); } }
    catch (error) { if (!(error instanceof DOMException && error.name === "AbortError")) notify("You can share BoiBari by copying the address in your browser."); }
  }

  const subjects = useMemo(() => [...new Set(initialBooks.map((b) => b.subject))], [initialBooks]);
  const filtered = useMemo(() => {
    let result = initialBooks.filter((book) => {
      const normalizedQuery = query.toLowerCase().replace(/-/g, "–");
      const text = `${book.title} ${book.titleBn} ${book.subject} class ${book.grade} NCTB`.toLowerCase().replace(/-/g, "–");
      return (!query || text.includes(normalizedQuery)) && (!grade || book.grade === grade) && (!subject || book.subject === subject) && (!level || book.level === level) && (!language || book.language === language);
    });
    if (view === "library") {
      const ids = libraryTab === "saved" ? saved : progress.map((p) => p.bookId);
      result = result.filter((b) => ids.includes(b.id));
      if (libraryTab === "reading") result.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    }
    if (sort === "title") result.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "class") result.sort((a, b) => parseInt(a.grade) - parseInt(b.grade));
    return result;
  }, [initialBooks, query, grade, subject, level, language, view, saved, progress, libraryTab, sort]);
  const hasFilters = Boolean(query || grade || subject || language);
  const isPreview = view === "discover" && !hasFilters;
  const visible = filtered.slice(0, isPreview ? 5 : limit);
  const levelCount = (value: string) => initialBooks.filter((b) => b.level === value).length;
  const navLabels: Record<View, string> = { discover: t("Discover", "আবিষ্কার করুন"), browse: t("Browse books", "বই খুঁজুন"), nctb: t("NCTB textbooks", "এনসিটিবি পাঠ্যবই"), library: t("My library", "আমার লাইব্রেরি"), collections: t("Collections", "বইয়ের সংগ্রহ"), primary: t("Primary education", "প্রাথমিক শিক্ষা"), secondary: t("Secondary education", "মাধ্যমিক শিক্ষা"), higher: t("Higher secondary", "উচ্চমাধ্যমিক") };
  const collections = [
    { title: t("The SSC bookshelf", "এসএসসি প্রস্তুতির বই"), description: t("Your Class 9–10 essentials, all together.", "নবম–দশম শ্রেণির প্রয়োজনীয় সব বই।"), tag: "CLASS 9–10", theme: "green", icon: GraduationCap, filter: { grade: "9–10" } },
    { title: t("A strong start", "শুরুর ভিত হোক মজবুত"), description: t("Big discoveries for our littlest learners.", "ছোটদের জন্য বড় আবিষ্কার।"), tag: "PRIMARY", theme: "peach", icon: Sprout, filter: { level: "Primary" } },
    { title: t("Stay curious", "কৌতূহল থাকুক অটুট"), description: t("Explore the wonderful world of science.", "বিজ্ঞানের বিস্ময়কর জগৎ আবিষ্কার করুন।"), tag: "SCIENCE", theme: "blue", icon: Sparkles, filter: { subject: "Science" } },
    { title: t("Words open worlds", "শব্দে খুলুক নতুন পৃথিবী"), description: t("Build confidence, one English lesson at a time.", "ইংরেজি শেখায় বাড়ুক আত্মবিশ্বাস।"), tag: "ENGLISH", theme: "purple", icon: Globe2, filter: { subject: "English" } },
  ];

  return <div className={bn ? "app-shell lang-bn" : "app-shell"}>
    <a className="skip-link" href="#main-content">Skip to content</a>
    {mobileMenu && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setMobileMenu(false)}/>}
    <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`} aria-label="Main navigation">
      <button className="brand" onClick={() => navigate("discover")} aria-label="BoiBari home"><span className="brand-mark"><BookOpen size={27} strokeWidth={1.8}/><span/></span><span className="brand-wordmark">BoiBari<span className="brand-tagline bengali">বই হোক সবার</span></span></button>
      <nav className="side-nav"><p className="nav-section-label">{t("YOUR DIGITAL BOOKSHELF", "আপনার ডিজিটাল বইঘর")}</p>
        {([{ id: "discover", icon: Compass }, { id: "browse", icon: LibraryBig }, { id: "nctb", icon: BookOpen }, { id: "library", icon: Bookmark }, { id: "collections", icon: Layers3 }] as const).map(({ id, icon: Icon }) => <button key={id} className={`nav-item ${view === id ? "active" : ""}`} onClick={() => navigate(id)} aria-current={view === id ? "page" : undefined}><Icon size={19}/><span>{navLabels[id]}</span>{id === "library" && <span className="nav-count">{saved.length}</span>}{id === "nctb" && <span className="nav-new">2026</span>}</button>)}
        <div className="nav-divider"/><p className="nav-section-label">{t("BROWSE BY LEVEL", "শিক্ষার স্তর অনুযায়ী")}</p>
        {([{ id: "primary", icon: Sprout, range: "1–5" }, { id: "secondary", icon: University, range: "6–10" }, { id: "higher", icon: GraduationCap, range: "11–12" }] as const).map(({ id, icon: Icon, range }) => <button key={id} className={`nav-item level-nav ${view === id ? "active" : ""}`} onClick={() => navigate(id)}><Icon size={18}/><span>{id === "primary" ? t("Primary", "প্রাথমিক") : id === "secondary" ? t("Secondary", "মাধ্যমিক") : navLabels[id]}</span><span className="nav-range">{range}</span></button>)}
        <div className="nav-divider"/><button className="nav-item utility-nav" onClick={() => setInfo("resources")}><FileText size={18}/><span>{t("Learning resources", "শিক্ষার উপকরণ")}</span><ArrowUpRight size={14}/></button><button className="nav-item utility-nav" onClick={() => setInfo("help")}><CircleHelp size={18}/><span>{t("Help & support", "সাহায্য ও সহায়তা")}</span></button>
      </nav>
      <div className="sidebar-bottom"><div className="share-card"><span className="share-card-icon"><Heart size={18}/></span><h3>{t("Good books. Better shared.", "ভালো বই, সবার জন্য।")}</h3><p>{t("Help someone find their next chapter.", "কারও নতুন অধ্যায়ের সঙ্গী হোন।")}</p><button onClick={share}>{t("Share BoiBari", "বইবাড়ি শেয়ার করুন")}<ArrowUpRight size={15}/></button></div><div className="made-in"><span className="bd-flag"/>{t("Made for Bangladesh", "বাংলাদেশের জন্য তৈরি")}<Heart size={11}/></div></div>
    </aside>

    <div className="main-shell"><header className="topbar"><div className="topbar-left"><button className="mobile-menu-button icon-button" onClick={() => setMobileMenu(true)} aria-label="Open navigation"><Menu size={22}/></button><span className="breadcrumb">{t("The library", "বইয়ের ঘর")}<ChevronRight size={13}/><strong>{navLabels[view]}</strong></span></div><div className="topbar-actions"><div className="language-switch" aria-label="Interface language"><Globe2 size={16}/><button onClick={() => changeLanguage(true)} className={bn ? "selected" : ""} aria-pressed={bn}>বাংলা</button><span/><button onClick={() => changeLanguage(false)} className={!bn ? "selected" : ""} aria-pressed={!bn}>EN</button></div><span className="topbar-separator"/><div className="notifications-wrap"><button className={`icon-button notification-button ${notifications ? "selected" : ""}`} aria-label="Library updates" aria-expanded={notifications} onClick={() => setNotifications(!notifications)}><Bell size={19}/><i/></button>{notifications && <div className="updates-popover"><div className="popover-heading"><strong>{t("A fresh chapter", "নতুন এক অধ্যায়")}</strong><button className="icon-button" onClick={() => setNotifications(false)} aria-label="Close updates"><X size={15}/></button></div><span className="small-tag">2026 EDITIONS</span><p>{t("The new school year starts here. Explore the latest NCTB textbook collection, in Bangla and English.", "নতুন শিক্ষাবর্ষের এনসিটিবি পাঠ্যবই এখন বাংলা ও ইংরেজিতে।")}</p><button className="text-button" onClick={() => navigate("nctb")}>{t("Explore the collection", "সংগ্রহটি দেখুন")}<ArrowRight size={15}/></button></div>}</div><button className={`sign-in-button ${user ? "signed-in" : ""}`} onClick={() => setAuth(true)}>{user ? <span className="mini-avatar">{user.name.slice(0, 1).toUpperCase()}</span> : <UserRound size={16}/>}<span>{user ? user.name.split(" ")[0] : t("Sign in", "সাইন ইন")}</span></button></div></header>

      <main id="main-content" className="main-content">
        {view === "discover" ? <section className="hero" aria-labelledby="hero-title"><div className="hero-copy"><div className="hero-eyebrow"><span className="eyebrow-dot"/>{t("A LITTLE CURIOSITY. ENDLESS POSSIBILITIES.", "একটু কৌতূহল। অগণিত সম্ভাবনা।")}</div><h1 id="hero-title">{t("A world of knowledge.", "জ্ঞানের এক নতুন পৃথিবী।")}<span>{t("Closer to you.", "আপনার আরও কাছে।")}</span></h1><p>{t("Your favorite textbooks, just a click away. Read, discover,", "আপনার প্রিয় পাঠ্যবই এখন হাতের মুঠোয়। পড়ুন, জানুন,")}<br className="desktop-break"/>{t("and learn at your own pace — completely free.", "আর নিজের মতো করে শিখুন — একদম বিনামূল্যে।")}</p><div className="hero-actions"><button className="primary-button" onClick={() => navigate("nctb")}>{t("Explore textbooks", "পাঠ্যবই দেখুন")}<ArrowRight size={17}/></button><span className="hero-note"><span/>{t("2026 editions are here", "২০২৬ সংস্করণ এখন এখানে")}</span></div></div><div className="hero-art"><img src="/images/library-hero.jpg" alt="A thoughtfully arranged collection of Bangla, English, and mathematics books with a globe and a green plant" fetchPriority="high"/><div className="hero-art-fade"/></div><div className="hero-floating-label"><span><BookOpen size={20}/></span><div><strong>{t("A book for every learner", "প্রতিটি শিক্ষার্থীর জন্য বই")}</strong><small>{t("বাংলা ও ইংরেজি · Class 1–12", "বাংলা ও ইংরেজি · প্রথম–দ্বাদশ")}</small></div><CheckCheck size={16}/></div></section> : <section className={`page-intro ${view === "library" ? "library-intro" : ""}`}><span className="eyebrow">{view === "library" ? t("YOUR VERY OWN READING CORNER", "আপনার নিজের পড়ার কোণ") : view === "collections" ? t("THOUGHTFULLY PICKED. READY TO EXPLORE.", "যত্নে সাজানো। জানার অপেক্ষায়।") : t("A LITTLE LEARNING, EVERY DAY", "প্রতিদিন একটু একটু শেখা")}</span><h1>{view === "library" ? t("Your own little bookshelf.", "আপনার নিজের ছোট্ট বইঘর।") : view === "collections" ? t("Good books belong together.", "ভালো বই একসাথেই মানায়।") : view === "browse" ? t("Find your next chapter.", "খুঁজে নিন আপনার পরের অধ্যায়।") : navLabels[view]}</h1><p>{view === "library" ? user ? t(`Welcome back, ${user.name.split(" ")[0]}. Your next chapter is waiting.`, `${user.name}, আবার স্বাগতম। আপনার পরের অধ্যায় অপেক্ষায়।`) : t("Keep the books you love, all in one place. Sign in to take them everywhere.", "প্রিয় বইগুলো রাখুন এক জায়গায়। সব ডিভাইসে পেতে সাইন ইন করুন।") : view === "collections" ? t("A few thoughtful collections to make finding your next book a little easier.", "আপনার পরের বইটি সহজে খুঁজে পেতে কিছু যত্নে সাজানো সংগ্রহ।") : t(`${initialBooks.length} free textbook editions. One growing world of possibilities.`, `${initialBooks.length}টি বিনামূল্যের বই। সম্ভাবনার এক নতুন জগৎ।`)}</p>{view === "library" && <BookOpen className="intro-decoration" size={96} strokeWidth={.8}/>}</section>}

        {view !== "collections" && <>
          <form className="search-bar" role="search" onSubmit={search}><div className="search-input-wrap"><Search size={19}/><input aria-label={t("Search books", "বই খুঁজুন")} placeholder={t("Search by book title, subject, or keyword...", "বইয়ের নাম, বিষয় বা শব্দ দিয়ে খুঁজুন...")} value={input} onChange={(e) => setInput(e.target.value)}/>{input && <button type="button" className="clear-search" aria-label="Clear search" onClick={() => { setInput(""); setQuery(""); }}><X size={15}/></button>}</div><div className="search-select"><select aria-label="Filter by class" value={grade} onChange={(e) => setGrade(e.target.value)}><option value="">{t("All classes", "সব শ্রেণি")}</option>{gradeOptions.map((value) => <option key={value} value={value}>{t("Class", "শ্রেণি")} {value}</option>)}</select><ChevronDown size={14}/></div><div className="search-select subject-select"><select aria-label="Filter by subject" value={subject} onChange={(e) => setSubject(e.target.value)}><option value="">{t("All subjects", "সব বিষয়")}</option>{subjects.map((value) => <option key={value} value={value}>{bn ? subjectBn[value] ?? value : value}</option>)}</select><ChevronDown size={14}/></div><button type="submit" className="search-submit">{t("Find books", "বই খুঁজুন")}<ArrowRight size={15}/></button></form>
          {view === "discover" && <><div className="quick-searches"><span>{t("Popular searches:", "জনপ্রিয় অনুসন্ধান:")}</span>{["Class 9–10", "Mathematics", "English"].map((value) => <button key={value} onClick={() => quickSearch(value)}>{bn ? value === "Class 9–10" ? "নবম–দশম শ্রেণি" : subjectBn[value] : value}<ArrowUpRight size={10}/></button>)}</div><div className="benefits-strip">{[{ icon: ShieldCheck, title: t("NCTB textbooks", "এনসিটিবি পাঠ্যবই"), text: t("The curriculum you trust", "নির্ভরতার শিক্ষাক্রম") }, { icon: GraduationCap, title: t("Class 1 to 12", "প্রথম থেকে দ্বাদশ"), text: t("Every step of your journey", "শেখার প্রতিটি ধাপে") }, { icon: Globe2, title: t("Bangla & English", "বাংলা ও ইংরেজি"), text: t("Learn in your language", "শিখুন নিজের ভাষায়") }, { icon: Download, title: t("Completely free", "সম্পূর্ণ বিনামূল্যে"), text: t("Knowledge without limits", "জ্ঞান হোক অবারিত") }].map(({ icon: Icon, title, text }) => <div className="benefit" key={title}><span className="benefit-icon"><Icon size={21}/></span><div><strong>{title}</strong><span>{text}</span></div></div>)}</div></>}

          <section className="books-section" ref={booksRef} id="books" aria-labelledby="books-heading"><div className="section-heading"><div><h2 id="books-heading">{view === "library" ? libraryTab === "saved" ? t("Saved for a good read", "পড়ার জন্য রাখা বই") : t("Pick up where you left off", "যেখান থেকে পড়া বাকি") : hasFilters ? t("Your search, your next discovery", "আপনার খোঁজ, নতুন আবিষ্কার") : view === "discover" ? t("Popular textbooks", "জনপ্রিয় পাঠ্যবই") : t("Explore the bookshelf", "বইয়ের তাক ঘুরে দেখুন")}{!isPreview && <span className="result-count">{filtered.length}</span>}</h2></div>{isPreview && <button className="view-all" onClick={() => navigate("browse")}>{t("View all books", "সব বই দেখুন")}<ArrowUpRight size={16}/></button>}{hasFilters && <button className="clear-filters" onClick={clearFilters}><X size={13}/>{t("Clear filters", "ফিল্টার মুছুন")}</button>}</div>
          <div className="catalog-toolbar"><div className="book-tabs" aria-label={view === "library" ? "Library view" : "Education level"}>{view === "library" ? <>{[{ id: "saved", label: t("Saved books", "সংরক্ষিত বই"), count: saved.length }, { id: "reading", label: t("Continue reading", "পড়া চালিয়ে যান"), count: progress.length }].map((tab) => <button className={libraryTab === tab.id ? "active" : ""} onClick={() => setLibraryTab(tab.id)} key={tab.id}>{tab.label}<span>{tab.count}</span></button>)}</> : [{ value: "", en: "All books", bn: "সব বই" }, { value: "Primary", en: "Primary", bn: "প্রাথমিক" }, { value: "Secondary", en: "Secondary", bn: "মাধ্যমিক" }, { value: "Higher secondary", en: "Higher secondary", bn: "উচ্চমাধ্যমিক" }].map((tab) => <button key={tab.value} className={level === tab.value ? "active" : ""} aria-pressed={level === tab.value} onClick={() => { if (levelForView[view] && tab.value !== levelForView[view]) setView("browse"); setLevel(tab.value); setGrade(""); }}>{t(tab.en, tab.bn)}</button>)}</div><div className="catalog-options"><div className="edition-select"><Globe2 size={13}/><select aria-label="Filter by book language" value={language} onChange={(e) => setLanguage(e.target.value)}><option value="">{t("All languages", "সব ভাষা")}</option><option value="Bangla">{t("Bangla", "বাংলা")}</option><option value="English">{t("English", "ইংরেজি")}</option></select><ChevronDown size={12}/></div><div className="sort-select"><SlidersHorizontal size={15}/><select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort books"><option value="recommended">{t("Recommended", "প্রস্তাবিত")}</option><option value="title">{t("Title: A–Z", "নাম অনুযায়ী")}</option><option value="class">{t("Class: low to high", "শ্রেণি অনুযায়ী")}</option></select></div></div></div>
          {query && <div className="active-query">{t("Results for", "ফলাফল")} <strong>“{query}”</strong></div>}
          {view === "library" && !libraryReady ? <div className="empty-state"><LoaderCircle className="spin" size={30}/><h3>Opening your bookshelf…</h3></div> : view === "library" && libraryError ? <div className="empty-state"><WifiOff size={32}/><h3>Your library needs a moment.</h3><p>We couldn't connect. Your saved books are still safe.</p><button className="primary-button" onClick={() => { setLibraryReady(false); void loadLibrary(); }}>Try again</button></div> : visible.length ? <div className={`book-grid ${isPreview ? "preview-grid" : ""}`}>{visible.map((book) => <article className="book-card" key={book.id}><div className={`book-stage stage-${book.cover}`}><button className="cover-open" onClick={() => openBook(book)} aria-label={`Preview ${book.title}, Class ${book.grade}`}><BookCover book={book}/></button><span className="book-nctb-tag">NCTB</span><button disabled={pendingBooks.includes(book.id)} className={`bookmark-button ${saved.includes(book.id) ? "saved" : ""}`} aria-label={saved.includes(book.id) ? `Remove ${book.title} from library` : `Save ${book.title} to library`} aria-pressed={saved.includes(book.id)} onClick={() => void toggleSaved(book.id)}>{pendingBooks.includes(book.id) ? <LoaderCircle size={15} className="spin"/> : <Bookmark size={15} fill={saved.includes(book.id) ? "currentColor" : "none"}/>}</button></div><div className="book-info"><button className={`book-title ${book.language === "Bangla" ? "bengali" : ""}`} onClick={() => openBook(book)} title={bn || book.language === "Bangla" ? book.titleBn : book.title}>{bn || book.language === "Bangla" ? book.titleBn : book.title}</button><p className="book-meta">{t("Class", "শ্রেণি")} {book.grade}<span>·</span>{bn ? book.language === "Bangla" ? "বাংলা" : "ইংরেজি" : book.language}</p><div className="book-card-bottom"><span className="pdf-label"><FileText size={12}/>{view === "library" && libraryTab === "reading" ? `Page ${progress.find((p) => p.bookId === book.id)?.page ?? 1}` : t("Free PDF", "ফ্রি পিডিএফ")}</span><button onClick={() => openBook(book, true)}>{t("Read book", "বই পড়ুন")}<ArrowUpRight size={13}/></button></div></div></article>)}</div> : <div className="empty-state"><span className="empty-state-icon">{view === "library" ? <Bookmark size={31}/> : <Search size={31}/>}</span><h3>{view === "library" && !hasFilters ? libraryTab === "reading" ? t("Your reading journey starts here.", "এখান থেকেই আপনার পড়ার শুরু।") : t("A little space for your favorite books.", "প্রিয় বইয়ের জন্য ছোট্ট এক জায়গা।") : t("A new search, a new possibility.", "নতুন খোঁজে নতুন সম্ভাবনা।")}</h3><p>{view === "library" && !hasFilters ? libraryTab === "reading" ? t("Open any book to start reading. We'll keep your place here.", "যেকোনো বই খুলে পড়া শুরু করুন।") : t("Tap the bookmark on a book to make it part of your library.", "বুকমার্ক চিহ্নে চাপ দিয়ে বই সংরক্ষণ করুন।") : t("No books match these filters. Try another title, class, or subject.", "এই ফিল্টারে কোনো বই পাওয়া যায়নি। অন্য নাম বা বিষয় দিয়ে খুঁজুন।")}</p><button className="primary-button" onClick={() => view === "library" && !hasFilters ? navigate("browse") : clearFilters()}>{view === "library" && !hasFilters ? t("Find your first book", "প্রথম বইটি খুঁজুন") : t("Reset filters", "ফিল্টার মুছুন")}<ArrowRight size={16}/></button></div>}
          {!isPreview && filtered.length > limit && <div className="load-more-wrap"><button className="secondary-button" onClick={() => setLimit((value) => value + 20)}>{t("A few more books", "আরও কিছু বই")}<ArrowDown size={15}/></button><span>{t(`Showing ${visible.length} of ${filtered.length} books`, `${filtered.length}টির মধ্যে ${visible.length}টি বই দেখানো হচ্ছে`)}</span></div>}
          {view === "library" && !user && saved.length > 0 && <div className="sync-callout"><ShieldCheck size={20}/><p>{t("A bookshelf that follows you. Sign in to keep your saved books on every device.", "সব ডিভাইসে সংরক্ষিত বই পেতে সাইন ইন করুন।")}</p><button className="text-button" onClick={() => setAuth(true)}>{t("Sign in", "সাইন ইন")}<ArrowRight size={15}/></button></div>}
          </section>
        </>}

        {view === "discover" && <section className="levels-section" aria-labelledby="levels-title"><div className="section-heading"><h2 id="levels-title">{t("A book for every chapter", "প্রতিটি অধ্যায়ের জন্য বই")}</h2><span className="section-aside">{t("Little beginnings. Big possibilities.", "ছোট্ট শুরু, বড় সম্ভাবনা।")}</span></div><div className="level-cards">{([{ id: "primary", title: t("Primary education", "প্রাথমিক শিক্ষা"), range: "Class 1–5", level: "Primary", theme: "peach", icon: Sprout }, { id: "secondary", title: t("Secondary education", "মাধ্যমিক শিক্ষা"), range: "Class 6–10", level: "Secondary", theme: "green", icon: University }, { id: "higher", title: t("Higher secondary", "উচ্চমাধ্যমিক শিক্ষা"), range: "Class 11–12", level: "Higher secondary", theme: "blue", icon: GraduationCap }] as const).map(({ id, title, range, level: itemLevel, theme, icon: Icon }) => <button className={`level-card theme-${theme}`} key={id} onClick={() => navigate(id)}><span className="level-card-icon"><Icon size={27} strokeWidth={1.4}/></span><div><h3>{title}</h3><p>{range}<span>·</span>{levelCount(itemLevel)} {t("books", "বই")}</p></div><ArrowUpRight size={18}/></button>)}</div></section>}

        {view === "collections" && <div className="collection-grid">{collections.map(({ title, description, tag, theme, icon: Icon, filter }) => <button className={`collection-card theme-${theme}`} key={tag} onClick={() => browseCollection(filter)}><span className="collection-icon"><Icon size={45} strokeWidth={1.2}/></span><span className="eyebrow">{tag}</span><h2>{title}</h2><p>{description}</p><span className="text-button">{t("Explore collection", "সংগ্রহটি দেখুন")}<ArrowUpRight size={18}/></span></button>)}</div>}

        {(view === "discover" || view === "collections") && <section className="newsletter"><div className="newsletter-illustration"><BookOpen size={48} strokeWidth={1.1}/><Sparkles size={17}/></div><div className="newsletter-copy"><span className="eyebrow">{t("LET GOOD THINGS FIND YOU", "ভালো কিছু পৌঁছে যাক আপনার কাছে")}</span><h2>{t("Keep a little room for learning.", "শেখার জন্য থাকুক একটু জায়গা।")}</h2><p>{t("New books, fresh collections, and a little inspiration. No noise.", "নতুন বই, নতুন সংগ্রহ, আর একটু অনুপ্রেরণা।")}</p></div>{subscribed ? <div className="subscription-success" role="status"><span><Check size={21}/></span><div><strong>{t("You're on the list!", "আপনি তালিকায় যুক্ত হয়েছেন!")}</strong><p>{t("Thanks for being part of BoiBari.", "বইবাড়ির সঙ্গী হওয়ার জন্য ধন্যবাদ।")}</p></div></div> : <form onSubmit={subscribe} className="newsletter-form"><label htmlFor="newsletter-email" className="sr-only">Email address</label><input id="newsletter-email" type="email" required maxLength={254} placeholder={t("Your email address", "আপনার ইমেইল ঠিকানা")} value={email} onChange={(e) => setEmail(e.target.value)}/><button type="submit" aria-label="Subscribe to library updates" disabled={subscribing}>{subscribing ? <LoaderCircle size={19} className="spin"/> : <ArrowRight size={20}/>}</button></form>}</section>}
        <footer className="footer"><div><span className="footer-brand"><BookOpen size={17}/> BoiBari<span>© 2026</span></span><p>{t("An independent bookshelf. A shared love for learning.", "স্বাধীন এক বইঘর। শেখার প্রতি ভালোবাসা।")}</p></div><nav aria-label="Footer"><button onClick={() => setInfo("about")}>{t("About us", "আমাদের কথা")}</button><button onClick={() => setInfo("privacy")}>{t("Privacy", "গোপনীয়তা")}</button><a href="https://nctb.gov.bd" target="_blank" rel="noopener noreferrer">{t("Official NCTB", "অফিশিয়াল এনসিটিবি")}<ArrowUpRight size={12}/></a></nav></footer>
      </main>
    </div>
    {selected && <BookDialog key={selected.book.id} book={selected.book} saved={saved.includes(selected.book.id)} startingPage={progress.find((p) => p.bookId === selected.book.id)?.page ?? 1} readImmediately={selected.reading} onClose={() => setSelected(null)} onSave={toggleSaved} onProgress={saveProgress} bn={bn}/>}
    {auth && <AuthDialog user={user} onClose={() => setAuth(false)} onAuthenticated={async () => { await loadLibrary(); notify("Welcome to your very own bookshelf."); }} onSignOut={signOut}/>}
    {info && <InfoDialog type={info} onClose={() => setInfo(null)}/>}
    {toast && <div className={`toast ${toast.error ? "toast-error" : ""}`} role="status">{toast.error ? <CircleHelp size={18}/> : <Check size={18}/>}<span>{toast.message}</span><button onClick={() => setToast(null)} aria-label="Dismiss message"><X size={15}/></button></div>}
  </div>;
}
