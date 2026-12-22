import type { Para } from "./types";

/** Words as the exam counts them: anything between two spaces. */
export const countWords = (s: string): number => (s.trim() ? s.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length : 0);

/** For comparing typed answers: case, apostrophes, hyphens and stray spaces don't matter; accents do. */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/œ/g, "oe")
    .replace(/[-–]/g, " ")
    .replace(/[.!?;:,…«»"]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const noAccents = (s: string) => norm(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** "exact", "accent" when only the accents are off, or "no". */
export function compare(typed: string, accepted: string[]): "exact" | "accent" | "no" {
  if (!norm(typed)) return "no";
  if (accepted.some((a) => norm(a) === norm(typed))) return "exact";
  if (accepted.some((a) => noAccents(a) === noAccents(typed))) return "accent";
  return "no";
}

export type ClozePart = { text: string } | { gap: number; accepted: string[] };

export function parseCloze(text: string): ClozePart[] {
  const out: ClozePart[] = [];
  let gap = 0;
  for (const piece of text.split(/(\[\[.+?\]\])/)) {
    if (!piece) continue;
    if (piece.startsWith("[[")) out.push({ gap: gap++, accepted: piece.slice(2, -2).split("|") });
    else out.push({ text: piece });
  }
  return out;
}

/** The sentence without its speaker dash or bold marks: the key used for translations. */
export const plain = (s: string) => s.replace(/^– /, "").replace(/\*\*/g, "").replace(/\u00a0/g, " ").trim();

/** French spacing: no line may start with ? ! : ; » or %, and numbers like 1 005 stay whole. */
export const glue = (s: string) => s.replace(/ (?=[?!:;»%])/g, "\u00a0").replace(/« /g, "«\u00a0").replace(/(\d) (?=\d{3}(?!\d))/g, "$1\u00a0");

export interface Sent { i: number; text: string; bold: boolean }
export interface Block { label?: string; turn: boolean; s: Sent[] }

const LABEL = /\s*(Extrait\s*\d+|^Document\s*\d+$)\s*/;

/** Lays paragraphs out for reading: numbers every sentence and lifts "Extrait 3" labels out of the running text. */
export function layout(paras: Para[]): Block[] {
  const out: Block[] = [];
  let i = 0;
  for (const p of paras) {
    let cur: Block = { turn: /^– /.test(p[0] ?? ""), s: [] };
    out.push(cur);
    for (const raw of p) {
      const idx = i++;
      const bold = /^(– )?\*\*.+\*\*$/.test(raw.trim());
      const parts = raw.replace(/^– /, "").replace(/\*\*/g, "").replace(/\[\.\.\.\]/g, "[…]").split(LABEL);
      parts.forEach((t, k) => {
        if (k % 2) {
          if (cur.s.length || cur.label) { cur = { turn: false, s: [] }; out.push(cur); }
          cur.label = t;
        } else if (t.trim()) cur.s.push({ i: idx, text: t.trim(), bold });
      });
    }
  }
  return out.filter((b) => b.s.length || b.label);
}

export const both = (s: string): [fr: string, en: string] => {
  const [fr, en = ""] = s.split("~");
  return [fr, en];
};

/** A stable shuffle, so options stay put between renders and visits. Never returns the original order if it can help it. */
export function shuffled(n: number, seed: string): number[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const rand = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9;
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  };
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  if (n > 1 && a.every((v, i) => v === i)) a.push(a.shift()!);
  return a;
}
