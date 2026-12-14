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

const MINUTE = 60 * 1000;

type Limit = { max: number; windowMs: number };
type Scope = "code" | "admin" | "login" | "signup";

/**
 * Failed attempts allowed per client IP. There is deliberately no limit across all clients: anyone
 * could use it up and lock everybody out.
 * - code: a whole class often shares one IP (school NAT), so typos must not lock it out. Guessing
 *   from many IPs is hopeless anyway (8-character codes from 31 characters, valid for 7 days).
 * - admin: one person, so its own, much stricter counter.
 * - signup: counts every attempt, not only failed ones, since each costs a scrypt hash and may add a
 *   user. Generous enough for a whole class registering behind one IP.
 */
const LIMITS: Record<Scope, Limit> = {
  code: { max: 50, windowMs: 10 * MINUTE },
  admin: { max: 5, windowMs: 15 * MINUTE },
  login: { max: 10, windowMs: 10 * MINUTE },
  signup: { max: 60, windowMs: 60 * MINUTE },
};

const globalForLimits = globalThis as typeof globalThis & {
  __turingFailures?: Map<string, { count: number; resetAt: number }>;
};
const failures = (globalForLimits.__turingFailures ??= new Map());

/**
 * The client IP as seen by the closest proxy. Clients can put anything into X-Forwarded-For, but the
 * reverse proxy appends the address it was connected from, so only the rightmost entry is trustworthy
 * (with exactly one proxy in front; without one, `next start` sets the header to the socket address
 * when the client did not send it). X-Real-IP is only a fallback: proxies that do not set it pass on
 * whatever the client sent.
 */
async function clientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",").map((part) => part.trim()).filter(Boolean);
  return forwarded?.at(-1) || h.get("x-real-ip")?.trim() || "unknown";
}

const failureKey = async (scope: Scope) => `${scope}:${await clientIp()}`;

/** True when this client failed too often recently in this scope. */
export async function isLockedOut(scope: Scope): Promise<boolean> {
  const entry = failures.get(await failureKey(scope));
  return !!entry && entry.resetAt > Date.now() && entry.count >= LIMITS[scope].max;
}

export async function recordFailure(scope: Scope) {
  const key = await failureKey(scope);
  const now = Date.now();
  const entry = failures.get(key);
  if (!entry || entry.resetAt <= now) failures.set(key, { count: 1, resetAt: now + LIMITS[scope].windowMs });
  else entry.count++;
  // Drop expired entries now and then so spoofed or one-off IPs do not pile up.
  if (failures.size > 10_000) for (const [key, entry] of failures) if (entry.resetAt <= now) failures.delete(key);
}
