import { FolderOpen } from "lucide-react";
import { useRef, useState } from "react";
import { addCourse } from "../lib/course";
import { cx } from "../lib/motion";

/** Shown while only the sample is loaded: choose or drop the course file, once per browser. */
export function AddCourse() {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [err, setErr] = useState("");
  const take = async (f?: File) => {
    if (!f || busy) return;
    setErr(""); setBusy(true);
    try { await addCourse(f); location.reload(); } catch (e) { setErr((e as Error).message); setBusy(false); }
  };
  return (
    <div className="mx-auto max-w-[1240px] px-5 pt-6 md:px-10">
      <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void take(e.dataTransfer.files[0]); }}
        className={cx("card flex flex-wrap items-center justify-between gap-4 p-4 md:p-5", over && "!border-accent !bg-accent-soft")}>
        <div className="min-w-0 max-w-[620px]">
          <h2 className="display text-[20px] font-semibold">Add your course file</h2>
          <p className="mt-1 text-[13.5px] text-ink-2">You’re looking at a tiny sample. Choose your course file once and the full course opens, recordings included. It stays in this browser and is never uploaded.</p>
        </div>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={() => input.current?.click()}><FolderOpen size={15} />{busy ? "Opening it…" : "Choose the file"}</button>
        <input ref={input} type="file" aria-label="Course file" className="hidden" onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ""; }} />
        {err && <p role="alert" className="w-full rounded-md bg-pen-soft px-2.5 py-1.5 text-[13px] text-pen">{err}</p>}
      </div>
    </div>
  );
}
