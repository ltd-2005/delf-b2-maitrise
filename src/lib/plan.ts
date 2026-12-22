import type { Open, Pack, Skill } from "./types";
import { addDays, daysBetween, iso, parse } from "./dates";

export interface Item { id: string; skill: Skill; kind: "act" | "unit" | "write" | "speak" | "mock"; min: number; title: string; sub: string; open: Open; pos: number }

export const SKILLS: Skill[] = ["co", "ce", "pe", "po"];
export const SKILL_NAME: Record<Skill, string> = { co: "Listening", ce: "Reading", pe: "Writing", po: "Speaking" };

/** Where each skill starts and ends on the road to the exam. Understanding first, producing a little later. */
const SPAN: Record<Skill, [number, number]> = { co: [0, 0.97], ce: [0.01, 0.97], pe: [0.06, 0.97], po: [0.1, 0.98] };
const MOCK_AT = { 1: 0.7, 2: 0.94 } as const;
const MOCK_MIN: Record<Skill, number> = { co: 35, ce: 60, pe: 65, po: 50 };

/** Every exercise of the course in the order to do them: skills interleaved, preparation before exam practice. */
export function sequence(pack: Pack): Item[] {
  const out: Item[] = [];
  for (const skill of SKILLS) {
    const list: Omit<Item, "pos">[] = pack.acts
      .filter((a) => a.skill === skill)
      .map((a) => ({
        id: a.id, skill, kind: "act", title: a.en, sub: a.fr, open: { k: "act", id: a.id },
        min: Math.min(25, 6 + a.steps.reduce((n, s) => n + (s.t === "open" ? 4 : 2), 0) + a.tracks.length),
      }));
    for (const u of pack.units) if (u.skill === skill && !u.mock) list.push({ id: u.id, skill, kind: "unit", title: u.en, sub: u.title, min: 30, open: { k: "unit", id: u.id } });
    if (skill === "pe") for (const w of pack.writing) if (!w.id.startsWith("m")) list.push({ id: w.id, skill, kind: "write", title: w.en, sub: w.fr, min: 70, open: { k: "write", id: w.id } });
    if (skill === "po") for (const s of pack.speaking) if (!s.id.startsWith("m")) list.push({ id: s.id, skill, kind: "speak", title: s.en, sub: s.title, min: 50, open: { k: "speak", id: s.id } });
    const total = list.reduce((n, x) => n + x.min, 0) || 1;
    const [a, b] = SPAN[skill];
    let run = 0;
    for (const x of list) {
      out.push({ ...x, pos: a + ((run + x.min / 2) / total) * (b - a) });
      run += x.min;
    }
  }
  for (const n of [1, 2] as const) {
    if (!pack.units.some((u) => u.mock === n)) continue;
    SKILLS.forEach((skill, i) => out.push({
      id: `mock${n}${skill}`, skill, kind: "mock", min: MOCK_MIN[skill], title: `Mock exam ${n} · ${SKILL_NAME[skill]}`,
      sub: "Exam conditions, no help", open: { k: "mock", n, part: skill }, pos: MOCK_AT[n] + i / 1e5,
    }));
  }
  return out.sort((x, y) => x.pos - y.pos);
}

export interface Day { date: string; items: Item[] }

/** Is this a study day, for someone studying 5, 6 or 7 days a week? */
export const isStudyDay = (date: string, perWeek: number) => {
  const d = parse(date).getDay();
  return !((perWeek <= 6 && d === 0) || (perWeek <= 5 && d === 6));
};

/**
 * Spreads what is left over the study days that are left, so there is never a backlog.
 * What you finish today stays on today's list; the last two days before the exam are kept free.
 */
export function schedule(items: Item[], doneOn: (id: string) => string | undefined, today: string, exam: string, perWeek: number): Day[] {
  const left = items.filter((x) => { const d = doneOn(x.id); return !d || d >= today; });
  const days: string[] = [];
  const last = addDays(exam, -3);
  for (let d = today; d <= last; d = addDays(d, 1)) if (isStudyDay(d, perWeek)) days.push(d);
  if (!days.length) days.push(today);
  const total = left.reduce((n, x) => n + x.min, 0);
  const quota = total / days.length || 1;
  const out: Day[] = days.map((date) => ({ date, items: [] }));
  let run = 0;
  for (const x of left) {
    out[Math.min(days.length - 1, Math.floor((run + x.min * 0.35) / quota))].items.push(x);
    run += x.min;
  }
  return out;
}

export const defaultExam = (today: string) => { const d = parse(today); d.setMonth(d.getMonth() + 3); return iso(d); };

/** Days studied in a row, counting back from today (or yesterday, if today hasn't started). */
export function streak(days: Record<string, unknown>, today: string): number {
  let d = days[today] ? today : addDays(today, -1);
  let n = 0;
  while (days[d]) { n++; d = addDays(d, -1); }
  return n;
}

/** Weeks from the first scheduled day, each with its items. */
export function weeks(plan: Day[], today: string): { n: number; from: string; items: Item[] }[] {
  const out: { n: number; from: string; items: Item[] }[] = [];
  for (const d of plan) {
    const n = Math.floor(daysBetween(today, d.date) / 7);
    let w = out.find((x) => x.n === n);
    if (!w) out.push((w = { n, from: addDays(today, n * 7), items: [] }));
    w.items.push(...d.items);
  }
  return out;
}
