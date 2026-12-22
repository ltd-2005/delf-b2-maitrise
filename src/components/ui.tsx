import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cx } from "../lib/motion";
import { useExplain } from "../lib/store";
import { both } from "../lib/text";

export const Check = ({ size = 14 }: { size?: number }) => <svg viewBox="0 0 16 16" width={size} height={size} fill="none" aria-hidden="true"><path d="M3 8.6l3.3 3.2L13 4.8" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
export const Cross = ({ size = 13 }: { size?: number }) => <svg viewBox="0 0 16 16" width={size} height={size} fill="none" aria-hidden="true"><path d="M3.8 3.8l8.4 8.4M12.200 3.8l-8.400 8.400" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" /></svg>;

export function Section({ title, sub, action, children, className }: { title: ReactNode; sub?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx("mt-12", className)}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2"><div><h2 className="h2">{title}</h2>{sub && <p className="meta mt-1">{sub}</p>}</div>{action}</div>
      {children}
    </section>
  );
}

/** Content that opens and closes under its own title. With an id, it remembers. */
export function Fold({ title, note, open: initial = false, children, id, className }: { title: ReactNode; note?: ReactNode; open?: boolean; children: ReactNode; id?: string; className?: string }) {
  const [open, setOpen] = useState(() => { try { const v = id && localStorage.getItem(`delf-b2.fold.${id}`); return v ? v === "1" : initial; } catch { return initial; } });
  const box = useId();
  const flip = () => { setOpen(!open); try { if (id) localStorage.setItem(`delf-b2.fold.${id}`, open ? "0" : "1"); } catch { /* not remembered */ } };
  return (
    <div className={cx("panel mb-3", className)}>
      <button type="button" aria-expanded={open} aria-controls={box} onClick={flip} className="flex min-h-[52px] w-full items-center gap-3 rounded-[inherit] px-4 py-2.5 text-left font-bold">
        <span className="min-w-0 flex-1">{title}{note != null && <span className="meta tnum ml-2 font-medium">{note}</span>}</span>
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true" className={cx("shrink-0 transition-transform", open && "rotate-180")}><path d="M3 5.500l5 5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <Reveal show={open} id={box}><div className="px-4 pt-1 pb-5">{children}</div></Reveal>
    </div>
  );
}

export const Reveal = ({ show, children, id }: { show: boolean; children: ReactNode; id?: string }) => <div id={id} className="fold" data-open={show || undefined}><div>{children}</div></div>;

export function Segmented<T extends string | number>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return <div role="group" aria-label={label} className="seg">{options.map((o) => <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>{o.label}</button>)}</div>;
}

export function Tick({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return <button type="button" role="checkbox" aria-checked={on} onClick={() => onChange(!on)} className="flex w-full items-start gap-3 rounded-md py-1.5 text-left"><span className="tick">{on && <Check />}</span><span className="min-w-0 flex-1">{children}</span></button>;
}

export function Meter({ value, label, className }: { value: number; label: string; className?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return <div role="progressbar" aria-label={label} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className={cx("meter", className)}><i style={{ width: `${pct}%` }} /></div>;
}

export const Empty = ({ children }: { children: ReactNode }) => <div className="empty">{children}</div>;

/** Two taps instead of a pop-up, for things you can't take back. */
export function Confirm({ children, onConfirm }: { children: ReactNode; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false);
  const t = useRef(0);
  useEffect(() => () => clearTimeout(t.current), []);
  return (
    <button type="button" className={cx("btn-small", armed && "!border-bad !bg-bad !text-surface")}
      onClick={() => { clearTimeout(t.current); if (armed) { setArmed(false); onConfirm(); } else { setArmed(true); t.current = window.setTimeout(() => setArmed(false), 3500); } }}>
      {armed ? "Tap again to confirm" : children}
    </button>
  );
}

export function Dialog({ open, title, children, onClose }: { open: boolean; title: string; children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (open && !d?.open) d?.showModal(); if (!open && d?.open) d.close(); }, [open]);
  return <dialog ref={ref} aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>{open && <><h2 className="h2 mb-2">{title}</h2>{children}</>}</dialog>;
}

/** An explanation in English and in French, following the language setting. */
export function Explain({ en, fr, className }: { en: string; fr: string; className?: string }) {
  const lang = useExplain();
  return (
    <div className={cx("space-y-1.5", className)}>
      {(lang !== "en" || !en) && fr && <p lang="fr">{fr}</p>}
      {(lang !== "fr" || !fr) && en && (en !== fr || lang === "en") && <p lang="en" className={cx(lang === "both" && fr && "text-[.94em] text-muted")}>{en}</p>}
    </div>
  );
}
/** The same, from a "French~English" pair. */
export function Pair({ s, className }: { s: string; className?: string }) { const [fr, en] = both(s); return <Explain fr={fr} en={en} className={className} />; }

export const List = ({ items }: { items: string[] }) => <ul className="space-y-3">{items.map((x) => <li key={x} className="flex gap-3"><span aria-hidden="true" className="mt-[10px] h-1.5 w-1.5 shrink-0 rounded-full bg-accent" /><Pair s={x} className="!space-y-0.5" /></li>)}</ul>;

let push: (t: string) => void = () => {};
export const toast = (t: string) => push(t);
export function Toasts() {
  const [t, set] = useState<{ id: number; text: string } | null>(null);
  useEffect(() => {
    let n = 0, timer = 0;
    push = (text) => { clearTimeout(timer); set({ id: ++n, text }); timer = window.setTimeout(() => set(null), 3000); };
    return () => { push = () => {}; clearTimeout(timer); };
  }, []);
  return <div aria-live="polite" className="pointer-events-none fixed inset-x-3 bottom-[76px] z-50 flex justify-center">{t && <div key={t.id} className="toast w-full max-w-[420px] rounded-[12px] bg-ink px-5 py-3 text-[.92rem] font-bold text-surface">{t.text}</div>}</div>;
}
