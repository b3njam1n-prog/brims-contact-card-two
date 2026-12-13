import crypto from "crypto";
import { readJSON, writeJSON } from "./storage";

const AUTH_KEY = "auth";
const SESSION_COOKIE = "brims_admin";
const SESSION_HOURS = 12;

/* In-memory credentials for this server instance, used only when neither the
   storage backend nor the bundled data/auth.json can provide them (e.g. a
   fresh serverless instance whose first-run write failed). */
let memoryAuth = null;

async function authData() {
  // Strict read: when the storage backend exists but fails, refuse to sign in
  // rather than accept credentials from placeholder data — a later password
  // change could otherwise overwrite the real hash.
  let data = await readJSON(AUTH_KEY, null, { strict: true });
  if (data && data.secret && data.salt && data.passwordHash) return data;
  if (memoryAuth) return memoryAuth;
  // First run: seed credentials with the default (or env) password.
  const salt = crypto.randomBytes(16).toString("hex");
  const secret = crypto.randomBytes(32).toString("hex");
  const password = process.env.BRIMS_ADMIN_PASSWORD || "brims2026";
  data = { salt, secret, passwordHash: hashPassword(password, salt) };
  try {
    await writeJSON(AUTH_KEY, data);
  } catch {
    memoryAuth = data; // keep signing in; content saves will report the storage error
  }
  return data;
}

function hashPassword(password, salt) {
  return crypto.scryptSync(String(password), salt, 32).toString("hex");
}

export async function verifyPassword(password) {
  const data = await authData();
  const candidate = hashPassword(password, data.salt);
  const a = Buffer.from(candidate, "hex");
  const b = Buffer.from(data.passwordHash, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function changePassword(current, next) {
  if (!(await verifyPassword(current))) return false;
  const data = await authData();
  data.passwordHash = hashPassword(next, data.salt);
  try {
    await writeJSON(AUTH_KEY, data);
  } catch {
    return false; // not persisted — the route reports a storage error instead of a silent loss
  }
  return true;
}

function sign(payload, secret) {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

export async function createSessionToken() {
  const data = await authData();
  const exp = Date.now() + SESSION_HOURS * 3600 * 1000;
  const payload = `${exp}`;
  return { token: `${payload}.${sign(payload, data.secret)}`, exp, maxAge: SESSION_HOURS * 3600 };
}

export async function verifySessionToken(token) {
  if (!token) return false;
  const [payload, sig] = String(token).split(".");
  if (!payload || !sig) return false;
  const data = await authData();
  const expected = sign(payload, data.secret);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  const exp = Number(payload);
  return Number.isFinite(exp) && exp > Date.now();
}

export { SESSION_COOKIE };

export function sessionCookieOptions(maxAge) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge
  };
}
