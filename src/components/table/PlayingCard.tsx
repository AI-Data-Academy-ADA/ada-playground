"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Camera,
  Cpu,
  Gamepad2,
  Hand,
  Image as ImageIcon,
  Lock,
  MessagesSquare,
  Monitor,
  Move3d,
  Rotate3d,
  RotateCcw,
  Type,
  WandSparkles,
  Webcam,
  type LucideIcon,
} from "lucide-react";
import {
  DATA_INPUTS,
  HARDWARE,
  ML_TYPES,
  type DataInput,
  type GameCard,
  type Hardware,
  type IconName,
} from "@/content/cards";
import { UI, withLocale, type Locale } from "@/lib/i18n";
import { DROP, FLIP, QUICK } from "@/lib/motion";

/** Front-side symbols. Replace these with custom artwork later. */
const ICONS: Record<IconName, LucideIcon> = {
  rps: Hand,
  eliza: MessagesSquare,
  turing: Bot,
  image: Camera,
  spell: WandSparkles,
  orientation: Rotate3d,
};

const HARDWARE_ICONS: Record<Hardware, LucideIcon> = {
  none: Monitor,
  webcam: Webcam,
  sensebox: Cpu,
};

const DATA_ICONS: Record<DataInput, LucideIcon> = {
  text: Type,
  image: ImageIcon,
  motion: Move3d,
  "game-moves": Gamepad2,
};

/** Deterministic pseudo-random number in [-1, 1] from a string, so tilts are stable. */
function seeded(id: string, salt = 0) {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return ((h >>> 0) % 2001) / 1000 - 1;
}

type Props = {
  card: GameCard;
  locale: Locale;
  /** Position in the deal order, used for the staggered drop-in. */
  index: number;
  /** True once the initial deal has happened; regrouping must not replay the drop. */
  dealt: boolean;
  /** 1 = full size (280px). Smaller cards scale as a whole so the back stays legible. */
  scale?: number;
  flipped: boolean;
  onFlip: () => void;
};

const SIZE = 280;

export function PlayingCard({ card, locale, index, dealt, scale = 1, flipped, onFlip }: Props) {
  const reduceMotion = useReducedMotion();
  const tilt = seeded(card.id) * 2.5; // resting tilt, ±2.5°
  const { accent } = ML_TYPES[card.mlType];
  const Icon = ICONS[card.icon];

  const initial = dealt
    ? false
    : reduceMotion
      ? { opacity: 0 }
      : { y: "-110vh", x: seeded(card.id, 1) * 120, rotate: seeded(card.id, 2) * 30 };

  return (
    <div style={{ width: SIZE * scale, height: SIZE * scale }}>
      <div
        className={`tone-${accent} origin-top-left [perspective:1400px]`}
        style={{ width: SIZE, height: SIZE, transform: scale === 1 ? undefined : `scale(${scale})` }}
      >
        {/* Drop-in, resting tilt and hover lift */}
        <motion.div
          className="h-full w-full"
          initial={initial}
          animate={{ y: 0, x: 0, rotate: flipped ? 0 : tilt, opacity: 1 }}
          whileHover={flipped ? undefined : { y: -10, rotate: 0, scale: 1.04 }}
          transition={dealt ? QUICK : { ...DROP, delay: 0.25 + index * 0.13 }}
        >
          {/* Flip */}
          <motion.div
            className="relative h-full w-full [transform-style:preserve-3d]"
            initial={false}
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={reduceMotion ? { duration: 0 } : FLIP}
          >
            {/* Front: only the symbol */}
            <button
              type="button"
              onClick={onFlip}
              inert={flipped}
              aria-label={`${card.title[locale]} – ${UI.showDetails[locale]}`}
              className="card-face absolute inset-0 cursor-pointer rounded-3xl [backface-visibility:hidden] focus-visible:ring-4 focus-visible:ring-orange focus-visible:outline-none"
            >
              <Frame>
                <Icon className="size-28 text-(--accent)" strokeWidth={1.4} aria-hidden />
              </Frame>
            </button>

            {/* Back: details and call to action. Clicking anywhere but the button flips it back. */}
            <div
              inert={!flipped}
              onClick={onFlip}
              className="card-face absolute inset-0 cursor-pointer rounded-3xl [backface-visibility:hidden] [transform:rotateY(180deg)]"
            >
              <Frame>
                <CardBack card={card} locale={locale} onFlip={onFlip} />
              </Frame>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

/** White card with a coloured outline inset from the edge. */
function Frame({ children }: { children: React.ReactNode }) {
  return (
    <span className="absolute inset-2.5 flex items-center justify-center rounded-[18px] border-[3px] border-(--accent)">
      {children}
    </span>
  );
}

function CardBack({ card, locale, onFlip }: { card: GameCard; locale: Locale; onFlip: () => void }) {
  const HwIcon = HARDWARE_ICONS[card.hardware];
  const DataIcon = DATA_ICONS[card.dataInput];
  const available = card.href !== null;
  const external = available && /^https?:\/\//.test(card.href!);

  const ctaClass =
    "flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl text-[0.95rem] font-semibold transition";
  const stop = (e: React.MouseEvent) => e.stopPropagation();

  return (
    <div className="flex h-full w-full flex-col p-3.5 text-left">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-[1.15rem] leading-tight font-bold text-ink">{card.title[locale]}</h3>
          <p className="mt-0.5 text-[0.64rem] font-semibold tracking-wide text-(--accent-text) uppercase">
            {card.topic[locale]}
          </p>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onFlip();
          }}
          aria-label={UI.flipBack[locale]}
          title={UI.flipBack[locale]}
          className="grid size-7 shrink-0 place-items-center rounded-full bg-ink/6 text-ink/60 hover:bg-ink/10"
        >
          <RotateCcw className="size-3.5" />
        </button>
      </div>

      <p className="mt-1.5 mb-2 line-clamp-3 min-h-0 text-[0.78rem] leading-snug text-ink/70">{card.blurb[locale]}</p>

      <div className="mt-auto flex flex-nowrap gap-1 pb-2.5 text-[0.66rem] whitespace-nowrap text-ink/75">
        <Chip title={UI.hardware[locale]}>
          <HwIcon className="size-3" /> {HARDWARE[card.hardware].label[locale]}
        </Chip>
        <Chip title={UI.data[locale]}>
          <DataIcon className="size-3" /> {DATA_INPUTS[card.dataInput].label[locale]}
        </Chip>
        {card.requiresCode && (
          <Chip title={UI.code[locale]}>
            <Lock className="size-3" /> {UI.codeShort[locale]}
          </Chip>
        )}
      </div>

      {!available ? (
        <span
          onClick={stop}
          aria-disabled="true"
          className={`${ctaClass} cursor-not-allowed bg-ink/8 text-ink/45`}
        >
          {UI.soonLong[locale]}
        </span>
      ) : external ? (
        <a href={card.href!} target="_blank" rel="noopener noreferrer" onClick={stop} className={`${ctaClass} cta`}>
          {UI.openSite[locale]} <ArrowUpRight className="size-4" />
        </a>
      ) : (
        <Link href={withLocale(card.href!, locale)} onClick={stop} className={`${ctaClass} cta`}>
          {UI.startGame[locale]} <ArrowRight className="size-4" />
        </Link>
      )}
    </div>
  );
}

function Chip({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <span title={title} className="flex items-center gap-1 rounded-full bg-ink/5 px-1.5 py-0.5">
      {children}
    </span>
  );
}
