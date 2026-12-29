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

/** Several Redis commands in ONE HTTP round trip (Upstash /pipeline). */
async function redisMulti(cmds: (string | number)[][], kind: "pipeline" | "multi-exec" = "pipeline"): Promise<unknown[]> {
  const res = await fetch(`${URL_}/${kind}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmds),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Storage error ${res.status}`);
  const out = (await res.json()) as { result?: unknown; error?: string }[];
  const bad = out.find((r) => r.error);
  if (bad) throw new Error(bad.error);
  return out.map((r) => r.result);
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

/* ---- safe concurrent writes ----
 * Two saves can arrive at the same moment (double click, two tabs, two devices). Each save reads the history
 * index and rewrites it, so without protection one would silently overwrite the other's history entry.
 * Redis: a short-lived lock (SET NX PX) taken in the same request as the reads, released inside the final
 *        atomic MULTI/EXEC write. It expires on its own if a function dies, so it can never get stuck.
 * Files: a simple in-process queue. */
const LOCK = "sunny-portfolio:lock";
const UNLOCK = "if redis.call('get',KEYS[1])==ARGV[1] then return redis.call('del',KEYS[1]) else return 0 end";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let queue: Promise<unknown> = Promise.resolve();
const inQueue = <T,>(fn: () => Promise<T>): Promise<T> => { const r = queue.then(fn, fn); queue = r.catch(() => undefined); return r; };

type Plan = { sets: [string, string, string][]; dels: [string, string][]; history: HistoryMeta[] };
function plan(prevSite: Site, list: HistoryMeta[], json: string, rid: () => string, describe: (prev: Site, list: HistoryMeta[]) => { label: string; changes: Change[] }): Plan {
  const sets: Plan["sets"] = []; const dels: Plan["dels"] = [];
  if (!list.length) {
    const oid = rid();
    sets.push([`${IDX}:${oid}`, `history/${oid}.json`, JSON.stringify(prevSite)]);
    list = [{ id: oid, at: Date.now() - 1, label: "Original version (before your first edit)" }];
  }
  const { label, changes } = describe(prevSite, list);
  const id = rid();
  sets.push([`${IDX}:${id}`, `history/${id}.json`, json]);
  const all = [{ id, at: Date.now(), label, changes }, ...list];
  for (const old of all.slice(HIST_MAX)) dels.push([`${IDX}:${old.id}`, `history/${old.id}.json`]);
  return { sets, dels, history: all.slice(0, HIST_MAX) };
}

/**
 * Save the site + a history entry. Redis: 2 round trips (lock+read, then one atomic write that also unlocks).
 */
export async function saveWithHistory(
  next: Site,
  describe: (prev: Site, list: HistoryMeta[]) => { label: string; changes: Change[] },
): Promise<{ prev: Site; history: HistoryMeta[] }> {
  const json = JSON.stringify(next);
  if (json.length > 900_000) throw new Error("Content is too large");
  const { randomBytes } = await import("node:crypto");
  const rid = () => randomBytes(8).toString("hex");

  if (!usingRedis) {
    return inQueue(async () => {
      const prev = await readSite();
      const pl = plan(prev, await listHistory(), json, rid, describe);
      await fs.mkdir(path.join(DIR, "history"), { recursive: true });
      await Promise.all([writeSite(next), ...pl.sets.map(([, f, v]) => fs.writeFile(path.join(DIR, f), v, "utf8"))]);
      await Promise.all(pl.dels.map(([, f]) => fs.unlink(path.join(DIR, f)).catch(() => undefined)));
      await fs.writeFile(path.join(DIR, "history/index.json"), JSON.stringify(pl.history), "utf8");
      return { prev, history: pl.history };
    });
  }

  const token = rid();
  let rawSite: string | null = null; let rawIdx: string | null = null;
  for (let attempt = 0; ; attempt++) {
    const [got, a, b] = (await redisMulti([["SET", LOCK, token, "NX", "PX", 10000], ["GET", KEY], ["GET", IDX]])) as [string | null, string | null, string | null];
    if (got === "OK") { rawSite = a; rawIdx = b; break; }
    if (attempt >= 30) throw new Error("Another save is still in progress. Please try again in a moment.");
    await sleep(120 + Math.random() * 180);
  }
  try {
    let prev: Site; let list: HistoryMeta[];
    try { prev = rawSite ? normalizeSite(JSON.parse(rawSite)) : defaultSite(); } catch { prev = defaultSite(); }
    try { const arr = JSON.parse(rawIdx ?? "[]"); list = Array.isArray(arr) ? arr : []; } catch { list = []; }
    const pl = plan(prev, list, json, rid, describe);
    await redisMulti([
      ["SET", KEY, json],
      ...pl.sets.map(([k, , v]) => ["SET", k, v]),
      ["SET", IDX, JSON.stringify(pl.history)],
      ...pl.dels.map(([k]) => ["DEL", k]),
      ["EVAL", UNLOCK, 1, LOCK, token],
    ], "multi-exec");
    return { prev, history: pl.history };
  } catch (e) {
    await redis(["EVAL", UNLOCK, 1, LOCK, token]).catch(() => undefined); // never leave the lock behind
    throw e;
  }
}

/** Delete one history entry (by id) or all of them ("all"). The live site is never touched. Returns the remaining list. */
export async function removeHistory(which: string): Promise<HistoryMeta[]> {
  const pick = (list: HistoryMeta[]) => (which === "all" ? list : list.filter((h) => h.id === which));
  if (!usingRedis) {
    return inQueue(async () => {
      const list = await listHistory();
      const gone = pick(list);
      await Promise.all(gone.map((h) => fs.unlink(path.join(DIR, `history/${h.id}.json`)).catch(() => undefined)));
      const rest = list.filter((h) => !gone.includes(h));
      await fs.mkdir(path.join(DIR, "history"), { recursive: true });
      await fs.writeFile(path.join(DIR, "history/index.json"), JSON.stringify(rest), "utf8");
      return rest;
    });
  }
  const { randomBytes } = await import("node:crypto");
  const token = randomBytes(8).toString("hex");
  let rawIdx: string | null = null;
  for (let attempt = 0; ; attempt++) {
    const [got, idx] = (await redisMulti([["SET", LOCK, token, "NX", "PX", 10000], ["GET", IDX]])) as [string | null, string | null];
    if (got === "OK") { rawIdx = idx; break; }
    if (attempt >= 30) throw new Error("Another change is still in progress. Please try again in a moment.");
    await sleep(120 + Math.random() * 180);
  }
  try {
    let list: HistoryMeta[]; try { const a = JSON.parse(rawIdx ?? "[]"); list = Array.isArray(a) ? a : []; } catch { list = []; }
    const gone = pick(list);
    const rest = list.filter((h) => !gone.includes(h));
    await redisMulti([
      ...gone.map((h) => ["DEL", `${IDX}:${h.id}`]),
      ["SET", IDX, JSON.stringify(rest)],
      ["EVAL", UNLOCK, 1, LOCK, token],
    ], "multi-exec");
    return rest;
  } catch (e) {
    await redis(["EVAL", UNLOCK, 1, LOCK, token]).catch(() => undefined);
    throw e;
  }
}
