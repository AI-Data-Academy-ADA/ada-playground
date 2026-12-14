import { readFileSync } from "node:fs";
import path from "node:path";
import { GAME_FILE_NAME } from "./gameFile";

/**
 * Serves the colleague's stand-alone game file (Game.html) unchanged: in the page's frame (inline) or as a download.
 * The route handlers that call this read no request data, so they are prerendered at build time and
 * the file ends up in the build output.
 */
export function serveGame(disposition: "inline" | "attachment") {
  const html = readFileSync(path.join(process.cwd(), "src/games/data-center-tycoon/Game.html"));
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `${disposition}; filename="${GAME_FILE_NAME}"`,
    },
  });
}
