"""The Konect ad's mix: nine voice lines + a music bed already on the film's grid -> a stereo master and a muxed film.

    python mix.py <voice_dir> <music.wav> <out_prefix> [--picture silent.mp4] [--vmr 11] [--lufs -14] [--timeline tl.json]

--timeline: for a shorter cut, a JSON with `starts`, `slots` and `dur` (place.py writes it); the default is the 65 s film.

voice_dir holds 01.wav ... 09.wav (or .flac). Writes <out_prefix>.wav (48 kHz stereo master), <out_prefix>.json (what
was measured) and, with --picture, <out_prefix>.mp4 (the video stream copied, AAC 256 kb/s).

What it does, and why:
- each line: silence trimmed; if it overruns its slot, pauses between phrases are shortened to 0.18 s and only then is
  it sped up (at most 6%); every line is brought to the same loudness, so the read is even from line to line;
- voice bus: high-pass 75 Hz, a little off 250 Hz (boxiness), +2 dB around 3.2 kHz (presence), de-esser, 3:1 compression;
  kept dry and in the centre;
- music bus: stereo kept and its side signal raised 3 dB (the tracks are narrower than the reference); 3 dB less below 70 Hz and 3 dB more above 5.5 kHz (the generated tracks are bassier and
  duller than the client's reference soundtrack); a wide 2.5 dB dip around 2.8 kHz to leave room for the voice; ducked by the voice
  by about 6 dB (1.5:1 over a low threshold, 0.42 s release) so it comes up between lines without pumping;
- the music level is set by measurement: the voice sits `--vmr` dB above the ducked music while someone is speaking;
- master: two-pass loudness normalisation to `--lufs` LUFS integrated with a true-peak ceiling of -1 dBTP.
"""
import json, os, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
import librosa
import pyloudnorm as pyln

STARTS = [0.3, 4.2, 9.2, 17.3, 25.8, 33.3, 44.7, 53.2, 60.3]
SLOTS = [3.7, 4.8, 7.9, 8.3, 7.3, 11.2, 8.3, 6.9, 3.9]
DUR = 65.0
SR = 48000
LINE_LUFS = -19.0
MAX_TEMPO = 1.06


def arg(name, default):
    return type(default)(sys.argv[sys.argv.index(name) + 1]) if name in sys.argv else default


def trim(y, sr, thr_db=-42.0, pad=0.025):
    e = librosa.feature.rms(y=y, frame_length=1024, hop_length=256)[0]
    db = 20 * np.log10(e / (e.max() + 1e-9) + 1e-9)
    idx = np.where(db > thr_db)[0]
    a = max(0, idx[0] * 256 - int(pad * sr))
    b = min(len(y), (idx[-1] + 1) * 256 + int(0.06 * sr))
    return y[a:b]


def tighten(y, sr, need, keep=0.18, thr_db=-40.0):
    """Take `need` seconds out of the pauses between phrases, each in proportion to how much longer than `keep`
    seconds it is (never below `keep`), with short fades at the cuts."""
    e = librosa.feature.rms(y=y, frame_length=1024, hop_length=256)[0]
    db = 20 * np.log10(e / (e.max() + 1e-9) + 1e-9)
    quiet = db < thr_db
    pauses, i, n = [], 0, len(quiet)
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]:
                j += 1
            if (j - i) * 256 / sr > keep and i > 0 and j < n:
                pauses.append((i * 256, j * 256))
            i = j
        else:
            i += 1
    spare = sum((b - a) / sr - keep for a, b in pauses)
    if spare <= 0:
        return y
    share = min(1.0, need / spare)
    out, pos = [], 0
    for a, b in pauses:
        cut = int(((b - a) / sr - keep) * share * sr)
        mid = (a + b) // 2
        out.append(y[pos : mid - cut // 2].copy())
        pos = mid + cut - cut // 2
    out.append(y[pos:].copy())
    f = int(0.004 * sr)
    for k in range(len(out)):
        if len(out[k]) > 2 * f:
            if k > 0:
                out[k][:f] *= np.linspace(0, 1, f)
            if k < len(out) - 1:
                out[k][-f:] *= np.linspace(1, 0, f)
    return np.concatenate(out)


def run(args):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", *args], capture_output=True, text=True)
    if r.returncode != 0:
        raise SystemExit("ffmpeg failed: " + r.stderr[-800:])
    return r.stderr


def main():
    global STARTS, SLOTS, DUR
    vdir, music, prefix = sys.argv[1], sys.argv[2], sys.argv[3]
    tl_file = arg("--timeline", "")
    if tl_file:
        tl = json.load(open(tl_file))
        STARTS, SLOTS, DUR = tl["starts"], tl["slots"], float(tl["dur"])
    picture = arg("--picture", "")
    vmr_target = arg("--vmr", 11.0)
    lufs = arg("--lufs", -14.0)
    tmp = tempfile.mkdtemp(prefix="konect-mix-")
    report = {"voice_dir": vdir, "music": music, "lines": []}
    files = []
    for i in range(len(STARTS)):
        src = next(p for p in (f"{vdir}/{i + 1:02d}.wav", f"{vdir}/{i + 1:02d}.flac") if os.path.exists(p))
        y, sr = librosa.load(src, sr=SR, mono=True)
        y = trim(y, SR)
        raw = len(y) / SR
        tightened = False
        if raw > SLOTS[i]:
            y = tighten(y, SR, raw - SLOTS[i] + 0.03)
            tightened = True
        tempo = 1.0
        f = f"{tmp}/{i + 1:02d}.wav"
        y = y * 10 ** ((LINE_LUFS - pyln.Meter(SR, block_size=0.2).integrated_loudness(y)) / 20)
        sf.write(f, y, SR, subtype="PCM_24")
        if len(y) / SR > SLOTS[i]:
            tempo = min(MAX_TEMPO, len(y) / SR / SLOTS[i])
            g = f"{tmp}/{i + 1:02d}t.wav"
            run(["-v", "error", "-y", "-i", f, "-af", f"rubberband=tempo={tempo:.5f}:pitchq=quality:formant=preserved", "-ar", str(SR), g])
            f = g
        final = sf.info(f).duration
        files.append(f)
        report["lines"].append({"line": i + 1, "spoken": round(raw, 2), "slot": SLOTS[i], "pauses_shortened": tightened, "tempo": round(tempo, 3), "final": round(final, 2), "fits": bool(final <= SLOTS[i] + 0.2)})

    n = len(files)
    voice_chain = "highpass=f=75,equalizer=f=250:width_type=o:w=1.2:g=-1.5,equalizer=f=3200:width_type=o:w=1.3:g=2,deesser=i=0.3:m=0.5:f=0.5,acompressor=threshold=-21dB:ratio=3:attack=8:release=120:makeup=2.5"
    delayed = ";".join(f"[{i}:a]adelay={int(STARTS[i] * 1000)}:all=1[v{i}]" for i in range(n))
    voice_bus = f"{delayed};{''.join(f'[v{i}]' for i in range(n))}amix=inputs={n}:normalize=0,{voice_chain},apad=whole_dur={DUR},atrim=0:{DUR},aformat=channel_layouts=stereo[voice]"

    def render(music_db, dest_mix, stems=False):
        graph = (
            f"{voice_bus};[voice]asplit=3[vo][key][vstem];"
            f"[{n}:a]aresample={SR},aformat=channel_layouts=stereo,stereotools=slev=1.4,highpass=f=30,bass=g=-3:f=70:width_type=s:w=0.7,treble=g=3:f=5500:width_type=s:w=0.7,equalizer=f=2800:width_type=o:w=1.6:g=-2.5,volume={music_db}dB[m];"
            f"[m][key]sidechaincompress=threshold=0.012:ratio=1.5:attack=15:release=420:knee=6[duck];[duck]asplit=2[d1][mstem];"
            f"[vo][d1]amix=inputs=2:normalize=0,alimiter=limit=0.89:attack=5:release=60[mix]"
        )
        ins = sum((["-i", f] for f in files), []) + ["-i", music]
        outs = ["-map", "[mix]", "-ar", str(SR), "-c:a", "pcm_s24le", dest_mix]
        outs += ["-map", "[vstem]", "-ar", str(SR), "-c:a", "pcm_s24le", f"{tmp}/voice.wav", "-map", "[mstem]", "-ar", str(SR), "-c:a", "pcm_s24le", f"{tmp}/music.wav"]
        run(["-v", "error", "-y", *ins, "-filter_complex", graph, *outs])

    def vmr():
        v, _ = sf.read(f"{tmp}/voice.wav")
        m, _ = sf.read(f"{tmp}/music.wav")
        v, m = v.mean(axis=1), m.mean(axis=1)
        hop = int(0.4 * SR)
        fr = lambda x: np.array([np.sqrt(np.mean(x[a : a + hop] ** 2)) for a in range(0, len(x) - hop, hop)])
        fv, fm = 20 * np.log10(fr(v) + 1e-9), 20 * np.log10(fr(m) + 1e-9)
        speaking = fv > fv.max() - 18
        gaps = ~speaking
        t = np.arange(len(fv)) * 0.4
        fifths = [(DUR * k / 5, DUR * (k + 1) / 5) for k in range(5)] if tl_file else [(0, 9.2), (9.2, 20.6), (25.2, 43.5), (43.5, 59.5), (59.5, 65)]
        per = [round(float(np.median((fv - fm)[speaking & (t >= a) & (t < b)])), 1) if (speaking & (t >= a) & (t < b)).any() else None for a, b in fifths]
        return float(np.median(fv[speaking] - fm[speaking])), float(np.median(fm[gaps & (t > 1) & (t < DUR - 3)]) - np.median(fm[speaking])), per

    music_db = -12.0
    for _ in range(3):
        render(music_db, f"{tmp}/mix.wav")
        d, lift, per = vmr()
        if abs(d - vmr_target) < 0.4:
            break
        music_db += d - vmr_target
    report.update({"music_gain_db": round(music_db, 1), "voice_over_music_db": round(d, 1), "music_rise_between_lines_db": round(lift, 1), "voice_over_music_by_section_db": per})

    # two-pass loudness normalisation
    err = run(["-i", f"{tmp}/mix.wav", "-af", f"loudnorm=I={lufs}:TP=-1.0:LRA=11:print_format=json", "-f", "null", "-"])
    j = json.loads(err[err.rindex("{") : err.rindex("}") + 1])
    run(["-v", "error", "-y", "-i", f"{tmp}/mix.wav", "-af", f"loudnorm=I={lufs}:TP=-1.0:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true", "-ar", str(SR), "-c:a", "pcm_s24le", f"{prefix}.wav"])
    err = run(["-i", f"{prefix}.wav", "-af", "ebur128=peak=true", "-f", "null", "-"])
    tail = err[err.rindex("Summary:") :]
    grab = lambda k: float(tail.split(k)[1].split()[0])
    y, _ = sf.read(f"{prefix}.wav")
    corr = float(np.corrcoef(y[:, 0], y[:, 1])[0, 1])
    report.update({"integrated_lufs": grab("I:"), "lra": grab("LRA:"), "true_peak_dbfs": grab("Peak:"), "stereo_correlation": round(corr, 3), "last_sound_s": round(float(np.where(np.abs(y).max(axis=1) > 10 ** (-60 / 20))[0][-1] / SR), 2)})
    if picture:
        run(["-v", "error", "-y", "-i", picture, "-i", f"{prefix}.wav", "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-ar", str(SR), "-t", str(DUR), "-movflags", "+faststart", f"{prefix}.mp4"])
    json.dump(report, open(f"{prefix}.json", "w"), indent=1)
    print(json.dumps(report))


if __name__ == "__main__":
    main()
