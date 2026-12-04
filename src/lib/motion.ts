import type { Transition } from "motion/react";

/**
 * Card motion: no bounce, no slow start and no long slow-down at the end. Cards move at
 * constant speed from the first frame and stop sharply.
 */

/** Drop-in: flies onto the table and stops dead. */
export const DROP: Transition = { type: "tween", ease: "linear", duration: 0.38 };

/** Deal timing (seconds): pause before the first card, then the gap between cards. */
export const DEAL_DELAY = 0.08;
/** Wide screens: all cards come from the top centre, one after another, and fan out. */
export const DEAL_STAGGER = 0.06;
/** Narrow screens: cards fly in from the left side, each at its own height, nearly in parallel. */
export const DEAL_STAGGER_NARROW = 0.025;
/** Viewport width (px) from which the wide-screen deal is used. */
export const DEAL_WIDE_FROM = 768;

/** Turning a card over. */
export const FLIP: Transition = { type: "tween", ease: "linear", duration: 0.35 };

/** Cards moving into their new pile when the sorting changes. */
export const MOVE: Transition = { type: "tween", ease: "linear", duration: 0.35 };

/** Small reactions after the deal (hover lift, tilt changes). */
export const QUICK: Transition = { type: "tween", ease: "linear", duration: 0.12 };
