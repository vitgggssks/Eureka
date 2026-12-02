"use client";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

/* Lightweight i18n: full dictionaries for EN + UK; DE/PL/FR/ES/IT
   registered with partial coverage and EN fallback. Add strings to
   extend. Production apps can swap this for next-intl without
   changing component APIs. */

const en = {
  brand: { name: "GrantWorld", slogan: "One Platform. All Funding Opportunities." },
  nav: { grants: "Grants", countries: "Countries", categories: "Categories", opportunities: "Opportunities", pricing: "Pricing", about: "About", faq: "FAQ", contact: "Contact", login: "Log in", register: "Sign up", dashboard: "Dashboard", logout: "Log out", search: "Search" },
  hero: { badge: "Global grant aggregator", title1: "Every funding opportunity.", title2: "One platform.", sub: "Search state, international, municipal, communal and private grant programs worldwide. Track deadlines, prepare applications, and win funding.", cta1: "Explore grants", cta2: "AI Grant Matching" },
  stats: { programs: "programs indexed", countries: "countries & regions", categories: "funding categories", sources: "data sources" },
  footer: { rights: "All rights reserved.", demo: "Demonstration environment: records marked “Demo” are sample data and are not real funding calls. Real records come only from verified sources via the ingestion pipeline." }
};

export type Dict = typeof en;

const uk: PartialDict = {
  brand: { name: "GrantWorld", slogan: "Одна платформа. Усі можливості фінансування." },
  nav: { grants: "Гранти", countries: "Країни", categories: "Категорії", opportunities: "Можливості", pricing: "Тарифи", about: "Про нас", faq: "Питання", contact: "Контакти", login: "Увійти", register: "Реєстрація", dashboard: "Кабінет", logout: "Вийти", search: "Пошук" },
  hero: { badge: "Глобальний агрегатор грантів", title1: "Усі можливості фінансування.", title2: "Одна платформа.", sub: "Пошук державних, міжнародних, муніципальних, громадських та приватних грантових програм у всьому світі. Відстеження дедлайнів, підготовка заявок, перемога у конкурсах.", cta1: "Переглянути гранти", cta2: "AI-підбір грантів" },
  stats: { programs: "програм в індексі", countries: "країн і регіонів", categories: "категорій фінансування", sources: "джерел даних" },
  footer: { rights: "Всі права захищено.", demo: "Демонстраційне середовище: записи з позначкою «Demo» — зразки даних, а не реальні грантові конкурси. Реальні записи надходять лише з перевірених джерел через pipeline збору даних." }
};

const de: PartialDict = {
  brand: { name: "GrantWorld", slogan: "Eine Plattform. Alle Fördermöglichkeiten." },
  nav: { grants: "Förderungen", countries: "Länder", categories: "Kategorien", opportunities: "Möglichkeiten", pricing: "Preise", login: "Anmelden", register: "Registrieren", dashboard: "Dashboard" }
};
const pl: PartialDict = {
  brand: { name: "GrantWorld", slogan: "Jedna platforma. Wszystkie możliwości finansowania." },
  nav: { grants: "Dotacje", countries: "Kraje", categories: "Kategorie", opportunities: "Możliwości", pricing: "Cennik", login: "Zaloguj", register: "Zarejestruj", dashboard: "Panel" }
};
const fr: PartialDict = {
  brand: { name: "GrantWorld", slogan: "Une plateforme. Toutes les opportunités de financement." },
  nav: { grants: "Subventions", countries: "Pays", categories: "Catégories", opportunities: "Opportunités", pricing: "Tarifs", login: "Connexion", register: "Inscription", dashboard: "Tableau de bord" }
};
const es: PartialDict = {
  brand: { name: "GrantWorld", slogan: "Una plataforma. Todas las oportunidades de financiación." },
  nav: { grants: "Subvenciones", countries: "Países", categories: "Categorías", opportunities: "Oportunidades", pricing: "Precios", login: "Iniciar sesión", register: "Registrarse", dashboard: "Panel" }
};
const it: PartialDict = {
  brand: { name: "GrantWorld", slogan: "Un'unica piattaforma. Tutte le opportunità di finanziamento." },
  nav: { grants: "Contributi", countries: "Paesi", categories: "Categorie", opportunities: "Opportunità", pricing: "Prezzi", login: "Accedi", register: "Registrati", dashboard: "Pannello" }
};

export const LANGS = [
  { code: "en", label: "English" }, { code: "uk", label: "Українська" }, { code: "de", label: "Deutsch" },
  { code: "pl", label: "Polski" }, { code: "fr", label: "Français" }, { code: "es", label: "Español" }, { code: "it", label: "Italiano" }
] as const;

export type LangCode = (typeof LANGS)[number]["code"];
type PartialDict = { [K in keyof Dict]?: Partial<Dict[K]> };
const DICTS: Record<LangCode, PartialDict> = { en: {}, uk, de, pl, fr, es, it };

interface LangCtx { lang: LangCode; setLang: (l: LangCode) => void; t: Dict; }

const Ctx = createContext<LangCtx>({ lang: "en", setLang: () => {}, t: en });

function merge(base: Dict, over?: PartialDict): Dict {
  if (!over) return base;
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(base)) {
    const b = (base as Record<string, unknown>)[k];
    const o = (over as Record<string, unknown>)[k];
    out[k] = typeof b === "object" && b !== null && !Array.isArray(b) ? { ...(b as object), ...((typeof o === "object" && o) || {}) } : (o ?? b);
  }
  return out as Dict;
}

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LangCode>("en");
  useEffect(() => {
    const saved = (typeof window !== "undefined" && localStorage.getItem("gw_lang")) as LangCode | null;
    if (saved && DICTS[saved]) setLangState(saved);
  }, []);
  const setLang = useCallback((l: LangCode) => {
    setLangState(l);
    try { localStorage.setItem("gw_lang", l); } catch {}
  }, []);
  const t = merge(en, DICTS[lang]);
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export function useLang(): LangCtx {
  return useContext(Ctx);
}
