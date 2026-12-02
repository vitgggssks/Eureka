"use client";
import { useEffect, useState } from "react";

interface DraftSection { heading: string; body: string; hint: string; }
interface GrantOpt { id: string; title: string; }

export function WriterClient({ preselect }: { preselect?: string }) {
  const [grants, setGrants] = useState<GrantOpt[]>([]);
  const [grantId, setGrantId] = useState(preselect || "");
  const [projectTitle, setProjectTitle] = useState("");
  const [location, setLocation] = useState("");
  const [durationMonths, setDuration] = useState("12");
  const [problem, setProblem] = useState("");
  const [objectives, setObjectives] = useState("");
  const [activities, setActivities] = useState("");
  const [results, setResults] = useState("");
  const [targetGroups, setTargets] = useState("");
  const [partners, setPartners] = useState("");
  const [sections, setSections] = useState<DraftSection[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/v1/grants?limit=60").then((r) => r.json()).then((d) => {
      setGrants((d.items || []).map((x: { id: string; title: string }) => ({ id: x.id, title: x.title })));
    });
  }, []);

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    if (!grantId) return;
    setBusy(true);
    try {
      const r = await fetch("/api/v1/ai/draft", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grantId, projectTitle, location, durationMonths: Number(durationMonths) || 12, problemStatement: problem, objectives, activities, expectedResults: results, targetGroups, partners })
      });
      const d = await r.json();
      setSections(d.sections || []);
    } finally { setBusy(false); }
  }

  function updateSection(i: number, body: string) {
    setSections((prev) => prev ? prev.map((s, j) => j === i ? { ...s, body } : s) : prev);
  }

  function copyAll() {
    if (!sections) return;
    navigator.clipboard.writeText(sections.map((s) => `## ${s.heading}\n\n${s.body}`).join("\n\n")).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  function download() {
    if (!sections) return;
    const blob = new Blob([sections.map((s) => `## ${s.heading}\n\n${s.body}`).join("\n\n")], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "grant-application-draft.md";
    a.click();
  }

  const input = (label: React.ReactNode, node: React.ReactNode) => (
    <div key={label as string}>{node}</div>
  );

  return (
    <div className="grid xl:grid-cols-[380px_1fr] gap-6 items-start">
      <form onSubmit={generate} className="card card-pad space-y-3.5 xl:sticky xl:top-20">
        <div>
          <label className="label">Target grant program</label>
          <select value={grantId} onChange={(e) => setGrantId(e.target.value)} className="select">
            <option value="">Select a grant…</option>
            {grants.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
          </select>
        </div>
        <div><label className="label">Project title</label><input value={projectTitle} onChange={(e) => setProjectTitle(e.target.value)} className="input" placeholder="Renewable energy production line in Kyiv region" /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Location</label><input value={location} onChange={(e) => setLocation(e.target.value)} className="input" placeholder="Kyiv region, UA" /></div>
          <div><label className="label">Duration (months)</label><input value={durationMonths} onChange={(e) => setDuration(e.target.value)} inputMode="numeric" className="input" /></div>
        </div>
        <div><label className="label">Problem statement (key facts)</label><textarea rows={2} value={problem} onChange={(e) => setProblem(e.target.value)} className="textarea" placeholder="Describe with official statistics…" /></div>
        <div><label className="label">Objectives (one per line)</label><textarea rows={2} value={objectives} onChange={(e) => setObjectives(e.target.value)} className="textarea" /></div>
        <div><label className="label">Activities (one per line)</label><textarea rows={2} value={activities} onChange={(e) => setActivities(e.target.value)} className="textarea" /></div>
        <div><label className="label">Expected results (one per line)</label><textarea rows={2} value={results} onChange={(e) => setResults(e.target.value)} className="textarea" /></div>
        <div><label className="label">Target groups</label><input value={targetGroups} onChange={(e) => setTargets(e.target.value)} className="input" placeholder="SMEs, municipalities…" /></div>
        <div><label className="label">Partners (one per line)</label><textarea rows={2} value={partners} onChange={(e) => setPartners(e.target.value)} className="textarea" /></div>
        <button disabled={busy || !grantId} className="btn btn-primary w-full">{busy ? "Generating…" : "✍️ Generate draft"}</button>
        <p className="text-xs text-muted">The writer never invents facts, partners, budgets or experience — missing information becomes an explicit [PLACEHOLDER]. Every section is editable.</p>
      </form>

      <div className="space-y-4">
        {!sections && <div className="card card-pad text-center text-sm text-muted py-14">Select a grant, describe your project and generate a structured 13-section draft: Executive Summary, Logframe, KPI, Budget, Risks, Timeline and more.</div>}
        {sections && (
          <>
            <div className="flex gap-2">
              <button onClick={copyAll} className="btn btn-outline btn-sm">{copied ? "✓ Copied" : "Copy all (Markdown)"}</button>
              <button onClick={download} className="btn btn-outline btn-sm">Download .md</button>
            </div>
            {sections.map((s, i) => (
              <div key={s.heading} className="card">
                <div className="px-4 pt-4">
                  <div className="font-semibold text-ink text-sm">{s.heading}</div>
                  <div className="text-xs text-muted mt-0.5">{s.hint}</div>
                </div>
                <div className="p-4">
                  <textarea value={s.body} onChange={(e) => updateSection(i, e.target.value)} rows={Math.min(14, Math.max(4, s.body.split("\n").length + 1))} className="textarea font-mono !text-xs leading-relaxed" />
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
