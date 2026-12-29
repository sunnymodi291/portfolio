import type { Metadata } from "next";
import Portfolio from "@/components/Portfolio";
import { readSite } from "@/lib/server/content";

export async function generateMetadata(): Promise<Metadata> {
  const { data } = await readSite();
  return { title: data.meta.title };
}

export default async function Page() {
  return <Portfolio initial={await readSite()} />;
}
