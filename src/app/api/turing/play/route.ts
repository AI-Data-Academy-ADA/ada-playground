import { getContext } from "@/lib/turing/auth";
import { enqueue, guess, leave, sendMessage, tick, touchPlayer, view } from "@/lib/turing/engine";
import { fail, readJson, str } from "@/lib/turing/http";
import type { PlayResponse } from "@/games/turing/types";

const state = (playerId: string) => Response.json({ now: Date.now(), view: view(playerId) } satisfies PlayResponse);

/** The player's current state. Polled about once a second while searching or playing. */
export async function GET() {
  const ctx = await getContext();
  touchPlayer(ctx.playerId, ctx.user?.id ?? null);
  tick();
  return state(ctx.playerId);
}

/**
 * { action: "queue" } starts searching (admins can add human: true to only look for a human), { action: "message", text }, { action: "guess", guess: "human" | "ai" },
 * { action: "leave" } cancels the search, leaves the game or dismisses the result.
 */
export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return fail("bad-request");
  const ctx = await getContext();
  touchPlayer(ctx.playerId, ctx.user?.id ?? null);

  switch (body.action) {
    case "queue": {
      if (ctx.access === "none") return fail("no-access", 403);
      const target = ctx.access === "admin" && body.human === true ? "human" : undefined;
      const error = enqueue(ctx.playerId, ctx.user?.id ?? null, ctx.code, target);
      if (error) return fail(error, 403);
      break;
    }
    case "message": {
      const error = sendMessage(ctx.playerId, str(body.text));
      if (error) return fail(error, 409);
      break;
    }
    case "guess": {
      if (body.guess !== "human" && body.guess !== "ai") return fail("bad-request");
      const error = guess(ctx.playerId, body.guess);
      if (error) return fail(error, 409);
      break;
    }
    case "leave":
      leave(ctx.playerId);
      break;
    default:
      return fail("bad-request");
  }
  return state(ctx.playerId);
}
