import { addDays, daysBetween } from "./dates";

/** Days until a card comes back, by box. */
export const BOXES = [0, 1, 3, 7, 14, 30, 60];
export interface Card { at: number; box: number; due: string }
export type Grade = "again" | "hard" | "good" | "easy";

/**
 * Next state of a card. "Again" goes back to the first box and stays due today.
 * Intervals never jump past the exam: every card is seen once more in the last days before it.
 */
export function review(card: Card | undefined, grade: Grade, today: string, exam: string, now: number): Card {
  const box = card?.box ?? 0;
  const next = grade === "again" ? 0 : grade === "hard" ? Math.max(1, box) : Math.min(BOXES.length - 1, box + (grade === "good" ? 1 : 2));
  let due = addDays(today, BOXES[next]);
  const last = addDays(exam, -2);
  if (daysBetween(today, last) > 0 && due > last) due = last;
  return { at: now, box: next, due };
}

export const isDue = (c: Card | undefined, today: string) => !!c && c.due <= today;
export const NEW_PER_DAY = 12;

/** The day's queue: everything due, oldest first, then a few new cards. */
export function queue(ids: string[], cards: Record<string, Card>, today: string, seenNewToday: number, cap = NEW_PER_DAY): string[] {
  const due = ids.filter((id) => isDue(cards[id], today)).sort((a, b) => (cards[a].due < cards[b].due ? -1 : cards[a].due > cards[b].due ? 1 : 0));
  const fresh = ids.filter((id) => !cards[id]).slice(0, Math.max(0, cap - seenNewToday));
  return [...due, ...fresh];
}
