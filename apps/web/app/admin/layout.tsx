import { requireRole } from "@/lib/auth";
import { DashboardShell, NavItem } from "@/components/dashboard-shell";
import { dbReady } from "@/lib/store";

export const metadata = { title: "Admin Panel" };

const NAV: NavItem[] = [
  { href: "/admin", label: "Global Dashboard", icon: "📊" },
  { href: "/admin/users", label: "Users & Organizations", icon: "👥" },
  { href: "/admin/grants", label: "Grant Database", icon: "🗂️" },
  { href: "/admin/verification", label: "Verification Queue", icon: "✅" },
  { href: "/admin/duplicates", label: "Duplicate Detection", icon: "🧬" },
  { href: "/admin/updates", label: "Updates History", icon: "🕘" },
  { href: "/admin/sources", label: "Sources & Crawlers", icon: "🕸️" },
  { href: "/admin/ai-agents", label: "AI Agents", icon: "🤖" },
  { href: "/admin/taxonomy", label: "Countries & Categories", icon: "🌍" },
  { href: "/admin/billing", label: "Subscriptions & Payments", icon: "💳" },
  { href: "/admin/api", label: "API Management", icon: "🔑" },
  { href: "/admin/white-label", label: "White Label", icon: "🎨" },
  { href: "/admin/monitoring", label: "System Monitoring", icon: "🖥️" },
  { href: "/admin/audit", label: "Audit Logs", icon: "🛡️" }
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await dbReady;
  const user = requireRole("admin");
  return (
    <DashboardShell nav={NAV} title="Admin Control Center" user={{ name: user.name, email: user.email, role: user.role }}>
      {children}
    </DashboardShell>
  );
}
