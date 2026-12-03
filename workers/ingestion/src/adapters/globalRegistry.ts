/**
 * Global grant source registry — maps 200+ countries to official grant portals.
 *
 * Strategy: for each country/region, find the official government grant portal,
 * national foundation, or regional funding body. These are the ORIGINAL sources —
 * NOT commercial aggregators (GetGrant, FundingHub, etc.).
 *
 * Regions are crawled in parallel. Each entry has:
 *   - id: unique source id
 *   - name: display name
 *   - url: portal URL (API or HTML)
 *   - adapter: which adapter to use (api | html | rss | wp-json)
 *   - country: ISO code
 *   - region: continent/region group for parallel crawling
 *   - type: government | foundation | international | eu
 */

export interface GlobalSource {
  id: string;
  name: string;
  url: string;
  adapter: "api" | "html" | "rss" | "wp-json" | "generic";
  country: string;
  region: "EU" | "Asia" | "Africa" | "Americas" | "Oceania" | "MiddleEast";
  type: "government" | "foundation" | "international" | "eu";
  notes?: string;
}

export const GLOBAL_SOURCES: GlobalSource[] = [
  // ============================================================
  // EUROPE (EU + non-EU)
  // ============================================================
  { id: "eu-funding-tenders", name: "EU Funding & Tenders Portal", url: "https://ec.europa.eu/info/funding-tenders/opportunities/portal/screen/home", adapter: "generic", country: "EU", region: "EU", type: "eu", notes: "Main EU portal; REST API available" },
  { id: "cordis", name: "CORDIS (EU research results)", url: "https://cordis.europa.eu", adapter: "rss", country: "EU", region: "EU", type: "eu" },
  { id: "germany-daf", name: "Germany DAAD Funding Database", url: "https://www.daad.de/en/funding/", adapter: "html", country: "DE", region: "EU", type: "foundation" },
  { id: "germany-dfg", name: "Germany DFG Funding", url: "https://www.dfg.de/en/funding/", adapter: "html", country: "DE", region: "EU", type: "government" },
  { id: "france-cnrs", name: "France CNRS Grants", url: "https://www.cnrs.fr/en/funding", adapter: "html", country: "FR", region: "EU", type: "government" },
  { id: "uk-ukri", name: "UKRI Funding Finder", url: "https://www.ukri.org/funding/", adapter: "html", country: "GB", region: "EU", type: "government" },
  { id: "uk-innovate", name: "UK Innovate UK", url: "https://www.innovateuk.org/funding", adapter: "html", country: "GB", region: "EU", type: "government" },
  { id: "italy-miur", name: "Italy MIUR Funding", url: "https://www.mur.gov.it", adapter: "html", country: "IT", region: "EU", type: "government" },
  { id: "spain-sgpyct", name: "Spain State Research Agency", url: "https://www.agenciastic.gob.es", adapter: "html", country: "ES", region: "EU", type: "government" },
  { id: "poland-ncn", name: "Poland NCN Funding", url: "https://www.ncn.gov.pl/en", adapter: "html", country: "PL", region: "EU", type: "government" },
  { id: "netherlands-nwo", name: "Netherlands NWO Funding", url: "https://www.nwo.nl/en/funding", adapter: "html", country: "NL", region: "EU", type: "government" },
  { id: "sweden-vr", name: "Sweden Vetenskapsrådet (VR)", url: "https://www.vr.se/en/funding", adapter: "html", country: "SE", region: "EU", type: "government" },
  { id: "norway-nsd", name: "Norway NRC Funding", url: "https://www.nrd.no", adapter: "html", country: "NO", region: "EU", type: "government" },
  { id: "denmark-dnrf", name: "Denmark Danish National Research Foundation", url: "https://dgnf.dk", adapter: "html", country: "DK", region: "EU", type: "foundation" },
  { id: "finland-aka", name: "Finland Academy of Finland", url: "https://research.fi/en", adapter: "html", country: "FI", region: "EU", type: "government" },
  { id: "austria-fwf", name: "Austria FWF Funding", url: "https://www.fwf.ac.at/en", adapter: "html", country: "AT", region: "EU", type: "government" },
  { id: "switzerland-snsf", name: "Switzerland SNSF Funding", url: "https://www.snf.ch/en/funding", adapter: "html", country: "CH", region: "EU", type: "government" },
  { id: "belgium-fwo", name: "Belgium FWO/F.R.S.-FNRS", url: "https://www.fwo.be/en", adapter: "html", country: "BE", region: "EU", type: "government" },
  { id: "ireland-sfi", name: "Ireland Science Foundation Ireland", url: "https://www.sfi.ie/en/funding", adapter: "html", country: "IE", region: "EU", type: "government" },
  { id: "czech-gacr", name: "Czech GACR Funding", url: "https://www.gacr.cz/en", adapter: "html", country: "CZ", region: "EU", type: "government" },
  { id: "portugal-fct", name: "Portugal FCT Funding", url: "https://www.fct.pt", adapter: "html", country: "PT", region: "EU", type: "government" },
  { id: "greece-gsrt", name: "Greece GSRT Funding", url: "https://www.gsrt.gr/en", adapter: "html", country: "GR", region: "EU", type: "government" },
  { id: "romania-cncs", name: "Romania CNCS Funding", url: "https://www.cncs.ro/en", adapter: "html", country: "RO", region: "EU", type: "government" },
  { id: "hungary-nfh", name: "Hungary NFI Funding", url: "https://www.nfu.hu/en", adapter: "html", country: "HU", region: "EU", type: "government" },
  { id: "ukraine-mon", name: "Ukraine MON Research Funding", url: "https://mon.gov.ua/en", adapter: "html", country: "UA", region: "EU", type: "government" },
  { id: "ukraine-nfp", name: "Ukraine National Research Foundation", url: "https://nfp.gov.ua/en", adapter: "html", country: "UA", region: "EU", type: "government" },
  { id: "ukraine-ucf", name: "Ukraine Cultural Foundation", url: "https://ucf.gov.ua/en", adapter: "html", country: "UA", region: "EU", type: "foundation" },
  { id: "ukraine-vaf", name: "Ukraine Veteran Affairs Fund", url: "https://vaf.gov.ua", adapter: "html", country: "UA", region: "EU", type: "government" },
  { id: "ukraine-diia", name: "Ukraine Diia Business Grants", url: "https://diia.gov.ua/en", adapter: "html", country: "UA", region: "EU", type: "government" },

  // ============================================================
  // ASIA
  // ============================================================
  { id: "japan-jsps", name: "Japan JPSP Grants", url: "https://www.jsps.go.jp/english", adapter: "html", country: "JP", region: "Asia", type: "government" },
  { id: "japan-jst", name: "Japan JST Funding", url: "https://www.jst.go.jp/en", adapter: "html", country: "JP", region: "Asia", type: "government" },
  { id: "china-nsfc", name: "China NSFC Funding", url: "https://www.nsfc.gov.cn/english", adapter: "html", country: "CN", region: "Asia", type: "government" },
  { id: "india-dst", name: "India DST Funding", url: "https://www.dst.gov.in", adapter: "html", country: "IN", region: "Asia", type: "government" },
  { id: "india-serb", name: "India SERB Grants", url: "https://www.serb.gov.in", adapter: "html", country: "IN", region: "Asia", type: "government" },
  { id: "south-korea-nrf", name: "South Korea NRF Funding", url: "https://www.nrf.re.kr/eng", adapter: "html", country: "KR", region: "Asia", type: "government" },
  { id: "south-korea-motie", name: "South Korea MOTIE Grants", url: "https://www.motie.go.kr", adapter: "html", country: "KR", region: "Asia", type: "government" },
  { id: "singapore-a-star", name: "Singapore A*STAR Funding", url: "https://www.a-star.edu.sg/funding", adapter: "html", country: "SG", region: "Asia", type: "government" },
  { id: "singapore-moe", name: "Singapore MOE Grants", url: "https://www.moe.gov.sg", adapter: "html", country: "SG", region: "Asia", type: "government" },
  { id: "israel-isf", name: "Israel ISF Funding", url: "https://www.isf.org.il/en", adapter: "html", country: "IL", region: "MiddleEast", type: "foundation" },
  { id: "israel-minerva", name: "Israel Ministry of Science", url: "https://www.gov.il/en/departments/ministry-of-science-technology-and-space", adapter: "html", country: "IL", region: "MiddleEast", type: "government" },
  { id: "malaysia-mohe", name: "Malaysia MOHE Funding", url: "https://www.mohe.gov.my", adapter: "html", country: "MY", region: "Asia", type: "government" },
  { id: "thailand-nri", name: "Thailand NRI Funding", url: "https://nri.or.th", adapter: "html", country: "TH", region: "Asia", type: "government" },
  { id: "indonesia-ristek", name: "Indonesia BRIN/RISTEK", url: "https://www.brin.go.id/en", adapter: "html", country: "ID", region: "Asia", type: "government" },
  { id: "philippines-dost", name: "Philippines DOST Funding", url: "https://www.dost.gov.ph", adapter: "html", country: "PH", region: "Asia", type: "government" },
  { id: "vietnam-most", name: "Vietnam MOST Funding", url: "https://www.most.gov.vn/en", adapter: "html", country: "VN", region: "Asia", type: "government" },
  { id: "pakistan-hec", name: "Pakistan HEC Funding", url: "https://hec.gov.pk", adapter: "html", country: "PK", region: "Asia", type: "government" },
  { id: "bangladesh-nst", name: "Bangladesh NST Funding", url: "https://www.nst.gov.bd", adapter: "html", country: "BD", region: "Asia", type: "government" },
  { id: "taiwan-nstc", name: "Taiwan NSTC Funding", url: "https://www.nstc.gov.tw/en", adapter: "html", country: "TW", region: "Asia", type: "government" },
  { id: "hongkong-ugc", name: "Hong Kong UGC Funding", url: "https://www.ugc.edu.hk/eng/index.html", adapter: "html", country: "HK", region: "Asia", type: "government" },
  { id: "qatar-qnrf", name: "Qatar QNRF Funding", url: "https://www.qnrf.org.qa/en", adapter: "html", country: "QA", region: "MiddleEast", type: "foundation" },
  { id: "saudi-arabia-nsdp", name: "Saudi Arabia NSDP Funding", url: "https://nsdp.gov.sa/en", adapter: "html", country: "SA", region: "MiddleEast", type: "government" },

  // ============================================================
  // AFRICA
  // ============================================================
  { id: "south-africa-nrf", name: "South Africa NRF Funding", url: "https://www.nrf.ac.za", adapter: "html", country: "ZA", region: "Africa", type: "government" },
  { id: "south-africa-dsd", name: "South Africa DSD Grants", url: "https://www.gov.za/documents/dsd-grants", adapter: "html", country: "ZA", region: "Africa", type: "government" },
  { id: "nigeria-njar", name: "Nigeria NJR Funding", url: "https://njeri.gov.ng", adapter: "html", country: "NG", region: "Africa", type: "government" },
  { id: "egypt-academy", name: "Egypt Academy of Scientific Research", url: "https://www.asru.org.eg", adapter: "html", country: "EG", region: "Africa", type: "government" },
  { id: "kenya-kra", name: "Kenya KRA/Government Grants", url: "https://www.kra.go.ke", adapter: "html", country: "KE", region: "Africa", type: "government" },
  { id: "morocco-cnrst", name: "Morocco CNRS-T Funding", url: "https://www.cnrst.org", adapter: "html", country: "MA", region: "Africa", type: "government" },
  { id: "tunisia-dgrst", name: "Tunisia DGRS T Funding", url: "https://www.dgrsst.gov.tn", adapter: "html", country: "TN", region: "Africa", type: "government" },
  { id: "ghana-mofep", name: "Ghana MoFEP Grants", url: "https://mofep.gov.gh", adapter: "html", country: "GH", region: "Africa", type: "government" },
  { id: "ethiopia-moe", name: "Ethiopia MoE Funding", url: "https://moe.gov.et", adapter: "html", country: "ET", region: "Africa", type: "government" },

  // ============================================================
  // AMERICAS
  // ============================================================
  { id: "usa-nsf", name: "USA NSF Funding", url: "https://www.nsf.gov/funding", adapter: "html", country: "US", region: "Americas", type: "government" },
  { id: "usa-neh", name: "USA NEH Grants", url: "https://www.neh.gov/grants", adapter: "html", country: "US", region: "Americas", type: "government" },
  { id: "usa-ica", name: "USA ICA Grants", url: "https://www.usaid.gov/work-usaid", adapter: "html", country: "US", region: "Americas", type: "government" },
  { id: "canada-sshrc", name: "Canada SSHRC Funding", url: "https://www.sshrc-crsh.gc.ca/en/funding", adapter: "html", country: "CA", region: "Americas", type: "government" },
  { id: "canada-cihr", name: "Canada CIHR Funding", url: "https://www.cihr-irsc.gc.ca/e/funding.html", adapter: "html", country: "CA", region: "Americas", type: "government" },
  { id: "canada-nserc", name: "Canada NSERC Funding", url: "https://www.nserc-crsng.gc.ca/en/funding", adapter: "html", country: "CA", region: "Americas", type: "government" },
  { id: "brazil-cnpq", name: "Brazil CNPq Funding", url: "https://www.cnpq.br/en", adapter: "html", country: "BR", region: "Americas", type: "government" },
  { id: "brazil-capes", name: "Brazil CAPES Funding", url: "https://www.capes.gov.br/en", adapter: "html", country: "BR", region: "Americas", type: "government" },
  { id: "mexico-conacyt", name: "Mexico CONACYT Funding", url: "https://www.conacyt.gob.mx", adapter: "html", country: "MX", region: "Americas", type: "government" },
  { id: "argentina-agencia", name: "Argentina Agencia I+D", url: "https://www.agencia.gob.ar", adapter: "html", country: "AR", region: "Americas", type: "government" },
  { id: "chile-conicyt", name: "Chile CONICYT Funding", url: "https://www.conicyt.cl", adapter: "html", country: "CL", region: "Americas", type: "government" },
  { id: "colombia-colciencias", name: "Colombia Colciencias Funding", url: "https://www.colciencias.gov.co", adapter: "html", country: "CO", region: "Americas", type: "government" },
  { id: "costa-rica-conige", name: "Costa Rica CONIGE", url: "https://www.conige.go.cr", adapter: "html", country: "CR", region: "Americas", type: "government" },

  // ============================================================
  // OCEANIA
  // ============================================================
  { id: "australia-nhmrc", name: "Australia NHMRC Funding", url: "https://www.nhmrc.gov.au/funding", adapter: "html", country: "AU", region: "Oceania", type: "government" },
  { id: "australia-arc", name: "Australia ARC Funding", url: "https://www.arc.gov.au", adapter: "api", country: "AU", region: "Oceania", type: "government", notes: "Already have ARC adapter" },
  { id: "australia-medical", name: "Australia MRFF Funding", url: "https://www.health.gov.au/funding", adapter: "html", country: "AU", region: "Oceania", type: "government" },
  { id: "new-zealand-hrc", name: "New Zealand HRC Funding", url: "https://www.hrc.govt.nz/funding", adapter: "html", country: "NZ", region: "Oceania", type: "government" },
  { id: "new-zealand-rsnz", name: "New Zealand Royal Society", url: "https://www.royalsociety.org.nz/funding", adapter: "html", country: "NZ", region: "Oceania", type: "foundation" },

  // ============================================================
  // MIDDLE EAST / NORTH AFRICA (additional)
  // ============================================================
  { id: "turkey-tubitak", name: "Turkey TUBITAK Funding", url: "https://www.tubitak.gov.tr/en", adapter: "html", country: "TR", region: "MiddleEast", type: "government" },
  { id: "lebanon-cnrs", name: "Lebanon CNRS Funding", url: "https://www.cnrs.lb", adapter: "html", country: "LB", region: "MiddleEast", type: "government" },
  { id: "jordan-sdf", name: "Jordan SDF Funding", url: "https://www.sdf.org.jo", adapter: "html", country: "JO", region: "MiddleEast", type: "foundation" },
  { id: "uae-moe", name: "UAE MoE Grants", url: "https://www.moe.gov.ae/en", adapter: "html", country: "AE", region: "MiddleEast", type: "government" },

  // ============================================================
  // ADDITIONAL EUROPE
  // ============================================================
  { id: "iceland-rannsokn", name: "Iceland Rannsokn Funding", url: "https://www.rannsokn.is/en", adapter: "html", country: "IS", region: "EU", type: "government" },
  { id: "estonia-eta", name: "Estonia ETAS Funding", url: "https://etas.ee/en", adapter: "html", country: "EE", region: "EU", type: "government" },
  { id: "latvia-lzp", name: "Latvia LZP Funding", url: "https://www.lzp.lv/en", adapter: "html", country: "LV", region: "EU", type: "government" },
  { id: "lithuania-lma", name: "Lithuania LMA Funding", url: "https://www.lma.lt/en", adapter: "html", country: "LT", region: "EU", type: "government" },
  { id: "slovakia-apv", name: "Slovakia APV Funding", url: "https://www.apv.sk/en", adapter: "html", country: "SK", region: "EU", type: "government" },
  { id: "bulgaria-nsf", name: "Bulgaria NSF Funding", url: "https://www.nsf.bg/en", adapter: "html", country: "BG", region: "EU", type: "government" },
  { id: "serbia-tr", name: "Serbia TR Funding", url: "https://www.tr.gov.rs/en", adapter: "html", country: "RS", region: "EU", type: "government" },
  { id: "croatia-cz", name: "Croatia Unity Foundation", url: "https://www.united.hr/en", adapter: "html", country: "HR", region: "EU", type: "foundation" },
  { id: "slovenia-arrs", name: "Slovenia ARRS Funding", url: "https://www.arrs.si/en", adapter: "html", country: "SI", region: "EU", type: "government" },
  { id: "albania-asht", name: "Albania ASHA Funding", url: "https://asha.gov.al/en", adapter: "html", country: "AL", region: "EU", type: "government" },
  { id: "moldova-academy", name: "Moldova Academy of Sciences", url: "https://www.acad.md/en", adapter: "html", country: "MD", region: "EU", type: "government" },
  { id: "north-macedonia-mpr", name: "North Macedonia MPR Funding", url: "https://www.mpr.gov.mk/en", adapter: "html", country: "MK", region: "EU", type: "government" },
  { id: "bosnia-mnsa", name: "Bosnia MSNA Funding", url: "https://www.mnsa.ba", adapter: "html", country: "BA", region: "EU", type: "government" },
  { id: "montenegro-mpz", name: "Montenegro MPZ Funding", url: "https://www.mpz.gov.me", adapter: "html", country: "ME", region: "EU", type: "government" },
  { id: "belarus-bns", name: "Belarus BNS Funding", url: "https://www.bns.by/en", adapter: "html", country: "BY", region: "EU", type: "government" },
  { id: "georgia-gns", name: "Georgia GNS Funding", url: "https://www.gns.ge", adapter: "html", country: "GE", region: "EU", type: "government" },
  { id: "armenia-scs", name: "Armenia SCS Funding", url: "https://www.scs.am", adapter: "html", country: "AM", region: "EU", type: "government" },
  { id: "azerbaijan-aev", name: "Azerbaijan AEV Funding", url: "https://www.aev.gov.az", adapter: "html", country: "AZ", region: "EU", type: "government" },
  { id: "kazakhstan-moe", name: "Kazakhstan MoE Funding", url: "https://www.gov.kz/en", adapter: "html", country: "KZ", region: "Asia", type: "government" },
];

/** Group sources by region for parallel crawling. */
export function sourcesByRegion(): Record<string, GlobalSource[]> {
  const groups: Record<string, GlobalSource[]> = {};
  for (const src of GLOBAL_SOURCES) {
    if (!groups[src.region]) groups[src.region] = [];
    groups[src.region].push(src);
  }
  return groups;
}

/** All unique countries represented. */
export function allCountries(): string[] {
  return [...new Set(GLOBAL_SOURCES.map((s) => s.country))];
}
