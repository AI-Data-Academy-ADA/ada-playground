import { getContext } from "@/lib/turing/auth";
import { touchPlayer, unsavedScore } from "@/lib/turing/engine";
import type { MeResponse } from "@/games/turing/types";

/** Who am I: access, account and score. */
export async function GET() {
  const ctx = await getContext();
  touchPlayer(ctx.playerId, ctx.user?.id ?? null);
  const body: MeResponse = {
    now: Date.now(),
    access: ctx.access,
    accessLabel: ctx.accessLabel,
    user: ctx.user && { username: ctx.user.username, score: ctx.user.score, games: ctx.user.games },
    unsavedScore: unsavedScore(ctx.playerId),
  };
  return Response.json(body);
}
