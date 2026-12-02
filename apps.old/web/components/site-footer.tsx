import Link from "next/link";
import { Logo } from "./logo";
import { FooterStrings } from "./footer-strings";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface mt-8">
      <div className="shell py-10 grid gap-8 md:grid-cols-4 text-sm">
        <div>
          <div className="flex items-center gap-2 font-bold text-ink mb-2"><Logo size={24} /> Grant<span className="text-brand">World</span></div>
          <p className="text-muted text-xs leading-relaxed">One Platform. All Funding Opportunities.</p>
        </div>
        <div>
          <div className="panel-title mb-2">Platform</div>
          <ul className="space-y-1.5 text-muted">
            <li><Link className="hover:text-brand" href="/grants">Global Grants Catalog</Link></li>
            <li><Link className="hover:text-brand" href="/opportunities">Funding Opportunities</Link></li>
            <li><Link className="hover:text-brand" href="/pricing">Pricing</Link></li>
            <li><Link className="hover:text-brand" href="/register">Create account</Link></li>
          </ul>
        </div>
        <div>
          <div className="panel-title mb-2">Company</div>
          <ul className="space-y-1.5 text-muted">
            <li><Link className="hover:text-brand" href="/about">About</Link></li>
            <li><Link className="hover:text-brand" href="/faq">FAQ</Link></li>
            <li><Link className="hover:text-brand" href="/contact">Contact</Link></li>
            <li><a className="hover:text-brand" href="/api/v1/grants" target="_blank" rel="noreferrer">Public API</a></li>
          </ul>
        </div>
        <div className="md:col-span-1"><FooterStrings /></div>
      </div>
    </footer>
  );
}
