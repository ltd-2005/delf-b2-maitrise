import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { EASE, cx, ms, sec } from "../lib/motion";
import { useExplain } from "../lib/store";
import { SKILL_NAME } from "../lib/plan";
import type { Skill } from "../lib/types";

export const COLOR: Record<string, string> = { co: "var(--co)", ce: "var(--ce)", pe: "var(--pe)", po: "var(--po)", abr: "var(--muted)" };

export function Page({ children }: { children: ReactNode }) {
  return <div className="mx-auto max-w-[1240px] px-5 pt-8 pb-6 md:px-10">{children}</div>;
}

export function PageHeader({ eyebrow, title, lede, actions }: { eyebrow: string; title: string; lede?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <div className="label mb-1.5">{eyebrow}</div>
        <h1 className="display title text-[34px] font-semibold md:text-[40px]">{title}</h1>
        {lede && <p className="mt-2 max-w-[640px] text-[15px] text-ink-2">{lede}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Section({ title, note, action, children, className }: { title: string; note?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx("mb-8", className)}>
      <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-line pb-1.5">
        <h2 className="text-[13px] font-semibold text-ink-2">{title}{note != null && <span className="num font-normal text-muted"> · {note}</span>}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Fold({ title, note, open: initial = false, children, id }: { title: ReactNode; note?: ReactNode; open?: boolean; children: ReactNode; id?: string }) {
  const [open, setOpen] = useState(() => { try { const v = id && localStorage.getItem(`delf-b2.fold.${id}`); return v ? v === "1" : initial; } catch { return initial; } });
  const flip = () => { setOpen(!open); try { if (id) localStorage.setItem(`delf-b2.fold.${id}`, open ? "0" : "1"); } catch { /* not remembered */ } };
  return (
    <div className="mb-5">
      <button type="button" aria-expanded={open} onClick={flip} className="flex w-full items-center gap-1.5 border-b border-line pb-1.5 text-left text-[13px] font-semibold text-ink-2 hover:text-ink">
        <ChevronDown size={15} className={cx("shrink-0 text-muted", !open && "-rotate-90")} />
        <span>{title}{note != null && <span className="num font-normal text-muted"> · {note}</span>}</span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: sec(0.28), ease: EASE }} className="-mx-[10px] overflow-hidden px-[10px]">
            <div className="pt-2">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Reveal({ show, children }: { show: boolean; children: ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: sec(0.34), ease: EASE }} className="overflow-hidden">
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Segmented<T extends string | number>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  const id = useId();
  return (
    <div role="group" aria-label={label} className="inline-flex max-w-full rounded-[10px] bg-hover p-[3px]">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={cx("press relative rounded-[7px] px-2.5 py-1 text-[13px] whitespace-nowrap", value === o.value ? "text-ink font-medium" : "text-muted hover:text-ink")}>
          {value === o.value && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-[7px] bg-surface shadow-card" transition={{ duration: sec(0.32), ease: EASE }} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function DoneMark({ on, color = "var(--accent)" }: { on: boolean; color?: string }) {
  return (
    <span aria-hidden="true" className="relative inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px]"
      style={{ borderColor: on ? color : "var(--line-strong)", background: on ? color : "transparent" }}>
      {on && <svg viewBox="0 0 16 16" width={14} height={14} fill="none"><path d="M3.5 8.5l3 3 6-7" stroke="var(--surface)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="pen-stroke" style={{ ["--len" as string]: 16 }} /></svg>}
    </span>
  );
}

export const Dot = ({ skill, size = 8 }: { skill: string; size?: number }) => <span className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: COLOR[skill] }} />;

export function Bar({ value, color = "var(--accent)", className, label }: { value: number; color?: string; className?: string; label?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} className={cx("relative h-1.5 w-full overflow-hidden rounded-full bg-hover", className)}>
      <motion.div className="absolute inset-y-0 left-0 rounded-full" style={{ background: color }} initial={false} animate={{ width: `${pct}%` }} transition={{ duration: sec(0.6), ease: EASE }} />
    </div>
  );
}

function Wheel({ d, fresh }: { d: number; fresh: boolean }) {
  const [shown, setShown] = useState(fresh ? 0 : d);
  useEffect(() => {
    if (shown === d) return;
    let b = 0;
    const a = requestAnimationFrame(() => (b = requestAnimationFrame(() => setShown(d))));
    return () => { cancelAnimationFrame(a); cancelAnimationFrame(b); };
  }, [d, shown]);
  return (
    <span className="roll-cell"><span className="invisible">{d}</span>
      <span className="roll-wheel" style={{ transform: `translate3d(0, ${-shown * 10}%, 0)` }}>{"0123456789".split("").map((x) => <span key={x}>{x}</span>)}</span>
    </span>
  );
}
export function Roll({ text, className }: { text: string | number; className?: string }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const chars = Array.from(String(text)), n = chars.length;
  return (
    <span className={cx("roll num", className)}><span className="sr-only">{text}</span>
      <span aria-hidden="true">{chars.map((c, i) => (/\d/.test(c) ? <Wheel key={`d${n - i}`} d={+c} fresh={mounted} /> : <span key={`c${n - i}${c}`}>{c}</span>))}</span>
    </span>
  );
}

export function Ledger({ cells }: { cells: { label: string; value: ReactNode; sub?: ReactNode; tone?: "good" | "pen" }[] }) {
  return (
    <div className="mb-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line lg:grid-cols-4">
      {cells.map((c) => (
        <div key={c.label} className="bg-surface px-4 py-3.5 md:px-5 md:py-4">
          <div className="label">{c.label}</div>
          <div className={cx("num mt-1 text-[24px] font-semibold leading-tight md:text-[26px]", c.tone === "good" && "text-good", c.tone === "pen" && "text-pen")}>{c.value}</div>
          {c.sub && <div className="mt-0.5 text-[11.5px] text-muted">{c.sub}</div>}
        </div>
      ))}
    </div>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => <div className="rounded-xl border border-dashed border-line-strong px-4 py-6 text-center text-[13.5px] text-muted">{children}</div>;

export function Confirm({ children, onConfirm, className }: { children: ReactNode; onConfirm: () => void; className?: string }) {
  const [armed, setArmed] = useState(false);
  const t = useRef(0);
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <button type="button" className={cx("btn", armed ? "!bg-pen !text-white dark:!text-bg" : "btn-ghost text-pen", className)}
      onClick={() => { clearTimeout(t.current); if (armed) { setArmed(false); onConfirm(); } else { setArmed(true); t.current = window.setTimeout(() => setArmed(false), 3500); } }}>
      {armed ? "Tap again to confirm" : children}
    </button>
  );
}

/** An explanation in English and in French, following the language setting. */
export function Explain({ en, fr, className }: { en: string; fr: string; className?: string }) {
  const lang = useExplain();
  return (
    <div className={cx("space-y-1 text-[13.5px] leading-relaxed text-ink-2", className)}>
      {lang !== "fr" && en && <p><b className="label mr-1.5 !text-[10px]">EN</b>{en}</p>}
      {lang !== "en" && fr && <p lang="fr"><b className="label mr-1.5 !text-[10px]">FR</b>{fr}</p>}
    </div>
  );
}

export const SkillTag = ({ skill }: { skill: Skill }) => (
  <span className="inline-flex items-center gap-1.5 text-[12px] text-muted"><Dot skill={skill} size={7} />{SKILL_NAME[skill]}</span>
);

export function Chip({ on, onClick, children }: { on?: boolean; onClick?: () => void; children: ReactNode }) {
  return <button type="button" aria-pressed={on} onClick={onClick} className={cx("press rounded-full border px-2.5 py-0.5 text-[12.5px]", on ? "border-ink bg-ink text-bg" : "border-line text-ink-2 hover:bg-hover")}>{children}</button>;
}

// ——— Toasts ———
type Toast = { id: number; text: string };
let push: (t: string) => void = () => {};
export const toast = (t: string) => push(t);
export function Toasts() {
  const [list, setList] = useState<Toast[]>([]);
  useEffect(() => {
    let n = 0;
    push = (text) => { const id = ++n; setList((l) => [...l.slice(-2), { id, text }]); window.setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), 3000); };
    return () => { push = () => {}; };
  }, []);
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-20 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2 md:bottom-6">
      <AnimatePresence>
        {list.map((t) => (
          <motion.div key={t.id} layout initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0, transition: { duration: sec(0.34), ease: EASE } }} exit={{ opacity: 0, y: 28, transition: { duration: sec(0.3), ease: EASE } }}
            className="pointer-events-auto flex items-center gap-3 rounded-full bg-ink/90 py-2 pr-3 pl-4 text-[13.5px] whitespace-nowrap text-bg shadow-pop backdrop-blur-xl">
            {t.text}<button type="button" aria-label="Dismiss" className="opacity-60 hover:opacity-100" onClick={() => setList((l) => l.filter((x) => x.id !== t.id))}><X size={14} /></button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export const OkIcon = ({ size = 14 }: { size?: number }) => <Check size={size} strokeWidth={2.6} />;
export const later = (f: () => void, millis: number) => window.setTimeout(f, ms(millis));
