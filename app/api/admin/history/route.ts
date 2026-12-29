import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { guard } from "@/lib/server/guard";
import { diffDetailed } from "@/lib/site";
import { addHistory, listHistory, readHistory, readSite, writeSite } from "@/lib/server/content";

export const dynamic = "force-dynamic";
const H = { "Cache-Control": "no-store" };

export async function GET(req: Request) {
  const denied = await guard(req, false);
  if (denied) return denied;
  return NextResponse.json({ history: await listHistory() }, { headers: H });
}

/** Restore a snapshot: it becomes the live site, and the restore itself is logged (so it can be undone too). */
export async function POST(req: Request) {
  const denied = await guard(req, true);
  if (denied) return denied;
  const body = (await req.json().catch(() => null)) as { id?: unknown } | null;
  const id = typeof body?.id === "string" ? body.id : "";
  const snap = await readHistory(id);
  if (!snap) return NextResponse.json({ error: "That version no longer exists" }, { status: 404 });
  const entry = (await listHistory()).find((h) => h.id === id);
  try {
    const cur = await readSite();
    if (JSON.stringify(cur) !== JSON.stringify(snap)) await writeSite(snap);
    await addHistory(snap, `Restored version from ${new Date(entry?.at ?? Date.now()).toISOString().slice(0, 16).replace("T", " ")} UTC`, diffDetailed(cur, snap));
  } catch (e) { return NextResponse.json({ error: (e as Error).message || "Could not restore" }, { status: 500 }); }
  revalidatePath("/");
  return NextResponse.json({ site: snap, history: await listHistory() }, { headers: H });
}
