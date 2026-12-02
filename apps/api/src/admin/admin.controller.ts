import { Body, Controller, Get, Param, Post, UseGuards } from "@nestjs/common";
import { PrismaService } from "../common/prisma.service";
import { JwtAuthGuard } from "../common/jwt-auth.guard";
import { Roles } from "../common/roles.decorator";

@Controller("admin")
@UseGuards(JwtAuthGuard)
@Roles("admin")
export class AdminController {
  constructor(private prisma: PrismaService) {}

  @Get("verification-queue")
  async queue() {
    const items = await this.prisma.grantProgram.findMany({
      where: { verificationStatus: { in: ["pending", "unverified"] } },
      select: { id: true, title: true, slug: true, sourceId: true, sourceUrl: true, verificationStatus: true }
    });
    return { queue: items };
  }

  @Post("grants/:id/verify")
  async verify(@Param("id") id: string) {
    const grant = await this.prisma.grantProgram.update({
      where: { id }, data: { status: "published", verificationStatus: "verified", verifiedAt: new Date() }
    });
    await this.prisma.auditLog.create({ data: { actor: "admin", action: "grant.verify", target: id, details: "verified & published" } });
    await this.prisma.grantVersion.create({ data: { grantId: id, actor: "admin", change: "status → published, verification → verified" } });
    return { grant };
  }

  @Post("grants/:id/reject")
  async reject(@Param("id") id: string) {
    const grant = await this.prisma.grantProgram.update({
      where: { id }, data: { status: "archived", verificationStatus: "rejected" }
    });
    await this.prisma.auditLog.create({ data: { actor: "admin", action: "grant.reject", target: id } });
    return { grant };
  }
}
