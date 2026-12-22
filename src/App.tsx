import { useEffect, useState } from "react";
import { ActivityView } from "./components/ActivityView";
import { CardsSession } from "./components/CardsSession";
import { MockPart } from "./components/MockPart";
import { Palette } from "./components/Palette";
import { QuickSetView, QuizView } from "./components/QuizView";
import { RedoSession } from "./components/RedoSession";
import { Shell, To, onFind } from "./components/Shell";
import { SpeakingStudio } from "./components/SpeakingStudio";
import { UnitView } from "./components/UnitView";
import { WritingStudio } from "./components/WritingStudio";
import { Empty, Toasts } from "./components/ui";
import { PackContext, usePack } from "./lib/content";
import { useRoute } from "./lib/route";
import { getState, logTime, setSetting } from "./lib/store";
import type { Open, Pack } from "./lib/types";
import { ChapterPage } from "./views/ChapterPage";
import { Home } from "./views/Home";
import { Mocks } from "./views/Mocks";
import { Progress } from "./views/Progress";
import { QuizPage } from "./views/QuizPage";
import { Review } from "./views/Review";

/** Counts study time while an exercise is open and you're there: ten idle minutes don't count. */
function useStudyTime(on: boolean) {
  useEffect(() => {
    if (!on) return;
    if (!getState().settings.seen) setSetting("seen", 1);
    let last = Date.now();
    const seen = () => { last = Date.now(); };
    const t = window.setInterval(() => { if (document.visibilityState === "visible" && Date.now() - last < 600000) logTime(0.5); }, 30000);
    const kinds = ["pointerdown", "keydown", "wheel", "touchstart"];
    for (const e of kinds) addEventListener(e, seen, { passive: true });
    return () => { clearInterval(t); for (const e of kinds) removeEventListener(e, seen); };
  }, [on]);
}

function Work({ o }: { o: Open }) {
  const pack = usePack();
  if (o.k === "cards") return <CardsSession deck={o.deck} />;
  if (o.k === "redo") return <RedoSession />;
  if (o.k === "quiz") return <QuizView />;
  if (o.k === "set") { const s = pack.extra.sets.find((x) => x.id === o.id); if (s) return <QuickSetView s={s} />; }
  if (o.k === "mock") return <MockPart n={o.n} part={o.part} />;
  if (o.k === "unit") { const u = pack.units.find((x) => x.id === o.id); if (u) return <UnitView u={u} />; }
  if (o.k === "act") { const a = pack.acts.find((x) => x.id === o.id); if (a) return <ActivityView a={a} />; }
  if (o.k === "write") { const w = pack.writing.find((x) => x.id === o.id); if (w) return <WritingStudio w={w} />; }
  if (o.k === "speak") { const s = pack.speaking.find((x) => x.id === o.id); if (s) return <SpeakingStudio s={s} />; }
  return <Shell><Empty><p>This exercise isn’t in the course that’s open. If you have two courses, switch in Progress, under Settings.</p><To to={{ p: "home" }} className="btn btn-main mt-4">Home</To></Empty></Shell>;
}

export function App({ pack }: { pack: Pack }) {
  const r = useRoute();
  const [find, setFind] = useState(false);
  onFind(() => setFind(true));
  useStudyTime(r.p === "work");
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setFind((f) => !f); } };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, []);
  return (
    <PackContext.Provider value={pack}>
      {r.p === "work" ? <Work key={JSON.stringify(r.o)} o={r.o} />
        : <Shell>{r.p === "chapter" ? <ChapterPage key={r.skill} skill={r.skill} step={r.step} /> : r.p === "mocks" ? <Mocks /> : r.p === "review" ? <Review /> : r.p === "quiz" ? <QuizPage /> : r.p === "progress" ? <Progress /> : <Home />}</Shell>}
      <Palette open={find} onClose={() => setFind(false)} />
      <Toasts />
    </PackContext.Provider>
  );
}
