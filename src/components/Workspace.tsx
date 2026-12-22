import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { usePack } from "../lib/content";
import { EASE, sec } from "../lib/motion";
import { SKILL_NAME } from "../lib/plan";
import { logTime } from "../lib/store";
import type { Open, Pack } from "../lib/types";
import { ActivityView } from "./ActivityView";
import { CardsSession } from "./CardsSession";
import { MockPart } from "./MockPart";
import { RedoSession } from "./RedoSession";
import { SpeakingStudio } from "./SpeakingStudio";
import { UnitView } from "./UnitView";
import { WritingStudio } from "./WritingStudio";
import { Dot } from "./ui";

function describe(o: Open, pack: Pack): { title: string; sub: string; skill?: string } | null {
  if (o.k === "unit") { const u = pack.units.find((x) => x.id === o.id); return u ? { title: u.en, sub: `${SKILL_NAME[u.skill]} · ${u.title}`, skill: u.skill } : null; }
  if (o.k === "act") { const a = pack.acts.find((x) => x.id === o.id); return a ? { title: a.en, sub: `${SKILL_NAME[a.skill]} · ${a.stage}`, skill: a.skill } : null; }
  if (o.k === "write") { const w = pack.writing.find((x) => x.id === o.id); return w ? { title: w.en, sub: `Writing · ${w.fr}`, skill: "pe" } : null; }
  if (o.k === "speak") { const s = pack.speaking.find((x) => x.id === o.id); return s ? { title: s.en, sub: "Speaking · monologue and debate", skill: "po" } : null; }
  if (o.k === "mock") return { title: `Mock exam ${o.n}`, sub: SKILL_NAME[o.part], skill: o.part };
  if (o.k === "redo") return { title: "Second chances", sub: "Questions you missed" };
  return { title: "Cards", sub: "Phrases and words that come back when you need them" };
}

function Body({ o, onClose }: { o: Open; onClose: () => void }) {
  const pack = usePack();
  switch (o.k) {
    case "unit": return <UnitView u={pack.units.find((x) => x.id === o.id)!} />;
    case "act": return <ActivityView a={pack.acts.find((x) => x.id === o.id)!} />;
    case "write": return <WritingStudio w={pack.writing.find((x) => x.id === o.id)!} />;
    case "speak": return <SpeakingStudio s={pack.speaking.find((x) => x.id === o.id)!} />;
    case "mock": return <MockPart n={o.n} part={o.part} onClose={onClose} />;
    case "redo": return <RedoSession />;
    case "cards": return <CardsSession deck={o.deck} />;
  }
}

/** Counts study time while something is open and you're there: ten idle minutes don't count, except while listening. */
function useStudyTime(on: boolean) {
  useEffect(() => {
    if (!on) return;
    let last = Date.now();
    const seen = () => { last = Date.now(); };
    const t = window.setInterval(() => { if (document.visibilityState === "visible" && Date.now() - last < 600000) logTime(0.5); }, 30000);
    for (const e of ["pointerdown", "keydown", "wheel", "touchstart"]) addEventListener(e, seen, { passive: true });
    return () => { clearInterval(t); for (const e of ["pointerdown", "keydown", "wheel", "touchstart"]) removeEventListener(e, seen); };
  }, [on]);
}

export function Workspace({ open, onClose }: { open: Open | null; onClose: () => void }) {
  const pack = usePack();
  const info = open && describe(open, pack);
  const box = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);
  useStudyTime(!!info);
  const isOpen = !!info;
  useEffect(() => {
    if (!isOpen) return;
    back.current = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const was = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented && !(e.target as Element)?.closest?.("textarea,input")) onClose();
      if (e.key === "Tab" && box.current) {
        const f = [...box.current.querySelectorAll<HTMLElement>("button:not(:disabled),a[href],input,textarea,select,[tabindex='0']")].filter((x) => x.offsetParent);
        if (!f.length) return;
        if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === box.current)) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    };
    addEventListener("keydown", key);
    return () => { removeEventListener("keydown", key); document.body.style.overflow = was; back.current?.focus?.({ preventScroll: true }); };
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <AnimatePresence>
      {open && info && (
        <div key="work" data-scroll-contain className="fixed inset-0 z-40 flex items-center justify-center md:p-5">
          <motion.div className="absolute inset-0 bg-[var(--scrim)]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={info.title}
            initial={{ opacity: 0, y: 28, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 28, scale: 0.98 }} transition={{ duration: sec(0.34), ease: EASE }} style={{ transformOrigin: "50% 100%" }}
            className="relative flex h-full w-full max-w-[1320px] flex-col overflow-clip bg-bg shadow-pop outline-none md:rounded-[18px] md:border md:border-line dark:md:border-[var(--hairline)]">
            <div className="flex shrink-0 items-center gap-3 border-b border-line px-4 py-3 md:px-8">
              {info.skill && <Dot skill={info.skill} size={10} />}
              <div className="min-w-0 flex-1"><h2 className="display truncate text-[18px] leading-tight font-semibold md:text-[20px]">{info.title}</h2><p className="truncate text-[12px] text-muted">{info.sub}</p></div>
              <button type="button" aria-label="Close" onClick={onClose} className="press inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-hover text-ink-2 hover:text-ink"><X size={17} /></button>
            </div>
            <Body key={JSON.stringify(open)} o={open} onClose={onClose} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
