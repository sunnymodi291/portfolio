import { ImageResponse } from "next/og";
import { isHex } from "@/lib/site";

/** Favicon that follows the site's accent colour. Called as /brand-icon/svg?c=%23d4ff3a (or /brand-icon/apple). */
const FALLBACK = "#d4ff3a";

const svg = (c: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <style>
    .bg{fill:#0b0b0d}.ring{stroke:#fff;stroke-opacity:.1}.fg{stroke:${c}}
  </style>
  <rect class="bg" width="64" height="64" rx="16"/>
  <rect class="ring" x=".75" y=".75" width="62.5" height="62.5" rx="15.25" fill="none" stroke-width="1.5"/>
  <g class="fg" fill="none" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round">
    <path transform="translate(20.6 31.5) scale(.7407) translate(-32.27 -30.7)" stroke-width="5.94" d="M41 21.5c-1.6-4.2-6-6-10.4-5.6-5.2.5-8.6 3.6-8.1 7.4.5 3.9 4.2 5.2 9.7 6.5 5.6 1.3 9.9 3 10.3 7.4.4 4.3-3.3 7.9-9.2 8.3-5.1.4-9.4-1.7-11.3-6"/>
    <path d="M35 42.5V20.5l8 11.5 8-11.5v22"/>
  </g>
</svg>`;

export async function GET(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const q = new URL(req.url).searchParams.get("c");
  const c = isHex(q) ? q : FALLBACK;
  const cache = { "Cache-Control": "public, max-age=31536000, immutable" };

  if (kind === "svg") return new Response(svg(c), { headers: { "Content-Type": "image/svg+xml", ...cache } });
  if (kind === "apple") {
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", background: "#0b0b0d", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ color: c, fontSize: 92, fontWeight: 800, letterSpacing: -5, lineHeight: 1 }}>SM</div>
        </div>
      ),
      { width: 180, height: 180, headers: cache },
    );
  }
  return new Response("Not found", { status: 404 });
}
