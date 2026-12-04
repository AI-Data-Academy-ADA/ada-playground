"use client";

import Image from "next/image";
import { GROUPINGS, type GroupKey } from "@/content/cards";
import { UI, type Locale } from "@/lib/i18n";

/**
 * Sort options drawn as the thin, stapled rules booklet that comes in a board-game box:
 * a printed cover with the options in a white panel, staples on the spine and a
 * few page edges showing. It lies still on the table (no drop-in, no flip).
 */
export function RuleBook({
  locale,
  group,
  onGroup,
}: {
  locale: Locale;
  group: GroupKey;
  onGroup: (group: GroupKey) => void;
}) {
  // No "all" option: clicking the active option again turns sorting off.
  const options = (Object.keys(GROUPINGS) as Exclude<GroupKey, "none">[]).map((key) => ({
    key,
    label: GROUPINGS[key].label[locale],
  }));

  return (
    <div className="relative">
      {/* Inner pages, peeking out along the open edges: a thin booklet, so only a few */}
      <div className="absolute inset-0 translate-x-[4px] translate-y-[3px] rounded-r-md rounded-l-sm bg-[#e4e0ea] shadow-[0_22px_38px_-16px_rgb(0_0_0/0.85)]" />
      <div className="absolute inset-0 translate-x-[2px] translate-y-[1.5px] rounded-r-md rounded-l-sm bg-[#f4f2f7]" />

      {/* Cover */}
      <div className="booklet-cover relative flex flex-col overflow-hidden rounded-l-sm rounded-r-md py-5 pr-5 pl-9 pb-24 lg:pb-6">
        {/* Spine fold and staples */}
        <span className="booklet-spine absolute inset-y-0 left-0 w-5" aria-hidden />
        <span className="staple absolute top-[16%] left-[7px]" aria-hidden />
        <span className="staple absolute bottom-[16%] left-[7px] hidden lg:block" aria-hidden />

        {/* Panel with the heading and the sort buttons */}
        <div className="rounded-lg bg-white p-3.5 shadow-[0_2px_0_rgb(0_0_0/0.15)]">
          <h2 id="sort-heading" className="font-display text-xl leading-none font-extrabold tracking-tight text-ink">
            {UI.groupBy[locale]}
          </h2>
          <span className="mt-2 block h-1 w-8 rounded-full bg-orange" aria-hidden />

          <div role="group" aria-labelledby="sort-heading" className="mt-3.5 grid grid-cols-3 gap-2 lg:grid-cols-1">
            {options.map((o) => {
              const active = group === o.key;
              return (
                <button
                  key={o.key}
                  aria-pressed={active}
                  onClick={() => onGroup(active ? "none" : o.key)}
                  className={`cursor-pointer rounded-lg border-2 px-1.5 py-2 text-center text-[0.85rem] font-semibold sm:px-3 sm:text-[0.92rem] transition focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange active:translate-y-[2px] active:shadow-none ${
                    active
                      ? "translate-y-[2px] border-[#d97a17] bg-orange text-ink shadow-none"
                      : "border-indigo/25 bg-white text-indigo shadow-[0_2px_0_var(--color-indigo)] hover:border-indigo/50 hover:bg-indigo/5"
                  }`}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Funding logos */}
        <div className="mt-4 flex items-center justify-around gap-3 rounded-lg bg-white p-3 shadow-[0_2px_0_rgb(0_0_0/0.15)] lg:flex-col lg:items-start lg:gap-3.5">
          <Image
            src="/eu.png"
            alt="Kofinanziert von der Europäischen Union"
            width={4247}
            height={891}
            sizes="180px"
            className="h-auto w-[45%] lg:w-full"
          />
          <Image
            src="/mwike-nrw.png"
            alt="Gefördert durch: Ministerium für Wirtschaft, Industrie, Klimaschutz und Energie des Landes Nordrhein-Westfalen"
            width={1920}
            height={577}
            sizes="180px"
            className="h-auto w-[45%] lg:w-full"
          />
        </div>

        {/* Curled-up corner */}
        <span className="booklet-curl absolute right-0 bottom-0 hidden size-7 lg:block" aria-hidden />
      </div>
    </div>
  );
}
