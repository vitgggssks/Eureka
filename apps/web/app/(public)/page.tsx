import Link from "next/link";
import { db, platformStats, recentGrants, closingSoon, popularGrants } from "@/lib/store";
import { HeroSearch } from "@/components/hero-search";
import { GrantCard } from "@/components/grant-card";
import { SectionTitle, Stat } from "@/components/ui";
import { countryName, fmtMoneyCompact } from "@/lib/format";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await dbReady;
  const stats = platformStats();
  const recent = recentGrants(6);
  const soon = closingSoon(5);
  const popular = popularGrants(3);

  return (
    <>
      {/* HERO */}
      <section className="border-b border-line bg-surface">
        <div className="shell py-14 lg:py-20">
          <div className="max-w-3xl">
            <span className="badge badge-brand mb-4">🌐 Global grant aggregator — state · international · municipal · communal · private</span>
            <h1 className="text-4xl lg:text-5xl font-bold tracking-tight text-ink leading-tight">
              Every funding opportunity.<br />
              <span className="text-brand">One platform.</span>
            </h1>
            <p className="text-muted mt-4 text-lg max-w-2xl">
              GrantWorld aggregates grant programs from every continent — from national ministries and EU frameworks
              to municipal funds, foundations and corporate programs. Search with natural language, track deadlines,
              and prepare winning applications with AI assistance.
            </p>
          </div>
          <div className="mt-8">
            <HeroSearch countries={db.countries.filter((c) => c.code !== "*")} />
          </div>
          <div className="card card-pad border-brand/40 bg-brand-soft mt-8">
            <div className="text-xs font-semibold uppercase tracking-wide text-brand mb-1">💰 Total funding you can attract right now</div>
            <div className="text-3xl lg:text-5xl font-bold text-ink">{fmtMoneyCompact(stats.fundingAttractableUsd, "USD")}</div>
            <div className="text-xs text-muted mt-1">
              Combined ceiling across all {stats.activeApplyable} active grants you can apply to today — rolling deadlines or deadlines in the future.
              Only current, open-for-application grants are counted; expired and already-awarded grants are excluded. (USD-approx: EUR ×1.09, GBP ×1.27)
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
            <Stat value={stats.activeApplyable} label="grants open now" hint={`${stats.realRecords} real records in index · apply today`} />
            <Stat value={`${stats.countries}+`} label="countries & regions" />
            <Stat value={stats.categories} label="funding categories" />
            <Stat value={stats.sources} label="data sources" hint={`${stats.sourcesActive} active`} />
          </div>
        </div>
      </section>

      {/* CLOSING SOON */}
      <section className="shell section">
        <SectionTitle title="Deadlines closing soon" sub="Open calls sorted by nearest deadline. Plan submissions early — document collection takes the longest." action={<Link className="btn btn-outline btn-sm" href="/grants?sort=deadline&open=1">View all</Link>} />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {soon.slice(0, 3).map((gr) => <GrantCard key={gr.id} grant={gr} categories={db.categories} />)}
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="shell section pt-0">
        <SectionTitle title="Browse by category" sub="14 funding categories — architecture is designed so new countries, sources and categories can be added without structural changes." />
        <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {db.categories.map((c) => (
            <Link key={c.slug} href={`/categories/${c.slug}`} className="card card-pad hover:border-brand transition-colors">
              <div className="text-xl mb-1.5">{c.icon}</div>
              <div className="font-medium text-sm text-ink">{c.name}</div>
              <div className="text-xs text-muted mt-1 line-clamp-2">{c.description}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* RECENT */}
      <section className="shell section pt-0">
        <SectionTitle title="Recently published" sub="Latest programs in the index — all records come from live public sources." action={<Link className="btn btn-outline btn-sm" href="/grants">Global catalog</Link>} />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {recent.map((gr) => <GrantCard key={gr.id} grant={gr} categories={db.categories} />)}
        </div>
      </section>

      {/* AI MATCHING BANNER */}
      <section className="shell section pt-0">
        <div className="card card-pad bg-brand-soft border-blue-200 grid lg:grid-cols-[1fr_auto] gap-6 items-center">
          <div>
            <div className="flex items-center gap-2 mb-2"><span className="badge badge-brand">AI</span><span className="panel-title">AI Grant Matching</span></div>
            <h3 className="text-xl font-bold text-ink">Fill your organization profile once — get scored matches with explanations.</h3>
            <p className="text-muted text-sm mt-1 max-w-2xl">The matching engine checks every program against your country, legal form, sector, size, age and funding need, showing met/unmet criteria, reasons and recommendations. Legal eligibility checks are separated from semantic similarity — no black boxes.</p>
          </div>
          <Link href="/dashboard/matching" className="btn btn-primary btn-lg whitespace-nowrap">Try AI matching →</Link>
        </div>
      </section>

      {/* POPULAR + TOP COUNTRIES */}
      <section className="shell section pt-0 grid lg:grid-cols-2 gap-8">
        <div>
          <SectionTitle title="Most viewed" sub="Based on real view counts in this session." />
          <div className="space-y-3">
            {popular.map((gr, i) => (
              <Link key={gr.id} href={`/grants/${gr.slug}`} className="card card-pad flex items-center gap-4 hover:border-brand transition-colors">
                <div className="text-lg font-bold text-brand w-6">{i + 1}</div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm text-ink truncate">{gr.title}</div>
                  <div className="text-xs text-muted">{gr.countries.map(countryName).join(", ")}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>
        <div>
          <SectionTitle title="Geography coverage" sub="Countries and regions currently represented in the index." />
          <div className="card card-pad">
            <div className="flex flex-wrap gap-2">
              {db.countries.filter((c) => c.code !== "*").slice(0, 32).map((c) => (
                <Link key={c.code} href={`/countries/${c.code}`} className="badge badge-muted hover:badge-brand">{countryName(c.code)}</Link>
              ))}
              <Link href="/countries" className="badge badge-brand">+ see all</Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="shell section pt-0">
        <div className="card card-pad text-center bg-surface border-brand/30">
          <h3 className="h-section">Start finding funding today</h3>
          <p className="sub-section mx-auto">Basic plan is <strong>free</strong> — and you can try it <strong>right now without registration</strong>: catalog search, AI matching, grant writer and budget tools open instantly in demo mode.</p>
          <div className="flex gap-3 justify-center mt-6 flex-wrap">
            <Link href="/dashboard" className="btn btn-primary btn-lg">🎓 Try free — no registration</Link>
            <Link href="/dashboard/matching" className="btn btn-outline btn-lg">AI Grant Matching</Link>
            <Link href="/pricing" className="btn btn-ghost btn-lg">Compare plans</Link>
          </div>
        </div>
      </section>
    </>
  );
}
