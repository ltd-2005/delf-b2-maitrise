import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { CHAPTERS } from "../lib/chapters";
import { cx } from "../lib/motion";
import { go, toHash, useRoute, type Route } from "../lib/route";

export function useTheme(): [boolean, () => void] {
  const read = () => document.documentElement.dataset.theme === "dark";
  const [dark, setDark] = useState(read);
  useEffect(() => { const o = new MutationObserver(() => setDark(read())); o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); return () => o.disconnect(); }, []);
  return [dark, () => {
    const next = read() ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("delf-b2.theme", next); } catch { /* not remembered */ }
  }];
}
export function ThemeButton() {
  const [dark, flip] = useTheme();
  return <button type="button" onClick={flip} className="btn-small">{dark ? "Light" : "Dark"}</button>;
}

/** A link to a page of the app. Opening it in a new tab works too. */
export function To({ to, children, className, current, keep }: { to: Route; children: ReactNode; className?: string; current?: boolean; keep?: boolean }) {
  const click = (e: MouseEvent) => { if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); go(to, { keep }); };
  return <a href={toHash(to)} onClick={click} className={className} aria-current={current ? "page" : undefined}>{children}</a>;
}

const NAV: { to: Route; label: string; is: (r: Route) => boolean }[] = [
  ...CHAPTERS.map((c) => ({ to: { p: "chapter", skill: c.skill } as Route, label: c.en, is: (r: Route) => (r.p === "chapter" && r.skill === c.skill) || (r.p === "work" && (r.o.k === "unit" || r.o.k === "act" || r.o.k === "write" || r.o.k === "speak") && r.o.id.startsWith(c.skill)) })),
  { to: { p: "mocks" }, label: "Mock exams", is: (r) => r.p === "mocks" || (r.p === "work" && r.o.k === "mock") },
  { to: { p: "review" }, label: "Flashcards", is: (r) => r.p === "review" || (r.p === "work" && r.o.k === "cards") },
  { to: { p: "quiz" }, label: "Quiz", is: (r) => r.p === "quiz" || (r.p === "work" && (r.o.k === "quiz" || r.o.k === "set" || r.o.k === "redo")) },
  { to: { p: "progress" }, label: "Progress", is: (r) => r.p === "progress" },
];

let openFind = () => {};
export const onFind = (f: () => void) => { openFind = f; };

export function Shell({ children }: { children: ReactNode }) {
  const r = useRoute();
  const here = NAV.findIndex((n) => n.is(r));
  // On a phone the current page's name may sit outside the row: bring it in.
  useEffect(() => { const a = document.querySelector<HTMLElement>(".pills [aria-current]"); const p = a?.parentElement; if (!a) document.querySelector(".pills")?.scrollTo(0, 0); else if (p) p.scrollLeft = a.offsetLeft - p.offsetLeft - (p.clientWidth - a.offsetWidth) / 2; }, [here]);
  return (
    <>
      <header className="bar">
        <div className="bar-in">
          <To to={{ p: "home" }} className="wordmark" current={r.p === "home"}>DELF B2 <span>maîtrise</span></To>
          <nav aria-label="Chapters" className="pills">{NAV.map((n, i) => <To key={n.label} to={n.to} current={i === here}>{n.label}</To>)}</nav>
          <div className={cx("ml-auto flex gap-2 py-2.5")}><button type="button" className="btn-small" onClick={() => openFind()}>Find</button><ThemeButton /></div>
        </div>
      </header>
      <main className="home">{children}</main>
    </>
  );
}
