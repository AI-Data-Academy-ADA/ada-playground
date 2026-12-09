"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Bot, ChessPawn, CircleHelp, RotateCcw, Trophy } from "lucide-react";
import { GameHeader } from "@/components/GameHeader";
import { toLocale } from "@/lib/i18n";
import {
  SIZE,
  START,
  applyMove,
  chooseMove,
  colOf,
  createInitialBeliefs,
  findMatchbox,
  learnFromLoss,
  legalMoves,
  rowOf,
  winAfterMove,
  withMatchbox,
  type Beliefs,
  type Board,
  type Decision,
  type Move,
  type Player,
  type WinReason,
} from "./agent";
import { BeliefsPanel } from "./BeliefsPanel";
import { IntroDialog, type IntroDialogHandle } from "./IntroDialog";
import { HEXAPAWN_TEXTS } from "./translations";

/** The agent opens its matchbox, then shows the drawn move, then plays it. */
const CHOOSE_DELAY = 900;
const MOVE_DELAY = 700;
const RESULTS_SHOWN = 24;

/** The agent above the board: thoughtful while playing (pulsing while it picks a move), then happy or sad. */
const AGENT_IMAGES = {
  thinking: "/hexapawn/thinking.png",
  happy: "/hexapawn/happy.png",
  sad: "/hexapawn/sad.png",
} as const;

type Phase = "user" | "thinking" | "over";
/** "resigned": the agent had no move left in this situation and gave up. */
type Result = { winner: Player; reason: WinReason | "resigned"; punished: Decision | null };

/** Pawns get stable ids so they can glide from square to square. */
const START_IDS: (string | null)[] = [...START].map((cell, i) => (cell === "." ? null : `${cell}${i}`));
const moveIds = (ids: (string | null)[], move: Move) => {
  const next = [...ids];
  next[move.to] = next[move.from];
  next[move.from] = null;
  return next;
};

/** Chess-style square names: a–c from left to right, 1–3 from the user's side. */
const squareName = (i: number) => `${"abc"[colOf(i)]}${SIZE - rowOf(i)}`;

export function HexapawnGame() {
  const locale = toLocale(useSearchParams().get("lang"));
  const t = HEXAPAWN_TEXTS[locale];
  const reduceMotion = useReducedMotion();

  const [beliefs, setBeliefs] = useState<Beliefs>(createInitialBeliefs);
  const [board, setBoard] = useState<Board>(START);
  const [ids, setIds] = useState(START_IDS);
  const [phase, setPhase] = useState<Phase>("user");
  const [selected, setSelected] = useState<number | null>(null);
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [history, setHistory] = useState<Decision[]>([]);
  // The matchbox the agent is looking at and the move it drew from it.
  const [openBox, setOpenBox] = useState<Board | null>(null);
  const [chosen, setChosen] = useState<Move | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [results, setResults] = useState<Player[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const intro = useRef<IntroDialogHandle>(null);

  function newGame() {
    clearTimeout(timer.current);
    setBoard(START);
    setIds(START_IDS);
    setPhase("user");
    setSelected(null);
    setLastMove(null);
    setHistory([]);
    setOpenBox(null);
    setChosen(null);
    setResult(null);
  }

  // Next.js keeps a page mounted but hidden after navigating away, and cleans up its
  // effects. Abandon a running game then, so it isn't stuck when coming back.
  useEffect(() => () => newGame(), []);

  function finish(winner: Player, reason: Result["reason"], decisions: Decision[], currentBeliefs: Beliefs) {
    let punished: Decision | null = null;
    if (winner === "white") {
      const learned = learnFromLoss(currentBeliefs, decisions);
      setBeliefs(learned.beliefs);
      punished = learned.punished;
      // Show the matchbox that just lost a bead.
      setOpenBox(punished?.board ?? null);
      setChosen(null);
    }
    setResult({ winner, reason, punished });
    setResults((prev) => [...prev, winner]);
    setPhase("over");
  }

  function agentTurn(position: Board, positionIds: (string | null)[], decisions: Decision[]) {
    const nextBeliefs = withMatchbox(beliefs, position);
    setBeliefs(nextBeliefs);
    setOpenBox(position);
    setChosen(null);
    setPhase("thinking");

    const move = chooseMove(findMatchbox(nextBeliefs, position)!);
    timer.current = setTimeout(() => {
      if (!move) {
        finish("white", "resigned", decisions, nextBeliefs);
        return;
      }
      setChosen(move);
      timer.current = setTimeout(() => {
        const after = applyMove(position, move);
        const played = [...decisions, { board: position, move }];
        setBoard(after);
        setIds(moveIds(positionIds, move));
        setLastMove(move);
        setHistory(played);
        const win = winAfterMove(after, "black");
        if (win) finish("black", win, played, nextBeliefs);
        else setPhase("user");
      }, MOVE_DELAY);
    }, CHOOSE_DELAY);
  }

  function handleSquare(i: number) {
    if (phase !== "user") return;
    if (board[i] === "W") {
      setSelected(selected === i ? null : i);
      return;
    }
    if (selected === null) return;
    const move = legalMoves(board, "white").find((m) => m.from === selected && m.to === i);
    if (!move) return;

    const after = applyMove(board, move);
    const afterIds = moveIds(ids, move);
    setBoard(after);
    setIds(afterIds);
    setSelected(null);
    setLastMove(move);
    setOpenBox(null);
    setChosen(null);
    const win = winAfterMove(after, "white");
    if (win) finish("white", win, history, beliefs);
    else agentTurn(after, afterIds, history);
  }

  function handleReset() {
    newGame();
    setBeliefs(createInitialBeliefs());
    setResults([]);
  }

  const targets = new Set(
    selected === null ? [] : legalMoves(board, "white").filter((m) => m.from === selected).map((m) => m.to),
  );
  const movable = new Set(phase === "user" ? legalMoves(board, "white").map((m) => m.from) : []);
  const userWins = results.filter((w) => w === "white").length;

  const userWon = result?.winner === "white";
  const mood: keyof typeof AGENT_IMAGES = !result ? "thinking" : userWon ? "sad" : "happy";
  // Which rule ended the game. Only the agent ever resigns.
  const reasonText = !result
    ? ""
    : result.winner === "white"
      ? t.winReasons.white[result.reason]
      : result.reason === "resigned"
        ? ""
        : t.winReasons.black[result.reason];

  return (
    <>
      <GameHeader locale={locale} title={t.title} description={t.description} />
      <IntroDialog ref={intro} t={t.intro} />

      <div className="mx-auto grid w-full max-w-5xl gap-6 px-6 py-8 md:grid-cols-[minmax(0,1fr)_280px] md:items-start lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Side by side from 768px (game left, beliefs right); on phones the beliefs come first, like in rock paper scissors. */}
        <section className="order-last flex flex-col items-center rounded-2xl border border-white/10 px-5 py-8 md:order-first">
          {/* Above the board and as wide as it: who won on the left, the agent on its side of the board on the right. */}
          <div className="flex w-full max-w-[min(360px,100%)] items-end gap-4">
            <div className="min-w-0 flex-1" aria-live="polite">
              {/* Who won and why, in the winner's colour, so the final position on the board stays visible.
                  It appears just after the last move, so that move can be seen first. */}
              <AnimatePresence>
                {phase === "over" && result && (
                  <motion.div
                    key="result"
                    role="status"
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.15 } }}
                    transition={reduceMotion ? { duration: 0 } : { delay: 0.5, duration: 0.25 }}
                    className={`flex flex-col gap-1.5 rounded-2xl p-4 ${
                      userWon ? "bg-white text-ink" : "border border-white/25 bg-black text-white"
                    }`}
                  >
                    {userWon ? (
                      <Trophy className="size-7" strokeWidth={1.6} aria-hidden />
                    ) : (
                      <Bot className="size-7" strokeWidth={1.6} aria-hidden />
                    )}
                    <p data-testid="hexapawn-status" className="font-display text-xl leading-tight font-bold">
                      {userWon ? t.youWon : t.agentWon}
                    </p>
                    <p
                      data-testid="hexapawn-reason"
                      className={`text-xs leading-snug ${userWon ? "text-ink/75" : "text-white/80"}`}
                    >
                      {reasonText}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="flex w-2/5 max-w-[150px] shrink-0 flex-col items-center">
              <p className="text-xs font-semibold tracking-[0.15em] text-white/50 uppercase">{t.agent}</p>
              {/* All moods are stacked and loaded up front; only the current one is shown, so switching never flickers. */}
              <div
                data-testid="hexapawn-agent"
                data-phase={phase}
                data-mood={mood}
                className="relative mt-2 aspect-square w-full"
              >
                {Object.entries(AGENT_IMAGES).map(([name, src]) => (
                  <Image
                    key={name}
                    src={src}
                    alt=""
                    aria-hidden={name !== mood}
                    fill
                    sizes="150px"
                    loading="eager"
                    className={`object-contain ${name === mood ? "" : "invisible"} ${
                      phase === "thinking" ? "animate-pulse" : ""
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Board */}
          <div
            role="group"
            aria-label={t.title}
            data-testid="hexapawn-board"
            data-board={board}
            className="relative mt-4 aspect-square w-full max-w-[min(360px,100%)] overflow-hidden rounded-xl"
          >
            <div className="grid size-full grid-cols-3 grid-rows-3">
              {[...board].map((cell, i) => {
                const dark = (rowOf(i) + colOf(i)) % 2 === 1;
                const isTarget = targets.has(i);
                const wasMoved = lastMove && (lastMove.from === i || lastMove.to === i);
                const clickable = isTarget || movable.has(i);
                return (
                  <button
                    key={i}
                    type="button"
                    data-testid={`hexapawn-square-${squareName(i)}`}
                    aria-label={t.square(squareName(i), cell as "W" | "B" | ".")}
                    aria-pressed={selected === i}
                    disabled={!clickable}
                    onClick={() => handleSquare(i)}
                    className={`relative grid place-items-center focus-visible:z-10 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-orange ${
                      dark ? "bg-white/[0.06]" : "bg-white/[0.14]"
                    } ${clickable ? "cursor-pointer hover:bg-white/20" : ""}`}
                  >
                    {wasMoved && <span className="absolute inset-0 bg-purple/25" aria-hidden />}
                    {selected === i && <span className="absolute inset-1 rounded-lg ring-3 ring-orange" aria-hidden />}
                    {isTarget && (
                      <span
                        className={`absolute rounded-full ${
                          cell === "." ? "size-1/5 bg-orange/70" : "inset-2 ring-3 ring-orange/80"
                        }`}
                        aria-hidden
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Pawns on top; they glide to their new square. Clicks go to the squares below. */}
            <div className="pointer-events-none absolute inset-0" aria-hidden>
              <AnimatePresence>
                {ids.map((id, i) =>
                  id ? (
                    <motion.div
                      key={id}
                      className="absolute grid size-1/3 place-items-center"
                      initial={false}
                      animate={{ left: `${(colOf(i) * 100) / SIZE}%`, top: `${(rowOf(i) * 100) / SIZE}%`, opacity: 1 }}
                      exit={{ opacity: 0, scale: 0.6 }}
                      transition={reduceMotion ? { duration: 0 } : { type: "tween", ease: "easeOut", duration: 0.35 }}
                    >
                      <ChessPawn
                        className="size-3/5"
                        strokeWidth={1.4}
                        fill={id.startsWith("W") ? "#fff" : "#000"}
                        color={id.startsWith("W") ? "#fff" : "#000"}
                      />
                    </motion.div>
                  ) : null,
                )}
              </AnimatePresence>
            </div>

            {/* After the game the whole board is the restart button. It is see-through, so the final position stays readable. */}
            <AnimatePresence>
              {phase === "over" && (
                <motion.button
                  key="new-game"
                  type="button"
                  data-testid="hexapawn-new-game"
                  aria-label={t.newGame}
                  title={t.newGame}
                  onClick={newGame}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.15 } }}
                  transition={reduceMotion ? { duration: 0 } : { delay: 0.5, duration: 0.25 }}
                  className="group absolute inset-0 z-10 grid cursor-pointer place-items-center bg-ink/30 hover:bg-ink/45 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-orange"
                >
                  <RotateCcw
                    className="size-[92%] text-orange/35 drop-shadow-[0_2px_8px_rgb(0_0_0/0.3)] transition-colors group-hover:text-orange/60"
                    strokeWidth={1.5}
                    aria-hidden
                  />
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          <p className="mt-3 text-xs font-semibold tracking-[0.15em] text-white/50 uppercase">{t.you}</p>

          {/* Score: the agent should win more and more often */}
          {results.length > 0 && (
            <div className="mt-6 w-full border-t border-white/10 pt-5 text-center">
              <p className="text-xs font-semibold tracking-[0.15em] text-white/50 uppercase">{t.history}</p>
              <p data-testid="hexapawn-score" className="mt-2 text-sm text-white/80 tabular-nums">
                {t.score(userWins, results.length - userWins)}
              </p>
              <ol className="mt-2 flex flex-wrap justify-center gap-1" aria-hidden>
                {results.slice(-RESULTS_SHOWN).map((winner, i) => (
                  <li
                    key={i}
                    className={`size-3 rounded-full ${winner === "white" ? "bg-white" : "border border-white/70 bg-ink"}`}
                  />
                ))}
              </ol>
            </div>
          )}

          <button
            type="button"
            data-testid="hexapawn-intro-open"
            onClick={() => intro.current?.open()}
            className="mt-3 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm text-white/60 hover:bg-white/5 hover:text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange"
          >
            <CircleHelp className="size-4" aria-hidden />
            {t.intro.open}
          </button>
        </section>

        <BeliefsPanel
          beliefs={beliefs}
          current={openBox}
          chosen={chosen}
          history={history}
          punished={phase === "over" ? (result?.punished ?? null) : null}
          onReset={handleReset}
          t={t}
        />
      </div>
    </>
  );
}
