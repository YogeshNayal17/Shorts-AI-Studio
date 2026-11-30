// Where is every episode? Lists each niche's episodes with their stage progress and the next step.
//   node tools/status.mjs [--niche <name>]        (default: the active niche; --all for every niche)
import fs from "node:fs";
import path from "node:path";
import { studio, listNiches, activeNiche, setNiche, epPaths, readJson, loadNiche } from "./common.mjs";
import { loadAssets } from "./assets-lib.mjs";

const all = process.argv.includes("--all");
let niches = listNiches();
if (!all) { try { niches = [activeNiche()]; } catch {} }
const big = (f, min) => fs.existsSync(f) && fs.statSync(f).size >= min;
const textOf = (f) => (fs.existsSync(f) ? fs.readFileSync(f, "utf8").split(/\r?\n/).filter((l) => l.trim() && !l.startsWith("#")).join(" ") : "");
const STAGES = ["research", "script", "voice", "assets", "video", "publish"];
const NEXT = { research: "research the topic (FACTS.md)", script: "write the script", voice: "voice audition, then the full voiceover", assets: "assets: cast list and approval sheet", video: "animation: shots, preview, then final render", publish: "publish pack and thumbnails" };

for (const n of niches) {
  setNiche(n);
  const prof = loadNiche(n), eps = path.join(studio, "niche", n, "episodes");
  console.log(`\n${n}  (${prof.name}; setup ${prof.setup?.status || "ready"})`);
  const slugs = fs.existsSync(eps) ? fs.readdirSync(eps).filter((s) => fs.existsSync(path.join(eps, s, "episode.json"))) : [];
  if (!slugs.length) { console.log("  no episodes yet. Next: topic selection (suggest 5 topics)."); continue; }
  for (const slug of slugs) {
    const P = epPaths(slug), ep = readJson(P.episode, {});
    const lib = loadAssets();
    const cast = readJson(P.cast, { cast: [] }).cast || [];
    const done = {
      research: big(P.facts, 400),
      script: textOf(P.script).length > 200 && fs.existsSync(P.scriptcheck),
      voice: fs.existsSync(P.voice) && fs.existsSync(P.words),
      assets: cast.length > 0 && cast.every((id) => lib[id]?.status === "approved"),
      video: fs.existsSync(path.join(P.output, slug + ".mp4")),
      publish: fs.existsSync(path.join(P.output, "PUBLISH.md")) && fs.existsSync(P.thumbs) && fs.readdirSync(P.thumbs).some((f) => f.startsWith("thumbnail-")),
    };
    const next = STAGES.find((s) => !done[s]);
    console.log(`  ${slug}  "${ep.title || ""}"\n    ${STAGES.map((s) => (done[s] ? "[x]" : "[ ]") + " " + s).join("  ")}\n    ${next ? "next: " + NEXT[next] : "complete: upload from " + path.relative(studio, P.output) + "/ then record results in 6-publish/RESULTS.md"}`);
  }
}
console.log("");
