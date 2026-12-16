/**
 * Sends an empty message every few seconds. Browsers slow the timers of background tabs down to
 * once a minute, which would miss most searches (15–25 s); timers in a worker keep running.
 */
const TICK_MS = 3_000;

setInterval(() => self.postMessage(null), TICK_MS);

export {};
