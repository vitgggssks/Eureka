import Link from "next/link";
import { GrantProgram, GrantCategory } from "@/lib/types";
import { fmtRange, deadlineLabel, countryName } from "@/lib/format";
import { DemoBadge, TypeBadge } from "./ui";

export function GrantCard({ grant, categories }: { grant: GrantProgram; categories: GrantCategory[] }) {
  const dl = deadlineLabel(grant.deadline_at, grant.is_rolling);
  const catNames = grant.categories.map((c) => categories.find((x) => x.slug === c)?.name).filter(Boolean) as string[];
  return (
    <Link href={`/grants/${grant.slug}`} className="card card-pad block hover:border-brand transition-colors">
      <div className="flex items-center gap-2 flex-wrap mb-2">
        <TypeBadge type={grant.grant_type} />
        {grant.is_demo && <DemoBadge />}
        <span className={`badge ${dl.cls}`}>{dl.text}</span>
      </div>
      <h3 className="font-semibold text-ink leading-snug mb-1.5">{grant.title}</h3>
      <p className="text-sm text-muted line-clamp-2 mb-3">{grant.summary}</p>
      <div className="flex items-center justify-between text-xs text-muted flex-wrap gap-2">
        <span>🌍 {grant.countries.map(countryName).join(", ") || "—"}</span>
        <span className="font-semibold text-ink">💰 {fmtRange(grant.funding_min, grant.funding_max, grant.currency)}</span>
      </div>
      {catNames.length > 0 && (
        <div className="flex gap-1.5 flex-wrap mt-3">
          {catNames.slice(0, 3).map((c) => <span key={c} className="badge badge-muted">{c}</span>)}
        </div>
      )}
    </Link>
  );
}
