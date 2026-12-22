import { ArrowRight } from "lucide-react";
import { useMemo } from "react";
import { COLOR, DoneMark, Explain, Fold, Page, PageHeader, Section } from "../components/ui";
import { usePack } from "../lib/content";
import { cx } from "../lib/motion";
import { fmt, gridTotal } from "../lib/score";
import { useOpen } from "../lib/session";
import { put, useStore } from "../lib/store";
import { both } from "../lib/text";
import type { Open, Skill } from "../lib/types";

const COPY: Record<Skill, { eyebrow: string; title: string; lede: string; facts: [string, string][]; practice: string }> = {
  co: { eyebrow: "Compréhension de l’oral", title: "Train your ear", lede: "Radio reports, interviews and debates at normal speed. Begin with the skills, one at a time, then listen under exam conditions.", facts: [["Time", "about 30 min"], ["Points", "25"], ["Exercises 1 and 2", "7 questions, heard twice"], ["Exercise 3", "6 questions, heard once"]], practice: "Exam practice" },
  ce: { eyebrow: "Compréhension des écrits", title: "Read between the lines", lede: "Press articles and opinions. You learn to find the angle, the tone and the one sentence that proves the answer.", facts: [["Time", "1 hour, 20 min a text"], ["Points", "25"], ["Exercises 1 and 2", "press articles, 7 questions"], ["Exercise 3", "three opinions, 6 questions"]], practice: "Exam practice" },
  pe: { eyebrow: "Production écrite", title: "Take a position in writing", lede: "A formal letter, an article or a forum post of 250 words that argues a point of view. Build the pieces, then write whole texts against the clock.", facts: [["Time", "1 hour"], ["Points", "25"], ["Length", "250 words or more"], ["Counted as words", "anything between two spaces"]], practice: "Full writing tasks" },
  po: { eyebrow: "Production orale", title: "Say it and defend it", lede: "You draw a short article, prepare for 30 minutes, present a view for 5 to 7, then debate it with the examiner.", facts: [["Preparation", "30 min"], ["Exam", "about 20 min"], ["Monologue", "7 points"], ["Debate", "6 points"], ["Language overall", "12 points"]], practice: "Full topics" },
};
const STATES = ["Not yet", "Sometimes", "Yes"];

export function SkillView({ skill }: { skill: Skill }) {
  const pack = usePack();
  const open = useOpen();
  const s = useStore((x) => x);
  const c = COPY[skill];
  const stages = useMemo(() => {
    const m = new Map<string, typeof pack.acts>();
    for (const a of pack.acts) if (a.skill === skill) m.set(a.stage, [...(m.get(a.stage) ?? []), a]);
    return [...m];
  }, [pack, skill]);
  const acts = pack.acts.filter((a) => a.skill === skill);
  const doneActs = acts.filter((a) => s.acts[a.id]).length;

  const tasks: { id: string; title: string; sub: string; score?: string; done: boolean; tag: string; open: Open }[] =
    skill === "co" || skill === "ce"
      ? pack.units.filter((u) => u.skill === skill && !u.mock).map((u) => { const r = s.units[u.id]; return { id: u.id, title: u.en, sub: u.title, done: !!r, score: r && `${r.best}/${r.of}`, tag: skill === "co" ? (u.q.length === 6 ? "Three short documents" : "One long document") : u.q.length === 6 ? "Three opinions" : "Press article", open: { k: "unit", id: u.id } }; })
      : skill === "pe"
        ? pack.writing.filter((w) => !w.id.startsWith("m")).map((w) => { const r = s.works[w.id]; return { id: w.id, title: w.en, sub: w.fr, done: !!r?.on, score: r?.grid ? `${fmt(gridTotal(r.grid, pack.grid.pe))}/25` : r ? "Draft" : undefined, tag: { lettre: "Formal letter", article: "Article", forum: "Forum post" }[w.kind] ?? w.kind, open: { k: "write", id: w.id } }; })
        : pack.speaking.filter((w) => !w.id.startsWith("m")).map((w) => { const r = s.works[w.id]; return { id: w.id, title: w.en, sub: w.title, done: !!r?.on, score: r?.grid ? `${fmt(gridTotal(r.grid, pack.grid.po))}/25` : r ? "Notes" : undefined, tag: "Monologue and debate", open: { k: "speak", id: w.id } }; });
  const nextAct = acts.find((a) => !s.acts[a.id]);
  const nextTask = tasks.find((t) => !t.done);
  const next: Open | undefined = nextAct ? { k: "act", id: nextAct.id } : nextTask?.open;

  return (
    <Page>
      <PageHeader eyebrow={c.eyebrow} title={c.title} lede={c.lede} actions={next && <button type="button" className="btn btn-primary" onClick={() => open(next)}>{doneActs ? "Carry on" : "Start"}<ArrowRight size={15} /></button>} />
      <div className="grid grid-cols-1 gap-x-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div>
          <Section title="Skills, step by step" note={`${doneActs} of ${acts.length}`}>
            <div className="pt-1">
              {stages.map(([stage, list]) => {
                const d = list.filter((a) => s.acts[a.id]).length;
                return (
                  <Fold key={stage} id={`${skill}.${stage}`} title={<span lang="fr">{stage}</span>} note={`${d}/${list.length}`} open={list.some((a) => a.id === nextAct?.id) || (!nextAct && list === stages[0][1])}>
                    {list.map((a) => { const r = s.acts[a.id]; return (
                      <button key={a.id} type="button" onClick={() => open({ k: "act", id: a.id })} className="row flex w-[calc(100%+20px)] items-start gap-3 py-2 text-left hover:bg-hover">
                        <span className="pt-[1px]"><DoneMark on={!!r} color={COLOR[skill]} /></span>
                        <span className="min-w-0 flex-1"><span className="block text-[14.5px] leading-snug">{a.en}</span><span lang="fr" className="block text-[12px] text-muted">{a.fr}</span></span>
                        {r && <span className={cx("num pt-0.5 text-[12.5px]", r.ok / r.of >= 0.7 ? "text-good" : "text-muted")}>{fmt(r.ok)}/{r.of}</span>}
                      </button>); })}
                  </Fold>
                );
              })}
            </div>
          </Section>
          <Section title={c.practice} note={`${tasks.filter((t) => t.done).length} of ${tasks.length}`}>
            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
              {tasks.map((t, i) => (
                <button key={t.id} type="button" onClick={() => open(t.open)} className="card flex flex-col p-4 text-left">
                  <span className="mb-2 flex items-center justify-between gap-2 text-[12px] text-muted"><span><span className="num">{i + 1}</span> · {t.tag}</span>{t.score && <span className="num font-semibold text-ink">{t.score}</span>}</span>
                  <span className="text-[15px] leading-snug font-semibold">{t.title}</span>
                  <span lang="fr" className="mt-1 line-clamp-2 text-[13px] text-ink-2">{t.sub}</span>
                </button>
              ))}
            </div>
          </Section>
        </div>
        <div>
          <Section title="On the day"><dl className="space-y-1.5 text-[13.5px]">{c.facts.map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-muted">{k}</dt><dd className="num text-right">{v}</dd></div>)}</dl></Section>
          <Section title="Good habits"><ul className="space-y-3">{pack.strat[skill].map((x) => { const [fr, en] = both(x); return <li key={x}><Explain en={en} fr={fr} /></li>; })}</ul></Section>
          <Section title="Can you do this yet?">
            <ul className="space-y-3.5">{pack.self[skill].map((x, i) => { const [fr, en] = both(x); const id = `${skill}.${i}`, v = s.self[id]?.v; return (
              <li key={x}><Explain en={en} fr={fr} /><div className="mt-1.5 flex gap-1.5">{STATES.map((l, k) => <button key={l} type="button" aria-pressed={v === k} onClick={() => put("self", id, { at: Date.now(), v: k })} className={cx("press rounded-full border px-2.5 py-0.5 text-[12px]", v === k ? (k === 2 ? "border-good bg-good-soft text-good" : "border-ink bg-ink text-bg") : "border-line text-ink-2 hover:bg-hover")}>{l}</button>)}</div></li>); })}</ul>
          </Section>
        </div>
      </div>
    </Page>
  );
}
