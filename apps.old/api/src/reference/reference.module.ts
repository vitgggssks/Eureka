import { Module } from "@nestjs/common";
import { ReferenceController } from "./reference.controller";
import { PrismaService } from "../common/prisma.service";
import { JwtAuthGuard } from "../common/jwt-auth.guard";
import { JwtModule } from "@nestjs/jwt";

@Module({
  imports: [JwtModule.register({ secret: process.env.JWT_SECRET || "dev-secret" })],
  controllers: [ReferenceController],
  providers: [PrismaService, JwtAuthGuard],
})
export class ReferenceModule {}
