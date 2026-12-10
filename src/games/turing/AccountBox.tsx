"use client";

import { useState, type FormEvent } from "react";
import { ApiFailure, api } from "./api";
import type { Texts } from "./translations";
import type { MeResponse } from "./types";

const focusRing = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange";

/** Score and login. Points collected before logging in are moved into the account. */
export function AccountBox({ t, me, onChange }: { t: Texts; me: MeResponse; onChange: () => Promise<unknown> }) {
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function send(body: Record<string, string>) {
    setBusy(true);
    setError(null);
    try {
      await api("account", "POST", body);
      setPassword("");
      await onChange();
    } catch (e) {
      setError(t.errors[e instanceof ApiFailure ? e.code : "network"]);
    }
    setBusy(false);
  }

  if (me.user) {
    return (
      <section className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 px-5 py-4 text-white">
        <div>
          <p className="text-sm text-white/60">{t.account.loggedInAs(me.user.username)}</p>
          <p className="font-display text-2xl font-bold">{t.account.score(me.user.score)}</p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => send({ action: "logout" })}
          className={`rounded text-sm text-white/60 underline hover:text-white ${focusRing}`}
        >
          {t.account.logout}
        </button>
      </section>
    );
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    void send({ action: mode, username, password });
  }

  const tab = (m: "login" | "signup", label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === m}
      onClick={() => {
        setMode(m);
        setError(null);
      }}
      className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold ${focusRing} ${
        mode === m ? "bg-white/10 text-white" : "text-white/50 hover:text-white"
      }`}
    >
      {label}
    </button>
  );

  return (
    <section className="rounded-2xl border border-white/10 p-5 text-white">
      {me.unsavedScore > 0 && <p className="font-display text-xl font-bold">{t.account.unsaved(me.unsavedScore)}</p>}
      <p className="text-sm text-white/70">{t.account.saveHint}</p>
      <div role="tablist" className="mt-4 flex gap-1 rounded-xl bg-white/5 p-1">
        {tab("signup", t.account.signup)}
        {tab("login", t.account.login)}
      </div>
      <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-sm text-white/70">
          {t.account.username}
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            autoCapitalize="off"
            spellCheck={false}
            maxLength={20}
            required
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-base text-white outline-none focus:border-purple"
          />
          {mode === "signup" && <span className="text-xs text-white/40">{t.account.usernameHint}</span>}
        </label>
        <label className="flex flex-col gap-1 text-sm text-white/70">
          {t.account.password}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            minLength={mode === "signup" ? 8 : undefined}
            required
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-base text-white outline-none focus:border-purple"
          />
          {mode === "signup" && <span className="text-xs text-white/40">{t.account.passwordHint}</span>}
        </label>
        {error && (
          <p role="alert" className="text-sm text-orange">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className={`rounded-xl bg-white/10 px-5 py-3 font-semibold text-white hover:bg-white/15 disabled:opacity-50 ${focusRing}`}
        >
          {mode === "signup" ? t.account.signup : t.account.login}
        </button>
      </form>
    </section>
  );
}
