import { endSession, getContext, hashPassword, isLockedOut, recordFailure, startSession, verifyPassword } from "@/lib/turing/auth";
import { addScore, createUser, findUserForLogin } from "@/lib/turing/db";
import { takeUnsavedScore, touchPlayer } from "@/lib/turing/engine";
import { fail, readJson, str } from "@/lib/turing/http";

const USERNAME = /^[\p{L}\p{N}_.-]{3,20}$/u;

/**
 * { action: "signup" | "login", username, password } or { action: "logout" }.
 * Points collected before signing up or logging in are moved into the account.
 */
export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return fail("bad-request");
  const ctx = await getContext();

  if (body.action === "logout") {
    await endSession();
    touchPlayer(ctx.playerId, null);
    return Response.json({ ok: true });
  }

  const username = str(body.username).trim();
  const password = str(body.password);

  if (body.action === "signup") {
    // Accounts are only for workshop participants; without this anyone could create them in bulk.
    if (ctx.access === "none") return fail("no-access", 403);
    if (await isLockedOut("signup")) return fail("too-many-attempts", 429);
    if (!USERNAME.test(username)) return fail("invalid-username");
    if (password.length < 8 || password.length > 200) return fail("invalid-password");
    await recordFailure("signup");
    const user = createUser(username, await hashPassword(password));
    if (!user) return fail("username-taken", 409);
    return loggedIn(ctx.playerId, user.id);
  }

  if (body.action === "login") {
    if (await isLockedOut("login")) return fail("too-many-attempts", 429);
    const user = findUserForLogin(username);
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      await recordFailure("login");
      return fail("wrong-login", 401);
    }
    return loggedIn(ctx.playerId, user.id);
  }

  return fail("bad-request");
}

async function loggedIn(playerId: string, userId: number) {
  await startSession(userId);
  touchPlayer(playerId, userId);
  const { points, games } = takeUnsavedScore(playerId);
  if (games > 0) addScore(userId, points, games);
  return Response.json({ ok: true });
}
