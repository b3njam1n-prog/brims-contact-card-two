import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import LoginForm from "@/components/admin/LoginForm";

export const dynamic = "force-dynamic";

export const metadata = { title: "Owner portal | BRIMS Heritage Resource Centre" };

export default async function AdminLoginPage() {
  const store = await cookies();
  if (await verifySessionToken(store.get(SESSION_COOKIE)?.value)) {
    redirect("/admin");
  }
  return <LoginForm />;
}
