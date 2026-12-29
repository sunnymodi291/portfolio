/* Admin authentication. Edge-safe (Web Crypto only) so the proxy can use it too.
   - one admin password (ADMIN_PASSWORD) and a signing secret (SESSION_SECRET), both from env
   - session = signed, expiring token in an httpOnly, SameSite=Strict cookie
   - fails closed: with no/weak configuration nobody can sign in */
export const COOKIE = "sm_admin";
export const TTL_SECONDS = 60 * 60 * 8;

const enc = new TextEncoder();
const secret = () => process.env.SESSION_SECRET ?? "";
export const authConfigured = () => secret().length >= 32 && (process.env.ADMIN_PASSWORD ?? "").length >= 10;

const b64u = (buf: ArrayBuffer | Uint8Array) => {
  const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = ""; for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function hmac(msg: string, key = secret()): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
function safeEqual(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
  return d === 0;
}

export async function checkPassword(input: string): Promise<boolean> {
  if (!authConfigured()) return false;
  // compare HMACs of both strings so length / timing leak nothing
  const [a, b] = await Promise.all([hmac(input), hmac(process.env.ADMIN_PASSWORD!)]);
  return safeEqual(a, b);
}

export async function createToken(): Promise<string> {
  const payload = b64u(enc.encode(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + TTL_SECONDS, n: b64u(crypto.getRandomValues(new Uint8Array(12))) })));
  return `${payload}.${b64u(await hmac(payload))}`;
}

export async function verifyToken(token: string | undefined | null): Promise<boolean> {
  if (!token || !authConfigured()) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  try {
    if (!safeEqual(await hmac(payload), fromB64u(sig))) return false;
    const { exp } = JSON.parse(new TextDecoder().decode(fromB64u(payload))) as { exp: number };
    return typeof exp === "number" && exp > Date.now() / 1000;
  } catch { return false; }
}

/** Mutating requests must come from this site's own origin (extra CSRF layer on top of SameSite=Strict). */
export function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // non-browser clients still need the cookie
  try { return new URL(origin).host === req.headers.get("host"); } catch { return false; }
}

/* ---- tiny in-memory login throttle (per server instance) ---- */
const tries = new Map<string, { n: number; reset: number }>();
export function throttle(ip: string): { ok: boolean; retryAfter: number } {
  const now = Date.now(), e = tries.get(ip);
  if (!e || e.reset < now) return { ok: true, retryAfter: 0 };
  return e.n >= 5 ? { ok: false, retryAfter: Math.ceil((e.reset - now) / 1000) } : { ok: true, retryAfter: 0 };
}
export function fail(ip: string) {
  const now = Date.now(), e = tries.get(ip);
  if (!e || e.reset < now) tries.set(ip, { n: 1, reset: now + 15 * 60_000 });
  else e.n++;
}
export const clearFails = (ip: string) => tries.delete(ip);
