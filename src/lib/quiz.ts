import { decks } from "./decks";
import type { Pack, Question, Quick, QuizKind } from "./types";

export type Mix = QuizKind | "mix";
export const SIZES = [10, 25, 50, 75] as const;
export const KIND_NAME: Record<Mix, string> = { mix: "A mix", voc: "Vocabulary", gram: "Grammar", read: "Reading" };

/** A question as it was dealt: its options are already shuffled, and `p` is the passage it is about. */
export interface Ask extends Question { id: string; title?: string; p?: string[][] }
/** One sitting: what was dealt, and the answers so far. */
export interface Run { title: string; kind: Mix | "set"; at: number; check: boolean; qs: Ask[]; a: (number | null)[]; n: number }
/** When each question was last answered right. What you haven't seen, or got wrong, comes first. */
export type Seen = Record<string, number>;
type Rand = () => number;

export function mixUp<T>(list: readonly T[], rand: Rand = Math.random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function deal(x: Quick, rand: Rand = Math.random, lang?: "en"): Ask {
  const o = mixUp(x.o, rand);
  return { id: x.id, title: x.title, p: x.p, q: x.q, o, lang, a: o.indexOf(x.o[0]), en: x.en, fr: x.fr, suf: null, pts: null, doc: null, h: "", ev: [] };
}

/** Random, but the ones you answered right longest ago (or never) go first. */
const draw = <T,>(list: T[], n: number, when: (x: T) => number, rand: Rand): T[] => mixUp(list, rand).sort((a, b) => when(a) - when(b)).slice(0, Math.max(0, n));

interface Word { id: string; fr: string; en: string; def?: string; from: Word[] }
/** Every flashcard can become a question, with wrong answers from the same deck. */
function words(pack: Pack): Word[] {
  const out = new Map<string, Word>();
  for (const d of decks(pack, {})) {
    const from: Word[] = d.cards.map((c) => ({ id: `w:${c.fr}`, fr: c.fr, en: c.en, def: c.def, from: [] }));
    if (new Set(from.map((c) => c.en)).size < 3) continue;
    for (const c of from) if (!out.has(c.id)) out.set(c.id, { ...c, from });
  }
  return [...out.values()];
}
function wordAsk(w: Word, rand: Rand): Ask {
  const toEn = rand() < 0.5, key = toEn ? "en" : "fr";
  const wrong = mixUp(w.from.filter((x) => x.en !== w.en && x.fr !== w.fr), rand).slice(0, 2).map((x) => x[key]);
  return deal({ id: w.id, q: toEn ? `Que veut dire « ${w.fr} » ?` : `Comment dit-on “${w.en}” en français ?`, o: [w[key], wrong[0], wrong[1]], en: `“${w.fr}” means “${w.en}”.`, fr: w.def ? `${w.fr} : ${w.def}` : "" }, rand, toEn ? "en" : undefined);
}

/** How many different questions a kind can draw on. */
export function bankSize(pack: Pack, kind: Mix): number {
  const b = pack.extra.bank;
  const n = { voc: () => b.voc.length + words(pack).length, gram: () => b.gram.length, read: () => b.read.flat().length };
  return kind === "mix" ? n.voc() + n.gram() + n.read() : n[kind]();
}

/** Deals a new quiz. Questions about one passage follow each other; everything else is in random order. */
export function makeQuiz(pack: Pack, kind: Mix, size: number, seen: Seen = {}, rand: Rand = Math.random): Ask[] {
  const b = pack.extra.bank, when = (id: string) => seen[id] ?? 0;
  const part = (k: QuizKind, n: number): Ask[][] => {
    if (k === "gram") return draw(b.gram, n, (x) => when(x.id), rand).map((x) => [deal(x, rand)]);
    if (k === "voc") {
      const written = draw(b.voc, Math.round(n / 3), (x) => when(x.id), rand);
      return [...written.map((x) => [deal(x, rand)]), ...draw(words(pack), n - written.length, (x) => when(x.id), rand).map((w) => [wordAsk(w, rand)])];
    }
    const out: Ask[][] = [];
    let left = n;
    for (const g of draw(b.read, b.read.length, (x) => Math.min(...x.map((q) => when(q.id))), rand)) {
      if (!left) break;
      const some = mixUp(g, rand).slice(0, left);
      left -= some.length;
      out.push(some.map((x) => deal(x, rand)));
    }
    return out;
  };
  const third = Math.floor(size / 3);
  return mixUp(kind === "mix" ? [...part("read", third), ...part("gram", third), ...part("voc", size - 2 * third)] : part(kind, size), rand).flat();
}

const RUN = "delf-b2.quiz", SEEN = "delf-b2.quiz.seen";
const load = <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) ?? "null"); } catch { return null; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* lasts until the page closes */ } };
let last: Run | null = load<Run>(RUN);
/** The quiz in progress is kept in this browser, so you can stop at question 12 of 50 and come back. */
export const getRun = () => last;
export const setRun = (r: Run | null) => { last = r; save(RUN, r); };
export const getSeen = (): Seen => load<Seen>(SEEN) ?? {};
export function markSeen(qs: Ask[], a: (number | null)[]) {
  const s = getSeen(), now = Date.now();
  qs.forEach((q, i) => { if (a[i] === q.a) s[q.id] = now; else delete s[q.id]; });
  save(SEEN, s);
}

export const newRun = (pack: Pack, kind: Mix, size: number, check: boolean): Run => {
  const qs = makeQuiz(pack, kind, size, getSeen());
  return { title: `${KIND_NAME[kind]}, ${qs.length} questions`, kind, at: Date.now(), check, qs, a: qs.map(() => null), n: 0 };
};
export const minutes = (kind: Mix, size: number) => Math.max(2, Math.round((size * { voc: 10, gram: 14, read: 28, mix: 17 }[kind]) / 60));
