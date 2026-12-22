import { Lightbulb, Quote } from "lucide-react";
import { useState } from "react";
import { cx } from "../lib/motion";
import { points } from "../lib/score";
import type { Question } from "../lib/types";
import { Explain, OkIcon, Reveal } from "./ui";
import { X } from "lucide-react";

export function QuestionCard({ q, n, value, shown, onPick, onEvidence, hint }: {
  q: Question; n: number; value: number | null; shown: boolean; onPick: (i: number) => void; onEvidence?: () => void; hint?: boolean;
}) {
  const [tip, setTip] = useState(false);
  const right = value === q.a;
  return (
    <div className="border-b border-line py-4 first:pt-0 last:border-0" data-q={n}>
      <div className="mb-2 flex gap-2.5">
        <span className={cx("num mt-[1px] inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12.5px] font-semibold", !shown ? "bg-hover text-ink-2" : right ? "bg-good-soft text-good" : "bg-pen-soft text-pen")}>{n}</span>
        <p lang="fr" className="min-w-0 flex-1 text-[15px] leading-snug font-medium">{q.q}{q.pts && <span className="num ml-2 text-[12px] font-normal text-muted">{String(points(q)).replace(".", ",")} pt</span>}</p>
      </div>
      <div role="radiogroup" aria-label={q.q} className="space-y-1 md:pl-[34px]">
        {q.o.map((o, i) => {
          const on = value === i;
          const good = shown && i === q.a;
          const bad = shown && on && !right;
          return (
            <button key={i} type="button" role="radio" aria-checked={on} disabled={shown} onClick={() => onPick(i)}
              className={cx("press flex w-full items-start gap-2.5 rounded-lg border px-3 py-2 text-left text-[14.5px] leading-snug !opacity-100",
                good ? "border-good/50 bg-good-soft" : bad ? "border-pen/50 bg-pen-soft" : on ? "border-ink bg-hover" : "border-line enabled:hover:bg-hover", shown && !good && !bad && "text-muted")}>
              <span className={cx("mt-[2px] inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-[1.5px]", good ? "border-good bg-good text-bg" : bad ? "border-pen bg-pen text-bg" : on ? "border-ink bg-ink text-bg" : "border-line-strong")}>
                {good ? <OkIcon size={11} /> : bad ? <X size={11} strokeWidth={2.6} /> : on ? <span className="h-1.5 w-1.5 rounded-full bg-bg" /> : null}
              </span>
              <span lang="fr">{o}{q.suf && <span className="text-muted"> {q.suf}</span>}</span>
              {(good || bad) && <span className="sr-only">{good ? "Correct answer" : "Your answer, wrong"}</span>}
            </button>
          );
        })}
      </div>
      <div className="md:pl-[34px]">
        {hint && !shown && q.h && (
          <>
            <button type="button" aria-expanded={tip} onClick={() => setTip(!tip)} className="btn btn-ghost mt-1.5 !px-2 !py-1 !text-[12.5px]"><Lightbulb size={14} />{tip ? "Hide the hint" : "Hint from the book"}</button>
            <Reveal show={tip}><p lang="fr" className="px-2 pt-1 text-[13.5px] leading-relaxed text-ink-2">{q.h}</p></Reveal>
          </>
        )}
        <Reveal show={shown}>
          <div className="mt-2 rounded-lg bg-hover px-3 py-2.5">
            <Explain en={q.en} fr={q.fr} />
            {onEvidence && q.ev.length > 0 && <button type="button" onClick={onEvidence} className="btn btn-ghost mt-1.5 -ml-2 !px-2 !py-1 !text-[12.5px]"><Quote size={13} />Show me where</button>}
          </div>
        </Reveal>
      </div>
    </div>
  );
}
