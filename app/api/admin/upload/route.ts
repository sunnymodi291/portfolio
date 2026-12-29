import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { guard } from "@/lib/server/guard";
import { saveUpload } from "@/lib/server/content";

export const dynamic = "force-dynamic";
const MAX = 4 * 1024 * 1024;

function sniff(b: Buffer): "png" | "jpg" | "webp" | "gif" | null {
  if (b.length > 12 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length > 12 && b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "webp";
  if (b.length > 6 && /^GIF8[79]a$/.test(b.subarray(0, 6).toString())) return "gif";
  return null;
}

export async function POST(req: Request) {
  const denied = await guard(req, true);
  if (denied) return denied;
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file" }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: "Image must be under 4 MB" }, { status: 413 });
  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = sniff(bytes); // trust the bytes, not the filename / mime type
  if (!ext) return NextResponse.json({ error: "Only PNG, JPG, WebP or GIF images are allowed" }, { status: 415 });
  const name = `${randomBytes(12).toString("hex")}.${ext}`;
  try { await saveUpload(name, bytes); } catch (e) { return NextResponse.json({ error: (e as Error).message }, { status: 500 }); }
  return NextResponse.json({ url: `/uploads/${name}` });
}
