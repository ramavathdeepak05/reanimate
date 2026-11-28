"""Beat tools for the Konect ad's music.

    python beatgrid.py measure <track>
    python beatgrid.py lock <track> <out.wav>     # stretch to 105 BPM, put beats on the film's grid, cut to 65 s

The film's grid: a beat every 60/105 s starting at 0.07 s; a downbeat every 4 beats from 0.07 s.
`measure` prints tempo, how steady it is, and a grid score: the share of onset energy that falls within 60 ms of a
grid beat (after the best constant shift for an unlocked track, and with no shift at all for a locked one).
"""
import json, subprocess, sys
import numpy as np
import librosa

BEAT = 60 / 105
T0 = 0.07
DUR = 65.0
SR = 22050
HOP = 256


def analyse(path):
    y, sr = librosa.load(path, sr=SR, mono=True)
    env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=HOP)
    tempo, beats = librosa.beat.beat_track(onset_envelope=env, sr=sr, hop_length=HOP, start_bpm=105, tightness=200, units="time")
    beats = np.asarray(beats)
    bpm, phase, share = comb_fit(env, sr)
    b, a = 60 / bpm, phase  # beat k is at a + b*k
    # how far the tracker's beats sit from the steady comb (a slipped tracker shows up here, not in the tempo)
    d = np.abs(((beats - a + b / 2) % b) - b / 2)
    return y, sr, env, beats, float(a), float(b), float(np.median(d))


def comb_fit(env, sr, lo=96.0, hi=114.0):
    """The steady beat that best explains the track: the (bpm, phase) whose comb collects the most onset energy.
    Robust where a beat tracker slips (breakdowns, fills): it assumes one tempo for the whole track."""
    t = np.arange(len(env)) * HOP / sr
    best = (0, 105.0, 0.0)
    for bpm in np.arange(lo, hi, 0.02):
        per = 60 / bpm
        ph = (t % per)
        hist, _ = np.histogram(ph, bins=np.linspace(0, per, int(per / 0.004) + 1), weights=env)
        w = max(1, int(0.03 / 0.004))  # +-30 ms window, circular
        sm = np.convolve(np.concatenate([hist[-w:], hist, hist[:w]]), np.ones(2 * w + 1), mode="valid")
        i = int(np.argmax(sm))
        if sm[i] > best[0]:
            best = (float(sm[i]), float(bpm), float((i + 0.5) * per / len(hist)))
    return best[1], best[2], best[0] / max(1e-9, env.sum())


def grid_score(env, sr, period, phase):
    """Share of onset energy within 60 ms of a beat of the grid phase + period*k."""
    t = np.arange(len(env)) * HOP / sr
    d = np.abs(((t - phase + period / 2) % period) - period / 2)
    return float(env[d < 0.06].sum() / max(1e-9, env.sum()))


def bar_phase(y, sr, a, b):
    """Which of the four beat positions is most likely the downbeat: where the low end hits hardest and where the
    sound changes most from one bar to the next."""
    S = np.abs(librosa.stft(y, n_fft=2048, hop_length=HOP))
    freqs = librosa.fft_frequencies(sr=sr, n_fft=2048)
    low = S[freqs < 120].sum(axis=0)
    mel = librosa.power_to_db(librosa.feature.melspectrogram(S=S**2, sr=sr, n_mels=40))
    t = np.arange(S.shape[1]) * HOP / sr
    n = int((t[-1] - a) / b)
    scores = []
    for p in range(4):
        idx = [np.argmin(np.abs(t - (a + b * k))) for k in range(p, n, 4)]
        kick = np.mean([low[max(0, i - 2) : i + 4].max() for i in idx])
        bars = [mel[:, i : i + int(4 * b * sr / HOP)].mean(axis=1) for i in idx if i + int(4 * b * sr / HOP) < mel.shape[1]]
        change = np.mean([np.linalg.norm(bars[j + 1] - bars[j]) for j in range(len(bars) - 1)]) if len(bars) > 2 else 0
        scores.append((float(kick), float(change)))
    kicks = np.array([s[0] for s in scores]); ch = np.array([s[1] for s in scores])
    z = (kicks - kicks.mean()) / (kicks.std() + 1e-9) + (ch - ch.mean()) / (ch.std() + 1e-9)
    return int(np.argmax(z)), [round(float(v), 2) for v in z]


def measure(path, locked=False):
    y, sr, env, beats, a, b, sd = analyse(path)
    out = {"file": path, "seconds": round(len(y) / sr, 2), "bpm": round(60 / b, 3), "first_beat": round(a % b, 3), "beat_jitter_ms": round(sd * 1000, 1)}
    if locked:
        out["grid_score"] = round(grid_score(env, sr, BEAT, T0), 3)
        out["off_grid_score"] = round(grid_score(env, sr, BEAT, T0 + BEAT / 2), 3)
    else:
        out["own_grid_score"] = round(grid_score(env, sr, b, a), 3)
    p, z = bar_phase(y, sr, a, b)
    out["downbeat_guess"] = p
    out["downbeat_scores"] = z
    return out, (y, sr, a, b, p)


if __name__ == "__main__":
    cmd, path = sys.argv[1], sys.argv[2]
    if cmd == "measure":
        print(json.dumps(measure(path, locked="--locked" in sys.argv)[0]))
    elif cmd == "lock":
        dest = sys.argv[3]
        info, (y, sr, a, b, p) = measure(path)
        ratio = b / BEAT  # > 1: the track is slower than 105 BPM and is sped up
        # after the stretch, beat k is at (a + b*k)/ratio; start reading at the guessed downbeat nearest the head,
        # so that it lands on the film's first downbeat (0.07 s)
        first_down = (a + b * p) / ratio
        while first_down - 4 * BEAT >= 0.0:
            first_down -= 4 * BEAT
        skip = first_down - T0  # seconds of the stretched track to drop (negative: pad instead)
        chain = f"rubberband=tempo={ratio:.6f}:pitchq=quality"
        chain += f",atrim=start={skip:.4f},asetpts=PTS-STARTPTS" if skip >= 0 else f",adelay={int(-skip * 1000)}:all=1"
        chain += f",apad=whole_dur={DUR},atrim=0:{DUR}"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-af", chain, "-ar", "48000", "-ac", "2", dest], check=True)
        after = measure(dest, locked=True)[0]
        print(json.dumps({"before": info, "ratio": round(ratio, 5), "skip": round(skip, 3), "after": after}))
