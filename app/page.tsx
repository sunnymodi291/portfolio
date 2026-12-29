import type { Metadata } from "next";
import Portfolio from "@/components/Portfolio";
import { readSite } from "@/lib/server/content";

export async function generateMetadata(): Promise<Metadata> {
  const { data, accent } = await readSite();
  const c = encodeURIComponent(accent);
  return {
    title: data.meta.title,
    icons: { icon: [{ url: `/brand-icon/svg?c=${c}`, type: "image/svg+xml" }], apple: [{ url: `/brand-icon/apple?c=${c}`, sizes: "180x180", type: "image/png" }] },
  };
}

export default async function Page() {
  return <Portfolio initial={await readSite()} />;
}
