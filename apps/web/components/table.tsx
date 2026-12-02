import Link from "next/link";
import { StatusBadge } from "./ui";

/* Server-rendered DataTable. Cell rendering is driven by declarative
   format names so tables stay consistent across admin & dashboards. */

export type Column = {
  key: string;
  label: string;
  format?: "text" | "money" | "date" | "badge" | "link" | "code" | "num" | "bool";
  hrefKey?: string;   // for format "link": key of the row holding the URL
};

export function DataTable({ columns, rows, empty = "No records" }: { columns: Column[]; rows: Array<object>; empty?: string }) {
  if (!rows.length) {
    return <div className="card card-pad text-center text-sm text-muted py-10">{empty}</div>;
  }
  return (
    <div className="card overflow-x-auto">
      <table className="table">
        <thead>
          <tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={String((row as Record<string, unknown>).id ?? i)}>
              {columns.map((c) => (
                <td key={c.key}>{renderCell(row as Record<string, unknown>, c)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function renderCell(row: Record<string, unknown>, c: Column): React.ReactNode {
  const v = row[c.key];
  switch (c.format) {
    case "money": {
      const cur = (row.currency as string) || "USD";
      return v === null || v === undefined ? "—" : new Intl.NumberFormat("en-US", { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(v as number);
    }
    case "date":
      return v ? String(v).slice(0, 10) : "—";
    case "badge":
      return <StatusBadge status={String(v ?? "—")} />;
    case "bool":
      return v ? "✅" : "—";
    case "code":
      return <code className="kbd">{String(v ?? "")}</code>;
    case "link": {
      const href = (c.hrefKey ? row[c.hrefKey] : v) as string;
      return href && href.startsWith("http") ? <a className="link break-all" href={href} target="_blank" rel="noopener noreferrer">{String(v ?? href)}</a> : String(v ?? "—");
    }
    case "num":
      return v === null || v === undefined ? "—" : Number(v).toLocaleString("en-US");
    default:
      return v === null || v === undefined || v === "" ? "—" : String(v);
  }
}
