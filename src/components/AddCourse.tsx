import { useRef, useState } from "react";
import { addCourse } from "../lib/course";
import { pickCourse } from "../lib/content";
import { cx } from "../lib/motion";

const SAY = {
  add: ["Add your course file", "Choose it once and it opens as a second course, recordings included. It stays in this browser and is never uploaded."],
  old: ["Your course file has an update", "The new file adds the opening and closing pages of every chapter. Choose it once; your progress stays as it is."],
  swap: ["Replace your course file", "Choose the new file. It takes the place of the one in this browser, and your progress stays as it is."],
};

/** Choose or drop the course file, once per browser. */
export function AddCourse({ why = "add" }: { why?: keyof typeof SAY }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [err, setErr] = useState("");
  const take = async (f?: File) => {
    if (!f || busy) return;
    setErr(""); setBusy(true);
    try { await addCourse(f); pickCourse("book"); location.reload(); } catch (e) { setErr((e as Error).message); setBusy(false); }
  };
  return (
    <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]); }}
      className={cx("mt-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-[12px] border border-accent bg-accent-soft px-6 py-5", over && "border-dashed !border-ink")}>
      <div className="max-w-[60ch] min-w-0 flex-1 basis-[300px]">
        <h2 className="h2">{SAY[why][0]}</h2>
        <p className="mt-1 text-ink-2">{SAY[why][1]}</p>
      </div>
      <button type="button" className="btn btn-main" disabled={busy} onClick={() => input.current?.click()}>{busy ? "Opening it…" : "Choose the file"}</button>
      <input ref={input} type="file" aria-label="Course file" className="hidden" onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ""; }} />
      {err && <p role="alert" className="w-full font-semibold text-bad">{err}</p>}
    </div>
  );
}
