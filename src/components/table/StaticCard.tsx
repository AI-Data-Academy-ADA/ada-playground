import type { Accent } from "@/content/cards";

/**
 * A card that lies still on the table (no drop-in, no flip): same look as the game
 * cards, white with a coloured outline inset from the edge.
 */
export function StaticCard({
  accent,
  className = "",
  innerClassName = "",
  children,
}: {
  accent: Accent;
  className?: string;
  innerClassName?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`tone-${accent} card-face rounded-3xl p-2.5 ${className}`}>
      <div className={`h-full rounded-[18px] border-[3px] border-(--accent) ${innerClassName}`}>{children}</div>
    </div>
  );
}
