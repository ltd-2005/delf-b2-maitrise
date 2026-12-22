"""Builds public/course/{pack,en}.json from the source texts and the timings that record.py wrote. Stops at the first mistake in the texts."""
import json, random, re, sys
from parse import HERE, SRC_AUDIO, SRC_TEXT, Text, blocks, load, pair, typo

OUT = HERE.parent / "public" / "course"
PTS = {7: ["1", "1,5", "1", "1,5", "1,5", "1", "1,5"], 6: ["1", "1,5", "1", "1", "1", "1,5"]}
en: dict[str, str] = {}
bad: list[str] = []


def text(t):
    en.update(t.en)
    return t.p


def places(n: int, seed: str) -> list[int]:
    """Where each right answer goes: evenly spread over A, B and C."""
    r = random.Random(seed); l = [i % 3 for i in range(n)]; r.shuffle(l)
    while any(l[i] == l[i + 1] == l[i + 2] for i in range(n - 2)): r.shuffle(l)
    return l


def questions(b, t):
    out = []
    for i, (q, at) in enumerate(zip(b["q"], places(len(b["q"]), b["id"]))):
        right = [o for ok, o in q["o"] if ok]; wrong = [o for ok, o in q["o"] if not ok]
        if len(right) != 1 or len(wrong) != 2: bad.append(f"{q['where']}: needs one right and two wrong answers")
        if i not in t.proof: bad.append(f"{q['where']}: no sentence proves the answer")
        if "en" not in q: bad.append(f"{q['where']}: no explanation")
        random.Random(q["q"]).shuffle(wrong); wrong.insert(at, right[0])
        n = len(b["q"])
        out.append({"q": q["q"], "o": wrong, "suf": None, "a": at, "pts": PTS[n][i] if b.get("mock") else None,
                    "doc": i // 2 + 1 if b.get("mock") and b["track"] and n == 6 else None, "h": "", "ev": t.proof.get(i, []), "en": q["en"], "fr": q["fr"]})
    return out


def step(s):
    r = random.Random(s["q"]); t, l = s["t"], s["lines"]; out = {"t": t, "q": s["q"]}
    if "en" not in s: raise SystemExit(f"{s['where']}: no explanation")
    if t in ("one", "many"):
        o = [(x[0] == "+", typo(x[2:])) for x in l]; r.shuffle(o)
        a = [i for i, (ok, _) in enumerate(o) if ok]
        if t == "one" and len(a) != 1 or len(a) < 1: bad.append(f"{s['where']}: right answers")
        out |= {"o": [x for _, x in o], "a": a[0] if t == "one" else a}
    elif t == "match":
        prs = [tuple(typo(x) for x in re.split(r"\s*=>\s*", x, maxsplit=1)) for x in l]
        left = [p for p in prs if p[0]]
        out |= {"l": [p[0] for p in left], "r": [p[1] for p in left] + [p[1] for p in prs if not p[0]], "a": list(range(len(left)))}
        if len(set(out["r"])) != len(out["r"]): bad.append(f"{s['where']}: two equal answers")
    elif t == "order": out["items"] = [typo(re.sub(r"^\d+\.\s*", "", x)) for x in l]
    elif t == "cloze":
        body = typo(" ".join(x.removeprefix(": ") for x in l)); gaps = [g.split("|")[0] for g in re.findall(r"\[\[(.+?)\]\]", body)]
        if not gaps: bad.append(f"{s['where']}: no gap")
        r.shuffle(gaps); out |= {"text": body, "bank": gaps if s.get("bank") else None}
    else: out["model"] = s["model"]
    return out | {"en": s["en"], "fr": s["fr"]}


def main():
    marks = json.loads((HERE / "timings.json").read_text())
    pack = {"id": "open", "units": [], "acts": [], "tracks": {}, "writing": [], "speaking": [], "phrases": []}

    def track(b):
        t, name = b["talk"], b["track"]; times = marks.get(name, {}).get("t", [])
        if len(times) != t.n: bad.append(f"{name}: recording has {len(times)} sentences, the text {t.n}. Run record.py")
        if not (OUT / "audio" / f"{name}.mp3").exists(): bad.append(f"{name}: no recording")
        pack["tracks"][name] = {"p": text(t), "t": times, "two": len(b["q"]) == 7}

    for name, skill in [("ce-units", "ce"), ("ce-mocks", "ce"), ("co-units", "co"), ("co-mocks", "co")]:
        for i, b in enumerate(load(f"{name}.txt"), 1):
            if len(b["q"]) not in (6, 7): bad.append(f"{b['id']}: {len(b['q'])} questions")
            u = {"id": b["id"], "skill": skill, "mock": b.get("mock", 0), "n": b.get("n", i), "title": b["f"][0], "en": b["f"][1], "src": SRC_AUDIO if skill == "co" else SRC_TEXT,
                 "lead": b["lead"], "gloss": b["gloss"], "q": questions(b, b.get("talk") or b["text"])}
            if skill == "co": track(b); u["track"] = b["track"]
            else: u["p"] = text(b["text"])
            pack["units"].append(u)
    for skill in ("co", "ce", "pe", "po"):
        for i, b in enumerate(load(f"{skill}-acts.txt"), 1):
            if b["track"]: track(b)
            docs = [{"title": d["title"], "src": d["src"], "p": text(d["text"])} for d in b["docs"]]
            if b["text"].n: docs.append({"title": b["f"][1], "src": SRC_TEXT, "p": text(b["text"])})
            pack["acts"].append({"id": b["id"], "skill": skill, "n": i, "stage": b["f"][0], "fr": b["f"][1], "en": b["f"][2], "tracks": [b["track"]] if b["track"] else [], "steps": [step(s) for s in b["steps"]], "docs": docs})
    for b in load("pe.txt"):
        words = sum(1 for p in b["text"].p for s in p for w in s.split() if re.search(r"\w", w))
        if words < 250: bad.append(f"{b['id']}: the model has only {words} words")
        pack["writing"].append({"id": b["id"], "fr": b["f"][0], "en": b["f"][1], "kind": b["f"][2], "subject": b["subject"], "plan": b["plan"], "tips": b["tips"], "model": text(b["text"]), "words": words, "doc": None})
    for b in load("po.txt"):
        if b["track"]: track(b)
        pack["speaking"].append({"id": b["id"], "title": b["f"][0], "en": b["f"][1], "src": SRC_TEXT, "p": text(b["text"]), "words": b["words"], "prob": b["prob"], "args": b["args"], "qs": b["qs"], "track": b["track"], "model": None})
    pack["phrases"] = [{"skill": b["id"], "fr": b["f"][0], "en": b["f"][1], "items": b["items"]} for b in load("decks.txt")]

    pack |= guide()
    extra = quick(pack["units"])
    ids = [x["id"] for k in ("units", "acts", "writing", "speaking") for x in pack[k]]
    for x in {x for x in ids if ids.count(x) > 1}: bad.append(f"{x}: used twice")
    for a in pack["acts"]:
        if a["stage"] not in pack["stages"]: bad.append(f"{a['id']}: no English name for “{a['stage']}”")
    if bad: sys.exit("\n".join(bad))
    for name, data in (("pack", pack), ("quick", extra), ("en", en)): (OUT / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    qs = [q for u in pack["units"] for q in u["q"]]
    print({k: len(v) for k, v in pack.items() if isinstance(v, (list, dict))}, len(en), "sentences")
    print("right answers at A, B, C:", [sum(q["a"] == i for q in qs) for i in range(3)], "| right answer is the longest:", sum(len(q["o"][q["a"]]) == max(map(len, q["o"])) for q in qs), "of", len(qs))


def item(id_, line, where):
    """'question | right | wrong | wrong | English | French': the right answer stays first here, the app shuffles."""
    c = [typo(x) for x in line.split(" | ")]
    if len(c) != 6 or len(set(c[1:4])) != 3: raise SystemExit(f"{where}: needs a question, three different answers and two explanations")
    return {"id": id_, "q": c[0], "o": c[1:4], "en": c[4], "fr": c[5]}


VERB = [
    ("s", "Il faut qu'elle {} {c}. ({v})", 3, (0, 2), "“Il faut que” takes the subjunctive: qu’elle {r}.", "« Il faut que » demande le subjonctif : qu’elle {r}."),
    ("c", "Si c'était possible, elle {} {c}. ({v})", 4, (2, 1), "Si + imperfect, then the conditional: the future stem with the imperfect endings.", "Si + imparfait, puis le conditionnel : radical du futur et terminaisons de l’imparfait."),
    ("f", "Quand elle sera prête, elle {} {c}. ({v})", 2, (4, 0), "“Quand” about the future: both verbs are in the future.", "« Quand » pour l’avenir : les deux verbes sont au futur."),
]


def quick(units):
    """The short sets, the flashcards by theme, and the questions the random quiz draws from."""
    sets, bank = [], {"voc": [], "gram": [], "read": []}
    for b in blocks("quick.txt"):
        _, id_, f, _, lines = b
        items = [item(f"{id_}.{i}", l, w) for i, (w, l) in enumerate(lines, 1)]
        sets.append({"id": id_, "fr": f[0], "en": f[1], "cat": f[2], "items": items})
        kind = "read" if id_ == "qe02" else "voc" if f[2] in ("voc", "exam") else "gram"
        bank[kind] += [[x] for x in items] if kind == "read" else items
    for l in (HERE / "verbs.txt").read_text().splitlines():
        v, c, *form = [x.strip() for x in l.split("|")]
        form.append(form[2] + "it")  # il fera, il ferait
        for tag, q, right, wrong, e, fr in VERB:
            o = [form[right], *[form[i] for i in wrong]]
            if not o[0]: continue
            if len(set(o)) < 3: raise SystemExit(f"verbs.txt: {v} has two equal forms")
            bank["gram"].append({"id": f"v.{v}.{tag}", "q": typo(q.replace("{}", "___").replace("{c}", c).replace("{v}", v)), "o": o, "en": e.format(r=o[0]), "fr": fr.format(r=o[0])})
    for _, id_, f, _, lines in blocks("bits.txt"):
        t = Text()
        for w, l in lines:
            if l.startswith("> "): t.add("", l[2:])
        en.update(t.en)
        bank["read"].append([{**item(f"{id_}.{i}", l, w), "title": f[0], "p": t.p} for i, (w, l) in enumerate([x for x in lines if not x[1].startswith("> ")], 1)])
    for u in units:
        if u["skill"] != "ce" or u["mock"]: continue
        at, groups = [k for k, p in enumerate(u["p"]) for _ in p], {}
        for i, q in enumerate(u["q"]):
            paras = tuple(sorted({at[e] for e in q["ev"]}))
            groups.setdefault(paras, []).append({"id": f"{u['id']}.{i + 1}", "q": q["q"], "o": [q["o"][q["a"]], *[x for k, x in enumerate(q["o"]) if k != q["a"]]], "en": q["en"], "fr": q["fr"], "title": u["title"], "p": [u["p"][k] for k in paras]})
        bank["read"] += groups.values()
    themes = [{"skill": b["id"], "fr": b["f"][0], "en": b["f"][1], "items": b["items"]} for b in load("themes.txt")]
    for k, v in bank.items():
        l = [x for g in v for x in g] if k == "read" else v
        if len({x["id"] for x in l}) != len(l): bad.append(f"quiz bank {k}: an id is used twice")
        print("quiz bank", k, len(l))
    return {"sets": sets, "themes": themes, "bank": bank}


def guide():
    """The opening and closing pages of each chapter, the habits and self-checks, and the marking grids."""
    g = {k: {} for k in ("co", "ce", "pe", "po")}; out = {"guide": g, "self": {}, "strat": {}, "day": [], "stages": {}}; at = None
    for l in (HERE / "guide.txt").read_text().splitlines():
        if l.startswith("@"): at = l[1:].split(); continue
        if not l.strip(): continue
        cells = ["~".join(pair(x, "~")) for x in l.split(" = ")]
        key, skill = at[0], at[1] if len(at) > 1 else None
        if key == "stages": fr, e = pair(l, "~"); out["stages"][fr] = e
        elif key == "day" and not skill: out["day"].append(cells[0])
        elif key in ("self", "strat"): out[key].setdefault(skill, []).append(cells[0])
        elif key in ("intro", "task"): g[skill][key] = cells[0]
        else: g[skill].setdefault(key, []).append(cells if len(cells) == 2 else cells[0])
    out["grid"] = {k: [[typo(a), 5, typo(b), typo(c)] for a, b, c in rows] for k, rows in GRID.items()}
    return out


# The exam marks five criteria out of 5 for each paper. The descriptions are this course's own words.
GRID = {
    "pe": [
        ("Réalisation de la tâche", "Le texte répond à toute la consigne, présente les faits et défend une opinion avec des arguments et des exemples.", "You did everything the task asks: facts, a clear opinion, arguments and examples, 250 words or more."),
        ("Cohérence et cohésion", "Les paragraphes ont un ordre logique, les idées sont reliées et la ponctuation aide à lire.", "Paragraphs follow a logical order, ideas are linked, punctuation helps the reader."),
        ("Adéquation sociolinguistique", "Le ton et les formules conviennent au destinataire et au type de texte.", "Tone, greeting and closing suit the reader and the type of text."),
        ("Lexique", "Le vocabulaire est varié et précis. Les erreurs ne gênent pas la compréhension.", "Vocabulary is varied and precise. Slips don't get in the way of the meaning."),
        ("Morphosyntaxe", "Les phrases complexes sont maîtrisées : temps, subjonctif, pronoms, accords.", "Complex sentences are under control: tenses, subjunctive, pronouns, agreement."),
    ],
    "po": [
        ("Monologue suivi", "Le sujet est présenté, une question est posée, et l'opinion est défendue avec un plan et des exemples.", "You introduce the topic, raise a question and defend a view with an outline and examples."),
        ("Exercice en interaction", "Les réponses précisent, nuancent et défendent les idées face aux objections.", "Your answers clarify, qualify and defend your ideas when challenged."),
        ("Lexique", "Le vocabulaire est assez large pour éviter les répétitions et contourner un mot manquant.", "Enough range to avoid repeating yourself and to work around a missing word."),
        ("Morphosyntaxe", "La grammaire est bien contrôlée, et les erreurs sont souvent corrigées tout de suite.", "Good control of grammar, and you often correct your own mistakes."),
        ("Maîtrise du système phonologique", "La prononciation et l'intonation sont claires et naturelles, même avec un accent.", "Pronunciation and intonation are clear and natural, even with an accent."),
    ],
}

if __name__ == "__main__":
    main()
