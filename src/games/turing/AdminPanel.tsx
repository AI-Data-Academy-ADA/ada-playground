"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { GameHeader } from "@/components/GameHeader";
import { toLocale, type Locale } from "@/lib/i18n";
import { ApiFailure, api } from "./api";
import { TURING_TEXTS } from "./translations";
import type { CodeInfo } from "./types";

const ADMIN_TEXTS = {
  de: {
    title: "Workshop-Codes",
    description: "Codes für „Mensch oder Maschine?“ erstellen und sperren.",
    login: "Anmelden",
    password: "Admin-Passwort",
    create: "Neuer Code",
    label: "Name des Workshops",
    labelPlaceholder: "z. B. Gymnasium Musterstadt, 7b",
    validUntil: "Gültig bis",
    maxGames: "Höchstens so viele Spiele (optional)",
    submit: "Code erstellen",
    newCode: "Neuer Code:",
    codes: "Alle Codes",
    none: "Noch keine Codes.",
    games: "Spiele",
    aiGames: "davon KI",
    aiMessages: "KI-Nachrichten",
    revoke: "Sperren",
    revokeConfirm: (code: string) => `Code ${code} wirklich sperren? Wer ihn benutzt, kann danach nicht mehr spielen.`,
    status: { active: "aktiv", expired: "abgelaufen", revoked: "gesperrt" },
    toGame: "Zum Spiel",
  },
  en: {
    title: "Workshop codes",
    description: "Create and revoke codes for “Human or Machine?”.",
    login: "Log in",
    password: "Admin password",
    create: "New code",
    label: "Workshop name",
    labelPlaceholder: "e.g. Example School, class 7b",
    validUntil: "Valid until",
    maxGames: "Maximum number of games (optional)",
    submit: "Create code",
    newCode: "New code:",
    codes: "All codes",
    none: "No codes yet.",
    games: "Games",
    aiGames: "of which AI",
    aiMessages: "AI messages",
    revoke: "Revoke",
    revokeConfirm: (code: string) => `Really revoke ${code}? Players using it can no longer play.`,
    status: { active: "active", expired: "expired", revoked: "revoked" },
    toGame: "To the game",
  },
} satisfies Record<Locale, unknown>;

const focusRing = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange";
const input = "rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-base text-white outline-none focus:border-purple";

/** Today 23:59 in the browser's time zone, as a value for <input type="datetime-local">. */
function endOfToday(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T23:59`;
}

export function AdminPanel() {
  const locale = toLocale(useSearchParams().get("lang"));
  const a = ADMIN_TEXTS[locale];
  const t = TURING_TEXTS[locale];

  const [codes, setCodes] = useState<CodeInfo[] | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<string | null>(null);
  // When the list was loaded; decides which codes count as expired.
  const [loadedAt, setLoadedAt] = useState(0);

  const [password, setPassword] = useState("");
  const [label, setLabel] = useState("");
  const [validUntil, setValidUntil] = useState(endOfToday);
  const [maxGames, setMaxGames] = useState("");

  const fail = useCallback((e: unknown) => setError(t.errors[e instanceof ApiFailure ? e.code : "network"]), [t]);

  const load = useCallback(async () => {
    try {
      const data = await api<{ codes: CodeInfo[] }>("admin/codes");
      setCodes(data.codes);
      setLoadedAt(Date.now());
      setIsAdmin(true);
    } catch (e) {
      if (e instanceof ApiFailure && e.code === "not-admin") setIsAdmin(false);
      else fail(e);
    }
  }, [fail]);

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, [load]);

  async function login(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await api("access", "POST", { adminPassword: password });
      setPassword("");
      await load();
    } catch (err) {
      fail(err);
    }
  }

  async function create(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const { code } = await api<{ code: string }>("admin/codes", "POST", {
        label,
        expiresAt: new Date(validUntil).getTime(),
        maxGames: maxGames ? Number(maxGames) : null,
      });
      setCreated(code);
      setLabel("");
      await load();
    } catch (err) {
      fail(err);
    }
  }

  async function revoke(code: string) {
    if (!window.confirm(a.revokeConfirm(code))) return;
    try {
      await api("admin/codes", "DELETE", { code });
      await load();
    } catch (err) {
      fail(err);
    }
  }

  const status = (c: CodeInfo) => (c.revoked ? "revoked" : c.expiresAt <= loadedAt ? "expired" : "active");
  const date = (ms: number) =>
    new Date(ms).toLocaleString(locale === "de" ? "de-DE" : "en-GB", { dateStyle: "medium", timeStyle: "short" });

  return (
    <div className="tone-purple flex flex-1 flex-col text-white">
      <GameHeader locale={locale} title={a.title} description={a.description} />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-8">
        {error && (
          <p role="alert" className="text-sm text-orange">
            {error}
          </p>
        )}

        {isAdmin === false && (
          <form onSubmit={login} className="flex flex-col gap-3 rounded-2xl border border-white/10 p-6 sm:flex-row">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-label={a.password}
              placeholder={a.password}
              autoComplete="current-password"
              required
              className={`${input} flex-1`}
            />
            <button type="submit" className={`cta rounded-xl px-5 py-2.5 font-semibold ${focusRing}`}>
              {a.login}
            </button>
          </form>
        )}

        {isAdmin && (
          <>
            <form onSubmit={create} className="flex flex-col gap-4 rounded-2xl border border-white/10 p-6">
              <h2 className="font-display text-xl font-bold">{a.create}</h2>
              <label className="flex flex-col gap-1 text-sm text-white/70">
                {a.label}
                <input
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder={a.labelPlaceholder}
                  maxLength={80}
                  required
                  className={input}
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm text-white/70">
                  {a.validUntil}
                  <input
                    type="datetime-local"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                    required
                    className={`${input} [color-scheme:dark]`}
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm text-white/70">
                  {a.maxGames}
                  <input
                    type="number"
                    min={1}
                    value={maxGames}
                    onChange={(e) => setMaxGames(e.target.value)}
                    className={input}
                  />
                </label>
              </div>
              <button type="submit" className={`cta rounded-xl px-5 py-3 font-semibold ${focusRing}`}>
                {a.submit}
              </button>
              {created && (
                <p className="text-center" aria-live="polite">
                  <span className="text-white/70">{a.newCode}</span>{" "}
                  <span className="font-mono text-4xl font-bold tracking-[0.2em] text-purple select-all">{created}</span>
                </p>
              )}
            </form>

            <section>
              <h2 className="font-display text-xl font-bold">{a.codes}</h2>
              {codes && codes.length === 0 && <p className="mt-2 text-white/60">{a.none}</p>}
              <ul className="mt-3 flex flex-col gap-3">
                {codes?.map((c) => (
                  <li
                    key={c.code}
                    className={`flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-2xl border border-white/10 px-5 py-4 ${
                      status(c) === "active" ? "" : "opacity-60"
                    }`}
                  >
                    <div>
                      <p className="font-mono text-2xl font-bold tracking-[0.15em]">{c.code}</p>
                      <p className="text-sm text-white/70">{c.label}</p>
                      <p className="text-xs text-white/50">
                        {a.status[status(c)]} · {a.validUntil}: {date(c.expiresAt)}
                      </p>
                    </div>
                    <dl className="grid grid-cols-3 gap-4 text-center text-sm">
                      <div>
                        <dt className="text-white/50">{a.games}</dt>
                        <dd className="font-bold tabular-nums">
                          {c.games}
                          {c.maxGames ? ` / ${c.maxGames}` : ""}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-white/50">{a.aiGames}</dt>
                        <dd className="font-bold tabular-nums">{c.aiGames}</dd>
                      </div>
                      <div>
                        <dt className="text-white/50">{a.aiMessages}</dt>
                        <dd className="font-bold tabular-nums">{c.aiMessages}</dd>
                      </div>
                    </dl>
                    {status(c) === "active" && (
                      <button
                        type="button"
                        onClick={() => revoke(c.code)}
                        className={`rounded text-sm text-orange underline hover:text-white ${focusRing}`}
                      >
                        {a.revoke}
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
