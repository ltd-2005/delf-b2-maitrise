import { ArrowRight } from "lucide-react";
import { Bar, COLOR, Dot, Explain, Page, PageHeader, Roll, Section } from "../components/ui";
import { usePack } from "../lib/content";
import { cx } from "../lib/motion";
import { SKILLS, SKILL_NAME } from "../lib/plan";
import { fmt, verdict } from "../lib/score";
import { useOpen } from "../lib/session";
import { useStore } from "../lib/store";
import { both } from "../lib/text";

const TIME = { co: "30 min", ce: "1 h", pe: "1 h", po: "30 + 20 min" };

export function Mocks() {
  const pack = usePack();
  const open = useOpen();
  const mocks = useStore((s) => s.mocks);
  return (
    <Page>
      <PageHeader eyebrow="Épreuves blanches" title="Dress rehearsal" lede="Two complete exams, without help. Pass with 50 out of 100, and at least 5 out of 25 in every part. Do the parts one at a time, or all in one morning." />
      <div className="mb-8 grid gap-5 lg:grid-cols-2">
        {([1, 2] as const).filter((n) => pack.units.some((u) => u.mock === n)).map((n) => {
          const parts = Object.fromEntries(SKILLS.map((k) => [k, mocks[`${n}:${k}`]?.score]).filter(([, v]) => v !== undefined)) as Record<string, number>;
          const v = verdict(parts), any = Object.keys(parts).length > 0;
          return (
            <div key={n} className="card p-4 md:p-5">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div><h2 className="display text-[22px] font-semibold">Mock exam {n}</h2><p className="text-[12.5px] text-muted">{n === 1 ? "Best a month before the exam" : "Best in the last week"}</p></div>
                {any && <div className="text-right leading-none"><Roll text={fmt(v.total)} className="text-[34px] font-semibold" /><span className="num text-[16px] text-muted">/{v.complete ? 100 : Object.keys(parts).length * 25}</span>{v.complete && <div className={cx("mt-1.5 text-[12.5px] font-semibold", v.pass ? "text-good" : "text-pen")}>{v.pass ? "That’s a pass" : v.low.length ? `${v.low.map((k) => SKILL_NAME[k as "co"]).join(" and ")} under 5` : "Not there yet"}</div>}</div>}
              </div>
              {SKILLS.map((k) => { const m = mocks[`${n}:${k}`]; return (
                <button key={k} type="button" onClick={() => open({ k: "mock", n, part: k })} className="row flex w-[calc(100%+20px)] items-center gap-3 py-2.5 text-left hover:bg-hover">
                  <Dot skill={k} /><span className="w-[84px] text-[14.5px]">{SKILL_NAME[k]}</span>
                  {m ? <><Bar value={m.score / 25} color={COLOR[k]} label={SKILL_NAME[k]} className="flex-1" /><span className="num w-[56px] text-right text-[13.5px]">{fmt(m.score)}/25</span></> : <><span className="num flex-1 text-[12.5px] text-muted">{TIME[k]}</span><ArrowRight size={15} className="text-muted" /></>}
                </button>); })}
            </div>
          );
        })}
      </div>
      <Section title="On exam day"><ul className="grid grid-cols-1 gap-x-10 gap-y-3 md:grid-cols-2">{pack.day.map((d) => { const [fr, en] = both(d); return <li key={d}><Explain en={en} fr={fr} /></li>; })}</ul></Section>
    </Page>
  );
}
