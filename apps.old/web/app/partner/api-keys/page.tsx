import { ApiKeysPanel } from "@/components/api-keys-panel";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function PartnerApiKeysPage() {
  const user = requireUser();;
  const keys = db.apiKeys.filter((k) => k.userId === user.id).map((k) => ({
    id: k.id, name: k.name, prefix: k.prefix, createdAt: k.createdAt, revoked: k.revoked,
    rateLimitPerMin: k.rateLimitPerMin, calls: k.calls
  }));
  return <ApiKeysPanel initialKeys={keys} />;
}
