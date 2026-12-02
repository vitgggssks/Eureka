"use client";
import { useMemo, useState } from "react";
import { BudgetRow, budgetToCSV, computeBudget } from "@/lib/budget";

const CATEGORIES = ["Personnel", "Equipment & works", "Services & travel", "Other"];

let seq = 1;
const blankRow = (): BudgetRow => ({ id: `r${seq++}`, category: CATEGORIES[0], item: "", unit: "month", qty: 1, unitCost: 0 });

export function BudgetClient({ currency = "EUR", initialGrantNeed = 0 }: { currency?: string; initialGrantNeed?: number }) {
  const [rows, setRows] = useState<BudgetRow[]>([
    { id: "r1", category: "Personnel", item: "Project manager", unit: "month", qty: 12, unitCost: 1500 },
    { id: "r2", category: "Equipment & works", item: "[Production line / equipment item]", unit: "piece", qty: 1, unitCost: initialGrantNeed ? Math.round(initialGrantNeed * 0.6) : 100000 }
  ]);
  const [cfPct, setCfPct] = useState(20);

  const totals = useMemo(() => computeBudget(rows, cfPct), [rows, cfPct]);

  function update(id: string, patch: Partial<BudgetRow>) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  }

  function download() {
    const blob = new Blob([budgetToCSV(rows, totals, currency)], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "grantworld-budget.csv";
    a.click();
  }

  const num = (v: number) => v.toLocaleString("en-US", { maximumFractionDigits: 2 });

  return (
    <div className="space-y-4 max-w-4xl">
      <div className="card overflow-x-auto">
        <table className="table">
          <thead>
            <tr><th>Category</th><th>Item</th><th>Unit</th><th>Qty</th><th>Unit cost</th><th className="text-right">Line total</th><th /></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>
                  <select value={r.category} onChange={(e) => update(r.id, { category: e.target.value })} className="select !py-1.5 !text-xs">
                    {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </td>
                <td><input value={r.item} onChange={(e) => update(r.id, { item: e.target.value })} className="input !py-1.5 !text-xs" placeholder="Item description" /></td>
                <td><input value={r.unit} onChange={(e) => update(r.id, { unit: e.target.value })} className="input !py-1.5 !text-xs !w-20" /></td>
                <td><input value={r.qty} onChange={(e) => update(r.id, { qty: Number(e.target.value) || 0 })} inputMode="numeric" className="input !py-1.5 !text-xs !w-16" /></td>
                <td><input value={r.unitCost} onChange={(e) => update(r.id, { unitCost: Number(e.target.value) || 0 })} inputMode="numeric" className="input !py-1.5 !text-xs !w-28" /></td>
                <td className="text-right font-medium text-ink whitespace-nowrap">{num(r.qty * r.unitCost)}</td>
                <td><button onClick={() => setRows((p) => p.filter((x) => x.id !== r.id))} className="btn btn-ghost btn-sm text-bad">✕</button></td>
              </tr>
            ))}
            <tr>
              <td colSpan={7}>
                <button onClick={() => setRows((p) => [...p, blankRow()])} className="btn btn-outline btn-sm">＋ Add line</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <div className="card card-pad space-y-2 text-sm">
          <div className="panel-title mb-1">Totals</div>
          {Object.entries(totals.byCategory).map(([c, v]) => (
            <div key={c} className="flex justify-between"><span className="text-muted">{c}</span><span className="font-medium text-ink">{num(v)} {currency}</span></div>
          ))}
          <div className="flex justify-between border-t border-line pt-2 font-bold"><span>Total project cost</span><span className="text-ink">{num(totals.total)} {currency}</span></div>
        </div>
        <div className="card card-pad space-y-3 text-sm">
          <div className="panel-title">Co-financing & grant request</div>
          <div>
            <label className="label">Own contribution, %</label>
            <input type="range" min={0} max={90} value={cfPct} onChange={(e) => setCfPct(Number(e.target.value))} className="w-full" />
            <div className="flex justify-between text-xs text-muted"><span>0%</span><span className="font-semibold text-ink">{cfPct}%</span><span>90%</span></div>
          </div>
          <div className="flex justify-between"><span className="text-muted">Co-financing amount</span><span className="font-medium text-ink">{num(totals.coFinancingAmount)} {currency}</span></div>
          <div className="flex justify-between border-t border-line pt-2 font-bold"><span>Grant requested</span><span className="text-brand">{num(totals.grantRequest)} {currency}</span></div>
          <button onClick={download} className="btn btn-primary btn-sm w-full">⬇ Export CSV</button>
        </div>
      </div>
      <p className="text-xs text-muted">Arithmetic is exact and exportable. Paste the CSV into the donor budget template and cross-check unit costs against official market data — never inflate prices.</p>
    </div>
  );
}
