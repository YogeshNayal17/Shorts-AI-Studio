// Shorten long silent gaps between words (expressive v3 pauses) and shift word timings.
//   node tools/tighten-voice.mjs <slug> [--max-gap 0.6] [--keep 0.45]
// Gaps longer than --max-gap are cut down to --keep seconds. Backs up voice.mp3 -> voice.untightened.mp3 once.
import fs from "node:fs";
import path from "node:path";
import { episodeDir, readJson, writeJson, run, probeDuration } from "../common.mjs";

const args = process.argv.slice(2);
const slug = args[0];
if (!slug) throw new Error("usage: node tools/tighten-voice.mjs <slug> [--max-gap 0.6] [--keep 0.45]");
const opt = (n, d) => (args.includes("--" + n) ? +args[args.indexOf("--" + n) + 1] : d);
const maxGap = opt("max-gap", 0.6), keep = opt("keep", 0.45);
const dir = episodeDir(slug);
const assets = path.join(dir, "assets");
const ep = readJson(path.join(dir, "episode.json"), {});
const src = path.join(assets, ep.voice?.file || "voice.mp3");
const bak = path.join(assets, "voice.untightened.mp3");
if (!fs.existsSync(bak)) fs.copyFileSync(src, bak);
const words = readJson(path.join(dir, "words.json"), []);
const total = probeDuration(bak);

// segments of the original audio to keep: [from,to] ; gaps get trimmed symmetrically around the middle
const segs = [];
let from = 0, removed = 0;
const newWords = words.map((w) => ({ ...w }));
let shift = 0;
for (let i = 0; i < words.length; i++) {
  if (i > 0) {
    const gap = words[i].start - words[i - 1].end;
    if (gap > maxGap) {
      const cut = gap - keep;
      const a = words[i - 1].end + keep / 2, b = words[i].start - keep / 2;
      segs.push([from, a]);
      from = b;
      shift += cut;
    }
  }
  newWords[i].start = +(words[i].start - shift).toFixed(3);
  newWords[i].end = +(words[i].end - shift).toFixed(3);
}
segs.push([from, total]);
if (segs.length === 1) {
  console.log("no gaps over", maxGap, "s");
  process.exit(0);
}
const filt = segs.map(([a, b], i) => `[0:a]atrim=${a.toFixed(3)}:${b.toFixed(3)},asetpts=PTS-STARTPTS[s${i}]`).join(";") +
  ";" + segs.map((_, i) => `[s${i}]`).join("") + `concat=n=${segs.length}:v=0:a=1[out]`;
run("ffmpeg", ["-y", "-v", "error", "-i", bak, "-filter_complex", filt, "-map", "[out]", "-b:a", "128k", src]);
writeJson(path.join(dir, "words.json"), newWords);
ep.duration = +(probeDuration(src) + 0.3).toFixed(2);
writeJson(path.join(dir, "episode.json"), ep);
console.log(`tightened ${segs.length - 1} gaps, new duration ${ep.duration}s`);
