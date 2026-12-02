import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { PrismaService } from "../common/prisma.service";
import { JwtAuthGuard } from "../common/jwt-auth.guard";
import { Roles } from "../common/roles.decorator";

@Controller("sources")
@UseGuards(JwtAuthGuard)
export class SourcesController {
  constructor(private prisma: PrismaService) {}

  @Get()
  async list() { return { sources: await this.prisma.source.findMany() }; }

  @Post()
  @Roles("admin")
  async create(@Body() b: { id?: string; name: string; url: string; type: string; country?: string; language?: string; notes?: string }) {
    const src = await this.prisma.source.create({
      data: {
        id: b.id || b.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40),
        name: b.name, url: b.url, type: b.type,
        country: b.country || "*", language: b.language || "en",
        enabled: false, requiresVerification: true, notes: b.notes || null
      }
    });
    return { source: src, note: "New sources require admin URL verification before first crawl." };
  }
}
