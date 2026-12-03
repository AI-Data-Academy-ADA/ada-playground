import type { Transition } from "motion/react";

/**
 * Card motion: no bounce, no slow start and no long slow-down at the end. Cards move at
 * constant speed from the first frame and stop sharply.
 */

/** Drop-in: falls onto the table and stops dead. */
export const DROP: Transition = { type: "tween", ease: "linear", duration: 0.55 };

/** Turning a card over. */
export const FLIP: Transition = { type: "tween", ease: "linear", duration: 0.35 };

/** Cards moving into their new pile when the sorting changes. */
export const MOVE: Transition = { type: "tween", ease: "linear", duration: 0.35 };

/** Small reactions after the deal (hover lift, tilt changes). */
export const QUICK: Transition = { type: "tween", ease: "linear", duration: 0.12 };
