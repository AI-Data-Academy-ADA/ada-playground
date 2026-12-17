import type { Localized } from "@/lib/i18n";

/**
 * Card registry: the single source of truth for the card table.
 * Add a game by adding an entry here. Facet values must be keys of FACETS below.
 */

export type MlType = "rule-based" | "supervised" | "reinforcement" | "generative";
export type DataInput = "text" | "image" | "motion" | "game-moves";
export type Hardware = "none" | "webcam" | "sensebox";

export type IconName =
  | "rps"
  | "hexapawn"
  | "eliza"
  | "turing"
  | "image"
  | "spell"
  | "orientation"
  | "datacenter";

export type GameCard = {
  id: string;
  title: Localized;
  topic: Localized; // short ML topic shown on the card face
  blurb: Localized; // one or two sentences
  icon: IconName;
  /** Optional picture (path in /public) that fills the front of the card instead of the icon. */
  frontImage?: string;
  /** Internal route ("/games/rps"), external URL, or null = not available yet. */
  href: string | null;
  /** Omitted = none ("Keine"): the card is left out when grouping by this facet. */
  mlType?: MlType;
  /** Omitted = none ("Keine"): the card is left out when grouping by this facet. */
  dataInput?: DataInput;
  /** Minimum hardware needed to play. */
  hardware: Hardware;
  requiresCode?: boolean;
};

export const CARDS: GameCard[] = [
  {
    id: "rps",
    title: { de: "Schnick, Schnack, Schnuck", en: "Rock, Paper, Scissors" },
    topic: { de: "Bestärkendes Lernen", en: "Reinforcement learning" },
    blurb: {
      de: "Bringe einem Agenten bei wie man Schnick, Schnack, Schnuck gewinnt.",
      en: "Teach an agent how to win at rock paper scissors.",
    },
    icon: "rps",
    frontImage: "/cards/rps.png",
    href: "/games/rps",
    mlType: "reinforcement",
    dataInput: "game-moves",
    hardware: "none",
  },
  {
    id: "hexapawn",
    title: { de: "Bauernschach", en: "Hexapawn" },
    topic: { de: "Bestärkendes Lernen", en: "Reinforcement learning" },
    blurb: {
      de: "Spiele Bauernschach mit einem Agenten. Der Agent spielt zuerst zufällig, verbessert aber mit jedem verlorenen Spiel seine Strategie. Wie lange gewinnst du gegen den Agenten?",
      en: "Play hexapawn with an agent. The agent starts out playing randomly, but improves its strategy with every lost game. How long can you win against the agent?",
    },
    icon: "hexapawn",
    href: "/games/hexapawn",
    mlType: "reinforcement",
    dataInput: "game-moves",
    hardware: "none",
  },
  {
    id: "eliza",
    title: { de: "ELIZA", en: "ELIZA" },
    topic: { de: "Regelbasierter Chatbot", en: "Rule-based chatbot" },
    blurb: {
      de: "Chatte mit einem Chatbot, der bereits 1966 entwickelt wurde.",
      en: "Chat with a chatbot that was developed in 1966.",
    },
    icon: "eliza",
    href: "/games/eliza",
    mlType: "rule-based",
    dataInput: "text",
    hardware: "none",
  },
  {
    id: "turing",
    title: { de: "Mensch oder Maschine?", en: "Human or Machine?" },
    topic: { de: "Sprachmodelle & Turing-Test", en: "Language models & Turing test" },
    blurb: {
      de: "Chatte drei Minuten lang und rate dann, ob ein Mensch oder eine KI geantwortet hat.",
      en: "Chat for three minutes, then guess whether a human or an AI replied.",
    },
    icon: "turing",
    href: "/games/turing",
    mlType: "generative",
    dataInput: "text",
    hardware: "none",
    requiresCode: true,
  },
  {
    id: "image",
    title: { de: "Bilder", en: "Images" },
    topic: { de: "Überwachtes Lernen", en: "Supervised learning" },
    blurb: {
      de: "Trainiere ein Modell, das Bilder deiner Kamera klassifiziert.",
      en: "Train a model that classifies images from your camera.",
    },
    icon: "image",
    href: "https://blockly.sensebox.de/teachable/image",
    mlType: "supervised",
    dataInput: "image",
    hardware: "sensebox",
  },
  {
    id: "spell",
    title: { de: "Zaubersprüche", en: "Spells" },
    topic: { de: "Convolutional Neural Networks", en: "Convolutional neural networks" },
    blurb: {
      de: "Zaubere mit der senseBox MCU Eye.",
      en: "Cast spells with the senseBox MCU Eye.",
    },
    icon: "spell",
    href: "https://blockly.sensebox.de/teachable/spell",
    mlType: "supervised",
    dataInput: "motion",
    hardware: "sensebox",
  },
  {
    id: "orientation",
    title: { de: "Orientierungen", en: "Orientations" },
    topic: { de: "Entscheidungsbäume & Neuronale Netze", en: "Decision trees & neural networks" },
    blurb: {
      de: "Erkenne die Orientierung der senseBox MCU Eye.",
      en: "Detect the orientation of the senseBox MCU Eye.",
    },
    icon: "orientation",
    href: "https://blockly.sensebox.de/teachable/orientation",
    mlType: "supervised",
    dataInput: "motion",
    hardware: "sensebox",
  },
  {
    id: "data-center-tycoon",
    title: { de: "AI Data Center Tycoon", en: "AI Data Center Tycoon" },
    topic: { de: "Ressourcen von KI", en: "Resources of AI" },
    blurb: {
      de: "Baue dein eigenes KI-Rechenzentrum auf und behalte Strom, Wasser, Kühlung und CO₂ im Blick. Das Spiel kannst du auch herunterladen und offline spielen.",
      en: "Build your own AI data center and keep an eye on power, water, cooling and CO₂. You can also download the game to play offline. The game is in German.",
    },
    icon: "datacenter",
    frontImage: "/cards/data-center-tycoon.png",
    href: "/games/data-center-tycoon",
    hardware: "none",
  },
];

/* ---------- Facets (what the table can be grouped by) ---------- */

/** Each ML type gets one theme colour (see globals.css), used for the card's accent. */
export type Accent = "indigo" | "purple" | "orange" | "ink";

export const ML_TYPES: Record<MlType, { label: Localized; accent: Accent }> = {
  "rule-based": { label: { de: "Regelbasiert", en: "Rule-based" }, accent: "ink" },
  supervised: { label: { de: "Überwachtes Lernen", en: "Supervised learning" }, accent: "indigo" },
  reinforcement: { label: { de: "Bestärkendes Lernen", en: "Reinforcement learning" }, accent: "orange" },
  generative: { label: { de: "Generative KI", en: "Generative AI" }, accent: "purple" },
};

export const DATA_INPUTS: Record<DataInput, { label: Localized }> = {
  text: { label: { de: "Text", en: "Text" } },
  image: { label: { de: "Bilder", en: "Images" } },
  motion: { label: { de: "Bewegung", en: "Motion" } },
  "game-moves": { label: { de: "Spiel", en: "Game" } },
};

export const HARDWARE: Record<Hardware, { label: Localized }> = {
  none: { label: { de: "Keine zusätzliche Hardware", en: "No additional hardware" } },
  webcam: { label: { de: "Webcam", en: "Webcam" } },
  sensebox: { label: { de: "senseBox MCU Eye", en: "senseBox MCU Eye" } },
};

export type GroupKey = "none" | "mlType" | "dataInput" | "hardware";

export const GROUPINGS: Record<
  Exclude<GroupKey, "none">,
  { label: Localized; values: Record<string, { label: Localized }> }
> = {
  mlType: { label: { de: "Lernmethode", en: "ML type" }, values: ML_TYPES },
  dataInput: { label: { de: "Datentyp", en: "Datatype" }, values: DATA_INPUTS },
  hardware: { label: { de: "Hardware", en: "Hardware" }, values: HARDWARE },
};
