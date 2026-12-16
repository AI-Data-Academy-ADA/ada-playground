"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { GameHeader } from "@/components/GameHeader";
import { toLocale, withLocale, type Locale } from "@/lib/i18n";
import { ApiFailure, api } from "./api";
import { TURING_TEXTS } from "./translations";
import type { CodeInfo } from "./types";
import { setNotifySetting, useNotifyPermission, useNotifySetting } from "./waiting";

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
    validity: "Jeder Code gilt 7 Tage, außer du sperrst ihn vorher.",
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
    notifyTitle: "Benachrichtigung",
    notify: "Benachrichtige mich, wenn jemand einen Menschen als Gegenüber sucht",
    notifyHint: "Gilt nur für diesen Browser. Lass dafür „Mensch oder Maschine?“ in einem Tab offen. Während du selbst spielst, kommt keine Benachrichtigung.",
    notifyBlocked: "Dieser Browser blockiert Benachrichtigungen für diese Seite. Erlaube sie in den Website-Einstellungen, sonst siehst du den Hinweis nur im Spiel selbst.",
    notifyUnsupported: "Dieser Browser kann hier keine Benachrichtigungen anzeigen. Du siehst den Hinweis nur im Spiel selbst.",
    openGame: "Spiel öffnen",
    toGame: "Zurück zur Code-Eingabe",
    logout: "Abmelden",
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
    validity: "Each code is valid for 7 days unless you revoke it earlier.",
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
    notifyTitle: "Notification",
    notify: "Notify me when someone is looking for a human opponent",
    notifyHint: "Applies to this browser only. Keep “Human or Machine?” open in a tab. You are not notified while you are playing yourself.",
    notifyBlocked: "This browser blocks notifications for this site. Allow them in the site settings, otherwise you only see the notice in the game itself.",
    notifyUnsupported: "This browser can't show notifications here. You only see the notice in the game itself.",
    openGame: "Open the game",
    toGame: "Back to entering a code",
    logout: "Log out",
  },
} satisfies Record<Locale, unknown>;

const focusRing = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange";
const input = "rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-base text-white outline-none focus:border-purple";

/** ABCDEFGH → ABCD-EFGH, easier to read off a projector. Players may type it with or without the dash. */
const formatCode = (code: string) => code.replace(/^(.{4})(?=.)/, "$1-");

export function AdminPanel() {
  const locale = toLocale(useSearchParams().get("lang"));
  const a = ADMIN_TEXTS[locale];
  const t = TURING_TEXTS[locale];

  const notify = useNotifySetting();
  const permission = useNotifyPermission();

  const [codes, setCodes] = useState<CodeInfo[] | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<string | null>(null);
  // When the list was loaded; decides which codes count as expired.
  const [loadedAt, setLoadedAt] = useState(0);

  const [password, setPassword] = useState("");
  const [label, setLabel] = useState("");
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

  async function logout() {
    setError(null);
    try {
      await api("access", "DELETE");
      setCodes(null);
      setCreated(null);
      setIsAdmin(false);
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
          <Link
            href={withLocale("/games/turing", locale)}
            className={`self-start rounded-xl bg-white/5 px-4 py-2 text-sm font-semibold text-white/85 hover:bg-white/10 ${focusRing}`}
          >
            {a.toGame}
          </Link>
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
            <div className="flex justify-end">
              <button
                type="button"
                onClick={logout}
                className={`rounded-xl bg-white/5 px-4 py-2 text-sm font-semibold text-white/85 hover:bg-white/10 ${focusRing}`}
              >
                {a.logout}
              </button>
            </div>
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
              <p className="text-sm text-white/60">{a.validity}</p>
              <button type="submit" className={`cta rounded-xl px-5 py-3 font-semibold ${focusRing}`}>
                {a.submit}
              </button>
              {created && (
                <p className="text-center" aria-live="polite">
                  <span className="text-white/70">{a.newCode}</span>{" "}
                  <span className="font-mono text-4xl font-bold tracking-[0.2em] text-purple select-all">{formatCode(created)}</span>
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
                      <p className="font-mono text-2xl font-bold tracking-[0.15em]">{formatCode(c.code)}</p>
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

            <section className="flex flex-col gap-3 rounded-2xl border border-white/10 p-6">
              <h2 className="font-display text-xl font-bold">{a.notifyTitle}</h2>
              <label className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={notify}
                  onChange={(e) => void setNotifySetting(e.target.checked)}
                  className={`mt-0.5 size-5 shrink-0 accent-purple ${focusRing}`}
                />
                {a.notify}
              </label>
              <p className="text-sm text-white/60">{a.notifyHint}</p>
              {notify && (permission === "denied" || permission === "unsupported") && (
                <p role="alert" className="text-sm text-orange">
                  {permission === "denied" ? a.notifyBlocked : a.notifyUnsupported}
                </p>
              )}
              <Link
                href={withLocale("/games/turing", locale)}
                target="_blank"
                className={`self-start rounded text-sm text-white/70 underline hover:text-white ${focusRing}`}
              >
                {a.openGame}
              </Link>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
