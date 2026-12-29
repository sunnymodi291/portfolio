"use client";
import { useState } from "react";
import { Icon } from "./Icons";

export default function LoginForm({ configured }: { configured: boolean }) {
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) }).catch(() => null);
    if (res?.ok) { window.location.href = "/admin"; return; }
    setErr((await res?.json().catch(() => null))?.error ?? "Could not reach the server.");
    setBusy(false);
  }

  return (
    <main className="login">
      <form onSubmit={submit} className="login__card" autoComplete="off">
        <span className="login__ico"><Icon n="lock" size={22} /></span>
        <h1>Admin sign in</h1>
        <p className="muted">Private area. Only the site owner can continue.</p>
        {!configured && <div className="alert"><Icon n="alert" size={18} /><span>Admin isn&apos;t configured. Set <code>ADMIN_PASSWORD</code> (10+ chars) and <code>SESSION_SECRET</code> (32+ chars) in <code>.env.local</code>, then restart.</span></div>}
        <div className="fld">
          <div className="fld__top"><label className="fld__l" htmlFor="pw">Password</label></div>
          <div className="pwd">
            <input id="pw" type={show ? "text" : "password"} value={pw} onChange={(e) => setPw(e.target.value)} autoFocus required disabled={!configured || busy} autoComplete="current-password" />
            <button type="button" className="ibtn" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow((s) => !s)}><Icon n={show ? "eyeOff" : "eye"} size={18} /></button>
          </div>
        </div>
        {err && <div className="alert" role="alert"><Icon n="alert" size={18} /><span>{err}</span></div>}
        <button className="btn btn--primary btn--lg" disabled={!configured || busy || !pw}>{busy ? "Checking…" : "Sign in"}</button>
      </form>
    </main>
  );
}
