import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { PrismaService } from "./common/prisma.service";
import { AuthModule } from "./auth/auth.module";
import { GrantsModule } from "./grants/grants.module";
import { ReferenceModule } from "./reference/reference.module";
import { SourcesModule } from "./sources/sources.module";
import { MatchingModule } from "./matching/matching.module";
import { BillingModule } from "./billing/billing.module";
import { AdminModule } from "./admin/admin.module";
import { IngestModule } from "./ingest/ingest.module";

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), AuthModule, GrantsModule, ReferenceModule, SourcesModule, MatchingModule, BillingModule, AdminModule, IngestModule],
  providers: [PrismaService],
})
export class AppModule {}
