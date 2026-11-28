# Konect ad: voice, music and mix (second pass)

Tools for the ad's soundtrack. They use the Gemini API (`GEMINI_API_KEY` or `GEMINI_API`), bun, ffmpeg and Python
(librosa, soundfile, pyloudnorm, scipy). Run them from a scratch folder that holds copies of these files; they read and
write `vo/`, `music/` and `mixes/` under the current directory.

The picture is cut to nine voice lines with fixed start times and to a 105 BPM beat grid (a beat every 0.5714 s from
0.07 s). Nothing here changes the picture.

## Voice

- `lines.ts`: the Indian English and Hinglish scripts, the line slots, and the acting direction.
- `tts.ts`: one line with `gemini-3.8-flash-tts` through the Interactions API. The direction goes in a
  `speech_metadata` annotation, so it is never read aloud. Voices are native Indian English voices from the voice
  library (`GET /v1beta/voices`, ids such as `en-in-advisor-3`), not a US voice asked to imitate an accent.
- `audition.ts <en|hi> <voice,...>`: the whole script in many voices, with each line's length against its slot.
- `voset.ts <en|hi> <voice> [takes]`: a nine-line set; each take is checked word for word by a listening model and the
  take kept is an exact one that fits its slot.
- `judge.ts`: a blind pairwise tournament between clips, judged by two listening models in both play orders. It is
  noisy (the first-played clip wins about 70% of games), so it is only good for coarse differences.

Recorded sets are in `assets/konect/vo2/<en|hi>-<voice>/01..09.flac`.

## Music

- `music.ts <out.mp3> <prompt.txt>`: one instrumental with `lyria-3.5`. The prompts that worked are in `prompts/`:
  one continuous groove, no breakdown, a final hit; no words such as "advert" or "brand", which pull the model
  towards corporate stock music.
- `beatgrid.py`: tempo and beat phase of a track (a comb fit that assumes one steady tempo).
- `fit.py <track> <out.wav>`: stretches the track to exactly 105 BPM and places its own final hit on the film's last
  downbeat (61.78 s), using the 27 bars before it uncut. The film's black hold (20.64-25.21 s) is made with a filter
  that closes and reopens, not with an edit.

Fitted tracks are in `assets/konect/music2/`.

## Mix

- `mix.py <voice_dir> <music.wav> <out_prefix> [--picture silent.mp4] [--vmr 11] [--lufs -14]`: trims and levels the
  lines, places them on their start times, keeps the music in stereo and ducks it about 6 dB under the voice, sets
  the music level by measurement (the voice sits `--vmr` dB above it while someone is speaking), and normalises to
  -14 LUFS with a -1 dBTP ceiling. It writes a WAV master, a JSON report and, with `--picture`, the film.
- `verify.ts`: two listening models transcribe a finished mix and report any scripted word that is missing or masked.

## A shorter cut

For a cut of the film (`src/konect/cuts.js`, `scripts/konect-cut.ts <name> --json cut.json`), the same tools take the cut's timeline:

1. `timeline.ts cut.json tl0.json`: the cut's lines (`CUT45` in `lines.ts`), each line's anchors (a spoken word and the on-screen moment it belongs to), first-guess starts and slots, the final hit's time and the black hold's range.
2. `voset.ts <en|hi> <voice> 7 --timeline tl0.json [--plain]`: several takes of every line, each checked word for word; all takes are listed in `takes.json`. `--plain` repeats the first film's American voice (a prebuilt voice, no direction).
3. `place.py tl0.json <en|hi> <voice_dir> tl.json --best-take`: locates the anchored words in every take with the forced aligner (`scripts/konect-align.py`), keeps for each line the word-perfect take whose own rhythm fits the picture best, and starts each line where its anchored words meet their on-screen text. It prints how far each word is from its picture.
4. `fit.py track.mp3 out.wav --timeline tl.json`: the final hit at the cut's hit time, the filter dip over the cut's hold, and an echo tail after the hit so the music does not stop under the last words.
5. `mix.py <voice_dir> out.wav <prefix> --timeline tl.json --picture <cut>.mp4`, then `srt.ts tl.json out.srt` for subtitles.

## Limits

Nobody who made this could hear it. Choices between voices and between tracks were made by listening models and by
measurement, and should be confirmed by ear. Lyria output carries a SynthID watermark; check Google's terms before
paid use.
