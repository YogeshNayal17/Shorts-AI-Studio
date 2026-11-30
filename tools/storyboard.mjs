// Generate per-cut still images and 5-video/STORYBOARD.md for user approval BEFORE video generation.
//   node tools/storyboard.mjs <slug> [--niche <name>]
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { epPaths, HF_CLI, readJson, run, studio } from "./common.mjs";

const slug = process.argv.slice(2).find((a) => !a.startsWith("--"));
if (!slug) { console.error("usage: node tools/storyboard.mjs <slug>"); process.exit(1); }

const P = epPaths(slug);
const ep = readJson(P.episode, {});
const shots = readJson(P.shots, []);
if (!shots.length) throw new Error(`No shots in ${P.shots}. Run shots-plan.mjs or gen-shots.mjs first.`);

if (!fs.existsSync(path.join(P.project, "index.html"))) {
  run("node", [path.join(studio, "tools", "build.mjs"), slug]);
}

const words = readJson(P.words, []);
const sfxPlan = readJson(P.sfxPlan, { events: [] });
const duration = ep.duration || (words.length ? words.at(-1).end : shots.at(-1).t0 + 3);
const beats = ep.beats || [];

const sbDir = path.join(P.videoDir, "storyboard");
const tmp = path.join(sbDir, "_snap");
fs.rmSync(sbDir, { recursive: true, force: true });
fs.mkdirSync(tmp, { recursive: true });

// Compute one snapshot timestamp per cut (settled after pop-in, inside [t0, t1)).
const cuts = shots.map((s, i) => {
  const t0 = Number(s.t0) || 0;
  const t1 = i + 1 < shots.length ? Number(shots[i + 1].t0) : duration;
  const span = Math.max(0.2, t1 - t0);
  const at = +(t0 + Math.min(0.45, span * 0.45)).toFixed(2);
  return { index: i + 1, t0, t1, span, at, shot: s };
});

const atArg = cuts.map((c) => c.at.toFixed(2)).join(",");
run("node", [HF_CLI, "snapshot", "--at", atArg, "--no-end", "-o", tmp], { cwd: P.project });

const frames = fs.readdirSync(tmp).filter((f) => /^frame-\d+-at-.*\.png$/.test(f)).sort();
if (frames.length < cuts.length) {
  throw new Error(`Expected ${cuts.length} snapshot frames, got ${frames.length}`);
}

cuts.forEach((c, i) => {
  const name = `cut-${String(c.index).padStart(2, "0")}.png`;
  c.imageFile = name;
  fs.copyFileSync(path.join(tmp, frames[i]), path.join(sbDir, name));
});
fs.rmSync(tmp, { recursive: true, force: true });

// Build tiled contact-sheet.jpg (5 columns) for quick overview
const cols = Math.min(5, cuts.length);
const rows = Math.ceil(cuts.length / cols);
const w = 360, h = 640;
const inputs = cuts.flatMap((c) => ["-i", path.join(sbDir, c.imageFile)]);
const filt = cuts.map((_, i) => `[${i}]scale=${w}:${h}[s${i}]`).join(";") + ";"
  + cuts.map((_, i) => `[s${i}]`).join("")
  + (cuts.length === 1
    ? `copy[o]`
    : `xstack=inputs=${cuts.length}:layout=${cuts.map((_, i) => `${(i % cols) * w}_${Math.floor(i / cols) * h}`).join("|")}:fill=black[o]`);
const r = spawnSync("ffmpeg", ["-y", "-v", "error", ...inputs, "-filter_complex", filt, "-map", "[o]", path.join(sbDir, "contact-sheet.jpg")], { encoding: "utf8" });
if (r.status !== 0) console.warn("contact-sheet failed:", (r.stderr || "").slice(0, 200));

const fmtHero = (hero, s) => {
  if (hero === false) return "hidden";
  const parts = [];
  if (s.action) parts.push(`action: \`${s.action}\``);
  if (s.mood) parts.push(`mood: \`${s.mood}\``);
  if (hero && typeof hero === "object") {
    if (hero.x !== undefined || hero.y !== undefined || hero.z !== undefined) {
      parts.push(`pos: (${hero.x ?? 0}, ${hero.y ?? 0}, ${hero.z ?? 0})`);
    }
    if (hero.drop) parts.push(`drop at ${hero.drop.at}s -> y=${hero.drop.to}`);
  }
  return parts.join(", ") || "default";
};

const fmtProps = (props = []) => {
  if (!props.length) return "_none_";
  return props.map((pr) => {
    const label = pr.ref ? `\`${pr.ref}\`` : `\`${pr.type}\``;
    const mods = [
      pr.action ? `action=${pr.action}` : null,
      pr.mood ? `mood=${pr.mood}` : null,
      pr.anim && pr.anim !== "still" ? `anim=${pr.anim}` : null,
      pr.at !== undefined ? `at=${pr.at}s` : null,
      pr.delay !== undefined ? `delay=${pr.delay}s` : null
    ].filter(Boolean);
    return mods.length ? `${label} (${mods.join(", ")})` : label;
  }).join("; ");
};

// Track inherited set across cuts
let currentSet = "stage";
let md = `# Cut-scene Storyboard: ${slug}\n\n`;
md += `Total cuts: **${cuts.length}** | Duration: **${duration.toFixed(2)}s** | Theme: **${ep.theme || "toon3d"}**\n\n`;
md += `> Review every cut scene and intended HyperFrames animation below before generating the video preview.\n\n`;
if (fs.existsSync(path.join(sbDir, "contact-sheet.jpg"))) {
  md += `## Overview Sheet\n\n![All ${cuts.length} cuts](storyboard/contact-sheet.jpg)\n\n---\n\n`;
}

for (const c of cuts) {
  const s = c.shot;
  if (s.set) currentSet = s.set;
  const spoken = words
    .filter((wd) => wd.end > c.t0 + 0.05 && wd.start < c.t1 - 0.05)
    .map((wd) => wd.text)
    .join(" ");
  const cutBeats = beats.filter((b) => b.t && b.t[1] > c.t0 && b.t[0] < c.t1).map((b) => `\`${b.text}\``);
  const cutSfx = (sfxPlan.events || [])
    .filter((ev) => ev.at >= c.t0 - 0.05 && ev.at < c.t1 - 0.05)
    .map((ev) => `${ev.at.toFixed(2)}s \`${ev.file}\` (${ev.why})`);

  md += `## Cut ${String(c.index).padStart(2, "0")} — ${c.t0.toFixed(2)}s to ${c.t1.toFixed(2)}s (${c.span.toFixed(2)}s)\n\n`;
  md += `![Cut ${String(c.index).padStart(2, "0")}](storyboard/${c.imageFile})\n\n`;
  md += `- **Spoken / captions:** ${spoken ? `"${spoken}"` : "_(silence / visual beat)_"}\n`;
  md += `- **Scene intent:** ${s.note || "_(no note)_"}\n`;
  md += `- **HyperFrames camera & stage:** \`cam=${s.cam || "push"}\`, \`set=${currentSet}\`, \`zoom=${s.zoom ?? 1}\`, \`dy=${s.dy ?? 260}\`${s.shake ? `, \`shake=${s.shake}\`${s.shakeAt !== undefined ? ` @ ${s.shakeAt.toFixed(2)}s` : ""}` : ""}\n`;
  md += `- **Hero action:** ${fmtHero(s.hero, s)}\n`;
  md += `- **Props & animations:** ${fmtProps(s.props)}\n`;
  if (cutBeats.length) md += `- **Headline:** ${cutBeats.join(", ")}\n`;
  if (cutSfx.length) md += `- **SFX:** ${cutSfx.join("; ")}\n`;
  md += `\n`;
}

const outMd = path.join(P.videoDir, "STORYBOARD.md");
fs.writeFileSync(outMd, md);
console.log(`storyboard: ${cuts.length} cuts -> ${P.niche}/episodes/${slug}/5-video/STORYBOARD.md (+ storyboard/cut-01.png .. cut-${String(cuts.length).padStart(2, "0")}.png)`);
