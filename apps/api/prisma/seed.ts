/* Seed: reference dictionaries + admin user + active sources.
   Demo grant records are NOT seeded here — production databases
   receive real records through the ingestion pipeline. */
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "./util/password";

const prisma = new PrismaClient();

const CATEGORIES = [
  ["state-public", "State & Public Programs"], ["international", "International Programs"],
  ["municipal", "Municipal Grants"], ["communal", "Community & Communal"],
  ["private-foundations", "Private Foundations"], ["charity", "Charitable Funds"],
  ["corporate", "Corporate Programs"], ["startups", "Startups & Accelerators"],
  ["impact", "Impact Funding"], ["research", "Research & Science"],
  ["education", "Education & Scholarships"], ["agriculture", "Agriculture & Industry"],
  ["energy-environment", "Energy & Environment"], ["health", "Health & Medicine"],
  ["culture", "Culture & Creative"], ["sport", "Sport"]
];

const COUNTRIES: Array<[string, string, string]> = [
  ["*", "Worldwide", "Global"], ["EU", "EU (multi-country)", "Europe"], ["US", "United States", "North America"],
  ["UA", "Ukraine", "Europe"], ["DE", "Germany", "Europe"], ["PL", "Poland", "Europe"], ["FR", "France", "Europe"],
  ["ES", "Spain", "Europe"], ["IT", "Italy", "Europe"], ["GB", "United Kingdom", "Europe"],
  ["CA", "Canada", "North America"], ["JP", "Japan", "Asia Pacific"], ["AU", "Australia", "Asia Pacific"],
  ["BR", "Brazil", "Latin America"], ["ZA", "South Africa", "Africa"], ["KE", "Kenya", "Africa"]
];

const PLANS = [
  ["FREE", 0, 5, 10, 1], ["STARTER", 5, 30, 50, 1], ["PRO", 15, 120, 250, 1],
  ["TEAM", 39, 400, 1000, 5], ["BUSINESS", 149, 1500, -1, 20], ["DONOR", 99, 200, -1, 10]
];

async function main() {
  for (const [slug, name] of CATEGORIES) {
    await prisma.grantCategory.upsert({ where: { slug }, update: {}, create: { slug, name, description: name } });
  }
  for (const [code, name, region] of COUNTRIES) {
    await prisma.country.upsert({ where: { code }, update: {}, create: { code, name, region } });
  }
  await prisma.user.upsert({
    where: { email: "admin@grantworld.io" },
    update: {},
    create: { email: "admin@grantworld.io", name: "Platform Admin", role: "admin", passwordHash: hashPassword(process.env.ADMIN_PASSWORD || "admin123"), emailVerified: true }
  });
  const sources = [
    { id: "nih-reporter", name: "NIH RePORTER", url: "https://api.reporter.nih.gov/v2/projects/search", type: "api", country: "US", requiresApiKey: false, requiresVerification: false, enabled: true },
    { id: "grants-gov", name: "Grants.gov", url: "https://api.grants.gov/v1/api/search", type: "api", country: "US", requiresApiKey: true, apiKeyEnv: "GRANTS_GOV_API_KEY", requiresVerification: false, enabled: true }
  ];
  for (const s of sources) {
    await prisma.source.upsert({ where: { id: s.id }, update: {}, create: { ...s, language: "en", notes: "Seeded active source." } });
  }
  console.log("Seed complete: categories, countries, admin user, sources.");
}

main().finally(() => prisma.$disconnect());
