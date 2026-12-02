import Link from "next/link";
import { notFound } from "next/navigation";
import { db, getGrant, incrementView, isSaved } from "@/lib/store";
import { getUser } from "@/lib/auth";
import { fmtRange, fmtDate, deadlineLabel, countryName } from "@/lib/format";
import { DemoBadge, TypeBadge, StatusBadge } from "@/components/ui";
import { SaveButton } from "@/components/save-button";
import { TrackButton } from "@/components/track-button";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function GrantDetailsPage({ params }: { params: { slug: string } }) {
  await dbReady;
  const grant = getGrant(params.slug);
  if (!grant) notFound();
  incrementView(grant.slug);
  const user = getUser();
  const saved = user ? isSaved(user.id, grant.id) : false;
  const isAward = grant.funding_format === "award_record";
  const dl = isAward ? { text: "📄 Award record — not an open call", cls: "badge-muted" } : deadlineLabel(grant.deadline_at, grant.is_rolling);
  const cats = grant.categories.map((c) => db.categories.find((x) => x.slug === c)).filter(Boolean);
  const FMT: Record<string, string> = {
    grant: "Grant (open call)", award_record: "Award record — funded project, not an open call",
    loan: "Loan", prize: "Prize", equity: "Equity investment", mixed: "Mixed (grant + other)"
  };

  const facts: Array<[string, string]> = [
    ["Funding range", fmtRange(grant.funding_min, grant.funding_max, grant.currency)],
    ["Per application", isAward
      ? `${fmtRange(grant.funding_min, grant.funding_max, grant.currency)} — total awarded per project (register record)`
      : fmtRange(grant.funding_min, grant.funding_max, grant.currency)],
    ["Funding format", FMT[grant.funding_format || "grant"] || grant.funding_format || "—"],
    ["Co-financing", grant.co_financing_required === null ? "Not specified" : grant.co_financing_required ? "Required" : "Not required"],
    ["Eligible applicants", grant.legal_entities.join(", ") || "Any"],
    ["Target groups", grant.target_groups.join(", ") || "—"],
    ["Industries", grant.industries.join(", ") || "—"],
    ["NACE codes", grant.nace_codes.join(", ") || "—"],
    ["KVED codes", grant.kved_codes.join(", ") || "—"],
    ["Minimum company age", grant.company_age_months !== null ? `${grant.company_age_months} months` : "—"],
    ["De minimis", grant.de_minimis === null ? "Not specified" : grant.de_minimis ? "Yes" : "No"],
    ["Published", fmtDate(grant.published_at)],
    ["Opens", fmtDate(grant.opens_at)],
    ["Deadline", grant.is_rolling ? "Rolling intake" : fmtDate(grant.deadline_at)],
    ["Countries", grant.countries.map(countryName).join(", ") || "—"],
    ["Source", grant.source_id]
  ];

  return (
    <div className="shell py-10 max-w-5xl">
      <div className="flex items-center gap-2 flex-wrap mb-3">
        <TypeBadge type={grant.grant_type} />
        {grant.is_demo && <DemoBadge />}
        <StatusBadge status={grant.status} />
        {grant.verification_status === "pending" && <span className="badge badge-warn">pending verification</span>}
        <span className={`badge ${dl.cls}`}>{dl.text}</span>
      </div>

      <h1 className="text-3xl font-bold text-ink leading-tight">{grant.title}</h1>
      <p className="text-muted mt-3 whitespace-pre-line">{grant.summary}</p>

      <div className="flex flex-wrap gap-2 mt-6">
        {user && <SaveButton grantId={grant.id} initialSaved={saved} />}
        {user && <TrackButton grantId={grant.id} />}
        <Link href={`/dashboard/ai-writer?grant=${grant.id}`} className="btn btn-outline">✍️ AI Grant Writer</Link>
        <Link href={`/dashboard/budget-generator?grant=${grant.id}`} className="btn btn-outline">📊 Budget Generator</Link>
        {grant.application_url && grant.application_url.startsWith("http") && (
          <a href={`/out?slug=${grant.slug}`} target="_blank" rel="noopener noreferrer" className="btn btn-primary">Apply on official portal ↗</a>
        )}
      </div>

      <div className="grid lg:grid-cols-[1fr_320px] gap-6 mt-8 items-start">
        <div className="card card-pad">
          <h2 className="panel-title mb-3">Full description</h2>
          <p className="text-sm text-muted whitespace-pre-line leading-relaxed">{grant.full_description}</p>

          {cats.length > 0 && (
            <>
              <h2 className="panel-title mt-6 mb-3">Categories</h2>
              <div className="flex gap-2 flex-wrap">
                {cats.map((c) => <Link key={c!.slug} href={`/categories/${c!.slug}`} className="badge badge-brand">{c!.icon} {c!.name}</Link>)}
              </div>
            </>
          )}

          {grant.is_demo && (
            <div className="mt-6 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
              <strong>Demo record.</strong> This entry is sample data created to demonstrate platform functionality. It is not a real funding call. Real records enter GrantWorld only through verified official sources (ingestion pipeline) or verified donor organizations.
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <div className="card card-pad">
            <h2 className="panel-title mb-3">Key facts</h2>
            <dl className="space-y-2.5 text-sm">
              {facts.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3">
                  <dt className="text-muted shrink-0">{k}</dt>
                  <dd className="text-ink text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="card card-pad text-xs text-muted space-y-1.5">
            <div className="panel-title mb-1">Data provenance</div>
            <div>Source: <code className="kbd">{grant.source_id}</code></div>
            <div>Extraction confidence: {grant.extraction_confidence !== null ? `${Math.round(grant.extraction_confidence * 100)}%` : "—"}</div>
            <div>Verification: <StatusBadge status={grant.verification_status} /></div>
            <div>First seen: {fmtDate(grant.created_at)} · Updated: {fmtDate(grant.updated_at)}</div>
            {grant.source_url.startsWith("http") && (
              <a className="link block mt-1" href={grant.source_url} target="_blank" rel="noopener noreferrer">Open original source ↗</a>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
