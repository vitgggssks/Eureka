import { NextRequest, NextResponse } from "next/server";
import { addMessage } from "@/lib/store";
import { dbReady } from "@/lib/store";

export async function POST(req: NextRequest) {
  await dbReady;
  const { name, email, subject, message } = await req.json().catch(() => ({}));
  if (!name || !email || !message) {
    return NextResponse.json({ error: "name, email and message are required" }, { status: 400 });
  }
  const msg = addMessage({ name: String(name), email: String(email), subject: String(subject || "General"), message: String(message) });
  return NextResponse.json({ ok: true, id: msg.id }, { status: 201 });
}
