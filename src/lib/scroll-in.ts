function paneOf(el: Element): Element {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if ((o === "auto" || o === "scroll") && p.scrollHeight > p.clientHeight) return p;
  }
  return document.scrollingElement!;
}
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Brings an element into the upper part of its own pane. Moves that pane only. */
export function scrollIn(el: Element, at = 0.3) {
  const pane = paneOf(el);
  const root = pane === document.scrollingElement;
  const top = pane.scrollTop + el.getBoundingClientRect().top - (root ? 0 : pane.getBoundingClientRect().top) - pane.clientHeight * at;
  pane.scrollTo({ top, behavior: calm() ? "instant" : "smooth" });
}
