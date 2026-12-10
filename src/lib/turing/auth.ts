import "server-only";
import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies, headers } from "next/headers";
import type { Access } from "@/games/turing/types";
import * as db from "./db";

const scrypt = promisify(scryptCb) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;

/** Anonymous id of a browser. Used for matchmaking and for points before logging in. */
const PLAYER_COOKIE = "turing_player";
/** A redeemed workshop code or an admin login. */
const ACCESS_COOKIE = "turing_access";
/** A logged-in account. */
const SESSION_COOKIE = "turing_session";

const DAY = 24 * 60 * 60 * 1000;
const SESSION_MS = 90 * DAY;
const ADMIN_MS = 12 * 60 * 60 * 1000;

export const newToken = () => randomBytes(24).toString("base64url");
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

async function setCookie(name: string, value: string, expiresAt: number) {
  (await cookies()).set(name, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expiresAt),
  });
}

export type RequestContext = {
  playerId: string;
  access: Access;
  /** The workshop code the access comes from; null for admins. */
  code: string | null;
  accessLabel: string | null;
  user: db.UserRow | null;
};

/** Who is asking: reads (and if needed creates) the player cookie, the access grant and the login. */
export async function getContext(): Promise<RequestContext> {
  const jar = await cookies();

  let playerId = jar.get(PLAYER_COOKIE)?.value;
  if (!playerId || !/^[\w-]{20,64}$/.test(playerId)) {
    playerId = newToken();
    await setCookie(PLAYER_COOKIE, playerId, Date.now() + 365 * DAY);
  }

  let access: Access = "none";
  let code: string | null = null;
  let accessLabel: string | null = null;
  const accessToken = jar.get(ACCESS_COOKIE)?.value;
  const grant = accessToken ? db.findGrant(hashToken(accessToken)) : undefined;
  if (grant?.isAdmin) {
    access = "admin";
  } else if (grant?.code) {
    const info = db.findCode(grant.code);
    if (info && !info.revoked && info.expiresAt > Date.now()) {
      access = "code";
      code = info.code;
      accessLabel = info.label;
    }
  }

  const sessionToken = jar.get(SESSION_COOKIE)?.value;
  const user = (sessionToken && db.findSessionUser(hashToken(sessionToken))) || null;

  return { playerId, access, code, accessLabel, user };
}

/* ---------- Access ---------- */

export async function grantAccess(code: string | null, expiresAt: number) {
  const token = newToken();
  db.createGrant(hashToken(token), code, expiresAt);
  await setCookie(ACCESS_COOKIE, token, expiresAt);
}

export const grantAdmin = () => grantAccess(null, Date.now() + ADMIN_MS);

export async function revokeAccess() {
  const jar = await cookies();
  const token = jar.get(ACCESS_COOKIE)?.value;
  if (token) db.deleteGrant(hashToken(token));
  jar.delete(ACCESS_COOKIE);
}

/** Compares with ADMIN_PASSWORD in constant time. Without ADMIN_PASSWORD there is no admin access. */
export function isAdminPassword(password: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false;
  const a = createHash("sha256").update(password).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

/* ---------- Accounts ---------- */

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 32);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, saltHex, hashHex] = stored.split("$");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}

export async function startSession(userId: number) {
  const token = newToken();
  const expiresAt = Date.now() + SESSION_MS;
  db.createUserSession(hashToken(token), userId, expiresAt);
  await setCookie(SESSION_COOKIE, token, expiresAt);
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) db.deleteUserSession(hashToken(token));
  jar.delete(SESSION_COOKIE);
}

/* ---------- Brute-force protection ---------- */

const MAX_FAILURES = 10;
const FAILURE_WINDOW_MS = 10 * 60 * 1000;

const globalForLimits = globalThis as typeof globalThis & {
  __turingFailures?: Map<string, { count: number; resetAt: number }>;
};
const failures = (globalForLimits.__turingFailures ??= new Map());

async function clientKey(scope: string) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
  return `${scope}:${ip}`;
}

/** True when this client failed too often recently (codes, admin password, logins). */
export async function isLockedOut(scope: string): Promise<boolean> {
  const entry = failures.get(await clientKey(scope));
  return !!entry && entry.resetAt > Date.now() && entry.count >= MAX_FAILURES;
}

export async function recordFailure(scope: string) {
  const key = await clientKey(scope);
  const now = Date.now();
  const entry = failures.get(key);
  if (!entry || entry.resetAt <= now) failures.set(key, { count: 1, resetAt: now + FAILURE_WINDOW_MS });
  else entry.count++;
}
