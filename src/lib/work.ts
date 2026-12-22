import { gridTotal } from "./score";
import type { StepId } from "./chapters";
import type { State } from "./store";
import type { Open, Pack, Skill } from "./types";

export interface Task { id: string; title: string; sub: string; tag: string; open: Open; done: boolean; mark?: [number, number]; draft?: boolean }

/** The exam-style exercises of a chapter ("S'entraîner"), with their best marks. */
export function tasks(pack: Pack, s: State, skill: Skill): Task[] {
  if (skill === "co" || skill === "ce")
    return pack.units.filter((u) => u.skill === skill && !u.mock).map((u) => {
      const r = s.units[u.id], long = u.q.length === 7;
      return { id: u.id, title: u.en, sub: u.title, tag: `${skill === "co" ? (long ? "One long recording" : "Three short recordings") : long ? "Press article" : "Three opinions"}, ${u.q.length} questions`, open: { k: "unit", id: u.id }, done: !!r, mark: r && [r.best, r.of] };
    });
  const kind = skill === "pe" ? "write" : "speak";
  const list = skill === "pe" ? pack.writing.map((w) => ({ id: w.id, title: w.en, sub: w.fr, tag: { lettre: "Letter", article: "Article", forum: "Forum post" }[w.kind] ?? w.kind })) : pack.speaking.map((w) => ({ id: w.id, title: w.en, sub: w.title, tag: "Monologue and debate" }));
  return list.filter((w) => !w.id.startsWith("m")).map((w) => {
    const r = s.works[w.id];
    return { ...w, open: { k: kind, id: w.id }, done: !!r?.on, mark: r?.grid && [gridTotal(r.grid, pack.grid[skill]), 25], draft: !!r && !r.on };
  });
}

/** Self-checks are kept apart for each course. */
export const selfKey = (pack: Pack, skill: Skill) => (pack.id === "open" ? `o.${skill}` : skill);

/** How many of the four closing questions a chapter has. */
export const readyList = (pack: Pack, skill: Skill): { id: string; s: string }[] => [
  ...(pack.guide?.[skill]?.ready ?? []).map((s, i) => ({ id: `${selfKey(pack, skill)}.r${i}`, s })),
  ...pack.self[skill].map((s, i) => ({ id: `${selfKey(pack, skill)}.${i}`, s })),
];

/** Done and total for each of a chapter's four steps, and the first one that isn't finished. */
export function chapterState(pack: Pack, s: State, skill: Skill) {
  const acts = pack.acts.filter((a) => a.skill === skill), t = tasks(pack, s, skill), ready = readyList(pack, skill);
  const count: Record<StepId, [number, number]> = {
    understand: [s.self[`${selfKey(pack, skill)}.read`] ? 1 : 0, 1],
    prepare: [acts.filter((a) => s.acts[a.id]).length, acts.length],
    practise: [t.filter((x) => x.done).length, t.length],
    ready: [ready.filter((x) => s.self[x.id]?.v === 2).length, ready.length],
  };
  const now = (Object.keys(count) as StepId[]).find((k) => count[k][0] < count[k][1]) ?? "ready";
  return { count, now, done: count.prepare[0] + count.practise[0], of: acts.length + t.length };
}
