// Story-led SFX + music bed for an episode, ducked under the voice.
//   node tools/sfx-plan.mjs <slug> [--dry] [--density 7] [--no-music]
// Run AFTER voice + trim + a first build (needs words.json and index.html for the cut times); then build again.
// Places: hook hit at 0, a whoosh on every cut/camera change, a riser into the twist + braam on it, a soft impact after
// every real pause (>=0.5 s), a pop on headline beats, a ding on the biggest loop payoff. All aligned by each sound's hitAt
// and mixed into assets/sfx-bed.wav with sidechain ducking against the voice (so SFX never fight words).
// Music: assets/drone.mp3 is ducked the same way into assets/music-bed.wav.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { studio, epPaths, readJson, writeJson, probeDuration } from "./common.mjs";

const args = process.argv.slice(2);
const slug = args[0];
if (!slug) throw new Error("usage: node tools/sfx-plan.mjs <slug> [--dry] [--density 7] [--no-music]");
const opt = (n, d) => (args.includes("--" + n) ? args[args.indexOf("--" + n) + 1] : d);
const P = epPaths(slug, { create: true });
const dir = P.root;
const assets = P.audio; // beds and drone live in 5-video/audio/
const ep = readJson(P.episode, {});
const words = readJson(P.words, []);
if (!words.length) throw new Error("words.json missing: run voice first");
const duration = ep.duration || words.at(-1).end + 0.3;
const lib = path.join(studio, "library", "sfx");
let catalog = readJson(path.join(lib, "catalog.json"), []);
if (!catalog.length) throw new Error("library/sfx/catalog.json missing: run node tools/sfx-synth.mjs");
const map = readJson(P.retention, null);

// --- cuts from the built index.html (scene / shot / data-cam elements) ---
const html = fs.existsSync(path.join(P.project, "index.html")) ? fs.readFileSync(path.join(P.project, "index.html"), "utf8") : "";
const cuts = [];
for (const m of html.matchAll(/<div\b[^>]*>/g)) {
  const tag = m[0];
  if (!/class="[^"]*\b(scene|shot)\b/.test(tag) && !/data-cam=/.test(tag)) continue;
  const s = /data-start="([\d.]+)"/.exec(tag);
  if (s && +s[1] > 0.2) cuts.push(+s[1]);
}
cuts.sort((a, b) => a - b);

// --- sentence start times ---
const sentStart = [0];
words.forEach((w, i) => { if (/[.!?]["\u201d']?$/.test(w.text) && words[i + 1]) sentStart.push(words[i + 1].start); }); // closing quotes after the full stop still end a sentence
const at = (sentence) => sentStart[Math.max(0, Math.min(sentStart.length - 1, sentence - 1))];

// --- sound picker (round robin per kind/tag so repeats vary) ---
const rr = {};
const useLegacy = args.includes("--legacy");
catalog = catalog.filter((c) => useLegacy || !String(c.source || "").startsWith("studio (existing)")); // legacy files have unrecorded provenance
const pick = (kind, tag) => {
  let pool = catalog.filter((c) => c.kind === kind && (!tag || (c.tags || []).includes(tag)));
  if (!pool.length) pool = catalog.filter((c) => c.kind === kind);
  if (!pool.length) return null;
  const key = kind + ":" + (tag || "");
  rr[key] = ((rr[key] ?? -1) + 1) % pool.length;
  return pool[rr[key]];
};

const ev = [];
const add = (t, snd, vol, why, prio, companion = false) => snd && ev.push({ t: +t.toFixed(2), file: snd.file, hitAt: snd.hitAt || 0, dur: snd.dur || probeDuration(path.join(lib, snd.file)), vol, why, prio, companion });

if (ep.sfxHook !== false) add(0.0, pick("impact", "beat"), 0.5, "hook hit", 4);
cuts.forEach((t, i) => add(t, pick("whoosh", "cut"), 0.45, "cut " + (i + 1), 2));
// pauses: a soft impact on the word that follows a real silence
let pauseHits = 0;
words.forEach((w, i) => {
  if (i && w.start - words[i - 1].end >= 0.5 && pauseHits < 3) { add(w.start, pick("impact", "soft"), 0.5, `after ${(w.start - words[i - 1].end).toFixed(1)} s pause`, 2); pauseHits++; }
});
// twist: riser into it, braam on it
let twistT = map?.twistSentence ? at(map.twistSentence) : null;
if (twistT !== null && map.twistWord) { // land the hit on a specific word of the twist sentence (e.g. "dropped")
  const z = sentStart[map.twistSentence] ?? Infinity;
  const w = words.find((x) => x.start >= twistT - 1e-6 && x.start < z && new RegExp(map.twistWord, "i").test(x.text));
  if (w) twistT = w.start;
}
if (twistT && twistT > 3.2) {
  add(twistT, pick("riser", "before-twist"), 0.4, "riser into twist", 5, true);
  add(twistT, pick("impact", "twist"), 0.6, "twist hit", 5);
}
// payoff of the biggest loop
if (map?.loops?.length) {
  const big = [...map.loops].sort((a, b) => b.closes - b.opens - (a.closes - a.opens))[0];
  const t = at(big.closes);
  if (t > 5) add(t, pick("ui", "payoff"), 0.4, `payoff of ${big.id}`, 3);
}
// headline beats
(ep.beats || []).forEach((b, i) => { if (i % 2 === 0) add(b.t[0], pick("ui", "label"), 0.32, "headline", 1); });

// --- thin out: priority wins inside 0.3 s, then cap density per 10 s ---
ev.sort((a, b) => a.t - b.t);
const kept = [];
for (const e of ev) {
  const clash = e.companion ? null : kept.find((k) => !k.companion && Math.abs(k.t - e.t) < 0.3);
  if (clash) { if (e.prio > clash.prio) kept[kept.indexOf(clash)] = e; continue; }
  kept.push(e);
}
const maxPer10 = +opt("density", 7);
const final = [];
for (const e of kept.sort((a, b) => b.prio - a.prio || a.t - b.t)) {
  if (e.companion || final.filter((f) => Math.abs(f.t - e.t) < 5).length < maxPer10) final.push(e);
}
final.sort((a, b) => a.t - b.t);

writeJson(P.sfxPlan, final);
console.log(`SFX plan: ${final.length} events over ${duration.toFixed(1)} s (cuts found: ${cuts.length}${twistT ? `, twist at ${twistT.toFixed(1)} s` : ", no twist in retention-map"})`);
for (const e of final) console.log(`  ${e.t.toFixed(2).padStart(6)} s  ${e.file.padEnd(24)} vol ${e.vol}  ${e.why}`);
if (args.includes("--dry")) process.exit(0);

// --- render the ducked beds ---
const voiceFile = path.join(P.voiceDir, ep.voice?.file || "voice.wav");
if (!fs.existsSync(voiceFile)) throw new Error("voice file missing: " + voiceFile);
function ff(argv) {
  const r = spawnSync("ffmpeg", ["-y", "-v", "error", ...argv], { encoding: "utf8" });
  if (r.status !== 0) throw new Error("ffmpeg failed: " + (r.stderr || "").slice(0, 400));
}
{
  const inputs = [];
  const parts = [];
  final.forEach((e, k) => {
    inputs.push("-i", path.join(lib, e.file));
    const start = e.t - e.hitAt;
    const head = start < 0 ? `atrim=start=${(-start).toFixed(3)},asetpts=PTS-STARTPTS,` : "";
    const delay = Math.max(0, Math.round(start * 1000));
    parts.push(`[${k}:a]aformat=sample_rates=48000:channel_layouts=mono,${head}volume=${e.vol},adelay=${delay}|${delay}[e${k}]`);
  });
  inputs.push("-i", voiceFile);
  const vi = final.length;
  const mixIn = final.map((_, k) => `[e${k}]`).join("");
  const filter = [
    ...parts,
    `${mixIn}amix=inputs=${final.length}:normalize=0:duration=longest,apad,atrim=0:${duration}[mix]`,
    `[${vi}:a]aformat=sample_rates=48000:channel_layouts=mono,asplit=1[sc]`,
    `[mix][sc]sidechaincompress=threshold=0.05:ratio=3:attack=10:release=250[duck]`,
    `[duck]alimiter=limit=0.9[out]`,
  ].join(";");
  ff([...inputs, "-filter_complex", filter, "-map", "[out]", "-ar", "48000", "-ac", "1", path.join(assets, "sfx-bed.wav")]);
  ep.sfxBed = "sfx-bed.wav";
  ep.sfx = (ep.sfx || []).filter((s) => !s.auto);
  if (!ep.sfx.length) delete ep.sfx;
}
const drone = path.join(assets, "drone.mp3");
if (!args.includes("--no-music") && ep.music?.drone !== false) {
  if (!fs.existsSync(drone)) console.warn("! assets/drone.mp3 not built yet: run build once, then sfx-plan again to duck the music");
  else {
    const vol = ep.music?.volume ?? 0.35;
    ff(["-i", drone, "-i", voiceFile, "-filter_complex", `[0:a]aformat=sample_rates=48000:channel_layouts=mono,volume=${vol}[m];[1:a]aformat=sample_rates=48000:channel_layouts=mono,asplit=1[sc];[m][sc]sidechaincompress=threshold=0.04:ratio=6:attack=20:release=500[out]`, "-map", "[out]", "-t", String(duration), "-ar", "48000", "-ac", "1", path.join(assets, "music-bed.wav")]);
    ep.musicBed = "music-bed.wav";
  }
}
writeJson(P.episode, ep);
console.log(`wrote assets/sfx-bed.wav${ep.musicBed ? " + assets/music-bed.wav" : ""}. Now: node tools/build.mjs ${slug} --check`);
