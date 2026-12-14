import { randomInt } from "node:crypto";
import { getContext } from "@/lib/turing/auth";
import { insertCode, listCodes, revokeCode } from "@/lib/turing/db";
import { fail, readJson, str } from "@/lib/turing/http";

/** Letters and digits that cannot be mixed up when read aloud or off a projector (no 0/O, 1/I/L). */
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;
const CODE_VALID_MS = 7 * 24 * 60 * 60 * 1000;

const newCode = () => Array.from({ length: CODE_LENGTH }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

async function requireAdmin() {
  const ctx = await getContext();
  return ctx.access === "admin";
}

/** All workshop codes with their usage. */
export async function GET() {
  if (!(await requireAdmin())) return fail("not-admin", 403);
  return Response.json({ codes: listCodes() });
}

/** Creates a code, valid for 7 days unless revoked: { label, maxGames? }. */
export async function POST(request: Request) {
  if (!(await requireAdmin())) return fail("not-admin", 403);
  const body = await readJson(request);
  const label = str(body?.label).trim().slice(0, 80);
  const maxGames = body?.maxGames == null || body.maxGames === "" ? null : Number(body.maxGames);
  if (!label) return fail("bad-request");
  if (maxGames !== null && (!Number.isInteger(maxGames) || maxGames < 1)) return fail("bad-request");

  const expiresAt = Date.now() + CODE_VALID_MS;
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = newCode();
    if (insertCode(code, label, expiresAt, maxGames)) return Response.json({ code });
  }
  return fail("bad-request", 500);
}

/** Revokes a code: { code }. Players who redeemed it lose access on their next request. */
export async function DELETE(request: Request) {
  if (!(await requireAdmin())) return fail("not-admin", 403);
  const body = await readJson(request);
  const code = str(body?.code);
  if (!code) return fail("bad-request");
  revokeCode(code);
  return Response.json({ ok: true });
}
