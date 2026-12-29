import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { COOKIE, verifyToken } from "@/lib/server/auth";

/* First gate for everything admin. Route handlers and the admin page re-check the session themselves,
   so this is defence in depth, not the only lock. */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const isLogin = pathname === "/admin/login" || pathname === "/api/admin/login";
  const authed = await verifyToken(req.cookies.get(COOKIE)?.value);

  if (!authed && !isLogin) {
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
    return NextResponse.redirect(new URL("/admin/login", req.url));
  }
  if (authed && pathname === "/admin/login") return NextResponse.redirect(new URL("/admin", req.url));

  const res = NextResponse.next();
  res.headers.set("Cache-Control", "no-store");
  res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.headers.set("X-Frame-Options", "SAMEORIGIN");
  return res;
}

export const config = { matcher: ["/admin/:path*", "/api/admin/:path*"] };
