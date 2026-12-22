"""Reads the course's source texts (course/*.txt) into the shape the app uses. See course/README.md for the format."""
import re
from pathlib import Path

HERE = Path(__file__).parent
SRC_TEXT = "Texte original, écrit pour ce cours. Les personnes et les lieux sont inventés."
SRC_AUDIO = "Enregistrement original, lu par des voix de synthèse. Les personnes et les lieux sont inventés."


def typo(s: str) -> str:
    """Typed quotes and apostrophes become printed ones."""
    s = re.sub(r"(^|[\s(\[«“])\"", r"\1“", s.strip()).replace('"', "”")
    return s.replace("'", "’").replace("...", "…")


def pair(s: str, sep="|") -> tuple[str, str]:
    a, _, b = s.partition(sep)
    if not b.strip():
        raise ValueError(f"needs two languages: {s}")
    return typo(a), typo(b)


def blocks(name: str):
    """Yields (kind, id, fields, options, lines) for every '## ' block of a file."""
    head, lines, at = None, [], 0
    for n, raw in enumerate((HERE / name).read_text().splitlines(), 1):
        if raw.startswith("## "):
            if head: yield (*head, lines)
            first, *rest = [x.strip() for x in raw[3:].split(" | ")]
            opts = dict(re.findall(r"\b(mock|n)=(\d+)", rest[-1])) if rest and re.match(r"(mock|n)=", rest[-1]) else {}
            if opts: rest = rest[:-1]
            kind, _, id_ = first.partition(" ")
            head, lines = (kind, id_, [typo(x) for x in rest], {k: int(v) for k, v in opts.items()}), []
        elif raw.strip():
            lines.append((f"{name}:{n}", raw.rstrip()))
    if head: yield (*head, lines)


class Text:
    """Paragraphs of 'French || English' sentences, with the questions each one proves."""
    def __init__(self):
        self.p: list[list[str]] = []; self.en: dict[str, str] = {}; self.proof: dict[int, list[int]] = {}
        self.who: list[str] = []; self.n = 0; self.new = True; self.last = None; self.seg: list[int] = []

    def cut(self): self.new = True

    def head(self, n: str):
        self.p.append([f"Document {n}"]); self.who.append("#"); self.seg.append(len(self.p)); self.n += 1
        self.en[f"Document {n}"] = f"Recording {n}"; self.new = True; self.last = None

    def add(self, nums: str, body: str, who=""):
        fr, sep, en = body.partition("||")
        if not sep: raise ValueError(f"no translation: {body}")
        fr, en = typo(fr), typo(en)
        if self.new or who != self.last: self.p.append([]); self.new = False
        self.last = who; self.p[-1].append(fr); self.who.append(who)
        self.en[fr.replace("**", "")] = en
        for q in filter(None, nums.split(",")): self.proof.setdefault(int(q) - 1, []).append(self.n)
        self.n += 1

    def dashes(self):
        """A dash opens every turn of a dialogue."""
        flat = 0; paras = []
        for p in self.p: paras.append((p, self.who[flat])); flat += len(p)
        cuts = [0, *[s for s in self.seg], len(paras)]
        for a, b in zip(cuts, cuts[1:]):
            if len({w for _, w in paras[a:b] if w not in ("", "#")}) > 1:
                for p, w in paras[a:b]:
                    if w != "#": p[0] = "– " + p[0]
        return self


LINE = re.compile(r"(?:(\d+(?:,\d+)*))?>\s*(.*)")
SAY = re.compile(r"([A-D])(?:\s+(\d+(?:,\d+)*))?>\s*(.*)")


def load(name: str) -> list[dict]:
    out = []
    for kind, id_, f, opts, lines in blocks(name):
        b = {"kind": kind, "id": id_, "f": f, **opts, "gloss": [], "q": [], "steps": [], "docs": [], "track": None, "voices": {}, "lead": "", "plan": [], "tips": [], "args": [], "qs": [], "text": Text()}
        text, step = b["text"], None
        for where, l in lines:
            try:
                if kind == "deck":
                    b.setdefault("items", []).append(list(pair(l))); continue
                if m := re.match(r"V: (.+)|MODEL (.+)", l):
                    b["voices"] = dict(x.split("=") for x in (m[1] or m[2]).split())
                    b["track"] = b["track"] or id_; b["talk"] = text = Text(); continue
                if m := re.match(r"# (\d+)$", l): text.head(m[1]); continue
                if l == "/": text.cut(); continue
                if (m := SAY.match(l)): text.add(m[2] or "", m[3], m[1]); continue
                if (m := LINE.match(l)): text.add(m[1] or "", m[2]); continue
                if m := re.match(r"\?(one|many|match|order|cloze|open|bank)\s*(.*)", l):
                    if m[1] == "bank": step["bank"] = True; continue
                    step = {"t": m[1], "q": typo(m[2]), "lines": [], "where": where}; b["steps"].append(step); continue
                key, _, body = l.partition(" ")
                if key == "D": t, s = pair(body); text = Text(); b["docs"].append({"title": t, "src": s, "text": text}); continue
                if key == "T": b["track"] = body; continue
                if kind == "act":
                    if key == "E": step["en"], step["fr"] = pair(body); step = None
                    elif step is None: raise ValueError("text outside a question")
                    elif key == "M": step["model"] = typo(body)
                    else: step["lines"].append(l)
                    continue
                if key == "Q": b["q"].append({"q": typo(body), "o": [], "where": where})
                elif key in "+-" and b["q"]: b["q"][-1]["o"].append((key == "+", typo(body)))
                elif key == "E": b["q"][-1]["en"], b["q"][-1]["fr"] = pair(body)
                elif key == "G": g = [typo(x) for x in body.split(" | ")]; assert len(g) == 3, "gloss"; b["gloss"].append(g)
                elif key == "L": b["lead"] = typo(body)
                elif key == "S": b["subject"] = typo(body)
                elif key == "P": b["plan"].append(typo(body))
                elif key == "I": b["tips"].append(list(pair(body)))
                elif key == "W": b["words"] = typo(body)
                elif key == "B": b["prob"] = typo(body)
                elif key == "A": b["args"].append(typo(body))
                elif key == "Y": b["qs"].append(typo(body))
                else: raise ValueError(f"unknown line: {l}")
            except Exception as e:
                raise SystemExit(f"{where}: {e}") from e
        for t in [b["text"], b.get("talk"), *[d["text"] for d in b["docs"]]]:
            if t: t.dashes()
        out.append(b)
    return out


def recordings() -> list[dict]:
    """Every block that has a recording, for record.py."""
    names = ["co-units.txt", "co-mocks.txt", "co-acts.txt", "po-acts.txt", "po.txt"]
    return [b for n in names for b in load(n) if b["track"]]
