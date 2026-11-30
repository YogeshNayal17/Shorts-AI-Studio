// Turn retention-map.json beats[].headline into timed on-screen headlines (episode.json > beats), after voice timings exist.
//   node tools/beats-plan.mjs <slug> [--hold 3.0] [--dry]
// Each headline starts 0.1 s after its sentence starts and stays until the next headline (max --hold s, min 1.2 s).
// Headlines must be new information (name, number, label), 1-3 words, not a repeat of the caption. Colour: "gold" on twist, "red" on danger words.
import path from "node:path";
import { epPaths, readJson, writeJson } from "./common.mjs";

const args = process.argv.slice(2);
const slug = args[0];
if (!slug) throw new Error("usage: node tools/beats-plan.mjs <slug> [--hold 3.0] [--dry]");
const hold = +(args.includes("--hold") ? args[args.indexOf("--hold") + 1] : 3.0);
const P = epPaths(slug);
const ep = readJson(P.episode, {});
const words = readJson(P.words, []);
const map = readJson(P.retention, null);
if (!words.length) throw new Error("words.json missing: run voice first");
if (!map?.beats?.some((b) => b.headline)) throw new Error("retention-map.json has no beats[].headline entries");
const sentStart = [0];
words.forEach((w, i) => { if (/[.!?]["'\u201d\u2019)\]]*$/.test(w.text) && words[i + 1]) sentStart.push(words[i + 1].start); });
const duration = ep.duration || words.at(-1).end;
const sentenceWords = (n) => { const a = sentStart[n - 1] ?? 0, z = sentStart[n] ?? Infinity; return words.filter((w) => w.start >= a - 1e-6 && w.start < z - 1e-6); };
const items = map.beats.filter((b) => b.headline).map((b) => ({ t0: +(Math.max(0.3, b.word ? (sentenceWords(b.sentence).find((w) => new RegExp(b.word, "i").test(w.text))?.start ?? (sentStart[b.sentence - 1] ?? 0)) - 0.1 : (sentStart[b.sentence - 1] ?? 0) + 0.1)).toFixed(2), text: b.headline.toUpperCase().replace(/\s+/g, "<br>").replace(/<br>/g, (m, off, s) => (s.split("<br>").length > 2 ? " " : m)), role: b.role })).sort((a, b) => a.t0 - b.t0);
const beats = items.map((it, i) => {
  const next = items[i + 1]?.t0 ?? duration - 0.5;
  const t1 = +Math.min(it.t0 + hold, next - 0.1, duration - 0.3).toFixed(2);
  const cls = it.role === "twist" ? "gold" : /\b(danger|death|dead|trap|curse|blood|kill)\b/i.test(it.text) ? "red" : "";
  return { t: [it.t0, Math.max(it.t0 + 1.2, t1)], text: it.text, size: 150, cls };
});
beats.forEach((b, i) => { if (beats[i + 1] && b.t[1] > beats[i + 1].t[0] - 0.05) b.t[1] = +(beats[i + 1].t[0] - 0.08).toFixed(2); });
console.log(beats.map((b) => `${b.t[0].toFixed(1)}-${b.t[1].toFixed(1)}  ${b.text.replace(/<br>/g, " / ")}  ${b.cls}`).join("\n"));
if (!args.includes("--dry")) { ep.beats = beats; writeJson(P.episode, ep); console.log(`wrote ${beats.length} beats to episode.json`); }
