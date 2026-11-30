// Shot plan for the toon3d theme: a new shot (camera + action + mood) every ~2.5-4 s, cut on clause boundaries.
//   node tools/shots-plan.mjs <slug> [--deco] [--force]   -> writes episodes/<slug>/shots.json (edit it, then build)
// build.mjs calls planShots() in memory when shots.json is missing, so "zero-art" 3D episodes work out of the box.
// shots.json entry: { t0, cam, action, mood, set, hero:{x,z,ry,s,visible}, props:[{type,x,y,z,s,color,anim,delay}], focus, dy, shake, kind:"3d"|"2d", bg, note }
//   cam:    push pull close wide orbit orbitR low high side dutch whip top
//   action: talk point wave shrug panic jump walk fall float sit freeze
//   mood:   neutral happy worried angry shock sad
//   set:    stage room void forest city tube plain
//   props:  box sphere cone cylinder pipe torus pill blob rock bubble coin star heart arrow tree house clock npc
//   anim:   pop spin bob shake grow fall drift pulse
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { epPaths, loadChannel, readJson, writeJson } from "./common.mjs";

const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const RULES = {
  action: [[/\b(run|ran|walk|march|escape|fled|chase)/i, "walk"], [/\b(fall|fell|collapse|drop|tumbl)/i, "fall"], [/\b(scream|panic|danger|trap|stuck|explod|suddenly|burst)/i, "panic"], [/\b(float|fly|flew|rise|rose|levitat)/i, "float"], [/!$/, "jump"], [/\?$/, "shrug"], [/\b(this|here|look|point|that one)\b/i, "point"]],
  mood: [[/\b(danger|death|died|trap|fear|curse|betray|dark|blood|poison|panic|stuck)/i, "worried"], [/\b(never|only|impossible|unbelievable|secret|suddenly|shock|nobody|million|billion)/i, "shock"], [/\b(angry|rage|war|kill|fight|battle|revenge)/i, "angry"], [/\b(joy|win|won|happy|love|laugh|celebrat|saved|survive)/i, "happy"], [/\b(sad|grief|alone|cry|lost|gone|died)/i, "sad"]],
};
const CAMS = ["push", "orbit", "low", "close", "wide", "dutch", "orbitR", "pull", "high", "side"];

export function planShots(words, duration, o = {}) {
  const [minLen, maxLen] = o.cutEvery || [2.5, 3.8];
  const map = o.map;
  const sentStarts = [0];
  words.forEach((w, i) => { if (/[.!?]["'\u201d\u2019)\]]*$/.test(w.text) && words[i + 1]) sentStarts.push(i + 1); });
  const sentenceOf = (wi) => sentStarts.filter((s) => s <= wi).length;
  const groups = [];
  let cur = [], t0 = 0;
  words.forEach((w, i) => {
    cur.push(i);
    const elapsed = w.end - t0;
    const punct = /[,;:.!?\u2014-]$/.test(w.text);
    const last = i === words.length - 1;
    if (!last && ((elapsed >= minLen && punct) || elapsed >= maxLen)) { groups.push({ idx: cur, t0 }); cur = []; t0 = words[i + 1].start; }
  });
  if (cur.length) groups.push({ idx: cur, t0 });
  groups[0].t0 = 0;
  const shots = [];
  let camI = 0;
  groups.forEach((g, k) => {
    const text = g.idx.map((i) => words[i].text).join(" ");
    const pick = (list, dflt) => (list.find(([re]) => re.test(text)) || [0, dflt])[1];
    let cam = k === 0 ? (o.hookCam || "whip") : CAMS[camI++ % CAMS.length];
    if (k > 0 && cam === shots[k - 1].cam) cam = CAMS[camI++ % CAMS.length];
    const action = k === 0 && !/[?]$/.test(text) ? "talk" : pick(RULES.action, "talk");
    const mood = pick(RULES.mood, "neutral");
    const sent = sentenceOf(g.idx[0]);
    const note = map?.beats?.filter((b) => b.sentence <= sent).slice(-1)[0]?.shot;
    const shot = { t0: +g.t0.toFixed(2), cam, action, mood, kind: "3d" };
    if (k === 0) shot.set = o.set || "stage";
    if (note) shot.note = note;
    if (o.deco) {
      const set = shot.set || o.set || "stage";
      const kinds = set === "room" ? ["box", "sphere", "clock"] : set === "stage" ? ["tree", "rock", "house", "tree"] : [];
      shot.props = kinds.length ? [0, 1].map((j) => ({ type: kinds[(k + j) % kinds.length], x: (j ? 1 : -1) * (2.3 + hash(k * 3 + j) * 1.3), z: -2.5 - hash(k + j * 7) * 4, s: 1.4 + hash(k + j) * 0.9, anim: "pop", delay: 0.15 * j })) : [];
    }
    shots.push(shot);
  });
  return shots;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const args = process.argv.slice(2);
  const slug = args[0];
  if (!slug) throw new Error("usage: node tools/shots-plan.mjs <slug> [--deco] [--force]");
  const E = epPaths(slug, { create: true });
  const out = E.shots;
  if (fs.existsSync(out) && !args.includes("--force")) throw new Error("shots.json exists (use --force to overwrite)");
  const ch = loadChannel();
  const ep = readJson(E.episode, {});
  const words = readJson(E.words, []);
  if (!words.length) throw new Error("words.json missing: run voice first");
  const shots = planShots(words, ep.duration || words.at(-1).end, { cutEvery: ch.pacing.cutEverySeconds, map: readJson(E.retention, null), deco: args.includes("--deco"), set: ep.look?.set });
  writeJson(out, shots);
  console.log(`${shots.length} shots, avg ${((ep.duration || words.at(-1).end) / shots.length).toFixed(1)} s -> ${E.niche}/episodes/${slug}/5-video/shots.json`);
  shots.forEach((s) => console.log(`  ${String(s.t0).padStart(5)}  ${s.cam.padEnd(7)} ${s.action.padEnd(6)} ${s.mood.padEnd(8)} ${s.note || ""}`));
}
