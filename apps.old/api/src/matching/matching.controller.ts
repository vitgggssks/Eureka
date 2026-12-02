import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { MatchingService, OrgProfileInput } from "./matching.service";
import { JwtAuthGuard } from "../common/jwt-auth.guard";

@Controller("matching")
@UseGuards(JwtAuthGuard)
export class MatchingController {
  constructor(private matching: MatchingService) {}

  @Post()
  match(@Body() profile: OrgProfileInput) { return this.matching.match(profile); }
}
