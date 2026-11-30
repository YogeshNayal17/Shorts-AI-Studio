// Trim dead air before the first word and after the last, shift words.json. Idempotent (always trims from 3-voice/takes/voice.untrimmed.*).
//   node tools/trim-voice.mjs <slug> [--lead 0.25] [--tail 0.6]
import fs from "node:fs";
import path from "node:path";
import { epPaths, readJson, writeJson, run, probeDuration } from "./common.mjs";

const args = process.argv.slice(2);
const slug = args[0];
if (!slug) throw new Error("usage: node tools/trim-voice.mjs <slug> [--lead 0.25] [--tail 0.6]");
const opt = (n, d) => (args.includes("--" + n) ? +args[args.indexOf("--" + n) + 1] : d);
const P = epPaths(slug);
const ep = readJson(P.episode, {});
if (!fs.existsSync(P.wordsUntrimmed) && fs.existsSync(P.words)) fs.copyFileSync(P.words, P.wordsUntrimmed); // always trim from the untrimmed originals
const words = readJson(P.wordsUntrimmed, readJson(P.words, []));
const file = path.join(P.voiceDir, ep.voice?.file || "voice.wav");
if (!words.length) throw new Error("no words.json");
const lead = opt("lead", 0.25), tail = opt("tail", 0.6);
fs.mkdirSync(P.takes, { recursive: true });
const raw = path.join(P.takes, "voice.untrimmed" + path.extname(file));
if (!fs.existsSync(raw)) fs.copyFileSync(file, raw);
const cut = Math.max(0, words[0].start - lead);
const end = Math.min(probeDuration(raw), words[words.length - 1].end + tail);
run("ffmpeg", ["-y", "-v", "error", "-ss", String(cut), "-to", String(end), "-i", raw, file]);
words.forEach((w) => ((w.start = +(w.start - cut).toFixed(3)), (w.end = +(w.end - cut).toFixed(3))));
writeJson(P.words, words);
ep.duration = +(end - cut + 0.1).toFixed(2);
writeJson(P.episode, ep);
console.log(`trimmed ${cut.toFixed(2)} s lead; new duration ${ep.duration} s`);
