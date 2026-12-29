"use client";
import { useRef, useState, type PointerEvent } from "react";
import { Icon } from "./Icons";

export const reorder = <T,>(a: T[], from: number, to: number): T[] => {
  if (from === to || to < 0 || to >= a.length) return a;
  const b = [...a]; const [x] = b.splice(from, 1); b.splice(to, 0, x); return b;
};

/** Pointer-based drag-and-drop (mouse, touch, pen). Rows are direct children of `box`, each spread with `row(i)`. */
export function useSort(onMove: (from: number, to: number) => void) {
  const box = useRef<HTMLElement | null>(null);
  const [drag, setDrag] = useState<{ from: number; over: number } | null>(null);
  const rows = () => Array.from(box.current?.querySelectorAll<HTMLElement>(":scope > [data-row]") ?? []);
  const overAt = (y: number) => {
    const rs = rows(); if (!rs.length) return 0;
    for (let i = 0; i < rs.length; i++) if (y <= rs[i].getBoundingClientRect().bottom) return i;
    return rs.length - 1;
  };
  const end = (commit: boolean) => { if (commit && drag && drag.from !== drag.over) onMove(drag.from, drag.over); setDrag(null); };
  const grip = (i: number) => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setDrag({ from: i, over: i });
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (!drag) return;
      if (e.clientY < 90) scrollBy(0, -14); else if (e.clientY > innerHeight - 90) scrollBy(0, 14);
      const over = overAt(e.clientY); if (over !== drag.over) setDrag({ from: drag.from, over });
    },
    onPointerUp: () => end(true),
    onPointerCancel: () => end(false),
    onLostPointerCapture: () => { if (drag) end(false); },
  });
  const row = (i: number) => ({
    "data-row": "",
    className: !drag ? "" : drag.from === i ? "is-drag" : drag.over === i ? (drag.over > drag.from ? "is-drop-after" : "is-drop-before") : "",
  });
  return { box, grip, row, dragging: !!drag };
}

export function Grip(props: ReturnType<ReturnType<typeof useSort>["grip"]>) {
  return <button type="button" className="grip" aria-label="Drag to reorder" {...props}><Icon n="grip" size={16} /></button>;
}
