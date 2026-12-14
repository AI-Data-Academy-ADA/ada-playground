import { serveGame } from "@/games/data-center-tycoon/serveGame";

export function GET() {
  return serveGame("attachment");
}
