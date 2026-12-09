"use client";

import { useId } from "react";
import { SIZE, colOf, moveKey, rowOf, type Matchbox, type Move } from "./agent";

const CELL = 10;
const PURPLE = "#a056fb";
const ORANGE = "#f89833";
const REMOVED = "rgb(255 255 255 / 0.35)";
const PUNISHED = "#ff5a5a";

const center = (i: number) => ({ x: colOf(i) * CELL + CELL / 2, y: rowOf(i) * CELL + CELL / 2 });

/**
 * A matchbox drawn as a small board: the position, and one arrow per move the agent
 * could make there. Purple arrows still have their bead, dashed crossed-out ones were
 * removed. The chosen move is orange, a move that was just punished red.
 */
export function MatchboxBoard({
  box,
  chosen,
  punished,
  label,
  className = "",
}: {
  box: Matchbox;
  chosen?: Move | null;
  punished?: Move | null;
  label: string;
  className?: string;
}) {
  // Marker ids must be valid in url(#…), so keep only safe characters.
  const id = useId().replace(/[^\w-]/g, "");
  const marker = (name: string) => `${id}-${name}`;
  const chosenKey = chosen ? moveKey(chosen) : null;
  const punishedKey = punished ? moveKey(punished) : null;

  // Draw removed arrows first, so the live ones stay on top where they cross.
  const options = [...box.options].sort((a, b) => Number(b.beads === 0) - Number(a.beads === 0));

  return (
    <svg viewBox={`0 0 ${SIZE * CELL} ${SIZE * CELL}`} role="img" aria-label={label} className={className}>
      <defs>
        {(
          [
            ["live", PURPLE],
            ["chosen", ORANGE],
            ["removed", REMOVED],
            ["punished", PUNISHED],
          ] as const
        ).map(([name, color]) => (
          <marker
            key={name}
            id={marker(name)}
            viewBox="0 0 6 6"
            refX="3"
            refY="3"
            markerWidth="3"
            markerHeight="3"
            orient="auto-start-reverse"
          >
            <path d="M0 0 L6 3 L0 6 z" fill={color} />
          </marker>
        ))}
      </defs>

      {Array.from({ length: SIZE * SIZE }, (_, i) => (
        <rect
          key={i}
          x={colOf(i) * CELL}
          y={rowOf(i) * CELL}
          width={CELL}
          height={CELL}
          fill={(rowOf(i) + colOf(i)) % 2 === 0 ? "rgb(255 255 255 / 0.14)" : "rgb(255 255 255 / 0.06)"}
        />
      ))}

      {[...box.board].map((cell, i) => {
        if (cell === ".") return null;
        const { x, y } = center(i);
        return (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={2.8}
            fill={cell === "W" ? "#fff" : "#221f21"}
            stroke={cell === "W" ? "#221f21" : "rgb(255 255 255 / 0.75)"}
            strokeWidth={0.7}
          />
        );
      })}

      {options.map(({ move, beads }) => {
        const key = moveKey(move);
        const removed = beads === 0;
        const kind =
          key === punishedKey ? "punished" : removed ? "removed" : key === chosenKey ? "chosen" : "live";
        const color = { live: PURPLE, chosen: ORANGE, removed: REMOVED, punished: PUNISHED }[kind];
        const a = center(move.from);
        const b = center(move.to);
        // Start at the pawn's edge and stop short of the target's centre.
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        const ux = (b.x - a.x) / len;
        const uy = (b.y - a.y) / len;
        const x1 = a.x + ux * 3;
        const y1 = a.y + uy * 3;
        const x2 = b.x - ux * 2.2;
        const y2 = b.y - uy * 2.2;
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        return (
          <g key={key}>
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={color}
              strokeWidth={kind === "chosen" || kind === "punished" ? 1.6 : 1.1}
              strokeLinecap="round"
              strokeDasharray={removed ? "1.2 1.2" : undefined}
              markerEnd={`url(#${marker(kind)})`}
            />
            {removed && (
              <path
                d={`M${mx - 1.3} ${my - 1.3} L${mx + 1.3} ${my + 1.3} M${mx + 1.3} ${my - 1.3} L${mx - 1.3} ${my + 1.3}`}
                stroke={color}
                strokeWidth={0.8}
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}

/** Small arrow sample for the legend. */
export function LegendArrow({ kind }: { kind: "live" | "chosen" | "removed" | "punished" }) {
  const id = useId().replace(/[^\w-]/g, "");
  const color = { live: PURPLE, chosen: ORANGE, removed: REMOVED, punished: PUNISHED }[kind];
  return (
    <svg viewBox="0 0 20 6" className="h-2 w-6" aria-hidden>
      <defs>
        <marker id={id} viewBox="0 0 6 6" refX="3" refY="3" markerWidth="3" markerHeight="3" orient="auto">
          <path d="M0 0 L6 3 L0 6 z" fill={color} />
        </marker>
      </defs>
      <line
        x1="1"
        y1="3"
        x2="15"
        y2="3"
        stroke={color}
        strokeWidth="1.4"
        strokeDasharray={kind === "removed" || kind === "punished" ? "1.6 1.6" : undefined}
        markerEnd={`url(#${id})`}
      />
    </svg>
  );
}
