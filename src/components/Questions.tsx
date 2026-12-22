import { useState } from "react";
import { points } from "../lib/score";
import type { Question } from "../lib/types";
import { Check, Cross, Explain, Reveal } from "./ui";

export const LETTERS = "ABCDEFGH";
export const num = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");

/** Glides to a question of the exercise on screen. */
export const questionId = (key: string | number) => `q-${key}`;

export function QuestionCard({ q, n, id, value, shown, onPick, onEvidence, hint }: {
  q: Question; n: number; id?: string; value: number | null; shown: boolean; onPick: (i: number) => void; onEvidence?: () => void; hint?: boolean;
}) {
  const [tip, setTip] = useState(false);
  return (
    <div className="mb-9" id={id}>
      <div className="mb-3 flex gap-3">
        <span className="qnum">{n}</span>
        <p lang="fr" className="min-w-0 flex-1 font-semibold">{q.q}{q.pts && <span className="meta tnum ml-2 font-normal whitespace-nowrap">{num(points(q))} pt</span>}</p>
      </div>
      <div role="radiogroup" aria-label={q.q} className="space-y-1.5">
        {q.o.map((o, i) => {
          const on = value === i, good = shown && i === q.a, bad = shown && on && !good;
          return (
            <button key={i} type="button" role="radio" aria-checked={on} disabled={shown} onClick={() => onPick(i)} className="opt" data-s={good ? "ok" : bad ? "bad" : on ? "on" : undefined}>
              <span className="l">{good ? <Check /> : bad ? <Cross /> : LETTERS[i]}</span>
              <span lang={q.lang ?? "fr"} className="min-w-0 pt-[1px]">{o}{q.suf && <span className="text-muted"> {q.suf}</span>}</span>
              {(good || bad) && <span className="sr-only">{good ? "Correct answer" : "Your answer, wrong"}</span>}
            </button>
          );
        })}
      </div>
      {hint && !shown && q.h && (
        <>
          <button type="button" aria-expanded={tip} onClick={() => setTip(!tip)} className="textbtn mt-3 text-[.92rem]">{tip ? "Hide the hint" : "Give me a hint"}</button>
          <Reveal show={tip}><p lang="fr" className="note mt-2">{q.h}</p></Reveal>
        </>
      )}
      <Reveal show={shown}>
        <div className="note mt-3"><Explain en={q.en} fr={q.fr} />{onEvidence && q.ev.length > 0 && <button type="button" onClick={onEvidence} className="textbtn mt-2 text-[.92rem]">Show me where</button>}</div>
      </Reveal>
    </div>
  );
}
