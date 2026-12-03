export const LOCALES = ["de", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export type Localized = Record<Locale, string>;

export const DEFAULT_LOCALE: Locale = "de";

export function toLocale(value: string | null | undefined): Locale {
  return (LOCALES as readonly string[]).includes(value ?? "") ? (value as Locale) : DEFAULT_LOCALE;
}

/** Adds ?lang= to an internal link when the page is not in the default language. */
export function withLocale(href: string, locale: Locale): string {
  return locale === DEFAULT_LOCALE ? href : `${href}${href.includes("?") ? "&" : "?"}lang=${locale}`;
}

export const UI = {
  allGames: { de: "Alle Spiele", en: "All games" },
  groupBy: { de: "Sortieren nach", en: "Sort by" },
  soonLong: { de: "Bald verfügbar", en: "Coming soon" },
  startGame: { de: "Spiel starten", en: "Start game" },
  openSite: { de: "Seite öffnen", en: "Open site" },
  showDetails: { de: "Karte umdrehen", en: "Flip card" },
  flipBack: { de: "Zurückdrehen", en: "Flip back" },
  code: { de: "Workshop-Code nötig", en: "Workshop code needed" },
  codeShort: { de: "Code", en: "Code" },
  hardware: { de: "Hardware", en: "Hardware" },
  data: { de: "Daten", en: "Data" },
} satisfies Record<string, Localized>;
