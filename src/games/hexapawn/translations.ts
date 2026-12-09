import type { Locale } from "@/lib/i18n";
import type { WinReason } from "./agent";

type HexapawnTexts = {
  title: string;
  description: string;
  agent: string;
  you: string;
  youWon: string;
  agentWon: string;
  /** Why the game ended, by winner. Only the agent can resign. */
  winReasons: { white: Record<WinReason | "resigned", string>; black: Record<WinReason, string> };
  newGame: string;
  score: (you: number, agent: number) => string;
  history: string;
  /** Accessible name of a board square, e.g. "b2, white pawn". */
  square: (name: string, piece: "W" | "B" | ".") => string;

  beliefsTitle: string;
  beliefsIntro: string;
  currentBox: string;
  waitingForYou: string;
  movesLeft: (left: number, total: number) => string;
  emptyBox: string;
  legendPossible: string;
  legendChosen: string;
  legendRemoved: string;
  /** The move that was just removed after a lost game. */
  legendPunished: string;
  thisGame: string;
  allBoxes: (count: number) => string;
  boxLabel: (left: number, total: number) => string;
  reset: string;

  /** The how-to-play slides shown on the first visit. */
  intro: {
    open: string;
    close: string;
    back: string;
    next: string;
    start: string;
    boardTitle: string;
    boardLead: string;
    movesTitle: string;
    movesAllowed: string;
    movesBlocked: string;
    winTitle: string;
    winWays: Record<WinReason, string>;
  };
};

export const HEXAPAWN_TEXTS: Record<Locale, HexapawnTexts> = {
  de: {
    title: "Bauernschach",
    description:
      "Bauernschach ist wie normales Schach, nur mit ausschließlich Bauern auf einem 3×3 großen Feld. Spiele gegen einen Agenten, der mit bestärkendem Lernen nach und nach die beste Strategie erlernt.",
    agent: "Agent",
    you: "Du",
    youWon: "Du hast gewonnen!",
    agentWon: "Der Agent hat gewonnen!",
    winReasons: {
      white: {
        reachedGoal: "Dein Bauer hat die andere Seite erreicht.",
        capturedAll: "Du hast alle Bauern des Agenten geschlagen.",
        blocked: "Der Agent kann nicht mehr ziehen.",
        resigned: "Der Agent gibt auf: In dieser Situation ist kein Zug mehr übrig.",
      },
      black: {
        reachedGoal: "Ein Bauer des Agenten hat deine Seite erreicht.",
        capturedAll: "Der Agent hat alle deine Bauern geschlagen.",
        blocked: "Du kannst nicht mehr ziehen.",
      },
    },
    newGame: "Neues Spiel",
    score: (you, agent) => `Du ${you} : ${agent} Agent`,
    history: "Bisherige Spiele",
    square: (name, piece) =>
      `${name}${piece === "W" ? ", weißer Bauer" : piece === "B" ? ", schwarzer Bauer" : ", leer"}`,

    beliefsTitle: "Wie der Agent spielt",
    beliefsIntro:
      "In jeder Spielsituation wählt der Agent zufällig einen der möglichen Züge aus. Verliert der Agent, streicht er seinen letzten Zug aus der Liste der möglichen Züge.\nZu Beginn sind noch alle Züge möglich und der Agent verhält sich ganz zufällig. Je länger ihr spielt, desto mehr Züge verwirft der Agent und wird damit immer besser im Gewinnen.",
    currentBox: "Aktuelle Situation",
    waitingForYou: "Du bist dran.",
    movesLeft: (left, total) => `${left} von ${total} Zügen übrig`,
    emptyBox: "Kein Zug mehr übrig – der Agent gibt hier auf.",
    legendPossible: "möglicher Zug",
    legendChosen: "gewählt",
    legendRemoved: "verlernt",
    legendPunished: "gerade verlernt",
    thisGame: "Situationen in diesem Spiel",
    allBoxes: (count) => `Alle gesehenen Situationen (${count})`,
    boxLabel: (left, total) => `Situation mit ${left} von ${total} Zügen`,
    reset: "Agent zurücksetzen",

    intro: {
      open: "So funktioniert Bauernschach",
      close: "Schließen",
      back: "Zurück",
      next: "Weiter",
      start: "Los geht's",
      boardTitle: "Was ist Bauernschach?",
      boardLead: "Bauernschach ist wie normales Schach, nur mit ausschließlich Bauern auf einem 3×3 großen Feld.",
      movesTitle: "So ziehen die Bauern",
      movesAllowed: "Ein Bauer zieht ein Feld geradeaus oder schlägt schräg nach vorne.",
      movesBlocked: "Ein Bauer kann nicht geradeaus schlagen.",
      winTitle: "So gewinnst du",
      winWays: {
        reachedGoal: "Ein Bauer erreicht die andere Seite.",
        capturedAll: "Du schlägst alle Bauern des Gegners.",
        blocked: "Der Gegner kann nicht mehr ziehen.",
      },
    },
  },
  en: {
    title: "Hexapawn",
    description:
      "This agent only knows the rules of hexapawn, but no strategy. Play against it – it learns something from every game it loses.",
    agent: "Agent",
    you: "You",
    youWon: "You won!",
    agentWon: "The agent won!",
    winReasons: {
      white: {
        reachedGoal: "Your pawn reached the other side.",
        capturedAll: "You captured all of the agent's pawns.",
        blocked: "The agent cannot move anymore.",
        resigned: "The agent resigns: there is no move left in this situation.",
      },
      black: {
        reachedGoal: "One of the agent's pawns reached your side.",
        capturedAll: "The agent captured all of your pawns.",
        blocked: "You cannot move anymore.",
      },
    },
    newGame: "New game",
    score: (you, agent) => `You ${you} : ${agent} Agent`,
    history: "Games so far",
    square: (name, piece) => `${name}${piece === "W" ? ", white pawn" : piece === "B" ? ", black pawn" : ", empty"}`,

    beliefsTitle: "What the agent believes",
    beliefsIntro:
      "In every game situation, the agent picks one of the possible moves at random. If the agent loses, it crosses its last move off the list of possible moves.\nAt the start, all moves are still possible and the agent plays completely at random. The longer you play, the more moves the agent discards, and the better it gets at winning.",
    currentBox: "Current situation",
    waitingForYou: "It's your turn.",
    movesLeft: (left, total) => `${left} of ${total} moves left`,
    emptyBox: "Empty – the agent resigns here.",
    legendPossible: "possible move",
    legendChosen: "chosen",
    legendRemoved: "unlearned",
    legendPunished: "just unlearned",
    thisGame: "Situations in this game",
    allBoxes: (count) => `All seen situations (${count})`,
    boxLabel: (left, total) => `Situation with ${left} of ${total} moves`,
    reset: "Reset agent",

    intro: {
      open: "How to play hexapawn",
      close: "Close",
      back: "Back",
      next: "Next",
      start: "Let's go",
      boardTitle: "What is hexapawn?",
      boardLead: "Hexapawn is like regular chess, but with only pawns on a 3×3 board.",
      movesTitle: "How pawns move",
      movesAllowed: "A pawn moves one square straight ahead or captures diagonally forward.",
      movesBlocked: "A pawn cannot capture straight ahead.",
      winTitle: "How to win",
      winWays: {
        reachedGoal: "A pawn reaches the other side.",
        capturedAll: "You capture all of the opponent's pawns.",
        blocked: "The opponent cannot move anymore.",
      },
    },
  },
};
