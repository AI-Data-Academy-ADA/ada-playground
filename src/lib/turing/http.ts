import "server-only";
import type { ErrorCode } from "@/games/turing/types";

/** JSON error response with one of the codes the client knows. */
export const fail = (error: ErrorCode, status = 400) => Response.json({ error }, { status });

/**
 * Reads a JSON body. Only `application/json` is accepted: other sites cannot send that
 * cross-origin without a preflight, which protects the cookie-based actions from CSRF.
 */
export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  // Compare the MIME type exactly: `text/plain; x=application/json` is still a "simple"
  // request that browsers send cross-origin without a preflight.
  const mime = request.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if (mime !== "application/json") return null;
  try {
    const body: unknown = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const str = (v: unknown): string => (typeof v === "string" ? v : "");
