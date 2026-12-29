function rng(seed: string) {
  let s = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

/** Deterministic generative SVG artwork, themed by the --acc CSS variable. */
export function art(kind: string, seed: string): string {
  const r = rng(seed);
  const W = 400, H = 300;
  let g = "";
  if (kind === "rings") {
    const cx = 140 + r() * 120, cy = 100 + r() * 100;
    for (let i = 1; i < 18; i++)
      g += `<circle cx="${cx}" cy="${cy}" r="${i * 17}" fill="none" stroke="var(--acc)" stroke-opacity="${(1 - i / 20).toFixed(2)}" stroke-width="${i % 4 === 0 ? 2 : 0.7}"/>`;
    g += `<circle cx="${cx}" cy="${cy}" r="10" fill="var(--acc)"/>`;
  } else if (kind === "grid") {
    for (let y = 0; y < 12; y++)
      for (let x = 0; x < 16; x++) {
        const on = r() > 0.62;
        g += on
          ? `<rect x="${x * 25 + 2}" y="${y * 25 + 2}" width="21" height="21" rx="5" fill="var(--acc)" fill-opacity="${(0.25 + r() * 0.75).toFixed(2)}"/>`
          : `<circle cx="${x * 25 + 12}" cy="${y * 25 + 12}" r="2" fill="#fff" fill-opacity=".25"/>`;
      }
  } else if (kind === "waves") {
    for (let i = 0; i < 16; i++) {
      let d = `M0 ${H}`;
      const a = 14 + r() * 26, ph = r() * 6, base = 40 + i * 15;
      for (let x = 0; x <= W; x += 10) d += ` L${x} ${(base + Math.sin(x / 38 + ph + i * 0.25) * a).toFixed(1)}`;
      g += `<path d="${d}" fill="none" stroke="var(--acc)" stroke-opacity="${(0.15 + i / 22).toFixed(2)}" stroke-width="1.4"/>`;
    }
  } else {
    for (let i = 0; i < 34; i++) {
      const w = 20 + r() * 90, h = 20 + r() * 90, x = r() * (W - w), y = r() * (H - h), f = r() > 0.7;
      g += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${w.toFixed(0)}" height="${h.toFixed(0)}" rx="${r() > 0.5 ? 999 : 6}" fill="${f ? "var(--acc)" : "none"}" fill-opacity="${f ? (0.3 + r() * 0.7).toFixed(2) : 0}" stroke="${f ? "none" : "#fff"}" stroke-opacity=".28"/>`;
    }
  }
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="${W}" height="${H}" fill="#121214"/>${g}</svg>`;
}
