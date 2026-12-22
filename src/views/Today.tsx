import { ArrowRight, CalendarDays, Layers, RotateCcw } from "lucide-react";
import { useMemo } from "react";
import { newToday } from "../components/CardsSession";
import { dueRedo } from "../components/RedoSession";
import { COLOR, DoneMark, Dot, Empty, Fold, Page, Roll, Section } from "../components/ui";
import { usePack } from "../lib/content";
import { addDays, dayName, daysBetween, greeting, hours, longDate, shortDate } from "../lib/dates";
import { deal, decks } from "../lib/decks";
import { cx } from "../lib/motion";
import { SKILL_NAME, isStudyDay, schedule, sequence, weeks, type Item } from "../lib/plan";
import { useOpen } from "../lib/session";
import { queue } from "../lib/srs";
import { doneOn, setSetting, today, useExam, usePerWeek, useStore } from "../lib/store";

export function usePlan() {
  const pack = usePack();
  const state = useStore((s) => s);
  const exam = useExam();
  const week = usePerWeek();
  const items = useMemo(() => sequence(pack), [pack]);
  const done = doneOn(state);
  const plan = useMemo(() => schedule(items, done, today(), exam, week), [items, state.acts, state.units, state.works, state.mocks, exam, week]); // eslint-disable-line react-hooks/exhaustive-deps
  return { pack, state, exam, week, items, done, plan };
}

export function PlanRow({ x, done, live }: { x: Item; done: boolean; live?: boolean }) {
  const open = useOpen();
  return (
    <button type="button" onClick={() => open(x.open)} className={cx("row group flex w-[calc(100%+20px)] items-start gap-3 py-2.5 text-left hover:bg-hover", live && "bg-hover")}>
      <span className="pt-[1px]"><DoneMark on={done} color={COLOR[x.skill]} /></span>
      <span className="min-w-0 flex-1">
        <span className={cx("strike text-[14.5px] leading-snug", done && "strike-on")}>{x.title}</span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12px] text-muted"><span className="inline-flex items-center gap-1.5"><Dot skill={x.skill} size={7} />{SKILL_NAME[x.skill]}</span><span className="num">{x.min} min</span><span lang="fr" className="hidden truncate sm:inline">{x.sub}</span></span>
      </span>
      <ArrowRight size={15} className="mt-1 shrink-0 text-muted opacity-0 group-hover:opacity-100 max-md:opacity-100" />
    </button>
  );
}

export function Today() {
  const { pack, state, exam, week, done, plan, items } = usePlan();
  const open = useOpen();
  const t = today();
  const now = new Date();
  const left = daysBetween(t, exam);
  const mine = plan[0]?.date === t ? plan[0].items : [];
  const extra = items.filter((i) => done(i.id) === t && !mine.includes(i));
  const list = [...mine, ...extra];
  const todo = list.filter((i) => !done(i.id));
  const mins = todo.reduce((n, i) => n + i.min, 0);
  const deck = useMemo(() => deal(decks(pack, state.units)).map((f) => f.id), [pack, state.units]);
  const cards = queue(deck, state.cards, t, newToday()).length;
  const redo = dueRedo(pack, state.redo).length;
  const next = plan.find((d) => d.date > t && d.items.length);
  const wk = useMemo(() => weeks(plan, t), [plan, t]);
  const first = todo[0];
  const rest = !isStudyDay(t, week);
  const spent = state.days[t]?.v ?? 0;

  const summary = left < 0 ? "The exam date has passed. Set a new one, or keep practising." : left === 0 ? "It’s exam day. Breathe, arrive early, and trust the work." : left <= 2 ? "Rest, look over your cards, sleep well. The work is done."
    : list.length && !todo.length ? "Everything on today’s list is done. Anything more is a bonus." : rest && !list.length ? "Rest day. A few cards are enough." : `About ${hours(mins)} of work today${cards ? `, then ${cards} card${cards === 1 ? "" : "s"}` : ""}.`;
  return (
    <Page>
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="label mb-1.5">{longDate(t)}</div>
          <h1 className="display text-[38px] leading-[1.02] font-semibold md:text-[46px]">{greeting(now.getHours())}.</h1>
          <p className="mt-2 max-w-[640px] text-[15px] text-ink-2">{summary}</p>
        </div>
        {first && <button type="button" className="btn btn-primary" onClick={() => open(first.open)}>{state.settings.seen ? "Carry on" : "Start"}<ArrowRight size={15} /></button>}
      </div>
      <div className="grid grid-cols-1 gap-x-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div>
          <Section title="Today’s list" note={list.length ? `${list.length - todo.length} of ${list.length}` : undefined}>
            {list.length ? <div>{list.map((x) => <PlanRow key={x.id} x={x} done={!!done(x.id)} live={x === first} />)}</div> : <Empty>{rest ? "Rest day. Enjoy it, or pick something below." : "Nothing left on the plan. Redo what felt hard, or try a mock exam."}</Empty>}
          </Section>
          {next && <Section title={dayName(next.date, t)} note={hours(next.items.reduce((n, i) => n + i.min, 0))}>{next.items.slice(0, 4).map((x) => <div key={x.id} className="flex items-center gap-2.5 py-1 text-[14px] text-ink-2"><Dot skill={x.skill} /><span className="truncate">{x.title}</span></div>)}</Section>}
        </div>
        <div>
          <div className="card mb-8 p-4 md:p-5">
            <div className="flex items-start justify-between gap-3">
              <div><div className="label">Exam in</div><div className="mt-1 flex items-end gap-1.5 leading-none"><Roll text={Math.max(0, left)} className={cx("text-[44px] leading-none font-semibold", left <= 14 && left >= 0 && "text-pen")} /><span className="text-[22px] leading-none text-muted">day{left === 1 ? "" : "s"}</span></div></div>
              <CalendarDays size={18} className="text-muted" />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <label className="block"><span className="label mb-1 block">Exam date</span><input type="date" className="field num" value={exam} min={addDays(t, 1)} onChange={(e) => e.target.value && setSetting("exam", e.target.value)} /></label>
              <label className="block"><span className="label mb-1 block">Study days a week</span><select className="field" value={week} onChange={(e) => setSetting("week", +e.target.value)}><option value={5}>5, weekends off</option><option value={6}>6, Sundays off</option><option value={7}>Every day</option></select></label>
            </div>
            <p className="mt-2 text-[12px] text-muted">{state.settings.exam ? "The plan reshapes itself around this date, and around any day you skip." : "I guessed three months from today. Put in the real date and the plan reshapes itself."}</p>
          </div>
          <Section title="Keep it fresh">
            <Quick icon={<Layers size={16} />} title="Cards" sub={cards ? `${cards} waiting` : "None due. Nice."} on={cards > 0} onClick={() => open({ k: "cards" })} />
            <Quick icon={<RotateCcw size={16} />} title="Second chances" sub={redo ? `${redo} question${redo === 1 ? "" : "s"} you missed` : "Nothing to redo today."} on={redo > 0} onClick={() => open({ k: "redo" })} />
            {spent >= 1 && <p className="num mt-2 text-[12.5px] text-muted">{hours(spent)} studied today.</p>}
          </Section>
          <Section title="The road to the exam" action={<a href="#progress" className="text-[12.5px] text-muted hover:text-ink">Progress →</a>}>
            {wk.slice(0, 13).map((w) => (
              <Fold key={w.from} title={w.n === 0 ? "This week" : `Week of ${shortDate(w.from).replace(/^\w+ /, "")}`} note={`${hours(w.items.reduce((n, i) => n + i.min, 0))}`}>
                <ul>{w.items.map((x) => <li key={x.id}><button type="button" onClick={() => open(x.open)} className="flex w-full items-center gap-2.5 py-1 text-left text-[13.5px] text-ink-2 hover:text-ink"><Dot skill={x.skill} /><span className="truncate">{x.title}</span></button></li>)}</ul>
              </Fold>
            ))}
            {wk.length > 13 && <p className="text-[12.5px] text-muted">And {wk.length - 13} more after that.</p>}
          </Section>
        </div>
      </div>
    </Page>
  );
}

function Quick({ icon, title, sub, on, onClick }: { icon: React.ReactNode; title: string; sub: string; on: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="row flex w-[calc(100%+20px)] items-center gap-3 py-2.5 text-left hover:bg-hover">
      <span className={cx("inline-flex h-8 w-8 items-center justify-center rounded-lg", on ? "bg-accent-soft text-accent" : "bg-hover text-muted")}>{icon}</span>
      <span className="flex-1"><span className="block text-[14.5px] leading-snug">{title}</span><span className="block text-[12px] text-muted">{sub}</span></span>
      <ArrowRight size={15} className="text-muted" />
    </button>
  );
}
