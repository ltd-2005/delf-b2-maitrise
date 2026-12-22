import { createContext, useContext, useEffect, useState } from "react";
import type { Extra, Pack } from "./types";
import { savedCourse } from "./course";
import { glue, plain } from "./text";

export const PackContext = createContext<Pack>(null as unknown as Pack);
export const usePack = () => useContext(PackContext);

const EMPTY_EXTRA: Extra = { sets: [], themes: [], bank: { voc: [], gram: [], read: [] } };
export type CourseId = Pack["id"];
const KEY = "delf-b2.course";
let now: CourseId = "open";
let file: Map<string, Blob> | null = null;

/** Is there a second course to switch to: a course file in this browser, or one hosted beside the page? */
export const hasBook = () => !!file || !import.meta.env.VITE_NO_COURSE;
export const hasFile = () => !!file;

/** Changes course. The page listens and loads it; progress in the other one stays where it is. */
export function pickCourse(id: CourseId) {
  try { localStorage.setItem(KEY, id); } catch { /* chosen for this visit only */ }
  wanted = id;
  dispatchEvent(new Event("delf:course"));
}
let wanted: CourseId | null = null;
const choice = (): CourseId | null => { if (wanted) return wanted; try { return localStorage.getItem(KEY) as CourseId | null; } catch { return null; } };

/** A recording, from the course file on this device or from beside the page. */
export async function getAudio(track: string): Promise<Blob> {
  const name = `audio/${track.padStart(2, "0")}.mp3`;
  if (now === "book" && file) {
    const b = file.get(name);
    if (!b) throw new Error("missing");
    return new Blob([b], { type: "audio/mpeg" });
  }
  const r = await fetch(now === "open" ? `course/${name}` : name);
  if (!r.ok) throw new Error(String(r.status));
  return new Blob([await r.blob()], { type: "audio/mpeg" });
}

const parse = (text: string) => JSON.parse(text, (_, v) => (typeof v === "string" ? glue(v) : v));
async function get(path: string): Promise<string> {
  const r = await fetch(path);
  // A server that answers every address with the home page has no such file.
  if (!r.ok || (r.headers.get("content-type") ?? "").includes("html")) throw new Error(`no ${path}`);
  return r.text();
}

async function book(): Promise<Omit<Pack, "id" | "extra"> | null> {
  try { return parse(file ? await file.get("content/pack.json")!.text() : import.meta.env.VITE_NO_COURSE ? "null" : await get("content/pack.json")); } catch { return null; }
}

/** Your own course file if there is one and you haven't chosen otherwise, else the original course that comes with the app. */
export async function loadPack(): Promise<Pack> {
  file = await savedCourse();
  const [own, extra] = await Promise.all([choice() === "open" ? null : book(), get("course/quick.json").then(parse).catch(() => EMPTY_EXTRA) as Promise<Extra>]);
  const pack = own ?? parse(await get("course/pack.json"));
  now = own ? "book" : "open";
  return { ...pack, id: now, extra, phrases: [...extra.themes, ...pack.phrases] };
}

/** Both courses' translations: the quiz draws on the original one whichever course is open. */
async function loadDict() {
  const read = async (t: Promise<string>) => { try { return JSON.parse(await t) as Record<string, string>; } catch { return {}; } };
  const [open, own] = await Promise.all([read(get("course/en.json")), now === "book" ? read(file ? file.get("content/en.json")!.text() : get("content/en.json")) : {}]);
  dict = { ...open, ...own };
  of = now;
}
let dict: Record<string, string> | null = null;
let of: CourseId | null = null;

/** Sentence translations, loaded the first time something needs them. */
export function useTranslate(): (s: string) => string | undefined {
  const [, bump] = useState(0);
  useEffect(() => { if (of !== now) void loadDict().then(() => bump((n) => n + 1)); }, []);
  return (s) => dict?.[plain(s)] ?? dict?.[s];
}
