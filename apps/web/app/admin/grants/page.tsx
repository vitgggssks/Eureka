"use client";

import { useState, useMemo, useEffect, useCallback } from "react";

type Grant = Record<string, unknown>;

const SOURCE_LABELS: Record<string, string> = {
  "nih-reporter": "NIH Reporter",
  "nih-guide": "NIH Guide",
  "arc-australia": "ARC Australia",
  "uk-gtr": "UK GTR",
  openaire: "OpenAIRE",
  "grants-gov": "Grants.gov",
  usaspending: "USAspending",
};

const STATUS_BADGE: Record<string, string> = {
  published: "bg-emerald-100 text-emerald-700",
  closed: "bg-gray-100 text-gray-600",
  archived: "bg-red-100 text-red-700",
  draft: "bg-amber-100 text-amber-700",
};

const PAGE_SIZE = 25;

const EMPTY_FILTERS = { q: "", source: "", status: "", active: false };

export default function AdminGrantsPage() {
  const [grants, setGrants] = useState<Grant[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Grant | null>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const load = useCallback(async (pageIdx: number, f: typeof EMPTY_FILTERS) => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({
        page: String(pageIdx + 1),
        limit: String(PAGE_SIZE),
      });
      if (f.q) sp.set("q", f.q);
      if (f.source) sp.set("source", f.source);
      if (f.status) sp.set("status", f.status);
      if (f.active) sp.set("active", "1");
      const res = await fetch(`/api/v1/admin/grants?${sp}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setGrants(data.grants || []);
      setTotal(data.total || 0);
      setPage(pageIdx);
    } catch (e) {
      setMessage({ type: "err", text: `Failed to load: ${(e as Error).message}` });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(0, EMPTY_FILTERS);
  }, [load]);

  const filteredTotal = total;
  const pages = Math.max(1, Math.ceil(filteredTotal / PAGE_SIZE));

  const onFilter = (patch: Partial<typeof EMPTY_FILTERS>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
    load(0, { ...EMPTY_FILTERS, ...patch } as typeof EMPTY_FILTERS);
  };

  const onPrev = () => {
    if (page > 0) load(page - 1, filters);
  };
  const onNext = () => {
    if (page < pages - 1) load(page + 1, filters);
  };

  const openEdit = (g: Grant) => {
    setEditing(g);
    setDirty(false);
    setMessage(null);
  };

  const patchField = (field: string, value: unknown) => {
    if (!editing) return;
    setEditing({ ...editing, [field]: value });
    setDirty(true);
  };

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/v1/admin/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_grant", id: editing.id, patch: editing }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      const data = await res.json();
      setEditing(data.grant);
      setDirty(false);
      setMessage({ type: "ok", text: "Saved successfully" });
      load(page, filters);
    } catch (e) {
      setMessage({ type: "err", text: `Save failed: ${(e as Error).message}` });
    } finally {
      setSaving(false);
    }
  };

  const revert = () => {
    if (!editing) return;
    // Reload original from current list
    const orig = grants.find((g) => g.id === editing.id);
    if (orig) setEditing(orig);
    setDirty(false);
    setMessage(null);
  };

  const fmtMoney = (n: unknown) => {
    if (n === null || n === undefined || n === "") return "—";
    const num = Number(n);
    if (Number.isNaN(num)) return String(n);
    if (num >= 1_000_000_000) return `$${(num / 1_000_000_000).toFixed(2)}B`;
    if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(1)}M`;
    if (num >= 1_000) return `$${(num / 1_000).toFixed(0)}K`;
    return `$${num.toLocaleString()}`;
  };

  const fmtDate = (v: unknown) => {
    if (!v) return "—";
    return String(v).slice(0, 10);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-xl font-bold text-ink mb-0.5">Grant Editor</h1>
          <p className="text-sm text-muted">{filteredTotal} records total · edit any field · public catalog shows active applyable only</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3 bg-white rounded-lg border border-gray-200 p-4">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted">Search</span>
          <input
            type="text"
            value={filters.q}
            onChange={(e) => onFilter({ q: e.target.value })}
            placeholder="Title, summary, source…"
            className="border border-gray-300 rounded px-3 py-1.5 text-sm w-64 focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted">Source</span>
          <select
            value={filters.source}
            onChange={(e) => onFilter({ source: e.target.value })}
            className="border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          >
            <option value="">All sources</option>
            {Object.entries(SOURCE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted">Status</span>
          <select
            value={filters.status}
            onChange={(e) => onFilter({ status: e.target.value })}
            className="border border-gray-300 rounded px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          >
            <option value="">All statuses</option>
            <option value="published">Published</option>
            <option value="closed">Closed</option>
            <option value="archived">Archived</option>
            <option value="draft">Draft</option>
          </select>
        </label>
        <label className="flex items-center gap-2 pb-1.5">
          <input
            type="checkbox"
            checked={filters.active}
            onChange={(e) => onFilter({ active: e.target.checked })}
            className="rounded"
          />
          <span className="text-sm text-muted">Active applyable only</span>
        </label>
        <button
          onClick={() => { setFilters(EMPTY_FILTERS); load(0, EMPTY_FILTERS); }}
          className="ml-auto text-sm text-blue-600 hover:underline"
        >
          Clear filters
        </button>
      </div>

      {message && (
        <div className={`rounded-lg px-4 py-2.5 text-sm ${message.type === "ok" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
          {message.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Table */}
        <div className="lg:col-span-2 bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-left text-xs uppercase text-muted">
                  <th className="px-3 py-2 font-medium">Program</th>
                  <th className="px-3 py-2 font-medium">Source</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">Funding</th>
                  <th className="px-3 py-2 font-medium">Deadline</th>
                  <th className="px-3 py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {loading && (
                  <tr><td colSpan={6} className="px-3 py-8 text-center text-muted">Loading…</td></tr>
                )}
                {!loading && grants.length === 0 && (
                  <tr><td colSpan={6} className="px-3 py-8 text-center text-muted">No records match your filters.</td></tr>
                )}
                {!loading && grants.map((g) => (
                  <tr
                    key={g.id as string}
                    onClick={() => openEdit(g)}
                    className="border-b border-gray-100 hover:bg-blue-50 cursor-pointer"
                  >
                    <td className="px-3 py-2.5">
                      <div className="font-medium text-ink truncate max-w-[280px]">{String(g.title || "Untitled")}</div>
                      <div className="text-xs text-muted truncate max-w-[280px]">{String(g.summary || "").slice(0, 80)}</div>
                    </td>
                    <td className="px-3 py-2.5 text-gray-600">
                      <span className="text-xs">{SOURCE_LABELS[String(g.source_id)] || String(g.source_id)}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium ${STATUS_BADGE[String(g.status)] || "bg-gray-100 text-gray-600"}`}>
                        {String(g.status)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-gray-600 whitespace-nowrap">
                      {fmtMoney(g.funding_max ?? g.funding_min)}
                    </td>
                    <td className="px-3 py-2.5 text-gray-600 whitespace-nowrap">{fmtDate(g.deadline_at)}</td>
                    <td className="px-3 py-2.5 text-right">
                      <span className="text-xs text-blue-600">Edit →</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Pagination */}
          <div className="flex items-center justify-between px-3 py-3 border-t border-gray-200">
            <span className="text-xs text-muted">
              Page {page + 1} of {pages} · {filteredTotal} records
            </span>
            <div className="flex gap-2">
              <button
                onClick={onPrev}
                disabled={page === 0}
                className="px-3 py-1.5 rounded border border-gray-300 text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                ← Prev
              </button>
              <button
                onClick={onNext}
                disabled={page >= pages - 1}
                className="px-3 py-1.5 rounded border border-gray-300 text-sm disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Next →
              </button>
            </div>
          </div>
        </div>

        {/* Editor panel */}
        <div className="lg:col-span-1">
          {editing ? (
            <div className="bg-white rounded-lg border border-gray-200 sticky top-4">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
                <h2 className="text-sm font-bold text-ink">Edit Grant</h2>
                {dirty && <span className="text-xs text-amber-600">Unsaved changes</span>}
              </div>
              <div className="p-4 max-h-[70vh] overflow-y-auto space-y-3">
                <Field label="Title">
                  <input type="text" value={String(editing.title ?? "")} onChange={(e) => patchField("title", e.target.value)}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                </Field>
                <Field label="Summary">
                  <textarea value={String(editing.summary ?? "")} onChange={(e) => patchField("summary", e.target.value)} rows={3}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                </Field>
                <Field label="Full description">
                  <textarea value={String(editing.full_description ?? "")} onChange={(e) => patchField("full_description", e.target.value)} rows={4}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Status">
                    <select value={String(editing.status ?? "")} onChange={(e) => patchField("status", e.target.value)}
                      className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                      <option value="draft">draft</option>
                      <option value="published">published</option>
                      <option value="closed">closed</option>
                      <option value="archived">archived</option>
                    </select>
                  </Field>
                  <Field label="Verification">
                    <select value={String(editing.verification_status ?? "")} onChange={(e) => patchField("verification_status", e.target.value)}
                      className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                      <option value="unverified">unverified</option>
                      <option value="pending">pending</option>
                      <option value="verified">verified</option>
                      <option value="rejected">rejected</option>
                    </select>
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Funding min">
                    <input type="text" value={editing.funding_min != null ? String(editing.funding_min) : ""} onChange={(e) => patchField("funding_min", e.target.value === "" ? null : Number(e.target.value))}
                      className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                  </Field>
                  <Field label="Funding max">
                    <input type="text" value={editing.funding_max != null ? String(editing.funding_max) : ""} onChange={(e) => patchField("funding_max", e.target.value === "" ? null : Number(e.target.value))}
                      className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Currency">
                    <input type="text" value={String(editing.currency ?? "")} onChange={(e) => patchField("currency", e.target.value)}
                      className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                  </Field>
                  <Field label="Funding format">
                    <select value={String(editing.funding_format ?? "")} onChange={(e) => patchField("funding_format", e.target.value)}
                      className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                      <option value="">—</option>
                      <option value="grant">grant</option>
                      <option value="loan">loan</option>
                      <option value="equity">equity</option>
                      <option value="prize">prize</option>
                      <option value="mixed">mixed</option>
                      <option value="award_record">award_record</option>
                    </select>
                  </Field>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Open date">
                    <input type="date" value={fmtDate(editing.opens_at)} onChange={(e) => patchField("opens_at", e.target.value || null)}
                      className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                  </Field>
                  <Field label="Deadline">
                    <input type="date" value={fmtDate(editing.deadline_at)} onChange={(e) => patchField("deadline_at", e.target.value || null)}
                      className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                  </Field>
                </div>

                <Field label="Rolling (no deadline)">
                  <input type="checkbox" checked={Boolean(editing.is_rolling)} onChange={(e) => patchField("is_rolling", e.target.checked)}
                    className="rounded" />
                </Field>

                <Field label="Application URL">
                  <input type="text" value={String(editing.application_url ?? "")} onChange={(e) => patchField("application_url", e.target.value)}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                </Field>

                <Field label="Source URL">
                  <input type="text" value={String(editing.source_url ?? "")} onChange={(e) => patchField("source_url", e.target.value)}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                </Field>

                <Field label="Countries (comma-separated)">
                  <input type="text" value={Array.isArray(editing.countries) ? (editing.countries as string[]).join(", ") : ""}
                    onChange={(e) => patchField("countries", e.target.value.split(",").map(s => s.trim()).filter(Boolean))}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                </Field>

                <Field label="Eligible legal entities">
                  <input type="text" value={Array.isArray(editing.legal_entities) ? (editing.legal_entities as string[]).join(", ") : ""}
                    onChange={(e) => patchField("legal_entities", e.target.value.split(",").map(s => s.trim()).filter(Boolean))}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                </Field>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Grant type">
                    <input type="text" value={String(editing.grant_type ?? "")} onChange={(e) => patchField("grant_type", e.target.value)}
                      className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                  </Field>
                  <Field label="Timezone">
                    <input type="text" value={String(editing.timezone ?? "")} onChange={(e) => patchField("timezone", e.target.value)}
                      className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                  </Field>
                </div>

                <Field label="Categories (comma-separated)">
                  <input type="text" value={Array.isArray(editing.categories) ? (editing.categories as string[]).join(", ") : ""}
                    onChange={(e) => patchField("categories", e.target.value.split(",").map(s => s.trim()).filter(Boolean))}
                    className="w-full border border-gray-300 rounded px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                </Field>

                <div className="flex gap-2 pt-1">
                  <button
                    onClick={save}
                    disabled={saving || !dirty}
                    className="flex-1 px-3 py-2 rounded bg-blue-600 text-white text-sm font-medium disabled:opacity-40 hover:bg-blue-700"
                  >
                    {saving ? "Saving…" : "Save changes"}
                  </button>
                  <button
                    onClick={revert}
                    disabled={!dirty}
                    className="px-3 py-2 rounded border border-gray-300 text-sm disabled:opacity-40 hover:bg-gray-50"
                  >
                    Revert
                  </button>
                  <button
                    onClick={() => { setEditing(null); setDirty(false); setMessage(null); }}
                    className="px-3 py-2 rounded border border-gray-300 text-sm hover:bg-gray-50"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 p-8 text-center text-muted text-sm sticky top-4">
              Select a record to edit. All {filteredTotal} organizations are editable here.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}
