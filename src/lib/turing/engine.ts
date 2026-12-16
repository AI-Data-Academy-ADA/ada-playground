import "server-only";
import { randomUUID } from "node:crypto";
import { RULES, type AbortReason, type ChatMessage, type Kind, type PlayView } from "@/games/turing/types";
import { generateGuess, generateReply, randomOpener, randomPersona, randomSystemPrompt, type Persona } from "./ai";
import * as db from "./db";
import type { SystemPrompt } from "./prompts";

/**
 * Matchmaking and running games, all in memory. Nothing of a chat is ever written to disk;
 * a game is forgotten a few minutes after it ended. A server restart ends all running games.
 *
 * Nothing runs on a timer: every request calls tick(), which moves the queue and the games on.
 * Players poll about once a second, so that is often enough.
 */

/** Share of games in a workshop that are meant to be against the AI. The others get a human if one is free in time. */
const AI_SHARE = Number(process.env.TURING_AI_SHARE ?? 0.5);
/** However a workshop's games went so far, each player has at least this chance of either kind. */
const MIN_CHANCE = 0.2;
/** How far each game the workshop is off the target share moves the chance. */
const CHANCE_PER_GAME = 0.15;
/** A searching player who has not polled for this long has closed the page. */
const STALE_MS = 8_000;
/** How long a finished game stays around so both players can see the result. */
const KEEP_FINISHED_MS = 10 * 60_000;
/** Lag allowed between the turn deadline the browser shows and the message arriving. */
const NETWORK_GRACE_MS = 1_500;
/** The AI's guess takes at least this long after the round ended, so the result takes as long as with a human. */
const AI_GUESS_MIN_MS = 3_000;
const AI_GUESS_MAX_MS = 12_000;
/** A player without unsaved points is forgotten after this long without a request. */
const FORGET_PLAYER_MS = 60 * 60_000;
/** Unsaved points are kept this long, so a player can still sign up to save them. */
const FORGET_UNSAVED_MS = 24 * 60 * 60_000;

type Seat = 0 | 1;

type Player = { lastSeen: number; userId: number | null; unsavedScore: number; unsavedGames: number };

type Ticket = { playerId: string; code: string | null; target: Kind; since: number; revealAt: number };

type SeatInfo = {
  /** null: the AI. */
  playerId: string | null;
  code: string | null;
  /** When this player started searching; shown until the game is revealed. */
  searchSince: number;
};

type Message = { id: number; seat: Seat; text: string; visibleAt: number };

type Game = {
  id: string;
  kind: Kind;
  seats: [SeatInfo, SeatInfo];
  persona: Persona | null;
  /** AI games: the system prompt the AI uses for the whole game. */
  systemPrompt: SystemPrompt | null;
  /** Until then both players still see "searching". */
  revealAt: number;
  startsAt: number;
  endsAt: number;
  status: "running" | "guessing" | "finished" | "aborted";
  turn: Seat;
  /** The writer may only send from this moment (an AI reply may still be "on its way"). */
  turnStartedAt: number;
  turnDeadline: number;
  messages: Message[];
  aiBusy: boolean;
  guesses: [Kind | null, Kind | null];
  guessDeadline: number;
  /** AI games: the AI's guess is not shown before this moment. */
  aiGuessAt: number;
  /** AI games: the model is still deciding on its guess. */
  aiGuessPending: boolean;
  abort: { reason: "timeout"; seat: Seat } | { reason: "connection" } | null;
  points: [{ correct: number; fooled: number }, { correct: number; fooled: number }];
  endedAt: number;
};

type State = {
  players: Map<string, Player>;
  tickets: Map<string, Ticket>;
  games: Map<string, Game>;
  /** The game each player is in (or last played). */
  playerGame: Map<string, string>;
};

const globalForEngine = globalThis as typeof globalThis & { __turingEngine?: State };
const state: State = (globalForEngine.__turingEngine ??= {
  players: new Map(),
  tickets: new Map(),
  games: new Map(),
  playerGame: new Map(),
});

const randomBetween = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));
const other = (seat: Seat): Seat => (seat === 0 ? 1 : 0);
const isAiSeat = (game: Game, seat: Seat) => game.seats[seat].playerId === null;

let lastCleanup = 0;
let lastPlayerSweep = 0;

/* ---------- Players and points ---------- */

/**
 * Records that a player is here and who they are logged in as. Called on every request, but only
 * updates players who already queued once: requests without a cookie get a fresh id each time, and
 * entries for them would pile up.
 */
export function touchPlayer(playerId: string, userId: number | null) {
  const player = state.players.get(playerId);
  if (!player) return;
  player.lastSeen = Date.now();
  player.userId = userId;
}

export const unsavedScore = (playerId: string) => state.players.get(playerId)?.unsavedScore ?? 0;

/** Hands over the points and games collected before logging in, so they can be saved in the account. */
export function takeUnsavedScore(playerId: string): { points: number; games: number } {
  const player = state.players.get(playerId);
  if (!player) return { points: 0, games: 0 };
  const taken = { points: player.unsavedScore, games: player.unsavedGames };
  player.unsavedScore = 0;
  player.unsavedGames = 0;
  return taken;
}

function credit(playerId: string, points: number) {
  const player = state.players.get(playerId);
  if (!player) return;
  if (player.userId !== null) db.addScore(player.userId, points, 1);
  else {
    player.unsavedScore += points;
    player.unsavedGames += 1;
  }
}

/* ---------- Matchmaking ---------- */

/** `replacing`: the game takes over from a human game that was already counted, so only the AI part is added. */
function createGame(kind: Kind, a: Ticket, b: Ticket | null, revealAt: number, replacing = false): Game {
  const startsAt = revealAt + RULES.countdownMs;
  const seatOf = (t: Ticket): SeatInfo => ({ playerId: t.playerId, code: t.code, searchSince: t.since });
  const seats: [SeatInfo, SeatInfo] = [
    seatOf(a),
    b ? seatOf(b) : { playerId: null, code: null, searchSince: 0 },
  ];
  const first: Seat = Math.random() < 0.5 ? 0 : 1;
  const persona = kind === "ai" ? randomPersona() : null;
  const game: Game = {
    id: randomUUID(),
    kind,
    seats,
    persona,
    systemPrompt: persona && randomSystemPrompt(persona),
    revealAt,
    startsAt,
    endsAt: startsAt + RULES.roundMs,
    status: "running",
    turn: first,
    turnStartedAt: startsAt,
    turnDeadline: startsAt + RULES.turnMs,
    messages: [],
    aiBusy: false,
    guesses: [null, null],
    guessDeadline: startsAt + RULES.roundMs + RULES.guessMs,
    aiGuessAt: 0,
    aiGuessPending: false,
    abort: null,
    points: [
      { correct: 0, fooled: 0 },
      { correct: 0, fooled: 0 },
    ],
    endedAt: 0,
  };
  state.games.set(game.id, game);
  for (const t of [a, b]) {
    if (!t) continue;
    state.tickets.delete(t.playerId);
    state.playerGame.set(t.playerId, game.id);
    if (!t.code) continue;
    if (!replacing) db.countCodeGame(t.code, kind === "ai");
    else if (kind === "ai") db.countCodeAiGame(t.code);
  }
  return game;
}

/**
 * Whether a code still has a game left. Games are only counted once matched (15–25 s after queueing),
 * so tickets still searching with the code count as reserved: otherwise a whole class clicking "play"
 * at once would all get past the limit.
 */
function codeHasRoom(code: string, playerId: string): boolean {
  const info = db.findCode(code);
  if (info?.maxGames == null) return true;
  let open = 0;
  for (const t of state.tickets.values()) if (t.code === code && t.playerId !== playerId) open++;
  return info.games + open < info.maxGames;
}

/**
 * The chance that the next player of a workshop is meant for the AI. It leans towards whichever kind
 * the workshop has had too few of, so its games stay close to AI_SHARE overall, but never leaves
 * [MIN_CHANCE, 1 - MIN_CHANCE], so a player can never be sure. Games count per player, and tickets
 * still searching count with the kind they were meant for.
 */
function aiChance(code: string | null, playerId: string): number {
  const clamp = (p: number) => Math.min(1 - MIN_CHANCE, Math.max(MIN_CHANCE, p));
  if (!code) return clamp(AI_SHARE);
  const info = db.findCode(code);
  let games = info?.games ?? 0;
  let aiGames = info?.aiGames ?? 0;
  for (const t of state.tickets.values()) {
    if (t.code !== code || t.playerId === playerId) continue;
    games++;
    if (t.target === "ai") aiGames++;
  }
  const missingAiGames = AI_SHARE * games - aiGames;
  return clamp(AI_SHARE + CHANCE_PER_GAME * missingAiGames);
}

/**
 * Puts a player into the queue. The coin decides now whether they should meet a human or the AI,
 * unless `target` is given (an admin joining a player who is waiting for a human).
 */
export function enqueue(playerId: string, userId: number | null, code: string | null, target?: Kind): "code-used-up" | null {
  tick();
  const current = currentGame(playerId);
  if (current && (current.status === "running" || current.status === "guessing")) return null; // already playing
  if (code && !codeHasRoom(code, playerId)) return "code-used-up";
  if (!state.players.has(playerId)) {
    state.players.set(playerId, { lastSeen: Date.now(), userId, unsavedScore: 0, unsavedGames: 0 });
  }
  state.playerGame.delete(playerId);
  const now = Date.now();
  state.tickets.set(playerId, {
    playerId,
    code,
    target: target ?? (Math.random() < aiChance(code, playerId) ? "ai" : "human"),
    since: now,
    revealAt: now + randomBetween(RULES.searchMinMs, RULES.searchMaxMs),
  });
  return null;
}

/** Players meant for a human who are still without an opponent, oldest first. */
const waitingTickets = (now: number) =>
  [...state.tickets.values()].filter((t) => t.target === "human" && now < t.revealAt).sort((a, b) => a.since - b.since);

/**
 * Since when another player has been searching for a human without finding one; null when nobody is.
 * Also null while `playerId` is searching or playing themselves (maybe in another tab).
 */
export function waitingForHuman(playerId: string): number | null {
  tick();
  const status = currentGame(playerId)?.status;
  if (state.tickets.has(playerId) || status === "running" || status === "guessing") return null;
  return waitingTickets(Date.now())[0]?.since ?? null;
}

function matchmake(now: number) {
  const isFresh = (id: string) => (state.players.get(id)?.lastSeen ?? 0) > now - STALE_MS;

  for (const ticket of state.tickets.values()) {
    if (!isFresh(ticket.playerId)) state.tickets.delete(ticket.playerId);
  }

  // Pair humans who are still searching, oldest first.
  const waiting = waitingTickets(now);
  for (let i = 0; i + 1 < waiting.length; i += 2) {
    const [a, b] = [waiting[i], waiting[i + 1]];
    createGame("human", a, b, Math.max(a.revealAt, b.revealAt));
  }

  // Everyone else gets the AI once their search time is up.
  for (const ticket of [...state.tickets.values()]) {
    if (now >= ticket.revealAt) createGame("ai", ticket, null, ticket.revealAt);
  }
}

/* ---------- Running games ---------- */

function abortGame(game: Game, abort: Game["abort"]) {
  game.status = "aborted";
  game.abort = abort;
  game.endedAt = Date.now();
  game.aiBusy = false;
}

function startGuessing(game: Game) {
  game.status = "guessing";
  game.aiBusy = false;
  // Messages still "on their way" when time ran out are dropped.
  game.messages = game.messages.filter((m) => m.visibleAt <= game.endsAt);
  game.aiGuessAt = game.endsAt + randomBetween(AI_GUESS_MIN_MS, AI_GUESS_MAX_MS);
  const aiSeat = ([0, 1] as Seat[]).find((s) => isAiSeat(game, s));
  if (aiSeat !== undefined) startAiGuess(game, aiSeat);
}

/** The AI reads the chat and guesses whether the player is a human or an AI. Without an answer it simply has no guess. */
function startAiGuess(game: Game, aiSeat: Seat) {
  game.aiGuessPending = true;
  generateGuess(game.messages.map((m) => ({ fromAi: m.seat === aiSeat, text: m.text })))
    .then(
      (kind) => {
        const code = game.seats[other(aiSeat)].code;
        if (code) db.countCodeAiMessage(code);
        if (game.status === "guessing") game.guesses[aiSeat] = kind;
      },
      (error: unknown) => console.error("[turing] AI guess failed:", error instanceof Error ? error.message : error),
    )
    .finally(() => {
      game.aiGuessPending = false;
    });
}

function finish(game: Game) {
  game.status = "finished";
  game.endedAt = Date.now();
  const opponentKind = (seat: Seat): Kind => (isAiSeat(game, other(seat)) ? "ai" : "human");
  for (const seat of [0, 1] as Seat[]) {
    const playerId = game.seats[seat].playerId;
    if (!playerId) continue;
    const correct = game.guesses[seat] === opponentKind(seat) ? RULES.pointsCorrectGuess : 0;
    const fooled = game.guesses[other(seat)] === "ai" ? RULES.pointsFooled : 0;
    game.points[seat] = { correct, fooled };
    credit(playerId, correct + fooled);
  }
}

/** Starts the AI's next message. The reply shows up 1–8 seconds after it was generated. */
function startAiTurn(game: Game, aiSeat: Seat) {
  game.aiBusy = true;
  const turnStartedAt = game.turnStartedAt;
  const reply =
    game.messages.length === 0
      ? Promise.resolve(randomOpener())
      : generateReply(
          game.systemPrompt!,
          game.persona!,
          game.messages.map((m) => ({ fromAi: m.seat === aiSeat, text: m.text })),
        ).then((text) => {
          const code = game.seats[other(aiSeat)].code;
          if (code) db.countCodeAiMessage(code);
          return text;
        });

  reply.then(
    (text) => {
      // The game may have ended or moved on while the model was thinking.
      if (game.status !== "running" || game.turn !== aiSeat || game.turnStartedAt !== turnStartedAt) return;
      const now = Date.now();
      const visibleAt = Math.min(now + randomBetween(RULES.aiDelayMinMs, RULES.aiDelayMaxMs), game.turnDeadline - 500);
      pushMessage(game, aiSeat, text, Math.max(visibleAt, now));
      game.aiBusy = false;
    },
    (error: unknown) => {
      console.error("[turing] AI reply failed:", error instanceof Error ? error.message : error);
      if (game.status === "running") abortGame(game, { reason: "connection" });
    },
  );
}

function pushMessage(game: Game, seat: Seat, text: string, visibleAt: number) {
  game.messages.push({ id: game.messages.length + 1, seat, text, visibleAt });
  game.turn = other(seat);
  game.turnStartedAt = visibleAt;
  game.turnDeadline = visibleAt + RULES.turnMs;
}

function advance(game: Game, now: number) {
  if (game.status === "running") {
    // A player who closed the page while still "searching" is replaced by the AI for the other one.
    if (now < game.revealAt && game.kind === "human") {
      const gone = ([0, 1] as Seat[]).find(
        (s) => (state.players.get(game.seats[s].playerId!)?.lastSeen ?? 0) <= now - STALE_MS,
      );
      if (gone !== undefined) replaceWithAi(game, gone);
      return;
    }
    if (now >= game.endsAt) {
      startGuessing(game);
    } else if (now >= game.startsAt) {
      if (isAiSeat(game, game.turn)) {
        if (now > game.turnDeadline) abortGame(game, { reason: "connection" });
        else if (!game.aiBusy && now >= game.turnStartedAt) startAiTurn(game, game.turn);
      } else if (now > game.turnDeadline + NETWORK_GRACE_MS) {
        abortGame(game, { reason: "timeout", seat: game.turn });
      }
    }
  }
  if (game.status === "guessing") {
    const humansDone = ([0, 1] as Seat[]).every((s) => isAiSeat(game, s) || game.guesses[s] !== null);
    const aiDone = game.kind === "human" || (!game.aiGuessPending && now >= game.aiGuessAt);
    if ((humansDone && aiDone) || now >= game.guessDeadline) finish(game);
  }
}

/** The player in `seat` left before the game was revealed: the other one plays the AI instead. */
function replaceWithAi(game: Game, seat: Seat) {
  const staying = game.seats[other(seat)];
  const leaving = game.seats[seat].playerId!;
  state.games.delete(game.id);
  state.playerGame.delete(leaving);
  createGame(
    "ai",
    { playerId: staying.playerId!, code: staying.code, target: "human", since: staying.searchSince, revealAt: game.revealAt },
    null,
    game.revealAt,
    true,
  );
}

/** Moves matchmaking and all games on to the current time. */
export function tick() {
  const now = Date.now();
  matchmake(now);
  for (const game of [...state.games.values()]) {
    advance(game, now);
    if ((game.status === "finished" || game.status === "aborted") && now - game.endedAt > KEEP_FINISHED_MS) {
      state.games.delete(game.id);
      for (const seat of game.seats) {
        if (seat.playerId && state.playerGame.get(seat.playerId) === game.id) state.playerGame.delete(seat.playerId);
      }
    }
  }
  if (now - lastPlayerSweep > 60_000) {
    lastPlayerSweep = now;
    for (const [id, player] of state.players) {
      if (state.tickets.has(id) || state.playerGame.has(id)) continue;
      const idle = now - player.lastSeen;
      if (idle > (player.unsavedGames > 0 ? FORGET_UNSAVED_MS : FORGET_PLAYER_MS)) state.players.delete(id);
    }
  }
  if (now - lastCleanup > 60 * 60_000) {
    lastCleanup = now;
    db.cleanupExpired();
  }
}

/* ---------- Player actions ---------- */

function currentGame(playerId: string): Game | undefined {
  const id = state.playerGame.get(playerId);
  return id ? state.games.get(id) : undefined;
}

function seatOf(game: Game, playerId: string): Seat {
  return game.seats[0].playerId === playerId ? 0 : 1;
}

export type ActionError = "not-your-turn" | "bad-request";

export function sendMessage(playerId: string, raw: string): ActionError | null {
  tick();
  const game = currentGame(playerId);
  const text = raw.replace(/\s+/g, " ").trim();
  if (!game || game.status !== "running" || !text || text.length > RULES.maxMessageLength) return "bad-request";
  const seat = seatOf(game, playerId);
  const now = Date.now();
  if (now < game.startsAt || game.turn !== seat || now < game.turnStartedAt) return "not-your-turn";
  pushMessage(game, seat, text, now);
  if (isAiSeat(game, other(seat))) startAiTurn(game, other(seat));
  return null;
}

export function guess(playerId: string, kind: Kind): ActionError | null {
  tick();
  const game = currentGame(playerId);
  if (!game || game.status !== "guessing") return "bad-request";
  const seat = seatOf(game, playerId);
  if (game.guesses[seat] === null) game.guesses[seat] = kind;
  advance(game, Date.now());
  return null;
}

/** Cancels the search, leaves a game (which ends it for the other player) or dismisses a result. */
export function leave(playerId: string) {
  tick();
  state.tickets.delete(playerId);
  const game = currentGame(playerId);
  state.playerGame.delete(playerId);
  if (!game) return;
  const now = Date.now();
  if (game.status === "running") {
    if (now < game.revealAt && game.kind === "human") replaceWithAi(game, seatOf(game, playerId));
    else abortGame(game, { reason: "connection" });
  }
}

/* ---------- What a player sees ---------- */

export function view(playerId: string): PlayView {
  const ticket = state.tickets.get(playerId);
  if (ticket) return { phase: "searching", since: ticket.since };

  const game = currentGame(playerId);
  if (!game) return { phase: "idle" };

  const now = Date.now();
  const seat = seatOf(game, playerId);
  const messages: ChatMessage[] = game.messages
    .filter((m) => m.visibleAt <= now)
    .map((m) => ({ id: m.id, mine: m.seat === seat, text: m.text }));

  switch (game.status) {
    case "running":
      if (now < game.revealAt) return { phase: "searching", since: game.seats[seat].searchSince };
      if (now < game.startsAt) return { phase: "countdown", startsAt: game.startsAt };
      const myTurn = game.turn === seat && now >= game.turnStartedAt;
      return {
        phase: "chat",
        endsAt: game.endsAt,
        myTurn,
        // Only your own turn has a visible deadline: the opponent's would look different for the AI.
        turnDeadline: myTurn ? game.turnDeadline : 0,
        messages,
      };
    case "guessing":
      return { phase: "guessing", guessDeadline: game.guessDeadline, myGuess: game.guesses[seat], messages };
    case "finished": {
      const opponent: Kind = isAiSeat(game, other(seat)) ? "ai" : "human";
      return {
        phase: "result",
        messages,
        result: {
          opponent,
          myGuess: game.guesses[seat],
          opponentGuess: game.guesses[other(seat)],
          points: game.points[seat],
        },
      };
    }
    case "aborted": {
      const reason: AbortReason =
        game.abort?.reason === "timeout" ? (game.abort.seat === seat ? "you-timeout" : "they-timeout") : "connection";
      return { phase: "aborted", reason };
    }
  }
}
