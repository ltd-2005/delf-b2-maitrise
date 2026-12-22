import type { GridRow, Question } from "./types";

export const points = (q: Question): number => (q.pts ? Number(q.pts.replace(",", ".")) : 1);
export const maxPoints = (qs: Question[]) => qs.reduce((n, q) => n + points(q), 0);
export const earned = (qs: Question[], a: (number | null)[]) => qs.reduce((n, q, i) => n + (a[i] === q.a ? points(q) : 0), 0);
export const gridTotal = (grid: number[] | undefined, rows: GridRow[]) => rows.reduce((n, r, i) => n + Math.min(r[1], grid?.[i] ?? 0), 0);

export interface Verdict { total: number; complete: boolean; pass: boolean; low: string[] }

/** DELF rule: 50 out of 100 or more, and at least 5 out of 25 in every part. */
export function verdict(parts: Partial<Record<string, number>>): Verdict {
  const names = ["co", "ce", "pe", "po"];
  const total = names.reduce((n, k) => n + (parts[k] ?? 0), 0);
  const complete = names.every((k) => parts[k] !== undefined);
  const low = names.filter((k) => parts[k] !== undefined && (parts[k] as number) < 5);
  return { total, complete, pass: complete && total >= 50 && low.length === 0, low };
}

export const fmt = (n: number) => String(Math.round(n * 10) / 10);
