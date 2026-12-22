import { createContext, useContext, useEffect, useState } from "react";
import type { Pack } from "./types";
import { savedCourse } from "./course";
import { glue, plain } from "./text";

export const PackContext = createContext<Pack>(null as unknown as Pack);
export const usePack = () => useContext(PackContext);

export type Source = "site" | "device" | "sample";
let source: Source = "site";
let course: Map<string, Blob> | null = null;
export const packSource = () => source;

/** A recording, from the course file on this device or from beside the page. */
export async function getAudio(track: string): Promise<Blob> {
  const name = `audio/${track.padStart(2, "0")}.mp3`;
  if (course) {
    const b = course.get(name);
    if (!b) throw new Error("missing");
    return new Blob([b], { type: "audio/mpeg" });
  }
  const r = await fetch(name);
  if (!r.ok) throw new Error(String(r.status));
  return new Blob([await r.blob()], { type: "audio/mpeg" });
}

const parse = (text: string) => JSON.parse(text, (_, v) => (typeof v === "string" ? glue(v) : v)) as Pack;

/** The course file kept in this browser, else a course hosted beside the page, else the small sample. */
export async function loadPack(): Promise<Pack> {
  course = await savedCourse();
  if (course) {
    try { const pack = parse(await course.get("content/pack.json")!.text()); source = "device"; return pack; } catch { course = null; }
  }
  for (const [dir, name] of [["content", "site"], ["sample", "sample"]] as const) {
    // A site built without a course knows it, and doesn't go looking.
    if (dir === "content" && import.meta.env.VITE_NO_COURSE) continue;
    try {
      const r = await fetch(`${dir}/pack.json`);
      if (!r.ok || !(r.headers.get("content-type") ?? "json").includes("json")) continue;
      const pack = parse(await r.text());
      source = name;
      return pack;
    } catch { /* try the next one */ }
  }
  throw new Error("no content");
}

const dictText = async () => (course ? course.get("content/en.json")!.text() : (await fetch(`${source === "sample" ? "sample" : "content"}/en.json`)).text());
let dict: Record<string, string> | null = null;
let loading: Promise<void> | null = null;
const loadDict = () => (loading ??= dictText().then((t) => { dict = JSON.parse(t); }).catch(() => { loading = null; }));

/** Sentence translations, loaded the first time something needs them. */
export function useTranslate(): (s: string) => string | undefined {
  const [, bump] = useState(0);
  useEffect(() => { if (!dict) void loadDict().then(() => bump((n) => n + 1)); }, []);
  return (s) => dict?.[plain(s)] ?? dict?.[s];
}
