import { NextResponse } from "next/server";
import { getSite } from "@/lib/store";
import { SESSION_COOKIE, verifySessionToken, sessionCookieOptions } from "@/lib/auth";

export function ok(data, init) {
  return NextResponse.json({ ok: true, ...data }, init);
}

export function fail(message, status = 400) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

/** Guard for admin API routes. Returns a 401 response when the session is missing/invalid. */
export async function requireAdmin(request) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!(await verifySessionToken(token))) {
    return fail("Not authorized. Please log in again.", 401);
  }
  return null;
}

export { sessionCookieOptions };
