"use client";
import { create } from "zustand";
import { defaultSite, type Site } from "./site";

export type Theme = { accent: string; editing: boolean };
interface Store { data: Site["data"]; order: string[]; hidden: Record<string, boolean>; theme: Theme }

/** Content comes from the server (see app/page.tsx) — nothing is stored in the visitor's browser. */
const d = defaultSite();
export const useStore = create<Store>()(() => ({ data: d.data, order: d.order, hidden: d.hidden, theme: { accent: d.accent, editing: false } }));

export const loadSite = (s: Site) => useStore.setState({ data: s.data, order: s.order, hidden: s.hidden, theme: { accent: s.accent, editing: false } });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const getP = (obj: any, path: string): any => path.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);

/* transient UI state */
interface UI { toast: string; say: (m: string) => void }
let toastT: ReturnType<typeof setTimeout>;
export const useUI = create<UI>((set) => ({
  toast: "",
  say: (m) => { set({ toast: m }); clearTimeout(toastT); toastT = setTimeout(() => set({ toast: "" }), 2200); },
}));
