"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, BookOpen, Check, Eye, EyeOff, LoaderCircle, LogOut, Mail, UserRound } from "lucide-react";
import Modal from "./modal";
import type { Reader } from "@/lib/types";

export default function AuthDialog({ user, onClose, onAuthenticated, onSignOut }: { user: Reader | null; onClose: () => void; onAuthenticated: () => Promise<void>; onSignOut: () => Promise<void> }) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode, name: form.get("name"), email: form.get("email"), password: form.get("password") }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Please try again.");
      await onAuthenticated(); onClose();
    } catch (error) { setError(error instanceof Error ? error.message : "Unable to connect. Please try again."); }
    finally { setBusy(false); }
  }
  if (user) return <Modal titleId="account-title" onClose={onClose} className="auth-modal"><div className="account-avatar">{user.name.slice(0, 1).toUpperCase()}</div><span className="eyebrow">YOUR READER PROFILE</span><h2 id="account-title">A little space, just for you.</h2><p className="modal-description">Your books and page bookmarks are safely synced to your account.</p><div className="profile-detail"><UserRound size={18}/><div><span>Reader name</span><strong>{user.name}</strong></div></div><div className="profile-detail"><Mail size={18}/><div><span>Email address</span><strong>{user.email}</strong></div></div><div className="account-status"><Check size={16}/> Your library is connected across devices</div><button className="secondary-button full-width" disabled={busy} onClick={async () => { setBusy(true); try { await onSignOut(); onClose(); } catch { setError("Couldn't sign out. Please try again."); } finally { setBusy(false); } }}><LogOut size={16}/>Sign out</button>{error && <p className="form-error" role="alert">{error}</p>}</Modal>;
  return <Modal titleId="auth-title" onClose={onClose} className="auth-modal"><div className="auth-logo"><BookOpen size={28}/></div><span className="eyebrow">A BOOKSHELF THAT GOES WITH YOU</span><h2 id="auth-title">Your next chapter awaits.</h2><p className="modal-description">Save your favorite books and pick up where you left off, on any device.</p><div className="auth-tabs"><button className={mode === "login" ? "active" : ""} onClick={() => { setMode("login"); setError(""); }}>Sign in</button><button className={mode === "register" ? "active" : ""} onClick={() => { setMode("register"); setError(""); }}>Create an account</button></div><form onSubmit={submit} className="auth-form" key={mode}>{mode === "register" && <label>Your name<input name="name" placeholder="What should we call you?" autoComplete="name" required minLength={2} maxLength={80}/></label>}<label>Email address<input name="email" type="email" placeholder="you@example.com" autoComplete="email" maxLength={254} required/></label><label>Password<span className="password-field"><input name="password" type={showPassword ? "text" : "password"} placeholder="At least 8 characters" autoComplete={mode === "register" ? "new-password" : "current-password"} minLength={8} maxLength={128} required/><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span></label>{error && <p className="form-error" role="alert">{error}</p>}<button className="primary-button full-width" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17}/> : <>{mode === "login" ? "Welcome back" : "Create my free account"}<ArrowRight size={17}/></>}</button></form><p className="auth-footnote">Always free. Your data stays private.<br/>You can also read and save books without an account.</p></Modal>;
}
