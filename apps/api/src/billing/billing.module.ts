import { Module } from "@nestjs/common";
import { BillingController } from "./billing.controller";
import { BillingService } from "./billing.service";
import { PrismaService } from "../common/prisma.service";
import { JwtAuthGuard } from "../common/jwt-auth.guard";
import { JwtModule } from "@nestjs/jwt";

@Module({
  imports: [JwtModule.register({ secret: process.env.JWT_SECRET || "dev-secret" })],
  controllers: [BillingController],
  providers: [BillingService, PrismaService, JwtAuthGuard],
})
export class BillingModule {}
