import { useEffect, useMemo, useRef, useState } from "react";
import { usePack } from "../lib/content";
import { decks } from "../lib/decks";
import { CHAPTERS, STEPS } from "../lib/chapters";
import { cx } from "../lib/motion";
import { mockName, mocksOf } from "../lib/mocks";
import { SKILL_NAME, SKILLS } from "../lib/plan";
import { go as goTo } from "../lib/route";
import { useOpen } from "../lib/session";
import { getState } from "../lib/store";
import { noAccents } from "../lib/text";

interface Hit { id: string; label: string; hint: string; run: () => void; key: string }

export function Palette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pack = usePack();
  const go = useOpen();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const all = useMemo<Hit[]>(() => {
    const h = (id: string, label: string, hint: string, run: () => void, extra = ""): Hit => ({ id, label, hint, run, key: noAccents(`${label} ${hint} ${extra}`) });
    return [
      ...CHAPTERS.map((c) => h(c.slug, `${c.n}. ${c.fr}`, c.en, () => goTo({ p: "chapter", skill: c.skill }))),
      h("mocks", "5. Épreuves blanches", "Mock exams", () => goTo({ p: "mocks" })), h("review", "Flashcards", "Page", () => goTo({ p: "review" }), "review cards"), h("quiz", "Random quiz", "Page", () => goTo({ p: "quiz" }), "mcq test shuffle"), h("progress", "Progress and settings", "Page", () => goTo({ p: "progress" })),
      ...CHAPTERS.flatMap((c) => STEPS.map((x) => h(`${c.slug}.${x.id}`, `${c.en}: ${x.fr}`, "Chapter", () => goTo({ p: "chapter", skill: c.skill, step: x.id }), x.en))),
      h("cards!", "Review cards", "Now", () => go({ k: "cards" })), h("redo!", "Second chances", "Now", () => go({ k: "redo" }), "mistakes redo"),
      ...pack.units.filter((u) => !u.mock).map((u) => h(u.id, u.en, SKILL_NAME[u.skill], () => go({ k: "unit", id: u.id }), u.title)),
      ...pack.writing.filter((w) => !w.id.startsWith("m")).map((w) => h(w.id, w.en, "Writing", () => go({ k: "write", id: w.id }), w.fr)),
      ...pack.speaking.filter((w) => !w.id.startsWith("m")).map((w) => h(w.id, w.en, "Speaking", () => go({ k: "speak", id: w.id }), w.title)),
      ...mocksOf(pack).flatMap((n) => SKILLS.map((k) => h(`m${n}${k}`, `${mockName(n)}, ${SKILL_NAME[k].toLowerCase()}`, "Exam", () => go({ k: "mock", n, part: k })))),
      ...pack.acts.map((a) => h(a.id, a.en, SKILL_NAME[a.skill], () => go({ k: "act", id: a.id }), `${a.fr} ${a.stage}`)),
      ...pack.extra.sets.map((x) => h(x.id, x.en, "Quick exercise", () => go({ k: "set", id: x.id }), x.fr)),
      ...decks(pack, getState().units).map((d) => h(d.id, d.title, "Cards", () => go({ k: "cards", deck: d.id }), d.sub)),
    ];
  }, [pack, go]);
  const hits = useMemo(() => { const w = noAccents(q).split(" ").filter(Boolean); return (w.length ? all.filter((x) => w.every((t) => x.key.includes(t))) : all.slice(0, 7)).slice(0, 40); }, [all, q]);
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = box.current; if (open) { setQ(""); setSel(0); if (!d?.open) d?.showModal(); input.current?.focus(); } else if (d?.open) d.close(); }, [open]);
  useEffect(() => { setSel(0); }, [q]);
  useEffect(() => { list.current?.children[sel]?.scrollIntoView({ block: "nearest" }); }, [sel]);
  const run = (h?: Hit) => { if (!h) return; onClose(); setTimeout(h.run, 0); };
  return (
    <dialog ref={box} aria-label="Find" onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} className="!mt-[12vh] !w-[min(600px,calc(100vw-24px))] overflow-hidden !p-0">
      {open && (
        <>
          <input ref={input} value={q} aria-label="Search" onChange={(e) => setQ(e.target.value)} placeholder="Find a chapter or an exercise" className="w-full border-b border-line bg-transparent px-5 py-4 text-[1.1rem] outline-none placeholder:text-muted"
            onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(hits.length - 1, s + 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); } else if (e.key === "Enter") run(hits[sel]); }} />
          <div ref={list} className="max-h-[56vh] overflow-y-auto overscroll-contain p-2">
            {hits.map((h, i) => <button key={h.id} type="button" onMouseMove={() => setSel(i)} onClick={() => run(h)} className={cx("flex min-h-11 w-full items-center gap-4 rounded-[10px] px-3 py-2 text-left", i === sel && "bg-sunk")}><span className="min-w-0 flex-1 truncate font-semibold">{h.label}</span><span className="meta shrink-0">{h.hint}</span></button>)}
            {!hits.length && <p className="px-3 py-8 text-center text-muted">Nothing by that name.</p>}
          </div>
        </>
      )}
    </dialog>
  );
}
