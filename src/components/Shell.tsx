import { motion } from "motion/react";
import { Moon, Search, Sun } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { daysBetween } from "../lib/dates";
import { EASE, cx, ms, sec } from "../lib/motion";
import { NAV } from "../lib/nav";
import { useActiveSection } from "../lib/scroll-spy";
import { today, useExam, useSync } from "../lib/store";

export function useTheme(): [boolean, () => void] {
  const read = () => document.documentElement.dataset.theme === "dark";
  const [dark, setDark] = useState(read);
  useEffect(() => { const o = new MutationObserver(() => setDark(read())); o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] }); return () => o.disconnect(); }, []);
  return [dark, () => {
    const r = document.documentElement, next = read() ? "light" : "dark";
    r.classList.add("theme-fade");
    r.dataset.theme = next;
    try { localStorage.setItem("daybook.theme", next); } catch { /* not remembered */ }
    setTimeout(() => r.classList.remove("theme-fade"), ms(400));
  }];
}

const Logo = () => (
  <span className="flex items-center gap-2">
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="6" fill="#2f4fb5" /><path d="M7 6.2h4.1c1.8 0 2.9.9 2.9 2.4 0 1-.5 1.8-1.4 2.1 1.2.3 1.9 1.2 1.9 2.5 0 1.8-1.3 2.8-3.3 2.8H7V6.2Zm2.3 3.9h1.4c.7 0 1-.3 1-.9s-.3-.9-1-.9H9.300v1.800Zm0 4h1.600c.8 0 1.200-.3 1.200-1s-.4-1-1.200-1H9.300v2Z" fill="#fff" /><circle cx="18" cy="17.200" r="1.900" fill="#f6bf26" /></svg>
    <span className="display text-[17px] font-semibold">Maîtrise</span>
  </span>
);

export function Shell({ onPalette, children }: { onPalette: () => void; children: ReactNode }) {
  const active = useActiveSection();
  const [dark, flip] = useTheme();
  const sync = useSync();
  const left = daysBetween(today(), useExam());
  const small = "press nav-item flex items-center gap-2.5 rounded-lg px-2.5 py-[6px] text-[13.5px] text-ink-2 hover:bg-hover hover:text-ink";
  return (
    <div className="md:flex">
      <aside className="sticky top-0 hidden h-dvh w-[186px] shrink-0 flex-col border-r border-line bg-sunken px-2.5 py-3 md:flex">
        <a href="#today" className="mb-3 rounded-lg px-2 py-1.5"><Logo /></a>
        <button type="button" onClick={onPalette} className="press mb-3 flex items-center justify-between rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[13px] text-muted shadow-card hover:text-ink">Jump to…<kbd className="num rounded-[5px] border border-line px-1 font-sans text-[10.5px] leading-[16px]">⌘K</kbd></button>
        <nav aria-label="Sections" className="-mx-1 flex min-h-0 flex-1 flex-col gap-px overflow-y-auto px-1 pb-3">
          {NAV.map(({ id, label, icon: Icon }) => { const on = id === active; return (
            <a key={id} href={`#${id}`} aria-current={on ? "true" : undefined} className={cx("press nav-item relative flex items-center gap-2.5 rounded-lg px-2.5 py-[7px] text-[14px]", on ? "font-medium text-ink" : "text-ink-2 hover:bg-hover hover:text-ink")}>
              {on && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-lg bg-surface shadow-card" transition={{ duration: sec(0.3), ease: EASE }} />}
              <Icon size={16} strokeWidth={on ? 2 : 1.8} className={cx("relative", on && "text-accent")} /><span className="relative">{label}</span>
            </a>); })}
        </nav>
        <div className="mt-auto flex flex-col gap-px">
          <button type="button" onClick={flip} className={small}>{dark ? <Sun size={16} strokeWidth={1.8} /> : <Moon size={16} strokeWidth={1.8} />}<span>{dark ? "Light mode" : "Dark mode"}</span></button>
          <p className="num px-2.5 pt-2 text-[11.5px] leading-snug text-muted">{left > 0 ? `${left} day${left === 1 ? "" : "s"} to the exam` : "Exam date passed"}<br />{{ device: "Saved on this device", saving: "Saving…", account: "Saved to your account", error: "Saved on this device" }[sync]}</p>
        </div>
      </aside>
      <header className="material edge-bottom sticky top-0 z-20 flex h-[var(--topbar)] items-center justify-between px-5 md:hidden">
        <a href="#today"><Logo /></a>
        <span className="flex">
          <button type="button" aria-label="Jump to" onClick={onPalette} className="press inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-2"><Search size={18} /></button>
          <button type="button" aria-label={dark ? "Light mode" : "Dark mode"} onClick={flip} className="press -mr-2 inline-flex h-11 w-11 items-center justify-center rounded-full text-ink-2">{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
        </span>
      </header>
      <main className="min-w-0 flex-1 pb-24 md:pb-10">{children}</main>
      <nav aria-label="Sections" className="material-thick fixed inset-x-0 bottom-0 z-20 grid grid-cols-8 border-t border-line px-1 pb-[env(safe-area-inset-bottom)] md:hidden">
        {NAV.map(({ id, short, label, icon: Icon }) => { const on = id === active; return <a key={id} href={`#${id}`} aria-label={label} aria-current={on ? "true" : undefined} className={cx("flex h-[54px] flex-col items-center justify-center gap-0.5 text-[10.5px]", on ? "font-medium text-ink" : "text-muted")}><Icon size={19} strokeWidth={on ? 2 : 1.7} className={on ? "text-accent" : undefined} /><span>{short}</span></a>; })}
      </nav>
    </div>
  );
}
