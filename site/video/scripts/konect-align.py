"""Forced alignment of the Konect voiceover: where each spoken word starts and ends in its recording.

Called by konect-cues.ts with a JSON job file; writes JSON. Uses torchaudio's MMS_FA model (a wav2vec2
CTC model trained for forced alignment; the weights download once from download.pytorch.org).

    python video/scripts/konect-align.py jobs.json out.json

jobs.json: [{"file": "...flac", "tokens": [["that"], ["a", "i"], ["tool"], ...]}, ...] - one entry per line,
one token list per display word (a display word such as "90%" is spoken as two tokens).
Output (out.json): per line, {"words": per display word [start, end, score], "onsets": [where sound starts
after a pause]}, in seconds within the file.
"""
import json
import sys

import numpy as np
import soundfile as sf
import torch
import torchaudio
import torchaudio.functional as F

bundle = torchaudio.pipelines.MMS_FA
model = bundle.get_model(with_star=False)
model.eval()
dictionary = bundle.get_dict(star=None)


def load(path):
    data, sr = sf.read(path, dtype="float32", always_2d=True)
    wav = torch.from_numpy(np.ascontiguousarray(data.mean(axis=1)))[None]
    return F.resample(wav, sr, bundle.sample_rate)


def align(path, words):
    wav = load(path)
    flat = [t for w in words for t in w]
    targets = torch.tensor([[dictionary[c] for t in flat for c in t]], dtype=torch.int32)
    with torch.inference_mode():
        emission, _ = model(wav)
        emission = torch.log_softmax(emission, dim=-1)
    labels, scores = F.forced_align(emission, targets, blank=0)
    spans = F.merge_tokens(labels[0], scores[0].exp())
    # spans are per character; regroup them into tokens, then tokens into display words
    ratio = wav.size(1) / emission.size(1) / bundle.sample_rate
    out, k = [], 0
    for w in words:
        n = sum(len(t) for t in w)
        chars = spans[k : k + n]
        k += n
        score = sum(s.score * (s.end - s.start) for s in chars) / max(1, sum(s.end - s.start for s in chars))
        out.append([round(chars[0].start * ratio, 3), round(chars[-1].end * ratio, 3), round(float(score), 3)])
    return out


def onsets(path, hop=0.005, quiet_for=0.1):
    """Where sound starts after a pause, from the level alone (independent of the aligner).

    Level in 10 ms windows every 5 ms. Speech is anything within 35 dB of the file's loud level, silence
    anything 45 dB or more below it. An onset is a rise into speech after at least `quiet_for` seconds of
    silence (the start of the file counts as silence), placed at the last silent window before the rise."""
    data, sr = sf.read(path, dtype="float32", always_2d=True)
    x = data.mean(axis=1)
    h, w = int(sr * hop), int(sr * 0.010)
    frames = np.lib.stride_tricks.sliding_window_view(x, w)[::h]
    db = 20 * np.log10(np.sqrt((frames**2).mean(axis=1)) + 1e-9)
    loud = np.percentile(db, 99)
    speech, silence = loud - 35, loud - 45
    out, quiet, last_quiet = [], 10**9, -1
    for i, v in enumerate(db):
        if v < silence:
            quiet += 1
            last_quiet = i
        elif v >= speech:
            if quiet * hop >= quiet_for:
                # sound must last: at least 60 ms above the silence level after the rise
                if (db[i : i + int(0.06 / hop)] >= silence).all():
                    out.append(round((last_quiet + 1) * hop, 3))
            quiet = 0
    return out


jobs = json.load(open(sys.argv[1]))
json.dump(
    [{"words": align(j["file"], j["tokens"]), "onsets": onsets(j["file"])} for j in jobs],
    open(sys.argv[2], "w"),
)
