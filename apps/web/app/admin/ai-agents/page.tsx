import { db } from "@/lib/store";
import { AgentToggles } from "@/components/agent-toggles";
import { dbReady } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AiAgentsPage() {
  await dbReady;
  return (
    <div>
      <h1 className="text-xl font-bold text-ink mb-1">AI Agents Management</h1>
      <p className="text-sm text-muted mb-4">Pipeline agents and AI services. Extraction/Writer agents use an optional LLM router — with no key configured they run in deterministic rules/templates mode and never invent data.</p>
      <AgentToggles agents={db.agents.map((a) => ({ ...a }))} />
    </div>
  );
}
