"use client";

import { RotateCcw } from "lucide-react";
import { MOVES, MOVE_EMOJIS, type Beliefs, type Move } from "./agent";
import type { RPS_TEXTS } from "./translations";

type Texts = (typeof RPS_TEXTS)["de"];

/**
 * The agent's policy as a table: rows are the user's moves, columns the agent's
 * responses. A stronger purple means a higher probability.
 */
export function BeliefsTable({
  beliefs,
  activeUserMove,
  activeAgentMove,
  onReset,
  t,
}: {
  beliefs: Beliefs;
  activeUserMove: Move | null;
  activeAgentMove: Move | null;
  onReset: () => void;
  t: Texts;
}) {
  // The beliefs start out uniform; any rating moves at least one probability away from that.
  const hasLearned = MOVES.some((userMove) =>
    MOVES.some((agentMove) => Math.abs(beliefs[userMove][agentMove] - 1 / MOVES.length) > 1e-9),
  );

  return (
    <section aria-labelledby="beliefs-title" className="rounded-2xl border border-white/10 p-5">
      <h2 id="beliefs-title" className="text-xs font-semibold tracking-[0.15em] text-white/60 uppercase">
        {t.beliefsTitle}
      </h2>

      <div role="table" aria-labelledby="beliefs-title" className="mt-4 grid grid-cols-[auto_repeat(3,1fr)] gap-1.5">
        <div role="row" className="contents">
          <div role="columnheader" className="pr-1 text-[0.7rem] leading-tight text-white/50">
            <div className="text-right">{t.agent} →</div>
            <div>{t.you} ↓</div>
          </div>
          {MOVES.map((agentMove) => (
            <div key={agentMove} role="columnheader" aria-label={t.moves[agentMove]} className="text-center text-xl">
              {MOVE_EMOJIS[agentMove]}
            </div>
          ))}
        </div>

        {MOVES.map((userMove) => {
          const activeRow = userMove === activeUserMove;
          return (
            <div key={userMove} role="row" className="contents">
              <div
                role="rowheader"
                aria-label={t.moves[userMove]}
                className={`grid place-items-center rounded-md text-xl transition-colors ${
                  activeRow ? "bg-white/15" : ""
                }`}
              >
                {MOVE_EMOJIS[userMove]}
              </div>
              {MOVES.map((agentMove) => {
                const p = beliefs[userMove][agentMove];
                const percent = Math.round(p * 100);
                const chosen = activeRow && agentMove === activeAgentMove;
                return (
                  <div
                    key={agentMove}
                    role="cell"
                    data-testid={`rps-belief-${userMove}-${agentMove}`}
                    aria-label={t.cellLabel(t.moves[userMove], t.moves[agentMove], percent)}
                    className={`rounded-md py-2 text-center text-sm font-semibold text-white tabular-nums transition-[background-color] duration-500 ${
                      chosen ? "outline-2 outline-orange" : ""
                    }`}
                    style={{ backgroundColor: `rgb(160 86 251 / ${0.08 + 0.8 * p})` }}
                  >
                    {percent} %
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Only once there is something to forget: a rating has moved a probability away from the start. */}
      {hasLearned && (
        <button
          type="button"
          onClick={onReset}
          className="mt-4 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-white/60 hover:bg-white/5 hover:text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange"
        >
          <RotateCcw className="size-3.5" aria-hidden />
          {t.reset}
        </button>
      )}
    </section>
  );
}
