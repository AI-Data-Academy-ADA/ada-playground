import { serveGame } from "@/games/data-center-tycoon/serveGame";

/** The game itself, shown in the frame on /games/data-center-tycoon. */
export function GET() {
  return serveGame("inline");
}
