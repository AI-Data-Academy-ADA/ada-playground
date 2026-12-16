/**
 * Types shared by the Turing test API (src/app/api/turing/) and its client (src/games/turing/).
 * No server code here: the browser imports this file.
 */

export type Kind = "human" | "ai";

/** Timing and scoring rules. The server enforces them; the client uses them for the explanations. */
export const RULES = {
  /** Matchmaking always takes this long, so the wait does not tell whether a human or the AI was found. */
  searchMinMs: 15_000,
  searchMaxMs: 25_000,
  /** Big countdown with a short explanation after a match was found. */
  countdownMs: 5_000,
  roundMs: 3 * 60_000,
  /** Time to send a message once it is your turn. Too slow: the game is dropped. */
  turnMs: 25_000,
  guessMs: 30_000,
  /** The AI's reply shows up this long after it was generated. */
  aiDelayMinMs: 1_000,
  aiDelayMaxMs: 8_000,
  maxMessageLength: 200,
  pointsCorrectGuess: 1,
  /** For a player whose opponent (human or AI) guessed "AI". */
  pointsFooled: 1,
} as const;

export type ChatMessage = { id: number; mine: boolean; text: string };

export type AbortReason =
  /** You did not send a message in time. */
  | "you-timeout"
  /** Your opponent did not send a message in time. */
  | "they-timeout"
  /** Your opponent left or the connection broke. Deliberately the same for humans and the AI. */
  | "connection";

export type GameResult = {
  opponent: Kind;
  myGuess: Kind | null;
  /** What your opponent (human or AI) guessed about you. null: no guess. */
  opponentGuess: Kind | null;
  points: { correct: number; fooled: number };
};

export type PlayView =
  | { phase: "idle" }
  | { phase: "searching"; since: number }
  | { phase: "countdown"; startsAt: number }
  | { phase: "chat"; endsAt: number; myTurn: boolean; turnDeadline: number; messages: ChatMessage[] }
  | { phase: "guessing"; guessDeadline: number; myGuess: Kind | null; messages: ChatMessage[] }
  | { phase: "result"; result: GameResult; messages: ChatMessage[] }
  | { phase: "aborted"; reason: AbortReason };

export type Access = "none" | "code" | "admin";

export type MeResponse = {
  now: number;
  access: Access;
  /** The workshop's name when access comes from a code. */
  accessLabel: string | null;
  user: { username: string; score: number; games: number } | null;
  /** Points of a player who is not logged in. Kept in memory only, moved into the account on login. */
  unsavedScore: number;
};

export type PlayResponse = { now: number; view: PlayView };

/** For admins: since when a player has been searching for a human; null when nobody is. */
export type WaitingResponse = { since: number | null };

export type ApiError = { error: string };

/** Error codes the API returns; the client translates them. */
export type ErrorCode =
  | "bad-request"
  | "no-access"
  | "invalid-code"
  | "code-used-up"
  | "wrong-password"
  | "too-many-attempts"
  | "username-taken"
  | "invalid-username"
  | "invalid-password"
  | "wrong-login"
  | "not-your-turn"
  | "not-admin";

export type CodeInfo = {
  code: string;
  label: string;
  createdAt: number;
  expiresAt: number;
  maxGames: number | null;
  revoked: boolean;
  games: number;
  aiGames: number;
  aiMessages: number;
};
