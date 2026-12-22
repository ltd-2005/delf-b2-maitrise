import { createRoot } from "react-dom/client";
import "./index.css";
import { App } from "./App";
import { hot } from "./lib/claude";
import { loadPack } from "./lib/content";
import { connect } from "./lib/store";

const root = createRoot(document.getElementById("root")!);
const Note = ({ children }: { children: React.ReactNode }) => <div className="flex min-h-dvh items-center justify-center px-6 text-center text-muted"><div>{children}</div></div>;

let joined = false;
async function start() {
  root.render(<Note>Opening your course…</Note>);
  try {
    const pack = await loadPack();
    root.render(<App key={pack.id} pack={pack} />);
    if (!joined) { joined = true; void connect(); }
  } catch {
    root.render(<Note><p>The course didn’t load. Check your connection.</p><button type="button" className="btn mt-4" onClick={() => void start()}>Try again</button></Note>);
  }
}
addEventListener("delf:course", () => void start());
const h = hot();
if (h?.ready) h.ready(() => void start());
else void start();
