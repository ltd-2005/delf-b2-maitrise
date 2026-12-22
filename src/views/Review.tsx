import { useMemo, useState } from "react";
import { newToday } from "../components/CardsSession";
import { dueRedo } from "../components/RedoSession";
import { Meter, Section, Segmented } from "../components/ui";
import { usePack } from "../lib/content";
import { deal, decks } from "../lib/decks";
import { useOpen } from "../lib/session";
import { isDue, queue } from "../lib/srs";
import { today, useStore } from "../lib/store";

export function Review() {
  const pack = usePack();
  const open = useOpen();
  const cards = useStore((s) => s.cards), units = useStore((s) => s.units), redo = useStore((s) => s.redo);
  const [tab, setTab] = useState("co");
  const list = useMemo(() => decks(pack, units), [pack, units]);
  const all = useMemo(() => deal(list), [list]);
  const t = today();
  const due = queue(all.map((f) => f.id), cards, t, newToday()).length;
  const again = dueRedo(pack, redo).length;
  const known = Object.values(cards).filter((c) => c.box >= 4).length;
  const shown = list.filter((d) => (tab === "words" ? d.id.startsWith("g:") : d.id.startsWith("p:") && (d.skill === tab || (tab === "co" && d.skill === "abr"))));
  return (
    <>
      <h1 className="h1">Review</h1>
      <p className="lede">Ten minutes a day keeps everything you’ve met. Cards and missed questions come back just before you’d forget them.</p>
      <div className="mt-9 grid gap-5 md:grid-cols-2">
        <section className="tile"><h2>Cards</h2><p className="tnum mt-3 mb-6 text-ink-2">{due ? `${due} waiting: phrases from the book and words from texts you’ve finished` : "None waiting today"}{known > 0 && `. ${known} known well`}.</p><button type="button" className="btn btn-main mt-auto self-start" disabled={!due} onClick={() => open({ k: "cards" })}>{due ? `Review ${due} cards` : "Nothing due"}</button></section>
        <section className="tile"><h2>Second chances</h2><p className="tnum mt-3 mb-6 text-ink-2">{again ? `${again} question${again === 1 ? "" : "s"} you missed ${again === 1 ? "is" : "are"} back.` : "No missed questions are due today."}</p><button type="button" className="btn btn-main mt-auto self-start" disabled={!again} onClick={() => open({ k: "redo" })}>{again ? "Try them again" : "Nothing due"}</button></section>
      </div>
      <Section title="All decks" sub={tab === "words" ? "You can open a deck early. It joins your daily cards once the exercise is done." : "Phrases from the book, by chapter"}
        action={<Segmented label="Decks" value={tab} onChange={setTab} options={[{ value: "co", label: "Listening" }, { value: "ce", label: "Reading" }, { value: "pe", label: "Writing" }, { value: "po", label: "Speaking" }, { value: "words", label: "Words" }]} />}>
        <div className="rows small">{shown.map((d, i) => {
          const wait = d.cards.filter((c) => isDue(cards[c.id], t)).length;
          return (
            <button key={d.id} type="button" className="rowbtn" onClick={() => open({ k: "cards", deck: d.id })}><span className="big">{i + 1}</span>
              <span className="min-w-0"><span lang="fr" className="ttl block">{d.sub}</span><span className="meta">{d.title}</span></span>
              <span className="w-[84px] text-right"><span className="meta tnum block font-bold">{wait ? `${wait} due` : `${d.cards.length} cards`}</span><Meter value={d.cards.reduce((n, c) => n + Math.min(4, cards[c.id]?.box ?? 0), 0) / (4 * d.cards.length)} label={`${d.title} known`} className="mt-1.5" /></span>
            </button>);
        })}</div>
      </Section>
    </>
  );
}
