import type { Locale } from "@/lib/i18n";

type ElizaTexts = {
  /** First lines of the terminal, around the ELIZA logo. */
  welcome: string;
  intro: string[];
  backLabel: string;
  howTitle: string;
  how: string[];
  tryTitle: string;
  examples: string[];
  terminalLabel: string;
  inputLabel: string;
  you: string;
  showRules: string;
  hideRules: string;
  dragHint: string;
  ended: string;
  trace: {
    keyword: (keyword: string, rank: number) => string;
    decomp: (pattern: string) => string;
    goto: (keyword: string) => string;
    reasmb: (template: string) => string;
    none: string;
    fromMemory: (text: string) => string;
    remember: string;
  };
  explainTitle: string;
  explain: string[];
  steps: { title: string; text: string }[];
};

export const ELIZA_TEXTS: Record<Locale, ElizaTexts> = {
  de: {
    welcome: "Willkommen bei",
    intro: [
      "ELIZA ist eine nachgeahmte Psychotherapeutin nach Carl Rogers.",
      "Das ursprüngliche Programm wurde 1966 von Joseph Weizenbaum beschrieben.",
    ],
    backLabel: "Alle Spiele",
    howTitle: "So sprichst du mit ELIZA",
    how: [
      "ELIZA spielt eine Psychotherapeutin. Erzähl ihr, was dich beschäftigt, wie du dich fühlst oder was du erlebt hast.",
      "Schreib in ganzen Sätzen über dich selbst, zum Beispiel mit „Ich …“ oder „Meine …“. Sie antwortet meistens mit einer Gegenfrage.",
      "Zum Beenden schreib „Tschüß“.",
    ],
    tryTitle: "Probier zum Beispiel:",
    examples: ["Ich bin heute traurig.", "Meine Mutter versteht mich nicht.", "Ich erinnere mich an meinen Hund.", "Bist du ein Computer?"],
    terminalLabel: "Gespräch mit ELIZA",
    inputLabel: "Deine Nachricht an ELIZA",
    you: "DU",
    showRules: "Regeln anzeigen",
    hideRules: "Regeln ausblenden",
    dragHint: "Zum Verschieben ziehen",
    ended: "Sitzung beendet. Drücke Enter für eine neue Sitzung.",
    trace: {
      keyword: (k, r) => `Schlüsselwort „${k}“ (Rang ${r})`,
      decomp: (p) => `Muster      ${p}`,
      goto: (k) => `weiter bei  „${k}“`,
      reasmb: (t) => `Antwort     ${t}`,
      none: "kein passendes Muster → allgemeine Antwort",
      fromMemory: (t) => `kein Schlüsselwort → aus dem Gedächtnis: „${t}“`,
      remember: "für später gemerkt",
    },
    explainTitle: "Wie funktioniert ELIZA?",
    explain: [
      "Joseph Weizenbaum hat ELIZA zwischen 1964 und 1966 am MIT geschrieben. ELIZA hat nicht aus Beispieln gelernt, sondern sie folgt einem Skript aus Regeln. Das bekannteste Skript heißt DOCTOR: Darin spielt ELIZA eine Gesprächstherapeutin, die vor allem zurückfragt. So muss sie selbst nichts über die Welt wissen.",
      "Für jede Eingabe geht ELIZA dieselben Schritte durch. Mit „Regeln anzeigen“ unten siehst du ihr im großen Terminal dabei zu:",
    ],
    steps: [
      {
        title: "Schlüsselwort suchen",
        text: "ELIZA sucht in deinem Satz nach Wörtern aus ihrer Liste, etwa „ich“, „Mutter“ oder „Computer“. Jedes Schlüsselwort hat einen Rang. Das wichtigste gewinnt.",
      },
      {
        title: "Muster zerlegen",
        text: "Zu jedem Schlüsselwort gehören Muster wie „* ich bin *“. Das Sternchen steht für beliebige Wörter. Aus „Ich bin heute müde“ wird so (1) = „“ und (2) = „heute müde“.",
      },
      {
        title: "Antwort zusammensetzen",
        text: "ELIZA wählt eine passende Vorlage, etwa „Seit wann bist du (2)?“, und setzt die Wörter ein. Dabei tauscht sie „ich“ gegen „du“ und „mein“ gegen „dein“.",
      },
      {
        title: "Ausweichen",
        text: "Passt nichts, sagt sie etwas Allgemeines („Erzähl mir weiter.“) oder kommt auf etwas zurück, das du vorher gesagt hast. Das wirkt, als hätte sie zugehört.",
      },
    ],
  },
  en: {
    welcome: "Welcome to",
    intro: [
      "Eliza is a mock Rogerian psychotherapist.",
      "The original program was described by Joseph Weizenbaum in 1966.",
    ],
    backLabel: "All games",
    howTitle: "How to talk to ELIZA",
    how: [
      "ELIZA plays a psychotherapist. Tell her what's on your mind, how you feel or what happened to you.",
      "Write full sentences about yourself, for example starting with “I …” or “My …”. She usually answers with a question.",
      "To finish, type “bye”.",
    ],
    tryTitle: "Try for example:",
    examples: ["I am sad today.", "My mother doesn't understand me.", "I remember my dog.", "Are you a computer?"],
    terminalLabel: "Conversation with ELIZA",
    inputLabel: "Your message to ELIZA",
    you: "YOU",
    showRules: "Show rules",
    hideRules: "Hide rules",
    dragHint: "Drag to move",
    ended: "Session ended. Press Enter to start a new session.",
    trace: {
      keyword: (k, r) => `keyword "${k}" (rank ${r})`,
      decomp: (p) => `pattern   ${p}`,
      goto: (k) => `go to     "${k}"`,
      reasmb: (t) => `reply     ${t}`,
      none: "no pattern fits → generic reply",
      fromMemory: (t) => `no keyword → from memory: "${t}"`,
      remember: "remembered for later",
    },
    explainTitle: "How does ELIZA work?",
    explain: [
      "Joseph Weizenbaum wrote ELIZA at MIT between 1964 and 1966. ELIZA did not learn from examples, but follows a script of rules. The best-known script is called DOCTOR: in it, ELIZA plays a therapist who mostly asks questions back, so she never needs to know anything about the world.",
      "ELIZA goes through the same steps for every input. With “Show rules” below you can watch her do it in the big terminal:",
    ],
    steps: [
      {
        title: "Find a keyword",
        text: "ELIZA looks for words from her list in your sentence, such as “I”, “mother” or “computer”. Every keyword has a rank. The most important one wins.",
      },
      {
        title: "Take the sentence apart",
        text: "Each keyword comes with patterns like “* i am *”. The star stands for any words. “I am tired today” gives (1) = “” and (2) = “tired today”.",
      },
      {
        title: "Build the reply",
        text: "ELIZA picks a matching template, such as “How long have you been (2)?”, and fills in the words, swapping “I” for “you” and “my” for “your”.",
      },
      {
        title: "Dodge",
        text: "If nothing fits, she says something generic (“Please go on.”) or brings up something you said earlier. It feels as if she was listening.",
      },
    ],
  },
};
