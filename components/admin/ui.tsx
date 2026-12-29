"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon, type IconName } from "./Icons";

type Tone = "ok" | "err" | "info";
export type ConfirmOpts = { title: string; body?: ReactNode; confirm?: string; cancel?: string; tone?: "danger" | "default" };
type Ctx = { confirm: (o: ConfirmOpts) => Promise<boolean>; toast: (t: Tone, m: string) => void };
const C = createContext<Ctx | null>(null);
export const useUI = () => { const c = useContext(C); if (!c) throw new Error("UIProvider missing"); return c; };

export function useOutside(ref: React.RefObject<HTMLElement | null>, cb: () => void, on = true) {
  useEffect(() => {
    if (!on) return;
    const h = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) cb(); };
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") cb(); };
    document.addEventListener("pointerdown", h); document.addEventListener("keydown", k);
    return () => { document.removeEventListener("pointerdown", h); document.removeEventListener("keydown", k); };
  }, [ref, cb, on]);
}

export function Modal({ onClose, children, label, wide, top }: { onClose: () => void; children: ReactNode; label: string; wide?: boolean; top?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    document.addEventListener("keydown", k, true);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k, true); document.body.style.overflow = prev; };
  }, [onClose]);
  return (
    <div className={`modal ${top ? "is-top" : ""}`} onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`modal__box ${wide ? "is-wide" : ""}`} role="dialog" aria-modal="true" aria-label={label}>{children}</div>
    </div>
  );
}

export function UIProvider({ children }: { children: ReactNode }) {
  const [dlg, setDlg] = useState<{ o: ConfirmOpts; res: (b: boolean) => void } | null>(null);
  const [toasts, setToasts] = useState<{ id: number; t: Tone; m: string }[]>([]);
  const seq = useRef(0);
  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>((res) => setDlg({ o, res })), []);
  const toast = useCallback((t: Tone, m: string) => {
    const id = ++seq.current;
    setToasts((a) => [...a.slice(-3), { id, t, m }]);
    setTimeout(() => setToasts((a) => a.filter((x) => x.id !== id)), t === "err" ? 6000 : 3800);
  }, []);
  const close = (v: boolean) => { dlg?.res(v); setDlg(null); };
  const ICON: Record<Tone, IconName> = { ok: "checkCircle", err: "alert", info: "info" };
  return (
    <C.Provider value={{ confirm, toast }}>
      {children}
      {dlg && (
        <Modal label={dlg.o.title} onClose={() => close(false)}>
          <div className={`dlg ${dlg.o.tone === "danger" ? "is-danger" : ""}`}>
            <span className="dlg__ico"><Icon n={dlg.o.tone === "danger" ? "trash" : "info"} size={20} /></span>
            <h3>{dlg.o.title}</h3>
            {dlg.o.body && <p>{dlg.o.body}</p>}
            <div className="dlg__act">
              <button className="btn" onClick={() => close(false)}>{dlg.o.cancel ?? "Cancel"}</button>
              <button className={`btn ${dlg.o.tone === "danger" ? "btn--danger-solid" : "btn--primary"}`} autoFocus onClick={() => close(true)}>{dlg.o.confirm ?? "Confirm"}</button>
            </div>
          </div>
        </Modal>
      )}
      <div className="toasts" aria-live="polite">
        {toasts.map((x) => (
          <div key={x.id} className={`toast toast--${x.t}`} role="status">
            <Icon n={ICON[x.t]} size={18} /><span>{x.m}</span>
            <button aria-label="Dismiss" onClick={() => setToasts((a) => a.filter((y) => y.id !== x.id))}><Icon n="x" size={14} /></button>
          </div>
        ))}
      </div>
    </C.Provider>
  );
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={on} aria-label={label} className={`switch ${on ? "is-on" : ""}`} onClick={() => onChange(!on)}><i /></button>;
}

export function Select({ value, options, onChange }: { value: string; options: { value: string; label: string }[]; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const shut = useCallback(() => setOpen(false), []);
  useOutside(ref, shut, open);
  const cur = options.find((o) => o.value === value);
  return (
    <div className="sel" ref={ref}>
      <button type="button" className="sel__btn" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span>{cur?.label ?? value}</span><Icon n="chevronDown" size={16} />
      </button>
      {open && (
        <ul className="pop sel__list" role="listbox">
          {options.map((o) => (
            <li key={o.value}>
              <button type="button" role="option" aria-selected={o.value === value} className={o.value === value ? "is-on" : ""} onClick={() => { onChange(o.value); setOpen(false); }}>
                <span>{o.label}</span>{o.value === value && <Icon n="check" size={15} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export type MenuItem = { label: string; icon: IconName; onClick: () => void; danger?: boolean; disabled?: boolean };
export function Menu({ items, label = "More actions" }: { items: MenuItem[]; label?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const shut = useCallback(() => setOpen(false), []);
  useOutside(ref, shut, open);
  return (
    <div className="menu" ref={ref}>
      <button type="button" className="ibtn" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}><Icon n="more" size={18} /></button>
      {open && (
        <div className="pop menu__list" role="menu">
          {items.map((it) => (
            <button key={it.label} role="menuitem" type="button" disabled={it.disabled} className={it.danger ? "is-danger" : ""} onClick={() => { setOpen(false); it.onClick(); }}>
              <Icon n={it.icon} size={16} />{it.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string; icon?: IconName }[]; onChange: (v: T) => void }) {
  return (
    <div className="seg" role="tablist">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={o.value === value} className={o.value === value ? "is-on" : ""} onClick={() => onChange(o.value)} type="button">
          {o.icon && <Icon n={o.icon} size={15} />}{o.label}
        </button>
      ))}
    </div>
  );
}
