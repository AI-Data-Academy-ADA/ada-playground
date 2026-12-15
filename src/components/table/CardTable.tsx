"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LayoutGroup, motion } from "motion/react";
import { CARDS, GROUPINGS, ML_TYPES, type GameCard, type GroupKey, type MlType } from "@/content/cards";
import { toLocale, type Locale } from "@/lib/i18n";
import { MOVE } from "@/lib/motion";
import { PlayingCard } from "./PlayingCard";
import { LanguageCard } from "./LanguageCard";
import { RuleBook } from "./RuleBook";

function toGroupKey(value: string | null): GroupKey {
  return value && value in GROUPINGS ? (value as GroupKey) : "none";
}

type Pile = { key: string; label: string | null; cards: GameCard[] };

function buildPiles(group: GroupKey, locale: Locale): Pile[] {
  if (group === "none") return [{ key: "all", label: null, cards: CARDS }];
  const { values } = GROUPINGS[group];
  // Keep the facet's declared order; skip empty piles.
  return Object.entries(values)
    .map(([value, { label }]) => ({
      key: value,
      label: label[locale],
      cards: CARDS.filter((c) => c[group] === value),
    }))
    .filter((p) => p.cards.length > 0);
}

export function CardTable() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const locale = toLocale(params.get("lang"));
  const group = toGroupKey(params.get("group"));
  const piles = useMemo(() => buildPiles(group, locale), [group, locale]);

  // The drop-in deal happens once per page visit; later regroupings only move cards.
  const [dealt, setDealt] = useState(false);
  // Flipped cards are tracked here so they stay flipped when the table is regrouped.
  const [flipped, setFlipped] = useState<ReadonlySet<string>>(new Set());
  const toggleFlip = (id: string) =>
    setFlipped((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  useEffect(() => {
    const t = setTimeout(() => setDealt(true), 50);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(params);
    if (value === null) next.delete(key);
    else next.set(key, value);
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const dealOrder = new Map(CARDS.map((c, i) => [c.id, i]));

  const sorted = group !== "none";
  // Layout animations should only run when the arrangement changes. Without this, every
  // re-render (e.g. flipping a card) re-measures all cards, and a stale measurement
  // (e.g. after scrolling) makes cards slide in from the wrong place.
  const layoutKey = `${group}-${locale}`;

  return (
    <div className="relative flex min-h-screen flex-col overflow-clip">
      <LanguageCard locale={locale} onLocale={(l) => setParam("lang", l === "de" ? null : l)} />

      <header className="relative z-10 mx-auto w-full max-w-[1400px] px-6 pt-8 pr-36 sm:pr-48">
        <h1 className="flex items-end gap-2.5 font-display text-2xl leading-none font-bold tracking-tight text-white sm:gap-4 sm:text-5xl">
          {/* eslint-disable-next-line @next/next/no-img-element -- small static SVG, no optimisation needed */}
          <img src="/ada-logo.svg" alt="ADA" width={551} height={234} className="h-7 w-auto sm:h-14" />
          <span className="pb-[0.08em]">Playground</span>
        </h1>
      </header>

      <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-12 px-6 pt-10 lg:pl-64">
        {/* Rules booklet (sort options): lies at the left edge of the screen on wide screens, at the bottom on narrow ones,
            partly cut off by the edge in both cases. */}
        <aside className="order-last -mx-2 -mb-20 shrink-0 -rotate-2 lg:fixed lg:top-40 lg:left-0 lg:z-20 lg:m-0 lg:w-64 lg:-translate-x-3 lg:-rotate-[5deg]">
          <RuleBook locale={locale} group={group} onGroup={(g) => setParam("group", g === "none" ? null : g)} />
        </aside>

        {/* On phones the cards are drawn at half size, so two fit in a row (sorted piles are already drawn
            at 0.78, so they shrink by less to end up the same size).
            Unsorted, the cards are smaller on wide screens, so all of them fit on one screen (four per row).
            Sorted piles are already drawn smaller, so shrinking them further would make the card backs unreadable. */}
        <main
          className={`relative z-0 min-w-0 flex-1 pb-6 lg:pb-16 ${
            sorted
              ? "max-sm:[--card-scale:0.64]"
              : "max-sm:[--card-scale:0.5] xl:[--card-scale:0.8] 2xl:[--card-scale:0.9]"
          }`}
        >
          <LayoutGroup>
            <div
              className={
                sorted
                  ? "flex flex-wrap justify-center gap-x-24 gap-y-16 xl:justify-start"
                  : "flex justify-center"
              }
            >
              {piles.map((pile) => (
                <motion.section
                  key={`${group}-${pile.key}`}
                  layout
                  layoutDependency={layoutKey}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  aria-label={pile.label ?? undefined}
                >
                  {pile.label && (
                    <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold text-white/90">
                      {group === "mlType" && (
                        <span
                          className={`size-3 rounded-full tone-${ML_TYPES[pile.key as MlType].accent} bg-(--accent) ring-2 ring-white/70`}
                          aria-hidden
                        />
                      )}
                      {pile.label}
                      <span className="text-sm font-normal text-white/50">{pile.cards.length}</span>
                    </h2>
                  )}
                  <ul className={`flex flex-wrap justify-center gap-4 ${sorted ? "sm:gap-6" : "sm:gap-8"}`}>
                    {pile.cards.map((card) => (
                      <motion.li
                        key={card.id}
                        layoutId={card.id}
                        layoutDependency={layoutKey}
                        transition={MOVE}
                      >
                        <PlayingCard
                          card={card}
                          locale={locale}
                          index={dealOrder.get(card.id)!}
                          dealt={dealt}
                          scale={sorted ? 0.78 : 1}
                          flipped={flipped.has(card.id)}
                          onFlip={() => toggleFlip(card.id)}
                        />
                      </motion.li>
                    ))}
                  </ul>
                </motion.section>
              ))}
            </div>
          </LayoutGroup>
        </main>
      </div>
    </div>
  );
}
