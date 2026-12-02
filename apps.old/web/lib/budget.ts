/* Budget Generator — arithmetic is real, deterministic, exportable. */

export interface BudgetRow {
  id: string;
  category: string;   // Personnel | Equipment & works | Services & travel | Other
  item: string;
  unit: string;       // unit label: month, piece, trip...
  qty: number;
  unitCost: number;
}

export interface BudgetTotals {
  byCategory: Record<string, number>;
  total: number;
  coFinancingPct: number;
  coFinancingAmount: number;
  grantRequest: number;
}

export function computeBudget(rows: BudgetRow[], coFinancingPct: number): BudgetTotals {
  const byCategory: Record<string, number> = {};
  let total = 0;
  for (const r of rows) {
    const line = (Number(r.qty) || 0) * (Number(r.unitCost) || 0);
    byCategory[r.category] = (byCategory[r.category] || 0) + line;
    total += line;
  }
  const cf = Math.max(0, Math.min(95, coFinancingPct || 0));
  const coFinancingAmount = Math.round(total * cf) / 100;
  return { byCategory, total: Math.round(total * 100) / 100, coFinancingPct: cf, coFinancingAmount, grantRequest: Math.round((total - coFinancingAmount) * 100) / 100 };
}

export function budgetToCSV(rows: BudgetRow[], totals: BudgetTotals, currency: string): string {
  const esc = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;
  const head = "Category,Item,Unit,Quantity,Unit cost,Line total";
  const body = rows.map((r) => [r.category, r.item, r.unit, r.qty, r.unitCost, Math.round(r.qty * r.unitCost * 100) / 100].map(esc).join(",")).join("\n");
  const foot = [
    `,,TOTAL,,,,${totals.total}`,
    `,,Co-financing ${totals.coFinancingPct}%,,,,${totals.coFinancingAmount}`,
    `,,Grant requested,,,,${totals.grantRequest}`
  ].join("\n");
  return `# GRANTWORLD budget export — currency: ${currency}\n` + head + "\n" + body + "\n" + foot + "\n";
}
