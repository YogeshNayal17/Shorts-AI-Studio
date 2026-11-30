// List the sentences of an episode with their start/end times (from words.json), the numbering every other tool uses.
//   node tools/sentences.mjs <slug>
import path from "node:path";
import { epPaths, readJson } from "./common.mjs";
const slug = process.argv[2];
if (!slug) throw new Error("usage: node tools/sentences.mjs <slug>");
const w = readJson(epPaths(slug).words, []);
const END = /[.!?]["'\u201d\u2019)\]]*$/;
let cur = [], n = 0;
const rows = [];
w.forEach((x, i) => { cur.push(x); if (END.test(x.text) || i === w.length - 1) { rows.push({ n: ++n, t0: cur[0].start, t1: cur.at(-1).end, text: cur.map((c) => c.text).join(" ") }); cur = []; } });
console.log(`${rows.length} sentences, ${w.at(-1).end.toFixed(1)} s`);
rows.forEach((r) => console.log(`${String(r.n).padStart(2)}  ${r.t0.toFixed(1).padStart(5)}-${r.t1.toFixed(1).padEnd(5)} (${(r.t1 - r.t0).toFixed(1)}s)  ${r.text.slice(0, 70)}`));
