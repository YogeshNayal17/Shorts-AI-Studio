// Shared helpers for every tool. Agent/IDE independent: plain Node, no editor APIs.
//
// Layout (see AGENTS.md):
//   shorts-studio-v1.1/            general-purpose: tools/, template/, skills/, presets/, library/sfx, models/, .env.local
//   shorts-studio-v1.1/<niche>/    one folder per channel/niche (has niche.json): episodes/, library/assets/, research/, skills/
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

export const studio = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/** HyperFrames launcher that works in any agent/IDE (tools/hf-cli.mjs runs 
px hyperframes@<pinned>`). Override with env HF_CLI. */
export const HF_CLI = process.env.HF_CLI || path.join(studio, "tools", "hf-cli.mjs");

// ---------------------------------------------------------------- niches
// `--niche <name>` may appear anywhere on any tool's command line. It is removed here so each tool's own argument parsing is unaffected.
let argNiche = null;
{
  const i = process.argv.indexOf("--niche");
  if (i > 1 && process.argv[i + 1] && !process.argv[i + 1].startsWith("--")) { argNiche = process.argv[i + 1]; process.argv.splice(i, 2); }
}
export const nichesRoot = path.join(studio, "niche"); // every niche lives in <studio>/niche/<name>/
const activeFile = path.join(studio, ".active-niche");
let current = null; // niche resolved for this process (set by epPaths / setNiche)

/** every folder in niche/ that has a niche.json */
export function listNiches() {
  return (fs.existsSync(nichesRoot) ? fs.readdirSync(nichesRoot, { withFileTypes: true }) : []).filter((e) => e.isDirectory() && fs.existsSync(path.join(nichesRoot, e.name, "niche.json"))).map((e) => e.name).sort();
}
export const nicheDir = (n = nicheName()) => path.join(nichesRoot, n);
export function setNiche(n) {
  if (!listNiches().includes(n)) throw new Error(`Unknown niche "${n}". Niches: ${listNiches().join(", ") || "(none; create one: node tools/niche.mjs new <name>)"}`);
  current = n;
  return n;
}
/** niche for this run: --niche flag > env STUDIO_NICHE > .active-niche file (node tools/niche.mjs use <name>) > the only niche that exists */
export function activeNiche() {
  const n = argNiche || process.env.STUDIO_NICHE || (fs.existsSync(activeFile) ? fs.readFileSync(activeFile, "utf8").trim() : "");
  if (n) return setNiche(n) && n;
  const all = listNiches();
  if (all.length === 1) return all[0];
  throw new Error(`No active niche. Run: node tools/niche.mjs use <name>   (niches: ${all.join(", ") || "none yet; create one: node tools/niche.mjs new <name>"})`);
}
export function nicheName() { return current || (current = activeNiche()); }
export const writeActiveNiche = (n) => fs.writeFileSync(activeFile, n + "\n");
/** niche-level folders */
export const assetLibDir = (n) => path.join(nicheDir(n), "library", "assets");
export const researchDir = (n) => path.join(nicheDir(n), "research");
export const topicsDir = (n) => path.join(researchDir(n), "topics");

// ---------------------------------------------------------------- episodes
function locateNiche(slug, explicit) {
  if (explicit) return explicit;
  const has = (n) => fs.existsSync(path.join(nichesRoot, n, "episodes", slug));
  if (current && has(current)) return current;
  const hits = listNiches().filter(has);
  let act = null; try { act = activeNiche(); } catch {}
  if (act && hits.includes(act)) return act;
  if (hits.length === 1) return hits[0];
  if (hits.length > 1) throw new Error(`Episode "${slug}" exists in several niches (${hits.join(", ")}); add --niche <name>.`);
  return null;
}
export function episodeDir(slug) {
  const n = locateNiche(slug);
  if (!n) throw new Error(`No episode "${slug}" in any niche. Run: node tools/new-episode.mjs ${slug}`);
  setNiche(n);
  return path.join(nichesRoot, n, "episodes", slug);
}
/** Where every file of an episode lives. One staged layout for all tools and skills:
 *   <niche>/episodes/<slug>/
 *     episode.json                 manifest (config, voice meta, headlines)
 *     1-research/  FACTS.md
 *     2-script/    script.txt, voice-script.txt, retention-map.json, HOOKS.md, SCRIPTCHECK.md
 *     3-voice/     voice.wav (what the video plays), words.json, transcript.json, takes/ (every raw take), audition/
 *     4-assets/    cast.json, sheet/ (asset approval sheets)
 *     5-video/     shots.json, sfx-plan.json, audio/ (beds), REVIEW.md, previews/, project/ (HyperFrames project: rebuilt, regenerable)
 *     6-publish/   PUBLISH.json, PUBLISH.md, thumbnails/, thumb-scene/
 *     output/      the finished files to upload: <slug>.mp4, thumbnails, PUBLISH.md
 *     _archive/    old versions
 */
export function epPaths(slug, { create = false, allowFlat = false, niche } = {}) {
  const n = locateNiche(slug, niche) || (create ? nicheName() : null); // create: reuse the niche that already has this slug, else the active niche
  if (!n) throw new Error(`No episode "${slug}" in any niche (${listNiches().join(", ") || "no niches"}). Run: node tools/new-episode.mjs ${slug}`);
  setNiche(n);
  const root = path.join(nichesRoot, n, "episodes", slug);
  if (!fs.existsSync(root) && !create) throw new Error(`No episode "${slug}" at ${root}. Run: node tools/new-episode.mjs ${slug}`);
  const d = (...a) => path.join(root, ...a);
  const staged = fs.existsSync(d("2-script")) || fs.existsSync(d("1-research"));
  if (!staged && !create && !allowFlat) throw new Error(`Episode "${slug}" uses the old flat layout. Run: node tools/migrate-episode.mjs ${slug}`);
  const p = {
    slug, niche: n, nicheRoot: path.join(nichesRoot, n), root, episode: d("episode.json"),
    research: d("1-research"), facts: d("1-research", "FACTS.md"),
    scriptDir: d("2-script"), script: d("2-script", "script.txt"), voiceScript: d("2-script", "voice-script.txt"), retention: d("2-script", "retention-map.json"), hooks: d("2-script", "HOOKS.md"), scriptcheck: d("2-script", "SCRIPTCHECK.md"),
    voiceDir: d("3-voice"), voice: d("3-voice", "voice.wav"), words: d("3-voice", "words.json"), wordsUntrimmed: d("3-voice", "words.untrimmed.json"), transcript: d("3-voice", "transcript.json"), takes: d("3-voice", "takes"), audition: d("3-voice", "audition"),
    assetsDir: d("4-assets"), cast: d("4-assets", "cast.json"), sheet: d("4-assets", "sheet"),
    videoDir: d("5-video"), shots: d("5-video", "shots.json"), sfxPlan: d("5-video", "sfx-plan.json"), audio: d("5-video", "audio"), reviewMd: d("5-video", "REVIEW.md"), previews: d("5-video", "previews"), project: d("5-video", "project"), scenesHtml: d("5-video", "scenes.html"), artJs: d("5-video", "art.js"),
    publishDir: d("6-publish"), publishJson: d("6-publish", "PUBLISH.json"), publishMd: d("6-publish", "PUBLISH.md"), thumbs: d("6-publish", "thumbnails"), thumbScene: d("6-publish", "thumb-scene"),
    output: d("output"), archive: d("_archive"),
  };
  if (create) for (const k of ["research", "scriptDir", "voiceDir", "takes", "assetsDir", "videoDir", "audio", "previews", "project", "publishDir", "thumbs", "output", "archive"]) fs.mkdirSync(p[k], { recursive: true });
  return p;
}
/** copy a finished file into output/ (the only folder needed at upload time) */
export function toOutput(p, file, name) { fs.mkdirSync(p.output, { recursive: true }); const dst = path.join(p.output, name || path.basename(file)); fs.copyFileSync(file, dst); return dst; }
export const readJson = (p, fallback) => (fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, "utf8")) : fallback);
export const writeJson = (p, v) => fs.writeFileSync(p, JSON.stringify(v, null, 2));

// ---------------------------------------------------------------- niche profile
/** The niche profile (<niche>/niche.json) merged over defaults. Needs a niche: after epPaths(slug), or --niche / .active-niche. */
export function loadNiche(n) {
  const id = n || nicheName();
  const base = { language: "en", narrator: { provider: "gemini", voice: "Algenib", speed: 1, secPerWord: 0.56 }, visual: { theme: "toon3d", mode: "3d" }, pacing: { targetSeconds: [55, 90], maxSeconds: 180, targetWords: [118, 175], cutEverySeconds: [2.5, 4], reHookEverySeconds: [8, 10], firstShotSeconds: 2.5 }, publish: { hashtags: [] }, skills: {} };
  const c = readJson(path.join(nichesRoot, id, "niche.json"), {});
  return { ...base, ...c, id, preset: id, narrator: { ...base.narrator, ...(c.narrator || {}) }, visual: { ...base.visual, ...(c.visual || {}) }, pacing: { ...base.pacing, ...(c.pacing || {}) } };
}
/** back-compat name used by older tools */
export const loadChannel = loadNiche;

export function loadEnv() {
  const files = [path.join(studio, ".env.local"), path.join(studio, ".env"), path.join(studio, "..", ".env")];
  try { files.unshift(path.join(nicheDir(), ".env.local")); } catch {}
  for (const p of files) {
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
    }
  }
}

export function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { stdio: "inherit", shell: false, ...opts });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(" ")} failed`);
}
export function probeDuration(file) {
  const r = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" });
  return parseFloat(r.stdout);
}
