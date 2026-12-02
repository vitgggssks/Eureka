import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { DashboardShell, NavItem } from "@/components/dashboard-shell";

export const metadata = { title: "User Dashboard" };

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: "🏠" },
  { href: "/dashboard/matching", label: "AI Grant Matching", icon: "🎯" },
  { href: "/dashboard/recommended", label: "Recommended", icon: "✨" },
  { href: "/dashboard/saved", label: "Saved Grants", icon: "★" },
  { href: "/dashboard/applications", label: "My Applications", icon: "📋" },
  { href: "/dashboard/calendar", label: "Grant Calendar", icon: "📅" },
  { href: "/dashboard/ai-writer", label: "AI Grant Writer", icon: "✍️" },
  { href: "/dashboard/budget-generator", label: "Budget Generator", icon: "📊" },
  { href: "/dashboard/documents", label: "Document Storage", icon: "📁" },
  { href: "/dashboard/organizations", label: "My Organizations", icon: "🏢" },
  { href: "/dashboard/profile", label: "My Profile", icon: "👤" },
  { href: "/dashboard/notifications", label: "Notifications", icon: "🔔" },
  { href: "/dashboard/billing", label: "Subscription & Billing", icon: "💳" },
  { href: "/dashboard/settings", label: "Account Settings", icon: "⚙️" }
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  let user = getUser();
  if (!user) {
    // FREE DEMO MODE: transparently provision an anonymous guest session —
    // no registration form, the visitor lands back here with full basic access.
    redirect("/api/v1/auth/guest-start?next=%2Fdashboard");
  }
  return (
    <DashboardShell nav={NAV} title={user.isGuest ? "Free Demo Mode" : "User Dashboard"} user={{ name: user.name, email: user.email, role: user.role }}>
      {children}
    </DashboardShell>
  );
}
