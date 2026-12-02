export const metadata = { title: "FAQ" };

const QA = [
  ["Do I need to register to use GrantWorld?", "No. The basic demo mode is free and requires no registration: open the dashboard and you get an anonymous session instantly with the full basic toolkit — catalog search, AI matching, saved grants, application tracker, AI Grant Writer and budget generator. Registration is optional: create a free account when you want your data to follow you across devices."],
  ["Where does the grant data come from?", "Only from real, registered sources: official APIs (e.g. Grants.gov, NIH RePORTER), RSS feeds, permitted scraping of public pages, and verified partner submissions. Every record keeps its provenance: source id, original URL, extraction confidence and verification status. Unknown fields stay empty — the system never invents data."],
  ["What does the “Demo” badge mean?", "Records marked Demo are sample entries that demonstrate the platform UX (catalog, matching, applications, writer). They are not real funding calls. Real records always show their official source and a link to it."],
  ["How does AI Grant Matching work?", "A deterministic eligibility rule engine checks geography, applicant legal form, sector alignment, funding range, co-financing and company age against each program, and produces a score with met/unmet criteria, reasons and recommendations. Semantic similarity (pgvector + LLM) is a planned enhancement layer and is kept strictly separate from legal eligibility logic."],
  ["Can GrantWorld submit applications for me?", "No platform can honestly promise automatic submission everywhere. GrantWorld prepares your application (AI Grant Writer, budget generator, document tracking) and connects you to the official submission portal of the donor, recording your submission confirmation. Direct system-to-system submission exists only for donors that provide an official API — see the Application Connector Framework."],
  ["Is there a public API?", "Yes — REST API v1 with API keys, rate limits and usage tracking: /api/v1/grants, /api/v1/grants/{id}, /api/v1/grants/search, /api/v1/categories, /api/v1/countries, /api/v1/matching and more. See docs/API.md in the repository."],
  ["Do you support white label portals?", "Yes, on the Enterprise plan: your domain, logo, colors and isolated catalog with your users and analytics (grants.yourbank.com style). Tenant isolation is enforced at the data layer."],
  ["How are expired programs handled?", "The verification agent periodically re-checks first sources; programs whose source no longer lists them are auto-closed and kept in the archive with change history (GrantVersions), so nothing disappears silently."],
  ["Which languages does the interface support?", "English (primary) plus Ukrainian, German, Polish, French, Spanish, Italian. Language packs are incremental — UI falls back to English for untranslated strings."]
];

export default function FaqPage() {
  return (
    <div className="shell py-10 max-w-4xl">
      <h1 className="h-section">Frequently Asked Questions</h1>
      <p className="sub-section mb-8">Honest answers, including about what the platform does not do.</p>
      <div className="space-y-3">
        {QA.map(([q, a]) => (
          <details key={q} className="card card-pad">
            <summary className="font-medium text-ink cursor-pointer">{q}</summary>
            <p className="text-sm text-muted mt-3 leading-relaxed">{a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
