"use client";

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
      <div className="booklet-cover relative flex flex-col overflow-hidden rounded-l-sm rounded-r-md py-5 pr-5 pl-9 pb-24 lg:min-h-[330px] lg:pb-6">
        {/* Spine fold and staples */}
        <span className="booklet-spine absolute inset-y-0 left-0 w-5" aria-hidden />
        <span className="staple absolute top-[16%] left-[7px]" aria-hidden />
        <span className="staple absolute bottom-[16%] left-[7px] hidden lg:block" aria-hidden />

        <h2 id="sort-heading" className="font-display text-[1.7rem] leading-none font-extrabold tracking-tight text-white">
          {UI.groupBy[locale]}
        </h2>
        <span className="mt-2.5 block h-1 w-10 rounded-full bg-orange" aria-hidden />

        {/* "Contents" panel with the sort options */}
        <div className="mt-4 rounded-lg bg-white p-3 shadow-[0_2px_0_rgb(0_0_0/0.15)]">
          <div
            role="group"
            aria-labelledby="sort-heading"
            className="grid grid-cols-3 gap-1 lg:grid-cols-1"
          >
            {options.map((o, i) => {
              const active = group === o.key;
              return (
                <button
                  key={o.key}
                  aria-pressed={active}
                  onClick={() => onGroup(active ? "none" : o.key)}
                  className={`flex items-center justify-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[0.92rem] lg:justify-start transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange ${
                    active ? "bg-orange font-semibold text-ink" : "text-ink/75 hover:bg-ink/5"
                  }`}
                >
                  <span
                    className={`hidden size-5 shrink-0 place-items-center rounded-full font-display lg:grid text-[0.68rem] font-bold ${
                      active ? "bg-ink text-white" : "bg-indigo/10 text-indigo"
                    }`}
                  >
                    {i + 1}
                  </span>
                  {o.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Curled-up corner */}
        <span className="booklet-curl absolute right-0 bottom-0 hidden size-7 lg:block" aria-hidden />
      </div>
    </div>
  );
}
