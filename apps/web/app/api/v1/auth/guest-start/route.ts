import { NextRequest, NextResponse } from "next/server";
import { dbReady, createGuestUser } from "@/lib/store";
import { makeToken, SESSION_COOKIE, sessionCookieOptions, verifySessionToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * FREE DEMO MODE — anonymous access without registration.
 * GET  /api/v1/auth/guest-start?next=/dashboard
 *      → provisions a guest session (if none) and redirects onward.
 *      Used as the transparent entry point for /dashboard/* deep links.
 * POST /api/v1/auth/guest
 *      → provisions a guest session and returns JSON (client retry helper).
 */
async function provision(req: NextRequest): Promise<{ user: unknown; token: string } | { existing: true }> {
  const existing = verifySessionToken(req.cookies.get(SESSION_COOKIE)?.value);
  if (existing) return { existing: true };
  const guest = createGuestUser();
  return { user: { id: guest.id, email: guest.email, name: guest.name, role: guest.role, isGuest: true }, token: makeToken(guest) };
}

export async function GET(req: NextRequest) {
  await dbReady;
  const rawNext = req.nextUrl.searchParams.get("next") || "/dashboard";
  // open-redirect guard: only local paths
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/dashboard";
  const result = await provision(req);
  // Relative Location keeps the public/proxy hostname intact (preview-safe).
  if ("existing" in result) return new NextResponse(null, { status: 307, headers: { Location: next } });
  const res = new NextResponse(null, { status: 307, headers: { Location: next } });
  res.cookies.set(SESSION_COOKIE, result.token, sessionCookieOptions());
  return res;
}

export async function POST(req: NextRequest) {
  await dbReady;
  const result = await provision(req);
  if ("existing" in result) return NextResponse.json({ ok: true, existing: true });
  const res = NextResponse.json({ ok: true, user: result.user, note: "Free demo session — no registration required." }, { status: 201 });
  res.cookies.set(SESSION_COOKIE, result.token, sessionCookieOptions());
  return res;
}
