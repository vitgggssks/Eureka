export interface GrantRecord {
  title: string;
  summary?: string | null;
  full_description?: string | null;
  source_url: string;
  application_url?: string | null;
  grant_type?: string;
  countries?: string[];
  categories?: string[];
  funding_min?: number | null;
  funding_max?: number | null;
  currency?: string | null;
  published_at?: string | null;
  deadline_at?: string | null;
  is_rolling?: boolean;
  legal_entities?: string[];
  industries?: string[];
  target_groups?: string[];
  extraction_confidence?: number | null;
}
