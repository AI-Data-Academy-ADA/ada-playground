import type { Transition } from "motion/react";

/**
 * Card motion: no bounce and no long slow-down at the end. Each curve keeps its speed
 * until the very end, so cards stop sharply.
 */

/** Ease curve that speeds up and keeps going until it stops at the end. */
const SNAP = [0.5, 0, 0.85, 0.6] as const;

/** Drop-in: accelerates like a falling card and stops dead on the table. */
export const DROP: Transition = { type: "tween", ease: "easeIn", duration: 0.7 };

/** Turning a card over. */
export const FLIP: Transition = { type: "tween", ease: SNAP, duration: 0.45 };

/** Cards moving into their new pile when the sorting changes. */
export const MOVE: Transition = { type: "tween", ease: SNAP, duration: 0.45 };

/** Small reactions after the deal (hover lift, tilt changes). */
export const QUICK: Transition = { type: "tween", ease: "easeOut", duration: 0.15 };
