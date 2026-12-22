import { AnimatePresence, motion } from "motion/react";
import { CornerDownLeft, FileText, Layers, RotateCcw, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePack } from "../lib/content";
import { decks } from "../lib/decks";
import { EASE, cx, sec } from "../lib/motion";
import { NAV } from "../lib/nav";
import { SKILL_NAME, SKILLS } from "../lib/plan";
import { scrollToSection } from "../lib/scroll-spy";
import { useOpen } from "../lib/session";
import { getState } from "../lib/store";
import { noAccents } from "../lib/text";

interface Hit { id: string; label: string; hint: string; icon: LucideIcon; run: () => void; key: string }

export function Palette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pack = usePack();
  const go = useOpen();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const all = useMemo<Hit[]>(() => {
    const h = (id: string, label: string, hint: string, icon: LucideIcon, run: () => void, extra = ""): Hit => ({ id, label, hint, icon, run, key: noAccents(`${label} ${hint} ${extra}`) });
    return [
      ...NAV.map((n) => h(n.id, n.label, "Go to", n.icon, () => scrollToSection(n.id))),
      h("cards!", "Review cards", "Now", Layers, () => go({ k: "cards" })), h("redo!", "Second chances", "Now", RotateCcw, () => go({ k: "redo" }), "mistakes redo"),
      ...pack.units.filter((u) => !u.mock).map((u) => h(u.id, u.en, SKILL_NAME[u.skill], FileText, () => go({ k: "unit", id: u.id }), u.title)),
      ...pack.writing.filter((w) => !w.id.startsWith("m")).map((w) => h(w.id, w.en, "Writing", FileText, () => go({ k: "write", id: w.id }), w.fr)),
      ...pack.speaking.filter((w) => !w.id.startsWith("m")).map((w) => h(w.id, w.en, "Speaking", FileText, () => go({ k: "speak", id: w.id }), w.title)),
      ...([1, 2] as const).flatMap((n) => SKILLS.map((k) => h(`m${n}${k}`, `Mock exam ${n}, ${SKILL_NAME[k].toLowerCase()}`, "Exam", FileText, () => go({ k: "mock", n, part: k })))),
      ...pack.acts.map((a) => h(a.id, a.en, SKILL_NAME[a.skill], FileText, () => go({ k: "act", id: a.id }), `${a.fr} ${a.stage}`)),
      ...decks(pack, getState().units).map((d) => h(d.id, d.title, "Cards", Layers, () => go({ k: "cards", deck: d.id }), d.sub)),
    ];
  }, [pack, go]);
  const hits = useMemo(() => { const w = noAccents(q).split(" ").filter(Boolean); return (w.length ? all.filter((x) => w.every((t) => x.key.includes(t))) : all.slice(0, NAV.length + 2)).slice(0, 40); }, [all, q]);
  useEffect(() => { if (open) { setQ(""); setSel(0); requestAnimationFrame(() => input.current?.focus()); } }, [open]);
  useEffect(() => { setSel(0); }, [q]);
  useEffect(() => { list.current?.children[sel]?.scrollIntoView({ block: "nearest" }); }, [sel]);
  const run = (h?: Hit) => { if (!h) return; onClose(); setTimeout(h.run, 0); };
  return (
    <AnimatePresence>
      {open && (
        <div data-scroll-contain className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[14vh]">
          <motion.div className="absolute inset-0 bg-[var(--scrim)]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div role="dialog" aria-modal="true" aria-label="Jump to" initial={{ opacity: 0, scale: 0.97, y: -8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: sec(0.26), ease: EASE }} className="relative w-full max-w-[540px] overflow-hidden rounded-2xl border border-line bg-surface shadow-pop dark:border-[var(--hairline)]">
            <input ref={input} value={q} aria-label="Search" onChange={(e) => setQ(e.target.value)} placeholder="Go somewhere, or find an exercise" className="w-full border-b border-line bg-transparent px-4 py-3.5 text-[16px] outline-none placeholder:text-muted"
              onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(hits.length - 1, s + 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); } else if (e.key === "Enter") run(hits[sel]); else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); onClose(); } }} />
            <div ref={list} className="max-h-[50vh] overflow-y-auto overscroll-contain p-1.5">
              {hits.map((h, i) => <button key={h.id} type="button" onMouseMove={() => setSel(i)} onClick={() => run(h)} className={cx("flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-left text-[14px]", i === sel && "bg-hover")}><h.icon size={16} className="shrink-0 text-muted" /><span className="min-w-0 flex-1 truncate">{h.label}</span><span className="text-[12px] text-muted">{h.hint}</span>{i === sel && <CornerDownLeft size={13} className="text-muted" />}</button>)}
              {!hits.length && <p className="px-3 py-6 text-center text-[13.5px] text-muted">Nothing by that name.</p>}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
