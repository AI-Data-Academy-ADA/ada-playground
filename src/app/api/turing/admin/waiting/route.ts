import { getContext } from "@/lib/turing/auth";
import { waitingForHuman } from "@/lib/turing/engine";
import { fail } from "@/lib/turing/http";
import type { WaitingResponse } from "@/games/turing/types";

/** Whether a player is searching for a human right now, for admins who want to be notified (waiting.ts). */
export async function GET() {
  const ctx = await getContext();
  if (ctx.access !== "admin") return fail("not-admin", 403);
  return Response.json({ since: waitingForHuman(ctx.playerId) } satisfies WaitingResponse);
}
