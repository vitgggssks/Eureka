import { Injectable } from "@nestjs/common";
import { PrismaService } from "../common/prisma.service";
import { GrantsService } from "../grants/grants.service";

export interface OrgProfileInput {
  countryCode: string;
  legalForm: string;
  industries: string[];
  employees?: number | null;
  ageMonths?: number | null;
  fundingMin?: number | null;
  fundingMax?: number | null;
  currency?: string;
  coFinancingAvailable?: boolean;
  countriesOfActivity?: string[];
}

export interface MatchResult {
  grant: Record<string, unknown>;
  score: number;
  eligible: boolean;
  reasons: string[];
}

/* Rule-based eligibility engine (parity with apps/web/lib/matching.ts).
   Semantic similarity via pgvector is layered separately in Phase 6. */
@Injectable()
export class MatchingService {
  constructor(private prisma: PrismaService, private grants: GrantsService) {}

  async match(p: OrgProfileInput, limit = 12): Promise<{ matches: MatchResult[] }> {
    const { items } = await this.grants.search({ limit: 60 });
    const matches = items.map((g) => {
      let score = 0;
      let eligible = true;
      const reasons: string[] = [];

      const geoOk = g.countries.length === 0 || g.countries.includes(p.countryCode) || g.countries.includes("*") ||
        (p.countriesOfActivity || []).some((c) => g.countries.includes(c));
      if (geoOk) score += 20;
      else { eligible = false; reasons.push(`Eligible countries: ${g.countries.join(", ")}.`); }

      const legalOk = g.legalEntities.length === 0 || g.legalEntities.some((x) => x.toLowerCase().includes(p.legalForm.toLowerCase()) || p.legalForm.toLowerCase().includes(x.toLowerCase()));
      if (legalOk) score += 15;
      else { eligible = false; reasons.push(`Accepted applicant types: ${g.legalEntities.join(", ")}.`); }

      const industryBlob = p.industries.join(" ").toLowerCase();
      const sectorKw: Record<string, string[]> = {
        "energy-environment": ["energy", "renewable", "environment"], agriculture: ["agriculture", "farm", "food"],
        research: ["research", "science"], education: ["education", "school"], health: ["health", "medical"],
        startups: ["startup", "accelerator"], culture: ["culture", "creative"], impact: ["impact", "social"]
      };
      const sectorOk = g.categories.some((c) => (sectorKw[c] || []).some((k) => industryBlob.includes(k)));
      if (sectorOk) score += 20; else score += 6;

      const pMin = p.fundingMin ?? 0, pMax = p.fundingMax ?? pMin;
      const gMin = g.fundingMin !== null ? Number(g.fundingMin) : 0;
      const gMax = g.fundingMax !== null ? Number(g.fundingMax) : Number.MAX_SAFE_INTEGER;
      if (gMax === Number.MAX_SAFE_INTEGER && gMin === 0) score += 10;
      else if (pMax >= gMin && pMin <= gMax) score += 15;
      else reasons.push(`Funding window ${gMin}–${gMax} ${g.currency || ""} does not cover requested ${pMin}–${pMax}.`);

      if (g.coFinancingRequired === true && !p.coFinancingAvailable) {
        eligible = false; reasons.push("Co-financing is mandatory for this program.");
      } else score += g.coFinancingRequired === true ? 10 : 8;

      if (g.companyAgeMonths && p.ageMonths != null && p.ageMonths < g.companyAgeMonths) {
        eligible = false; reasons.push(`Requires company age ≥ ${g.companyAgeMonths} months.`);
      } else score += 8;

      if (g.isRolling) score += 12;
      else if (g.deadlineAt) {
        const days = Math.ceil((g.deadlineAt.getTime() - Date.now()) / 86400000);
        if (days < 0) { reasons.push("Deadline passed."); score = Math.max(0, score - 12); }
        else score += days <= 21 ? 8 : 12;
      }

      return { grant: g as unknown as Record<string, unknown>, score: Math.max(0, Math.min(100, Math.round(score))), eligible, reasons };
    });
    matches.sort((a, b) => Number(b.eligible) - Number(a.eligible) || b.score - a.score);
    return { matches: matches.slice(0, limit) };
  }
}
