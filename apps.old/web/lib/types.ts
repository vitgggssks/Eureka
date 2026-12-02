/* ============================================================
   GRANTWORLD — shared domain types (mirror of the PostgreSQL
   GrantProgram model defined in apps/api/prisma/schema.prisma).
   ============================================================ */

export type GrantType = "state" | "international" | "municipal" | "communal" | "private";
export type GrantStatus = "published" | "draft" | "closed" | "archived";
export type VerificationStatus = "unverified" | "pending" | "verified" | "rejected" | "demo";
export type UserRole = "user" | "partner" | "admin";

export interface GrantProgram {
  id: string;
  title: string;
  slug: string;
  summary: string;
  full_description: string;
  grant_type: GrantType;
  source_url: string;
  application_url: string;
  source_id: string;
  countries: string[];            // ISO-3166 alpha-2, "*" = worldwide
  regions_states: string[];
  municipalities: string[];
  eligible_applicant_locations: string[];
  funding_min: number | null;
  funding_max: number | null;
  currency: string | null;
  funding_format: string | null;  // "grant" | "loan" | "equity" | "prize" | "mixed"
  co_financing_required: boolean | null;
  legal_entities: string[];       // eligible legal forms
  industries: string[];
  nace_codes: string[];
  kved_codes: string[];
  company_age_months: number | null;
  team_size: string | null;
  target_groups: string[];
  de_minimis: boolean | null;
  published_at: string | null;    // ISO date (yyyy-mm-dd)
  opens_at: string | null;
  deadline_at: string | null;     // ISO date; null + is_rolling = open ended
  timezone: string | null;
  is_rolling: boolean;
  status: GrantStatus;
  verification_status: VerificationStatus;
  verified_at: string | null;
  extraction_confidence: number | null;
  categories: string[];           // GrantCategory slugs
  created_at: string;
  updated_at: string;
  is_demo: boolean;               // true = sample record, NOT a real call
  created_by?: string;
}

export interface GrantVersion {
  id: string;
  grant_id: string;
  at: string;
  actor: string;
  change: string;
}

export interface Country {
  code: string;   // ISO alpha-2 or "*"
  name: string;
  region: string;
}

export interface GrantCategory {
  slug: string;
  name: string;
  description: string;
  icon: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  passwordHash: string;
  createdAt: string;
  emailVerified: boolean;
  mfaEnabled: boolean;
  isGuest?: boolean;   // auto-provisioned anonymous demo session (no registration)
}

export interface Organization {
  id: string;
  ownerUserId: string;
  name: string;
  legalForm: string;
  countryCode: string;
  regionCode: string;
  industries: string[];
  naceCodes: string[];
  kvedCodes: string[];
  employees: number | null;
  ageMonths: number | null;
  annualTurnover: number | null;
  targetGroups: string[];
  description: string;
  createdAt: string;
}

export type ApplicationStatus =
  | "saved" | "interested" | "preparing" | "documents_required" | "ready_to_submit"
  | "submitted" | "under_review" | "approved" | "rejected" | "withdrawn";

export interface ApplicationEvent { at: string; status: ApplicationStatus; note: string; }

export interface Application {
  id: string;
  userId: string;
  grantId: string;
  status: ApplicationStatus;
  notes: string;
  history: ApplicationEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface SavedGrant { userId: string; grantId: string; createdAt: string; }

export interface SourceConfig {
  id: string;
  name: string;
  url: string;
  type: "api" | "rss" | "html" | "pdf";
  country: string;   // primary country of the source
  language: string;
  frequencyHours: number;
  enabled: boolean;
  requiresApiKey: boolean;
  apiKeyEnv: string | null;
  requiresVerification: boolean; // source URL must be verified by admin before first crawl
  lastRunAt: string | null;
  lastStatus: "ok" | "error" | "never_run" | "disabled";
  lastFound: number;
  lastError: string | null;
  notes: string;
}

export interface Plan {
  code: string;             // FREE | STARTER | PRO | TEAM | BUSINESS | ENTERPRISE | DONOR
  name: string;
  priceMonthly: number;     // -1 = custom pricing
  priceYearly: number;
  aiCredits: number;        // per month
  savedLimit: number;       // -1 unlimited
  teamSeats: number;
  features: string[];
}

export interface Subscription {
  id: string;
  userId: string;
  planCode: string;
  billing: "monthly" | "yearly";
  status: "active" | "trialing" | "canceled" | "past_due";
  startedAt: string;
  renewsAt: string;
  promoCode: string | null;
}

export interface Payment {
  id: string;
  userId: string;
  amount: number;
  currency: string;
  status: "paid" | "refunded" | "failed" | "pending";
  method: string;
  description: string;
  createdAt: string;
}

export interface ApiKey {
  id: string;
  userId: string;
  name: string;
  prefix: string;      // visible prefix, e.g. gw_live_9f2K
  keyHash: string;     // sha256 of the full key
  secretOnce: string;  // full key shown once at creation (demo store)
  createdAt: string;
  revoked: boolean;
  rateLimitPerMin: number;
  calls: number;
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  action: string;
  target: string;
  details: string;
}

export interface Tenant {   // white label
  id: string;
  name: string;
  domain: string;
  primaryColor: string;
  ownerEmail: string;
  status: "active" | "suspended" | "pending";
  createdAt: string;
}

export interface AgentConfig {
  id: string;
  name: string;
  kind: "discovery" | "extraction" | "normalization" | "deduplication" | "verification" | "matching" | "writer";
  model: string;
  enabled: boolean;
  notes: string;
  lastRunAt: string | null;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}

export interface MatchCriterion {
  code: string;
  label: string;
  status: "met" | "unmet" | "unknown";
  detail: string;
}

export interface MatchResult {
  grant: GrantProgram;
  score: number;             // final blended score 0..100
  ruleScore?: number;        // eligibility rule layer 0..100
  semanticScore?: number;    // semantic fit layer 0..100
  eligible: boolean;
  met: MatchCriterion[];
  unmet: MatchCriterion[];
  reasons: string[];
  recommendations: string[];
}

export interface OrgProfileInput {
  countryCode: string;
  legalForm: string;         // e.g. "SME", "NGO", "Municipality", "University", "Individual"
  industries: string[];
  naceCodes: string[];
  employees: number | null;
  ageMonths: number | null;
  annualTurnover: number | null;
  targetGroups: string[];
  fundingMin: number | null;
  fundingMax: number | null;
  currency: string;
  coFinancingAvailable: boolean;
  countriesOfActivity: string[];
  projectSummary: string;
}
