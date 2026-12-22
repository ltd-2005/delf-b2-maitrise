import { createContext, useContext, useEffect, useState } from "react";
import type { Pack } from "./types";
import { glue, plain } from "./text";

export const PackContext = createContext<Pack>(null as unknown as Pack);
export const usePack = () => useContext(PackContext);

let base = "content";
export const audioUrl = (track: string) => (base === "sample" ? "" : `audio/${track.padStart(2, "0")}.mp3`);

/** Loads the private content pack, or the small sample that ships with the code. */
export async function loadPack(): Promise<{ pack: Pack; sample: boolean }> {
  for (const dir of ["content", "sample"]) {
    try {
      const r = await fetch(`${dir}/pack.json`);
      if (!r.ok || !(r.headers.get("content-type") ?? "json").includes("json")) continue;
      const pack = JSON.parse(await r.text(), (_, v) => (typeof v === "string" ? glue(v) : v)) as Pack;
      base = dir;
      return { pack, sample: dir === "sample" };
    } catch { /* try the next one */ }
  }
  throw new Error("no content");
}

let dict: Record<string, string> | null = null;
let loading: Promise<void> | null = null;
const loadDict = () => (loading ??= fetch(`${base}/en.json`).then((r) => r.json()).then((d) => { dict = d; }).catch(() => { loading = null; }));

/** Sentence translations, loaded the first time something needs them. */
export function useTranslate(): (s: string) => string | undefined {
  const [, bump] = useState(0);
  useEffect(() => { if (!dict) void loadDict().then(() => bump((n) => n + 1)); }, []);
  return (s) => dict?.[plain(s)] ?? dict?.[s];
}
