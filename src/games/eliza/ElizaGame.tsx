"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { VT323 } from "next/font/google";
import { toLocale, withLocale, type Locale } from "@/lib/i18n";
import { Eliza, type TraceStep } from "./eliza";
import { SCRIPT_DE } from "./scripts/de";
import { SCRIPT_EN } from "./scripts/en";
import { ELIZA_TEXTS } from "./translations";

const terminalFont = VT323({ weight: "400", subsets: ["latin"] });

/** From this width the help terminals float freely; below it they are folded into a dock. Tailwind's md. */
const FLOATING_QUERY = "(min-width: 768px)";

function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

type Panel = "how" | "explain";

/** Milliseconds per typed character, like an old teletype. */
const TYPE_SPEED = 22;

type Texts = (typeof ELIZA_TEXTS)[Locale];
type Line = { id: number; kind: "eliza" | "user" | "trace"; text: string };

const createBot = (locale: Locale) =>
  locale === "de" ? new Eliza(SCRIPT_DE, { conjunction: "aber" }) : new Eliza(SCRIPT_EN, { conjunction: "but" });

function describeStep(step: TraceStep, t: Texts["trace"]): string {
  switch (step.kind) {
    case "keyword":
      return t.keyword(step.keyword, step.rank);
    case "decomp": {
      const parts = step.pattern.trim() === "*" ? [] : step.parts.map((p, i) => [i + 1, p.trim()] as const);
      const filled = parts.filter(([, p]) => p).map(([i, p]) => `(${i})=“${p}”`);
      return [t.decomp(step.pattern.trim()), ...filled].join("  ");
    }
    case "goto":
      return t.goto(step.keyword);
    case "reasmb":
      return t.reasmb(step.template);
    case "none":
      return t.none;
    case "fromMemory":
      return t.fromMemory(step.text.trim());
    case "remember":
      return t.remember;
  }
}

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const LOGO = `
EEEEEE  LL      IIII  ZZZZZZZ   AAAAA
EE      LL       II       ZZ   AA   AA
EEEEE   LL       II     ZZZ    AAAAAAA
EE      LL       II    ZZ      AA   AA
EEEEEE  LLLLLL  IIII  ZZZZZZZ  AA   AA`.slice(1);

export function ElizaGame() {
  const locale = toLocale(useSearchParams().get("lang"));
  const t = ELIZA_TEXTS[locale];

  return (
    <div className="relative h-dvh overflow-hidden">
      {/* A new language starts a new session with that language's script. */}
      <ElizaSession key={locale} locale={locale} t={t} />
      <Link
        href={withLocale("/", locale)}
        className="absolute top-4 left-4 z-30 inline-flex items-center gap-1.5 rounded-md bg-ink/70 px-2 py-1 text-sm text-white/70 backdrop-blur-sm hover:text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {t.backLabel}
      </Link>
    </div>
  );
}

function ElizaSession({ locale, t }: { locale: Locale; t: Texts }) {
  const [bot, setBot] = useState(() => createBot(locale));
  const nextId = useRef(1);
  // The first greeting is fixed, so server and browser render the same page.
  const [lines, setLines] = useState<Line[]>(() => [{ id: 0, kind: "eliza", text: bot.greeting(0) }]);
  // The ELIZA line currently being typed out, and how many characters are visible.
  const [typing, setTyping] = useState<{ id: number; chars: number } | null>({ id: 0, chars: 0 });
  const [draft, setDraft] = useState("");
  const [showRules, setShowRules] = useState(false);
  const [ended, setEnded] = useState(false);
  // Which floating terminal was touched last, so it lies on top.
  const [front, setFront] = useState<Panel>("how");
  const floating = useMediaQuery(FLOATING_QUERY);
  // In the dock (narrow screens) at most one panel is open.
  const [open, setOpen] = useState<Panel | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);

  const typingLength = typing ? (lines.find((l) => l.id === typing.id)?.text.length ?? 0) : 0;

  useEffect(() => {
    if (!typing) return;
    const timer = setTimeout(() => {
      const done = (chars: number) => chars >= typingLength || prefersReducedMotion();
      setTyping((prev) => (!prev || done(prev.chars + 1) ? null : { ...prev, chars: prev.chars + 1 }));
    }, TYPE_SPEED);
    return () => clearTimeout(timer);
  }, [typing, typingLength]);

  useEffect(() => inputRef.current?.focus({ preventScroll: true }), []);

  // Keep the newest line in view.
  useEffect(() => {
    const el = screenRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines, typing, showRules, ended]);

  function add(newLines: Omit<Line, "id">[]) {
    const withIds = newLines.map((l) => ({ ...l, id: nextId.current++ }));
    setLines((prev) => [...prev, ...withIds]);
    const reply = withIds.findLast((l) => l.kind === "eliza");
    setTyping(reply && !prefersReducedMotion() ? { id: reply.id, chars: 0 } : null);
  }

  function restart() {
    const fresh = createBot(locale);
    setBot(fresh);
    setLines([]);
    setEnded(false);
    setDraft("");
    add([{ kind: "eliza", text: fresh.greeting() }]);
    return fresh;
  }

  /** Sends a message to ELIZA and adds her reply. */
  function send(text: string, to: Eliza = bot) {
    if (to.isQuit(text)) {
      add([
        { kind: "user", text },
        { kind: "eliza", text: to.farewell() },
      ]);
      setEnded(true);
      return;
    }
    const reply = to.transform(text);
    add([
      { kind: "user", text },
      ...reply.trace.map((step) => ({ kind: "trace" as const, text: describeStep(step, t.trace) })),
      { kind: "eliza", text: reply.text },
    ]);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    // Enter while ELIZA is still typing shows the rest of her reply at once.
    if (typing) {
      setTyping(null);
      return;
    }
    if (ended) {
      restart();
      return;
    }
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    send(text);
  }

  /** An example sentence is sent right away, as if typed (after a goodbye, in a new session). */
  function pickExample(example: string) {
    send(example, ended ? restart() : bot);
    inputRef.current?.focus({ preventScroll: true });
  }

  const lastReply = lines.findLast((l) => l.kind === "eliza");

  const howContent = (
    <>
      <div className="crt-scroll min-h-0 overflow-y-auto px-4 py-3">
        {t.how.map((item) => (
          <p key={item} className="grid grid-cols-[2ch_1fr]">
            <span aria-hidden>-</span>
            <span>{item}</span>
          </p>
        ))}
        <p className="crt-dim mt-3">{t.tryTitle}</p>
        <ul>
          {t.examples.map((example) => (
            <li key={example}>
              <button
                type="button"
                onClick={() => pickExample(example)}
                className="crt-link grid w-full grid-cols-[2ch_1fr] text-left"
              >
                <span aria-hidden>&gt;</span>
                <span>{example}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );

  const explainContent = (
    <>
      <div className="crt-scroll min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {t.explain.map((p) => (
          <p key={p} className="mb-3">
            {p}
          </p>
        ))}
        <ol>
          {t.steps.map((step, i) => (
            <li key={step.title} className="mb-3">
              <p>
                [{i + 1}] {step.title.toUpperCase()}
              </p>
              <p className="crt-dim pl-[4ch]">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
      <div className="crt-window-rule shrink-0 px-4 py-2">
        <button
          type="button"
          aria-pressed={showRules}
          onClick={() => setShowRules((v) => !v)}
          className="crt-link w-full text-left"
        >
          [ {showRules ? t.hideRules : t.showRules} ]
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* The main terminal fills the page. */}
      <section
        aria-label={t.terminalLabel}
        className={`crt-screen ${terminalFont.className} relative h-full text-xl leading-snug sm:text-[1.4rem]`}
        onClick={() => inputRef.current?.focus({ preventScroll: true })}
      >
        <div
          ref={screenRef}
          role="log"
          aria-live="off"
          className="crt-scroll relative h-full overflow-y-auto px-5 pt-16 pb-32 sm:px-10 md:pr-[23rem] md:pb-8 xl:pr-[28rem]"
        >
          <div className="max-w-[80ch]">
            <div className="overflow-x-auto">
              <p>{t.welcome}</p>
              {/* On phones the logo shrinks to fit: 40 characters wide including the indent. */}
              <pre
                aria-label="ELIZA"
                className="crt-logo my-2 pl-[2ch] font-[inherit] text-[min(1em,calc((100vw-2.5rem)/20))] leading-[1.05] sm:pl-[6ch]"
              >
                {LOGO}
              </pre>
              {t.intro.map((line) => (
                <p key={line} className="pl-[2ch]">
                  {line}
                </p>
              ))}
            </div>

            <div className="mt-6">
              {lines.map((line) => {
                if (line.kind === "trace") {
                  return showRules ? (
                    <p key={line.id} className="crt-dim pl-[7ch] text-[0.85em] break-words whitespace-pre-wrap">
                      · {line.text}
                    </p>
                  ) : null;
                }
                const isTyping = typing?.id === line.id;
                const shown = isTyping ? line.text.slice(0, typing.chars) : line.text;
                return (
                  <p
                    key={line.id}
                    className={`grid grid-cols-[7ch_1fr] break-words whitespace-pre-wrap ${line.kind === "user" ? "crt-user mt-3" : "mt-1"}`}
                  >
                    <span aria-hidden>{line.kind === "user" ? `${t.you}:` : "ELIZA:"}</span>
                    <span>
                      {shown}
                      {isTyping && <span className="crt-cursor" aria-hidden />}
                    </span>
                  </p>
                );
              })}

              {ended && !typing && <p className="crt-dim mt-4">*** {t.ended} ***</p>}

              <form onSubmit={handleSubmit} className="crt-user mt-3 grid grid-cols-[7ch_1fr] items-baseline">
                <span aria-hidden>{ended ? "" : `${t.you}:`}</span>
                <input
                  ref={inputRef}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  readOnly={ended}
                  aria-label={t.inputLabel}
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  maxLength={300}
                  className="crt-input w-full bg-transparent outline-none"
                />
              </form>
            </div>
          </div>
        </div>
      </section>

      {floating ? (
        <>
          <FloatingTerminal
            title={t.howTitle}
            dragHint={t.dragHint}
            onFront={() => setFront("how")}
            isFront={front === "how"}
            className="top-6 right-6 max-h-[calc(50dvh-2.25rem)]"
          >
            {howContent}
          </FloatingTerminal>
          <FloatingTerminal
            title={t.explainTitle}
            dragHint={t.dragHint}
            onFront={() => setFront("explain")}
            isFront={front === "explain"}
            className="right-6 bottom-6 max-h-[calc(50dvh-2.25rem)]"
          >
            {explainContent}
          </FloatingTerminal>
        </>
      ) : (
        <div className="fixed right-3 bottom-3 z-20 flex w-[min(24rem,calc(100vw-1.5rem))] flex-col gap-2">
          <DockedTerminal title={t.howTitle} open={open === "how"} onToggle={() => setOpen(open === "how" ? null : "how")}>
            {howContent}
          </DockedTerminal>
          <DockedTerminal
            title={t.explainTitle}
            open={open === "explain"}
            onToggle={() => setOpen(open === "explain" ? null : "explain")}
          >
            {explainContent}
          </DockedTerminal>
        </div>
      )}

      {/* Screen readers hear each full reply once, not letter by letter. */}
      <p className="sr-only" aria-live="polite">
        {lastReply && !typing ? lastReply.text : ""}
      </p>
    </>
  );
}

/** A small terminal window that can be dragged around by its title bar (wide screens). */
function FloatingTerminal({
  title,
  dragHint,
  isFront,
  onFront,
  className,
  children,
}: {
  title: string;
  dragHint: string;
  isFront: boolean;
  onFront: () => void;
  className: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const grab = useRef<{ dx: number; dy: number } | null>(null);
  // null: the default place from `className`; after dragging, the window's top-left corner.
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  function handleDown(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    grab.current = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  }

  function handleMove(e: PointerEvent<HTMLDivElement>) {
    if (!grab.current || !ref.current) return;
    const { width } = ref.current.getBoundingClientRect();
    // Keep the title bar on screen, so the window can always be grabbed again.
    const x = Math.min(Math.max(e.clientX - grab.current.dx, 0), window.innerWidth - width);
    const y = Math.min(Math.max(e.clientY - grab.current.dy, 0), window.innerHeight - 40);
    setPos({ x, y });
  }

  return (
    <section
      ref={ref}
      aria-label={title}
      onPointerDownCapture={onFront}
      style={pos ? { left: pos.x, top: pos.y, right: "auto", bottom: "auto" } : undefined}
      className={`crt-window ${terminalFont.className} fixed flex w-[20rem] flex-col text-lg leading-snug xl:w-[24rem] ${
        isFront ? "z-20" : "z-10"
      } ${className}`}
    >
      <div
        title={dragHint}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={() => (grab.current = null)}
        onPointerCancel={() => (grab.current = null)}
        className="crt-titlebar flex shrink-0 cursor-grab touch-none items-center justify-between px-3 py-0.5 select-none active:cursor-grabbing"
      >
        <h2>{title}</h2>
        <span aria-hidden>═══</span>
      </div>
      {children}
    </section>
  );
}

/** A help terminal folded into the dock at the bottom right (narrow screens): only its title bar until opened. */
function DockedTerminal({
  title,
  open,
  onToggle,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={`crt-window ${terminalFont.className} flex flex-col text-lg leading-snug ${open ? "max-h-[60dvh]" : ""}`}
    >
      <h2 className="shrink-0">
        <button
          type="button"
          aria-expanded={open}
          onClick={onToggle}
          className="crt-titlebar flex w-full items-center justify-between px-3 py-0.5 text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-orange"
        >
          {title}
          <span aria-hidden>{open ? "▼" : "▲"}</span>
        </button>
      </h2>
      {open && children}
    </section>
  );
}
