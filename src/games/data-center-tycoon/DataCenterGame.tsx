"use client";

import { useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Download, X } from "lucide-react";
import { UI, toLocale, withLocale } from "@/lib/i18n";
import { DATA_CENTER_TEXTS } from "./translations";
import { GAME_FILE_NAME } from "./gameFile";

const focusRing = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange";

/**
 * Frame around the colleague's stand-alone game (Game.html, served unchanged by the play route), with a way
 * back to the card table and a download to play offline. The game saves to localStorage, which belongs to the
 * page's origin, so a downloaded copy starts without the progress made here: the dialog says so before downloading.
 */
export function DataCenterGame() {
  const locale = toLocale(useSearchParams().get("lang"));
  const t = DATA_CENTER_TEXTS[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <div className="flex h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-[1600px] flex-wrap items-center gap-x-6 gap-y-2 px-4 pt-4 pb-3 sm:px-6">
        <Link
          href={withLocale("/", locale)}
          className={`inline-flex items-center gap-1.5 rounded-md text-sm text-white/60 hover:text-white ${focusRing}`}
        >
          <ArrowLeft className="size-4" aria-hidden />
          {UI.allGames[locale]}
        </Link>
        <h1 className="mr-auto font-display text-xl font-bold tracking-tight text-white sm:text-2xl">{t.title}</h1>
        <button
          type="button"
          onClick={() => dialog.current?.showModal()}
          className="tone-purple cta inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition"
        >
          <Download className="size-4" aria-hidden />
          {t.download}
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-[1600px] min-h-0 flex-1 px-4 pb-4 sm:px-6">
        <iframe
          src="/games/data-center-tycoon/play"
          title={t.frameTitle}
          className="h-full w-full rounded-2xl border-4 border-white/15 bg-white"
        />
      </main>

      <dialog
        ref={dialog}
        aria-labelledby="dct-download-title"
        // A click on the dark backdrop (the dialog element itself, outside its content) closes it.
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-2xl border border-white/10 bg-ink p-0 text-white backdrop:bg-black/70"
      >
        <div className="flex flex-col gap-4 p-6">
          <div className="flex items-start justify-between gap-4">
            <h2 id="dct-download-title" className="font-display text-2xl font-bold">
              {t.dialogTitle}
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label={t.cancel}
              className={`rounded-md p-1 text-white/60 hover:bg-white/5 hover:text-white ${focusRing}`}
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <p className="text-white/80">{t.dialogBody}</p>
          <p className="text-sm text-white/60">{t.dialogTip}</p>
          <div className="mt-2 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              onClick={close}
              className={`h-10 rounded-xl px-4 text-sm font-semibold text-white/80 hover:bg-white/5 hover:text-white ${focusRing}`}
            >
              {t.cancel}
            </button>
            <a
              href="/games/data-center-tycoon/download"
              download={GAME_FILE_NAME}
              onClick={close}
              className="tone-purple cta inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition"
            >
              <Download className="size-4" aria-hidden />
              {t.confirm}
            </a>
          </div>
        </div>
      </dialog>
    </div>
  );
}
