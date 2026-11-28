"""Local description of a soundtrack (no upload): tempo, key guess, brightness, how percussive and how busy it is."""
import sys, json, numpy as np, librosa
from beatgrid import comb_fit, HOP, SR
def feats(path):
    y, sr = librosa.load(path, sr=SR, mono=True)
    env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=HOP)
    bpm, ph, share = comb_fit(env, sr, 70, 180)
    h, p = librosa.effects.hpss(y)
    chroma = librosa.feature.chroma_cqt(y=h, sr=sr).mean(axis=1)
    maj = np.array([6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88]); mnr = np.array([6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17])
    names = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
    best = max(((np.corrcoef(np.roll(maj,k), chroma)[0,1], names[k]+' major') for k in range(12)), key=lambda x:x[0])
    bestm = max(((np.corrcoef(np.roll(mnr,k), chroma)[0,1], names[k]+' minor') for k in range(12)), key=lambda x:x[0])
    S = np.abs(librosa.stft(y, n_fft=4096)); f = librosa.fft_frequencies(sr=sr, n_fft=4096); P2 = (S**2).mean(axis=1); tot = P2.sum()
    band = lambda a,b: round(float(10*np.log10(P2[(f>=a)&(f<b)].sum()/tot+1e-12)),1)
    onsets = librosa.onset.onset_detect(onset_envelope=env, sr=sr, hop_length=HOP, units='time')
    rms = librosa.feature.rms(y=y, frame_length=4096, hop_length=2048)[0]
    sec = [round(float(20*np.log10(np.sqrt(np.mean(y[int(a*sr):int((a+5)*sr)]**2))+1e-9)),1) for a in range(0, int(len(y)/sr)-4, 5)]
    return {"file": path.split('/')[-1], "seconds": round(len(y)/sr,1), "bpm": round(bpm,1), "beat_share": round(share,3), "key_major": (round(float(best[0]),2), best[1]), "key_minor": (round(float(bestm[0]),2), bestm[1]),
            "percussive_share": round(float((p**2).sum()/((p**2).sum()+(h**2).sum())),2), "onsets_per_s": round(len(onsets)/(len(y)/sr),2), "centroid_hz": int(librosa.feature.spectral_centroid(y=y, sr=sr).mean()),
            "bands_db": {"sub<60": band(20,60), "bass60-200": band(60,200), "lowmid200-800": band(200,800), "mid800-3k": band(800,3000), "pres3k-8k": band(3000,8000), "air>8k": band(8000,11025)}, "level_every_5s_db": sec}
for a in sys.argv[1:]: print(json.dumps(feats(a), default=float))
