import { verifyPassword, changePassword } from "@/lib/auth";
import { requireAdmin, ok, fail } from "@/lib/api-helpers";

export async function POST(request) {
  try {
    const denied = await requireAdmin(request);
    if (denied) return denied;

    const body = await request.json().catch(() => ({}));
    const current = String(body?.current || "");
    const next = String(body?.next || "");
    if (!(await verifyPassword(current))) return fail("Current password is incorrect.", 401);
    if (next.length < 8) return fail("New password must be at least 8 characters.");

    const changed = await changePassword(current, next);
    if (!changed) {
      return fail("Could not save the new password — the storage backend rejected the write. Try again in a minute; if it keeps failing, the site's storage needs attention.", 500);
    }
    return ok({ message: "Password updated." });
  } catch (error) {
    return fail(`Server error: ${error?.message || "unexpected failure"}`, 500);
  }
}
