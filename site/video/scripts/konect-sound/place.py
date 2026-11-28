"""Where each voice line of a cut should start, so that its key words meet their on-screen text.

    python place.py <timeline.json> <en|hi> <voice_dir> <out.json> [--best-take]

--best-take: voice_dir/takes.json (voset.ts) lists every take of each line; for each line use the word-perfect take
whose own rhythm fits the picture best (the smallest spread of its anchored words around their pictures), and copy it
over NN.wav.

timeline.json comes from timeline.ts: the lines, and for each line its anchors as [index of the spoken word, the time
its picture appears]. Each line is trimmed exactly as mix.py trims it, its words are located with the forced aligner
(scripts/konect-align.py; a word that follows a pause takes the measured onset of the sound instead), and the line
is started where its anchored words are, in the median, on time. Lines that would then overlap are moved apart
equally. Writes `starts`, `slots` and `dur` for mix.py, and prints how far each anchored word is from its picture.
"""
import json, os, re, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
import librosa
from mix import trim, SR

GAP = 0.10  # the least silence between two lines
HERE = os.path.dirname(os.path.abspath(__file__))
ALIGN = os.path.join(HERE, "..", "konect-align.py")


def say(t):
    return t.replace("Konect", "Connect").replace("QUAICU", "Kwai-koo")


def main():
    tl_file, lang, vdir, out = sys.argv[1:5]
    tl = json.load(open(tl_file))
    lines, anchors, dur = tl["lines"][lang], tl["anchors"][lang], float(tl["dur"])
    tmp = tempfile.mkdtemp(prefix="konect-place-")
    words_of = lambda text: [w for w in re.sub(r"[^a-z' ]", " ", say(text).lower()).split() if w]
    if "--best-take" in sys.argv:
        import shutil
        takes = json.load(open(f"{vdir}/takes.json"))
        cands, cjobs = [], []
        for i, text in enumerate(lines):
            good = [t for t in takes[i] if t["exact"]] or takes[i]
            for t in good:
                y, _ = librosa.load(f"{vdir}/takes/{t['file']}", sr=SR, mono=True)
                f = f"{tmp}/c{i}-{t['file']}"
                sf.write(f, trim(y, SR), SR)
                cands.append((i, t))
                cjobs.append({"file": f, "tokens": [[w] for w in words_of(text)]})
        json.dump(cjobs, open(f"{tmp}/cjobs.json", "w"))
        subprocess.run([sys.executable, ALIGN, f"{tmp}/cjobs.json", f"{tmp}/cout.json"], check=True)
        cres = json.load(open(f"{tmp}/cout.json"))
        best = {}
        for (i, t), r in zip(cands, cres):
            def ws(k):
                a = r["words"][k][0]
                near = [o for o in r["onsets"] if -0.16 <= o - a <= 0.06]
                return min(near, key=lambda o: abs(o - a)) if near else a
            offs = np.array([screen - ws(k) for k, screen in anchors[i]])
            spread = float(np.abs(offs - np.median(offs)).max()) if len(offs) > 1 else 0.0
            key = (round(spread, 2), t["len"])
            if i not in best or key < best[i][0]:
                best[i] = (key, t)
        for i, (key, t) in sorted(best.items()):
            shutil.copyfile(f"{vdir}/takes/{t['file']}", f"{vdir}/{i + 1:02d}.wav")
            print(f"  line {i + 1}: take {t['file']} (anchors spread {key[0]:.2f} s, {t['len']:.2f} s long, word-perfect {t['exact']})")
    jobs, lens = [], []
    for i, text in enumerate(lines):
        src = next(p for p in (f"{vdir}/{i + 1:02d}.wav", f"{vdir}/{i + 1:02d}.flac") if os.path.exists(p))
        y, _ = librosa.load(src, sr=SR, mono=True)
        y = trim(y, SR)
        f = f"{tmp}/{i + 1:02d}.wav"
        sf.write(f, y, SR)
        lens.append(len(y) / SR)
        words = [w for w in re.sub(r"[^a-z' ]", " ", say(text).lower()).split() if w]
        jobs.append({"file": f, "tokens": [[w] for w in words]})
    json.dump(jobs, open(f"{tmp}/jobs.json", "w"))
    subprocess.run([sys.executable, ALIGN, f"{tmp}/jobs.json", f"{tmp}/out.json"], check=True)
    res = json.load(open(f"{tmp}/out.json"))

    def word_start(i, k):
        a = res[i]["words"][k][0]
        near = [o for o in res[i]["onsets"] if -0.16 <= o - a <= 0.06]  # the sound starting just before the aligned letters
        return min(near, key=lambda o: abs(o - a)) if near else a

    want = []
    for i in range(len(lines)):
        offs = [screen - word_start(i, k) for k, screen in anchors[i]]
        want.append(float(np.median(offs)))
    starts = list(want)
    starts[0] = max(0.15, starts[0])
    for _ in range(200):  # move overlapping neighbours apart, half each
        moved = False
        for i in range(len(starts) - 1):
            over = starts[i] + lens[i] + GAP - starts[i + 1]
            if over > 1e-4:
                starts[i] -= over / 2
                starts[i + 1] += over / 2
                moved = True
        if starts[0] < 0.15:
            starts[0] = 0.15
            moved = True
        last = dur - 0.3 - lens[-1]
        if starts[-1] > last:
            starts[-1] = last
            moved = True
        if not moved:
            break
    slots = [(starts[i + 1] if i + 1 < len(starts) else dur - 0.2) - starts[i] - GAP for i in range(len(starts))]
    rows, errs = [], []
    for i in range(len(lines)):
        ws = [w for w in re.sub(r"[^a-z' ]", " ", say(lines[i]).lower()).split() if w]
        for k, screen in anchors[i]:
            e = starts[i] + word_start(i, k) - screen  # > 0: the word is said after its picture appears
            errs.append(e)
            rows.append(f"  line {i + 1} '{ws[k]}': said at {starts[i] + word_start(i, k):6.2f} s, on screen at {screen:6.2f} s  ({e:+.2f} s)  aligner score {res[i]['words'][k][2]:.2f}")
    print("\n".join(rows))
    print("line: start (wanted) length slot")
    for i in range(len(lines)):
        print(f"  {i + 1}: {starts[i]:6.2f} ({want[i]:6.2f}) {lens[i]:5.2f} {slots[i]:5.2f}{'  OVERRUNS' if lens[i] > slots[i] + 1e-3 else ''}")
    a = np.abs(errs)
    print(f"anchored words: {len(errs)}; median |offset| {np.median(a):.2f} s; worst {a.max():.2f} s; within 0.2 s: {(a <= 0.2).sum()}")
    json.dump({"name": tl["name"], "lang": lang, "voice_dir": vdir, "dur": dur, "hit": tl["hit"], "hold": tl["hold"], "starts": [round(s, 3) for s in starts], "slots": [round(s, 3) for s in slots],
               "lengths": [round(v, 3) for v in lens], "lines": lines, "anchor_offsets": [round(float(e), 3) for e in errs]}, open(out, "w"), indent=1)


main()
