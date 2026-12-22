import { ArrowRight, Lock } from "lucide-react";
import { useMemo, useState } from "react";
import { newToday } from "../components/CardsSession";
import { Bar, COLOR, Dot, Ledger, Page, PageHeader, Roll, Section, Segmented } from "../components/ui";
import { usePack } from "../lib/content";
import { deal, decks } from "../lib/decks";
import { useOpen } from "../lib/session";
import { isDue, queue } from "../lib/srs";
import { today, useStore } from "../lib/store";

export function Cards() {
  const pack = usePack();
  const open = useOpen();
  const cards = useStore((s) => s.cards);
  const units = useStore((s) => s.units);
  const [tab, setTab] = useState("all");
  const list = useMemo(() => decks(pack, units), [pack, units]);
  const all = useMemo(() => deal(list), [list]);
  const t = today();
  const q = queue(all.map((f) => f.id), cards, t, newToday()).length;
  const known = Object.values(cards).filter((c) => c.box >= 4).length;
  const learning = Object.values(cards).length - known;
  const total = list.reduce((n, d) => n + d.cards.length, 0);
  const shown = list.filter((d) => (tab === "words" ? d.id.startsWith("g:") : tab === "all" ? d.id.startsWith("p:") : d.id.startsWith("p:") && d.skill === tab));
  return (
    <Page>
      <PageHeader eyebrow="Vocabulaire et expressions" title="What sticks" lede="The phrases that carry a B2 argument, and the words from every text you finish. Each card comes back just before you’d forget it."
        actions={<button type="button" className="btn btn-primary" onClick={() => open({ k: "cards" })}>{q ? `Review ${q}` : "Review"}<ArrowRight size={15} /></button>} />
      <Ledger cells={[{ label: "Waiting today", value: <Roll text={q} />, sub: "due cards and up to 12 new" }, { label: "Learning", value: <Roll text={learning} /> }, { label: "Known", value: <Roll text={known} />, tone: known ? "good" : undefined, sub: "two weeks apart or more" }, { label: "In the box", value: total, sub: "phrases and words" }]} />
      <Section title="Decks" note={shown.length}>
        <div className="mb-4 -mx-5 overflow-x-auto px-5 md:mx-0 md:px-0"><Segmented label="Deck type" value={tab} onChange={setTab} options={[{ value: "all", label: "All phrases" }, { value: "co", label: "Listening" }, { value: "ce", label: "Reading" }, { value: "pe", label: "Writing" }, { value: "po", label: "Speaking" }, { value: "words", label: "Words" }]} /></div>
        <div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
          {shown.map((d) => {
            const seen = d.cards.filter((c) => cards[c.id]).length, due = d.cards.filter((c) => isDue(cards[c.id], t)).length;
            const strength = d.cards.reduce((n, c) => n + Math.min(4, cards[c.id]?.box ?? 0), 0) / (4 * d.cards.length);
            return (
              <button key={d.id} type="button" onClick={() => open({ k: "cards", deck: d.id })} className="row flex w-[calc(100%+20px)] items-center gap-3 py-2.5 text-left hover:bg-hover">
                <Dot skill={d.skill} />
                <span className="min-w-0 flex-1"><span className="block truncate text-[14.5px] leading-snug">{d.title}</span><span lang="fr" className="block truncate text-[12px] text-muted">{d.sub}</span></span>
                {d.locked ? <span className="inline-flex items-center gap-1 text-[12px] text-muted"><Lock size={12} />after the exercise</span> : <span className="w-[92px] shrink-0"><span className="num mb-1 block text-right text-[12px] text-muted">{due ? `${due} due` : `${seen}/${d.cards.length}`}</span><Bar value={strength} color={COLOR[d.skill]} label={`${d.title} known`} /></span>}
              </button>
            );
          })}
        </div>
        {tab === "words" && <p className="mt-3 text-[12px] text-muted">You can open a locked deck early. It joins the daily review once the exercise is done.</p>}
      </Section>
    </Page>
  );
}
