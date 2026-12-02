import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { User, UserRole } from "./types";
import { ensureGuestById, findUserByEmail, findUserById } from "./store";
import { verifyPassword } from "./util";

const SECRET = process.env.AUTH_SECRET || "grantworld-dev-secret-change-me-in-production";
const COOKIE = "gw_session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export interface Session { uid: string; email: string; role: UserRole; exp: number; }

function b64u(s: Buffer | string): string {
  return Buffer.from(s).toString("base64url");
}

export function signSession(s: Session): string {
  const body = b64u(JSON.stringify(s));
  const sig = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifySessionToken(token: string | undefined): Session | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = crypto.createHmac("sha256", SECRET).update(body).digest("base64url");
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const s = JSON.parse(Buffer.from(body, "base64url").toString()) as Session;
    if (s.exp < Date.now()) return null;
    return s;
  } catch {
    return null;
  }
}

export function checkCredentials(email: string, password: string): User | null {
  const user = findUserByEmail(email);
  if (!user) return null;
  return verifyPassword(password, user.passwordHash) ? user : null;
}

export function sessionCookieOptions() {
  return { httpOnly: true as const, sameSite: "lax" as const, path: "/", maxAge: MAX_AGE, secure: process.env.NODE_ENV === "production" };
}

export function makeToken(user: User): string {
  return signSession({ uid: user.id, email: user.email, role: user.role, exp: Date.now() + MAX_AGE * 1000 });
}

/** Read the current session in server components / route handlers. */
export function getSession(): Session | null {
  const store = cookies();
  return verifySessionToken(store.get(COOKIE)?.value);
}

export function getUser(): User | null {
  const s = getSession();
  if (!s) return null;
  const user = findUserById(s.uid);
  if (user) return user;
  // In-memory serverless mode: signed guest sessions survive instance
  // hand-offs by deterministically re-materializing the guest record.
  if (s.email.endsWith("@demo.local")) return ensureGuestById(s.uid, s.email);
  return null;
}

/** For server components: returns the user or redirects to /login.
 *  Layouts and pages may render in parallel — every protected page must
 *  guard itself instead of assuming the layout redirect ran first. */
export function requireUser(): User {
  const u = getUser();
  if (!u) redirect("/login");
  return u;
}

export function requireRole(...roles: UserRole[]): User {
  const u = getUser();
  if (!u) redirect("/login");
  if (!roles.includes(u.role)) redirect(u.role === "admin" ? "/admin" : u.role === "partner" ? "/partner" : "/dashboard");
  return u;
}

export const SESSION_COOKIE = COOKIE;
