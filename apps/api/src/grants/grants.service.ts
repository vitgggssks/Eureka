import { Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../common/prisma.service";

export interface SearchParams {
  q?: string; country?: string; type?: string; category?: string;
  openOnly?: boolean; deadlineBefore?: Date; minAmount?: number; maxAmount?: number;
  page?: number; limit?: number; sort?: "newest" | "deadline" | "amount_desc";
}

@Injectable()
export class GrantsService {
  constructor(private prisma: PrismaService) {}

  async search(p: SearchParams) {
    const page = Math.max(1, p.page || 1);
    const limit = Math.min(60, Math.max(1, p.limit || 12));
    const where: Prisma.GrantProgramWhereInput = { status: "published" };

    if (p.q) {
      const words = p.q.split(/\s+/).filter((w) => w.length > 2).slice(0, 6);
      where.OR = words.flatMap((w) => [
        { title: { contains: w, mode: "insensitive" } },
        { summary: { contains: w, mode: "insensitive" } },
        { industries: { has: w } },
        { targetGroups: { has: w } }
      ]);
    }
    if (p.country) where.countries = { has: p.country };
    if (p.type) where.grantType = p.type as never;
    if (p.category) where.categories = { has: p.category };
    if (p.openOnly) where.OR = [{ isRolling: true }, { deadlineAt: { gte: new Date() } }];
    if (p.deadlineBefore) where.deadlineAt = { lte: p.deadlineBefore };
    if (p.minAmount != null || p.maxAmount != null) {
      where.AND = [
        ...(p.minAmount != null ? [{ OR: [{ fundingMax: { gte: BigInt(p.minAmount) } }, { fundingMax: null }] }] : []),
        ...(p.maxAmount != null ? [{ OR: [{ fundingMin: { lte: BigInt(p.maxAmount) } }, { fundingMin: null }] }] : [])
      ];
    }
    const orderBy: Prisma.GrantProgramOrderByWithRelationInput =
      p.sort === "deadline" ? { deadlineAt: "asc" } :
      p.sort === "amount_desc" ? { fundingMax: "desc" } :
      { publishedAt: "desc" };

    const [items, total] = await Promise.all([
      this.prisma.grantProgram.findMany({ where, orderBy, skip: (page - 1) * limit, take: limit }),
      this.prisma.grantProgram.count({ where })
    ]);
    return { total, page, pages: Math.max(1, Math.ceil(total / limit)), items };
  }

  async bySlug(slug: string) {
    return this.prisma.grantProgram.findFirst({ where: { OR: [{ slug }, { id: slug }] } });
  }

  async incrementView(slugOrId: string) {
    const g = await this.bySlug(slugOrId);
    if (g) await this.prisma.$executeRaw`UPDATE "GrantVersion" SET change = change WHERE false`; // no-op guard
    return g;
  }
}
