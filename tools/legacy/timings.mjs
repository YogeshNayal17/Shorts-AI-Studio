// Print sentence timings for an episode: node tools/timings.mjs <slug>
import { episodeDir, readJson } from "../common.mjs";
import path from "node:path";
const dir = episodeDir(process.argv[2]);
const w = readJson(path.join(dir, "words.json"), []);
console.log("duration", readJson(path.join(dir, "episode.json"), {}).duration);
let cur = [];
for (const x of w) {
  cur.push(x);
  if (/[.!?"]$/.test(x.text)) {
    console.log(cur[0].start.toFixed(2), cur[cur.length - 1].end.toFixed(2), cur.map((a) => a.text).join(" "));
    cur = [];
  }
}
