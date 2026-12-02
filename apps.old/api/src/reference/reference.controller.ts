import { Controller, Get } from "@nestjs/common";
import { PrismaService } from "../common/prisma.service";

@Controller()
export class ReferenceController {
  constructor(private prisma: PrismaService) {}

  @Get("countries")
  async countries() {
    const countries = await this.prisma.country.findMany();
    return { countries };
  }

  @Get("categories")
  async categories() {
    const categories = await this.prisma.grantCategory.findMany({ orderBy: { sortOrder: "asc" } });
    return { categories };
  }
}
