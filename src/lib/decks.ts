import type { Pack } from "./types";
import type { State } from "./store";

export interface Flash { id: string; fr: string; en: string; def?: string; from: string; skill: string }
export interface Deck { id: string; title: string; sub: string; skill: string; cards: Flash[]; locked?: boolean }

/** Phrase decks from the book, plus one deck of words per exercise. Word decks open up once you've done the exercise. */
export function decks(pack: Pack, units: State["units"]): Deck[] {
  const phrases = pack.phrases.map((d) => ({
    id: `p:${d.skill}:${d.fr}`, title: d.en, sub: d.fr, skill: d.skill,
    cards: d.items.map(([fr, en]) => ({ id: `p:${d.skill}:${d.fr}:${fr}`, fr, en, from: d.en, skill: d.skill })),
  }));
  const words = pack.units.filter((u) => u.gloss.length).map((u) => ({
    id: `g:${u.id}`, title: u.en, sub: u.title, skill: u.skill, locked: !units[u.id],
    cards: u.gloss.map(([fr, def, en]) => ({ id: `g:${u.id}:${fr}`, fr, en, def, from: u.en, skill: u.skill })),
  }));
  return [...phrases, ...words];
}

/** One order for new cards: a few from each skill in turn, so the first weeks aren't all listening. */
export function deal(list: Deck[]): Flash[] {
  const lanes = new Map<string, Flash[]>();
  for (const d of list) if (!d.locked) lanes.set(d.id.startsWith("g:") ? "words" : d.skill, [...(lanes.get(d.id.startsWith("g:") ? "words" : d.skill) ?? []), ...d.cards]);
  const out: Flash[] = [];
  const all = [...lanes.values()];
  for (let i = 0; all.some((l) => i < l.length); i += 3) for (const l of all) out.push(...l.slice(i, i + 3));
  return out;
}
