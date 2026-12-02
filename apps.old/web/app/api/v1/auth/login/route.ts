import { NextRequest, NextResponse } from "next/server";
import { checkCredentials, makeToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { dbReady } from "@/lib/store";

export async function POST(req: NextRequest) {
  await dbReady;
  const { email, password } = await req.json().catch(() => ({ email: "", password: "" }));
  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
  }
  const user = checkCredentials(String(email), String(password));
  if (!user) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }
  const res = NextResponse.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role } });
  res.cookies.set(SESSION_COOKIE, makeToken(user), sessionCookieOptions());
  return res;
}
