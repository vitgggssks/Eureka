import { NextRequest, NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { createApiKey, db } from "@/lib/store";
import { pgSave } from "@/lib/pg";
import { dbReady } from "@/lib/store";

export async function GET() {
  await dbReady;
  const user = getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const keys = db.apiKeys.filter((k) => k.userId === user.id).map((k) => ({ ...k, keyHash: undefined, secretOnce: undefined }));
  return NextResponse.json({ keys });
}

export async function POST(req: NextRequest) {
  await dbReady;
  const user = getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { name } = await req.json().catch(() => ({}));
  const key = createApiKey(user.id, String(name || "API key"));
  return NextResponse.json({
    key: { id: key.id, name: key.name, prefix: key.prefix, createdAt: key.createdAt, rateLimitPerMin: key.rateLimitPerMin },
    secret: key.secretOnce,
    warning: "Store this secret now — it is shown only once."
  }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  await dbReady;
  const user = getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id");
  const key = db.apiKeys.find((k) => k.id === id && k.userId === user.id);
  if (!key) return NextResponse.json({ error: "Not found" }, { status: 404 });
  key.revoked = true;
  await pgSave("apiKeys", key.id, key);
  return NextResponse.json({ ok: true });
}
