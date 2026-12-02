import { NextRequest, NextResponse } from "next/server";
import { dbReady, getGrant, incrementClick } from "@/lib/store";

/** Click-through tracker: logs the outbound click, then redirects
 *  to the official application portal of the grant. */
export async function GET(req: NextRequest) {
  await dbReady;
  const slug = req.nextUrl.searchParams.get("slug") || "";
  const grant = getGrant(slug);
  if (!grant) return NextResponse.redirect(new URL("/grants", req.url));
  incrementClick(grant.id);
  const target = grant.application_url && grant.application_url.startsWith("http") ? grant.application_url : grant.source_url;
  if (!target || !target.startsWith("http")) {
    return NextResponse.redirect(new URL(`/grants/${grant.slug}`, req.url));
  }
  return NextResponse.redirect(target, 302);
}
