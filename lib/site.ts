/* Shared (client + server) site model: content + layout + appearance. */
import { ACCENTS, DEFAULTS, SECTION_META, type Data } from "./data";

export type Site = { data: Data; order: string[]; hidden: Record<string, boolean>; accent: string };
export const SECTION_IDS = SECTION_META.map((s) => s.id as string);

type J = string | boolean | J[] | { [k: string]: J };

/** An empty value shaped like `t` (used for brand-new list items). */
export function blankOf(t: unknown): J {
  if (Array.isArray(t)) return [];
  if (typeof t === "boolean") return false;
  if (t && typeof t === "object") return Object.fromEntries(Object.entries(t).map(([k, v]) => [k, blankOf(v)]));
  return "";
}

/** Coerce arbitrary JSON into the exact shape of `t` — unknown keys dropped, wrong types replaced. */
export function coerce(t: unknown, v: unknown, blank = false): J {
  if (typeof t === "boolean") return typeof v === "boolean" ? v : blank ? false : t;
  if (typeof t === "string") return typeof v === "string" ? v : typeof v === "number" ? String(v) : blank ? "" : t;
  if (Array.isArray(t)) {
    if (!Array.isArray(v)) return blank ? [] : (structuredClone(t) as J);
    if (t.length === 0) return v.filter((x) => typeof x === "string" || (Array.isArray(x) && x.every((y) => typeof y === "string"))) as J[];
    if (typeof t[0] === "string") return v.filter((x) => typeof x === "string") as string[];
    return v.map((x) => coerce(t[0], x, true)); // item template = first default item; missing fields become blank
  }
  if (t && typeof t === "object") {
    const o: Record<string, J> = {};
    for (const k of Object.keys(t)) o[k] = coerce((t as Record<string, unknown>)[k], (v as Record<string, unknown> | undefined)?.[k], blank);
    return o;
  }
  return "";
}

export const isHex = (s: unknown): s is string => typeof s === "string" && /^#[0-9a-fA-F]{6}$/.test(s);

export function defaultSite(): Site {
  return { data: structuredClone(DEFAULTS), order: [...SECTION_IDS], hidden: {}, accent: ACCENTS[0] };
}

/** Turn anything (saved JSON, imported file, request body) into a valid Site. */
export function normalizeSite(raw: unknown): Site {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const data = coerce(DEFAULTS, r.data) as unknown as Data;
  const given = Array.isArray(r.order) ? (r.order.filter((id) => SECTION_IDS.includes(id as string)) as string[]) : [];
  const order = [...new Set(given)];
  SECTION_IDS.forEach((id, i) => {
    if (order.includes(id)) return;
    const prev = order.indexOf(SECTION_IDS[i - 1]);
    order.splice(prev >= 0 ? prev + 1 : order.length, 0, id);
  });
  const hidden: Record<string, boolean> = {};
  if (r.hidden && typeof r.hidden === "object")
    for (const id of SECTION_IDS) if ((r.hidden as Record<string, unknown>)[id] === true) hidden[id] = true;
  return { data, order, hidden, accent: isHex(r.accent) ? r.accent : ACCENTS[0] };
}

/** Human-readable list of what differs between two saved states (for the history log). */
const AREA: Record<string, string> = { meta: "page title", site: "branding", hero: "hero", marquee: "skills ticker", about: "about", work: "projects", services: "services", stack: "skills", experience: "experience", education: "education", contact: "contact" };
export function diffSummary(prev: Site, next: Site): string {
  const out: string[] = [];
  for (const k of Object.keys(AREA)) {
    const a = (prev.data as unknown as Record<string, unknown>)[k], b = (next.data as unknown as Record<string, unknown>)[k];
    if (JSON.stringify(a) !== JSON.stringify(b)) out.push(AREA[k]);
  }
  if (JSON.stringify(prev.order) !== JSON.stringify(next.order)) out.push("section order");
  if (JSON.stringify(prev.hidden) !== JSON.stringify(next.hidden)) out.push("section visibility");
  if (prev.accent !== next.accent) out.push("accent colour");
  return out.length ? "Edited " + out.join(", ") : "Saved (no content changes)";
}

/* ---- field-level change log (stored with each history entry) + single-change revert ---- */
import { label as fieldLabel } from "./labels";
type Path = (string | number)[];
export type Revert =
  | { t: "set"; p: Path; v: unknown } | { t: "del"; p: Path } | { t: "ins"; p: Path; v: unknown }
  | { t: "sort"; p: Path; keys: string[] } | { t: "order"; v: string[] } | { t: "hidden"; id: string; v: boolean } | { t: "accent"; v: string };
export type Change = { area: string; where: string; op: "edit" | "add" | "remove" | "move"; from?: string; to?: string; rv?: Revert };
const AREA_LABEL: Record<string, string> = { meta: "Page title", site: "Branding", hero: "Hero", marquee: "Skills ticker", about: "About", work: "Projects", services: "Services", stack: "Skills", experience: "Experience", education: "Education", contact: "Contact" };
const TK = ["title", "t", "role", "n", "h", "l", "kind"];
const trunc = (s: string) => (s.length > 140 ? s.slice(0, 137) + "…" : s);
const show = (v: unknown) => (typeof v === "boolean" ? (v ? "Yes" : "No") : typeof v === "string" ? trunc(v.replace(/<[^>]+>/g, "")) : "");
const isO = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const keyOf = (x: unknown): string | null => { if (isO(x)) for (const k of TK) { const v = x[k]; if (typeof v === "string" && v.trim()) return v.replace(/<[^>]+>/g, ""); } return null; };
const flat = (x: unknown) => (Array.isArray(x) ? x.join(" — ") : String(x));

function walk(a: unknown, b: unknown, path: string[], area: string, out: Change[], ap: Path, bp: Path) {
  if (JSON.stringify(a) === JSON.stringify(b)) return;
  const where = path.join(" › ");
  const dflt = typeof b === "boolean" ? false : "";
  if (typeof b === "string" || typeof b === "boolean") { out.push({ area, where, op: "edit", from: show(a), to: show(b), rv: { t: "set", p: bp, v: a ?? dflt } }); return; }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (!a.some(isO) && !b.some(isO)) {
      const sa = a.map(flat), sb = b.map(flat);
      const poolB = [...sb]; const removed: number[] = [];
      sa.forEach((x, i) => { const k = poolB.indexOf(x); if (k >= 0) poolB.splice(k, 1); else removed.push(i); });
      const poolA = [...sa]; const added: number[] = [];
      sb.forEach((x, i) => { const k = poolA.indexOf(x); if (k >= 0) poolA.splice(k, 1); else added.push(i); });
      added.forEach((i) => out.push({ area, where, op: "add", to: trunc(sb[i]), rv: { t: "del", p: [...bp, i] } }));
      removed.forEach((i) => out.push({ area, where, op: "remove", from: trunc(sa[i]), rv: { t: "ins", p: [...bp, Math.min(i, b.length)], v: a[i] } }));
      if (!added.length && !removed.length) out.push({ area, where, op: "move", to: "Reordered", rv: { t: "set", p: bp, v: a } });
      return;
    }
    const ka = a.map(keyOf), kb = b.map(keyOf);
    const unique = (k: (string | null)[]) => k.every(Boolean) && new Set(k).size === k.length;
    const mismatch = ka.filter((k, i) => k !== kb[i]).length;
    const byIndex = !(unique(ka) && unique(kb)) || (a.length === b.length && mismatch <= 1 && mismatch > 0);
    if (!byIndex) {
      b.forEach((x, i) => { const j = ka.indexOf(kb[i]); if (j < 0) out.push({ area, where: [...path, kb[i]!].join(" › "), op: "add", to: kb[i]!, rv: { t: "del", p: [...bp, i] } }); else walk(a[j], x, [...path, kb[i]!], area, out, [...ap, j], [...bp, i]); });
      a.forEach((x, j) => { if (!kb.includes(ka[j])) out.push({ area, where: [...path, ka[j]!].join(" › "), op: "remove", from: ka[j]!, rv: { t: "ins", p: [...bp, Math.min(j, b.length)], v: x } }); });
      const ca = ka.filter((k) => kb.includes(k)), cb = kb.filter((k) => ka.includes(k));
      if (JSON.stringify(ca) !== JSON.stringify(cb)) out.push({ area, where, op: "move", to: "Reordered", rv: { t: "sort", p: bp, keys: ca as string[] } });
      return;
    }
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const name = (i < a.length ? ka[i] : kb[i]) ?? kb[i] ?? ka[i] ?? `Item ${i + 1}`;
      if (i >= a.length) out.push({ area, where: [...path, name].join(" › "), op: "add", to: name, rv: { t: "del", p: [...bp, i] } });
      else if (i >= b.length) out.push({ area, where: [...path, name].join(" › "), op: "remove", from: name, rv: { t: "ins", p: [...bp, b.length], v: a[i] } });
      else walk(a[i], b[i], [...path, name], area, out, [...ap, i], [...bp, i]);
    }
    return;
  }
  if (isO(a) && isO(b)) { for (const k of Object.keys(b)) walk(a[k], b[k], k === "items" ? path : [...path, fieldLabel(k)], area, out, [...ap, k], [...bp, k]); return; }
  out.push({ area, where, op: "edit", from: show(a), to: show(b), rv: { t: "set", p: bp, v: a } });
}

/** List what differs between two states. Pass withRevert to attach the data needed to undo each change on its own. */
export function diffDetailed(prev: Site, next: Site, withRevert = false): Change[] {
  const out: Change[] = [];
  for (const k of Object.keys(AREA_LABEL)) walk((prev.data as unknown as Record<string, unknown>)[k], (next.data as unknown as Record<string, unknown>)[k], [], AREA_LABEL[k], out, [k], [k]);
  const name = (id: string) => SECTION_META.find((s) => s.id === id)?.label ?? id;
  if (JSON.stringify(prev.order) !== JSON.stringify(next.order)) out.push({ area: "Layout", where: "Section order", op: "move", from: prev.order.map(name).join(" → "), to: next.order.map(name).join(" → "), rv: { t: "order", v: prev.order } });
  for (const id of SECTION_IDS) if (!!prev.hidden[id] !== !!next.hidden[id]) out.push({ area: "Layout", where: name(id), op: "edit", from: prev.hidden[id] ? "Hidden" : "Visible", to: next.hidden[id] ? "Hidden" : "Visible", rv: { t: "hidden", id, v: !!prev.hidden[id] } });
  if (prev.accent !== next.accent) out.push({ area: "Appearance", where: "Accent colour", op: "edit", from: prev.accent, to: next.accent, rv: { t: "accent", v: prev.accent } });
  let res = out;
  if (res.length > 80) res = [...res.slice(0, 80), { area: "More", where: `…and ${res.length - 80} more changes`, op: "edit" } as Change];
  return withRevert ? res : res.map(({ rv: _rv, ...c }) => { void _rv; return c; });
}

/** Undo a single change on a copy of the site. */
export function revertChange(site: Site, c: Change): Site {
  const r = c.rv; if (!r) return site;
  const s = structuredClone(site);
  if (r.t === "order") { s.order = [...r.v]; return s; }
  if (r.t === "hidden") { if (r.v) s.hidden[r.id] = true; else delete s.hidden[r.id]; return s; }
  if (r.t === "accent") { s.accent = r.v; return s; }
  const root = s.data as unknown as Record<string, unknown>;
  const walkTo = (p: Path) => p.reduce<unknown>((o, k) => (o as Record<string | number, unknown>)?.[k], root);
  const parent = walkTo(r.p.slice(0, -1)) as Record<string | number, unknown> | unknown[] | undefined;
  const last = r.p[r.p.length - 1];
  if (!parent) return site;
  if (r.t === "set") (parent as Record<string | number, unknown>)[last] = structuredClone(r.v);
  else if (r.t === "del") (parent as unknown[]).splice(last as number, 1);
  else if (r.t === "ins") (parent as unknown[]).splice(last as number, 0, structuredClone(r.v));
  else if (r.t === "sort") {
    const arr = walkTo(r.p) as unknown[];
    const rank = (x: unknown) => { const i = r.keys.indexOf(keyOf(x) ?? ""); return i < 0 ? 1e6 : i; };
    arr.sort((x, y) => rank(x) - rank(y));
  }
  return s;
}
