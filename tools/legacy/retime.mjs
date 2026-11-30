// Retime an episode's hand-timed art after the voice changed (piecewise-linear remap).
//   node tools/retime.mjs <slug> anchors.json
// anchors.json: { "pairs": [[oldTime, newTime], ...], "oldEnd": 56.3 }  (oldTime ascending, newTime non-decreasing)
// Rewrites in place (keep backups first!): art.js (T() start/end, trailing tween position numbers, listed arrays),
// scenes.html (data-start / data-duration), episode.json (sfx[].t). Tween durations are left unchanged.
import fs from "node:fs";
import path from "node:path";
import { episodeDir, readJson, writeJson } from "../common.mjs";

const [slug, anchorFile] = process.argv.slice(2);
if (!slug || !anchorFile) throw new Error("usage: node tools/retime.mjs <slug> anchors.json");
const dir = episodeDir(slug);
const A = JSON.parse(fs.readFileSync(anchorFile, "utf8"));
const pairs = A.pairs;
const r2 = (x) => Math.round(x * 100) / 100;
function RT(t) {
  if (t <= pairs[0][0]) return r2(pairs[0][1] + (t - pairs[0][0]));
  for (let i = 1; i < pairs.length; i++) {
    const [o0, n0] = pairs[i - 1], [o1, n1] = pairs[i];
    if (t <= o1) return r2(n0 + ((t - o0) / (o1 - o0)) * (n1 - n0));
  }
  const [o, n] = pairs[pairs.length - 1];
  return r2(n + (t - o));
}
const num = String.raw`\d+(?:\.\d+)?`;

// art.js
const artPath = path.join(dir, "art.js");
let art = fs.readFileSync(artPath, "utf8");
let n1 = 0, n2 = 0;
art = art.replace(new RegExp(String.raw`(\bT\((?:"[^"]*"|'[^']*'|` + "`[^`]*`" + String.raw`),\s*)(` + num + String.raw`)(\s*,\s*)(` + num + String.raw`)`, "g"), (m, a, s, b, e) => (n1++, `${a}${RT(+s)}${b}${RT(+e)}`));
art = art.replace(new RegExp(String.raw`(\}\s*,\s*)(` + num + String.raw`)((?:\s*\+[^)]*?)?\))`, "g"), (m, a, t, rest) => (n2++, `${a}${RT(+t)}${rest}`));
for (const arr of A.arrays || []) {
  // arr: { find: "[15.55, 18.2, 20.55]", times: [15.55, 18.2, 20.55] } -> replace each literal number in `find`
  if (!art.includes(arr.find)) { console.warn("array literal not found: " + arr.find); continue; }
  const repl = arr.find.replace(new RegExp(num, "g"), (x, off, s) => (arr.only && !arr.only.includes(+x) ? x : String(RT(+x))));
  art = art.replace(arr.find, repl);
}
fs.writeFileSync(artPath, art);
console.log(`art.js: ${n1} T() calls, ${n2} tween positions retimed`);

// scenes.html
const scPath = path.join(dir, "scenes.html");
if (fs.existsSync(scPath)) {
  let sc = fs.readFileSync(scPath, "utf8");
  const starts = [...sc.matchAll(/data-start="([\d.]+)" data-duration="([\d.]+)"/g)].map((m) => [+m[1], +m[2]]);
  let i = 0;
  sc = sc.replace(/data-start="([\d.]+)" data-duration="([\d.]+)"/g, (m, s, d) => {
    const ns = RT(+s);
    const oe = +s + +d;
    const ne = i === starts.length - 1 ? RT(A.oldEnd) : RT(oe);
    i++;
    return `data-start="${ns}" data-duration="${r2(ne - ns)}"`;
  });
  fs.writeFileSync(scPath, sc);
  console.log(`scenes.html: ${i} scenes retimed`);
}

// episode.json sfx
const epPath = path.join(dir, "episode.json");
const ep = readJson(epPath, {});
if (ep.sfx) {
  ep.sfx.forEach((s) => (s.t = RT(s.t)));
  writeJson(epPath, ep);
  console.log(`episode.json: ${ep.sfx.length} sfx retimed`);
}
