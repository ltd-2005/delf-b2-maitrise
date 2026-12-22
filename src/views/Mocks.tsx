import { num } from "../components/Questions";
import { List, Section } from "../components/ui";
import { usePack } from "../lib/content";
import { cx } from "../lib/motion";
import { SKILLS, SKILL_NAME } from "../lib/plan";
import { verdict } from "../lib/score";
import { useOpen } from "../lib/session";
import { useStore } from "../lib/store";

const TIME = { co: "About 30 minutes", ce: "1 hour", pe: "1 hour", po: "30 minutes to prepare, 20 to speak" };
const FR = { co: "Compréhension de l’oral", ce: "Compréhension des écrits", pe: "Production écrite", po: "Production orale" };

export function Mocks() {
  const pack = usePack();
  const open = useOpen();
  const mocks = useStore((s) => s.mocks);
  const have = ([1, 2] as const).filter((n) => pack.units.some((u) => u.mock === n));
  return (
    <>
      <p className="meta font-bold">Chapter 5</p>
      <h1 lang="fr" className="h1 mt-1">Épreuves blanches</h1>
      <p className="lede">Two complete exams, with no help. You pass with 50 out of 100 and at least 5 out of 25 in every paper. Sit the papers one at a time, or all in one morning.</p>
      {!have.length && <div className="empty mt-8">The mock exams come with the full course file.</div>}
      {have.map((n) => {
        const parts = Object.fromEntries(SKILLS.map((k) => [k, mocks[`${n}:${k}`]?.score]).filter(([, v]) => v !== undefined)) as Record<string, number>;
        const v = verdict(parts), sat = Object.keys(parts).length, first = SKILLS.find((k) => !mocks[`${n}:${k}`]);
        return (
          <Section key={n} title={<span className="text-[1.7rem]">Mock exam {n}</span>} sub={n === 1 ? "Best about a month before the exam" : "Best in the last week"}
            action={sat > 0 && <p className="text-right"><span className="tnum text-[2.4rem] leading-none font-extrabold tracking-tight">{num(v.total)}</span><span className="meta tnum"> / {sat * 25}</span>{v.complete && <span className={cx("block font-bold", v.pass ? "text-good" : "text-bad")}>{v.pass ? "That’s a pass" : v.low.length ? `${v.low.map((k) => SKILL_NAME[k as "co"]).join(" and ")} under 5` : "Not a pass yet"}</span>}</p>}>
            <div className="rows">{SKILLS.map((k, i) => { const m = mocks[`${n}:${k}`]; return (
              <button key={k} type="button" className="rowbtn" onClick={() => open({ k: "mock", n, part: k })}><span className="big">{i + 1}</span><span className="min-w-0"><span className="ttl block">{SKILL_NAME[k]}</span><span className="meta block"><span lang="fr">{FR[k]}</span>. {TIME[k]}</span></span>
                <span className={cx("tnum font-bold whitespace-nowrap", m && (m.score >= 12.5 ? "text-good" : "text-bad"))}>{m ? `${num(m.score)}/25` : ""}</span></button>); })}
            </div>
            <button type="button" className="btn btn-main mt-6" onClick={() => open({ k: "mock", n, part: first ?? "co" })}>{!first ? "Sit it again" : sat ? `Next paper: ${SKILL_NAME[first].toLowerCase()}` : `Start mock exam ${n}`}</button>
          </Section>
        );
      })}
      <Section title={<span lang="fr">Le jour de l’examen</span>} sub="On the day"><List items={pack.day} /></Section>
    </>
  );
}
