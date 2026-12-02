import { SearchOpts } from "./store";
import { countryName } from "./format";

/* ============================================================
   Natural-language grant search parser.
   Rule-based entity extraction: countries, currencies+amounts,
   sectors, applicant types, urgency. Deterministic and explainable.
   An optional LLM layer (llm-router) can enrich it later; the
   rule layer guarantees zero hallucination.
   ============================================================ */

export interface ParsedQuery {
  filters: SearchOpts;
  interpretation: string[];   // human-readable "we understood" lines
  confidence: number;         // 0..1 based on extracted entity count
  keywords: string[];
}

const COUNTRY_HINTS: Array<[RegExp, string]> = [
  [/\bukrain(e|ian)\b/i, "UA"], [/\bgerman(y|)\b/i, "DE"], [/\bpoland|polish\b/i, "PL"],
  [/\bfrance|french\b/i, "FR"], [/\bspain|spanish\b/i, "ES"], [/\bitaly|italian\b/i, "IT"],
  [/\bunited states|usa|america|american\b/i, "US"], [/\bunited kingdom|britain|british\b/i, "GB"],
  [/\bcanada|canadian\b/i, "CA"], [/\baustralia|australian\b/i, "AU"], [/\bjapan\b/i, "JP"],
  [/\bsouth korea|korean\b/i, "KR"], [/\bindia|indian\b/i, "IN"], [/\bbrazil|brazilian\b/i, "BR"],
  [/\bmexico|mexican\b/i, "MX"], [/\bsouth africa\b/i, "ZA"], [/\bnigeria|nigerian\b/i, "NG"],
  [/\bkenya|kenyan\b/i, "KE"], [/\bturkey|turkish\b/i, "TR"], [/\bgeorgia|georgian\b/i, "GE"],
  [/\bmoldova|moldovan\b/i, "MD"], [/\bromania|romanian\b/i, "RO"], [/\bhungary|hungarian\b/i, "HU"],
  [/\bslovakia|slovak\b/i, "SK"], [/\bnetherlands|dutch\b/i, "NL"], [/\bswitzerland|swiss\b/i, "CH"],
  [/\bsweden|swedish\b/i, "SE"], [/\bnorway|norwegian\b/i, "NO"], [/\bdenmark|danish\b/i, "DK"],
  [/\bfinland|finnish\b/i, "FI"], [/\bczech\b/i, "CZ"], [/\baustria|austrian\b/i, "AT"],
  [/\bbelgium|belgian\b/i, "BE"], [/\bireland|irish\b/i, "IE"], [/\bgreece|greek\b/i, "GR"],
  [/\bportugal|portuguese\b/i, "PT"], [/\bbulgaria|bulgarian\b/i, "BG"], [/\bcroatia|croatian\b/i, "HR"],
  [/\bestonia|estonian\b/i, "EE"], [/\blatvia|latvian\b/i, "LV"], [/\blithuania|lithuanian\b/i, "LT"],
  [/\bslovenia|slovenian\b/i, "SI"], [/\bcyprus\b/i, "CY"], [/\bmalta\b/i, "MT"], [/\bluxembourg\b/i, "LU"],
  [/\biceland\b/i, "IS"], [/\bspain\b/i, "ES"]
];

const CATEGORY_HINTS: Array<[RegExp, string, string]> = [
  [/\brenewable|solar|wind|energy product|energy product|energy fac|decarbon|green energy\b/i, "energy-environment", "energy & environment"],
  [/\bagricultur|farm|agro|food production\b/i, "agriculture", "agriculture"],
  [/\beducation|school|scholarship|university\b/i, "education", "education"],
  [/\bresearch|science|r&d|rd\b/i, "research", "research & science"],
  [/\bstartup|accelerator|incubator\b/i, "startups", "startups & accelerators"],
  [/\bngo|civil society|non-?profit\b/i, "charity", "NGO & charity"],
  [/\bcultur|creative|art|media\b/i, "culture", "culture & creative"],
  [/\bhealth|medical|hospital|clinic\b/i, "health", "health & medicine"],
  [/\bsport|athlet\b/i, "sport", "sport"],
  [/\bimpact|social enterprise\b/i, "impact", "impact funding"],
  [/\bmanufactur|industrial|factory\b/i, "state-public", "industry & manufacturing programs"],
  [/\bmunicipal|city council|urban\b/i, "municipal", "municipal programs"]
];

const TYPE_HINTS: Array<[RegExp, string, string]> = [
  [/\bstate|government|national program\b/i, "state", "state programs"],
  [/\binternational|intergovernmental|eu program|european\b/i, "international", "international programs"],
  [/\bmunicipal|city\b/i, "municipal", "municipal programs"],
  [/\bcommunal|community\b/i, "communal", "communal programs"],
  [/\bprivate|foundation|philanthrop|corporate\b/i, "private", "private & corporate funds"]
];

const APPLICANT_HINTS: Array<[RegExp, string]> = [
  [/\bsme|small and medium|small business|llc|ltd|company\b/i, "SMEs"],
  [/\bmanufacturer|manufacturing company\b/i, "Manufacturing companies"],
  [/\bmunicipality|city\b/i, "Municipalities"],
  [/\bngo|non-?profit\b/i, "NGOs"],
  [/\bstart-?up\b/i, "Startups"],
  [/\bresearcher|scientist|phd\b/i, "Researchers"],
  [/\bstudent|scholarship\b/i, "Students"],
  [/\bfarmer\b/i, "Farmers"]
];

function parseAmount(raw: string, mult: number): number {
  const num = parseFloat(raw.replace(/[',\s]/g, "").replace(/(.*\d)\.?$/, "$1"));
  return isNaN(num) ? NaN : num * mult;
}

export function parseNaturalQuery(text: string): ParsedQuery {
  const t = text.toLowerCase();
  const filters: SearchOpts = {};
  const interpretation: string[] = [];
  let entities = 0;

  // countries
  for (const [re, code] of COUNTRY_HINTS) {
    if (re.test(t)) {
      filters.country = code;
      interpretation.push(`Country: ${countryName(code)}`);
      entities++;
      break;
    }
  }
  if (/\beuropean union|\beu\b|europe-?wide|cross-?border/i.test(t) && !filters.country) {
    filters.country = "EU";
    interpretation.push("Country: EU (multi-country)");
    entities++;
  }

  // amounts: €100,000 / 1.2 million EUR / $50k / up to 2 million uah
  const amountRe = /([€$£₴]\s?\d[\d.,]*\s*(k|thousand|million|mln|bn|billion)?)|(\d[\d.,]*\s*(k|thousand|million|mln|billion)?\s*(eur|euro|usd|dollars?|uah|hryvnia|pln|gbp|pounds?)\b)/g;
  let maxAmount: number | null = null;
  let m: RegExpExecArray | null;
  while ((m = amountRe.exec(t)) !== null) {
    const seg = m[0].toLowerCase();
    const numMatch = seg.match(/(\d[\d.,]*)/);
    if (!numMatch) continue;
    const mult = /million|mln/.test(seg) ? 1_000_000 : /billion|bn/.test(seg) ? 1_000_000_000 : /(\dk\b|thousand)/.test(seg) ? 1_000 : 1;
    const num = parseAmount(numMatch[1], mult);
    if (!isNaN(num) && num > 0) {
      maxAmount = maxAmount === null ? num : Math.max(maxAmount, num);
      entities++;
    }
  }
  if (maxAmount !== null) {
    filters.maxAmount = maxAmount;
    interpretation.push(`Funding need: up to ${maxAmount.toLocaleString("en-US")}`);
  }

  // categories (first match wins as primary, others become keywords)
  let primaryCategory: string | null = null;
  for (const [re, slug, label] of CATEGORY_HINTS) {
    if (re.test(t)) {
      if (!primaryCategory) {
        primaryCategory = slug;
        filters.category = slug;
        interpretation.push(`Sector: ${label}`);
        entities++;
      }
    }
  }

  // grant type
  for (const [re, type, label] of TYPE_HINTS) {
    if (re.test(t)) {
      filters.type = type as SearchOpts["type"];
      interpretation.push(`Funding type: ${label}`);
      entities++;
      break;
    }
  }

  // applicant target group
  for (const [re, group] of APPLICANT_HINTS) {
    if (re.test(t)) {
      filters.targetGroup = group;
      interpretation.push(`Applicant type: ${group}`);
      entities++;
      break;
    }
  }

  if (/closing soon|urgent|deadline|this month|quickly/i.test(t)) {
    filters.sort = "deadline";
    filters.openOnly = true;
    interpretation.push("Sorting by nearest deadlines (open calls only)");
    entities++;
  }

  // leftover meaningful words become free keywords
  const stop = new Set(["find", "grants", "grant", "for", "the", "and", "with", "looking", "want", "need", "to", "a", "an", "of", "in", "my", "our", "funding", "fund", "money", "about", "build", "building", "looking"]);
  const keywords = t.split(/[^a-zа-яіїєґ0-9]+/i).filter((w) => w.length > 3 && !stop.has(w));
  filters.q = keywords.slice(0, 6).join(" ");

  const confidence = Math.min(1, entities / 4);
  return { filters, interpretation: interpretation.length ? interpretation : ["General keyword search across the catalog"], confidence, keywords };
}
