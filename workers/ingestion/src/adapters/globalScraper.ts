/**
 * Global HTML scraper — crawls official grant portals across 200+ countries.
 *
 * For each source URL (government portal, national foundation, EU program),
 * fetches the page and extracts grant/program listings by parsing:
 *   - Grant/program cards and listing items
 *   - Links to individual grant detail pages
 *   - Deadlines, amounts, eligibility from structured HTML
 *
 * This is a GENERIC adapter — it handles multiple site structures by
 * trying several extraction strategies and falling back gracefully.
 *
 * Used by the batch collector to populate the catalog from official
 * sources (not commercial aggregators like GetGrant, FundingHub).
 */

import type { CrawledGrant } from "../types";
import type { GlobalSource } from "./globalRegistry";

function slugify(s: string): string {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function parseDateFlexible(raw: string): string | null {
  if (!raw) return null;
  const s = raw.trim();
  // "13.12.2026" or "31.08.2026"
  let m = s.match(/(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{2,4})/);
  if (m) {
    let [, dd, mm, yy] = m;
    if (yy.length === 2) yy = "20" + yy;
    return `${yy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}`;
  }
  // "December 13, 2026"
  const months: Record<string, string> = {
    january: "01", february: "02", march: "03", april: "04", may: "05", june: "06",
    july: "07", august: "08", september: "09", october: "10", november: "11", december: "12",
  };
  m = s.match(/([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/);
  if (m) {
    const mon = months[m[1].toLowerCase()];
    if (mon) return `${m[3]}-${mon}-${m[2].padStart(2, "0")}`;
  }
  return null;
}

function parseAmount(raw: string, sourceCountry: string): number | null {
  if (!raw) return null;
  const s = raw.toLowerCase();
  // "up to €300,000" / "$40,000" / "UAH 2.5 million" / "£50,000"
  let m = s.match(/(?:up to\s*)?(?:€|\$|c\$|£|uah|usd|eur|cad|gbp|chf)\s*([\d][\d.,]*)\s*(million|мільйон|тис|thousand)?/i);
  if (!m) m = s.match(/([\d.,]+)\s*(?:€|\$|c\$|£|uah|usd|eur|cad|gbp|chf)/i);
  if (!m) return null;
  let numStr = m[1].replace(/[^0-9.,]/g, "").replace(/,/g, "");
  const mult = m[2] ? m[2].toLowerCase() : "";
  if (mult === "million" || mult === "мільйон") {
    const [whole, frac] = numStr.split(".");
    numStr = (frac ? whole + frac + "000000" : numStr + "000000").replace(/^0+/, "");
  } else if (mult === "тис" || mult === "thousand") {
    const [whole, frac] = numStr.split(".");
    numStr = (frac ? whole + frac + "000" : numStr + "000").replace(/^0+/, "");
  }
  const val = parseFloat(numStr);
  if (Number.isNaN(val) || val <= 0) return null;
  if (s.includes("uah") || /грн|₴/.test(s)) return Math.round(val * 0.027);
  if (s.includes("cad") || s.includes("c$")) return Math.round(val * 0.73);
  if (s.includes("gbp") || s.includes("£")) return Math.round(val * 1.27);
  if (s.includes("chf")) return Math.round(val * 1.13);
  if (s.includes("eur") || s.includes("€")) return Math.round(val * 1.09);
  return Math.round(val);
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[^>]*>.*?<\/script>/gi, " ")
    .replace(/<style[^>]*>.*?<\/style>/gi, " ")
    .replace(/<nav[^>]*>.*?<\/nav>/gi, " ")
    .replace(/<footer[^>]*>.*?<\/footer>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/** Extract grant listings from a portal page HTML. */
function extractFromHtml(html: string, baseUrl: string, sourceCountry: string, sourceName: string, sourceId: string): CrawledGrant[] {
  const results: CrawledGrant[] = [];
  const today = todayIso();
  const text = stripHtml(html);

  // Strategy 1: find links to grant/program detail pages
  // Common patterns: /grant, /funding, /program, /opportunity, /call
  const linkRe = /href="([^"]*(?:grant|funding|program|opportunity|call|scholarship|fellowship|fund)[^"]*)"/gi;
  const seen = new Set<string>();

  let linkMatch: RegExpExecArray | null;
  while ((linkMatch = linkRe.exec(html)) !== null && results.length < 30) {
    let href = linkMatch[1];
    // Resolve relative URLs
    if (href.startsWith("/")) {
      try { href = new URL(href, baseUrl).href; } catch { continue; }
    } else if (!href.startsWith("http")) {
      continue;
    }
    // Skip non-grant pages
    if (href.includes("application-form") || href.includes("login") || href.includes("register")) continue;
    if (seen.has(href)) continue;
    seen.add(href);

    // Extract title from link text or nearby text
    const linkContext = html.slice(Math.max(0, linkMatch.index - 500), linkMatch.index + 500);
    const linkText = stripHtml(linkContext);
    // Find a meaningful title — look for text near the link
    let title = "";
    const titleMatch = linkContext.match(/<(?:a|h[1-6]|span|div)[^>]*>(?:[^<]{15,120})<\/(?:a|h[1-6]|span|div)>/i);
    if (titleMatch) {
      title = stripHtml(titleMatch[0]).replace(/^[\s\n]+|[\s\n]+$/g, "");
    }
    if (!title || title.length < 10) {
      // Use URL slug as fallback
      const slug = href.split("/").filter(Boolean).pop() || href;
      title = slug.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    }

    // Extract deadline and amount from surrounding context
    const contextLower = linkContext.toLowerCase();
    let deadline: string | null = null;
    const dMatch = contextLower.match(/deadline[:\s]*(\d{1,2}[.\-/]\d{1,2}[.\-/]\d{2,4})/i);
    if (dMatch) deadline = parseDateFlexible(dMatch[1]);

    let amount: number | null = null;
    const amtMatch = contextLower.match(/(?:up to|€|\$|£|uah|usd|eur)[:\s]*([\d.,]+(?:\s*(?:million|тис))?)/i);
    if (amtMatch) amount = parseAmount(amtMatch[0], sourceCountry);

    // Check if expired
    if (deadline && deadline < today) continue;

    const id = `${sourceId}_${slugify(title)}`.slice(0, 100);
    results.push({
      id,
      source_id: sourceId,
      source_url: href,
      title,
      summary: title,
      full_description: "",
      grant_type: "grant",
      funding_min: amount,
      funding_max: amount,
      currency: amount ? "USD" : null,
      funding_format: "grant",
      co_financing_required: false,
      countries: [sourceCountry],
      regions_states: [],
      municipalities: [],
      eligible_applicant_locations: [],
      legal_entities: [],
      industries: [],
      nace_codes: [],
      kved_codes: [],
      company_age_months: null,
      team_size: null,
      target_groups: [],
      de_minimis: false,
      published_at: today,
      opens_at: null,
      deadline_at: deadline,
      timezone: null,
      is_rolling: !deadline,
      status: "published",
      verification_status: "unverified",
      verified_at: null,
      extraction_confidence: 0.6,
      categories: [],
      application_url: href,
      is_demo: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    } as CrawledGrant);
  }

  // Strategy 2: if no links found, try to extract structured data from the page itself
  // Look for patterns like "Program Name — deadline DD.MM.YYYY — up to €X"
  if (results.length === 0) {
    const lines = text.split(/[\n\r]+/).filter((l) => l.length > 20 && l.length < 300);
    for (const line of lines) {
      const lower = line.toLowerCase();
      if (!/grant|funding|program|fund|fellowship|scholarship|call|opportunity|прийом|конкурс|грант/.test(lower)) continue;
      if (results.length >= 20) break;

      let deadline: string | null = null;
      const dMatch = line.match(/(\d{1,2}[.\-/]\d{1,2}[.\-/]\d{2,4})/);
      if (dMatch) deadline = parseDateFlexible(dMatch[1]);

      let amount: number | null = null;
      const amtMatch = line.match(/(?:up to|€|\$|£|uah|usd|eur)[:\s]*([\d.,]+(?:\s*(?:million|тис))?)/i);
      if (amtMatch) amount = parseAmount(amtMatch[0], sourceCountry);

      if (deadline && deadline < today) continue;

      const title = line.replace(/[:\s].*$/, "").trim().slice(0, 120);
      if (!title || title.length < 5) continue;

      const id = `${sourceId}_${slugify(title)}`.slice(0, 100);
      results.push({
        id,
        source_id: sourceId,
        source_url: baseUrl,
        title,
        summary: line.slice(0, 280),
        full_description: "",
        grant_type: "grant",
        funding_min: amount,
        funding_max: amount,
        currency: amount ? "USD" : null,
        funding_format: "grant",
        co_financing_required: false,
        countries: [sourceCountry],
        regions_states: [],
        municipalities: [],
        eligible_applicant_locations: [],
        legal_entities: [],
        industries: [],
        nace_codes: [],
        kved_codes: [],
        company_age_months: null,
        team_size: null,
        target_groups: [],
        de_minimis: false,
        published_at: today,
        opens_at: null,
        deadline_at: deadline,
        timezone: null,
        is_rolling: !deadline,
        status: "published",
        verification_status: "unverified",
        verified_at: null,
        extraction_confidence: 0.5,
        categories: [],
        application_url: baseUrl,
        is_demo: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      } as CrawledGrant);
    }
  }

  return results;
}

async function fetchHtml(url: string): Promise<string> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(url, {
      headers: { "User-Agent": "GRANTWORLD-Bot/1.0 (grant aggregator; +https://grantworld.app)" },
      redirect: "follow",
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return "";
    return res.text();
  } catch {
    return "";
  }
}

export async function crawlGlobalSource(
  src: GlobalSource,
  onProgress?: (msg: string) => void,
  limit = 30
): Promise<CrawledGrant[]> {
  const results: CrawledGrant[] = [];
  onProgress?.(`  ${src.id} (${src.name}) — ${src.url}`);

  // Fetch the main page
  const html = await fetchHtml(src.url);
  if (!html) {
    onProgress?.(`  ${src.id}: failed to fetch`);
    return [];
  }

  // Extract grants
  const found = extractFromHtml(html, src.url, src.country, src.name, src.id);
  results.push(...found.slice(0, limit));

  // If we found grant links, optionally fetch detail pages for more data
  // (limited to avoid excessive requests — only 3 per source)
  const detailLinks = found.slice(0, 3).map((r) => r.source_url);
  for (const detailUrl of detailLinks) {
    if (results.length >= limit) break;
    const detailHtml = await fetchHtml(detailUrl);
    if (!detailHtml) continue;
    const detailText = stripHtml(detailHtml);

    // Extract more info from detail page
    let deadline: string | null = null;
    const dMatch = detailText.match(/[Dd]eadline[:\s]*(\d{1,2}[.\-/]\d{1,2}[.\-/]\d{2,4})/);
    if (dMatch) deadline = parseDateFlexible(dMatch[1]);

    let amount: number | null = null;
    const amtMatch = detailText.match(/(?:up to|€|\$|£|uah|usd|eur)[:\s]*([\d.,]+(?:\s*(?:million|тис))?)/i);
    if (amtMatch) amount = parseAmount(amtMatch[0], src.country);

    // Update existing record with better data
    const existing = results.find((r) => r.source_url === detailUrl);
    if (existing) {
      if (deadline) existing.deadline_at = deadline;
      if (amount) { existing.funding_min = amount; existing.funding_max = amount; }
      if (!existing.summary || existing.summary === existing.title) {
        existing.summary = detailText.slice(0, 280);
      }
    }
  }

  onProgress?.(`  ${src.id}: ${results.length} grants extracted`);
  return results;
}

/** Crawl multiple sources in parallel. */
export async function crawlGlobalRegion(
  sources: GlobalSource[],
  onProgress?: (msg: string) => void,
  limit = 30,
  concurrency = 5
): Promise<CrawledGrant[]> {
  const results: CrawledGrant[] = [];
  let idx = 0;

  async function worker() {
    while (idx < sources.length) {
      const src = sources[idx++];
      const found = await crawlGlobalSource(src, onProgress, limit);
      results.push(...found);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, sources.length) }, () => worker());
  await Promise.all(workers);
  return results;
}
