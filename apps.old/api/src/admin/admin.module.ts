import { Module } from "@nestjs/common";
import { AdminController } from "./admin.controller";
import { PrismaService } from "../common/prisma.service";
import { JwtAuthGuard } from "../common/jwt-auth.guard";
import { JwtModule } from "@nestjs/jwt";

@Module({
  imports: [JwtModule.register({ secret: process.env.JWT_SECRET || "dev-secret" })],
  controllers: [AdminController],
  providers: [PrismaService, JwtAuthGuard],
})
export class AdminModule {}
