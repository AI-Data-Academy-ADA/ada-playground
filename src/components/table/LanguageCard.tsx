"use client";

import { Languages } from "lucide-react";
import { LOCALES, type Locale } from "@/lib/i18n";
import { StaticCard } from "./StaticCard";

const NAMES: Record<Locale, string> = { de: "Deutsch", en: "English" };

/** Language switch: a card lying in the top-right corner, partly off the table. */
export function LanguageCard({ locale, onLocale }: { locale: Locale; onLocale: (l: Locale) => void }) {
  return (
    <div className="pointer-events-none absolute -top-[72px] -right-[52px] z-20 rotate-[9deg] sm:-top-24 sm:-right-14">
      <StaticCard
        accent="purple"
        className="pointer-events-auto size-[170px] sm:size-[230px]"
        innerClassName="flex flex-col justify-end gap-1.5 p-3 pr-10 pb-4 sm:p-4 sm:pr-16 sm:pb-5"
      >
        <Languages className="size-5 text-(--accent)" aria-hidden />
        <div role="radiogroup" aria-label="Sprache / Language" className="flex gap-1.5">
          {LOCALES.map((l) => (
            <button
              key={l}
              role="radio"
              aria-checked={locale === l}
              title={NAMES[l]}
              lang={l}
              onClick={() => onLocale(l)}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold uppercase transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange ${
                locale === l ? "bg-purple text-white" : "text-ink/70 hover:bg-ink/5"
              }`}
            >
              {l}
            </button>
          ))}
        </div>
      </StaticCard>
    </div>
  );
}
