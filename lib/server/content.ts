/* Server-only persistence. Uses Upstash Redis (REST) when configured, otherwise JSON files in ./data. */
import { promises as fs } from "node:fs";
import path from "node:path";
import { defaultSite, normalizeSite, type Change, type Site } from "../site";

const KEY = "sunny-portfolio:site";
const URL_ = process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
export const usingRedis = !!(URL_ && TOKEN);
const DIR = path.join(process.cwd(), "data");

async function redis(cmd: (string | number)[]): Promise<unknown> {
  const res = await fetch(URL_!, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Storage error ${res.status}`);
  return ((await res.json()) as { result: unknown }).result;
}

export async function readSite(): Promise<Site> {
  try {
    if (usingRedis) {
      const raw = (await redis(["GET", KEY])) as string | null;
      return raw ? normalizeSite(JSON.parse(raw)) : defaultSite();
    }
    return normalizeSite(JSON.parse(await fs.readFile(path.join(DIR, "site.json"), "utf8")));
  } catch {
    return defaultSite(); // nothing saved yet (or unreadable) → built-in defaults
  }
}

export async function writeSite(site: Site): Promise<void> {
  const json = JSON.stringify(site);
  if (json.length > 900_000) throw new Error("Content is too large");
  if (usingRedis) { await redis(["SET", KEY, json]); return; }
  await fs.mkdir(DIR, { recursive: true });
  const tmp = path.join(DIR, `site.${process.pid}.tmp`);
  await fs.writeFile(tmp, json, "utf8");
  await fs.rename(tmp, path.join(DIR, "site.json"));
}

/* ---- uploaded images ---- */
export const UPLOAD_NAME = /^[a-f0-9]{24}\.(png|jpg|webp|gif)$/;
export const MIME: Record<string, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp", gif: "image/gif" };

export async function saveUpload(name: string, bytes: Buffer): Promise<void> {
  if (usingRedis) {
    if (bytes.length > 700_000) throw new Error("With hosted storage, images must be under 700 KB — use a smaller file or paste an image URL.");
    await redis(["SET", `sunny-portfolio:upload:${name}`, bytes.toString("base64")]);
    return;
  }
  await fs.mkdir(path.join(DIR, "uploads"), { recursive: true });
  await fs.writeFile(path.join(DIR, "uploads", name), bytes);
}

export async function readUpload(name: string): Promise<Buffer | null> {
  if (!UPLOAD_NAME.test(name)) return null;
  try {
    if (usingRedis) {
      const b64 = (await redis(["GET", `sunny-portfolio:upload:${name}`])) as string | null;
      return b64 ? Buffer.from(b64, "base64") : null;
    }
    return await fs.readFile(path.join(DIR, "uploads", name));
  } catch { return null; }
}

/* ---- version history (last 30 saves; snapshots stored one per key so each stays small) ---- */
export type HistoryMeta = { id: string; at: number; label: string; changes?: Change[] };
const HIST_MAX = 30;
export const HIST_ID = /^[a-f0-9]{16}$/;
const IDX = "sunny-portfolio:history";

async function kvGet(key: string, file: string): Promise<string | null> {
  try { return usingRedis ? ((await redis(["GET", key])) as string | null) : await fs.readFile(path.join(DIR, file), "utf8"); } catch { return null; }
}
async function kvSet(key: string, file: string, val: string): Promise<void> {
  if (usingRedis) { await redis(["SET", key, val]); return; }
  await fs.mkdir(path.join(DIR, "history"), { recursive: true });
  await fs.writeFile(path.join(DIR, file), val, "utf8");
}
async function kvDel(key: string, file: string): Promise<void> {
  try { if (usingRedis) await redis(["DEL", key]); else await fs.unlink(path.join(DIR, file)); } catch { /* already gone */ }
}

export async function listHistory(): Promise<HistoryMeta[]> {
  try { const a = JSON.parse((await kvGet(IDX, "history/index.json")) ?? "[]"); return Array.isArray(a) ? a : []; } catch { return []; }
}

export async function addHistory(site: Site, label: string, changes?: Change[]): Promise<void> {
  const id = (await import("node:crypto")).randomBytes(8).toString("hex");
  await kvSet(`${IDX}:${id}`, `history/${id}.json`, JSON.stringify(site));
  const list = [{ id, at: Date.now(), label, changes }, ...(await listHistory())];
  for (const old of list.slice(HIST_MAX)) await kvDel(`${IDX}:${old.id}`, `history/${old.id}.json`);
  await kvSet(IDX, "history/index.json", JSON.stringify(list.slice(0, HIST_MAX)));
}

export async function readHistory(id: string): Promise<Site | null> {
  if (!HIST_ID.test(id)) return null;
  const raw = await kvGet(`${IDX}:${id}`, `history/${id}.json`);
  try { return raw ? normalizeSite(JSON.parse(raw)) : null; } catch { return null; }
}
