"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { X } from "lucide-react";
import type { WinReason } from "./agent";
import { IntroBoard, type ExampleArrow, type ExamplePawn, type Square } from "./IntroBoard";
import type { HEXAPAWN_TEXTS } from "./translations";

type Texts = (typeof HEXAPAWN_TEXTS)["de"]["intro"];

/** Set once the slides were closed, so they only open by themselves on the first visit. */
const SEEN_KEY = "ada-hexapawn-intro-seen";
const SLIDES = 3;

export type IntroDialogHandle = { open: () => void };

/**
 * Positions right before white's winning move, one per way to win. Each was checked
 * against the game rules: the move is legal and wins by exactly that rule.
 */
const WIN_EXAMPLES: Record<
  WinReason,
  { pawns: ExamplePawn[]; move: { pawn: string; to: Square }; after?: ExampleArrow[] }
> = {
  // b2 → b3
  reachedGoal: {
    pawns: [
      { id: "b", color: "B", at: [0, 0] },
      { id: "w", color: "W", at: [1, 1] },
    ],
    move: { pawn: "w", to: [1, 0] },
  },
  // a1 takes the last black pawn on b2
  capturedAll: {
    pawns: [
      { id: "b", color: "B", at: [1, 1] },
      { id: "w1", color: "W", at: [0, 2] },
      { id: "w2", color: "W", at: [2, 2] },
    ],
    move: { pawn: "w1", to: [1, 1] },
  },
  // c1 → c2: now every black pawn has a white one right in front of it and nothing to capture
  blocked: {
    pawns: [
      { id: "b1", color: "B", at: [0, 0] },
      { id: "b2", color: "B", at: [2, 0] },
      { id: "b3", color: "B", at: [1, 1] },
      { id: "w1", color: "W", at: [0, 1] },
      { id: "w2", color: "W", at: [1, 2] },
      { id: "w3", color: "W", at: [2, 2] },
    ],
    move: { pawn: "w3", to: [2, 1] },
    after: [
      { from: [0, 0], to: [0, 1], kind: "cross" },
      { from: [1, 1], to: [1, 2], kind: "cross" },
      { from: [2, 0], to: [2, 1], kind: "cross" },
    ],
  },
};

const WIN_ORDER: WinReason[] = ["reachedGoal", "capturedAll", "blocked"];

/**
 * How to play, in three slides: the board, how pawns move, and the three ways to win.
 * Opens by itself on the first visit; `ref.open()` shows it again.
 */
export function IntroDialog({ t, ref }: { t: Texts; ref?: Ref<IntroDialogHandle> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [slide, setSlide] = useState(0);

  function open() {
    setSlide(0);
    if (!dialog.current?.open) dialog.current?.showModal();
  }

  useImperativeHandle(ref, () => ({ open }));

  useEffect(() => {
    let seen = false;
    try {
      seen = localStorage.getItem(SEEN_KEY) !== null;
    } catch {
      // No storage (e.g. blocked): show the slides every time rather than never.
    }
    if (!seen && !dialog.current?.open) dialog.current?.showModal();
  }, []);

  function handleClose() {
    try {
      localStorage.setItem(SEEN_KEY, "1");
    } catch {
      // Nothing to remember it in.
    }
  }

  const last = slide === SLIDES - 1;
  const titleId = "hexapawn-intro-title";

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={handleClose}
      // A click on the dark backdrop (the dialog element itself, outside its content) closes it.
      onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      className="m-auto max-h-[calc(100%-2rem)] w-[min(46rem,calc(100%-2rem))] overflow-auto rounded-2xl border border-white/10 bg-ink p-0 text-white backdrop:bg-black/70"
    >
      <div className="flex flex-col gap-6 p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="mt-1 font-display text-2xl font-bold">
              {[t.boardTitle, t.movesTitle, t.winTitle][slide]}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label={t.close}
            className="rounded-md p-1 text-white/60 hover:bg-white/5 hover:text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>

        {slide === 0 && (
          <div data-testid="hexapawn-intro-board">
            <p className="text-white/80">{t.boardLead}</p>
            <div className="mt-6 flex justify-center">
              <IntroBoard
                cols={3}
                rows={3}
                cell={72}
                pawns={[
                  ...[0, 1, 2].map((c) => ({ id: `b${c}`, color: "B" as const, at: [c, 0] as const })),
                  ...[0, 1, 2].map((c) => ({ id: `w${c}`, color: "W" as const, at: [c, 2] as const })),
                ]}
                label={t.boardLead}
              />
            </div>
          </div>
        )}

        {slide === 1 && (
          <div data-testid="hexapawn-intro-moves">
            <div className="mt-6 grid gap-8 sm:grid-cols-2">
              <figure className="flex flex-col items-center gap-3 text-center">
                <div className="grid min-h-36 place-items-center">
                  <IntroBoard
                    cols={2}
                    rows={2}
                    cell={72}
                    pawns={[
                      { id: "w", color: "W", at: [0, 1] },
                      { id: "b", color: "B", at: [1, 0] },
                    ]}
                    arrows={[
                      { from: [0, 1], to: [0, 0], kind: "ok" },
                      { from: [0, 1], to: [1, 0], kind: "ok" },
                    ]}
                    label={t.movesAllowed}
                  />
                </div>
                <figcaption className="max-w-64 text-sm text-white/75">{t.movesAllowed}</figcaption>
              </figure>
              <figure className="flex flex-col items-center gap-3 text-center">
                <div className="grid min-h-36 place-items-center">
                  <IntroBoard
                    cols={1}
                    rows={2}
                    cell={72}
                    pawns={[
                      { id: "w", color: "W", at: [0, 1] },
                      { id: "b", color: "B", at: [0, 0] },
                    ]}
                    arrows={[{ from: [0, 1], to: [0, 0], kind: "cross" }]}
                    label={t.movesBlocked}
                  />
                </div>
                <figcaption className="max-w-64 text-sm text-white/75">{t.movesBlocked}</figcaption>
              </figure>
            </div>
          </div>
        )}

        {slide === 2 && (
          <div data-testid="hexapawn-intro-win">
            <div className="mt-6 grid gap-6 sm:grid-cols-3">
              {WIN_ORDER.map((reason) => {
                const example = WIN_EXAMPLES[reason];
                const mover = example.pawns.find((p) => p.id === example.move.pawn)!;
                return (
                  <figure key={reason} className="flex flex-col items-center gap-3 text-center">
                    <IntroBoard
                      cols={3}
                      rows={3}
                      cell={52}
                      pawns={example.pawns}
                      arrows={[{ from: mover.at, to: example.move.to, kind: "ok" }]}
                      move={example.move}
                      after={example.after}
                      label={t.winWays[reason]}
                    />
                    <figcaption className="text-sm text-white/75">{t.winWays[reason]}</figcaption>
                  </figure>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-4">
          <div className="flex gap-1.5" aria-hidden>
            {Array.from({ length: SLIDES }, (_, i) => (
              <span key={i} className={`size-2 rounded-full ${i === slide ? "bg-white" : "bg-white/25"}`} />
            ))}
          </div>
          <div className="flex gap-2">
            {slide > 0 && (
              <button
                type="button"
                onClick={() => setSlide(slide - 1)}
                className="rounded-xl px-4 py-2.5 font-semibold text-white/75 hover:bg-white/5 hover:text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange"
              >
                {t.back}
              </button>
            )}
            <button
              type="button"
              data-testid="hexapawn-intro-next"
              onClick={() => (last ? dialog.current?.close() : setSlide(slide + 1))}
              className="rounded-xl bg-white px-5 py-2.5 font-semibold text-ink hover:bg-white/90 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange"
            >
              {last ? t.start : t.next}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
