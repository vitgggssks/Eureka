import { Injectable } from "@nestjs/common";
import { PrismaService } from "../common/prisma.service";
import { GrantRecord } from "./types";

@Injectable()
export class IngestService {
  constructor(private prisma: PrismaService) {}

  async ingest(sourceId: string, items: GrantRecord[]) {
    let created = 0, updated = 0;
    for (const it of items) {
      if (!it.title || !it.source_url) continue;
      const slug = it.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80);
      const data = {
        title: it.title,
        summary: it.summary,
        fullDescription: it.full_description,
        grantType: (it.grant_type || "state") as never,
        sourceUrl: it.source_url,
        applicationUrl: it.application_url,
        sourceId,
        countries: it.countries || [],
        fundingMin: it.funding_min != null ? BigInt(Math.round(it.funding_min)) : null,
        fundingMax: it.funding_max != null ? BigInt(Math.round(it.funding_max)) : null,
        currency: it.currency,
        publishedAt: it.published_at ? new Date(it.published_at) : null,
        deadlineAt: it.deadline_at ? new Date(it.deadline_at) : null,
        isRolling: it.is_rolling ?? true,
        legalEntities: it.legal_entities || [],
        industries: it.industries || [],
        targetGroups: it.target_groups || [],
        extractionConfidence: it.extraction_confidence ?? null,
        categories: it.categories || [],
        isDemo: false,
        updatedAt: new Date()
      };
      const existing = await this.prisma.grantProgram.findFirst({ where: { sourceId, sourceUrl: it.source_url } });
      if (existing) {
        await this.prisma.grantProgram.update({ where: { id: existing.id }, data });
        await this.prisma.grantVersion.create({ data: { grantId: existing.id, actor: `crawler:${sourceId}`, change: "Field update from source re-crawl" } });
        updated++;
      } else {
        await this.prisma.grantProgram.create({ data: { ...data, slug: `${slug}-${Math.random().toString(36).slice(2, 8)}`, status: "draft", verificationStatus: "pending" } });
        created++;
      }
    }
    await this.prisma.source.update({ where: { id: sourceId }, data: { lastRunAt: new Date(), lastStatus: "ok", lastFound: items.length, lastError: null } }).catch(() => {});
    return { created, updated };
  }
}
