import { mocksOf } from "./mocks";
import { gridTotal } from "./score";
import type { State } from "./store";
import type { Pack, Skill } from "./types";
import type { Item } from "./plan";

/** Best guess of a skill's mark out of 25, from the latest work: exam practice, graded texts and talks, mock exams. */
export function estimate(pack: Pack, s: State, skill: Skill): number | null {
  const marks: { at: number; v: number }[] = [];
  if (skill === "co" || skill === "ce") {
    for (const u of pack.units) if (u.skill === skill && !u.mock && s.units[u.id]) marks.push({ at: s.units[u.id].at, v: (s.units[u.id].right / s.units[u.id].of) * 25 });
  } else {
    const list = skill === "pe" ? pack.writing : pack.speaking;
    for (const w of list) { const r = s.works[w.id]; if (r?.grid) marks.push({ at: r.at, v: gridTotal(r.grid, pack.grid[skill]) }); }
  }
  for (const n of mocksOf(pack)) { const m = s.mocks[`${n}:${skill}`]; if (m) marks.push({ at: m.at, v: m.score }, { at: m.at, v: m.score }); }
  if (!marks.length) return null;
  const last = marks.sort((a, b) => b.at - a.at).slice(0, 5);
  return last.reduce((n, m) => n + m.v, 0) / last.length;
}

export function share(items: Item[], done: (id: string) => string | undefined, skill?: Skill): { done: number; of: number; frac: number } {
  const l = skill ? items.filter((i) => i.skill === skill) : items;
  const d = l.filter((i) => done(i.id));
  const min = (x: Item[]) => x.reduce((n, i) => n + i.min, 0);
  return { done: d.length, of: l.length, frac: l.length ? min(d) / min(l) : 0 };
}
