/**
 * The course file: one .tar holding content/pack.json, content/en.json and audio/NN.mp3.
 * It is opened from your own device and kept in this browser only. Nothing is uploaded.
 */
type Entries = Map<string, Blob>;

/** Reads a plain tar without loading it into memory: each file inside becomes a slice of the original. */
export async function readTar(file: Blob): Promise<Entries> {
  const out: Entries = new Map();
  const text = new TextDecoder();
  let at = 0;
  while (at + 512 <= file.size) {
    const h = new Uint8Array(await file.slice(at, at + 512).arrayBuffer());
    if (!h[0]) break;
    const field = (a: number, n: number) => text.decode(h.subarray(a, a + n)).replace(/\0[\s\S]*$/, "").trim();
    if (!field(257, 5).startsWith("ustar")) throw new Error("not a tar file");
    const size = parseInt(field(124, 12) || "0", 8);
    if (!Number.isFinite(size) || at + 512 + size > file.size) throw new Error("the file is cut short");
    const type = field(156, 1);
    if (type === "" || type === "0") out.set(field(0, 100).replace(/^\.\//, ""), file.slice(at + 512, at + 512 + size));
    at += 512 + Math.ceil(size / 512) * 512;
  }
  return out;
}

function idb<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((ok, no) => {
    const open = indexedDB.open("delf-b2", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("course");
    open.onerror = () => no(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("course", mode);
      const req = run(tx.objectStore("course"));
      tx.oncomplete = () => { db.close(); ok(req.result); };
      tx.onabort = tx.onerror = () => { db.close(); no(tx.error); };
    };
  });
}

let entries: Entries | null = null;

/** The course kept in this browser, if there is one. */
export async function savedCourse(): Promise<Entries | null> {
  if (entries) return entries;
  try {
    const file = await idb<Blob | undefined>("readonly", (s) => s.get("file"));
    return file ? (entries = await readTar(file)) : null;
  } catch { return null; }
}

/** Checks a chosen file and keeps it. Throws a sentence the reader can act on. */
export async function addCourse(file: Blob): Promise<void> {
  let e: Entries;
  try {
    e = await readTar(file);
    const pack = JSON.parse(await e.get("content/pack.json")!.text());
    if (!Array.isArray(pack.units) || !e.has("content/en.json")) throw new Error("shape");
  } catch { throw new Error("That isn’t the course file. Choose delf-b2.course, just as you downloaded it."); }
  try {
    await idb("readwrite", (s) => s.put(file, "file"));
  } catch { throw new Error("This browser couldn’t keep the file. Free some space, or leave private browsing, then try again."); }
  // Asks the browser not to clear it when space runs low.
  void navigator.storage?.persist?.().catch(() => {});
}

export const removeCourse = () => idb("readwrite", (s) => s.delete("file"));
