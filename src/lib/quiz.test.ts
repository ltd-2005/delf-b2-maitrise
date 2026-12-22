import { describe, expect, it } from "vitest";
import open from "../../public/course/pack.json";
import extra from "../../public/course/quick.json";
import { SIZES, bankSize, makeQuiz, type Mix } from "./quiz";
import type { Pack } from "./types";

const pack = { ...open, id: "open", extra, phrases: [...extra.themes, ...open.phrases] } as unknown as Pack;
const KINDS: Mix[] = ["mix", "voc", "gram", "read"];

describe("random quiz", () => {
  it("deals the size you ask for, with no question twice", () => {
    for (const kind of KINDS) for (const size of SIZES) {
      const qs = makeQuiz(pack, kind, size);
      expect(qs).toHaveLength(size);
      expect(new Set(qs.map((q) => q.id)).size).toBe(size);
    }
  });
  it("keeps the right answer right after shuffling, and moves it around", () => {
    const right = new Map([...extra.bank.voc, ...extra.bank.gram, ...extra.bank.read.flat()].map((q) => [q.id, q.o[0]]));
    const at = [0, 0, 0];
    for (const kind of KINDS) for (const q of makeQuiz(pack, kind, 75)) {
      expect(new Set(q.o).size).toBe(3);
      if (right.has(q.id)) expect(q.o[q.a]).toBe(right.get(q.id));
      at[q.a]++;
    }
    for (const n of at) expect(n).toBeGreaterThan(50);
  });
  it("has twice as many questions as the longest quiz needs", () => {
    for (const kind of KINDS) expect(bankSize(pack, kind)).toBeGreaterThanOrEqual(150);
  });
  it("shows new questions before ones you got right", () => {
    const first = makeQuiz(pack, "gram", 75), seen = Object.fromEntries(first.map((q) => [q.id, 1]));
    expect(makeQuiz(pack, "gram", 75, seen).some((q) => seen[q.id])).toBe(false);
  });
  it("keeps questions about one passage together", () => {
    const at = new Map<string, number[]>();
    makeQuiz(pack, "mix", 75).forEach((q, i) => { if (q.p) { const k = JSON.stringify(q.p); at.set(k, [...(at.get(k) ?? []), i]); } });
    for (const l of at.values()) expect(l[l.length - 1] - l[0]).toBe(l.length - 1);
  });
});
