import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { guard } from "@/lib/server/guard";
import { diffDetailed } from "@/lib/site";
import { HIST_ID, listHistory, readHistory, removeHistory, saveWithHistory } from "@/lib/server/content";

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
  let history;
  try {
    ({ history } = await saveWithHistory(snap, (cur, list) => {
      const at = list.find((h) => h.id === id)?.at ?? Date.now();
      return { label: `Restored version from ${new Date(at).toISOString().slice(0, 16).replace("T", " ")} UTC`, changes: diffDetailed(cur, snap) };
    }));
  } catch (e) { return NextResponse.json({ error: (e as Error).message || "Could not restore" }, { status: 500 }); }
  revalidatePath("/");
  return NextResponse.json({ site: snap, history }, { headers: H });
}

/** Delete one version ({ id }) or the whole history ({ all: true }). Your live content is not changed. */
export async function DELETE(req: Request) {
  const denied = await guard(req, true);
  if (denied) return denied;
  const body = (await req.json().catch(() => null)) as { id?: unknown; all?: unknown } | null;
  const which = body?.all === true ? "all" : typeof body?.id === "string" && HIST_ID.test(body.id) ? body.id : "";
  if (!which) return NextResponse.json({ error: "Nothing to delete" }, { status: 400 });
  try { return NextResponse.json({ history: await removeHistory(which) }, { headers: H }); }
  catch (e) { return NextResponse.json({ error: (e as Error).message || "Could not delete" }, { status: 500 }); }
}
