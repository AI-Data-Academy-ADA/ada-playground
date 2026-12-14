import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { UI, withLocale, type Locale } from "@/lib/i18n";

/**
 * Header for a game page: back to the card table, title and an optional short description.
 * `action` sits at the top right, opposite the back link (e.g. a game's account menu).
 */
export function GameHeader({
  locale,
  title,
  description,
  action,
}: {
  locale: Locale;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="relative mx-auto w-full max-w-5xl px-6 pt-8">
      <Link
        href={withLocale("/", locale)}
        className="inline-flex items-center gap-1.5 rounded-md text-sm text-white/60 hover:text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {UI.allGames[locale]}
      </Link>
      {/* Out of the flow, so a taller action doesn't push the title down. */}
      {action && <div className="absolute top-5 right-4">{action}</div>}
      <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">{title}</h1>
      {description && <p className="mt-2 text-white/70">{description}</p>}
    </header>
  );
}
