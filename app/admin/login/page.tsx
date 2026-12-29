import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/server/guard";
import { authConfigured } from "@/lib/server/auth";
import LoginForm from "@/components/admin/LoginForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await isAdmin()) redirect("/admin");
  return <LoginForm configured={authConfigured()} />;
}
