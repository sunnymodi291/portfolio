"use client";
import type { CSSProperties, ElementType } from "react";
import { getP, useStore } from "@/lib/store";

type Props = { path: string; as?: ElementType; html?: boolean; className?: string; style?: CSSProperties };

/** Text bound to a path in the site content (managed from the admin dashboard). */
export default function Ed({ path, as: Tag = "span", html = false, className, style }: Props) {
  const value = useStore((s) => getP(s.data, path));
  return html ? <Tag className={className} style={style} dangerouslySetInnerHTML={{ __html: String(value ?? "") }} /> : <Tag className={className} style={style}>{String(value ?? "")}</Tag>;
}
