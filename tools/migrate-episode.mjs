// Reorganise an episode from the old FLAT layout into the staged layout (see epPaths in common.mjs). Moves files; deletes nothing.
//   node tools/migrate-episode.mjs <slug> [--dry]
// Flat files are matched by name; anything unknown goes to _archive/ so nothing is lost. Idempotent.
import fs from "node:fs";
import path from "node:path";
import { studio, epPaths } from "./common.mjs";

const args = process.argv.slice(2);
const slug = args[0];
if (!slug) throw new Error("usage: node tools/migrate-episode.mjs <slug> [--dry]");
const dry = args.includes("--dry");
const P = epPaths(slug, { create: !dry, allowFlat: dry });
const R = P.root;
const moves = [];
const mv = (from, to) => { const a = path.join(R, from); if (!fs.existsSync(a)) return; const b = to.startsWith("/") ? to.slice(1) : path.join(R, to); moves.push([from, path.relative(R, b)]); if (!dry) { fs.mkdirSync(path.dirname(b), { recursive: true }); if (fs.existsSync(b)) fs.rmSync(b, { recursive: true, force: true }); fs.renameSync(a, b); } };

// stage 1-2
mv("FACTS.md", "1-research/FACTS.md");
for (const f of ["script.txt", "voice-script.txt", "retention-map.json", "HOOKS.md", "SCRIPTCHECK.md"]) mv(f, `2-script/${f}`);
// stage 3 voice
mv("words.json", "3-voice/words.json"); mv("words.untrimmed.json", "3-voice/words.untrimmed.json"); mv("transcript.json", "3-voice/transcript.json");
mv("assets/voice.wav", "3-voice/voice.wav"); mv("assets/voice.mp3", "3-voice/voice.mp3"); mv("assets/audition", "3-voice/audition");
for (const f of ["voice.raw.wav", "voice.untrimmed.wav"]) mv(`assets/${f}`, "3-voice/takes/voice.untrimmed.wav");
for (const f of ["voice.synth.wav", "voice-input.txt", "voice.takeA-natural.wav", "voice.geminiA.sped.wav", "voice.kokoro.wav", "voice.v1.wav", "voice.raw.geminiA.wav", "voice.geminiA.wav", "colab-voice.wav", "colab-script.txt"]) mv(`assets/${f}`, `3-voice/takes/${f}`);
for (const f of fs.readdirSync(R)) if (/^words\.[a-z0-9]+\.json$/i.test(f) && f !== "words.json" && f !== "words.untrimmed.json") mv(f, `3-voice/takes/${f}`);
for (const f of fs.readdirSync(R)) if (/^episode\.[a-z0-9]+\.json$/i.test(f) && f !== "episode.json") mv(f, `3-voice/takes/${f}`);
// stage 4 assets
mv("assets.json", "4-assets/cast.json"); mv("assets-sheet", "4-assets/sheet"); mv("gen-assets.mjs", "4-assets/gen-assets.mjs");
// stage 5 video
mv("shots.json", "5-video/shots.json"); mv("sfx-plan.json", "5-video/sfx-plan.json"); mv("gen-shots.mjs", "5-video/gen-shots.mjs"); mv("scenes.html", "5-video/scenes.html"); mv("art.js", "5-video/art.js"); mv("REVIEW.md", "5-video/REVIEW.md");
for (const f of ["sfx-bed.wav", "music-bed.wav", "drone.mp3"]) mv(`assets/${f}`, `5-video/audio/${f}`);
for (const f of ["index.html", "hyperframes.json", "meta.json", "package.json", ".hyperframes"]) mv(f, `5-video/project/${f}`);
for (const f of ["fonts", "three.min.js", "sfx"]) mv(`assets/${f}`, `5-video/project/assets/${f}`);
for (const f of fs.readdirSync(R)) if (/\.preview\.mp4$/.test(f)) mv(f, `5-video/previews/${f}`);
for (const f of fs.readdirSync(R)) if (f.startsWith(".") && f.includes("hf-transaction")) mv(f, `_archive/${f}`);
// stage 6 publish
mv("PUBLISH.json", "6-publish/PUBLISH.json"); mv("PUBLISH.md", "6-publish/PUBLISH.md"); mv("thumb-scene", "6-publish/thumb-scene");
for (const f of fs.readdirSync(R)) if (/^(thumbnail.*|thumbs-mobile|cover.*)\.(png|jpg)$/.test(f)) mv(f, `6-publish/thumbnails/${f}`);
// finished video -> output/
if (fs.existsSync(path.join(R, `${slug}.mp4`))) mv(`${slug}.mp4`, `output/${slug}.mp4`);
// previous versions
mv("archive-v1", "_archive/v1");
// leftovers in assets/ (if empty remove; otherwise archive)
const left = fs.existsSync(path.join(R, "assets")) ? fs.readdirSync(path.join(R, "assets")) : [];
for (const f of left) mv(`assets/${f}`, `_archive/assets-leftovers/${f}`);
if (!dry && fs.existsSync(path.join(R, "assets")) && !fs.readdirSync(path.join(R, "assets")).length) fs.rmdirSync(path.join(R, "assets"));

console.log(moves.map(([a, b]) => `  ${a}  ->  ${b}`).join("\n") + `\n${dry ? "DRY RUN: " : ""}${moves.length} item(s) ${dry ? "would move" : "moved"}.`);
if (!dry) {
  // copy finished deliverables into output/ so upload needs one folder
  const th = path.join(P.thumbs);
  if (fs.existsSync(th)) { fs.mkdirSync(path.join(P.output, "thumbnails"), { recursive: true }); for (const f of fs.readdirSync(th)) if (/\.(png|jpg)$/.test(f)) fs.copyFileSync(path.join(th, f), path.join(P.output, "thumbnails", f)); }
  if (fs.existsSync(P.publishMd)) fs.copyFileSync(P.publishMd, path.join(P.output, "PUBLISH.md"));
}
