// Assemble the HyperFrames project episodes/<slug>/5-video/project/ (index.html + assets/) from the episode files, then check / preview / render.
//   node tools/build.mjs <slug> [--check] [--preview] [--render]   (--preview = draft-quality mp4 for approval; --render = review gate, final render, video review)
import fs from "node:fs";
import path from "node:path";
import { studio, epPaths, readJson, run, HF_CLI, probeDuration, loadChannel, toOutput } from "./common.mjs";
import { planShots } from "./shots-plan.mjs";
import { loadAssets, expandRef, lookOf, npcLook, unapproved } from "./assets-lib.mjs";
import { themeBundle, writeCharacterAssets, castModel, is3dTheme, themePacks } from "./themes.mjs";

const args = process.argv.slice(2);
const slug = args[0];
if (!slug) throw new Error("usage: node tools/build.mjs <slug> [--check] [--render]");
const P = epPaths(slug, { create: true });
const dir = P.project; // regenerable HyperFrames project; sources of truth live in 2-script / 3-voice / 4-assets / 5-video
const ep = readJson(P.episode, {});
const syncFile = (src, dst) => { if (!fs.existsSync(dst) || fs.statSync(dst).size !== fs.statSync(src).size || fs.statSync(dst).mtimeMs < fs.statSync(src).mtimeMs) fs.copyFileSync(src, dst); };
const themePacksHint = () => (readJson(path.join(studio, "library", "characters", "packs.json"), {}) ? "see library/characters/packs.json" : "");
const theme = ep.theme || loadChannel().visual.theme || "toon3d"; // a 3D style id from template/styles/catalog.json (see docs/themes/)
const charOpts = { packs: ep.characterPacks }; // episode.json "characterPacks": ["pack", ...] overrides the theme's character packs
const T = (f) => fs.readFileSync(path.join(studio, "template", f), "utf8");
const words = readJson(P.words, []);
if (!words.length) throw new Error("words.json is empty. Run: node tools/voice.mjs " + slug);

const assets = path.join(dir, "assets");
fs.mkdirSync(path.join(assets, "sfx"), { recursive: true });
fs.mkdirSync(path.join(assets, "fonts"), { recursive: true });
for (const f of fs.readdirSync(path.join(studio, "template", "fonts"))) fs.copyFileSync(path.join(studio, "template", "fonts", f), path.join(assets, "fonts", f));
for (const f of ["hyperframes.json", "meta.json", "package.json"]) {
  const dst = path.join(dir, f);
  if (!fs.existsSync(dst)) fs.copyFileSync(path.join(studio, "template", "project", f), dst);
}
const voiceFile = ep.voice?.file || "voice.wav";
const voiceSrc = path.join(P.voiceDir, voiceFile);
if (!fs.existsSync(voiceSrc)) throw new Error("missing 3-voice/" + voiceFile + ". Run: node tools/voice.mjs " + slug);
const voicePath = path.join(assets, voiceFile);
syncFile(voiceSrc, voicePath);
// audio beds live in 5-video/audio/ (sfx-plan writes them); the project gets copies
const bed = (name) => { const s = name && path.join(P.audio, name); if (s && fs.existsSync(s)) { syncFile(s, path.join(assets, name)); return true; } return false; };
const voiceDur = probeDuration(voicePath);
const duration = +(ep.duration || voiceDur + 0.2).toFixed(2);

// ---- music drone (generated, no licensing) ----
const audio = [];
audio.push(`<audio id="vo" class="clip" src="assets/${voiceFile}" data-start="0" data-duration="${voiceDur.toFixed(2)}" data-track-index="10" data-volume="1"></audio>`);
const musicBedOk = bed(ep.musicBed);
if (ep.music?.drone !== false) {
  const drone = path.join(P.audio, "drone.mp3");
  if (!fs.existsSync(drone) || Math.abs(probeDuration(drone) - duration) > 0.5) {
    run("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", `sine=f=55:d=${duration}`, "-f", "lavfi", "-i", `sine=f=82.4:d=${duration}`, "-f", "lavfi", "-i", `sine=f=110.5:d=${duration}`,
      "-filter_complex", `[0]volume=0.5[a];[1]volume=0.35,tremolo=f=0.15:d=0.6[b];[2]volume=0.18,tremolo=f=0.23:d=0.7[c];[a][b][c]amix=inputs=3:normalize=0,lowpass=f=400,afade=t=in:d=2,afade=t=out:st=${Math.max(0, duration - 3.3)}:d=3.3`,
      "-ar", "48000", drone]);
  }
  syncFile(drone, path.join(assets, "drone.mp3"));
  if (musicBedOk) audio.push(`<audio id="music" class="clip" src="assets/${ep.musicBed}" data-start="0" data-duration="${Math.min(duration, probeDuration(path.join(assets, ep.musicBed))).toFixed(2)}" data-track-index="11" data-volume="1"></audio>`);
  else audio.push(`<audio id="drone" class="clip" src="assets/drone.mp3" data-start="0" data-duration="${duration}" data-track-index="11" data-volume="${ep.music?.volume ?? 0.35}"></audio>`);
}
// ducked SFX bed from tools/sfx-plan.mjs (replaces the per-cut whoosh list)
const sfxBedOk = bed(ep.sfxBed);
if (sfxBedOk) audio.push(`<audio id="sfxbed" class="clip" src="assets/${ep.sfxBed}" data-start="0" data-duration="${Math.min(duration, probeDuration(path.join(assets, ep.sfxBed))).toFixed(2)}" data-track-index="15" data-volume="1"></audio>`);

// ---- sfx: explicit list from episode.json, else auto whoosh at each scene cut ----
let sfx = ep.sfx;
const libDir = path.join(studio, "library", "sfx");

// ---- scenes: custom scenes.html, else auto ----
let scenesHtml, autoArt = "";
const customScenes = P.scenesHtml;
const is3d = is3dTheme(theme);
let shotsList = [], heroLook = {};
if (is3d) {
  // toon3d: Three.js draws every shot from window.SHOTS (shots.json, else an auto plan). scenes.html (SVG) may add 2D shots (kind "2d").
  const sp = P.shots;
  shotsList = fs.existsSync(sp)
    ? readJson(sp, [])
    : planShots(words, duration, { cutEvery: loadChannel().pacing.cutEverySeconds, map: readJson(P.retention, null), deco: true, set: ep.look?.set });
  shotsList = shotsList.slice().sort((a, b) => a.t0 - b.t0);
  shotsList.forEach((s, i) => { s.t1 = +((shotsList[i + 1]?.t0 ?? duration)).toFixed(2); });
  // asset library: shots reference approved assets by id; the approval gate stops the build until the user has approved every asset in use
  const libAssets = loadAssets(), usedAssets = new Set();
  if (ep.hero && libAssets[ep.hero]) { usedAssets.add(ep.hero); heroLook = lookOf(libAssets[ep.hero].spec); }
  else if (ep.hero) throw new Error(`episode.json hero "${ep.hero}" is not in library/assets/`);
  const inline = shotsList.flatMap((s) => (s.props || []).filter((p) => !p.ref && ["npc", "horse", "elephant", "chariot", "mace", "bow", "sword", "chakra", "trishul"].includes(p.type))).length;
  shotsList.forEach((s) => { s.props = (s.props || []).map((p) => expandRef(p, libAssets, usedAssets)); });
  const pending = unapproved(usedAssets, libAssets);
  if (pending.length && !args.includes("--force-assets")) throw new Error(`Assets not approved yet: ${pending.join(", ")}.\n  1) node tools/assets-sheet.mjs ${slug}   (renders the approval sheet)\n  2) show it to the user; after approval: node tools/assets-approve.mjs ${slug}   (or --force-assets to build with unapproved assets)`);
  if (pending.length) console.warn("! building with UNAPPROVED assets: " + pending.join(", "));
  if (inline) console.warn(`! ${inline} character/animal/vehicle props are inline, not library assets, so they skip the approval step. Use "ref" (see shorts-assets skill).`);
  scenesHtml = (fs.existsSync(customScenes) ? fs.readFileSync(customScenes, "utf8") : "") +
    shotsList.map((s, i) => `<div id="sh${i + 1}" class="shot clip" data-start="${s.t0}" data-duration="${(s.t1 - s.t0).toFixed(2)}" data-track-index="1" data-cam="${s.cam || "push"}"></div>`).join("\n");
  fs.copyFileSync(path.join(studio, "template", "vendor", "three.min.js"), path.join(assets, "three.min.js"));
  if (!sfx && !sfxBedOk) sfx = shotsList.slice(1).map((s, i) => ({ file: i % 2 ? "whoosh-b.mp3" : "whoosh-a.mp3", t: Math.max(0, s.t0 - 0.05), dur: 0.58, vol: 0.5 }));
} else if (fs.existsSync(customScenes)) {
  scenesHtml = fs.readFileSync(customScenes, "utf8");
} else {
  // auto: cut at sentence ends, >= 6 s per scene
  const cuts = [0];
  words.forEach((w, i) => {
    if (/[.!?]$/.test(w.text) && w.end - cuts[cuts.length - 1] >= 6 && words[i + 1] && duration - w.end > 4) cuts.push(+words[i + 1].start.toFixed(2));
  });
  cuts.push(duration);
  scenesHtml = "";
  const xs = [540, 400, 680, 460, 620, 540];
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i], d = +(cuts[i + 1] - a).toFixed(2);
    scenesHtml += `<div id="s${i + 1}" class="scene clip" data-start="${a}" data-duration="${d}" data-track-index="1"><svg width="1080" height="1920" viewBox="0 0 1080 1920"><g transform="translate(${xs[i % xs.length]} 1000) scale(1.35)"><g id="s${i + 1}w"><use href="#wbody" /><use href="#whead" /></g></g></svg></div>\n`;
    autoArt += `tl.fromTo("#s${i + 1}w", { y: 90, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "power3.out" }, ${a + 0.1});\n`;
    autoArt += `tl.to("#moon", { attr: { cx: ${[540, 420, 660, 480, 600, 540][i % 6]}, cy: ${[650, 600, 700, 620, 680, 650][i % 6]} }, duration: 1.2, ease: "power2.inOut" }, ${a});\n`;
  }
  if (!sfx && !sfxBedOk) sfx = cuts.slice(0, -1).map((t, i) => ({ file: i % 2 ? "whoosh-b.mp3" : "whoosh-a.mp3", t: Math.max(0, t - 0.05), dur: 0.58, vol: 0.6 }));
}
// beats from episode.json: [{ "t":[start,end], "text":"A<br>B", "size":150, "cls":"gold", "top":170 }]
for (const b of ep.beats || []) autoArt += `T(${JSON.stringify(b.text)}, ${b.t[0]}, ${b.t[1]}, ${b.size || 150}, ${JSON.stringify(b.cls || "")}, ${b.top ?? 170});\n`;

(sfx || []).forEach((s, i) => {
  const dst = path.join(assets, "sfx", s.file);
  if (!fs.existsSync(dst)) {
    const src = path.join(libDir, s.file);
    if (!fs.existsSync(src)) throw new Error("sfx not in library: " + s.file);
    fs.copyFileSync(src, dst);
  }
  audio.push(`<audio id="x${i + 1}" class="clip" src="assets/sfx/${s.file}" data-start="${s.t}" data-duration="${s.dur || 2}" data-track-index="${12 + (i % 3)}" data-volume="${s.vol ?? 0.6}"></audio>`);
});

const artPath = P.artJs;
const art = (fs.existsSync(artPath) ? fs.readFileSync(artPath, "utf8") : "") + "\n" + autoArt;
// spin tweens for any chakra groups present in the scenes
const spin = `document.querySelectorAll(".scene").forEach((sc) => { const sp = sc.querySelector(".spin"); if (sp) tl.to(sp, { rotation: 720, duration: parseFloat(sc.dataset.duration), ease: "none" }, parseFloat(sc.dataset.start)); });\n`;

// characters: every hero / npc look in the episode is cast to a library model; only those models are embedded
const hasPacks = themePacks(theme, charOpts).length > 0;
const looks = is3d && hasPacks ? [...(ep.hero ? [heroLook] : []), ...shotsList.flatMap((s) => (s.props || []).filter((p) => p.type === "npc").map(npcLook))] : [];
for (const l of looks) if (!castModel(theme, l, charOpts)) throw new Error(`No character model for ${JSON.stringify(l).slice(0, 120)} in theme "${theme}". Fetch the packs: node tools/characters.mjs fetch  (pool: ${themePacksHint()})`);
const TB = themeBundle(theme, looks, charOpts);
writeCharacterAssets(theme, assets, looks, charOpts);
let html = T("base.html")
  .replace("/*STYLE*/", () => TB.css)
  .replace("<!--HEAD-->", () => TB.head)
  .replace("<!--SYMBOLS-->", () => TB.symbols)
  .replace("<!--WORLD-->", () => TB.world)
  .replace("/*THEMEJS*/", () => TB.js)
  .replace("<!--SCENES-->", scenesHtml)
  .replace("<!--AUDIO-->", audio.map((a) => "      " + a).join("\n"))
  .replace("/*ENGINE*/", () => T("engine.js"))
  .replace("/*ART*/", () => (ep.autoSpin === false ? "" : spin) + art)
  .split("{{DURATION}}").join(String(duration))
  .replace("{{WORDS}}", () => JSON.stringify(words))
  .replace("{{SHOTS}}", () => JSON.stringify(shotsList))
  .replace("{{HERO_LOOK}}", () => JSON.stringify(heroLook))
  .replace("{{LOOK}}", () => JSON.stringify({ ...(loadChannel().visual.look || {}), ...(ep.look || {}) }));
fs.writeFileSync(path.join(dir, "index.html"), html);
console.log(`built ${P.niche}/episodes/${slug}/5-video/project/index.html (${duration}s, ${words.length} words, ${(sfx || []).length} sfx)`);

if (args.includes("--check")) run("node", [HF_CLI, "check"], { cwd: dir });
// --preview: fast low-quality render for approval (no review gate). The final render is --render.
if (args.includes("--preview")) {
  const t0 = Date.now();
  run("node", [HF_CLI, "render", "--quality", "draft", "--fps", "24", "--output", `${slug}.preview.mp4`], { cwd: dir });
  fs.mkdirSync(P.previews, { recursive: true });
  const prev = path.join(P.previews, `${slug}.preview.mp4`);
  fs.renameSync(path.join(dir, `${slug}.preview.mp4`), prev);
  console.log(`preview rendered in ${((Date.now() - t0) / 1000).toFixed(0)} s -> ${P.niche}/episodes/${slug}/5-video/previews/${slug}.preview.mp4 (draft quality, 24 fps; the final render is sharper)`);
}
const reviewJs = path.join(studio, "tools", "review.mjs");
if (args.includes("--review") || args.includes("--render")) run("node", [reviewJs, slug]); // gate: exits non-zero on FAIL, blocks render
if (args.includes("--render")) {
  run("node", [HF_CLI, "render", "--output", `${slug}.mp4`], { cwd: dir });
  fs.mkdirSync(P.output, { recursive: true });
  fs.renameSync(path.join(dir, `${slug}.mp4`), path.join(P.output, `${slug}.mp4`)); // the finished video lives in output/
  console.log(`final video -> ${P.niche}/episodes/${slug}/output/${slug}.mp4`);
  run("node", [reviewJs, slug, "--video"]);
}
