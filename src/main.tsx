import { createRoot } from "react-dom/client";
import "./index.css";
import { App } from "./App";
import { hot } from "./lib/claude";
import { loadPack } from "./lib/content";
import { connect } from "./lib/store";
import type { Open } from "./lib/types";

const root = createRoot(document.getElementById("root")!);
const Note = ({ children }: { children: React.ReactNode }) => <div className="flex min-h-dvh items-center justify-center px-6 text-center text-[14.5px] text-muted"><div>{children}</div></div>;

async function start(data: unknown) {
  root.render(<Note>Opening your course…</Note>);
  try {
    const { pack, sample } = await loadPack();
    root.render(<App pack={pack} sample={sample} kept={data as { open?: Open | null }} />);
    void connect();
  } catch {
    root.render(<Note><p>The course didn’t load. Check your connection.</p><button type="button" className="btn btn-line mt-4" onClick={() => void start(data)}>Try again</button></Note>);
  }
}
const h = hot();
if (h?.ready) h.ready((d) => void start(d));
else void start(h?.data ?? {});
