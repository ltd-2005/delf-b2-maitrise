import { useEffect, useRef, useState } from "react";

interface Recognition { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null; onend: (() => void) | null; onerror: (() => void) | null }
const Rec = (window as unknown as Record<string, new () => Recognition>)["SpeechRecognition"] ?? (window as unknown as Record<string, new () => Recognition>)["webkitSpeechRecognition"];

/** Records your voice to play back, and writes down what it hears when the browser can. Nothing is uploaded or kept. */
export function useVoice() {
  const [on, setOn] = useState(false);
  const [url, setUrl] = useState("");
  const [heard, setHeard] = useState("");
  const [err, setErr] = useState("");
  const rec = useRef<MediaRecorder | null>(null);
  const sr = useRef<Recognition | null>(null);
  const live = useRef(false);

  const stop = () => {
    live.current = false;
    sr.current?.stop(); sr.current = null;
    if (rec.current?.state === "recording") rec.current.stop();
    setOn(false);
  };
  const start = async () => {
    setErr("");
    if (!navigator.mediaDevices || typeof MediaRecorder === "undefined") { setErr("Recording isn’t available here. Speak aloud and use the clock instead."); return; }
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { setErr((e as Error).name === "NotFoundError" ? "No microphone found." : "The microphone is blocked. Allow it in your browser, or speak aloud and use the clock instead."); return; }
    const chunks: Blob[] = [];
    const r = new MediaRecorder(stream);
    rec.current = r;
    r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    r.onstop = () => { stream.getTracks().forEach((t) => t.stop()); setUrl((u) => { if (u) URL.revokeObjectURL(u); return URL.createObjectURL(new Blob(chunks, { type: r.mimeType })); }); };
    r.start(1000);
    live.current = true;
    setHeard(""); setOn(true);
    if (Rec) {
      const s = new Rec();
      s.lang = "fr-FR"; s.continuous = true; s.interimResults = false;
      s.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) setHeard((h) => `${h} ${e.results[i][0].transcript}`.trim()); };
      s.onerror = () => {};
      // Browsers end recognition after a pause; pick it up again while still recording.
      s.onend = () => { if (live.current) try { s.start(); } catch { /* already running */ } };
      sr.current = s;
      try { s.start(); } catch { /* recording still works */ }
    }
  };
  useEffect(() => () => { live.current = false; sr.current?.stop(); if (rec.current?.state === "recording") rec.current.stop(); }, []);
  return { on, url, heard, setHeard, err, start, stop, canHear: !!Rec };
}

/** Reads a sentence aloud with the device's own French voice, if there is one. */
export function useSay(): ((s: string) => void) | null {
  const [v, setV] = useState<SpeechSynthesisVoice | null>(null);
  useEffect(() => {
    const s = window.speechSynthesis;
    if (!s) return;
    const f = () => setV(s.getVoices().find((x) => x.lang === "fr-FR") ?? s.getVoices().find((x) => x.lang.startsWith("fr")) ?? null);
    f();
    s.addEventListener?.("voiceschanged", f);
    return () => { s.removeEventListener?.("voiceschanged", f); s.cancel(); };
  }, []);
  return v ? (text) => { const u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = 0.95; speechSynthesis.cancel(); speechSynthesis.speak(u); } : null;
}
