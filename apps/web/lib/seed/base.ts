import { AgentConfig, ApiKey, Country, GrantCategory, Organization, Payment, Plan, SourceConfig, Subscription, Tenant, User } from "../types";

/* ============================================================
   Reference data seed. Demo-only records are marked `is_demo`
   at the point of use; reference dictionaries are real.
   ============================================================ */

export const countries: Country[] = [
  { code: "*", name: "Worldwide", region: "Global" },
  { code: "EU", name: "EU (multi-country)", region: "Europe" },
  { code: "US", name: "United States", region: "North America" },
  { code: "CA", name: "Canada", region: "North America" },
  { code: "UA", name: "Ukraine", region: "Europe" },
  { code: "DE", name: "Germany", region: "Europe" },
  { code: "PL", name: "Poland", region: "Europe" },
  { code: "FR", name: "France", region: "Europe" },
  { code: "ES", name: "Spain", region: "Europe" },
  { code: "IT", name: "Italy", region: "Europe" },
  { code: "GB", name: "United Kingdom", region: "Europe" },
  { code: "AT", name: "Austria", region: "Europe" },
  { code: "BE", name: "Belgium", region: "Europe" },
  { code: "BG", name: "Bulgaria", region: "Europe" },
  { code: "HR", name: "Croatia", region: "Europe" },
  { code: "CY", name: "Cyprus", region: "Europe" },
  { code: "CZ", name: "Czechia", region: "Europe" },
  { code: "DK", name: "Denmark", region: "Europe" },
  { code: "EE", name: "Estonia", region: "Europe" },
  { code: "FI", name: "Finland", region: "Europe" },
  { code: "GR", name: "Greece", region: "Europe" },
  { code: "HU", name: "Hungary", region: "Europe" },
  { code: "IE", name: "Ireland", region: "Europe" },
  { code: "LV", name: "Latvia", region: "Europe" },
  { code: "LT", name: "Lithuania", region: "Europe" },
  { code: "LU", name: "Luxembourg", region: "Europe" },
  { code: "MT", name: "Malta", region: "Europe" },
  { code: "NL", name: "Netherlands", region: "Europe" },
  { code: "PT", name: "Portugal", region: "Europe" },
  { code: "RO", name: "Romania", region: "Europe" },
  { code: "SK", name: "Slovakia", region: "Europe" },
  { code: "SI", name: "Slovenia", region: "Europe" },
  { code: "SE", name: "Sweden", region: "Europe" },
  { code: "IS", name: "Iceland", region: "Europe" },
  { code: "NO", name: "Norway", region: "Europe" },
  { code: "CH", name: "Switzerland", region: "Europe" },
  { code: "GE", name: "Georgia", region: "Europe" },
  { code: "MD", name: "Moldova", region: "Europe" },
  { code: "TR", name: "Turkey", region: "Europe" },
  { code: "JP", name: "Japan", region: "Asia Pacific" },
  { code: "KR", name: "South Korea", region: "Asia Pacific" },
  { code: "IN", name: "India", region: "Asia Pacific" },
  { code: "AU", name: "Australia", region: "Asia Pacific" },
  { code: "BR", name: "Brazil", region: "Latin America" },
  { code: "MX", name: "Mexico", region: "Latin America" },
  { code: "ZA", name: "South Africa", region: "Africa" },
  { code: "NG", name: "Nigeria", region: "Africa" },
  { code: "KE", name: "Kenya", region: "Africa" }
];

export const categories: GrantCategory[] = [
  { slug: "state-public", name: "State & Public Programs", description: "National government grant programs and public funding schemes.", icon: "🏛️" },
  { slug: "international", name: "International Programs", description: "Multilateral and intergovernmental funding (EU, UN, World Bank programs).", icon: "🌐" },
  { slug: "municipal", name: "Municipal Grants", description: "City and local government funding for communities and businesses.", icon: "🏙️" },
  { slug: "communal", name: "Community & Communal", description: "Communal and community-led financing programs.", icon: "🤝" },
  { slug: "private-foundations", name: "Private Foundations", description: "Grants from private philanthropic foundations.", icon: "🎗️" },
  { slug: "charity", name: "Charitable Funds", description: "Charitable funding programs and humanitarian funds.", icon: "❤️" },
  { slug: "corporate", name: "Corporate Programs", description: "Corporate social responsibility and sponsored programs.", icon: "🏢" },
  { slug: "startups", name: "Startups & Accelerators", description: "Accelerators, incubators and startup funding competitions.", icon: "🚀" },
  { slug: "impact", name: "Impact Funding", description: "Impact investing and social-impact funding instruments.", icon: "🌱" },
  { slug: "research", name: "Research & Science", description: "Scientific and R&D grants for institutions and researchers.", icon: "🔬" },
  { slug: "education", name: "Education & Scholarships", description: "Educational grants, fellowships and scholarship programs.", icon: "🎓" },
  { slug: "agriculture", name: "Agriculture & Industry", description: "Agri-food, farming and industrial development support.", icon: "🚜" },
  { slug: "energy-environment", name: "Energy & Environment", description: "Renewable energy, decarbonisation and environmental grants.", icon: "⚡" },
  { slug: "health", name: "Health & Medicine", description: "Healthcare, medical research and public health funding.", icon: "🏥" },
  { slug: "culture", name: "Culture & Creative", description: "Cultural, media and creative industries funding.", icon: "🎭" },
  { slug: "sport", name: "Sport", description: "Sports development and athlete support programs.", icon: "⚽" }
];

export const plans: Plan[] = [
  { code: "FREE", name: "Free", priceMonthly: 0, priceYearly: 0, aiCredits: 5, savedLimit: 10, teamSeats: 1,
    features: ["Search the global catalog", "10 saved grants", "5 AI match credits / month", "Deadline reminders (email)"] },
  { code: "STARTER", name: "Starter", priceMonthly: 5, priceYearly: 48, aiCredits: 30, savedLimit: 50, teamSeats: 1,
    features: ["Everything in Free", "50 saved grants", "30 AI match credits / month", "Grant alerts by country & category"] },
  { code: "PRO", name: "Pro", priceMonthly: 15, priceYearly: 144, aiCredits: 120, savedLimit: 250, teamSeats: 1,
    features: ["Everything in Starter", "AI Grant Writer (drafts)", "Budget generator & export", "Priority support"] },
  { code: "TEAM", name: "Team", priceMonthly: 39, priceYearly: 374, aiCredits: 400, savedLimit: 1000, teamSeats: 5,
    features: ["Everything in Pro", "5 team seats", "Shared application pipeline", "Team activity log"] },
  { code: "BUSINESS", name: "Business", priceMonthly: 149, priceYearly: 1430, aiCredits: 1500, savedLimit: -1, teamSeats: 20,
    features: ["Everything in Team", "20 team seats", "B2B API access (10k calls/mo)", "Application analytics"] },
  { code: "ENTERPRISE", name: "Enterprise", priceMonthly: -1, priceYearly: -1, aiCredits: -1, savedLimit: -1, teamSeats: -1,
    features: ["Custom pricing", "White label portal", "Unlimited seats", "SLA & dedicated success manager", "Custom sources onboarding"] },
  { code: "DONOR", name: "Donor / B2B", priceMonthly: 99, priceYearly: 950, aiCredits: 200, savedLimit: -1, teamSeats: 10,
    features: ["Publish grant programs", "Applications analytics", "Audience & click analytics", "Promoted listings", "API management"] }
];

/* Ingestion sources. Real adapters ship in workers/ingestion.
   `requiresVerification: true` sources must be URL-verified by an admin
   before the crawler is allowed to run — nothing is invented. */
export const sources: SourceConfig[] = [
  { id: "nih-reporter", name: "NIH RePORTER (US research awards)", url: "https://api.reporter.nih.gov/v2/projects/search",
    type: "api", country: "US", language: "en", frequencyHours: 24, enabled: true, requiresApiKey: false,
    requiresVerification: false, apiKeyEnv: null, lastRunAt: null, lastStatus: "never_run", lastFound: 0, lastError: null,
    notes: "Keyless public API. Ingests awarded research projects (US NIH). Adapter: workers/ingestion/src/adapters/nihReporter.ts" },
  { id: "uk-gtr", name: "UK Gateway to Research (UKRI grants)", url: "https://gtr.ukri.org/gtr/api/projects",
    type: "api", country: "GB", language: "en", frequencyHours: 24, enabled: true, requiresApiKey: false,
    requiresVerification: false, apiKeyEnv: null, lastRunAt: null, lastStatus: "never_run", lastFound: 0, lastError: null,
    notes: "Keyless UKRI API, verified live. UK research grant records. Adapter: workers/ingestion/src/adapters/ukGtR.ts" },
  { id: "openaire", name: "OpenAIRE (EU & national funded projects)", url: "https://api.openaire.eu/search/projects",
    type: "api", country: "EU", language: "en", frequencyHours: 24, enabled: true, requiresApiKey: false,
    requiresVerification: false, apiKeyEnv: null, lastRunAt: null, lastStatus: "never_run", lastFound: 0, lastError: null,
    notes: "Keyless OpenAIRE API, verified live. EU + national funded projects with costs and funder jurisdiction. Adapter: workers/ingestion/src/adapters/openAire.ts" },
  { id: "grants-gov", name: "Grants.gov (US federal opportunities)", url: "https://api.grants.gov/v1/api/search",
    type: "api", country: "US", language: "en", frequencyHours: 12, enabled: true, requiresApiKey: true,
    apiKeyEnv: "GRANTS_GOV_API_KEY", requiresVerification: false, lastRunAt: null, lastStatus: "never_run",
    lastFound: 0, lastError: "API key required (Unauthorized without GRANTS_GOV_API_KEY)",
    notes: "Official US grants API. Set GRANTS_GOV_API_KEY to enable. Adapter: workers/ingestion/src/adapters/grantsGov.ts" },
  { id: "eu-ft-portal", name: "EU Funding & Tenders Portal", url: "https://ec.europa.eu/info/funding-tenders-opportunities/portal/api/…",
    type: "api", country: "EU", language: "en", frequencyHours: 24, enabled: false, requiresApiKey: false,
    requiresVerification: true, apiKeyEnv: null, lastRunAt: null, lastStatus: "never_run", lastFound: 0, lastError: null,
    notes: "Endpoint URL must be confirmed by admin before enabling (see docs/INGESTION.md)." },
  { id: "undp-procurement", name: "UNDP Notices (template)", url: "https://mptf.undp.org/…",
    type: "html", country: "*", language: "en", frequencyHours: 48, enabled: false, requiresApiKey: false,
    requiresVerification: true, apiKeyEnv: null, lastRunAt: null, lastStatus: "never_run", lastFound: 0, lastError: null,
    notes: "HTML adapter template — selectors must be configured and verified per docs/INGESTION.md." }
];

export const agents: AgentConfig[] = [
  { id: "ag-discovery", name: "Discovery Agent", kind: "discovery", model: "rules + sitemap/RSS watchers", enabled: true, notes: "Detects new program URLs from registered sources.", lastRunAt: null },
  { id: "ag-extract", name: "Extraction Agent", kind: "extraction", model: "llm-router (optional) + field parsers", enabled: true, notes: "Structured field extraction. Unknown fields stay null — never invented.", lastRunAt: null },
  { id: "ag-normalize", name: "Normalization Agent", kind: "normalization", model: "rules (currency, dates, country codes)", enabled: true, notes: "Normalizes amounts, currencies, dates, legal forms, NACE/KVED codes.", lastRunAt: null },
  { id: "ag-dedupe", name: "Deduplication Agent", kind: "deduplication", model: "URL exact + title Jaccard > 0.8", enabled: true, notes: "Flags suspected duplicates for review instead of silent deletion.", lastRunAt: null },
  { id: "ag-verify", name: "Verification Agent", kind: "verification", model: "source re-check queue", enabled: true, notes: "Re-checks first sources; auto-closes expired programs.", lastRunAt: null },
  { id: "ag-match", name: "AI Matching", kind: "matching", model: "rule engine (pgvector-ready)", enabled: true, notes: "Eligibility rule checks separated from semantic similarity.", lastRunAt: null },
  { id: "ag-writer", name: "AI Grant Writer", kind: "writer", model: "llm-router (optional) + templates", enabled: true, notes: "Template-based drafts; placeholders for unknown facts, fully editable.", lastRunAt: null }
];

export const tenants: Tenant[] = [
  { id: "tnt_demo1", name: "CityFunding Portal (demo)", domain: "grants.cityportal.example", primaryColor: "#2563EB", ownerEmail: "donor@grantworld.io", status: "pending", createdAt: "2026-11-10" },
  { id: "tnt_demo2", name: "Bank SME Grants (demo)", domain: "grants.bank.example", primaryColor: "#16A34A", ownerEmail: "partner@bank.example", status: "pending", createdAt: "2026-11-18" }
];

/* ---------- demo accounts (passwords shown on /login — demo only) ---------- */
export const usersSeed: Array<Pick<User, "id" | "email" | "name" | "role"> & { password: string; createdAt: string }> = [
  { id: "usr_admin", email: "admin@grantworld.io", name: "Platform Admin", role: "admin", password: "admin123", createdAt: "2026-09-01" },
  { id: "usr_demo", email: "demo@grantworld.io", name: "Demo User", role: "user", password: "demo1234", createdAt: "2026-10-05" },
  { id: "usr_donor", email: "donor@grantworld.io", name: "Demo Donor Org", role: "partner", password: "donor1234", createdAt: "2026-10-20" }
];

export const orgsSeed: Organization[] = [
  { id: "org_demo1", ownerUserId: "usr_demo", name: "GreenTech Manufacturing LLC (demo)", legalForm: "SME / LLC",
    countryCode: "UA", regionCode: "UA-32", industries: ["Manufacturing", "Renewable Energy", "Industrial Engineering"],
    naceCodes: ["C28", "D35"], kvedCodes: ["28.29", "35.11"], employees: 45, ageMonths: 38, annualTurnover: 1200000,
    targetGroups: ["SMEs", "Manufacturing companies"], description: "Demo manufacturer planning a renewable energy production facility.",
    createdAt: "2026-10-06" },
  { id: "org_donor1", ownerUserId: "usr_donor", name: "Demo Donor Foundation", legalForm: "Private Foundation",
    countryCode: "*", regionCode: "", industries: ["Philanthropy"], naceCodes: [], kvedCodes: [],
    employees: 25, ageMonths: 120, annualTurnover: 5000000, targetGroups: ["NGOs", "Municipalities"],
    description: "Demo donor organization publishing grant programs on GrantWorld.", createdAt: "2026-10-21" }
];

export const paymentsSeed: Payment[] = [
  { id: "pay_demo1", userId: "usr_demo", amount: 15, currency: "USD", status: "paid", method: "Visa •• 4242 (test)", description: "Pro plan — monthly (demo)", createdAt: "2026-11-01" },
  { id: "pay_demo2", userId: "usr_demo", amount: 15, currency: "USD", status: "paid", method: "Visa •• 4242 (test)", description: "Pro plan — monthly (demo)", createdAt: "2026-10-01" }
];

export const subscriptionsSeed: Subscription[] = [
  { id: "sub_demo1", userId: "usr_demo", planCode: "PRO", billing: "monthly", status: "active", startedAt: "2026-10-01", renewsAt: "2026-12-01", promoCode: null }
];

export const apiKeysSeed: Array<Omit<ApiKey, "keyHash" | "secretOnce"> & { plain: string }> = [
  { id: "key_demo1", userId: "usr_donor", name: "Default key", prefix: "gw_live_d3m0", plain: "gw_live_d3m0_demo_key_only", createdAt: "2026-11-01", revoked: false, rateLimitPerMin: 60, calls: 0 }
];
