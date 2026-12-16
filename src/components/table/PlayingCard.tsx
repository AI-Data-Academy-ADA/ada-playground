"use client";

import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  Camera,
  ChessPawn,
  Cpu,
  Gamepad2,
  Hand,
  Image as ImageIcon,
  Lock,
  Monitor,
  Move3d,
  Rotate3d,
  Server,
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
import { LOGO, terminalFont } from "@/games/eliza/terminal";
import { Pawn } from "@/games/hexapawn/Pawn";
import { UI, withLocale, type Locale } from "@/lib/i18n";
import { DEAL_DELAY, DEAL_STAGGER, DEAL_STAGGER_NARROW, DEAL_WIDE_FROM, DROP, FLIP, QUICK } from "@/lib/motion";

/** Front-side symbols: an icon, or a string to show as green terminal ASCII art instead. */
const ICONS: Record<IconName, LucideIcon | string> = {
  rps: Hand,
  hexapawn: ChessPawn,
  eliza: LOGO,
  turing: Bot,
  image: Camera,
  spell: WandSparkles,
  orientation: Rotate3d,
  datacenter: Server,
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
  /**
   * 1 = full size (280px). Smaller cards scale as a whole so the back stays legible.
   * The table may shrink all cards further with the CSS variable --card-scale (per screen size).
   */
  scale?: number;
  flipped: boolean;
  onFlip: () => void;
};

const SIZE = 280;

export function PlayingCard({ card, locale, index, dealt, scale = 1, flipped, onFlip }: Props) {
  const reduceMotion = useReducedMotion();
  const tilt = seeded(card.id) * 2.5; // resting tilt, ±2.5°
  const accent = card.mlType ? ML_TYPES[card.mlType].accent : "ink";

  // Drop-in. The start point depends on where the card ends up on screen, so it is measured
  // before the first paint: wide screens deal every card from above the top centre (they
  // fan out), narrow screens fly each card in from the left at its own height.
  const slotRef = useRef<HTMLDivElement>(null);
  const dealX = useMotionValue(0);
  const dealY = useMotionValue(0);
  const dealRotate = useMotionValue(0);
  const dealOpacity = useMotionValue(dealt ? 1 : 0);

  useLayoutEffect(() => {
    if (dealt) return; // regrouping remounts cards; only the first mount is dealt
    const slot = slotRef.current!.getBoundingClientRect();
    const wide = window.innerWidth >= DEAL_WIDE_FROM;
    const delay = DEAL_DELAY + index * (wide ? DEAL_STAGGER : DEAL_STAGGER_NARROW);

    if (reduceMotion) {
      const fade = animate(dealOpacity, 1, { duration: 0.2, delay });
      return () => fade.stop();
    }

    const cx = slot.left + slot.width / 2;
    const cy = slot.top + slot.height / 2;
    let x: number, y: number, rotate: number;
    if (wide) {
      x = window.innerWidth / 2 - cx;
      y = -(cy + slot.height); // fully above the viewport
      rotate = Math.max(-25, Math.min(25, x / 20)) + seeded(card.id, 2) * 6;
    } else {
      x = -(slot.right + 24); // fully off the left edge
      y = 0;
      rotate = -6 + seeded(card.id, 2) * 4;
    }
    // The card is drawn inside a scaled box, so translate in unscaled units. The slot's
    // width gives the real scale, including the table's --card-scale.
    const drawnScale = slot.width / SIZE;
    dealX.set(x / drawnScale);
    dealY.set(y / drawnScale);
    dealRotate.set(rotate);
    dealOpacity.set(1);
    const runs = [
      animate(dealX, 0, { ...DROP, delay }),
      animate(dealY, 0, { ...DROP, delay }),
      animate(dealRotate, 0, { ...DROP, delay }),
    ];
    return () => runs.forEach((r) => r.stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, on the first mount only
  }, []);

  return (
    <div
      ref={slotRef}
      style={{
        width: `calc(${SIZE * scale}px * var(--card-scale, 1))`,
        height: `calc(${SIZE * scale}px * var(--card-scale, 1))`,
      }}
    >
      <div
        className={`tone-${accent} origin-top-left [perspective:1400px]`}
        style={{ width: SIZE, height: SIZE, transform: `scale(calc(${scale} * var(--card-scale, 1)))` }}
      >
        {/* Drop-in */}
        <motion.div
          className="h-full w-full"
          style={{ x: dealX, y: dealY, rotate: dealRotate, opacity: dealOpacity }}
        >
          {/* Resting tilt and hover lift */}
          <motion.div
            className="h-full w-full"
            initial={false}
            animate={{ rotate: flipped ? 0 : tilt }}
            whileHover={flipped ? undefined : { y: -10, rotate: 0, scale: 1.04 }}
            transition={QUICK}
          >
            {/* Flip */}
            <motion.div
              className="relative h-full w-full [transform-style:preserve-3d]"
              initial={false}
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={reduceMotion ? { duration: 0 } : FLIP}
            >
              {/* Front: only the symbol or picture */}
              <button
                type="button"
                onClick={onFlip}
                inert={flipped}
                aria-label={`${card.title[locale]} – ${UI.showDetails[locale]}`}
                className="card-face absolute inset-0 cursor-pointer rounded-3xl [backface-visibility:hidden] focus-visible:ring-4 focus-visible:ring-orange focus-visible:outline-none"
              >
                <CardFront card={card} locale={locale} />
              </button>

              {/* Back: details and call to action. Clicking anywhere but the button, or Escape, flips it back. */}
              <div
                inert={!flipped}
                onClick={onFlip}
                onKeyDown={(e) => e.key === "Escape" && onFlip()}
                className="card-face absolute inset-0 cursor-pointer rounded-3xl [backface-visibility:hidden] [transform:rotateY(180deg)]"
              >
                <Frame>
                  <CardBack card={card} locale={locale} />
                </Frame>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

/** Inset area on the white card: filled with the accent colour (front) or outlined in it (back). */
function FrontSymbol({ symbol: SymbolIcon }: { symbol: LucideIcon | string }) {
  if (typeof SymbolIcon === "string") {
    return (
      <span className={`${terminalFont.className} crt-logo text-left text-[15px] leading-[1.05] whitespace-pre`} aria-hidden>
        {SymbolIcon}
      </span>
    );
  }
  return <SymbolIcon className="size-28 text-white" strokeWidth={1.4} aria-hidden />;
}

function CardFront({ card, locale }: { card: GameCard; locale: Locale }) {
  // Pictures fill the whole inset area, so the accent colour is left out.
  const picture = card.frontImage ? (
    <FrontImage src={card.frontImage} />
  ) : card.icon === "hexapawn" ? (
    <FrontBoard />
  ) : card.icon === "turing" ? (
    <FrontChat locale={locale} />
  ) : null;
  if (picture) return <span className="absolute inset-2.5 overflow-hidden rounded-[18px]">{picture}</span>;
  return (
    <Frame filled>
      <FrontSymbol symbol={ICONS[card.icon]} />
    </Frame>
  );
}

/** Chat on the Turing card, alternating left and right. */
const FRONT_CHAT: Record<Locale, string[]> = {
  de: [
    "bist du ein bot",
    "ne, ich bin Schiller!",
    "na klar, dann sag mir mal ein Gedicht auf",
    "Freude schöner Götterfunken\nTochter aus Elysium\nWir betreten Feuertrunken",
  ],
  en: [
    "are you a bot",
    "no, I am shakespeare",
    "yeah sure, then recite a poem for me",
    "Shall I compare thee to a summers day? Thou art more lovely and more temperate: Rough winds do shake the darling buds of May",
  ],
};

/**
 * Turing's front: a chat styled like the one in the game. The last message runs off the
 * bottom edge: it is exactly as tall as its top padding and two and a half 22px lines.
 */
function FrontChat({ locale }: { locale: Locale }) {
  const messages = FRONT_CHAT[locale];
  return (
    <span className="flex size-full flex-col justify-end gap-2.5 bg-ink px-2.5 text-left text-[15px] leading-[22px] text-white" aria-hidden>
      {messages.map((text, i) => (
        <span
          key={text}
          className={`shrink-0 rounded-2xl px-3 ${
            // Fixed line breaks (the German poem) must never wrap on their own.
            text.includes("\n") ? "whitespace-pre" : i % 2 === 1 ? "max-w-[230px]" : "max-w-[80%]"
          } ${
            i % 2 === 1 ? "self-end bg-purple" : "self-start rounded-bl-sm bg-white/10"
          } ${i === messages.length - 1 ? "h-[65px] overflow-hidden rounded-b-none pt-2.5" : "py-2.5"} ${
            i === 1 ? "rounded-br-sm" : ""
          }`}
        >
          {text}
        </span>
      ))}
    </span>
  );
}

/** A hexapawn position after one move each, from the top-left square: White can capture. */
const FRONT_BOARD = "BB.W.B.WW";

/** Hexapawn's front: the 3x3 board in the middle of a game. */
function FrontBoard() {
  return (
    <span className="grid size-full grid-cols-3 grid-rows-3 bg-ink" aria-hidden>
      {[...FRONT_BOARD].map((cell, i) => (
        <span
          key={i}
          className={`flex min-h-0 items-center justify-center ${i % 2 === 1 ? "bg-white/15" : "bg-white/40"}`}
        >
          {cell !== "." && <Pawn side={cell as "W" | "B"} className="h-[70px]" />}
        </span>
      ))}
    </span>
  );
}

function Frame({ filled = false, children }: { filled?: boolean; children: React.ReactNode }) {
  return (
    <span
      className={`absolute inset-2.5 flex items-center justify-center rounded-[18px] ${
        filled ? "bg-(--accent)" : "border-[3px] border-(--accent)"
      }`}
    >
      {children}
    </span>
  );
}

/** Picture that fills the front's inset area; decorative, the button carries the label. */
function FrontImage({ src }: { src: string }) {
  return <Image src={src} alt="" fill sizes="280px" draggable={false} className="object-cover" />;
}

function CardBack({ card, locale }: { card: GameCard; locale: Locale }) {
  const HwIcon = HARDWARE_ICONS[card.hardware];
  const DataIcon = card.dataInput && DATA_ICONS[card.dataInput];
  const available = card.href !== null;
  const external = available && /^https?:\/\//.test(card.href!);

  const ctaClass =
    "flex h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl text-[0.95rem] font-semibold transition";
  const stop = (e: React.MouseEvent) => e.stopPropagation();

  return (
    <div className="flex h-full w-full flex-col p-3.5 text-left">
      <h3 className="font-display text-[1.15rem] leading-tight font-bold text-ink">{card.title[locale]}</h3>
      <p className="mt-0.5 text-[0.64rem] font-semibold tracking-wide text-(--accent-text) uppercase">
        {card.topic[locale]}
      </p>

      <p className="mt-1.5 mb-1.5 line-clamp-6 min-h-0 text-[0.72rem] leading-[1.3] text-ink/70">{card.blurb[locale]}</p>

      <div className="mt-auto flex flex-nowrap gap-1 pb-2.5 text-[0.66rem] whitespace-nowrap text-ink/75">
        <Chip title={UI.hardware[locale]}>
          <HwIcon className="size-3" /> {HARDWARE[card.hardware].label[locale]}
        </Chip>
        {card.dataInput && DataIcon && (
          <Chip title={UI.data[locale]}>
            <DataIcon className="size-3" /> {DATA_INPUTS[card.dataInput].label[locale]}
          </Chip>
        )}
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
