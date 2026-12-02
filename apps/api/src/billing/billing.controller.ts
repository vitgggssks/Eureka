import { Body, Controller, Get, Post, Req, UseGuards } from "@nestjs/common";
import { BillingService } from "./billing.service";
import { JwtAuthGuard } from "../common/jwt-auth.guard";
import { IsString } from "class-validator";

class SubscribeDto {
  @IsString() planCode!: string;
  @IsString() billing!: "monthly" | "yearly";
  promoCode?: string;
}

@Controller("billing")
@UseGuards(JwtAuthGuard)
export class BillingController {
  constructor(private billing: BillingService) {}

  @Get("plans")
  plans() { return this.billing.plans(); }

  @Post("subscribe")
  subscribe(@Req() req: { user: { id: string } }, @Body() dto: SubscribeDto) {
    return this.billing.subscribe(req.user.id, dto.planCode, dto.billing, dto.promoCode);
  }

  @Post("cancel")
  cancel(@Req() req: { user: { id: string } }) { return this.billing.cancel(req.user.id); }
}
