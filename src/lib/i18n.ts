export const LOCALES = ["de", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export type Localized = Record<Locale, string>;

export const DEFAULT_LOCALE: Locale = "de";

export function toLocale(value: string | null | undefined): Locale {
  return (LOCALES as readonly string[]).includes(value ?? "") ? (value as Locale) : DEFAULT_LOCALE;
}

export const UI = {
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
