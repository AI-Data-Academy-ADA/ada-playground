/**
 * ELIZA, ported to TypeScript from Chatbot::Eliza 1.04 by John Nolan (eliza_ref/Eliza.pm),
 * which implements Joseph Weizenbaum's algorithm with Charles Hayden's script format.
 *
 * Differences from the Perl module:
 * - Keywords are tried in script order (Perl iterates a hash, so its order is random).
 * - Word boundaries are Unicode-aware, so German umlauts count as letters.
 * - Synonym names may contain "-" ("@Familie-m" in the German script did not work in Perl).
 * - A quit word only ends the session as the first word (as the Perl docs say; the code
 *   looked anywhere, so "Ich bin am Ende" would have quit).
 * - A "goto" whose target key has no matching decomposition falls back to a generic reply
 *   instead of answering with the literal text "goto …".
 * - The splitting conjunction ("but") is set per language ("aber" in German) and only
 *   matches whole words.
 * - transform() also returns a trace of the rules it used, for the "show rules" view.
 */

const W = "[\\p{L}\\p{N}_]";
/** \b, but Unicode-aware (JavaScript's \b only knows ASCII letters). */
const B = `(?:(?<!${W})(?=${W})|(?<=${W})(?!${W}))`;

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordRegex = (word: string, flags = "iu") => new RegExp(`${B}${escapeRegex(word)}${B}`, flags);

type Decomp = {
  pattern: string;
  regex: RegExp | null; // built lazily, once the synonyms are known
  reasmb: string[];
  memory: string[]; // reasm_for_memory
};

type Script = {
  initial: string[];
  final: string[];
  quit: string[];
  pre: [RegExp, string][];
  post: [RegExp, string][];
  synon: Map<string, string[]>;
  /** Keywords in script order. */
  keys: string[];
  ranks: Map<string, number>;
  keyRegex: Map<string, RegExp>;
  decomps: Map<string, Decomp[]>;
};

export type TraceStep =
  | { kind: "keyword"; keyword: string; rank: number }
  | { kind: "decomp"; pattern: string; parts: string[] }
  | { kind: "goto"; keyword: string }
  | { kind: "reasmb"; template: string }
  | { kind: "none" }
  | { kind: "fromMemory"; text: string }
  | { kind: "remember"; text: string };

export type Reply = { text: string; trace: TraceStep[] };

export function parseScript(source: string): Script {
  const script: Script = {
    initial: [],
    final: [],
    quit: [],
    pre: [],
    post: [],
    synon: new Map(),
    keys: [],
    ranks: new Map(),
    keyRegex: new Map(),
    decomps: new Map(),
  };
  let thisKey = "";
  let thisDecomp: Decomp | null = null;

  for (const line of source.split(/\r?\n/)) {
    if (/^\s*#/.test(line) || /^\s*$/.test(line)) continue;
    const m = line.match(/^\s*(\S*?)\s*:\s*(.*?)\s*$/);
    if (!m) continue;
    const [, type, entry] = m;

    switch (type) {
      case "initial":
      case "final":
      case "quit":
        script[type].push(entry);
        continue;
      case "decomp":
        if (!thisKey) throw new Error(`Decomposition rule without keyword: ${line}`);
        thisDecomp = { pattern: entry, regex: null, reasmb: [], memory: [] };
        script.decomps.get(thisKey)!.push(thisDecomp);
        continue;
      case "reasmb":
      case "reasm_for_memory":
        if (!thisDecomp) throw new Error(`Reassembly rule without decomposition rule: ${line}`);
        (type === "reasmb" ? thisDecomp.reasmb : thisDecomp.memory).push(entry);
        continue;
    }

    const [, key, value] = entry.match(/^\s*(\S*)\s*(.*)/)!;
    switch (type) {
      case "pre":
      case "post":
        script[type].push([wordRegex(key, "giu"), value]);
        break;
      case "synon":
        script.synon.set(key.toLowerCase(), value.split(/\s+/));
        break;
      case "key":
        thisKey = key;
        thisDecomp = null;
        if (!script.ranks.has(key)) {
          script.keys.push(key);
          script.decomps.set(key, []);
          script.keyRegex.set(key, wordRegex(key));
        }
        script.ranks.set(key, Number(value) || 0);
        break;
    }
  }
  return script;
}

/** Turns "* ich bin * @traurig *" into a regular expression. Each * and each @synonym is a group. */
function decompRegex(pattern: string, synon: Map<string, string[]>): RegExp {
  const source = pattern
    .split(/\s*\*\s*/)
    .map((literal) =>
      literal
        .split(/(@[\p{L}\p{N}_-]+)/u)
        .map((piece) => {
          if (!piece.startsWith("@")) return escapeRegex(piece);
          const name = piece.slice(1);
          const words = [name, ...(synon.get(name.toLowerCase()) ?? [])];
          return `(${words.map(escapeRegex).join("|")})`;
        })
        .join(""),
    )
    .join(`${B}(.*)${B}`);
  return new RegExp(source, "iu");
}

/** Applies the pre or post substitutions word by word; each word is changed by the first rule that fits. */
function substitute(text: string, rules: [RegExp, string][]): string {
  return text
    .split(" ")
    .map((word) => {
      for (const [regex, value] of rules) {
        regex.lastIndex = 0;
        if (regex.test(word)) {
          regex.lastIndex = 0;
          return word.replace(regex, value);
        }
      }
      return word;
    })
    .join(" ");
}

export type ElizaOptions = {
  /** Word that separates two thoughts, like a comma ("but" in English). */
  conjunction?: string;
  maxMemorySize?: number;
  /** 0…1: how likely ELIZA brings up something remembered when no keyword fits. */
  likelihoodOfUsingMemory?: number;
  random?: () => number;
};

export class Eliza {
  private script: Script;
  private memory: string[] = [];
  private conjunction: RegExp | null;
  private maxMemorySize: number;
  private likelihoodOfUsingMemory: number;
  private random: () => number;

  constructor(source: string, options: ElizaOptions = {}) {
    this.script = parseScript(source);
    this.conjunction = options.conjunction ? wordRegex(options.conjunction, "giu") : null;
    this.maxMemorySize = options.maxMemorySize ?? 5;
    this.likelihoodOfUsingMemory = options.likelihoodOfUsingMemory ?? 1;
    this.random = options.random ?? Math.random;
  }

  private pick<T>(list: T[]): T {
    return list[Math.floor(this.random() * list.length)];
  }

  /** A random greeting, or the one at `index`. */
  greeting(index?: number): string {
    return (index === undefined ? this.pick(this.script.initial) : this.script.initial[index]).trim();
  }

  farewell(): string {
    return this.pick(this.script.final).trim();
  }

  /** True if the input starts with a quit word ("bye", "tschüß" …). */
  isQuit(input: string): boolean {
    const first = input.trim().split(/\s+/)[0]?.replace(/[^\p{L}\p{N}_']+$/u, "") ?? "";
    return this.script.quit.some((q) => q.toLowerCase() === first.toLowerCase());
  }

  /** Remembered statements, oldest first. */
  get memoryItems(): readonly string[] {
    return this.memory;
  }

  transform(input: string, useMemory = false): Reply {
    const s = this.script;
    const trace: TraceStep[] = [];
    let rank = -2;
    let reasmb = "";
    let goTo = "";
    let usedDecomp: Decomp | null = null;

    let string = substitute(input, s.pre);
    // Commas and some conjunctions separate distinct thoughts.
    string = string.replace(/[?!,]/g, ".");
    if (this.conjunction) string = string.replace(this.conjunction, ".");

    for (const part of string.split(".")) {
      for (const key of s.keys) {
        let keyword = key;
        // A "goto" restarts the search with the named keyword (Perl: redo KEYWORD).
        for (let jumps = 0; jumps < 10; jumps++) {
          const keyRank = s.ranks.get(keyword);
          if (keyRank === undefined) break;
          if (!((keyword === goTo || s.keyRegex.get(keyword)!.test(part)) && rank < keyRank)) break;
          rank = keyRank;
          trace.push({ kind: "keyword", keyword, rank });

          let jumped = false;
          for (const decomp of s.decomps.get(keyword)!) {
            decomp.regex ??= decompRegex(decomp.pattern, s.synon);
            const m = decomp.regex.exec(part);
            if (!m) continue;

            usedDecomp = decomp;
            const list = useMemory && decomp.memory.length > 0 ? decomp.memory : decomp.reasmb;
            reasmb = this.pick(list);
            trace.push({ kind: "decomp", pattern: decomp.pattern, parts: m.slice(1).map((p) => p ?? "") });

            const g = reasmb.match(/^goto\s+(\S+)/i);
            if (g) {
              goTo = keyword = g[1];
              rank = -2;
              jumped = true;
              trace.push({ kind: "goto", keyword });
              break;
            }

            trace.push({ kind: "reasmb", template: reasmb });
            // Put the words matched by the wildcards back in, with "I" and "you" swapped.
            for (let i = 1; i <= 9; i++) {
              const fragment = substitute(m[i] ?? "", s.post)
                .trim()
                .replace(/([,;?!]|\.*)$/, "");
              reasmb = reasmb.replaceAll(`(${i})`, fragment);
            }
            break;
          }
          if (!jumped) break;
        }
      }
    }

    // A goto whose target had no matching decomposition: treat as "nothing found".
    if (/^goto\s/i.test(reasmb)) reasmb = "";

    if (reasmb === "") {
      // Nothing matched: bring up something remembered, or say something generic.
      if (this.memory.length > 0 && this.random() >= 1 - this.likelihoodOfUsingMemory) {
        const remembered = this.memory.shift()!;
        const reply = this.transform(remembered, true);
        return { text: reply.text, trace: [...trace, { kind: "fromMemory", text: remembered }, ...reply.trace] };
      }
      const reply = this.transform("xnone");
      return { text: reply.text, trace: [...trace, { kind: "none" }, ...reply.trace.filter((t) => t.kind !== "keyword")] };
    }

    // Remember statements that have special "memory" replies, to come back to them later.
    if (usedDecomp && usedDecomp.memory.length > 0 && !useMemory) {
      this.memory.push(string);
      trace.push({ kind: "remember", text: string });
      if (this.memory.length > this.maxMemorySize) this.memory.shift();
    }

    const text = reasmb.replace(/ {2,}/g, " ").replace(/ \?$/, "?").replace(/ \?/g, "?").trim();
    return { text, trace };
  }
}
