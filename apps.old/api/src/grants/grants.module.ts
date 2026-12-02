import { Module } from "@nestjs/common";
import { GrantsController } from "./grants.controller";
import { GrantsService } from "./grants.service";
import { PrismaService } from "../common/prisma.service";
import { JwtAuthGuard } from "../common/jwt-auth.guard";
import { JwtModule } from "@nestjs/jwt";

@Module({
  imports: [JwtModule.register({ secret: process.env.JWT_SECRET || "dev-secret" })],
  controllers: [GrantsController],
  providers: [GrantsService, PrismaService, JwtAuthGuard],
})
export class GrantsModule {}
