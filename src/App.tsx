import { MotionConfig } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { Palette } from "./components/Palette";
import { Shell } from "./components/Shell";
import { Toasts } from "./components/ui";
import { Workspace } from "./components/Workspace";
import { hot } from "./lib/claude";
import { PackContext } from "./lib/content";
import { EASE, sec } from "./lib/motion";
import { NAV, sectionOf } from "./lib/nav";
import { scrollToSection, useScrollSpy } from "./lib/scroll-spy";
import { OpenContext } from "./lib/session";
import { getState, setSetting } from "./lib/store";
import { useSmoothWheel } from "./lib/smooth-scroll";
import type { Open, Pack } from "./lib/types";
import { Cards } from "./views/Cards";
import { Mocks } from "./views/Mocks";
import { Progress } from "./views/Progress";
import { SkillView } from "./views/SkillView";
import { Today } from "./views/Today";

const VIEWS: Record<string, () => React.ReactNode> = {
  today: () => <Today />,
  listening: () => <SkillView skill="co" />,
  reading: () => <SkillView skill="ce" />,
  writing: () => <SkillView skill="pe" />,
  speaking: () => <SkillView skill="po" />,
  cards: () => <Cards />,
  mocks: () => <Mocks />,
  progress: () => <Progress />,
};
const OPEN_KEY = "delf-b2.open";
const recall = (): Open | null => { try { return JSON.parse(sessionStorage.getItem(OPEN_KEY) ?? "null"); } catch { return null; } };

export function App({ pack, sample, kept }: { pack: Pack; sample: boolean; kept?: { open?: Open | null } }) {
  const [open, setOpen] = useState<Open | null>(() => kept?.open ?? recall());
  const [palette, setPalette] = useState(false);
  const target = sectionOf(location.hash);
  const [mounted, setMounted] = useState(() => 1 + Math.max(0, NAV.findIndex((n) => n.id === target)));
  useSmoothWheel();
  useScrollSpy();

  const show = useCallback((o: Open | null) => {
    setOpen(o);
    try { if (o) sessionStorage.setItem(OPEN_KEY, JSON.stringify(o)); else sessionStorage.removeItem(OPEN_KEY); } catch { /* fine */ }
    if (o && !getState().settings.seen) setSetting("seen", 1);
  }, []);
  useEffect(() => { hot()?.snapshot?.(() => ({ open })); }, [open]);
  const close = useCallback(() => show(null), [show]);

  // Sections below the fold mount one at a time while the browser is idle.
  useEffect(() => {
    if (mounted >= NAV.length) return;
    const go = () => setMounted((n) => n + 1);
    if ("requestIdleCallback" in window) { const id = requestIdleCallback(go, { timeout: 120 }); return () => cancelIdleCallback(id); }
    const id = setTimeout(go, 60);
    return () => clearTimeout(id);
  }, [mounted]);
  useLayoutEffect(() => {
    if (!target) return;
    scrollToSection(target, { instant: true });
    const id = requestAnimationFrame(() => scrollToSection(target, { instant: true }));
    return () => cancelAnimationFrame(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((p) => !p); } };
    addEventListener("keydown", on);
    return () => removeEventListener("keydown", on);
  }, []);

  return (
    <MotionConfig transition={{ duration: sec(0.3), ease: EASE }} reducedMotion="user">
      <PackContext.Provider value={pack}>
        <OpenContext.Provider value={show}>
          <Shell onPalette={() => setPalette(true)}>
            {sample && <p className="mx-5 mt-4 rounded-lg border border-accent/40 bg-accent-soft px-3 py-2 text-[13px] md:mx-10">This is the small sample that ships with the code. Add your own content pack to see the full course; the README says how.</p>}
            {NAV.map((n, i) => <section key={n.id} id={n.id} aria-label={n.label}>{i < mounted ? VIEWS[n.id]() : <div className="min-h-[70vh]" />}</section>)}
          </Shell>
          <Workspace open={open} onClose={close} />
          <Palette open={palette} onClose={() => setPalette(false)} />
          <Toasts />
        </OpenContext.Provider>
      </PackContext.Provider>
    </MotionConfig>
  );
}
