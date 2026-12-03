"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { GameHeader } from "@/components/GameHeader";
import { toLocale } from "@/lib/i18n";
import {
  MOVES,
  MOVE_EMOJIS,
  chooseResponse,
  createInitialBeliefs,
  updateBeliefs,
  type Beliefs,
  type Move,
} from "./agent";
import { BeliefsTable } from "./BeliefsTable";
import { RPS_TEXTS } from "./translations";

const THINKING_DELAY = 800;
const RATING_DELAY = 500;
const FEEDBACK_DURATION = 1000;

/** One round: choose → thinking → rate → feedback → choose … */
type Phase = "choose" | "thinking" | "rate" | "feedback";

/** Agent pictures in public/rps/: waiting, then its move looking neutral, happy or sad. */
const agentImage = (move: Move | null, mood: "neutral" | "happy" | "sad") =>
  move ? `/rps/rps-${move}-${mood}.png` : "/rps/rps-ready.png";

const AGENT_IMAGES = [
  agentImage(null, "neutral"),
  ...MOVES.flatMap((m) => (["neutral", "happy", "sad"] as const).map((mood) => agentImage(m, mood))),
];

/** Highlights *…* (good) and _…_ (bad) in the rating hint. */
function renderHint(text: string) {
  return text.split(/(\*[^*]+\*|_[^_]+_)/).map((part, i) => {
    if (part.startsWith("*")) return <strong key={i} className="text-white">{part.slice(1, -1)}</strong>;
    if (part.startsWith("_")) return <strong key={i} className="text-white">{part.slice(1, -1)}</strong>;
    return part;
  });
}

export function RpsGame() {
  const locale = toLocale(useSearchParams().get("lang"));
  const t = RPS_TEXTS[locale];

  const [beliefs, setBeliefs] = useState<Beliefs>(createInitialBeliefs);
  const [phase, setPhase] = useState<Phase>("choose");
  const [userMove, setUserMove] = useState<Move | null>(null);
  const [agentMove, setAgentMove] = useState<Move | null>(null);
  const [lastRatingGood, setLastRatingGood] = useState<boolean | null>(null);
  // The rating buttons appear shortly after the agent revealed its move.
  const [ratingEnabled, setRatingEnabled] = useState(false);
  // Explain the rating until the user rated for the first time.
  const [hasRated, setHasRated] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function resetRound() {
    clearTimeout(timer.current);
    setUserMove(null);
    setAgentMove(null);
    setLastRatingGood(null);
    setRatingEnabled(false);
    setPhase("choose");
  }

  // Next.js keeps a page mounted but hidden after navigating away, and cleans up its
  // effects. Abandon a running round then, so the game isn't stuck when coming back.
  useEffect(() => () => resetRound(), []);

  function handleChoose(move: Move) {
    if (phase !== "choose") return;
    const response = chooseResponse(beliefs, move);
    setUserMove(move);
    setPhase("thinking");
    timer.current = setTimeout(() => {
      setAgentMove(response);
      setPhase("rate");
      timer.current = setTimeout(() => setRatingEnabled(true), RATING_DELAY);
    }, THINKING_DELAY);
  }

  function handleRate(good: boolean) {
    if (phase !== "rate" || !ratingEnabled || !userMove || !agentMove) return;
    setRatingEnabled(false);
    setHasRated(true);
    setBeliefs((prev) => updateBeliefs(prev, userMove, agentMove, good));
    setLastRatingGood(good);
    setPhase("feedback");
    timer.current = setTimeout(resetRound, FEEDBACK_DURATION);
  }

  function handleReset() {
    resetRound();
    setBeliefs(createInitialBeliefs());
    setHasRated(false);
  }

  const agentMoveName = agentMove ? t.moves[agentMove] : "";
  // Not shown on screen: the agent image's alt text, so screen readers hear what it's doing.

  const currentImage =
    phase === "rate"
      ? agentImage(agentMove, "neutral")
      : phase === "feedback"
        ? agentImage(agentMove, lastRatingGood ? "happy" : "sad")
        : agentImage(null, "neutral");

  return (
    <>
      <GameHeader locale={locale} title={t.title} description={t.description} />

      <div className="mx-auto grid w-full max-w-5xl gap-6 px-6 py-8 md:grid-cols-[minmax(0,1fr)_280px] md:items-start lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Side by side from 768px (game left, beliefs right); on phones the beliefs come first, above the agent. */}
        <section className="order-last flex flex-col items-center rounded-2xl border border-white/10 px-5 py-8 md:order-first">
          {/* Agent */}
          <p className="text-xs font-semibold tracking-[0.15em] text-white/50 uppercase">{t.agent}</p>
          {/* All poses are stacked and loaded up front; only the current one is shown, so switching never flickers. */}
          <div
            data-testid="rps-agent"
            data-phase={phase}
            data-agent-move={agentMove ?? ""}
            data-image={currentImage}
            className="relative mt-3 aspect-[1358/1402] w-full max-w-[280px]"
          >
            {AGENT_IMAGES.map((src) => (
              <Image
                key={src}
                src={src}
                alt=""
                aria-hidden={src !== currentImage}
                fill
                sizes="280px"
                loading="eager"
                className={`object-contain ${src === currentImage ? "" : "invisible"} ${
                  phase === "thinking" ? "animate-pulse" : ""
                }`}
              />
            ))}
          </div>

          {/* Rating */}
          <div className={`mt-4 flex flex-col items-center gap-3 ${ratingEnabled ? "" : "invisible"}`}>
            {!hasRated && (
              <p data-testid="rps-rating-hint" className="max-w-md text-center text-sm text-white/80">
                {renderHint(t.hint)}
              </p>
            )}
            <div className="flex gap-3">
              <button
                type="button"
                data-testid="rps-rate-bad"
                disabled={!ratingEnabled}
                onClick={() => handleRate(false)}
                className="rounded-xl bg-white/5 px-5 py-2.5 font-semibold text-white/85 hover:bg-white/10 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange"
              >
                <span aria-hidden>👎</span> {t.bad}
              </button>
              <button
                type="button"
                data-testid="rps-rate-good"
                disabled={!ratingEnabled}
                onClick={() => handleRate(true)}
                className="rounded-xl bg-white/5 px-5 py-2.5 font-semibold text-white/85 hover:bg-white/10 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange"
              >
                <span aria-hidden>👍</span> {t.good}
              </button>
            </div>
          </div>

          {/* User */}
          <div className="mt-8 w-full border-t border-white/10 pt-6 text-center">
            <p className="text-xs font-semibold tracking-[0.15em] text-white/50 uppercase">{t.yourMove}</p>
            <div className="mt-3 flex min-h-24 items-center justify-center gap-3">
              {userMove ? (
                <span data-testid="rps-user-move" role="img" aria-label={t.moves[userMove]} className="text-7xl leading-none">
                  {MOVE_EMOJIS[userMove]}
                </span>
              ) : (
                MOVES.map((move) => (
                  <button
                    key={move}
                    type="button"
                    data-testid={`rps-move-${move}`}
                    disabled={phase !== "choose"}
                    onClick={() => handleChoose(move)}
                    className="flex w-24 flex-col items-center gap-1 rounded-xl bg-white/5 py-3 text-sm text-white/85 hover:bg-white/10 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange disabled:opacity-40"
                  >
                    <span aria-hidden className="text-4xl leading-none">
                      {MOVE_EMOJIS[move]}
                    </span>
                    {t.moves[move]}
                  </button>
                ))
              )}
            </div>
          </div>
        </section>

        <BeliefsTable
          beliefs={beliefs}
          activeUserMove={userMove}
          activeAgentMove={agentMove}
          onReset={handleReset}
          t={t}
        />
      </div>
    </>
  );
}
