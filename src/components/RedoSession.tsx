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
import { Stage } from "./Stage";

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
  if (!cur) return <Stage title="Second chances" right={<div className="py-16 text-center"><h2 className="h1">{list.length ? "All caught up." : "Nothing to redo today."}</h2><p className="lede mx-auto">Questions you miss come back here a day later, then again after a few days.</p><button type="button" className="btn btn-main mt-7" onClick={() => open(null)}>Back to the quiz page</button></div>} />;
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
  const strip = track && <PlayerBar p={p} times={track.t} extra={clip && <button type="button" className="btn-small" disabled={!p.ready} onClick={() => p.playRange(clip[0], clip[1])}>Play the key part</button>} />;
  const left = (
    <>
      <h2 lang="fr" className="h1 mb-6 !text-[clamp(1.5rem,1.2rem+1.4vw,2.1rem)]">{u.title}</h2>
      <FrenchText paras={paras} player={track ? p : undefined} times={track?.t} ev={a !== null ? q.ev : undefined} focus={focus} />
    </>
  );
  const onward = <button type="button" className="btn btn-main" onClick={onNext}>{n < of ? "Next question" : "Finish"}</button>;
  return (
    <Stage title={u.en} strip={strip} left={!track || a !== null ? left : undefined} names={[track ? "Transcript" : "Text", "Question"]} start={1} jump={focus?.key} status={`${n} of ${of} to revisit`} next={a !== null ? onward : undefined}
      right={<QuestionCard q={q} n={i + 1} value={a} shown={a !== null} hint onPick={pick} onEvidence={() => setFocus({ i: q.ev[0], key: Date.now() })} />} />
  );
}
