import "server-only";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { CodeInfo } from "@/games/turing/types";

/**
 * SQLite database for the Turing test: workshop codes, accounts and scores.
 * Chats are never stored here; they only live in memory (engine.ts).
 *
 * The file lives in TURING_DB_PATH (default ./data/turing.db). In Docker, /app/data is a volume.
 */

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  score INTEGER NOT NULL DEFAULT 0,
  games INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS user_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS codes (
  code TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  max_games INTEGER,
  revoked INTEGER NOT NULL DEFAULT 0,
  games INTEGER NOT NULL DEFAULT 0,
  ai_games INTEGER NOT NULL DEFAULT 0,
  ai_messages INTEGER NOT NULL DEFAULT 0
);
-- A redeemed code or an admin login, stored in the browser as the turing_access cookie.
CREATE TABLE IF NOT EXISTS grants (
  token_hash TEXT PRIMARY KEY,
  code TEXT REFERENCES codes(code) ON DELETE CASCADE,
  is_admin INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL
);
`;

// One connection per process, also across hot reloads in development.
const globalForDb = globalThis as typeof globalThis & { __turingDb?: DatabaseSync };

function db(): DatabaseSync {
  if (!globalForDb.__turingDb) {
    const path = resolve(/*turbopackIgnore: true*/ process.env.TURING_DB_PATH ?? "data/turing.db");
    mkdirSync(dirname(path), { recursive: true });
    const conn = new DatabaseSync(path);
    conn.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
    conn.exec(SCHEMA);
    globalForDb.__turingDb = conn;
  }
  return globalForDb.__turingDb;
}

/* ---------- Users ---------- */

export type UserRow = { id: number; username: string; score: number; games: number };

export function createUser(username: string, passwordHash: string): UserRow | null {
  try {
    const row = db()
      .prepare("INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?) RETURNING id, username, score, games")
      .get(username, passwordHash, Date.now());
    return row as UserRow;
  } catch {
    return null; // username taken
  }
}

export function findUserForLogin(username: string): (UserRow & { password_hash: string }) | undefined {
  return db().prepare("SELECT id, username, score, games, password_hash FROM users WHERE username = ?").get(username) as
    | (UserRow & { password_hash: string })
    | undefined;
}

export function addScore(userId: number, points: number, games: number) {
  db().prepare("UPDATE users SET score = score + ?, games = games + ? WHERE id = ?").run(points, games, userId);
}

export function createUserSession(tokenHash: string, userId: number, expiresAt: number) {
  db().prepare("INSERT INTO user_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").run(tokenHash, userId, expiresAt);
}

export function findSessionUser(tokenHash: string): UserRow | undefined {
  return db()
    .prepare(
      `SELECT u.id, u.username, u.score, u.games FROM user_sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .get(tokenHash, Date.now()) as UserRow | undefined;
}

export function deleteUserSession(tokenHash: string) {
  db().prepare("DELETE FROM user_sessions WHERE token_hash = ?").run(tokenHash);
}

/* ---------- Workshop codes ---------- */

type CodeRow = {
  code: string;
  label: string;
  created_at: number;
  expires_at: number;
  max_games: number | null;
  revoked: number;
  games: number;
  ai_games: number;
  ai_messages: number;
};

const toCodeInfo = (r: CodeRow): CodeInfo => ({
  code: r.code,
  label: r.label,
  createdAt: r.created_at,
  expiresAt: r.expires_at,
  maxGames: r.max_games,
  revoked: r.revoked === 1,
  games: r.games,
  aiGames: r.ai_games,
  aiMessages: r.ai_messages,
});

export function insertCode(code: string, label: string, expiresAt: number, maxGames: number | null): boolean {
  try {
    db()
      .prepare("INSERT INTO codes (code, label, created_at, expires_at, max_games) VALUES (?, ?, ?, ?, ?)")
      .run(code, label, Date.now(), expiresAt, maxGames);
    return true;
  } catch {
    return false; // code exists
  }
}

export function listCodes(): CodeInfo[] {
  return (db().prepare("SELECT * FROM codes ORDER BY created_at DESC LIMIT 200").all() as CodeRow[]).map(toCodeInfo);
}

export function findCode(code: string): CodeInfo | undefined {
  const row = db().prepare("SELECT * FROM codes WHERE code = ?").get(code) as CodeRow | undefined;
  return row && toCodeInfo(row);
}

export function revokeCode(code: string) {
  db().prepare("UPDATE codes SET revoked = 1 WHERE code = ?").run(code);
}

export function countCodeGame(code: string, ai: boolean) {
  db()
    .prepare("UPDATE codes SET games = games + 1, ai_games = ai_games + ? WHERE code = ?")
    .run(ai ? 1 : 0, code);
}

/** A human game that turned into an AI game: it was already counted as a game, only the AI part is new. */
export function countCodeAiGame(code: string) {
  db().prepare("UPDATE codes SET ai_games = ai_games + 1 WHERE code = ?").run(code);
}

export function countCodeAiMessage(code: string) {
  db().prepare("UPDATE codes SET ai_messages = ai_messages + 1 WHERE code = ?").run(code);
}

/* ---------- Access grants ---------- */

export function createGrant(tokenHash: string, code: string | null, expiresAt: number) {
  db()
    .prepare("INSERT INTO grants (token_hash, code, is_admin, expires_at) VALUES (?, ?, ?, ?)")
    .run(tokenHash, code, code ? 0 : 1, expiresAt);
}

export function findGrant(tokenHash: string): { code: string | null; isAdmin: boolean } | undefined {
  const row = db()
    .prepare("SELECT code, is_admin FROM grants WHERE token_hash = ? AND expires_at > ?")
    .get(tokenHash, Date.now()) as { code: string | null; is_admin: number } | undefined;
  return row && { code: row.code, isAdmin: row.is_admin === 1 };
}

export function deleteGrant(tokenHash: string) {
  db().prepare("DELETE FROM grants WHERE token_hash = ?").run(tokenHash);
}

/** Removes expired sessions and grants. Cheap; called now and then. */
export function cleanupExpired() {
  const now = Date.now();
  db().prepare("DELETE FROM user_sessions WHERE expires_at <= ?").run(now);
  db().prepare("DELETE FROM grants WHERE expires_at <= ?").run(now);
}
