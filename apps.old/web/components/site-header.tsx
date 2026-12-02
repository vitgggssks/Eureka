"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useLang, LANGS, LangCode } from "@/lib/i18n";
import { Logo } from "./logo";

interface Me { id: string; email: string; name: string; role: string; }

export function SiteHeader() {
  const { t, lang, setLang } = useLang();
  const [me, setMe] = useState<Me | null>(null);
  const [q, setQ] = useState("");
  const router = useRouter();

  useEffect(() => {
    fetch("/api/v1/auth/me").then((r) => r.json()).then((d) => setMe(d.user || null)).catch(() => {});
  }, []);

  async function logout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    setMe(null);
    router.push("/");
    router.refresh();
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
  }

  return (
    <header className="sticky top-0 z-40 bg-surface/95 backdrop-blur border-b border-line">
      <div className="shell flex items-center gap-4 h-16">
        <Link href="/" className="flex items-center gap-2 font-bold text-ink shrink-0">
          <Logo />
          <span>Grant<span className="text-brand">World</span></span>
        </Link>
        <nav className="hidden lg:flex items-center gap-5 text-sm text-muted">
          <Link href="/grants" className="hover:text-brand">{t.nav.grants}</Link>
          <Link href="/countries" className="hover:text-brand">{t.nav.countries}</Link>
          <Link href="/categories" className="hover:text-brand">{t.nav.categories}</Link>
          <Link href="/opportunities" className="hover:text-brand">{t.nav.opportunities}</Link>
          <Link href="/pricing" className="hover:text-brand">{t.nav.pricing}</Link>
          <Link href="/about" className="hover:text-brand">{t.nav.about}</Link>
          <Link href="/faq" className="hover:text-brand">{t.nav.faq}</Link>
        </nav>
        <form onSubmit={submit} className="hidden md:flex flex-1 max-w-sm ml-auto">
          <input value={q} onChange={(e) => setQ(e.target.value)} className="input !py-1.5 text-sm" placeholder={`${t.nav.search}… e.g. “grants for renewable energy in Ukraine”`} />
        </form>
        <div className="flex items-center gap-2 ml-auto md:ml-0">
          <select aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value as LangCode)} className="select !w-auto !py-1.5 text-xs hidden sm:block">
            {LANGS.map((l) => <option key={l.code} value={l.code}>{l.code.toUpperCase()}</option>)}
          </select>
          {me ? (
            <>
              <Link href={me.role === "admin" ? "/admin" : me.role === "partner" ? "/partner" : "/dashboard"} className="btn btn-primary btn-sm">{t.nav.dashboard}</Link>
              <button onClick={logout} className="btn btn-ghost btn-sm">{t.nav.logout}</button>
            </>
          ) : (
            <>
              <Link href="/dashboard" className="btn btn-ghost btn-sm" title="Free demo mode — no registration required">🎓 Free demo</Link>
              <Link href="/login" className="btn btn-ghost btn-sm hidden sm:inline-flex">{t.nav.login}</Link>
              <Link href="/register" className="btn btn-primary btn-sm">{t.nav.register}</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
