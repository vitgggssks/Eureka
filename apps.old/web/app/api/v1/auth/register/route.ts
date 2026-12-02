import { NextRequest, NextResponse } from "next/server";
import { createUser, findUserByEmail } from "@/lib/store";
import { makeToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { dbReady } from "@/lib/store";

export async function POST(req: NextRequest) {
  await dbReady;
  const { email, name, password, role } = await req.json().catch(() => ({}));
  if (!email || !password || String(password).length < 8) {
    return NextResponse.json({ error: "Email and password (min 8 chars) are required" }, { status: 400 });
  }
  if (findUserByEmail(String(email))) {
    return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
  }
  const safeRole = role === "partner" ? "partner" : "user";
  const user = createUser(String(email), String(name || email.split("@")[0]), String(password), safeRole);
  const res = NextResponse.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role } }, { status: 201 });
  res.cookies.set(SESSION_COOKIE, makeToken(user), sessionCookieOptions());
  return res;
}
