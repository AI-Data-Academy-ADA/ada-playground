"use client";

import { ChevronRight, RotateCcw } from "lucide-react";
import {
  canonical,
  findMatchbox,
  mirrorMove,
  moveKey, type Beliefs, type Board, type Decision, type Matchbox,
  type Move,
} from "./agent";
import { LegendArrow, MatchboxBoard } from "./MatchboxBoard";
import type { HEXAPAWN_TEXTS } from "./translations";

type Texts = (typeof HEXAPAWN_TEXTS)["de"];

const beadsLeft = (box: Matchbox) => box.options.filter((o) => o.beads > 0).length;
const sameMove = (a: Move | null | undefined, b: Move | null | undefined) => !!a && !!b && moveKey(a) === moveKey(b);

/**
 * The agent's beliefs: the matchbox it is looking at right now, the matchboxes it used
 * in this game, and (folded away) every matchbox it has met so far.
 */
export function BeliefsPanel({
  beliefs,
  current,
  chosen,
  history,
  punished,
  onReset,
  t,
}: {
  beliefs: Beliefs;
  /** Position of the matchbox the agent is looking at, or null while it waits for the user. */
  current: Board | null;
  /** The move the agent drew from the current matchbox, once it has decided. */
  chosen: Move | null;
  /** The agent's decisions in the running game. */
  history: Decision[];
  /** The decision that was just punished after a lost game. */
  punished: Decision | null;
  onReset: () => void;
  t: Texts;
}) {
  const currentBox = current ? findMatchbox(beliefs, current) : undefined;
  const hasLearned = beliefs.some((box) => box.options.some((o) => o.beads === 0));
  const punishedMoveFor = (board: Board) => (punished?.board === board ? punished.move : null);
  // The grid shows the matchboxes as stored, so the punished move is turned the same way.
  const punishedKey = punished ? canonical(punished.board) : null;
  const storedPunishedMove = (box: Matchbox) =>
    punished && punishedKey?.board === box.board
      ? punishedKey.mirrored
        ? mirrorMove(punished.move)
        : punished.move
      : null;
  const currentKey = current ? canonical(current).board : null;

  return (
    <section aria-labelledby="beliefs-title" className="rounded-2xl border border-white/10 p-5">
      <h2 id="beliefs-title" className="text-xs font-semibold tracking-[0.15em] text-white/60 uppercase">
        {t.beliefsTitle}
      </h2>
      {/* whitespace-pre-line turns the \n in the text into a line break. */}
      <p className="mt-2 text-sm whitespace-pre-line text-white/70">{t.beliefsIntro}</p>

      {/* The matchbox the agent is using right now */}
      <h3 className="mt-5 text-sm font-semibold text-white/85">{t.currentBox}</h3>
      <div className="mt-2 flex min-h-36 items-center gap-4" data-testid="hexapawn-current-box" aria-live="polite">
        {currentBox ? (
          <>
            <MatchboxBoard
              box={currentBox}
              chosen={chosen}
              punished={punishedMoveFor(currentBox.board)}
              label={t.boxLabel(beadsLeft(currentBox), currentBox.options.length)}
              className="w-36 shrink-0 rounded-md"
            />
            <div className="text-sm text-white/70">
              <p>
                {beadsLeft(currentBox) > 0
                  ? t.movesLeft(beadsLeft(currentBox), currentBox.options.length)
                  : t.emptyBox}
              </p>
              
            </div>
          </>
        ) : (
          <p className="text-sm text-white/50">{t.waitingForYou}</p>
        )}
      </div>

      {/* Only once there are arrows to explain. */}
      {beliefs.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/60">
          <li className="inline-flex items-center gap-1.5">
            <LegendArrow kind="live" /> {t.legendPossible}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <LegendArrow kind="chosen" /> {t.legendChosen}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <LegendArrow kind="removed" /> {t.legendRemoved}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <LegendArrow kind="punished" /> {t.legendPunished}
          </li>
        </ul>
      )}

      {/* The path through the matchboxes in this game, once the agent has moved */}
      {history.length > 0 && (
        <>
          <h3 className="mt-5 text-sm font-semibold text-white/85">{t.thisGame}</h3>
          <ol className="mt-2 flex items-center gap-1" data-testid="hexapawn-game-boxes">
            {history.map((decision, i) => {
              const box = findMatchbox(beliefs, decision.board)!;
              const isPunished = punished?.board === decision.board && sameMove(punished.move, decision.move);
              return (
                <li key={i} className="flex items-center gap-1">
                  {i > 0 && <ChevronRight className="size-3 text-white/30" aria-hidden />}
                  <MatchboxBoard
                    box={box}
                    chosen={decision.move}
                    punished={isPunished ? decision.move : null}
                    label={t.boxLabel(beadsLeft(box), box.options.length)}
                    className={`w-16 rounded-sm ${isPunished ? "outline-2 outline-[#ff5a5a]" : ""}`}
                  />
                </li>
              );
            })}
          </ol>
        </>
      )}

      {/* Every matchbox so far, once there is one */}
      {beliefs.length > 0 && (
        <details className="group mt-5">
          <summary className="cursor-pointer list-none rounded-md text-sm font-semibold text-white/85 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange">
            <ChevronRight className="mr-1 inline size-4 transition-transform group-open:rotate-90" aria-hidden />
            {t.allBoxes(beliefs.length)}
          </summary>
          <ul className="mt-3 grid grid-cols-4 gap-2" data-testid="hexapawn-all-boxes">
            {beliefs.map((box) => (
              <li key={box.board}>
                <MatchboxBoard
                  box={box}
                  punished={storedPunishedMove(box)}
                  label={t.boxLabel(beadsLeft(box), box.options.length)}
                  className={`w-full rounded-sm ${box.board === currentKey ? "outline-2 outline-orange" : ""}`}
                />
              </li>
            ))}
          </ul>
        </details>
      )}

      {/* Only once there is something to forget: a move the agent has crossed out. */}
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
