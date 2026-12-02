"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./logo";

export interface NavItem { href: string; label: string; icon: string; }

export function DashboardShell({ nav, title, user, children }:
  { nav: NavItem[]; title: string; user: { name: string; email: string; role: string }; children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-surface border-b border-line sticky top-0 z-40">
        <div className="px-4 lg:px-6 h-14 flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2 font-bold text-ink shrink-0"><Logo size={26} /><span className="hidden sm:inline">Grant<span className="text-brand">World</span></span></Link>
          <span className="badge badge-brand hidden md:inline-flex">{title}</span>
          <div className="ml-auto flex items-center gap-3">
            <span className="text-xs text-muted hidden sm:block">{user.name} · {user.role}</span>
            <Link href="/" className="btn btn-ghost btn-sm">← Site</Link>
            <button
              onClick={async () => { await fetch("/api/v1/auth/logout", { method: "POST" }); location.href = "/"; }}
              className="btn btn-outline btn-sm">Log out</button>
          </div>
        </div>
      </header>
      <div className="flex flex-1">
        <aside className="w-60 bg-sidebar border-r border-line p-3 space-y-0.5 hidden lg:block overflow-y-auto sticky top-14 h-[calc(100vh-3.5rem)]">
          {nav.map((n) => {
            const active = pathname === n.href;
            return (
              <Link key={n.href} href={n.href} className={`side-link ${active ? "side-link-active" : ""}`}>
                <span className="w-5 text-center shrink-0">{n.icon}</span>
                <span className="truncate">{n.label}</span>
              </Link>
            );
          })}
        </aside>
        <aside className="lg:hidden border-b border-line bg-sidebar px-3 py-2 flex gap-2 overflow-x-auto">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className={`side-link whitespace-nowrap ${pathname === n.href ? "side-link-active" : ""}`}>
              <span>{n.icon}</span><span>{n.label}</span>
            </Link>
          ))}
        </aside>
        <main className="flex-1 p-4 lg:p-6 min-w-0">{children}</main>
      </div>
    </div>
  );
}
