import { useSyncExternalStore } from "react";
import { CHAPTERS, STEPS, chapterOf, type StepId } from "./chapters";
import type { Open, Skill } from "./types";

export type Route =
  | { p: "home" } | { p: "mocks" } | { p: "review" } | { p: "quiz" } | { p: "progress" }
  | { p: "chapter"; skill: Skill; step?: StepId }
  | { p: "work"; o: Open };

const SKILLS: Skill[] = ["co", "ce", "pe", "po"];
const KINDS = { unit: "exercise", act: "activity", write: "write", speak: "speak" } as const;

export function toHash(r: Route): string {
  if (r.p === "home") return "#/";
  if (r.p === "chapter") return `#/${chapterOf(r.skill).slug}${r.step ? `/${r.step}` : ""}`;
  if (r.p !== "work") return `#/${r.p}`;
  const o = r.o;
  if (o.k === "mock") return `#/mock/${o.n}/${o.part}`;
  if (o.k === "cards") return `#/cards${o.deck ? `/${encodeURIComponent(o.deck)}` : ""}`;
  if (o.k === "redo") return "#/again";
  if (o.k === "quiz") return "#/quiz/now";
  if (o.k === "set") return `#/quick/${o.id}`;
  return `#/${KINDS[o.k]}/${o.id}`;
}

export function parseHash(hash: string): Route {
  let [a = "", b = "", c = ""] = hash.replace(/^#\/?/, "").split("/");
  try { b = decodeURIComponent(b); } catch { b = ""; }
  const ch = CHAPTERS.find((x) => x.slug === a);
  if (ch) return { p: "chapter", skill: ch.skill, step: STEPS.find((s) => s.id === b)?.id };
  if (a === "quiz") return b === "now" ? { p: "work", o: { k: "quiz" } } : { p: "quiz" };
  if (a === "quick" && b) return { p: "work", o: { k: "set", id: b } };
  if (a === "mocks" || a === "review" || a === "progress") return { p: a };
  if (a === "mock" && /^[1-9]$/.test(b) && SKILLS.includes(c as Skill)) return { p: "work", o: { k: "mock", n: +b, part: c as Skill } };
  if (a === "cards") return { p: "work", o: { k: "cards", deck: b || undefined } };
  if (a === "again") return { p: "work", o: { k: "redo" } };
  for (const [k, name] of Object.entries(KINDS)) if (a === name && b) return { p: "work", o: { k: k as "unit", id: b } };
  return { p: "home" };
}

/** The page an exercise belongs to: its step of its chapter. */
export function parentOf(r: Route): Route {
  if (r.p !== "work") return { p: "home" };
  const o = r.o;
  if (o.k === "mock") return { p: "mocks" };
  if (o.k === "cards") return { p: "review" };
  if (o.k === "redo" || o.k === "quiz" || o.k === "set") return { p: "quiz" };
  if (o.k === "write" || o.k === "speak") return { p: "chapter", skill: o.k === "write" ? "pe" : "po", step: "practise" };
  return { p: "chapter", skill: o.id.slice(0, 2) as Skill, step: o.k === "act" ? "prepare" : "practise" };
}

let hash = location.hash;
const subs = new Set<() => void>();
const where = new Map<string, number>();
const tell = () => subs.forEach((f) => f());
const place = (y: number) => requestAnimationFrame(() => scrollTo({ top: y, behavior: "instant" }));

history.scrollRestoration = "manual";
addEventListener("scroll", () => where.set(hash, scrollY), { passive: true });
// The browser's own Back and Forward: return to where you were on that page.
addEventListener("popstate", () => { if (location.hash === hash) return; hash = location.hash; tell(); place(where.get(hash) ?? 0); });

/** Opens a page. `keep` returns to the last scroll position there; `replace` leaves no step in the browser's history. */
export function go(r: Route, how: { keep?: boolean; replace?: boolean } = {}) {
  const next = toHash(r);
  if (next !== location.hash) history[how.replace ? "replaceState" : "pushState"](null, "", next);
  hash = next;
  const y = how.keep ? where.get(next) ?? 0 : 0;
  tell();
  place(y);
}
const current = { hash: "?", route: { p: "home" } as Route };
const read = () => { if (current.hash !== hash) { current.hash = hash; current.route = parseHash(hash); } return current.route; };
export const useRoute = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, read);
export const getRoute = read;
export const openWork = (o: Open | null) => (o ? go({ p: "work", o }) : go(parentOf(read()), { keep: true }));
