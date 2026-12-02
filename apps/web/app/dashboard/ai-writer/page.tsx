import { WriterClient } from "@/components/writer-client";

export const dynamic = "force-dynamic";

export default async function AiWriterPage({ searchParams }: { searchParams: { grant?: string } }) {
  return (
    <div>
      <h1 className="text-xl font-bold text-ink mb-1">AI Grant Writer</h1>
      <p className="text-sm text-muted mb-5">Generates a complete application skeleton for the selected program using your inputs and the organization profile. Deterministic template engine — LLM enrichment optional, always under human review.</p>
      <WriterClient preselect={searchParams.grant || ""} />
    </div>
  );
}
