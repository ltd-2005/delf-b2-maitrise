"""Records the listening texts with Supertonic 3 (synthetic voices, OpenRAIL-M; its makers claim no rights in the output).

    pip install supertonic numpy    and ffmpeg on the path
    python record.py [track ...]    records what changed since the last run, or only the named tracks

Each sentence is spoken on its own, so its start and end are known exactly. They go to timings.json.
"""
import hashlib, json, re, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from parse import HERE, recordings

AUDIO = HERE.parent / "public" / "course" / "audio"
MARKS = HERE / "timings.json"
NUMBER = {"1": "un", "2": "deux", "3": "trois", "4": "quatre"}
YEARS = {"1978": "mille neuf cent soixante-dix-huit"}  # the voice misreads it as digits
GAP, TURN, AFTER_HEAD, BEFORE_HEAD = 0.38, 0.6, 0.9, 1.6
SPEED = {"coa110": 1.18}
tts = None


def spoken(s: str) -> str:
    s = re.sub(r"^– |\*\*|[«»]", "", s).replace("’", "'").replace("\u00a0", " ")
    s = re.sub(r"^Document (\d)$", lambda m: f"Document {NUMBER[m[1]]}.", s)
    for n, say in YEARS.items(): s = s.replace(n, say)
    return re.sub(r"\s+", " ", s).strip()


def script(b) -> list[tuple[str, str, bool]]:
    """(voice, sentence, starts a new turn) for every sentence of a recording."""
    out, i, who = [], 0, b["talk"].who
    for p in b["talk"].p:
        for k, s in enumerate(p): out.append(("F3" if who[i] == "#" else b["voices"][who[i]], spoken(s), k == 0)); i += 1
    return out


def record(name, lines):
    global tts
    if tts is None:
        from supertonic import TTS
        tts = TTS(auto_download=True)
    rate, parts, at, t = tts.sample_rate, [], 0.4, []
    parts.append(np.zeros(int(rate * at), np.float32))
    for i, (voice, s, turn) in enumerate(lines):
        w = np.asarray(tts.synthesize(s, voice_style=tts.get_voice_style(voice_name=voice), lang="fr", speed=SPEED.get(name, 1.05))[0], np.float32).reshape(-1)
        loud = np.flatnonzero(np.abs(w) > 0.01 * np.abs(w).max()); w = w[max(0, loud[0] - rate // 50): loud[-1] + rate // 16]
        w = w * (0.08 / np.sqrt(np.mean(w ** 2))); w = np.clip(w, -0.97, 0.97)
        head = s.startswith("Document ") and len(s) < 16
        if i:
            gap = BEFORE_HEAD if head else AFTER_HEAD if was else TURN if turn else GAP
            parts.append(np.zeros(int(rate * gap), np.float32)); at += int(rate * gap) / rate
        t.append([round(at, 2), round(at + len(w) / rate, 2)]); parts.append(w); at += len(w) / rate; was = head
    parts.append(np.zeros(rate // 2, np.float32))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", str(rate), "-ac", "1", "-i", "-", "-ac", "1", "-ar", "32000", "-b:a", "48k", "-map_metadata", "-1", str(AUDIO / f"{name}.mp3")], input=np.concatenate(parts).tobytes(), check=True)
    return name, t


def main():
    AUDIO.mkdir(parents=True, exist_ok=True)
    marks = json.loads(MARKS.read_text()) if MARKS.exists() else {}
    todo = {}
    for b in recordings():
        l = script(b); key = hashlib.sha1(json.dumps([l, SPEED.get(b["track"])], ensure_ascii=False).encode()).hexdigest()[:12]
        if b["track"] in sys.argv[1:] or not sys.argv[1:] and (marks.get(b["track"], {}).get("key") != key or not (AUDIO / f"{b['track']}.mp3").exists()): todo[b["track"]] = (l, key)
    with ProcessPoolExecutor(2) as pool:
        for name, t in pool.map(record, todo, [l for l, _ in todo.values()]):
            marks[name] = {"key": todo[name][1], "t": t}
            MARKS.write_text("{\n" + ",\n".join(f'"{k}": {json.dumps(marks[k])}' for k in sorted(marks)) + "\n}\n")
            print(name, len(t), "sentences,", round(t[-1][1]), "seconds", flush=True)


if __name__ == "__main__":
    main()
