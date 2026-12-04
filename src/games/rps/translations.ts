import type { Locale } from "@/lib/i18n";
import type { Move } from "./agent";

// Texts from sensebox/React-Ardublockly PR #941, adapted to this page.

type RpsTexts = {
  title: string;
  description: string;
  moves: Record<Move, string>;
  beliefsTitle: string;
  you: string;
  agent: string;
  cellLabel: (userMove: string, agentMove: string, percent: number) => string;
  yourMove: string;
  good: string;
  bad: string;
  /** Shown until the first rating. Parts wrapped in *…* / _…_ are highlighted as good / bad. */
  hint: string;
  reset: string;
};

export const RPS_TEXTS: Record<Locale, RpsTexts> = {
  de: {
    title: "Schnick, Schnack, Schnuck",
    description:
      "Dieser Agent weiß nicht, wie man Schnick, Schnack, Schnuck spielt. Bringe ihm bei, wie er gewinnen kann.",
    moves: { rock: "Stein", paper: "Papier", scissors: "Schere" },
    beliefsTitle: "Was der Agent glaubt",
    you: "Du",
    agent: "Agent",
    cellLabel: (u, a, p) => `Wenn du ${u} spielst, antwortet der Agent mit ${p} % Wahrscheinlichkeit mit ${a}`,
    yourMove: "Dein Zug",
    good: "Gut",
    bad: "Schlecht",
    hint: "Wenn der Agent diese Runde gewonnen hat, gib ihm eine *👍 gute* Bewertung. Wenn er nicht gewonnen hat (oder es unentschieden steht), gib ihm eine _👎 schlechte_ Bewertung, damit er diesen Zug seltener wählt.",
    reset: "Agent zurücksetzen",
  },
  en: {
    title: "Rock, Paper, Scissors",
    description: "This agent doesn't know how to play rock paper scissors. Teach it how to win.",
    moves: { rock: "rock", paper: "paper", scissors: "scissors" },
    beliefsTitle: "What the agent believes",
    you: "You",
    agent: "Agent",
    cellLabel: (u, a, p) => `If you play ${u}, the agent answers with ${a} with a probability of ${p} %`,
    yourMove: "Your move",
    good: "Good",
    bad: "Bad",
    hint: "If the agent won this round, give it a *👍 good* rating. If it did not win (or its a tie), give it a _👎 bad_ rating to discourage it from this move.",
    reset: "Reset agent",
  },
};
