import { openWork } from "./route";
import { put, today, getState, examDate } from "./store";
import { review } from "./srs";
import type { Open, Unit } from "./types";

/** Opens an exercise as its own page, or goes back to its chapter with null. */
export const useOpen = (): ((o: Open | null) => void) => openWork;

export const redoId = (unit: string, q: number) => `${unit}:${q}`;

/** Saves a finished exercise. Wrong answers join the queue of questions that come back tomorrow. */
export function saveUnit(u: Unit, a: (number | null)[]) {
  const s = getState();
  const now = Date.now();
  const right = u.q.filter((q, i) => a[i] === q.a).length;
  const old = s.units[u.id];
  put("units", u.id, { at: now, a, right, of: u.q.length, best: Math.max(right, old?.best ?? 0), n: (old?.n ?? 0) + 1, on: old?.on ?? today() });
  u.q.forEach((q, i) => {
    const id = redoId(u.id, i);
    if (a[i] !== q.a) put("redo", id, { ...review(undefined, "good", today(), examDate(), now) });
  });
  return right;
}
