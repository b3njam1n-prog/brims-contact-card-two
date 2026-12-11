import { NextResponse } from "next/server";
import { SESSION_COOKIE, createSessionToken, verifyPassword, sessionCookieOptions } from "@/lib/auth";
import { fail } from "@/lib/api-helpers";

export async function POST(request) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return fail("Invalid request body.");
    }
    const password = String(body?.password || "");
    if (!password) return fail("Enter your password.");

    if (!(await verifyPassword(password))) {
      return fail("Incorrect password. Try again.", 401);
    }

    const { token, maxAge } = await createSessionToken();
    const response = NextResponse.json({ ok: true });
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(maxAge));
    return response;
  } catch (error) {
    // Always answer with JSON so the login form can show the real reason
    // instead of a generic "Network error".
    return fail(`Server error while signing in: ${error?.message || "unexpected failure"}`, 500);
  }
}
