// Pre-publish review gate. Writes episodes/<slug>/REVIEW.md. Exit code 2 on any FAIL.
//   node tools/review.mjs <slug>            (static checks: script, timing, structure, hyperframes check)
//   node tools/review.mjs <slug> --video    (adds measurements on the rendered mp4: motion, freezes, loudness, silence)
// These are heuristics for retention-friendly Shorts. They do NOT predict views.
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { epPaths, readJson, HF_CLI, probeDuration, loadChannel } from "./common.mjs";
import { themeIds } from "./themes.mjs";
const ch = loadChannel();

const args = process.argv.slice(2);
const slug = args[0];
if (!slug) throw new Error("usage: node tools/review.mjs <slug> [--video]");
const E = epPaths(slug, { create: true });
const dir = E.project; // HyperFrames project (index.html, hyperframes check runs here)
const ep = readJson(E.episode, {});
const words = readJson(E.words, []);
const rows = []; // {area, status, label, detail}
const waive = (ep.review && ep.review.waive) || {};
const add = (area, status, label, detail = "") => {
  if (status !== "PASS" && waive[label]) { status = "PASS"; detail = `WAIVED: ${waive[label]} (was: ${detail})`; }
  rows.push({ area, status, label, detail });
};
const duration = ep.duration || (words.length ? words[words.length - 1].end : 0);

/* ---------- 1. hook (first 3 seconds) ---------- */
{
  const first = words[0];
  if (!first) add("Hook", "FAIL", "no words.json");
  else {
    const start = first.start;
    add("Hook", start <= 0.8 ? "PASS" : start <= 1.5 ? "WARN" : "FAIL", "voice starts quickly", `first word at ${start.toFixed(2)}s (aim <= 0.8s, dead air loses swipers)`);
    const hookWords = [];
    for (const w of words) { hookWords.push(w.text); if (/[.!?]["'\u201d\u2019)\]]*$/.test(w.text)) break; }
    const hook = hookWords.join(" ");
    add("Hook", hookWords.length <= 16 ? "PASS" : "WARN", "hook is short", `${hookWords.length} words: "${hook}"`);
    const tension = /\b(never|only|last|secret|forgotten|unheard|forbidden|why|how|but|nobody|no one|could have|one|single|million|billion|\d+)\b/i.test(hook);
    const named = /\b[A-Z][a-z]{3,}/.test(hook.replace(/^\W*\w+/, ""));
    add("Hook", tension ? "PASS" : "WARN", "hook has tension or a number", tension ? "found a stakes/number/contrast word" : "no stakes, number or contrast word in the first sentence");
    add("Hook", named ? "PASS" : "WARN", "hook names a specific person/thing", named ? "named entity present" : "no proper noun in the first sentence");
    const early = (ep.beats || []).concat(parseBeatsFromArt()).some((b) => b.t[0] <= 1.5);
    add("Hook", early ? "PASS" : "WARN", "on-screen headline within 1.5 s", early ? "yes" : "no headline starts in the first 1.5 s");
  }
}
function parseBeatsFromArt() {
  const p = E.artJs;
  if (!fs.existsSync(p)) return [];
  const out = [];
  for (const m of fs.readFileSync(p, "utf8").matchAll(/\bT\(\s*("[^"]*"|'[^']*'),\s*([\d.]+),\s*([\d.]+)/g)) out.push({ t: [+m[2], +m[3]], text: m[1] });
  return out;
}

/* ---------- 2. pacing ---------- */
{
  const speaking = words.length ? words[words.length - 1].end - words[0].start : 0;
  const wpm = speaking ? (words.length / speaking) * 60 : 0;
  add("Pacing", wpm >= 100 && wpm <= 175 ? "PASS" : wpm >= 85 && wpm <= 195 ? "WARN" : "FAIL", "speech rate", `${wpm.toFixed(0)} words/min (expressive narration runs 100-150; aim for the story, not the number)`);
  const maxS = ch.pacing.maxSeconds || 180;
  add("Pacing", duration <= ch.pacing.targetSeconds[1] ? "PASS" : duration <= maxS ? "WARN" : "FAIL", "length", `${duration.toFixed(1)} s (video length follows the voice; hard limit ${maxS} s; YouTube Shorts allow up to 3 min, check Reels/TikTok limits for your account)`);
  const [tLo, tHi] = ch.pacing.targetSeconds;
  add("Pacing", duration >= tLo - 3 && duration <= tHi + 3 ? "PASS" : "WARN", "channel target length", `${duration.toFixed(1)} s vs ${tLo}-${tHi} s`);
  const gaps = [];
  for (let i = 1; i < words.length; i++) if (words[i].start - words[i - 1].end > 0.8) gaps.push(`${words[i - 1].end.toFixed(1)}s`);
  add("Pacing", gaps.length === 0 ? "PASS" : gaps.length <= 2 ? "WARN" : "FAIL", "dead air between words", gaps.length ? `gaps > 0.8 s at ${gaps.join(", ")}` : "none");
  const sentences = [];
  let n = 0;
  for (const w of words) { n++; if (/[.!?]["'\u201d\u2019)\]]*$/.test(w.text)) (sentences.push(n), (n = 0)); }
  const longest = Math.max(0, ...sentences);
  add("Pacing", longest <= 22 ? "PASS" : "WARN", "sentence length", `longest sentence ${longest} words (aim <= 22 so it is easy to follow by ear)`);
  const last = words[words.length - 1];
  add("Pacing", last && /[.!?]["'\u201d\u2019)\]]*$/.test(last.text) ? "PASS" : "WARN", "ends on a finished line", last ? `last word "${last.text}"` : "");
  add("Pacing", duration - (last?.end || 0) <= 1.2 ? "PASS" : "WARN", "no dead tail", `${(duration - (last?.end || 0)).toFixed(2)} s after the last word (short tail helps looping)`);
}

/* ---------- 3. visual structure (from built index.html) ---------- */
{
  const html = fs.existsSync(path.join(dir, "index.html")) ? fs.readFileSync(path.join(dir, "index.html"), "utf8") : "";
  const scenes = [...html.matchAll(/class="(?:scene|shot) clip" data-start="([\d.]+)" data-duration="([\d.]+)"/g)].map((m) => ({ s: +m[1], d: +m[2] }));
  if (!scenes.length) add("Visuals", "WARN", "no scenes found", "run build first");
  else {
    const longest = Math.max(...scenes.map((s) => s.d));
    add("Visuals", longest <= 10.5 ? "PASS" : longest <= 14 ? "WARN" : "FAIL", "longest unbroken scene", `${longest.toFixed(1)} s (a visual change every 3-8 s keeps attention)`);
    add("Visuals", scenes.length / (duration / 10) >= 1 ? "PASS" : "WARN", "cut rate", `${(scenes.length / (duration / 10)).toFixed(1)} scenes per 10 s (aim >= 1)`);
    const avg = duration / scenes.length;
    const shots = scenes.length; // toon3d: one .shot element per camera cut; 2D: one .scene per scene
    const avgShot = duration / shots;
    const cadence = ch.pacing.cutEverySeconds[1];
    add("Visuals", avgShot <= cadence + 0.5 ? "PASS" : avgShot <= cadence + 5 ? "WARN" : "FAIL", "shot cadence (channel profile)", `average shot ${avgShot.toFixed(1)} s over ${shots} shots (channel aims a new shot every ${ch.pacing.cutEverySeconds.join("-")} s)`);
  }
  const beats = (ep.beats || []).concat(parseBeatsFromArt());
  let covered = 0, cur = 0;
  [...beats].sort((a, b) => a.t[0] - b.t[0]).forEach((b) => { const s = Math.max(cur, b.t[0]); if (b.t[1] > s) { covered += b.t[1] - s; cur = b.t[1]; } });
  const cov = duration ? covered / duration : 0;
  add("Visuals", cov >= 0.6 ? "PASS" : cov >= 0.35 ? "WARN" : "FAIL", "headline coverage", `${(cov * 100).toFixed(0)}% of runtime has a headline (sound-off viewers rely on text)`);
  const short = beats.filter((b) => b.t[1] - b.t[0] < 0.5 + 0.3 * String(b.text).replace(/<[^>]+>|["']/g, " ").trim().split(/\s+/).length - 0.01);
  add("Visuals", short.length === 0 ? "PASS" : "WARN", "headlines readable long enough", short.length ? `${short.length} headline(s) shown less than 0.5 s + 0.3 s/word` : "all long enough");
  add("Visuals", /id="caps"/.test(html) ? "PASS" : "FAIL", "burned-in captions present");
  add("Visuals", /clip-path|halftone|dots/.test(html) || ["ink", ...themeIds()].includes(ep.theme) ? "PASS" : "WARN", "theme applied", ep.theme || "toon3d");
}

/* ---------- 4. hyperframes check (lint/layout/contrast/audio) ---------- */
if (fs.existsSync(path.join(dir, "index.html"))) {
  const r = spawnSync("node", [HF_CLI, "check", "--json"], { cwd: dir, encoding: "utf8", maxBuffer: 1 << 28 });
  try {
    const j = JSON.parse(r.stdout);
    const count = (k, sev) => (j[k]?.findings || []).filter((f) => f.severity === sev && !/studio_missing|nested_structure|too_large|too_dense|container_overflow/.test(f.code));
    const errs = ["lint", "runtime", "layout", "craft", "contrast", "audio"].flatMap((k) => count(k, "error"));
    const warns = ["layout", "craft", "contrast", "audio"].flatMap((k) => count(k, "warning")).filter((f) => !/outside_safe_zone/.test(f.code));
    const safe = (j.layout?.findings || []).filter((f) => f.code === "outside_safe_zone");
    add("Technical", errs.length === 0 ? "PASS" : "FAIL", "hyperframes check errors", errs.length ? errs.map((e) => e.code).join(", ") : "none");
    add("Technical", warns.length === 0 ? "PASS" : "WARN", "layout/craft/contrast/audio warnings", warns.length ? [...new Set(warns.map((w) => w.code))].join(", ") : "none");
    add("Technical", safe.length === 0 ? "PASS" : "WARN", "platform safe zones", safe.length ? `${safe.length} element(s) near a platform UI edge (mostly TikTok right rail)` : "clean");
  } catch {
    add("Technical", "WARN", "hyperframes check could not be parsed");
  }
}

/* ---------- 5. rendered video ---------- */
async function videoChecks() {
  const mp4 = [path.join(E.output, `${slug}.mp4`), path.join(E.previews, `${slug}.preview.mp4`)].find((f) => fs.existsSync(f)) || path.join(E.output, `${slug}.mp4`);
  if (!fs.existsSync(mp4)) return add("Video", "WARN", "no rendered mp4", `render first: node tools/build.mjs ${slug} --render`);
  const vd = probeDuration(mp4);
  add("Video", Math.abs(vd - duration) < 1 ? "PASS" : "WARN", "rendered length matches", `${vd.toFixed(1)} s`);
  // motion ratio (same idea as huashu's film_gate: share of fast-changing frames; flat slides score near 0)
  const W = 160, H = 284;
  const diffs = await new Promise((resolve) => {
    const ff = spawn("ffmpeg", ["-v", "error", "-i", mp4, "-vf", `fps=12,scale=${W}:${H},format=gray`, "-f", "rawvideo", "-"]);
    const frame = W * H;
    let buf = Buffer.alloc(0), prev = null;
    const out = [];
    ff.stdout.on("data", (d) => {
      buf = Buffer.concat([buf, d]);
      while (buf.length >= frame) {
        const f = buf.subarray(0, frame);
        if (prev) { let s = 0; for (let i = 0; i < frame; i++) s += Math.abs(f[i] - prev[i]); out.push(s / frame); }
        prev = Buffer.from(f);
        buf = buf.subarray(frame);
      }
    });
    ff.on("close", () => resolve(out));
  });
  const fast = diffs.filter((d) => d >= 3).length / Math.max(1, diffs.length);
  const dead = diffs.filter((d) => d < 0.15).length / Math.max(1, diffs.length);
  add("Video", fast >= 0.08 ? "PASS" : fast >= 0.03 ? "WARN" : "FAIL", "motion density", `${(fast * 100).toFixed(1)}% of frame steps change visibly (flat slideshows score near 0)`);
  add("Video", dead <= 0.35 ? "PASS" : dead <= 0.55 ? "WARN" : "FAIL", "static frames", `${(dead * 100).toFixed(0)}% of frame steps are almost identical`);
  const fz = spawnSync("ffmpeg", ["-v", "info", "-i", mp4, "-vf", "freezedetect=n=-55dB:d=1.2", "-an", "-f", "null", "-"], { encoding: "utf8" });
  const freezes = [...(fz.stderr || "").matchAll(/freeze_start: ([\d.]+)/g)].map((m) => (+m[1]).toFixed(1));
  add("Video", freezes.length === 0 ? "PASS" : "WARN", "frozen picture > 1.2 s", freezes.length ? `at ${freezes.join(", ")} s` : "none");
  const ln = spawnSync("ffmpeg", ["-v", "info", "-i", mp4, "-af", "ebur128=peak=true", "-vn", "-f", "null", "-"], { encoding: "utf8" });
  const lufs = parseFloat((/I:\s+(-?[\d.]+) LUFS/g.exec([...(ln.stderr || "").matchAll(/I:\s+(-?[\d.]+) LUFS/g)].pop()?.[0] || "") || [])[1]);
  const peak = parseFloat([...(ln.stderr || "").matchAll(/Peak:\s+(-?[\d.]+) dBFS/g)].pop()?.[1]);
  if (!Number.isNaN(lufs)) add("Audio", lufs >= -17 && lufs <= -11 ? "PASS" : lufs >= -21 && lufs <= -9 ? "WARN" : "FAIL", "loudness", `${lufs.toFixed(1)} LUFS (aim about -14)`);
  if (!Number.isNaN(peak)) add("Audio", peak <= -1 ? "PASS" : peak <= 0 ? "WARN" : "FAIL", "true peak", `${peak.toFixed(1)} dBFS (keep <= -1)`);
  const sd = spawnSync("ffmpeg", ["-v", "info", "-i", mp4, "-af", "silencedetect=n=-45dB:d=0.8", "-vn", "-f", "null", "-"], { encoding: "utf8" });
  const sil = [...(sd.stderr || "").matchAll(/silence_start: ([\d.]+)/g)].map((m) => (+m[1]).toFixed(1));
  add("Audio", sil.length === 0 ? "PASS" : "WARN", "silence > 0.8 s", sil.length ? `at ${sil.join(", ")} s` : "none");
}
if (args.includes("--video")) await videoChecks();

/* ---------- report ---------- */
const order = { FAIL: 0, WARN: 1, PASS: 2 };
const counts = { PASS: 0, WARN: 0, FAIL: 0 };
rows.forEach((r) => counts[r.status]++);
const score = Math.round(((counts.PASS + 0.5 * counts.WARN) / Math.max(1, rows.length)) * 100);
let md = `# Review: ${ep.title || slug}\n\n**Gate: ${counts.FAIL ? "BLOCKED" : counts.WARN ? "OK WITH NOTES" : "CLEAR"}** | ${counts.PASS} pass, ${counts.WARN} warn, ${counts.FAIL} fail | checklist score ${score}/100\n\n> Heuristic checklist for Shorts retention hygiene. It cannot predict views. The things it cannot measure (is the topic interesting, is the hook honest and surprising, does the ending land) are listed at the bottom for a human or agent judgement.\n\n`;
for (const area of [...new Set(rows.map((r) => r.area))]) {
  md += `## ${area}\n| | Check | Detail |\n|---|---|---|\n`;
  rows.filter((r) => r.area === area).sort((a, b) => order[a.status] - order[b.status]).forEach((r) => (md += `| ${r.status} | ${r.label} | ${r.detail.replace(/\|/g, "/")} |\n`));
  md += "\n";
}
md += `## Judgement calls (not automated)\n- [ ] Hook: does the first sentence create a question the viewer needs answered? Is it true to the sources?\n- [ ] Clutter: in every scene snapshot, max 3 distinct shapes (banner, hero, one support), no overlapping focal objects, hero and headline in different zones?
- [ ] Does each beat add something new (no repeated point)?\n- [ ] Are folk/uncertain claims worded as such (FACTS.md)?\n- [ ] Final line: payoff or open loop that makes people rewatch/comment?\n- [ ] Title/thumbnail promise matches the first 3 seconds.\n`;
fs.writeFileSync(E.reviewMd, md);
console.log(md);
if (counts.FAIL) process.exit(2);
