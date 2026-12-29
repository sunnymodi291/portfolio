"use client";
import { createContext, useContext, useRef, useState } from "react";
import { blankOf } from "@/lib/site";
import { label } from "@/lib/labels";
import { Grip, reorder, useSort } from "./useSort";
import { Icon } from "./Icons";
import { Menu, Select, Switch, useUI } from "./ui";

export type J = string | boolean | J[] | { [k: string]: J };
type Obj = { [k: string]: J };
export const ItemsLabel = createContext<string>("Items");

const HINTS: Record<string, string> = {
  tags: "Press Enter to add. Shown as chips on the project card.",
  image: "Shown at the top of the project card. PNG, JPG, WebP or GIF, up to 4 MB.",
  title: "Wrap words in <em> tags — or select text and press “Accent selection”.",
  big: "Select text and press “Accent selection” for the lime italic accent.",
  stack: "Comma separated, e.g. Next.js, Postgres, Tailwind.",
  years: "Small badge near the hero name, e.g. “3+ yrs”.",
};
export { label };
const TEXTAREA = new Set(["d", "summary", "big", "blurb", "leadPre", "leadPost"]);
const ACCENTABLE = new Set(["title", "big"]);
const COLS: Record<string, [string, string]> = { facts: ["Label", "Value"], metrics: ["Highlight", "Description"], links: ["Label", "URL"] };
const TITLE_KEYS = ["title", "t", "role", "n", "h", "l", "kind"];
const SUB_KEYS = ["year", "at", "when", "d", "kind", "summary", "loc"];

const isObj = (v: J): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);
const isScalar = (v: J) => typeof v === "string" || typeof v === "boolean";
const sing = (s: string) => s.replace(/(?<!s)s$/, "").toLowerCase();

function itemTitle(v: J, i: number): string {
  if (isObj(v)) for (const k of TITLE_KEYS) { const x = v[k]; if (typeof x === "string" && x.trim()) return x.replace(/<[^>]+>/g, ""); }
  return `Untitled ${i + 1}`;
}
function itemSub(v: J): string {
  if (!isObj(v)) return "";
  const parts: string[] = [];
  if (typeof v.role === "string" && typeof v.at === "string" && v.at) parts.push(v.at);
  for (const k of SUB_KEYS) { const x = v[k]; if (typeof x === "string" && x.trim() && !parts.includes(x)) { parts.push(x.replace(/<[^>]+>/g, "")); break; } }
  if (Array.isArray(v.tags) && v.tags.length) parts.push((v.tags as string[]).slice(0, 3).join(" · "));
  return parts.join(" · ");
}
const norm = (o: boolean[], n: number) => Array.from({ length: n }, (_, i) => !!o[i]);

/* ---------- page: scalar fields in one panel, every list/group in its own panel ---------- */
export function Page({ v, tpl, set }: { v: Obj; tpl: unknown; set: (v: J) => void }) {
  const keys = Object.keys(v);
  const scalars = keys.filter((k) => isScalar(v[k]));
  const rest = keys.filter((k) => !isScalar(v[k]));
  const t = (tpl ?? {}) as Record<string, unknown>;
  return (
    <div className="stack">
      {scalars.length > 0 && (
        <section className="panel">
          <header className="panel__h"><h2>Details</h2></header>
          <div className="grid">{scalars.map((k) => <Scalar key={k} k={k} v={v[k] as string | boolean} set={(nv) => set({ ...v, [k]: nv })} />)}</div>
        </section>
      )}
      {rest.map((k) => (
        <section className="panel" key={k}>
          <Field k={k} v={v[k]} tpl={t[k]} depth={0} set={(nv) => set({ ...v, [k]: nv })} />
        </section>
      ))}
    </div>
  );
}

function ObjectBody({ v, tpl, set, depth }: { v: Obj; tpl: unknown; set: (v: J) => void; depth: number }) {
  const keys = Object.keys(v);
  const scalars = keys.filter((k) => isScalar(v[k]));
  const t = (tpl ?? {}) as Record<string, unknown>;
  return (
    <div className="body">
      {scalars.length > 0 && <div className="grid">{scalars.map((k) => <Scalar key={k} k={k} v={v[k] as string | boolean} set={(nv) => set({ ...v, [k]: nv })} />)}</div>}
      {keys.filter((k) => !isScalar(v[k])).map((k) => <Field key={k} k={k} v={v[k]} tpl={t[k]} depth={depth + 1} set={(nv) => set({ ...v, [k]: nv })} />)}
    </div>
  );
}

export function Field({ k, v, tpl, set, depth = 0 }: { k: string; v: J; tpl: unknown; set: (v: J) => void; depth?: number }) {
  if (isScalar(v)) return <div className="grid"><Scalar k={k} v={v} set={set} /></div>;
  if (Array.isArray(v)) {
    const tp = tpl as unknown[] | undefined;
    if (v.every((x) => typeof x === "string") && (v.length > 0 || typeof tp?.[0] === "string" || tp?.length === 0))
      return k === "tags" ? <Chips k={k} v={v as string[]} set={set} /> : <StringList k={k} v={v as string[]} set={set} />;
    if ((v.length > 0 && v.every((x) => Array.isArray(x))) || (Array.isArray(tp?.[0]) && v.length === 0))
      return <TupleList k={k} v={v as string[][]} set={set} />;
    return <ObjectList k={k} v={v as Obj[]} tpl={tp?.[0]} set={set} depth={depth} />;
  }
  return (
    <div className="sub">
      <div className="lst__h"><h3>{label(k)}</h3></div>
      <ObjectBody v={v} tpl={tpl} set={set} depth={depth} />
    </div>
  );
}

/* ---------- scalar controls ---------- */
function FieldShell({ k, wide, children, extra }: { k: string; wide?: boolean; children: React.ReactNode; extra?: React.ReactNode }) {
  return (
    <div className={`fld ${wide ? "is-wide" : ""}`}>
      <div className="fld__top"><label className="fld__l">{label(k)}</label>{extra}</div>
      {children}
      {HINTS[k] && <p className="fld__h">{HINTS[k]}</p>}
    </div>
  );
}

function Scalar({ k, v, set }: { k: string; v: string | boolean; set: (v: string | boolean) => void }) {
  if (typeof v === "boolean")
    return (
      <div className="fld is-wide fld--switch">
        <div><label className="fld__l">{label(k)}</label></div>
        <Switch on={v} onChange={set} label={label(k)} />
      </div>
    );
  if (k === "image") return <ImageField v={v} set={set} />;
  if (k === "art")
    return (
      <FieldShell k={k}>
        <Select value={v} onChange={set} options={[{ value: "rings", label: "Rings" }, { value: "grid", label: "Grid" }, { value: "waves", label: "Waves" }]} />
      </FieldShell>
    );
  return <Text k={k} v={v} set={set} />;
}

function Text({ k, v, set }: { k: string; v: string; set: (v: string) => void }) {
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const long = TEXTAREA.has(k) || v.length > 90 || v.includes("\n");
  const accent = () => {
    const el = ref.current; if (!el) return;
    const a = el.selectionStart ?? 0, b = el.selectionEnd ?? 0;
    if (a === b) return;
    set(v.slice(0, a) + "<em>" + v.slice(a, b) + "</em>" + v.slice(b));
  };
  return (
    <FieldShell k={k} wide={long || ACCENTABLE.has(k)} extra={ACCENTABLE.has(k) && <button type="button" className="chipbtn" onMouseDown={(e) => e.preventDefault()} onClick={accent}><Icon n="sparkle" size={13} />Accent selection</button>}>
      {long
        ? <textarea ref={ref} rows={Math.min(9, Math.max(3, Math.ceil(v.length / 80)))} value={v} onChange={(e) => set(e.target.value)} />
        : <input ref={ref} value={v} onChange={(e) => set(e.target.value)} />}
    </FieldShell>
  );
}

function ImageField({ v, set }: { v: string; set: (v: string) => void }) {
  const ui = useUI();
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [url, setUrl] = useState(false);
  const ref = useRef<HTMLInputElement>(null);
  async function upload(f?: File | null) {
    if (!f) return;
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(f.type)) { ui.toast("err", "Only PNG, JPG, WebP or GIF images are allowed."); return; }
    setBusy(true);
    const fd = new FormData(); fd.append("file", f);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd }).catch(() => null);
    const j = await res?.json().catch(() => null);
    if (res?.ok && j?.url) { set(j.url); ui.toast("ok", "Image uploaded."); } else ui.toast("err", j?.error ?? "Upload failed.");
    setBusy(false);
  }
  return (
    <div className="fld is-wide">
      <div className="fld__top"><label className="fld__l">{label("image")}</label>
        <button type="button" className="chipbtn" onClick={() => setUrl((u) => !u)}><Icon n="globe" size={13} />{url ? "Hide URL" : "Use a URL"}</button>
      </div>
      <div
        className={`drop ${over ? "is-over" : ""} ${v ? "has-img" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files?.[0]); }}
      >
        {v ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={v} alt="" />
            <div className="drop__bar">
              <button type="button" className="btn btn--sm" disabled={busy} onClick={() => ref.current?.click()}><Icon n="upload" size={15} />{busy ? "Uploading…" : "Replace"}</button>
              <button type="button" className="btn btn--sm" onClick={() => set("")}><Icon n="trash" size={15} />Remove</button>
            </div>
          </>
        ) : (
          <button type="button" className="drop__empty" disabled={busy} onClick={() => ref.current?.click()}>
            <span className="drop__ico"><Icon n={busy ? "refresh" : "image"} size={22} /></span>
            <b>{busy ? "Uploading…" : "Drop an image here"}</b>
            <small>or click to browse · artwork is used when empty</small>
          </button>
        )}
      </div>
      {url && <input className="mt" value={v} placeholder="/uploads/… or https://…" onChange={(e) => set(e.target.value)} />}
      <input ref={ref} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
      {HINTS.image && <p className="fld__h">{HINTS.image}</p>}
    </div>
  );
}

/* ---------- list headers & empty state ---------- */
function ListHead({ name, count, children }: { name: string; count: number; children?: React.ReactNode }) {
  return <div className="lst__h"><div className="lst__t"><h3>{name}</h3><span className="count">{count}</span></div><div className="lst__tools">{children}</div></div>;
}
function AddBtn({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return <button type="button" className="btn btn--sm btn--primary-soft" onClick={onClick}><Icon n="plus" size={15} />{children}</button>;
}
function Empty({ icon, text, action }: { icon: "layers" | "file"; text: string; action: React.ReactNode }) {
  return <div className="empty"><span><Icon n={icon} size={22} /></span><p>{text}</p>{action}</div>;
}

/* ---------- tags as chips ---------- */
function Chips({ k, v, set }: { k: string; v: string[]; set: (v: string[]) => void }) {
  const [draft, setDraft] = useState("");
  const add = () => { const t = draft.trim(); if (t) { set([...v, t]); setDraft(""); } };
  return (
    <div className="fld is-wide">
      <div className="fld__top"><label className="fld__l">{label(k)}</label></div>
      <div className="chips" onClick={(e) => (e.currentTarget.querySelector("input") as HTMLInputElement | null)?.focus()}>
        {v.map((t, i) => (
          <span className="chip" key={i}>{t}<button type="button" aria-label={`Remove ${t}`} onClick={() => set(v.filter((_, j) => j !== i))}><Icon n="x" size={12} /></button></span>
        ))}
        <input value={draft} placeholder={v.length ? "Add another…" : "Type and press Enter"} onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); } else if (e.key === "Backspace" && !draft && v.length) set(v.slice(0, -1)); }} onBlur={add} />
      </div>
      {HINTS[k] && <p className="fld__h">{HINTS[k]}</p>}
    </div>
  );
}

/* ---------- plain string list ---------- */
function StringList({ k, v, set }: { k: string; v: string[]; set: (v: string[]) => void }) {
  const multi = k === "paras";
  const sort = useSort((f, t) => set(reorder(v, f, t)));
  const name = label(k);
  return (
    <div className="lst">
      <ListHead name={name} count={v.length}><AddBtn onClick={() => set([...v, ""])}>Add {multi ? "paragraph" : "item"}</AddBtn></ListHead>
      {v.length === 0 ? <Empty icon="file" text={`No ${name.toLowerCase()} yet.`} action={<AddBtn onClick={() => set([""])}>Add the first</AddBtn>} /> : (
        <div className="rows" ref={(el) => { sort.box.current = el; }}>
          {v.map((s, i) => (
            <div key={i} {...sort.row(i)} className={`rowx ${sort.row(i).className}`}>
              <Grip {...sort.grip(i)} />
              {multi ? <textarea rows={3} value={s} onChange={(e) => set(v.map((x, j) => (j === i ? e.target.value : x)))} />
                : <input value={s} onChange={(e) => set(v.map((x, j) => (j === i ? e.target.value : x)))} />}
              <button type="button" className="ibtn ibtn--danger" aria-label="Delete" onClick={() => set(v.filter((_, j) => j !== i))}><Icon n="trash" size={16} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- two-column rows (label/value, label/url …) ---------- */
function TupleList({ k, v, set }: { k: string; v: string[][]; set: (v: string[][]) => void }) {
  const [a, b] = COLS[k] ?? ["Field 1", "Field 2"];
  const sort = useSort((f, t) => set(reorder(v, f, t)));
  const name = label(k);
  return (
    <div className="lst">
      <ListHead name={name} count={v.length}><AddBtn onClick={() => set([...v, ["", ""]])}>Add row</AddBtn></ListHead>
      {v.length === 0 ? <Empty icon="file" text={`No ${name.toLowerCase()} yet.`} action={<AddBtn onClick={() => set([["", ""]])}>Add the first</AddBtn>} /> : (
        <div className="rows" ref={(el) => { sort.box.current = el; }}>
          {v.map((row, i) => (
            <div key={i} {...sort.row(i)} className={`rowx rowx--2 ${sort.row(i).className}`}>
              <Grip {...sort.grip(i)} />
              <input aria-label={a} value={row[0] ?? ""} placeholder={a} onChange={(e) => set(v.map((r, j) => (j === i ? [e.target.value, r[1] ?? ""] : r)))} />
              <input aria-label={b} value={row[1] ?? ""} placeholder={b} onChange={(e) => set(v.map((r, j) => (j === i ? [r[0] ?? "", e.target.value] : r)))} />
              <button type="button" className="ibtn ibtn--danger" aria-label="Delete" onClick={() => set(v.filter((_, j) => j !== i))}><Icon n="trash" size={16} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- accordion list of objects ---------- */
function ObjectList({ k, v, tpl, set, depth }: { k: string; v: Obj[]; tpl: unknown; set: (v: J) => void; depth: number }) {
  const ui = useUI();
  const ctx = useContext(ItemsLabel);
  const name = k === "items" ? ctx : label(k);
  const single = sing(name);
  const [open, setOpen] = useState<boolean[]>(() => v.map((_, i) => v.length === 1 && i === 0));
  const flags = norm(open, v.length);
  const sort = useSort((f, t) => { set(reorder(v, f, t)); setOpen(reorder(flags, f, t)); });

  const add = () => { set([...v, blankOf(v[0] ?? tpl) as Obj]); setOpen([...flags, true]); };
  const dup = (i: number) => {
    const copy = structuredClone(v[i]) as Obj;
    for (const key of TITLE_KEYS) if (typeof copy[key] === "string" && copy[key]) { copy[key] = `${copy[key]} (copy)`; break; }
    set([...v.slice(0, i + 1), copy, ...v.slice(i + 1)]);
    setOpen([...flags.slice(0, i + 1), true, ...flags.slice(i + 1)]);
    ui.toast("info", `Duplicated “${itemTitle(v[i], i)}”.`);
  };
  const del = async (i: number) => {
    const ok = await ui.confirm({ title: `Delete “${itemTitle(v[i], i)}”?`, body: "It is removed from the editor now and from the live site once you save. You can bring it back from History.", confirm: "Delete", tone: "danger" });
    if (!ok) return;
    set(v.filter((_, j) => j !== i)); setOpen(flags.filter((_, j) => j !== i));
  };
  const mv = (i: number, d: -1 | 1) => { set(reorder(v, i, i + d)); setOpen(reorder(flags, i, i + d)); };
  const allOpen = flags.every(Boolean) && v.length > 0;

  return (
    <div className={`lst ${depth > 0 ? "lst--nested" : ""}`}>
      <ListHead name={name} count={v.length}>
        {v.length > 1 && <button type="button" className="btn btn--sm btn--quiet" onClick={() => setOpen(v.map(() => !allOpen))}><Icon n={allOpen ? "collapse" : "expand"} size={15} />{allOpen ? "Collapse all" : "Expand all"}</button>}
        <AddBtn onClick={add}>Add {single}</AddBtn>
      </ListHead>
      {v.length === 0 ? <Empty icon="layers" text={`No ${name.toLowerCase()} yet.`} action={<AddBtn onClick={add}>Add your first {single}</AddBtn>} /> : (
        <div className="accs" ref={(el) => { sort.box.current = el; }}>
          {v.map((it, i) => {
            const sub = itemSub(it);
            const thumb = typeof it.image === "string" && it.image ? it.image : "";
            return (
              <div key={i} {...sort.row(i)} className={`acc ${flags[i] ? "is-open" : ""} ${sort.row(i).className}`}>
                <div className="acc__bar">
                  <Grip {...sort.grip(i)} />
                  <button type="button" className="acc__main" aria-expanded={flags[i]} onClick={() => setOpen(flags.map((f, j) => (j === i ? !f : f)))}>
                    {thumb /* eslint-disable-next-line @next/next/no-img-element */ ? <img className="acc__thumb" src={thumb} alt="" /> : <span className="acc__idx">{i + 1}</span>}
                    <span className="acc__txt"><b>{itemTitle(it, i)}</b>{sub && <small>{sub}</small>}</span>
                    <Icon n="chevronDown" size={18} className="acc__chev" />
                  </button>
                  <Menu items={[
                    { label: "Move up", icon: "arrowUp", onClick: () => mv(i, -1), disabled: i === 0 },
                    { label: "Move down", icon: "arrowDown", onClick: () => mv(i, 1), disabled: i === v.length - 1 },
                    { label: "Duplicate", icon: "copy", onClick: () => dup(i) },
                    { label: "Delete", icon: "trash", onClick: () => del(i), danger: true },
                  ]} />
                </div>
                <div className="acc__panel"><div className="acc__inner"><ObjectBody v={it} tpl={tpl ?? v[0]} depth={0} set={(nv) => set(v.map((x, j) => (j === i ? (nv as Obj) : x)))} /></div></div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
