import { requireRole } from "@/lib/auth";
import { DashboardShell, NavItem } from "@/components/dashboard-shell";
import { dbReady } from "@/lib/store";

export const metadata = { title: "Partner Cabinet" };

const NAV: NavItem[] = [
  { href: "/partner", label: "Organization Dashboard", icon: "🏠" },
  { href: "/partner/grants", label: "Grant Programs", icon: "📑" },
  { href: "/partner/analytics", label: "Analytics", icon: "📈" },
  { href: "/partner/api-keys", label: "API Management", icon: "🔑" },
  { href: "/partner/billing", label: "Billing", icon: "💳" }
];

export default async function PartnerLayout({ children }: { children: React.ReactNode }) {
  await dbReady;
  const user = requireRole("partner", "admin");
  
  return (
    <DashboardShell nav={NAV} title="B2B Partner Cabinet" user={{ name: user.name, email: user.email, role: user.role }}>
      {children}
    </DashboardShell>
  );
}
