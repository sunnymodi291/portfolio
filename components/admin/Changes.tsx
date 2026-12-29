"use client";
import type { Change } from "@/lib/site";
import { Icon, type IconName } from "./Icons";

const HEX = /^#[0-9a-f]{6}$/i;
type Seg = [string, string, string];
function split(from: string, to: string): { a: Seg; b: Seg } | null {
  if (!from || !to || from === to || HEX.test(from) || HEX.test(to)) return null;
  let i = 0; while (i < from.length && i < to.length && from[i] === to[i]) i++;
  let j = 0; while (j < from.length - i && j < to.length - i && from[from.length - 1 - j] === to[to.length - 1 - j]) j++;
  return { a: [from.slice(0, i), from.slice(i, from.length - j), from.slice(from.length - j)], b: [to.slice(0, i), to.slice(i, to.length - j), to.slice(to.length - j)] };
}
function Val({ v, seg }: { v?: string; seg?: Seg }) {
  if (v === undefined || v === "") return <i className="chg__empty">empty</i>;
  return (
    <span className="chg__v">
      {HEX.test(v) && <span className="chg__sw" style={{ background: v }} />}
      {seg ? <span>{seg[0]}{seg[1] && <mark>{seg[1]}</mark>}{seg[2]}</span> : v}
    </span>
  );
}
const ICON: Record<Change["op"], IconName> = { edit: "sparkle", add: "plus", remove: "trash", move: "rows" };
const WORD: Record<Change["op"], string> = { edit: "Changed", add: "Added", remove: "Removed", move: "Moved" };

export function ChangeList({ changes, onRevert }: { changes: Change[]; onRevert?: (c: Change) => void }) {
  const groups: { area: string; items: Change[] }[] = [];
  for (const c of changes) {
    let g = groups.find((x) => x.area === c.area);
    if (!g) { g = { area: c.area, items: [] }; groups.push(g); }
    g.items.push(c);
  }
  return (
    <div className="chg">
      {groups.map((g) => (
        <section key={g.area} className="chg__g">
          <h4>{g.area}<em>{g.items.length}</em></h4>
          <ul>
            {g.items.map((c, i) => (
              <li key={i} className={`chg__r chg__r--${c.op} ${onRevert && c.rv ? "has-undo" : ""}`}>
                <span className="chg__ico"><Icon n={ICON[c.op]} size={14} /></span>
                <div className="chg__t">
                  <div className="chg__where"><b>{c.where || g.area}</b><small>{WORD[c.op]}</small></div>
                  {c.op === "edit" && c.from !== undefined && (() => { const d = split(c.from, c.to ?? ""); return (
                    <div className={`chg__diff chg__diff--pair ${(c.from?.length ?? 0) <= 26 && (c.to?.length ?? 0) <= 26 ? "is-short" : ""}`}><del><Val v={c.from} seg={d?.a} /></del><Icon n="arrowDown" size={14} className="chg__arr" /><ins><Val v={c.to} seg={d?.b} /></ins></div>
                  ); })()}
                  {c.op === "add" && c.to && c.to !== c.where.split(" › ").pop() && <div className="chg__diff"><ins><Val v={c.to} /></ins></div>}
                  {c.op === "remove" && c.from && c.from !== c.where.split(" › ").pop() && <div className="chg__diff"><del><Val v={c.from} /></del></div>}
                  {c.op === "move" && (c.from ? <div className="chg__diff chg__diff--pair"><del><Val v={c.from} /></del><Icon n="arrowDown" size={14} className="chg__arr" /><ins><Val v={c.to} /></ins></div> : <div className="chg__diff"><span className="chg__v">{c.to}</span></div>)}
                </div>
                {onRevert && c.rv && <button type="button" className="chg__undo" aria-label="Discard this change" onClick={() => onRevert(c)}><Icon n="restore" size={14} />Discard</button>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
