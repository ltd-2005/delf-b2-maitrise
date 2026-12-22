import { useEffect, useState, type ReactNode } from "react";
import { useMedia } from "../lib/hooks";
import { Segmented } from "./ui";

/** Material on the left, work on the right. On a phone the two become tabs, and both stay mounted so nothing is lost. */
export function Split({ left, right, names, top, start = 0, jump }: { left: ReactNode; right: ReactNode; names: [string, string]; top?: ReactNode; start?: 0 | 1; /** A new value brings the material into view on a phone. */ jump?: number }) {
  const wide = useMedia("(min-width: 1024px)");
  const [tab, setTab] = useState<0 | 1>(start);
  useEffect(() => { if (jump !== undefined) setTab(0); }, [jump]);
  if (wide)
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
          <div className="relative min-h-0 overflow-y-auto overscroll-contain border-r border-line px-8 py-6">{top && <div className="sticky top-0 z-10 -mx-3 -mt-3 mb-4 bg-bg px-3 py-3">{top}</div>}{left}</div>
          <div className="relative min-h-0 overflow-y-auto overscroll-contain px-8 py-6">{right}</div>
        </div>
      </div>
    );
  return (
    <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-10">
      <div className="material sticky top-0 z-10 -mx-4 mb-3 flex flex-col items-center gap-2 px-4 py-2 [&>*:first-child:not(:last-child)]:w-full">{top && <div>{top}</div>}<Segmented label="View" value={tab} onChange={setTab} options={[{ value: 0, label: names[0] }, { value: 1, label: names[1] }]} /></div>
      <div hidden={tab !== 0}>{left}</div>
      <div hidden={tab !== 1}>{right}</div>
    </div>
  );
}

export const Single = ({ children }: { children: ReactNode }) => (
  <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-6 md:px-8"><div className="mx-auto max-w-[760px]">{children}</div></div>
);
