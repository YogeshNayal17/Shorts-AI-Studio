// Caption sync check: transcribes the audio of the rendered/preview video and compares every matched word with words.json.
//   node tools/sync-check.mjs <slug> [--file <mp4>]      exit code 2 if captions drift by more than 0.35 s
// This is what would have caught a stale voice file or a sped-up take that no longer matches its timings.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { epPaths, readJson, HF_CLI } from "./common.mjs";

const args = process.argv.slice(2);
const slug = args[0];
if (!slug) throw new Error("usage: node tools/sync-check.mjs <slug> [--file video.mp4]");
const P = epPaths(slug); const dir = P.root;
const file = args.includes("--file") ? path.resolve(args[args.indexOf("--file") + 1]) : [path.join(P.output, `${slug}.mp4`), path.join(P.previews, `${slug}.preview.mp4`)].filter((f) => fs.existsSync(f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0]; // newest of final / preview
if (!file) throw new Error("no mp4 found; render a preview first");
const tmp = path.join(P.videoDir, "_sync");
fs.mkdirSync(tmp, { recursive: true });
const wav = path.join(tmp, "audio.wav");
spawnSync("ffmpeg", ["-y", "-v", "error", "-i", file, "-vn", "-ar", "48000", "-ac", "1", wav]);
fs.rmSync(path.join(tmp, "transcript.json"), { force: true });
spawnSync("node", [HF_CLI, "transcribe", wav, "--engine", "parakeet", "--dir", tmp], { encoding: "utf8" });
const tr = readJson(path.join(tmp, "transcript.json"), []);
const words = readJson(P.words, []);
fs.rmSync(tmp, { recursive: true, force: true });
const n = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const diffs = [];
let j = 0;
const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let k = 1; k <= b.length; k++) d[0][k] = k; for (let i = 1; i <= a.length; i++) for (let k = 1; k <= b.length; k++) d[i][k] = Math.min(d[i - 1][k] + 1, d[i][k - 1] + 1, d[i - 1][k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1)); return d[a.length][b.length]; };
const close = (a, b) => a === b || (a.length >= 5 && b.length >= 5 && lev(a, b) <= 1) || (a.length >= 7 && b.length >= 7 && lev(a, b) <= 2);
for (const w of words) {
  if (n(w.text).length < 4) continue;
  const prevCaption = diffs.length ? diffs.at(-1).caption : -1;
  for (let k = j; k < Math.min(tr.length, j + 14); k++) {
    // a match is only accepted if it is plausible in time (within 6 s of where the caption says), so a wrong word cannot drag the comparison
    if (close(n(tr[k].text), n(w.text)) && Math.abs(tr[k].start - w.start) < 6) { diffs.push({ text: w.text, caption: w.start, audio: tr[k].start, d: tr[k].start - w.start }); j = k + 1; break; }
  }
}
if (diffs.length < 10) {
  console.error(`transcript words: ${tr.length}, caption words: ${words.length}`); console.error(`only ${diffs.length} words matched; cannot judge sync`); process.exit(2); }
const mean = diffs.reduce((a, x) => a + x.d, 0) / diffs.length;
const max = Math.max(...diffs.map((x) => Math.abs(x.d - mean)));
const worst = diffs.reduce((a, x) => (Math.abs(x.d) > Math.abs(a.d) ? x : a));
console.log(`sync: ${diffs.length} words compared, mean offset ${mean.toFixed(2)} s, worst "${worst.text}" ${worst.d.toFixed(2)} s (caption ${worst.caption.toFixed(1)} s vs audio ${worst.audio.toFixed(1)} s)`);
const ok = Math.abs(mean) <= 0.25 && max <= 0.35;
console.log(ok ? "SYNC OK (captions follow the voice)" : "SYNC FAIL: captions drift from the voice; regenerate words.json from the exact audio in the video (voice.mjs) and rebuild");
process.exit(ok ? 0 : 2);
