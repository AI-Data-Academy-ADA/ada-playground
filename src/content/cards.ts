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
  | "eliza"
  | "turing"
  | "image"
  | "spell"
  | "orientation";

export type GameCard = {
  id: string;
  title: Localized;
  topic: Localized; // short ML topic shown on the card face
  blurb: Localized; // one or two sentences
  icon: IconName;
  /** Internal route ("/games/rps"), external URL, or null = not available yet. */
  href: string | null;
  mlType: MlType;
  dataInput: DataInput;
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
      de: "Ein Agent lernt aus Belohnungen, deine Züge vorherzusagen.",
      en: "An agent learns from rewards to predict your next move.",
    },
    icon: "rps",
    href: "/games/rps",
    mlType: "reinforcement",
    dataInput: "game-moves",
    hardware: "none",
  },
  {
    id: "eliza",
    title: { de: "ELIZA", en: "ELIZA" },
    topic: { de: "Regelbasierter Chatbot", en: "Rule-based chatbot" },
    blurb: {
      de: "Chatte mit einem der ältesten Chatbots – ganz ohne Lernen, nur mit Regeln.",
      en: "Chat with one of the first chatbots – no learning, just rules.",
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
      de: "Chatte zwei Minuten lang – und rate, ob ein Mensch oder eine KI antwortet.",
      en: "Chat for two minutes – then guess whether a human or an AI replied.",
    },
    icon: "turing",
    href: null,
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
      de: "Schwinge die senseBox wie einen Zauberstab und bring ihr Zaubersprüche bei.",
      en: "Wave the senseBox like a wand and teach it your spells.",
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
      de: "Erkenne, wie die senseBox gerade liegt – wie ein Paket mit „This side up“.",
      en: "Detect how the senseBox is lying – like a parcel marked “This side up”.",
    },
    icon: "orientation",
    href: "https://blockly.sensebox.de/teachable/orientation",
    mlType: "supervised",
    dataInput: "motion",
    hardware: "sensebox",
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
  "game-moves": { label: { de: "Spielzüge", en: "Game moves" } },
};

export const HARDWARE: Record<Hardware, { label: Localized }> = {
  none: { label: { de: "Keine Hardware", en: "No hardware" } },
  webcam: { label: { de: "Webcam", en: "Webcam" } },
  sensebox: { label: { de: "senseBox MCU Eye", en: "senseBox MCU Eye" } },
};

export type GroupKey = "none" | "mlType" | "dataInput" | "hardware";

export const GROUPINGS: Record<
  Exclude<GroupKey, "none">,
  { label: Localized; values: Record<string, { label: Localized }> }
> = {
  mlType: { label: { de: "Lernart", en: "ML type" }, values: ML_TYPES },
  dataInput: { label: { de: "Daten", en: "Data input" }, values: DATA_INPUTS },
  hardware: { label: { de: "Hardware", en: "Hardware" }, values: HARDWARE },
};
