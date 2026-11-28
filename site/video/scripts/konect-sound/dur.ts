// The spoken length of a clip: the file with the silence at both ends ignored.
export function spoken(file: string) {
  const r = Bun.spawnSync(["ffmpeg", "-hide_banner", "-i", file, "-af", "silencedetect=noise=-40dB:d=0.12", "-f", "null", "-"]);
  const err = r.stderr.toString();
  const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(err)!;
  const dur = Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  const ends = [...err.matchAll(/silence_end: ([\d.]+)/g)].map((x) => Number(x[1]));
  const starts = [...err.matchAll(/silence_start: ([\d.]+)/g)].map((x) => Number(x[1]));
  const head = starts[0] !== undefined && starts[0] < 0.05 && ends[0] !== undefined ? ends[0] : 0;
  const tail = starts.length > ends.length ? starts[starts.length - 1] : dur;
  return { head, tail, len: tail - head };
}
