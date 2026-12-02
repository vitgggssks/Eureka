/**
 * GetGrant adapter — keyless scraping of the GetGrant Ukraine grant catalogue.
 *
 * GetGrant (getgrant.ua) is a WordPress site that aggregates grant calls for
 * Ukrainian NGOs, businesses, universities, communities, researchers and
 * individuals.  It exposes a sitemap.xml listing all grant-detail pages under
 * /en/grants-and-funding/ and category pages that mark which calls are open.
 *
 * Strategy:
 *   1. Fetch sitemap.xml to enumerate all grant URLs (~593).
 *   2. Fetch each category listing page (communities, ngo, business, hei,
 *      culture, media, healthcare, researchers, startups, individuals,
 *      frontline) to determine which grants are currently open (deadline >=
 *      today or rolling).
 *   3. For each open grant, fetch the detail page HTML and extract:
 *      - title, summary, full description
 *      - deadline date
 *      - funding amount (parse "up to €X", "$X", "UAH X")
 *      - country / funder
 *      - eligibility ("Who can apply" section)
 *      - application URL
 *
 * Output records use funding_format: "grant" so they are treated as live
 * applyable calls by the public catalogue filter (isActiveApplyable).
 */

import type { CrawledGrant } from "../types";

const BASE = "https://getgrant.ua";

/** Categories to crawl — each has an English listing page. */
const CATEGORY_PAGES = [
  "communities",
  "ngo",
  "business",
  "hei",
  "culture",
  "media",
  "healthcare",
  "researchers",
  "startups",
  "individuals",
  "frontline",
];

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

function parseAmount(raw: string): number | null {
  if (!raw) return null;
  const s = raw.toLowerCase();
  // Pattern: optional "up to", then currency symbol/code, then amount, then optional multiplier
  // e.g. "up to €300,000", "$40,000", "C$3,500 per month", "UAH 2.5 million"
  let m = s.match(/(?:up to\s*)?(?:€|\$|c\$|cad|uah|usd|eur|gbp|£)?\s*([\d][\d.,]*)\s*(million|мільйон|тис|thousand)?/i);
  if (!m) {
    // Try: number then currency
    m = s.match(/([\d.,]+)\s*(?:€|\$|c\$|cad|uah|usd|eur|gbp|£)/i);
  }
  if (!m) return null;
  let numStr = m[1].replace(/[^0-9.,]/g, "").replace(/,/g, "");
  // Handle "2.5 million" / "2.5 мільйон"
  const mult = m[2] ? m[2].toLowerCase() : "";
  if (mult && (mult === "million" || mult === "мільйон")) {
    const [whole, frac] = numStr.split(".");
    if (frac) {
      numStr = (whole + frac + "000000").replace(/^0+/, "");
    } else {
      numStr = (numStr + "000000");
    }
  } else if (mult && (mult === "тис" || mult === "thousand")) {
    const [whole, frac] = numStr.split(".");
    if (frac) {
      numStr = (whole + frac + "000").replace(/^0+/, "");
    } else {
      numStr = (numStr + "000");
    }
  }
  const val = parseFloat(numStr);
  if (Number.isNaN(val) || val <= 0) return null;
  // Determine currency from the raw string
  if (s.includes("uah") || /грн|₴/.test(s)) return Math.round(val * 0.027);
  if (s.includes("cad") || s.includes("c$")) return Math.round(val * 0.73); // CAD → USD
  if (s.includes("gbp") || s.includes("£")) return Math.round(val * 1.27); // GBP → USD
  if (s.includes("usd") || s.includes("$")) return Math.round(val);
  if (s.includes("eur") || s.includes("€")) return Math.round(val * 1.09);
  return Math.round(val);
}

function extractText(html: string, selector: string): string {
  // Simple regex-based extraction for common HTML patterns
  const re = new RegExp(`${selector}[^>]*>([^<]+)<`, "i");
  const m = html.match(re);
  return m ? m[1].trim() : "";
}

function stripHtml(html: string): string {
  return html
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

function extractGrantDetail(html: string, url: string): Partial<CrawledGrant> {
  const text = stripHtml(html);
  const lower = text.toLowerCase();

  // Deadline — prefer "Deadline: DD.MM.YYYY" or "Deadline: Month DD, YYYY"
  let deadline: string | null = null;
  const dMatch = text.match(/[Dd]eadline[\s]*([^\n]{3,50})/);
  if (dMatch) {
    deadline = parseDateFlexible(dMatch[1]);
  }
  // Fallback: "apply by DD.MM.YYYY"
  if (!deadline) {
    const dMatch2 = text.match(/(?:apply by|deadline|closing)[:\s]*(\d{1,2}[.\-/]\d{1,2}[.\-/]\d{2,4})/i);
    if (dMatch2) deadline = parseDateFlexible(dMatch2[1]);
  }
  // Amount
  let amount: number | null = null;
  const amtMatch = text.match(/(?:up to|€|\$|uah|usd|eur|стипендія|гранти?)\s*[:\s]*([^\n]{5,60})/i);
  if (amtMatch) {
    amount = parseAmount(amtMatch[1]);
  }
  if (!amount) {
    const amt2 = text.match(/([\d.,]+)\s*(?:€|\$|uah|usd|eur)\b/i);
    if (amt2) amount = parseAmount(amt2[0]);
  }

  // Title from <title> tag
  let title = "";
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  if (titleMatch) {
    title = titleMatch[1].replace(/– GetGrant$/, "").replace(/ – GetGrant$/, "").trim();
  }

  // Country / funder
  let country = "";
  const countryPatterns = [
    "European Union", "United States", "United Kingdom", "Ukraine",
    "Germany", "Netherlands", "Switzerland", "Austria", "Poland",
  ];
  for (const c of countryPatterns) {
    if (lower.includes(c.toLowerCase())) {
      country = c;
      break;
    }
  }

  // Summary — first meaningful paragraph
  let summary = "";
  const summaryMatch = text.match(/^.{20,300}$/m);
  if (summaryMatch) summary = summaryMatch[0].slice(0, 280);

  // Full description
  let fullDesc = text.slice(0, 3000);

  // Application URL — look for "apply" or "submit" links
  let appUrl = "";
  const appLinkMatch = html.match(/href="(https?:\/\/[^"]+)"[^>]*>(?:[Aa]pply|[Ss]ubmit|[Oo]fficial|[Ll]earn [Mm]ore|[Vv]isit)/i);
  if (appLinkMatch) appUrl = appLinkMatch[1];

  // Rolling (open-ended)?
  const isRolling = /rolling|ongoing|accepted on an ongoing basis|закритий|accepted on a rolling basis/i.test(lower);

  return {
    title: title || "GetGrant opportunity",
    summary,
    full_description: fullDesc,
    funding_min: amount,
    funding_max: amount,
    currency: amount ? (lower.includes("uah") ? "UAH" : lower.includes("eur") ? "EUR" : "USD") : null,
    deadline_at: deadline,
    is_rolling: isRolling,
    source_url: url,
    application_url: appUrl,
    countries: country ? [country] : [],
    published_at: todayIso(),
  };
}

async function fetchHtml(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { "User-Agent": "GRANTWORLD-Bot/1.0 (grant aggregator)" },
    redirect: "follow",
  });
  if (!res.ok) return "";
  return res.text();
}

export async function crawlGetGrant(opts: {
  limit?: number;
  maxPages?: number;
  onProgress?: (msg: string) => void;
}): Promise<CrawledGrant[]> {
  const limit = opts.limit ?? 200;
  const maxPages = opts.maxPages ?? 10;

  // Step 1: Get all grant URLs from sitemap
  const sitemapUrl = `${BASE}/sitemap.xml`;
  const sitemapHtml = await fetchHtml(sitemapUrl);
  const grantUrls: string[] = [];
  const urlMatches = sitemapHtml.matchAll(/<loc>([^<]+)<\/loc>/g);
  for (const m of urlMatches) {
    const url = m[1].trim();
    if (url.includes("/en/grants-and-funding/") && !url.endsWith("/") || (url.includes("/en/grants-and-funding/") && !url.includes("category") && !url.includes("topics") && !url.includes("deadlines"))) {
      if (!url.includes("category") && !url.includes("topics") && !url.includes("deadlines") && !url.includes("horizon-europe")) {
        grantUrls.push(url);
      }
    }
  }
  // Deduplicate
  const uniqueUrls = [...new Set(grantUrls)];
  opts.onProgress?.(`GetGrant: ${uniqueUrls.length} grant URLs from sitemap`);

  // Step 2: Fetch category pages to identify open grants
  const openUrls = new Set<string>();
  for (const cat of CATEGORY_PAGES) {
    const catUrl = `${BASE}/en/grant-category/${cat}/`;
    const catHtml = await fetchHtml(catUrl);
    // Extract grant links from category page
    const linkRe = /href="(https?:\/\/getgrant\.ua\/en\/grants-and-funding\/[^"]+)"/g;
    let linkMatch: RegExpExecArray | null;
    while ((linkMatch = linkRe.exec(catHtml)) !== null && openUrls.size < limit * 3) {
      openUrls.add(linkMatch[1].replace(/\/$/, ""));
    }
  }
  opts.onProgress?.(`GetGrant: ${openUrls.size} grant URLs from ${CATEGORY_PAGES.length} category pages`);

  // Step 3: Fetch each open grant detail page
  const results: CrawledGrant[] = [];
  const today = todayIso();

  // Collect all candidate URLs (sitemap + category pages)
  const candidates = [...new Set([...uniqueUrls.map((u) => u.replace(/\/$/, "")), ...openUrls])];
  const urlsToFetch = candidates.slice(0, limit);

  for (let i = 0; i < urlsToFetch.length; i++) {
    const url = urlsToFetch[i];
    if (results.length >= limit) break;

    const html = await fetchHtml(url);
    if (!html) continue;

    const detail = extractGrantDetail(html, url);
    if (!detail.title) continue;

    // Skip if deadline is clearly in the past (but keep rolling)
    const deadline = detail.deadline_at;
    if (!detail.is_rolling && deadline && deadline < today) {
      continue; // expired — skip
    }

    const id = `getgrant_${slugify(detail.title)}`;
    results.push({
      id,
      source_id: "getgrant",
      source_url: url,
      title: detail.title,
      summary: detail.summary || detail.title,
      full_description: detail.full_description || "",
      grant_type: "grant",
      funding_min: detail.funding_min,
      funding_max: detail.funding_max,
      currency: detail.currency || "USD",
      funding_format: "grant",
      co_financing_required: false,
      countries: detail.countries || [],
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
      published_at: detail.published_at || today,
      opens_at: null,
      deadline_at: detail.deadline_at || null,
      timezone: null,
      is_rolling: detail.is_rolling || false,
      status: "published",
      verification_status: "unverified",
      verified_at: null,
      extraction_confidence: 0.8,
      categories: [],
      application_url: detail.application_url || url,
      is_demo: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    } as CrawledGrant);

    if ((i + 1) % 20 === 0) {
      opts.onProgress?.(`GetGrant: fetched ${i + 1}/${urlsToFetch.length} (${results.length} active)`);
    }
  }

  opts.onProgress?.(`GetGrant: done — ${results.length} active grants extracted`);
  return results;
}
