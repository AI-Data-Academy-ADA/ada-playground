import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { UI, withLocale, type Locale } from "@/lib/i18n";

/** Header for a game page: back to the card table, title and a short description. */
export function GameHeader({
  locale,
  title,
  description,
}: {
  locale: Locale;
  title: string;
  description: string;
}) {
  return (
    <header className="mx-auto w-full max-w-5xl px-6 pt-8">
      <Link
        href={withLocale("/", locale)}
        className="inline-flex items-center gap-1.5 rounded-md text-sm text-white/60 hover:text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {UI.allGames[locale]}
      </Link>
      <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-white/70">{description}</p>
    </header>
  );
}
