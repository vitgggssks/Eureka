"use client";
import { useLang } from "@/lib/i18n";

export function FooterStrings() {
  const { t } = useLang();
  return (
    <div>
      <div className="panel-title mb-2">Data honesty</div>
      <p className="text-muted text-xs leading-relaxed">{t.footer.demo}</p>
      <p className="text-muted text-xs mt-3">© {new Date().getFullYear()} GrantWorld. {t.footer.rights}</p>
    </div>
  );
}
