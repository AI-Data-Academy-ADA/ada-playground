"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { CircleUser, LogIn, X } from "lucide-react";
import { ApiFailure, api } from "./api";
import type { Texts } from "./translations";
import type { MeResponse } from "./types";

const focusRing = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange";
const input = "rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-base text-white outline-none focus:border-purple";

/**
 * Account button for the game header: login icon (or user icon once logged in) with the points below.
 * Unsaved points of a logged-out player are marked red. Clicking opens the account dialog.
 */
export function AccountMenu({
  t,
  me,
  open,
  onOpenChange,
  onChange,
  onLeaveAccess,
}: {
  t: Texts;
  me: MeResponse;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Reloads `me` after logging in or out. */
  onChange: () => Promise<unknown>;
  /** Gives up the workshop code, back to the code screen. */
  onLeaveAccess: () => Promise<unknown>;
}) {
  const warningId = useId();
  const user = me.user;
  const points = user ? user.score : me.unsavedScore;
  const warn = !user && me.unsavedScore > 0;

  return (
    <>
      <div className="group relative">
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={`${user ? t.account.openAccount(user.username) : t.account.openLogin}, ${t.account.pointsShort(points)}`}
          aria-describedby={warn ? warningId : undefined}
          onClick={() => onOpenChange(true)}
          className={`flex flex-col items-center rounded-lg px-2 py-0.5 text-white/70 hover:bg-white/5 hover:text-white ${focusRing}`}
        >
          <span className="relative">
            {user ? <CircleUser className="size-6" aria-hidden /> : <LogIn className="size-6" aria-hidden />}
            {warn && (
              <span className="absolute -top-0.5 -right-1 size-3 rounded-full bg-red-500 ring-2 ring-ink" aria-hidden />
            )}
          </span>
          <span className={`text-xs font-semibold tabular-nums ${warn ? "text-red-400" : ""}`}>
            {t.account.pointsShort(points)}
          </span>
        </button>
        {warn && (
          <span
            id={warningId}
            role="tooltip"
            className="pointer-events-none absolute top-full right-0 z-10 mt-2 w-60 rounded-lg bg-white px-3 py-2 text-sm text-ink opacity-0 shadow-lg transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
          >
            {t.account.unsavedWarning}
          </span>
        )}
      </div>
      <AccountDialog
        t={t}
        me={me}
        open={open}
        onClose={() => onOpenChange(false)}
        onChange={onChange}
        onLeaveAccess={onLeaveAccess}
      />
    </>
  );
}

/** Modal over the page: login/signup when logged out, points, games and logout when logged in. */
function AccountDialog({
  t,
  me,
  open,
  onClose,
  onChange,
  onLeaveAccess,
}: {
  t: Texts;
  me: MeResponse;
  open: boolean;
  onClose: () => void;
  onChange: () => Promise<unknown>;
  onLeaveAccess: () => Promise<unknown>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // The native <dialog> handles focus, Escape and the backdrop; it only has to follow `open`.
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  /** Logs in, signs up or out; closes the dialog when that worked. Returns an error code otherwise. */
  async function send(body: Record<string, string>): Promise<string | null> {
    try {
      await api("account", "POST", body);
      await onChange();
      onClose();
      return null;
    } catch (e) {
      return t.errors[e instanceof ApiFailure ? e.code : "network"];
    }
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      // A click on the backdrop lands on the <dialog> itself, not on its content.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-2xl border border-white/10 bg-ink text-white shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      <div className="p-6">
        <div className="flex items-center justify-between gap-4">
          <h2 id={titleId} className="font-display text-xl font-bold">
            {t.account.dialogTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.account.close}
            className={`rounded-md p-1 text-white/60 hover:text-white ${focusRing}`}
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        {me.user ? (
          <Profile t={t} user={me.user} onLogout={() => send({ action: "logout" })} />
        ) : (
          <LoginForm t={t} unsavedScore={me.unsavedScore} onSubmit={send} />
        )}
        <div className="mt-6 border-t border-white/10 pt-4 text-center">
          <button
            type="button"
            onClick={onLeaveAccess}
            className={`rounded text-sm text-white/50 underline hover:text-white ${focusRing}`}
          >
            {t.account.leaveAccess}
          </button>
        </div>
      </div>
    </dialog>
  );
}

function Profile({
  t,
  user,
  onLogout,
}: {
  t: Texts;
  user: NonNullable<MeResponse["user"]>;
  onLogout: () => Promise<string | null>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <p className="mt-1 text-sm text-white/60">{t.account.loggedInAs(user.username)}</p>
      <dl className="mt-5 grid grid-cols-2 gap-3 text-center">
        <div className="rounded-xl bg-white/5 py-4">
          <dt className="text-sm text-white/60">{t.account.points}</dt>
          <dd className="font-display text-3xl font-bold text-purple tabular-nums">{user.score}</dd>
        </div>
        <div className="rounded-xl bg-white/5 py-4">
          <dt className="text-sm text-white/60">{t.account.games}</dt>
          <dd className="font-display text-3xl font-bold tabular-nums">{user.games}</dd>
        </div>
      </dl>
      {error && (
        <p role="alert" className="mt-4 text-sm text-orange">
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(await onLogout());
          setBusy(false);
        }}
        className={`mt-6 w-full rounded-xl bg-white/10 px-5 py-3 font-semibold hover:bg-white/15 disabled:opacity-50 ${focusRing}`}
      >
        {t.account.logout}
      </button>
    </>
  );
}

function LoginForm({
  t,
  unsavedScore,
  onSubmit,
}: {
  t: Texts;
  unsavedScore: number;
  onSubmit: (body: Record<string, string>) => Promise<string | null>;
}) {
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const failure = await onSubmit({ action: mode, username, password });
    setError(failure);
    if (!failure) setPassword("");
    setBusy(false);
  }

  const tab = (m: "login" | "signup", label: string) => (
    <button
      type="button"
      aria-pressed={mode === m}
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
    <>
      {unsavedScore > 0 && <p className="mt-3 font-semibold text-red-400">{t.account.unsaved(unsavedScore)}</p>}
      <p className="mt-1 text-sm text-white/70">{t.account.saveHint}</p>
      <div className="mt-4 flex gap-1 rounded-xl bg-white/5 p-1">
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
            className={input}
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
            className={input}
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
          className={`cta rounded-xl px-5 py-3 font-semibold disabled:opacity-50 ${focusRing}`}
        >
          {mode === "signup" ? t.account.signup : t.account.login}
        </button>
      </form>
    </>
  );
}
