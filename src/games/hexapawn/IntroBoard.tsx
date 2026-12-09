"use client";

import { useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ChessPawn } from "lucide-react";

/** A square on an example board: [column, row], row 0 at the top. */
export type Square = readonly [number, number];
export type ExamplePawn = { id: string; color: "W" | "B"; at: Square };
/**
 * "ok": a move that is allowed (purple arrow), "no": one that is not (red arrow, crossed out),
 * "cross": only a red cross between the two squares, no arrow.
 */
export type ExampleArrow = { from: Square; to: Square; kind: "ok" | "no" | "cross" };

const PURPLE = "#a056fb";
const RED = "#ff5a5a";

/**
 * A small board for the how-to-play slides, drawn like the real one: pawns and arrows
 * for the moves. With `move`, hovering (or focusing or tapping) plays that move, and
 * `after` arrows show what it led to.
 */
export function IntroBoard({
  cols,
  rows,
  pawns,
  arrows = [],
  move,
  after = [],
  cell = 64,
  label,
}: {
  cols: number;
  rows: number;
  pawns: ExamplePawn[];
  arrows?: ExampleArrow[];
  /** The move to play on hover. A pawn standing on `to` is captured. */
  move?: { pawn: string; to: Square };
  /** Arrows to show once the move has been played. */
  after?: ExampleArrow[];
  /** Size of one square in px. */
  cell?: number;
  label: string;
}) {
  const reduceMotion = useReducedMotion();
  const [played, setPlayed] = useState(false);
  // How the board was last pointed at: a mouse plays the move on hover, touch and keys toggle it.
  const input = useRef<string>("keyboard");

  const mover = move ? pawns.find((p) => p.id === move.pawn) : undefined;
  const at = (pawn: ExamplePawn): Square => (played && pawn.id === move?.pawn ? move.to : pawn.at);
  const captured = (pawn: ExamplePawn) =>
    played && !!move && pawn.id !== move.pawn && pawn.at[0] === move.to[0] && pawn.at[1] === move.to[1];

  const board = (
    <div className="relative overflow-hidden rounded-lg" style={{ width: cols * cell, height: rows * cell }}>
      {Array.from({ length: rows }, (_, r) =>
        Array.from({ length: cols }, (_, c) => {
          // Same checker pattern as the real board, counted from its bottom-left corner.
          const dark = (rows - 1 - r + c) % 2 === 0;
          return (
            <span
              key={`${c}-${r}`}
              className={`absolute ${dark ? "bg-white/[0.06]" : "bg-white/[0.14]"}`}
              style={{ left: c * cell, top: r * cell, width: cell, height: cell }}
            />
          );
        }),
      )}

      {pawns.map((pawn) => {
        const [c, r] = at(pawn);
        return (
          <motion.span
            key={pawn.id}
            className="absolute grid place-items-center"
            style={{ width: cell, height: cell }}
            initial={false}
            animate={{ left: c * cell, top: r * cell, opacity: captured(pawn) ? 0 : 1, scale: captured(pawn) ? 0.6 : 1 }}
            transition={reduceMotion ? { duration: 0 } : { type: "tween", ease: "easeOut", duration: 0.45 }}
          >
            <ChessPawn
              className="size-3/5"
              strokeWidth={1.4}
              fill={pawn.color === "W" ? "#fff" : "#000"}
              color={pawn.color === "W" ? "#fff" : "#000"}
            />
          </motion.span>
        );
      })}

      <Arrows cols={cols} rows={rows} arrows={played ? after : arrows} />
    </div>
  );

  if (!move || !mover) {
    return (
      <div role="img" aria-label={label}>
        {board}
      </div>
    );
  }

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={played}
      onPointerEnter={(e) => e.pointerType === "mouse" && setPlayed(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setPlayed(false)}
      onPointerDown={(e) => (input.current = e.pointerType)}
      onKeyDown={() => (input.current = "keyboard")}
      onBlur={() => setPlayed(false)}
      // No hover on touch screens: a tap (or Enter / Space) plays the move, the next one takes it back.
      onClick={() => input.current !== "mouse" && setPlayed((p) => !p)}
      className="cursor-pointer rounded-lg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange"
    >
      {board}
    </button>
  );
}

function Arrows({ cols, rows, arrows }: { cols: number; rows: number; arrows: ExampleArrow[] }) {
  const id = useId().replace(/[^\w-]/g, "");
  const center = ([c, r]: Square) => ({ x: c * 10 + 5, y: r * 10 + 5 });
  return (
    <svg
      viewBox={`0 0 ${cols * 10} ${rows * 10}`}
      className="pointer-events-none absolute inset-0 size-full"
      aria-hidden
    >
      <defs>
        {(["ok", "no"] as const).map((kind) => (
          <marker
            key={kind}
            id={`${id}-${kind}`}
            viewBox="0 0 6 6"
            refX="3"
            refY="3"
            markerWidth="2.6"
            markerHeight="2.6"
            orient="auto"
          >
            <path d="M0 0 L6 3 L0 6 z" fill={kind === "ok" ? PURPLE : RED} />
          </marker>
        ))}
      </defs>
      {arrows.map(({ from, to, kind }, i) => {
        const a = center(from);
        const b = center(to);
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        const ux = (b.x - a.x) / len;
        const uy = (b.y - a.y) / len;
        // From inside the moving pawn to just short of the target's centre. On neighbouring
        // squares that overlaps the pawns a little; the dark outline keeps the arrow readable.
        const x1 = a.x + ux * 2.8;
        const y1 = a.y + uy * 2.8;
        const x2 = b.x - ux * 2.4;
        const y2 = b.y - uy * 2.4;
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const color = kind === "ok" ? PURPLE : RED;
        if (kind === "cross") {
          // Halfway between the two squares, where the pawns leave a gap.
          const cx = (a.x + b.x) / 2;
          const cy = (a.y + b.y) / 2;
          const d = `M${cx - 1.8} ${cy - 1.8} L${cx + 1.8} ${cy + 1.8} M${cx + 1.8} ${cy - 1.8} L${cx - 1.8} ${cy + 1.8}`;
          return (
            <g key={i}>
              <path d={d} stroke="#221f21" strokeWidth={2.6} strokeLinecap="round" />
              <path d={d} stroke={RED} strokeWidth={1.3} strokeLinecap="round" />
            </g>
          );
        }
        return (
          <g key={i}>
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#221f21"
              strokeWidth={2.4}
              strokeLinecap="round"
            />
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={color}
              strokeWidth={1.2}
              strokeLinecap="round"
              markerEnd={`url(#${id}-${kind})`}
            />
            {kind === "no" && (
              <>
                <path
                  d={`M${mx - 1.4} ${my - 1.4} L${mx + 1.4} ${my + 1.4} M${mx + 1.4} ${my - 1.4} L${mx - 1.4} ${my + 1.4}`}
                  stroke="#221f21"
                  strokeWidth={2}
                  strokeLinecap="round"
                />
                <path
                d={`M${mx - 1.4} ${my - 1.4} L${mx + 1.4} ${my + 1.4} M${mx + 1.4} ${my - 1.4} L${mx - 1.4} ${my + 1.4}`}
                stroke={color}
                  strokeWidth={0.9}
                  strokeLinecap="round"
                />
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
