import { useMemo, useState } from "react";
import { newToday } from "../components/CardsSession";
import { Meter, Section, Segmented } from "../components/ui";
import { usePack } from "../lib/content";
import { deal, decks } from "../lib/decks";
import { useOpen } from "../lib/session";
import { isDue, queue } from "../lib/srs";
import { today, useStore } from "../lib/store";

export function Review() {
  const pack = usePack();
  const open = useOpen();
  const cards = useStore((s) => s.cards), units = useStore((s) => s.units);
  const [tab, setTab] = useState(pack.extra.themes.length ? "voc" : "co");
  const list = useMemo(() => decks(pack, units), [pack, units]);
  const all = useMemo(() => deal(list), [list]);
  const t = today();
  const due = queue(all.map((f) => f.id), cards, t, newToday()).length;
  const known = all.filter((f) => (cards[f.id]?.box ?? 0) >= 4).length;
  const shown = list.filter((d) => (tab === "words" ? d.id.startsWith("g:") : d.id.startsWith("p:") && (d.skill === tab || (tab === "co" && d.skill === "abr"))));
  return (
    <>
      <h1 className="h1">Flashcards</h1>
      <p className="lede">Ten minutes a day keeps everything you’ve met. Each card comes back just before you’d forget it.</p>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-[12px] border border-accent bg-accent-soft px-6 py-5">
        <div className="min-w-0 flex-1 basis-[280px]"><h2 className="h2">{due ? `${due} cards for today` : "Nothing due today"}</h2><p className="tnum mt-1 text-ink-2">{due ? "The ones that are due, and a few new ones from every deck." : "Open any deck below to practise more."}{known > 0 && ` You know ${known} well.`}</p></div>
        <button type="button" className="btn btn-main" disabled={!due} onClick={() => open({ k: "cards" })}>Review today’s cards</button>
      </div>
      <Section title="All decks" sub={tab === "words" ? "Words from the texts and recordings. They join your daily cards once you’ve done the exercise, but you can open them early." : tab === "voc" ? "The topics that come up again and again at B2" : "Phrases to use at the exam"}
        action={<Segmented label="Decks" value={tab} onChange={setTab} options={[...(pack.extra.themes.length ? [{ value: "voc", label: "Themes" }] : []), { value: "co", label: "Listening" }, { value: "ce", label: "Reading" }, { value: "pe", label: "Writing" }, { value: "po", label: "Speaking" }, { value: "words", label: "From texts" }]} />}>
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
