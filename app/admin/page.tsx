import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/server/guard";
import { readSite, usingRedis } from "@/lib/server/content";
import Dashboard from "@/components/admin/Dashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await isAdmin())) redirect("/admin/login"); // checked again here — never rely on the proxy alone
  return <Dashboard initial={await readSite()} storage={usingRedis ? "redis" : "file"} />;
}
