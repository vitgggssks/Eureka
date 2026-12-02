import { GrantProgram, MatchResult, MatchCriterion, OrgProfileInput } from "./types";
import { searchGrants } from "./store";
import { fmtMoney } from "./format";
import { TfidfIndex } from "./semantic";

/* ============================================================
   AI GRANT MATCHING — hybrid scoring.
   Layer 1 (60%): deterministic eligibility rule engine — legal
   checks, fully explainable (met/unmet criteria, reasons).
   Layer 2 (40%): semantic fit — TF-IDF cosine similarity between
   the org profile and program texts (pgvector + embeddings in
   apps/api for production scale, same blend semantics).
   ============================================================ */

const CATEGORY_INDUSTRY_MAP: Record<string, string[]> = {
  "energy-environment": ["energy", "renewable", "environment", "solar", "wind", "sustainability", "decarbonisation"],
  agriculture: ["agriculture", "farm", "food", "agro", "farming"],
  research: ["research", "science", "r&d", "rnd", "innovation"],
  education: ["education", "school", "university", "training", "edtech"],
  startups: ["startup", "accelerator", "venture", "deep tech", "scale-up"],
  health: ["health", "medical", "pharma", "clinic", "healthcare"],
  culture: ["culture", "creative", "media", "arts", "film"],
  impact: ["impact", "social", "development", "community"],
  charity: ["charity", "humanitarian", "ngo"],
  municipal: ["municipal", "city", "urban"],
  sport: ["sport", "athletic", "fitness"],
  corporate: ["corporate", "employee"],
  "private-foundations": ["philanthropy", "foundation"],
  international: ["international", "cross-border", "eu"],
  "state-public": ["public", "state", "government"],
  communal: ["community", "communal", "rural"]
};

const GLOBAL = "*";

function overlaps(a: string[], b: string[]): boolean {
  return a.some((x) => b.some((y) => y.toLowerCase().includes(x.toLowerCase()) || x.toLowerCase().includes(y.toLowerCase())));
}

function categoryIndustryMatch(grantCategories: string[], industries: string[]): boolean {
  const industryBlob = industries.join(" ").toLowerCase();
  return grantCategories.some((c) => {
    const kws = CATEGORY_INDUSTRY_MAP[c] || [];
    return kws.some((k) => industryBlob.includes(k));
  });
}

function meetsAge(grant: GrantProgram, ageMonths: number | null): boolean {
  if (grant.company_age_months === null || grant.company_age_months <= 0) return true;
  if (ageMonths === null) return true; // unknown — do not penalize, mark unknown
  return ageMonths >= grant.company_age_months;
}

export function matchGrants(profile: OrgProfileInput, limit = 12): MatchResult[] {
  const { items } = searchGrants({ limit: 60, openOnly: false });

  /* Layer 2: semantic index over the scored corpus */
  const index = new TfidfIndex(items.map((gr) => ({
    id: gr.id,
    text: [gr.title, gr.summary, gr.industries.join(" "), gr.target_groups.join(" "), gr.categories.join(" ")].join(" ")
  })));
  const queryText = [
    profile.projectSummary,
    profile.legalForm,
    profile.industries.join(" "),
    profile.targetGroups.join(" ")
  ].join(" ");
  const raw = index.search(queryText);
  const maxSim = raw.length > 0 ? raw[0].score : 0;

  const results: MatchResult[] = items.map((gr) => scoreGrant(gr, profile, maxSim > 0 ? (raw.find((x) => x.id === gr.id)?.score ?? 0) / maxSim : 0));
  results.sort((a, b) => Number(b.eligible) - Number(a.eligible) || b.score - a.score);
  return results.slice(0, limit);
}

export function scoreGrant(gr: GrantProgram, p: OrgProfileInput, semanticSim = 0): MatchResult {
  const met: MatchCriterion[] = [];
  const unmet: MatchCriterion[] = [];
  const reasons: string[] = [];
  const recommendations: string[] = [];
  let eligible = true;
  let score = 0;

  /* --- HARD criterion 1: geography --- */
  const geoOk = gr.countries.length === 0 || gr.countries.includes(p.countryCode) || gr.countries.includes(GLOBAL) ||
    (p.countriesOfActivity.some((c) => gr.countries.includes(c)));
  if (geoOk) {
    met.push({ code: "geo", label: "Geographic eligibility", status: "met", detail: `Open to ${gr.countries.map((c) => c || "—").join(", ") || "any country"}; your organization is ${p.countryCode}.` });
    score += 20;
  } else {
    eligible = false;
    unmet.push({ code: "geo", label: "Geographic eligibility", status: "unmet", detail: `Program accepts applicants from: ${gr.countries.join(", ")}.` });
    reasons.push(`Your organization (${p.countryCode}) is not among the eligible countries.`);
    recommendations.push(`Apply only if you have a registered legal entity in one of: ${gr.countries.join(", ")}.`);
  }

  /* --- HARD criterion 2: legal form / applicant type --- */
  const legalOk = gr.legal_entities.length === 0 || overlaps([p.legalForm], gr.legal_entities);
  if (legalOk) {
    met.push({ code: "legal", label: "Applicant type", status: "met", detail: gr.legal_entities.length ? `Accepts: ${gr.legal_entities.join(", ")}.` : "Any legal entity may apply." });
    score += 15;
  } else {
    eligible = false;
    unmet.push({ code: "legal", label: "Applicant type", status: "unmet", detail: `Accepts only: ${gr.legal_entities.join(", ")}.` });
    reasons.push(`Legal form “${p.legalForm}” is not in the accepted list.`);
    recommendations.push(`Consider applying through a partner with an accepted legal form (${gr.legal_entities.join(", ")}) — or verify with the donor whether subcontracting is allowed.`);
  }

  /* --- SOFT: sector/category alignment --- */
  const sectorOk = categoryIndustryMatch(gr.categories, p.industries.length ? p.industries : [""]);
  if (sectorOk) {
    met.push({ code: "sector", label: "Sector alignment", status: "met", detail: `Your industries (${p.industries.join(", ") || "n/a"}) relate to program scope.` });
    score += 20;
  } else {
    unmet.push({ code: "sector", label: "Sector alignment", status: "unknown", detail: "Industry keywords did not clearly match program scope." });
    recommendations.push("Strengthen the project summary: explicitly connect your activity to the program scope.");
    score += 6;
  }

  /* --- SOFT: funding window overlap --- */
  const pMin = p.fundingMin ?? 0;
  const pMax = p.fundingMax ?? pMin;
  const gMin = gr.funding_min ?? 0;
  const gMax = gr.funding_max ?? Number.MAX_SAFE_INTEGER;
  const fundingOk = pMax >= gMin && pMin <= gMax;
  if (gr.funding_min === null && gr.funding_max === null) {
    met.push({ code: "funding", label: "Funding range", status: "unknown", detail: "Program does not publish a fixed range — check official source." });
    score += 10;
  } else if (fundingOk) {
    met.push({ code: "funding", label: "Funding range", status: "met", detail: `Your need (${fmtMoney(pMin, p.currency)}–${fmtMoney(pMax, p.currency)}) fits program window ${fmtMoney(gr.funding_min, gr.currency)}–${fmtMoney(gr.funding_max, gr.currency)}.` });
    score += 15;
  } else {
    unmet.push({ code: "funding", label: "Funding range", status: "unmet", detail: `Program window: ${fmtMoney(gr.funding_min, gr.currency)}–${fmtMoney(gr.funding_max, gr.currency)}.` });
    recommendations.push(`Adjust requested budget toward ${fmtMoney(gr.funding_min, gr.currency)}–${fmtMoney(gr.funding_max, gr.currency)} or split the project into phases.`);
  }

  /* --- HARD-ish: co-financing --- */
  if (gr.co_financing_required === true && !p.coFinancingAvailable) {
    eligible = false;
    unmet.push({ code: "cofin", label: "Co-financing", status: "unmet", detail: "Program requires co-financing." });
    reasons.push("Program requires the applicant to contribute own or third-party funds.");
    recommendations.push("Secure a co-financing commitment (own funds, bank letter or partner contribution) before applying.");
  } else if (gr.co_financing_required === true && p.coFinancingAvailable) {
    met.push({ code: "cofin", label: "Co-financing", status: "met", detail: "You confirmed ability to co-finance." });
    score += 10;
  } else {
    met.push({ code: "cofin", label: "Co-financing", status: "met", detail: "No co-financing requirement published." });
    score += 8;
  }

  /* --- SOFT: company age --- */
  if (meetsAge(gr, p.ageMonths)) {
    met.push({ code: "age", label: "Company age", status: gr.company_age_months ? "met" : "unknown", detail: gr.company_age_months ? `Requires ≥ ${gr.company_age_months} months; yours: ${p.ageMonths ?? "unknown"}.` : "No minimum company age published." });
    score += 8;
  } else {
    unmet.push({ code: "age", label: "Company age", status: "unmet", detail: `Requires ≥ ${gr.company_age_months} months of registration.` });
    reasons.push(`Company age (${p.ageMonths} months) is below the minimum (${gr.company_age_months}).`);
  }

  /* --- SOFT: deadline pressure --- */
  const d = gr.deadline_at;
  if (gr.is_rolling) {
    met.push({ code: "deadline", label: "Deadline", status: "met", detail: "Rolling intake — apply anytime." });
    score += 12;
  } else if (d) {
    const days = Math.ceil((new Date(d + "T00:00:00Z").getTime() - Date.now()) / 86400000);
    if (days < 0) {
      unmet.push({ code: "deadline", label: "Deadline", status: "unmet", detail: `Closed on ${d}.` });
      reasons.push("The deadline has already passed.");
    } else if (days <= 21) {
      met.push({ code: "deadline", label: "Deadline", status: "met", detail: `${days} days left — tight but feasible with focused preparation.` });
      score += 8;
      recommendations.push(`Only ${days} days remain — prioritize document collection immediately.`);
    } else {
      met.push({ code: "deadline", label: "Deadline", status: "met", detail: `${days} days left until ${d}.` });
      score += 12;
    }
  }

  /* ---- blend: rules 60% + semantic 40% ---- */
  const ruleScore = Math.max(0, Math.min(100, Math.round(score)));
  const semanticScore = Math.round(Math.max(0, Math.min(1, semanticSim)) * 100);
  const blended = Math.round(ruleScore * 0.6 + semanticScore * 0.4);
  met.push({
    code: "semantic",
    label: "Semantic fit",
    status: semanticScore >= 25 ? "met" : "unknown",
    detail: `Text similarity between your profile and this program: ${semanticScore}% (normalized to the best semantic match in the catalog; TF-IDF cosine here, pgvector + embedding models in production).`
  });

  return {
    grant: gr,
    score: blended,
    ruleScore,
    semanticScore,
    eligible,
    met,
    unmet,
    reasons,
    recommendations
  };
}
