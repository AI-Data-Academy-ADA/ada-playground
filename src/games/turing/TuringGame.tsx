"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Bot, Check, SendHorizontal, User, X } from "lucide-react";
import { GameHeader } from "@/components/GameHeader";
import { toLocale, withLocale, type Locale } from "@/lib/i18n";
import { AccountMenu } from "./AccountMenu";
import { ApiFailure, api } from "./api";
import { TURING_TEXTS, type Texts } from "./translations";
import { RULES, type ChatMessage, type Kind, type MeResponse, type PlayResponse, type PlayView } from "./types";

/* ---------- Clock ---------- */

// One shared ticking clock for all timers on the page (4 times a second).
const clock = { now: 0, listeners: new Set<() => void>(), timer: undefined as ReturnType<typeof setInterval> | undefined };

function subscribeClock(onChange: () => void) {
  clock.listeners.add(onChange);
  if (!clock.timer) {
    clock.timer = setInterval(() => {
      clock.now = Date.now();
      clock.listeners.forEach((l) => l());
    }, 250);
  }
  return () => {
    clock.listeners.delete(onChange);
    if (clock.listeners.size === 0) {
      clearInterval(clock.timer);
      clock.timer = undefined;
    }
  };
}

/** The server's current time, ticking. `offset` is the difference between the server's clock and this browser's. */
function useServerNow(offset: number): number {
  const now = useSyncExternalStore(
    subscribeClock,
    () => (clock.now ||= Date.now()),
    () => 0,
  );
  return now + offset;
}

const secondsLeft = (until: number, now: number) => Math.max(0, Math.ceil((until - now) / 1000));
const mmss = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

const ACTIVE_PHASES: PlayView["phase"][] = ["searching", "countdown", "chat", "guessing"];
const POLL_MS = 1000;

const focusRing = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange";
const primaryButton = `cta rounded-xl px-6 py-3.5 text-lg font-semibold transition disabled:opacity-50 ${focusRing}`;
const quietButton = `rounded-xl bg-white/5 px-5 py-3 font-semibold text-white/85 hover:bg-white/10 ${focusRing}`;

/* ---------- Game ---------- */

export function TuringGame() {
  const locale = toLocale(useSearchParams().get("lang"));
  const t = TURING_TEXTS[locale];

  const [me, setMe] = useState<MeResponse | null>(null);
  const [play, setPlay] = useState<PlayView | null>(null);
  const [offset, setOffset] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);

  const showError = useCallback(
    (e: unknown) => setError(t.errors[e instanceof ApiFailure ? e.code : "network"]),
    [t],
  );

  /** Remembers the server's clock, so timers agree with the server's deadlines. */
  const sync = useCallback((serverNow: number, sentAt: number) => {
    setOffset(serverNow - (sentAt + Date.now()) / 2);
  }, []);

  const loadMe = useCallback(async () => {
    try {
      const sentAt = Date.now();
      const data = await api<MeResponse>("me");
      sync(data.now, sentAt);
      setMe(data);
      return data;
    } catch (e) {
      showError(e);
      return null;
    }
  }, [showError, sync]);

  const lastPhase = useRef<PlayView["phase"] | null>(null);

  const playRequest = useCallback(
    async (body?: Record<string, unknown>) => {
      const sentAt = Date.now();
      const data = await api<PlayResponse>("play", body ? "POST" : "GET", body);
      sync(data.now, sentAt);
      setPlay(data.view);
      // A finished game changed the score.
      if (data.view.phase === "result" && lastPhase.current !== "result") void loadMe();
      lastPhase.current = data.view.phase;
      return data.view;
    },
    [sync, loadMe],
  );

  const act = useCallback(
    async (body: Record<string, unknown>) => {
      setError(null);
      try {
        return await playRequest(body);
      } catch (e) {
        showError(e);
        return null;
      }
    },
    [playRequest, showError],
  );

  // First load: who am I, and am I in a game already (e.g. after a reload)?
  useEffect(() => {
    void (async () => {
      const data = await loadMe();
      if (data && data.access !== "none") await playRequest().catch(showError);
    })();
  }, [loadMe, playRequest, showError]);

  // While searching or playing, ask the server for news once a second.
  const phase = play?.phase;
  const polling = !!phase && ACTIVE_PHASES.includes(phase);
  useEffect(() => {
    if (!polling) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        await playRequest();
      } catch {
        // A missed poll is fine; the next one catches up.
      }
      if (!cancelled) timer = setTimeout(poll, POLL_MS);
    };
    timer = setTimeout(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [polling, playRequest]);

  const now = useServerNow(offset);

  if (!me) {
    return (
      <Page locale={locale} t={t}>
        <p className="text-white/60">{error ?? t.loading}</p>
      </Page>
    );
  }

  if (me.access === "none") {
    return (
      <Page locale={locale} t={t}>
        <Gate
          t={t}
          error={error}
          onSubmit={async (body) => {
            setError(null);
            try {
              await api("access", "POST", body);
              const data = await loadMe();
              if (data && data.access !== "none") await playRequest();
            } catch (e) {
              showError(e);
            }
          }}
        />
      </Page>
    );
  }

  const leave = () => act({ action: "leave" });
  const accountMenu = (
    <AccountMenu
      t={t}
      me={me}
      open={accountOpen}
      onOpenChange={setAccountOpen}
      onChange={loadMe}
      onLeaveAccess={async () => {
        await api("access", "DELETE").catch(showError);
        setAccountOpen(false);
        await loadMe();
      }}
    />
  );

  switch (play?.phase) {
    case "searching":
      return (
        <Stage t={t} locale={locale}>
          <Searching t={t} since={play.since} now={now} onCancel={leave} />
        </Stage>
      );
    case "countdown":
      return (
        <Stage t={t} locale={locale}>
          <Countdown t={t} startsAt={play.startsAt} now={now} />
        </Stage>
      );
    case "chat":
      return (
        <Chat
          t={t}
          view={play}
          now={now}
          error={error}
          onSend={(text) => act({ action: "message", text })}
          onLeave={() => {
            if (window.confirm(t.chat.leaveConfirm)) void leave();
          }}
        />
      );
    case "guessing":
      return <Guess t={t} view={play} now={now} onGuess={(guess) => act({ action: "guess", guess })} />;
    case "result":
      return (
        <Page locale={locale} t={t} action={accountMenu}>
          <Result
            t={t}
            view={play}
            me={me}
            onAgain={() => act({ action: "queue" })}
            onLogin={() => setAccountOpen(true)}
          />
        </Page>
      );
    case "aborted":
      return (
        <Page locale={locale} t={t} action={accountMenu}>
          <Aborted t={t} reason={play.reason} onAgain={() => act({ action: "queue" })} onBack={leave} />
        </Page>
      );
    default:
      return (
        <Page locale={locale} t={t} action={accountMenu}>
          <Lobby
            t={t}
            locale={locale}
            me={me}
            error={error}
            onStart={() => act({ action: "queue" })}
          />
        </Page>
      );
  }
}

/* ---------- Layouts ---------- */

/** Normal page with header: code entry, lobby, result. `action` goes top right (the account menu). */
function Page({ locale, t, action, children }: { locale: Locale; t: Texts; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="tone-purple flex flex-1 flex-col">
      <GameHeader locale={locale} title={t.title} action={action} />
      <main className="mx-auto w-full max-w-xl px-6 py-8">{children}</main>
    </div>
  );
}

/** Full screen, centred: searching and countdown. */
function Stage({ t, locale, children }: { t: Texts; locale: Locale; children: ReactNode }) {
  return (
    <div className="tone-purple relative flex h-dvh flex-col items-center justify-center px-6 text-center text-white">
      <Link
        href={withLocale("/", locale)}
        className={`absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-md text-sm text-white/50 hover:text-white ${focusRing}`}
      >
        <ArrowLeft className="size-4" aria-hidden />
        {t.back}
      </Link>
      {children}
    </div>
  );
}

function ErrorText({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="text-sm text-orange">
      {children}
    </p>
  );
}

/* ---------- Screens ---------- */

function Gate({
  t,
  error,
  onSubmit,
}: {
  t: Texts;
  error: string | null;
  onSubmit: (body: { code: string } | { adminPassword: string }) => Promise<void>;
}) {
  const [code, setCode] = useState("");
  const [admin, setAdmin] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent, body: { code: string } | { adminPassword: string }) {
    e.preventDefault();
    setBusy(true);
    await onSubmit(body);
    setBusy(false);
  }

  return (
    <section className="rounded-2xl border border-white/10 p-6">
      <h2 className="font-display text-2xl font-bold text-white">{t.gate.title}</h2>
      <p className="mt-2 text-white/70">{t.gate.lead}</p>
      <form onSubmit={(e) => submit(e, { code })} className="mt-6 flex flex-col gap-3">
        <label className="flex flex-col gap-1.5 text-sm font-semibold text-white/70">
          {t.gate.codeLabel}
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={12}
            required
            className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-center font-mono text-3xl tracking-[0.3em] text-white uppercase outline-none focus:border-purple"
          />
        </label>
        {error && <ErrorText>{error}</ErrorText>}
        <button type="submit" disabled={busy || !code.trim()} className={primaryButton}>
          {t.gate.submit}
        </button>
      </form>

      <div className="mt-8 border-t border-white/10 pt-4">
        <button
          type="button"
          aria-expanded={admin}
          onClick={() => setAdmin((v) => !v)}
          className={`rounded text-sm text-white/50 hover:text-white ${focusRing}`}
        >
          {t.gate.adminToggle}
        </button>
        {admin && (
          <form onSubmit={(e) => submit(e, { adminPassword: password })} className="mt-3 flex flex-col gap-3 sm:flex-row">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-label={t.gate.adminPassword}
              placeholder={t.gate.adminPassword}
              autoComplete="current-password"
              required
              className="flex-1 rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-white outline-none focus:border-purple"
            />
            <button type="submit" disabled={busy} className={quietButton}>
              {t.gate.adminSubmit}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}

function Lobby({
  t,
  locale,
  me,
  error,
  onStart,
}: {
  t: Texts;
  locale: Locale;
  me: MeResponse;
  error: string | null;
  onStart: () => Promise<unknown>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl border border-white/10 p-6 text-white/85">
        <h2 className="font-display text-xl font-bold text-white">{t.lobby.howTitle}</h2>
        <ol className="mt-3 flex flex-col gap-2">
          {t.lobby.how.map((step, i) => (
            <li key={step} className="grid grid-cols-[1.75rem_1fr] gap-1">
              <span className="font-display font-bold text-purple">{i + 1}.</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <h2 className="mt-6 font-display text-xl font-bold text-white">{t.lobby.pointsTitle}</h2>
        <ul className="mt-2 flex flex-col gap-1">
          {t.lobby.points.map((p) => (
            <li key={p} className="grid grid-cols-[1.75rem_1fr] gap-1">
              <span className="text-purple" aria-hidden>
                ★
              </span>
              <span>{p}</span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await onStart();
            setBusy(false);
          }}
          className={`${primaryButton} mt-8 w-full`}
        >
          {t.lobby.start}
        </button>
        {error && (
          <div className="mt-3">
            <ErrorText>{error}</ErrorText>
          </div>
        )}
      </section>

      {me.access === "admin" && (
        <p className="text-sm text-white/50">
          <Link href={withLocale("/games/turing/admin", locale)} className={`rounded underline hover:text-white ${focusRing}`}>
            {t.lobby.adminPanel}
          </Link>
        </p>
      )}
    </div>
  );
}

/** Shows text with **these parts** in bold. */
function WithBold({ text }: { text: string }) {
  return text.split("**").map((part, i) => (i % 2 ? <strong key={i} className="font-bold text-white">{part}</strong> : part));
}

function Searching({ t, since, now, onCancel }: { t: Texts; since: number; now: number; onCancel: () => void }) {
  const elapsed = Math.max(0, Math.floor((now - since) / 1000));
  // Fills over the longest possible search; a match usually comes before it is full.
  const progress = Math.min(100, Math.round(((now - since) / RULES.searchMaxMs) * 100));
  return (
    <>
      <h2 className="font-display text-3xl font-bold" aria-live="polite">
        {t.searching.title}
      </h2>
      <p className="mt-2 font-mono text-lg text-white/60 tabular-nums">{mmss(elapsed)}</p>
      <div
        role="progressbar"
        aria-label={t.searching.title}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="mt-4 h-3 w-64 overflow-hidden rounded-full bg-white/10"
      >
        <div
          className="h-full rounded-full bg-purple shadow-[0_0_20px] shadow-purple/50 transition-[width] duration-1000 ease-linear"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="mt-8 flex max-w-sm flex-col gap-3 text-white/70">
        {t.intro.map((paragraph) => (
          <p key={paragraph}>
            <WithBold text={paragraph} />
          </p>
        ))}
      </div>
      <button type="button" onClick={onCancel} className={`${quietButton} mt-10`}>
        {t.searching.cancel}
      </button>
    </>
  );
}

function Countdown({ t, startsAt, now }: { t: Texts; startsAt: number; now: number }) {
  const left = Math.max(1, secondsLeft(startsAt, now));
  return (
    <>
      <p className="font-display text-2xl font-bold text-purple">{t.countdown.found}</p>
      <p
        key={left}
        className="mt-4 font-display text-[9rem] leading-none font-bold tabular-nums motion-safe:animate-[pulse_1s_ease-out_1]"
        aria-live="assertive"
      >
        {left}
      </p>
      <div className="mt-8 flex max-w-md flex-col gap-4 text-lg text-white/85">
        {t.intro.map((paragraph) => (
          <p key={paragraph}>
            <WithBold text={paragraph} />
          </p>
        ))}
      </div>
    </>
  );
}

function Messages({ t, messages, dim = false, empty }: { t: Texts; messages: ChatMessage[]; dim?: boolean; empty?: string }) {
  const endRef = useRef<HTMLDivElement>(null);
  // Block body on purpose: newer browsers return a Promise from scrollIntoView, which React would call as cleanup.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  return (
    <div role="log" aria-live="polite" className={`flex flex-col gap-2 ${dim ? "opacity-60" : ""}`}>
      {messages.length === 0 && empty && <p className="mt-8 text-center text-white/40">{empty}</p>}
      {messages.map((m) => (
        <p
          key={m.id}
          className={`max-w-[80%] rounded-2xl px-4 py-2 break-words whitespace-pre-wrap ${
            m.mine ? "self-end rounded-br-sm bg-purple text-white" : "self-start rounded-bl-sm bg-white/10 text-white"
          }`}
        >
          <span className="sr-only">{m.mine ? t.chat.you : t.chat.them}: </span>
          {m.text}
        </p>
      ))}
      <div ref={endRef} />
    </div>
  );
}

function Chat({
  t,
  view,
  now,
  error,
  onSend,
  onLeave,
}: {
  t: Texts;
  view: Extract<PlayView, { phase: "chat" }>;
  now: number;
  error: string | null;
  onSend: (text: string) => Promise<PlayView | null>;
  onLeave: () => void;
}) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const roundLeft = secondsLeft(view.endsAt, now);
  const turnLeft = view.myTurn ? secondsLeft(view.turnDeadline, now) : 0;
  const turnShare = view.myTurn ? Math.min(1, Math.max(0, (view.turnDeadline - now) / RULES.turnMs)) : 0;
  const hurry = view.myTurn && turnLeft <= 8;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !view.myTurn || sending) return;
    setSending(true);
    // Clear right away, so typing ahead while the message is on its way isn't wiped afterwards.
    setDraft("");
    const result = await onSend(text);
    if (!result) setDraft((current) => current || text);
    setSending(false);
    inputRef.current?.focus({ preventScroll: true });
  }

  return (
    <div className="tone-purple flex h-dvh flex-col text-white">
      {/* Timers */}
      <header className="shrink-0 border-b border-white/10 bg-ink/95 px-4 pt-3 pb-2 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={onLeave}
            className={`inline-flex items-center gap-1 rounded-md text-sm text-white/50 hover:text-white ${focusRing}`}
          >
            <X className="size-4" aria-hidden />
            {t.chat.leave}
          </button>
          <div className="text-center" role="timer" aria-label={t.chat.timeLeft}>
            <p className="text-[0.65rem] font-semibold tracking-[0.15em] text-white/50 uppercase">{t.chat.timeLeft}</p>
            <p className={`font-display text-4xl leading-none font-bold tabular-nums ${roundLeft <= 15 ? "text-orange" : ""}`}>
              {mmss(roundLeft)}
            </p>
          </div>
          <span className="w-16" aria-hidden />
        </div>
        <div className="mx-auto mt-2 max-w-2xl">
          <div className="flex items-baseline justify-between text-sm">
            <span className={view.myTurn ? "font-semibold text-white" : "text-white/60"} aria-live="polite">
              {view.myTurn ? t.chat.yourTurn : t.chat.theirTurn}
            </span>
            {view.myTurn && (
              <span className={`font-mono font-bold tabular-nums ${hurry ? "text-orange" : "text-white/80"}`}>
                {hurry && `${t.chat.hurry} `}
                {turnLeft}s
              </span>
            )}
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full transition-[width] duration-300 ease-linear ${hurry ? "bg-orange" : "bg-purple"} ${
                view.myTurn ? "" : "animate-pulse bg-white/20"
              }`}
              style={{ width: view.myTurn ? `${turnShare * 100}%` : "100%" }}
            />
          </div>
        </div>
      </header>

      {/* Messages */}
      <main className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-2xl">
          <Messages t={t} messages={view.messages} empty={view.myTurn ? t.chat.empty : undefined} />
        </div>
      </main>

      {/* Input */}
      <form onSubmit={submit} className="shrink-0 border-t border-white/10 bg-ink px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {error && (
          <div className="mx-auto mb-2 max-w-2xl">
            <ErrorText>{error}</ErrorText>
          </div>
        )}
        <div className="mx-auto flex max-w-2xl gap-2">
          {/* Typing ahead is allowed; sending only on your turn. */}
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={view.myTurn ? t.chat.placeholderMine : t.chat.placeholderTheirs}
            aria-label={t.chat.placeholderMine}
            maxLength={RULES.maxMessageLength}
            autoComplete="off"
            enterKeyHint="send"
            autoFocus
            className={`min-w-0 flex-1 rounded-full border bg-white/5 px-4 py-3 text-base text-white outline-none placeholder:text-white/40 ${
              view.myTurn ? "border-purple" : "border-white/15"
            }`}
          />
          <button
            type="submit"
            disabled={!view.myTurn || !draft.trim() || sending}
            aria-label={t.chat.send}
            className={`cta grid size-12 shrink-0 place-items-center rounded-full transition disabled:opacity-40 ${focusRing}`}
          >
            <SendHorizontal className="size-5" aria-hidden />
          </button>
        </div>
      </form>
    </div>
  );
}

function Guess({
  t,
  view,
  now,
  onGuess,
}: {
  t: Texts;
  view: Extract<PlayView, { phase: "guessing" }>;
  now: number;
  onGuess: (guess: Kind) => void;
}) {
  const left = secondsLeft(view.guessDeadline, now);
  return (
    <div className="tone-purple flex h-dvh flex-col text-white">
      <main className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-2xl">
          <Messages t={t} messages={view.messages} dim />
        </div>
      </main>
      <section className="shrink-0 rounded-t-3xl border-t border-white/10 bg-indigo/40 px-5 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center">
        <h2 className="font-display text-3xl font-bold">{t.guess.question}</h2>
        {view.myGuess ? (
          <p className="mt-4 text-white/70" aria-live="polite">
            {t.guess.waiting}
          </p>
        ) : (
          <>
            <p className="mt-1 text-sm text-white/60" role="timer">
              {t.guess.timeLeft}: <span className="font-mono tabular-nums">{left}s</span>
            </p>
            <div className="mx-auto mt-5 grid max-w-md grid-cols-2 gap-3">
              <GuessButton icon={<User className="size-10" aria-hidden />} label={t.guess.human} onClick={() => onGuess("human")} />
              <GuessButton icon={<Bot className="size-10" aria-hidden />} label={t.guess.ai} onClick={() => onGuess("ai")} />
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function GuessButton({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-center gap-2 rounded-2xl bg-white/10 py-6 font-display text-2xl font-bold transition hover:bg-purple ${focusRing}`}
    >
      {icon}
      {label}
    </button>
  );
}

function Result({
  t,
  view,
  me,
  onAgain,
  onLogin,
}: {
  t: Texts;
  view: Extract<PlayView, { phase: "result" }>;
  me: MeResponse;
  onAgain: () => Promise<unknown>;
  onLogin: () => void;
}) {
  const [showChat, setShowChat] = useState(false);
  const { result } = view;
  const correct = result.myGuess === result.opponent;
  const total = result.points.correct + result.points.fooled;

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl border border-white/10 p-6 text-center text-white" aria-live="polite">
        <div className="mx-auto grid size-20 place-items-center rounded-full bg-purple">
          {result.opponent === "ai" ? <Bot className="size-10" aria-hidden /> : <User className="size-10" aria-hidden />}
        </div>
        <h2 className="mt-4 font-display text-2xl font-bold">{t.result.youMet[result.opponent]}</h2>

        <p className="mt-4 text-white/80">{t.result.yourGuess(result.myGuess)}</p>
        {result.myGuess && (
          <p className={`mt-1 inline-flex items-center gap-1.5 font-semibold ${correct ? "text-[#5cff8f]" : "text-orange"}`}>
            {correct ? <Check className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />}
            {correct ? t.result.correct : t.result.wrong}
          </p>
        )}
        <p className="mt-3 text-white/80">{t.result.theyThought(result.opponentGuess)}</p>

        <p className="mt-6 font-display text-4xl font-bold text-purple">{t.result.points(total)}</p>
        {total > 0 && (
          <p className="mt-1 text-sm text-white/60">
            {[
              result.points.correct > 0 && `${result.points.correct} ${t.result.pointsCorrect}`,
              result.points.fooled > 0 && `${result.points.fooled} ${t.result.pointsFooled}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        )}

        <button type="button" onClick={onAgain} className={`${primaryButton} mt-8 w-full`}>
          {t.result.again}
        </button>
        {!me.user && me.unsavedScore > 0 && (
          <button type="button" onClick={onLogin} className={`${quietButton} mt-3 w-full text-red-300`}>
            {t.account.saveCta}
          </button>
        )}
        <button
          type="button"
          aria-expanded={showChat}
          onClick={() => setShowChat((v) => !v)}
          className={`mt-3 rounded text-sm text-white/60 underline hover:text-white ${focusRing}`}
        >
          {showChat ? t.result.hideChat : t.result.showChat}
        </button>
        {showChat && (
          <div className="mt-4 text-left">
            <Messages t={t} messages={view.messages} />
          </div>
        )}
      </section>
    </div>
  );
}

function Aborted({
  t,
  reason,
  onAgain,
  onBack,
}: {
  t: Texts;
  reason: Extract<PlayView, { phase: "aborted" }>["reason"];
  onAgain: () => void;
  onBack: () => void;
}) {
  return (
    <section className="rounded-2xl border border-white/10 p-6 text-center text-white" role="alert">
      <h2 className="font-display text-2xl font-bold">{t.aborted.title}</h2>
      <p className="mt-3 text-white/75">{t.aborted[reason]}</p>
      <div className="mt-8 flex flex-col gap-3">
        <button type="button" onClick={onAgain} className={primaryButton}>
          {t.aborted.again}
        </button>
        <button type="button" onClick={onBack} className={quietButton}>
          {t.aborted.back}
        </button>
      </div>
    </section>
  );
}
