"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DEFAULTS, SECTION_META, ACCENTS } from "@/lib/data";
import { diffDetailed, isHex, normalizeSite, revertChange, type Change, type Site } from "@/lib/site";
import { ChangeList } from "./Changes";
import { Icon, type IconName } from "./Icons";
import { Page, ItemsLabel, type J } from "./Editor";
import { Grip, reorder, useSort } from "./useSort";
import { Modal, Segmented, Switch, UIProvider, useUI } from "./ui";

type Nav = { id: string; label: string; icon: IconName; hint: string; group: string };
const NAV: Nav[] = [
  { id: "overview", label: "Overview", icon: "dashboard", hint: "A snapshot of your portfolio and what changed recently.", group: "" },
  { id: "hero", label: "Hero", icon: "sparkle", hint: "The first screen visitors see: your name, role, intro line and buttons.", group: "Content" },
  { id: "marquee", label: "Skills ticker", icon: "ticker", hint: "The scrolling strip of technologies under the hero.", group: "Content" },
  { id: "about", label: "About", icon: "user", hint: "Your story, quick facts and the three stat cards.", group: "Content" },
  { id: "work", label: "Projects", icon: "layers", hint: "Add, edit, reorder or remove projects. Drop in a screenshot for each.", group: "Content" },
  { id: "services", label: "Services", icon: "briefcase", hint: "The capability cards describing what you offer.", group: "Content" },
  { id: "stack", label: "Skills", icon: "zap", hint: "Skill groups shown in the Skills section.", group: "Content" },
  { id: "experience", label: "Experience", icon: "clock", hint: "Your work history timeline.", group: "Content" },
  { id: "education", label: "Education", icon: "cap", hint: "Degrees and certifications.", group: "Content" },
  { id: "contact", label: "Contact", icon: "mail", hint: "Your email and the link columns in the contact section.", group: "Content" },
  { id: "site", label: "Branding", icon: "tag", hint: "Show or hide the header logo, its text, and the footer year.", group: "Site" },
  { id: "meta", label: "Page title", icon: "type", hint: "The browser-tab title. Search engines use it too.", group: "Site" },
  { id: "layout", label: "Layout", icon: "rows", hint: "Drag sections into a new order, or hide the ones you don't need.", group: "Site" },
  { id: "appearance", label: "Appearance", icon: "palette", hint: "Pick the accent colour used across the whole site.", group: "Site" },
  { id: "history", label: "History", icon: "history", hint: "Every save is recorded. Restore any earlier version in one click.", group: "Data" },
  { id: "backup", label: "Backup", icon: "download", hint: "Export, import or reset all of your content.", group: "Data" },
];
const GROUPS = ["", "Content", "Site", "Data"];
const SECTION_ICON: Record<string, IconName> = { hero: "sparkle", marquee: "ticker", about: "user", work: "layers", services: "briefcase", stack: "zap", experience: "clock", education: "cap", contact: "mail" };
const sectionLabel = (id: string) => SECTION_META.find((s) => s.id === id)?.label ?? id;

type Hist = { id: string; at: number; label: string; changes?: Change[] };
const ago = (t: number) => {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return "just now"; if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60); if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} d ago`;
};
const when = (t: number) => new Date(t).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
function describe(label: string): { title: string; chips: string[]; note: string; kind: "edit" | "restore" | "start" | "none"; icon: IconName } {
  if (label.startsWith("Edited ")) return { title: "Edited your portfolio", chips: label.slice(7).split(", ").map(cap), note: "", kind: "edit", icon: "sparkle" };
  if (label.startsWith("Restored")) return { title: "Restored an earlier version", chips: [], note: label.replace(/^Restored version from /, "Version from "), kind: "restore", icon: "restore" };
  if (label.startsWith("Original")) return { title: "Original version", chips: [], note: "Before your first edit", kind: "start", icon: "file" };
  return { title: "Saved", chips: [], note: "No content changes", kind: "none", icon: "check" };
}
function dayGroups(list: Hist[]) {
  const key = (t: number) => new Date(t).toDateString();
  const today = key(Date.now()), yest = key(Date.now() - 864e5);
  const out: { day: string; items: { h: Hist; live: boolean }[] }[] = [];
  list.forEach((h, i) => {
    const k = key(h.at);
    const day = k === today ? "Today" : k === yest ? "Yesterday" : new Date(h.at).toLocaleDateString(undefined, { dateStyle: "medium" });
    let g = out[out.length - 1];
    if (!g || g.day !== day) { g = { day, items: [] }; out.push(g); }
    g.items.push({ h, live: i === 0 });
  });
  return out;
}

export default function Dashboard(props: { initial: Site; storage: "file" | "redis" }) {
  return <UIProvider><Inner {...props} /></UIProvider>;
}

function Inner({ initial, storage }: { initial: Site; storage: "file" | "redis" }) {
  const ui = useUI();
  const [site, setSite] = useState<Site>(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [tab, setTab] = useState("overview");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [frameKey, setFrameKey] = useState(0);
  const [nav, setNav] = useState(false);
  const [palette, setPalette] = useState(false);
  const [review, setReview] = useState(false);
  const [openHist, setOpenHist] = useState<string | null>(null);
  const [history, setHistory] = useState<Hist[] | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const layoutSort = useSort((f, t) => setSite((s) => ({ ...s, order: reorder(s.order, f, t) })));

  useEffect(() => { if (preview && innerWidth < 900) setDevice("mobile"); }, [preview]);
  const dirty = useMemo(() => JSON.stringify(site) !== saved, [site, saved]);
  const pending = useMemo(() => (dirty ? diffDetailed(JSON.parse(saved) as Site, site, true) : []), [dirty, saved, site]);
  useEffect(() => { if (review && !dirty) setReview(false); }, [review, dirty]);
  const current = NAV.find((n) => n.id === tab)!;

  const loadHistory = useCallback(async () => {
    const r = await fetch("/api/admin/history").catch(() => null);
    if (r?.status === 401) { window.location.href = "/admin/login"; return; }
    setHistory((await r?.json().catch(() => null))?.history ?? []);
  }, []);
  useEffect(() => { loadHistory(); }, [loadHistory]);

  const siteRef = useRef(site); siteRef.current = site;
  const inflight = useRef(false);
  const save = useCallback(async () => {
    if (inflight.current) return; // ignore double clicks / repeated Ctrl+S while a save is running
    inflight.current = true; setBusy(true);
    const sent = JSON.stringify(site);
    try {
      const res = await fetch("/api/admin/site", { method: "PUT", headers: { "Content-Type": "application/json" }, body: sent }).catch(() => null);
      if (res?.status === 401) { window.location.href = "/admin/login"; return; }
      const j = await res?.json().catch(() => null);
      if (res?.ok && j?.site) {
        setSaved(JSON.stringify(j.site));
        // keep anything typed while the save was in flight; only adopt the server copy if nothing changed meanwhile
        if (JSON.stringify(siteRef.current) === sent) setSite(j.site);
        if (j.history) setHistory(j.history);
        setFrameKey((k) => k + 1);
        ui.toast("ok", "Saved — your live site is updated.");
      } else ui.toast("err", j?.error ?? "Could not save. Check your connection and try again.");
    } finally { inflight.current = false; setBusy(false); }
  }, [site, ui]);

  const discard = useCallback(async () => {
    if (await ui.confirm({ title: "Discard unsaved changes?", body: "Everything you edited since the last save will be lost.", confirm: "Discard changes", tone: "danger" })) setSite(JSON.parse(saved));
  }, [ui, saved]);

  const logout = useCallback(async () => {
    if (dirty && !(await ui.confirm({ title: "Sign out with unsaved changes?", body: "Your unsaved edits will be lost.", confirm: "Sign out anyway", tone: "danger" }))) return;
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => null);
    window.onbeforeunload = null; window.location.href = "/admin/login";
  }, [dirty, ui]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "s") { e.preventDefault(); if (dirty && !busy) save(); }
      if (mod && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((p) => !p); }
    };
    const leave = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } };
    addEventListener("keydown", key); addEventListener("beforeunload", leave);
    return () => { removeEventListener("keydown", key); removeEventListener("beforeunload", leave); };
  }, [dirty, busy, save]);

  const go = (id: string) => { setTab(id); setNav(false); setPalette(false); scrollTo({ top: 0 }); };
  const setData = (key: string, v: J) => setSite((s) => ({ ...s, data: { ...s.data, [key]: v } as Site["data"] }));

  async function removeVersion(h: Hist | "all") {
    const all = h === "all";
    if (!(await ui.confirm({
      title: all ? "Delete all history?" : "Delete this version?",
      body: all ? "Every saved version is removed and cannot be restored. Your live site and current content are not changed." : <>“{h.label}” is removed from history and cannot be restored. Your live site is not changed.</>,
      confirm: all ? "Delete all" : "Delete version", tone: "danger",
    }))) return;
    if (inflight.current) return;
    inflight.current = true; setBusy(true);
    try {
      const r = await fetch("/api/admin/history", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify(all ? { all: true } : { id: h.id }) }).catch(() => null);
      if (r?.status === 401) { window.location.href = "/admin/login"; return; }
      const j = await r?.json().catch(() => null);
      if (r?.ok && j?.history) { setHistory(j.history); setOpenHist(null); ui.toast("ok", all ? "History cleared." : "Version deleted."); }
      else ui.toast("err", j?.error ?? "Could not delete.");
    } finally { inflight.current = false; setBusy(false); }
  }

  async function restore(h: Hist) {
    if (!(await ui.confirm({ title: "Restore this version?", body: <>“{h.label}” from {when(h.at)} goes live immediately.{dirty && <> <b>Your unsaved changes will be lost.</b></>} The restore is logged, so you can undo it.</>, confirm: "Restore version" }))) return;
    if (inflight.current) return;
    inflight.current = true; setBusy(true);
    try {
      const r = await fetch("/api/admin/history", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: h.id }) }).catch(() => null);
      if (r?.status === 401) { window.location.href = "/admin/login"; return; }
      const j = await r?.json().catch(() => null);
      if (r?.ok && j?.site) { setSite(j.site); setSaved(JSON.stringify(j.site)); setHistory(j.history); setFrameKey((k) => k + 1); ui.toast("ok", "Version restored — your live site is updated."); }
      else ui.toast("err", j?.error ?? "Could not restore that version.");
    } finally { inflight.current = false; setBusy(false); }
  }

  function exportJson() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(site, null, 2)], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = `portfolio-content-${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(url);
    ui.toast("ok", "Backup downloaded.");
  }
  async function importJson(f?: File | null) {
    if (!f) return;
    try { setSite(normalizeSite(JSON.parse(await f.text()))); ui.toast("info", "Imported into the editor. Review it, then press Save."); }
    catch { ui.toast("err", "That file isn't valid portfolio JSON."); }
  }
  async function reset() {
    if (await ui.confirm({ title: "Reset all content to defaults?", body: "Replaces everything in the editor with the built-in starter content. Nothing is published until you press Save.", confirm: "Reset content", tone: "danger" })) { setSite(normalizeSite({})); ui.toast("info", "Reset in the editor. Press Save to publish."); }
  }

  const counts = { projects: site.data.work.items.length, services: site.data.services.items.length, skills: site.data.stack.groups.reduce((n, g) => n + g.items.length, 0), jobs: site.data.experience.items.length, edu: site.data.education.items.length };
  const hiddenCount = site.order.filter((id) => site.hidden[id]).length;
  const last = history?.[0];

  return (
    <div className={`shell ${preview ? "has-preview" : ""}`}>
      {nav && <div className="scrim" onClick={() => setNav(false)} />}
      <aside className={`side ${nav ? "is-open" : ""}`}>
        <div className="side__head">
          <div className="side__top">
            <button className="brand" onClick={() => go("overview")} aria-label="Go to overview"><span className="brand__mark">{(site.data.site.logo || "S").charAt(0).toUpperCase()}</span><span className="brand__txt"><b>{site.data.site.logo}</b><small><i />Portfolio admin</small></span></button>
            <a className="ibtn side__ext" href="/" target="_blank" rel="noopener" aria-label="View live site"><Icon n="external" size={18} /></a>
            <button className="ibtn side__x" aria-label="Close menu" onClick={() => setNav(false)}><Icon n="x" size={18} /></button>
          </div>
          <button className="searchbtn" onClick={() => setPalette(true)}><Icon n="search" size={16} /><span>Search…</span><kbd>Ctrl K</kbd></button>
        </div>
        <nav className="side__nav">
          {GROUPS.map((g) => (
            <div key={g || "top"} className="side__grp">
              {g && <div className="side__h">{g}</div>}
              {NAV.filter((n) => n.group === g).map((n) => (
                <button key={n.id} className={`navi ${tab === n.id ? "is-on" : ""}`} onClick={() => go(n.id)} aria-current={tab === n.id ? "page" : undefined}>
                  <Icon n={n.icon} size={18} />{n.label}
                  {n.id === "history" && history && history.length > 0 && <em>{history.length}</em>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="side__foot">
          <a className="navi" href="/" target="_blank" rel="noopener"><Icon n="external" size={18} />View live site</a>
          <button className="navi navi--out" onClick={logout}><Icon n="logout" size={18} />Sign out</button>
        </div>
      </aside>

      <div className="col">
        <header className="bar">
          <button className="ibtn bar__burger" aria-label="Open menu" onClick={() => setNav(true)}><Icon n="menu" size={20} /></button>
          <div className="crumb"><span>Admin</span><Icon n="chevronRight" size={14} /><b>{current.label}</b></div>
          <div className="bar__r">
            {dirty ? (
              <button className="state is-dirty" onClick={() => setReview(true)} aria-label="Review unsaved changes"><i />{busy ? "Saving…" : `${pending.length || ""} unsaved change${pending.length === 1 ? "" : "s"}`.trim()}<em className="state__n">{pending.length}</em><Icon n="chevronRight" size={14} /></button>
            ) : (
              <span className="state"><i />{busy ? "Saving…" : "All changes saved"}</span>
            )}
            <button className={`ibtn ${preview ? "is-on" : ""}`} aria-label="Toggle preview" data-tip="Preview" onClick={() => setPreview((p) => !p)}><Icon n="eye" size={18} /></button>
            <button className="btn bar__discard" disabled={!dirty || busy} onClick={discard}>Discard</button>
            <button className="btn btn--primary" disabled={!dirty || busy} onClick={save}><Icon n="check" size={16} />{busy ? "Saving…" : "Save"}</button>
          </div>
        </header>

        <main className="main">
          <div className="phead">
            <span className="phead__ico"><Icon n={current.icon} size={22} /></span>
            <div><h1>{tab === "overview" ? "Welcome back" : current.label}</h1><p>{current.hint}</p></div>
          </div>

          {tab === "overview" && (
            <div className="stack">
              <div className="stats">
                {([["Projects", counts.projects, "work", "layers"], ["Services", counts.services, "services", "briefcase"], ["Skills listed", counts.skills, "stack", "zap"], ["Jobs", counts.jobs, "experience", "clock"], ["Education", counts.edu, "education", "cap"]] as [string, number, string, IconName][]).map(([l, n, id, ic]) => (
                  <button key={l} className="stat" onClick={() => go(id)}><span className="stat__ico"><Icon n={ic} size={18} /></span><b>{n}</b><small>{l}</small></button>
                ))}
              </div>
              <div className="two">
                <section className="panel">
                  <header className="panel__h"><h2>Quick actions</h2></header>
                  <div className="qa">
                    <button onClick={() => go("work")}><Icon n="plus" size={18} /><span><b>Add a project</b><small>Show off new work</small></span></button>
                    <button onClick={() => go("experience")}><Icon n="plus" size={18} /><span><b>Add experience</b><small>Extend your timeline</small></span></button>
                    <button onClick={() => go("layout")}><Icon n="rows" size={18} /><span><b>Reorder sections</b><small>Drag into a new order</small></span></button>
                    <button onClick={() => go("appearance")}><Icon n="palette" size={18} /><span><b>Change accent colour</b><small>Re-theme the site</small></span></button>
                  </div>
                </section>
                <section className="panel">
                  <header className="panel__h"><h2>Recent activity</h2><button className="link" onClick={() => go("history")}>View all</button></header>
                  {history === null ? <p className="muted">Loading…</p> : history.length === 0 ? <p className="muted">No saves yet. Your first save appears here.</p> : (
                    <ul className="feed">{history.slice(0, 4).map((h) => <li key={h.id}><i /><div><b>{h.label}</b><small>{ago(h.at)}</small></div></li>)}</ul>
                  )}
                </section>
              </div>
              <section className="panel facts">
                <div className="fact"><span className="fact__i"><Icon n="clock" size={17} /></span><div><small>Last saved</small><b>{last ? ago(last.at) : "Never"}</b></div></div>
                <div className="fact"><span className="fact__i"><Icon n="eyeOff" size={17} /></span><div><small>Hidden sections</small><b>{hiddenCount}</b></div></div>
                <div className="fact"><span className="fact__i"><Icon n="database" size={17} /></span><div><small>Storage</small><b>{storage === "redis" ? "Upstash Redis" : "Local file"}</b></div></div>
                <div className="fact fact--keys"><span className="fact__i"><Icon n="command" size={17} /></span><div><small>Shortcuts</small><span className="keys"><span><kbd>Ctrl</kbd><kbd>S</kbd>Save</span><span><kbd>Ctrl</kbd><kbd>K</kbd>Search</span></span></div></div>
              </section>
              {storage === "file" && <p className="note"><Icon n="info" size={15} />Edits are saved to a file on this server. On serverless hosts like Vercel the disk is read-only, so add the Upstash variables to keep your edits.</p>}
            </div>
          )}

          {tab === "layout" && (
            <section className="panel">
              <header className="panel__h"><h2>Section order</h2><span className="muted">Top to bottom on the site</span></header>
              <div className="rows" ref={(el) => { layoutSort.box.current = el; }}>
                {site.order.map((id, i) => (
                  <div key={id} {...layoutSort.row(i)} className={`rowx rowx--sec ${site.hidden[id] ? "is-off" : ""} ${layoutSort.row(i).className}`}>
                    <Grip {...layoutSort.grip(i)} />
                    <span className="rowx__ico"><Icon n={SECTION_ICON[id] ?? "rows"} size={18} /></span>
                    <span className="rowx__t"><b>{sectionLabel(id)}</b><small>{site.hidden[id] ? "Hidden from visitors" : `Position ${i + 1}`}</small></span>
                    <Switch on={!site.hidden[id]} label={`Show ${sectionLabel(id)}`} onChange={(v) => setSite((s) => ({ ...s, hidden: { ...s.hidden, [id]: !v } }))} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {tab === "appearance" && (
            <div className="two">
              <section className="panel">
                <header className="panel__h"><h2>Accent colour</h2></header>
                <div className="swatches">
                  {ACCENTS.map((c) => (
                    <button key={c} className={site.accent.toLowerCase() === c ? "is-on" : ""} style={{ background: c }} onClick={() => setSite((s) => ({ ...s, accent: c }))} aria-label={`Accent ${c}`}><Icon n="check" size={18} /></button>
                  ))}
                </div>
                <div className="fld"><div className="fld__top"><label className="fld__l">Custom colour</label></div>
                  <div className="hex">
                    <input type="color" aria-label="Pick colour" value={site.accent} onChange={(e) => setSite((s) => ({ ...s, accent: e.target.value }))} />
                    <input value={site.accent} spellCheck={false} onChange={(e) => { const v = e.target.value; if (isHex(v)) setSite((s) => ({ ...s, accent: v })); else setSite((s) => ({ ...s })); }} aria-label="Hex value" />
                  </div>
                  <p className="fld__h">Use a bright colour — it sits on a near-black background.</p>
                </div>
              </section>
              <section className="panel">
                <header className="panel__h"><h2>Preview</h2></header>
                <div className="mock" style={{ ["--a" as string]: site.accent }}>
                  <small>Hello, I&apos;m</small><h3>Sunny <em>Modi</em></h3>
                  <p>Frontend developer building fast, polished interfaces.</p>
                  <div><span className="mock__b">See my projects</span><span className="mock__g">Get in touch</span></div>
                </div>
              </section>
            </div>
          )}

          {tab === "history" && (
            <section className="panel hist">
              {history === null ? <p className="muted">Loading…</p> : history.length === 0 ? (
                <div className="empty"><span><Icon n="history" size={22} /></span><p>No saves yet. Your first save creates the first entry.</p></div>
              ) : (
                <>
                <div className="hist__top"><span>{history.length} saved version{history.length === 1 ? "" : "s"}</span><button className="btn btn--sm btn--danger" disabled={busy} onClick={() => removeVersion("all")}><Icon n="trash" size={15} />Delete all</button></div>
                <div className="hist__days">
                  {dayGroups(history).map((g) => (
                    <div className="hist__day" key={g.day}>
                      <h3>{g.day}</h3>
                      <ol className="hist__list">
                        {g.items.map(({ h, live }) => {
                          const d = describe(h.label);
                          return (
                            <li key={h.id} className={live ? "is-live" : ""}>
                              <span className={`hist__dot hist__dot--${d.kind}`}><Icon n={d.icon} size={15} /></span>
                              <div className="hist__body">
                                <b>{d.title}{h.changes && h.changes.length > 0 && <em className="hist__n">{h.changes.length} change{h.changes.length === 1 ? "" : "s"}</em>}</b>
                                {d.chips.length > 0 && <div className="hist__chips">{d.chips.map((c) => <span key={c}>{c}</span>)}</div>}
                                {d.note && <small className="hist__note">{d.note}</small>}
                                <small>{new Date(h.at).toLocaleTimeString(undefined, { timeStyle: "short" })} · {ago(h.at)}</small>
                                {h.changes && h.changes.length > 0 && <button className="hist__more" aria-expanded={openHist === h.id} onClick={() => setOpenHist(openHist === h.id ? null : h.id)}><Icon n="chevronDown" size={14} />{openHist === h.id ? "Hide details" : "Show what changed"}</button>}
              </div>
                              <div className="hist__act">{live ? <span className="badge">Live now</span> : <button className="btn btn--sm" disabled={busy} onClick={() => restore(h)}><Icon n="restore" size={15} />Restore</button>}<button className="ibtn ibtn--sm hist__del" aria-label="Delete this version" title="Delete this version" disabled={busy} onClick={() => removeVersion(h)}><Icon n="trash" size={16} /></button></div>
                              {openHist === h.id && h.changes && <div className="hist__detail"><ChangeList changes={h.changes} /></div>}
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  ))}
                </div>
                </>
              )}
              <p className="note"><Icon n="info" size={15} />The last 30 saves are kept. Restoring is logged too, so you can always go back again.</p>
            </section>
          )}

          {tab === "backup" && (
            <div className="stack">
              <div className="two">
                <section className="panel card-a">
                  <span className="card-a__ico"><Icon n="download" size={20} /></span>
                  <h2>Export</h2><p className="muted">Download all content, order and colours as one JSON file.</p>
                  <button className="btn btn--primary" onClick={exportJson}><Icon n="download" size={16} />Download backup</button>
                </section>
                <section className="panel card-a" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); importJson(e.dataTransfer.files?.[0]); }}>
                  <span className="card-a__ico"><Icon n="upload" size={20} /></span>
                  <h2>Import</h2><p className="muted">Load a backup into the editor. Nothing goes live until you save.</p>
                  <button className="btn" onClick={() => fileRef.current?.click()}><Icon n="upload" size={16} />Choose file…</button>
                  <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => { importJson(e.target.files?.[0]); e.target.value = ""; }} />
                </section>
              </div>
              <section className="panel danger">
                <div><h2>Reset to defaults</h2><p className="muted">Replace everything in the editor with the built-in starter content.</p></div>
                <button className="btn btn--danger" onClick={reset}><Icon n="refresh" size={16} />Reset content</button>
              </section>
            </div>
          )}

          {!["overview", "layout", "appearance", "history", "backup"].includes(tab) && (
            <ItemsLabel.Provider value={current.label}>
              <Page v={site.data[tab as keyof Site["data"]] as unknown as { [k: string]: J }} tpl={DEFAULTS[tab as keyof typeof DEFAULTS]} set={(v) => setData(tab, v)} />
            </ItemsLabel.Provider>
          )}
        </main>
      </div>

      {preview && (
        <aside className="prev">
          <div className="prev__bar">
            <b>Live preview</b>
            {dirty && <button className="btn btn--sm btn--primary prev__save" disabled={busy} onClick={save}><Icon n="check" size={15} />Save</button>}
            <Segmented value={device} onChange={setDevice} options={[{ value: "desktop", label: "Desktop", icon: "monitor" }, { value: "mobile", label: "Mobile", icon: "phone" }]} />
            <button className="ibtn" aria-label="Reload preview" onClick={() => setFrameKey((k) => k + 1)}><Icon n="refresh" size={17} /></button>
            <button className="ibtn" aria-label="Close preview" onClick={() => setPreview(false)}><Icon n="x" size={18} /></button>
          </div>
          <p className="note prev__note"><Icon n="info" size={14} />{dirty ? "You have unsaved changes — save to see them here." : "Shows your saved, live site."}</p>
          <PreviewFrame device={device} frameKey={frameKey} />
        </aside>
      )}

      {review && (
        <Modal label="Unsaved changes" onClose={() => setReview(false)} wide>
          <div className="rev">
            <div className="rev__h"><div><h3>Unsaved changes</h3><p>{pending.length} change{pending.length === 1 ? "" : "s"} since your last save</p></div><button className="ibtn" aria-label="Close" onClick={() => setReview(false)}><Icon n="x" size={18} /></button></div>
            <div className="rev__body">{pending.length ? <ChangeList changes={pending} onRevert={(c) => { setSite((cur) => revertChange(cur, c)); ui.toast("info", "Change discarded."); }} /> : <p className="muted">Nothing to show.</p>}</div>
            <div className="rev__f"><button className="btn btn--danger" onClick={() => { setReview(false); discard(); }}>Discard all</button><button className="btn btn--primary" disabled={busy} onClick={() => { setReview(false); save(); }}><Icon n="check" size={16} />Save changes</button></div>
          </div>
        </Modal>
      )}

      {palette && <Palette onClose={() => setPalette(false)} go={go} actions={[
        { label: "Save changes", icon: "check", run: () => { setPalette(false); if (dirty) save(); }, off: !dirty },
        { label: preview ? "Hide preview" : "Show preview", icon: "eye", run: () => { setPalette(false); setPreview((p) => !p); } },
        { label: "View live site", icon: "external", run: () => { setPalette(false); window.open("/", "_blank"); } },
        { label: "Sign out", icon: "logout", run: () => { setPalette(false); logout(); } },
      ]} />}
    </div>
  );
}

/** Renders the site at a real desktop (1280px) or phone (390px) width and scales it to fit the panel. */
function PreviewFrame({ device, frameKey }: { device: "desktop" | "mobile"; frameKey: number }) {
  const stage = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = stage.current; if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el); setBox({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);
  const flush = box.w > 0 && box.w < 520;
  const W = device === "desktop" ? 1280 : flush ? box.w : 390;
  const pad = flush ? 0 : 24;
  const scale = box.w ? Math.min(1, (box.w - pad) / W) : 1;
  const H = box.h ? (box.h - pad) / scale : 800;
  return (
    <div className="prev__stage" ref={stage}>
      <div className={`prev__dev ${device === "mobile" ? "is-mobile" : ""} ${flush ? "is-flush" : ""}`} style={{ width: W * scale, height: box.h ? box.h - pad : undefined }}>
        <iframe key={frameKey} src="/" title="Site preview" style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: "0 0" }} />
      </div>
    </div>
  );
}

function Palette({ onClose, go, actions }: { onClose: () => void; go: (id: string) => void; actions: { label: string; icon: IconName; run: () => void; off?: boolean }[] }) {
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const items = [
    ...NAV.map((n) => ({ label: n.label, group: "Go to", icon: n.icon, run: () => go(n.id), off: false })),
    ...actions.map((a) => ({ ...a, group: "Actions" })),
  ].filter((x) => !x.off && x.label.toLowerCase().includes(q.trim().toLowerCase()));
  const idx = Math.min(i, Math.max(0, items.length - 1));
  return (
    <Modal label="Search" onClose={onClose} top>
      <div className="pal">
        <div className="pal__in"><Icon n="search" size={18} /><input autoFocus placeholder="Jump to a section or run an action…" value={q}
          onChange={(e) => { setQ(e.target.value); setI(0); }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") { e.preventDefault(); setI(Math.min(idx + 1, items.length - 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setI(Math.max(idx - 1, 0)); }
            if (e.key === "Enter") items[idx]?.run();
          }} /><kbd>Esc</kbd></div>
        <div className="pal__list">
          {items.length === 0 && <p className="muted pal__none">Nothing matches “{q}”.</p>}
          {items.map((x, n) => (
            <div key={x.group + x.label} className="pal__row">
              {(n === 0 || items[n - 1].group !== x.group) && <div className="pal__grp">{x.group}</div>}
              <button className={n === idx ? "is-on" : ""} onMouseEnter={() => setI(n)} onClick={x.run}>
                <Icon n={x.icon} size={17} /><span>{x.label}</span>{n === idx && <kbd>↵</kbd>}
              </button>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
