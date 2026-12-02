/* Ingestion pipeline types. The normalized GrantRecord mirrors the
   platform's GrantProgram so ingestion is schema-aligned end-to-end. */

export type SourceType = "api" | "rss" | "html" | "pdf";

export interface SourceDefinition {
  id: string;
  name: string;
  adapter: "nihReporter" | "grantsGov" | "rss" | "html" | "ukGtr" | "openAire" | "nihGuide" | "arcAustralia";
  url: string;
  country: string;          // primary country code of the source
  language: string;
  grantType: "state" | "international" | "municipal" | "communal" | "private";
  categories?: string[];
  /** api key env var name, when the official API requires a key */
  apiKeyEnv?: string;
  enabled: boolean;
  requiresVerification: boolean;
  /** per-run cap so tests/cron stay predictable */
  limit?: number;
  /** batch mode: topic keyword for this run (ukGtr, openAire) */
  keyword?: string;
  /** batch mode: pagination */
  page?: number;
  /** batch mode: offset (nihReporter) */
  offset?: number;
}

/** Normalized, honest record: unknown stays null — never invented. */
export interface GrantRecord {
  title: string;
  summary: string | null;
  full_description: string | null;
  source_url: string;
  application_url: string | null;
  source_id: string;
  grant_type: "state" | "international" | "municipal" | "communal" | "private";
  countries: string[];
  categories: string[];
  funding_min: number | null;
  funding_max: number | null;
  currency: string | null;
  /** "grant" = open call | "award_record" = already-funded project record (not an open call) */
  funding_format: string | null;
  published_at: string | null;
  deadline_at: string | null;
  is_rolling: boolean;
  legal_entities: string[];
  industries: string[];
  target_groups: string[];
  extraction_confidence: number;
}

export interface CrawlLog {
  source: string;
  stage: "DISCOVERY" | "FETCH" | "EXTRACT" | "NORMALIZE" | "DEDUPLICATE" | "VERIFY" | "INDEX" | "PUBLISH";
  at: string;
  ok: boolean;
  message: string;
  count?: number;
}
