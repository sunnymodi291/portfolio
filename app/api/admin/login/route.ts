import { NextResponse } from "next/server";
import { COOKIE, TTL_SECONDS, authConfigured, checkPassword, clearFails, createToken, fail, sameOrigin, throttle } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!authConfigured()) return NextResponse.json({ error: "Admin is not configured on this server." }, { status: 503 });

  const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const t = throttle(ip);
  if (!t.ok) return NextResponse.json({ error: `Too many attempts. Try again in ${Math.ceil(t.retryAfter / 60)} min.` }, { status: 429, headers: { "Retry-After": String(t.retryAfter) } });

  let password = "";
  try { password = String(((await req.json()) as { password?: unknown }).password ?? "").slice(0, 200); } catch { /* bad body */ }

  const ok = await checkPassword(password);
  if (!ok) {
    fail(ip);
    await new Promise((r) => setTimeout(r, 700)); // slow down guessing
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  }
  clearFails(ip);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, await createToken(), { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge: TTL_SECONDS });
  return res;
}
