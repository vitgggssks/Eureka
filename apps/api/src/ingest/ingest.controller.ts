import { Body, Controller, Headers, Post, UnauthorizedException, PreconditionFailedException } from "@nestjs/common";
import { IngestService } from "./ingest.service";
import { GrantRecord } from "./types";

/** Ingestion endpoint for workers/ingestion. Auth: Bearer INGESTION_TOKEN. */
@Controller("ingest")
export class IngestController {
  constructor(private ingest: IngestService) {}

  @Post()
  async ingest(@Headers("authorization") auth: string | undefined, @Body() body: { source_id: string; items: GrantRecord[] }) {
    const token = process.env.INGESTION_TOKEN;
    if (!token) throw new PreconditionFailedException("Set INGESTION_TOKEN to enable ingestion");
    if (auth !== `Bearer ${token}`) throw new UnauthorizedException("Invalid ingestion token");
    if (!body?.source_id || !Array.isArray(body.items)) throw new UnauthorizedException("Expected { source_id, items }");
    return { ok: true, ...(await this.ingest.ingest(body.source_id, body.items)) };
  }
}
