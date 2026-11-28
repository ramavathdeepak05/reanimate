"""Fit a generated music track to the Konect film WITHOUT cutting it up.

    python fit.py <track> <out.wav>

1. Find the track's steady tempo (beatgrid.comb_fit) and stretch it to exactly 105 BPM.
2. Find its final hit (the last strong attack, after which the track only rings out). That beat is taken as a
   downbeat and placed on the film's last full downbeat (bar 27, 61.78 s), so the track ends as written, under the logo.
3. Use the 27 bars before it, uncut, as film bars 0-26. (A track with fewer than 27 bars before its final hit is
   rejected: exit code 2.)
4. The film's black hold (bars 9-10, 20.64-25.21 s) is made with a filter, not an edit: the music closes down to a
   warm low band over two beats, stays there 3.5 dB lower, and opens again through the last bar, fully open on the
   downbeat where the product enters.
5. If the first three bars are much quieter than the body, they are lifted to within 6 dB of it.
Writes a 65.0 s, 48 kHz stereo WAV and prints a JSON report.
"""
import json, subprocess, sys, tempfile, os
import numpy as np
import librosa, soundfile as sf
from scipy.signal import butter, sosfilt
from beatgrid import comb_fit, grid_score, HOP, SR, BEAT, T0, DUR

BAR = 4 * BEAT


def db(x):
    return 20 * np.log10(np.sqrt(np.mean(np.square(x))) + 1e-9) if len(x) else -80.0


def main():
    src, dest = sys.argv[1], sys.argv[2]
    y, sr = librosa.load(src, sr=SR, mono=True)
    env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=HOP)
    bpm, phase, _ = comb_fit(env, sr)
    ratio = (60 / bpm) / BEAT
    tmp = tempfile.mktemp(suffix=".wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-af", f"rubberband=tempo={ratio:.6f}:pitchq=quality", "-ar", "48000", "-ac", "2", tmp], check=True)
    full, fsr = sf.read(tmp)
    os.remove(tmp)
    mono = full.mean(axis=1)
    beat0 = (phase / ratio) % BEAT
    nbeats = int((len(mono) / fsr - beat0) / BEAT)
    bt = lambda k: int(round((beat0 + k * BEAT) * fsr))
    # how hard each beat is struck (the rise in level in its first 60 ms over the 60 ms before it) and how loud it is
    e_beat = np.array([db(mono[bt(k) : bt(k + 1)]) for k in range(nbeats)])
    att = np.array([db(mono[bt(k) : bt(k) + int(0.06 * fsr)]) - db(mono[max(0, bt(k) - int(0.06 * fsr)) : bt(k)]) for k in range(nbeats)])
    body = np.median(e_beat[8 : max(9, nbeats - 12)])
    # the end of the music: the last beat within 30 dB of the body
    last_audible = max(k for k in range(nbeats) if e_beat[k] > body - 30)
    # the final hit: the last beat, at most 3 bars before the end, that is as loud as the body
    cand = [k for k in range(max(0, last_audible - 12), last_audible + 1) if e_beat[k] > body - 4]
    hit = cand[-1] if cand else last_audible
    # walk back to the start of the last loud run of beats, if the hit is a held chord spanning several beats
    while hit - 1 in cand and att[hit] < 3 and e_beat[hit - 1] - e_beat[hit] < 1.5 and hit > last_audible - 8:
        hit -= 1
    start_beat = hit - 27 * 4
    report = {"src": src, "bpm": round(bpm, 2), "ratio": round(ratio, 5), "beats": nbeats, "final_hit_beat": int(hit), "rings_for_s": round((last_audible - hit + 1) * BEAT, 2)}
    if start_beat < 0:
        report["error"] = f"only {hit // 4} bars before the final hit; 27 are needed"
        print(json.dumps(report))
        sys.exit(2)
    n0 = bt(start_beat) - int(round(T0 * fsr))
    out = np.zeros((int(DUR * fsr), 2))
    seg = full[max(0, n0) : max(0, n0) + len(out)]
    out[max(0, -n0) : max(0, -n0) + len(seg)] = seg
    t = np.arange(len(out)) / fsr
    at = lambda fk: T0 + fk * BAR
    bar_levels = lambda: np.array([db(out[int(at(k) * fsr) : int(at(k + 1) * fsr)].mean(axis=1)) for k in range(28)])
    E0 = bar_levels()
    groove = float(np.median(E0[4:27]))
    # the opening: lifted if it is much quieter than the body
    gains = [float(np.clip((groove - 6.0) - E0[k], 0.0, 9.0)) for k in range(4)] + [0.0]
    lift = max(gains)
    if lift > 0.5:
        g = np.ones(len(out))
        for k in range(4):
            r = (t >= at(k)) & (t < at(k + 1))
            g[r] = 10 ** (gains[k] / 20)
            e = (t >= at(k + 1) - 0.08) & (t < at(k + 1))  # ease to the next bar's gain over the last 80 ms
            g[e] = 10 ** ((gains[k] + (gains[k + 1] - gains[k]) * (t[e] - (at(k + 1) - 0.08)) / 0.08) / 20)
        g[t < at(0)] = 10 ** (gains[0] / 20)
        out *= g[:, None]
    # the hold: a morph between the open sound and three low-passed copies
    natural = float(groove - E0[9:11].mean())
    if natural < 6.0:
        lp = lambda fc: sosfilt(butter(4, fc, btype="low", fs=fsr, output="sos"), out, axis=0)
        a0, a1 = at(9), at(11)
        # closedness c(t): 0 open, 1 closed (about 600 Hz): closes over two beats, holds, and opens over the last bar
        c = np.zeros(len(out))
        r = (t >= a0 - 0.1) & (t < a0 + 2 * BEAT)
        c[r] = np.sin(((t[r] - (a0 - 0.1)) / (2 * BEAT + 0.1)) * np.pi / 2)
        c[(t >= a0 + 2 * BEAT) & (t < a1 - BAR)] = 1.0
        r = (t >= a1 - BAR) & (t < a1)
        c[r] = np.cos(((t[r] - (a1 - BAR)) / BAR) * np.pi / 2) ** 0.6  # opens through the last bar, fully open on the downbeat
        w_open = np.clip(1 - 2 * c, 0, 1)
        w_2k = np.clip(1 - np.abs(2 * c - 1), 0, 1)
        w_600 = np.clip(2 * c - 1, 0, 1)
        gain = 10 ** (-3.5 * c / 20)
        out = (out * w_open[:, None] + lp(2200) * w_2k[:, None] + lp(600) * w_600[:, None]) * gain[:, None]
    g = np.ones(len(out))
    fz = t >= 64.5
    g[fz] = np.clip((64.97 - t[fz]) / 0.47, 0, 1) ** 2
    g[t < 0.015] = t[t < 0.015] / 0.015
    out *= g[:, None]
    sf.write(dest, out, fsr, subtype="PCM_24")
    yl, _ = librosa.load(dest, sr=SR, mono=True)
    envl = librosa.onset.onset_strength(y=yl, sr=SR, hop_length=HOP)
    Ea = bar_levels()
    report.update({
        "skipped_bars_at_start": round(start_beat / 4, 2), "opening_lift_db": round(lift, 1), "hold_made_by_filter": bool(natural < 6.0),
        "body_steadiness_db": round(float(np.std(E0[4:27])), 1), "quietest_body_bar_db_under": round(float(groove - E0[4:27].min()), 1),
        "level_62_4_to_63_5_db": round(db(out[int(62.4 * fsr) : int(63.5 * fsr)].mean(axis=1)), 1), "level_last_second_db": round(db(out[int(63.9 * fsr) : int(64.9 * fsr)].mean(axis=1)), 1),
        "grid_on": round(grid_score(envl, SR, BEAT, T0), 3), "grid_off": round(grid_score(envl, SR, BEAT, T0 + BEAT / 2), 3),
        "film_bar_db": [round(float(v)) for v in Ea],
    })
    print(json.dumps(report))


main()
