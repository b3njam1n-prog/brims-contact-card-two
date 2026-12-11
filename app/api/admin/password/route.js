import { verifyPassword, changePassword } from "@/lib/auth";
import { requireAdmin, ok, fail } from "@/lib/api-helpers";

export async function POST(request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const body = await request.json().catch(() => ({}));
  const current = String(body?.current || "");
  const next = String(body?.next || "");
  if (!(await verifyPassword(current))) return fail("Current password is incorrect.", 401);
  if (next.length < 8) return fail("New password must be at least 8 characters.");

  await changePassword(current, next);
  return ok({ message: "Password updated." });
}
