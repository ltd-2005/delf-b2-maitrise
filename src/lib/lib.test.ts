import { describe, expect, it } from "vitest";
import { compare, countWords, layout, parseCloze, shuffled } from "./text";
import { queue, review } from "./srs";
import { verdict } from "./score";
import { schedule, streak, type Item } from "./plan";
import { addDays, daysBetween } from "./dates";

describe("text", () => {
  it("counts words the way the exam does", () => {
    expect(countWords("C’est-à-dire que je n’ai pas  fini !")).toBe(6);
    expect(countWords("  ")).toBe(0);
  });
  it("is lenient on case and apostrophes, and flags accents", () => {
    expect(compare("Aujourd'hui", ["aujourd’hui"])).toBe("exact");
    expect(compare("apprentis ", ["Apprentis"])).toBe("exact");
    expect(compare("societe", ["société"])).toBe("accent");
    expect(compare("", ["a"])).toBe("no");
  });
  it("parses gaps", () => {
    expect(parseCloze("Il est [[tard|trop tard]].")).toEqual([{ text: "Il est " }, { gap: 0, accepted: ["tard", "trop tard"] }, { text: "." }]);
  });
  it("lifts extract labels out but keeps sentence numbers", () => {
    const b = layout([["Extrait 1"], ["– Bonjour.", "Son œuvre.Extrait 3"], ["– Salut."]]);
    expect(b.map((x) => x.label)).toEqual(["Extrait 1", undefined, "Extrait 3", undefined]);
    expect(b[1].s.map((s) => s.i)).toEqual([1, 2]);
    expect(b[3].s[0].i).toBe(3);
    expect(b[1].turn).toBe(true);
  });
  it("shuffles the same way every time and never leaves the answer order", () => {
    for (const id of ["coa1", "pea26", "x", "poa7"]) {
      const a = shuffled(6, id);
      expect(a).toEqual(shuffled(6, id));
      expect([...a].sort()).toEqual([0, 1, 2, 3, 4, 5]);
      expect(a).not.toEqual([0, 1, 2, 3, 4, 5]);
    }
  });
});

describe("cards", () => {
  it("moves through the boxes and back", () => {
    const a = review(undefined, "good", "2027-01-01", "2027-03-22", 1);
    expect(a).toEqual({ at: 1, box: 1, due: "2027-01-02" });
    expect(review(a, "again", "2027-01-02", "2027-03-22", 2)).toMatchObject({ box: 0, due: "2027-01-02" });
  });
  it("never schedules a card past the exam", () => {
    expect(review({ at: 0, box: 5, due: "2027-03-01" }, "good", "2027-03-01", "2027-03-22", 1).due).toBe("2027-03-20");
  });
  it("puts due cards before new ones", () => {
    expect(queue(["a", "b", "c", "d"], { c: { at: 0, box: 1, due: "2027-01-01" }, a: { at: 0, box: 1, due: "2027-02-01" } }, "2027-01-02", 11)).toEqual(["c", "b"]);
  });
});

describe("score", () => {
  it("applies the pass rule", () => {
    expect(verdict({ co: 13, ce: 13, pe: 12, po: 12 }).pass).toBe(true);
    expect(verdict({ co: 25, ce: 25, pe: 20, po: 4.5 })).toMatchObject({ pass: false, low: ["po"] });
    expect(verdict({ co: 25, ce: 25 })).toMatchObject({ complete: false, pass: false });
  });
});

describe("plan", () => {
  const items: Item[] = Array.from({ length: 100 }, (_, i) => ({ id: `i${i}`, skill: "co", kind: "act", min: 10 + (i % 5) * 10, title: "", sub: "", open: { k: "redo" }, pos: i }));
  const t = "2026-12-22", exam = "2027-03-22";
  it("spreads everything, in order, before the last two days", () => {
    const p = schedule(items, () => undefined, t, exam, 6);
    expect(p.flatMap((d) => d.items)).toEqual(items);
    expect(p[0].date).toBe(t);
    expect(p[0].items.length).toBeGreaterThan(0);
    expect(p.at(-1)!.date <= addDays(exam, -3)).toBe(true);
    const load = p.map((d) => d.items.reduce((n, x) => n + x.min, 0));
    expect(Math.max(...load)).toBeLessThan(120);
  });
  it("keeps what you did today on today's list and re-spreads after a gap", () => {
    const first = schedule(items, () => undefined, t, exam, 6)[0].items;
    expect(schedule(items, (id) => (id === first[0].id ? t : undefined), t, exam, 6)[0].items).toEqual(first);
    const later = schedule(items, (id) => (id === "i0" ? t : undefined), addDays(t, 10), exam, 6);
    expect(later[0].items[0].id).toBe("i1");
  });
  it("copes with an exam that is tomorrow", () => {
    expect(schedule(items, () => undefined, t, addDays(t, 1), 6)).toHaveLength(1);
  });
  it("counts streaks and days", () => {
    expect(streak({ "2026-12-20": 1, "2026-12-21": 1 }, t)).toBe(2);
    expect(daysBetween(t, exam)).toBe(90);
  });
});

import { checkLetter } from "./letter";
describe("letter", () => {
  it("spots the frame and the register", () => {
    const body = "Tout d’abord, je pense que cette action est utile car elle réunit les habitants du quartier chaque année. ";
    const good = checkLetter(`Madame la maire,\n\n${body.repeat(5)}\n${body.repeat(5)}\n${body.repeat(5)}\nVeuillez agréer, Madame, mes salutations distinguées.`);
    expect(good.map((c) => c.ok)).toEqual([true, true, false, true, true, true]);
    expect(checkLetter("Salut, ça va, c’est super").at(-1)!.ok).toBe(false);
    expect(checkLetter("Cela agace les cadres.").at(-1)!.ok).toBe(true);
  });
});
