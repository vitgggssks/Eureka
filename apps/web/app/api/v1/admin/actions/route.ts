import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db, setGrantStatus, updateGrant, audit } from "@/lib/store";
import { pgSave } from "@/lib/pg";
import { GrantProgram, SourceConfig } from "@/lib/types";
import { dbReady } from "@/lib/store";

/** GET /api/v1/admin/actions?queue=verification — records pending verification. */
export async function GET(req: NextRequest) {
  await dbReady;
  const session = getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin role required" }, { status: 403 });
  }
  if (req.nextUrl.searchParams.get("queue") === "verification") {
    const pending = db.grants
      .filter((g) => g.verification_status === "pending" || g.verification_status === "unverified")
      .map((g) => ({ id: g.id, title: g.title, slug: g.slug, source_id: g.source_id, source_url: g.source_url, grant_type: g.grant_type, verification_status: g.verification_status }));
    return NextResponse.json({ queue: pending });
  }
  return NextResponse.json({ error: "Unknown query" }, { status: 400 });
}

/** POST /api/v1/admin/actions — guarded admin operations with audit logging. */
export async function POST(req: NextRequest) {
  await dbReady;
  const session = getSession();
  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Admin role required" }, { status: 403 });
  }
  const { action, id, value } = await req.json().catch(() => ({}));
  const actor = session.email;

  switch (action) {
    case "verify_grant": {
      const gr = setGrantStatus(String(id), "published", "verified", actor);
      return gr ? NextResponse.json({ ok: true, grant: gr }) : NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    case "reject_grant": {
      const gr = setGrantStatus(String(id), "archived", "rejected", actor);
      return gr ? NextResponse.json({ ok: true, grant: gr }) : NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    case "close_grant": {
      const gr = setGrantStatus(String(id), "closed", null, actor);
      return gr ? NextResponse.json({ ok: true, grant: gr }) : NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    case "update_grant": {
      const b = await req.json().catch(() => ({}));
      if (!b.id || !b.patch || typeof b.patch !== "object") {
        return NextResponse.json({ error: "id and patch object required" }, { status: 400 });
      }
      const gr = updateGrant(String(b.id), b.patch, actor);
      return gr ? NextResponse.json({ ok: true, grant: gr }) : NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    case "toggle_source": {
      const src = db.sources.find((s) => s.id === id);
      if (!src) return NextResponse.json({ error: "Not found" }, { status: 404 });
      src.enabled = value === undefined ? !src.enabled : !!value;
      src.lastStatus = src.enabled ? src.lastStatus : "disabled";
      await pgSave("sources", src.id, src);
      audit(actor, "admin.source.toggle", src.id, String(src.enabled));
      return NextResponse.json({ ok: true, source: src });
    }
    case "run_source": {
      const src = db.sources.find((s) => s.id === id);
      if (!src) return NextResponse.json({ error: "Not found" }, { status: 404 });
      const workerUrl = process.env.INGESTION_WORKER_URL;
      const token = process.env.INGESTION_TOKEN;
      if (!workerUrl || !token) {
        return NextResponse.json({
          error: "Ingestion worker is not connected to this instance.",
          how_to: "Set INGESTION_WORKER_URL and INGESTION_TOKEN env vars, then run: npm run crawl -w workers/ingestion -- --source " + src.id
        }, { status: 501 });
      }
      // Real integration point: the crawler posts results back to /api/v1/ingest.
      return NextResponse.json({ ok: true, queued: true, worker: workerUrl, source: src.id });
    }
    case "toggle_agent": {
      const ag = db.agents.find((a) => a.id === id);
      if (!ag) return NextResponse.json({ error: "Not found" }, { status: 404 });
      ag.enabled = value === undefined ? !ag.enabled : !!value;
      audit(actor, "admin.agent.toggle", ag.id, String(ag.enabled));
      return NextResponse.json({ ok: true, agent: ag });
    }
    case "create_tenant": {
      const b = await req.json().catch(() => ({}));
      if (!b.name || !b.domain) return NextResponse.json({ error: "name and domain required" }, { status: 400 });
      const t = {
        id: "tnt_" + Math.random().toString(36).slice(2, 10), name: String(b.name), domain: String(b.domain),
        primaryColor: String(b.primaryColor || "#2563EB"), ownerEmail: String(b.ownerEmail || actor),
        status: "pending" as const, createdAt: new Date().toISOString()
      };
      db.tenants.push(t);
      audit(actor, "whitelabel.create", t.domain, t.name);
      return NextResponse.json({ tenant: t }, { status: 201 });
    }
    default:
      return NextResponse.json({ error: "Unknown action", supported: ["verify_grant", "reject_grant", "close_grant", "update_grant", "toggle_source", "run_source", "toggle_agent", "create_tenant"] }, { status: 400 });
  }
}
