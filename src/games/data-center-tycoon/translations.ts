import type { Locale } from "@/lib/i18n";

type DataCenterTexts = {
  title: string;
  download: string;
  /** Accessible name of the frame the game runs in. */
  frameTitle: string;
  dialogTitle: string;
  dialogBody: string;
  dialogTip: string;
  cancel: string;
  confirm: string;
};

export const DATA_CENTER_TEXTS: Record<Locale, DataCenterTexts> = {
  de: {
    title: "AI Data Center Tycoon",
    download: "Offline spielen",
    frameTitle: "Spiel: AI Data Center Tycoon",
    dialogTitle: "Spiel herunterladen",
    dialogBody:
      "Du bekommst das Spiel als HTML-Datei, die du ohne Internet in deinem Browser öffnen kannst. Dein Spielstand aus dem Playground ist in der heruntergeladenen Version nicht enthalten – sie startet ohne Spielstand.",
    dialogTip:
      "Tipp: Speichere deinen Spielstand im Spiel über „Spielstand exportieren (.json)“ und lade ihn in der heruntergeladenen Version mit „Spielstand importieren (.json)“.",
    cancel: "Abbrechen",
    confirm: "Herunterladen",
  },
  en: {
    title: "AI Data Center Tycoon",
    download: "Play offline",
    frameTitle: "Game: AI Data Center Tycoon",
    dialogTitle: "Download the game",
    dialogBody:
      "You get the game as an HTML file that you can open in your browser without internet. Your progress from the playground is not included in the downloaded version – it starts without a saved game.",
    dialogTip:
      "Tip: save your progress in the game with “Spielstand exportieren (.json)” (export save) and load it in the downloaded version with “Spielstand importieren (.json)” (import save). The game is in German.",
    cancel: "Cancel",
    confirm: "Download",
  },
};
