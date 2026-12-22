import { useMemo, useState } from "react";
import { useAudio } from "../lib/audio";
import { usePack } from "../lib/content";
import { redoId, useOpen } from "../lib/session";
import { isDue, review } from "../lib/srs";
import { examDate, getState, put, today, type State } from "../lib/store";
import type { Pack, Unit } from "../lib/types";
import { FrenchText } from "./FrenchText";
import { PlayerBar } from "./PlayerBar";
import { QuestionCard } from "./Questions";
import { Single, Split } from "./Split";

/** A missed question leaves the queue after three right answers, spread over about ten days. */
export const REDO_DONE = 4;
export function dueRedo(pack: Pack, redo: State["redo"]): { u: Unit; i: number }[] {
  const out: { u: Unit; i: number }[] = [];
  for (const u of pack.units) u.q.forEach((_, i) => { const c = redo[redoId(u.id, i)]; if (c && c.box < REDO_DONE && isDue(c, today())) out.push({ u, i }); });
  return out;
}

export function RedoSession() {
  const pack = usePack();
  const open = useOpen();
  const [list] = useState(() => dueRedo(pack, getState().redo));
  const [n, setN] = useState(0);
  const cur = list[n];
  if (!cur) return <Single><div className="py-14 text-center"><h3 className="display text-[24px] font-semibold">{list.length ? "All caught up." : "Nothing to redo today."}</h3><p className="mt-2 text-[14px] text-ink-2">Questions you miss come back here a day later.</p><button type="button" className="btn btn-primary mt-5" onClick={() => open(null)}>Close</button></div></Single>;
  return <One key={redoId(cur.u.id, cur.i)} u={cur.u} i={cur.i} n={n + 1} of={list.length} onNext={() => setN(n + 1)} />;
}

function One({ u, i, n, of, onNext }: { u: Unit; i: number; n: number; of: number; onNext: () => void }) {
  const pack = usePack();
  const q = u.q[i];
  const track = u.track ? pack.tracks[u.track] : undefined;
  const p = useAudio(u.track);
  const [a, setA] = useState<number | null>(null);
  const [focus, setFocus] = useState<{ i: number; key: number } | null>(null);
  const clip = useMemo<[number, number] | null>(() => (track && q.ev.length ? [Math.max(0, track.t[q.ev[0]][0] - 14), track.t[q.ev[q.ev.length - 1]][1] + 5] : null), [track, q]);
  const pick = (v: number) => {
    setA(v);
    const id = redoId(u.id, i);
    put("redo", id, review(getState().redo[id], v === q.a ? "good" : "again", today(), examDate(), Date.now()));
  };
  const paras = u.p ?? track?.p ?? [];
  const top = track && <div><PlayerBar p={p} times={track.t} />{clip && <button type="button" className="btn btn-line mt-2" disabled={!p.ready} onClick={() => p.playRange(clip[0], clip[1])}>Play the part that matters</button>}</div>;
  const left = (
    <div>
      <div className="label mb-1.5">{u.skill === "co" ? "Recording" : "Text"}</div>
      <h3 lang="fr" className="display mb-3 text-[19px] leading-snug font-semibold">{u.title}</h3>
      {(!track || a !== null) && <FrenchText paras={paras} player={track ? p : undefined} times={track?.t} ev={a !== null ? q.ev : undefined} focus={focus} />}
    </div>
  );
  const right = (
    <div>
      <p className="num mb-4 text-[12.5px] text-muted">{n} of {of} to revisit today</p>
      <QuestionCard q={q} n={i + 1} value={a} shown={a !== null} hint onPick={pick} onEvidence={() => setFocus({ i: q.ev[0], key: Date.now() })} />
      {a !== null && <button type="button" className="btn btn-primary mt-3 w-full justify-center" onClick={onNext}>{n < of ? "Next question" : "Finish"}</button>}
    </div>
  );
  return <Split left={left} right={right} names={[u.skill === "co" ? "Recording" : "Text", "Question"]} start={1} jump={focus?.key} top={top || undefined} />;
}
