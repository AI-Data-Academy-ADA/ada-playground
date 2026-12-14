import type { ErrorCode } from "./types";

/** An API call failed; `code` is one of the server's error codes or "network". */
export class ApiFailure extends Error {
  constructor(public code: ErrorCode | "network") {
    super(code);
  }
}

/** Calls an API route of the Turing test with a JSON body and returns its JSON answer. */
export async function api<T>(path: string, method: "GET" | "POST" | "DELETE" = "GET", body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/turing/${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiFailure("network");
  }
  const data = (await res.json().catch(() => null)) as (T & { error?: ErrorCode }) | null;
  if (!res.ok || !data) throw new ApiFailure(data?.error ?? "network");
  return data;
}
