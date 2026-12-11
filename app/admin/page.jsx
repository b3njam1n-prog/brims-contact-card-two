import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import { getSite, getEvents } from "@/lib/store";
import { utcToKampalaLocal, statusOf } from "@/lib/events";
import AdminDashboard from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export const metadata = { title: "Owner portal | BRIMS Heritage Resource Centre" };

export default async function AdminPage() {
  const store = await cookies();
  if (!(await verifySessionToken(store.get(SESSION_COOKIE)?.value))) {
    redirect("/admin/login");
  }

  const site = await getSite();
  const now = new Date();
  const events = (await getEvents()).map((e) => ({
    ...e,
    _status: statusOf(e, now),
    _localStart: utcToKampalaLocal(e.start),
    _localEnd: utcToKampalaLocal(e.end)
  }));

  return <AdminDashboard initialSite={site} initialEvents={events} />;
}
