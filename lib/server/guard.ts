import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { COOKIE, sameOrigin, verifyToken } from "./auth";

export async function isAdmin(): Promise<boolean> {
  return verifyToken((await cookies()).get(COOKIE)?.value);
}

/** For route handlers: returns an error response if the caller is not a signed-in admin, else null. */
export async function guard(req: Request, mutating: boolean): Promise<NextResponse | null> {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  if (mutating && !sameOrigin(req)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return null;
}
