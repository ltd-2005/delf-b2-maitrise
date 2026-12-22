import { ms } from "./motion";
import { ease } from "./scroll-spy";

function paneOf(el: Element): Element | null {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === "auto" || o === "scroll") && p.scrollHeight > p.clientHeight) return p;
  }
  return null;
}

let raf = 0;
/** Glides the nearest scrolling pane so the element sits a third of the way down. Moves that pane only, never the page. */
export function scrollIn(el: Element) {
  cancelAnimationFrame(raf);
  const pane = paneOf(el);
  if (!pane) return;
  const from = pane.scrollTop;
  const to = Math.max(0, Math.min(pane.scrollHeight - pane.clientHeight, from + el.getBoundingClientRect().top - pane.getBoundingClientRect().top - pane.clientHeight * 0.36));
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || Math.abs(to - from) < 2) { pane.scrollTop = to; return; }
  const dur = ms(Math.min(800, 450 + Math.abs(to - from) * 0.05));
  const start = performance.now();
  const stop = () => { cancelAnimationFrame(raf); pane.removeEventListener("wheel", stop); pane.removeEventListener("touchstart", stop); };
  pane.addEventListener("wheel", stop, { passive: true });
  pane.addEventListener("touchstart", stop, { passive: true });
  const frame = (now: number) => {
    const p = Math.max(0, Math.min(1, (now - start) / dur));
    pane.scrollTop = from + (to - from) * ease(p);
    if (p < 1) raf = requestAnimationFrame(frame);
    else stop();
  };
  raf = requestAnimationFrame(frame);
}

/** Back to the top of the pane an element lives in. */
export const scrollTo0 = (el: Element) => { const p = paneOf(el); if (p) p.scrollTop = 0; };
