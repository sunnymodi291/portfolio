import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { guard } from "@/lib/server/guard";
import { readSite, saveWithHistory, usingRedis } from "@/lib/server/content";
import { diffDetailed, diffSummary, normalizeSite } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const denied = await guard(req, false);
  if (denied) return denied;
  return NextResponse.json({ site: await readSite(), storage: usingRedis ? "redis" : "file" }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(req: Request) {
  const denied = await guard(req, true);
  if (denied) return denied;
  let body: unknown;
  try {
    const text = await req.text();
    if (text.length > 1_000_000) return NextResponse.json({ error: "Payload too large" }, { status: 413 });
    body = JSON.parse(text);
  } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }

  const site = normalizeSite(body); // enforces the exact content shape
  let history;
  try {
    ({ history } = await saveWithHistory(site, (prev) => ({ label: diffSummary(prev, site), changes: diffDetailed(prev, site) })));
  } catch (e) { return NextResponse.json({ error: (e as Error).message || "Could not save" }, { status: 500 }); }
  revalidatePath("/");
  return NextResponse.json({ site, history });
}
