import { Controller, Get, Query, Param, NotFoundException, UseGuards } from "@nestjs/common";
import { GrantsService, SearchParams } from "./grants.service";
import { JwtAuthGuard } from "../common/jwt-auth.guard";

@Controller(["grants"])
@UseGuards(JwtAuthGuard)
export class GrantsController {
  constructor(private grants: GrantsService) {}

  @Get()
  list(@Query() q: SearchParams) { return this.grants.search(q); }

  @Get("search")
  nlSearch(@Query("q") q: string) { return this.grants.search({ q, limit: 20 }); }

  @Get("categories")
  categories() { return { note: "see /api/v1/categories" }; }

  @Get(":slug")
  async bySlug(@Param("slug") slug: string) {
    const grant = await this.grants.bySlug(slug);
    if (!grant) throw new NotFoundException();
    return grant;
  }
}
