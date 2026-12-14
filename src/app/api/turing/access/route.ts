import { grantAccess, grantAdmin, isAdminPassword, isLockedOut, recordFailure, revokeAccess } from "@/lib/turing/auth";
import { findCode } from "@/lib/turing/db";
import { fail, readJson, str } from "@/lib/turing/http";

/** Redeems a workshop code ({ code }) or logs in as admin ({ adminPassword }). */
export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return fail("bad-request");

  if ("adminPassword" in body) {
    if (await isLockedOut("admin")) return fail("too-many-attempts", 429);
    if (!isAdminPassword(str(body.adminPassword))) {
      await recordFailure("admin");
      return fail("wrong-password", 401);
    }
    await grantAdmin();
    return Response.json({ ok: true });
  }

  if (await isLockedOut("code")) return fail("too-many-attempts", 429);
  const code = str(body.code).toUpperCase().replace(/[^A-Z0-9]/g, "");
  const info = code ? findCode(code) : undefined;
  if (!info || info.revoked || info.expiresAt <= Date.now()) {
    await recordFailure("code");
    return fail("invalid-code", 401);
  }
  await grantAccess(info.code, info.expiresAt);
  return Response.json({ ok: true });
}

/** Gives up the access (back to the code screen). */
export async function DELETE() {
  await revokeAccess();
  return Response.json({ ok: true });
}
