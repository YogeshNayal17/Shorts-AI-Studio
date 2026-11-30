// Evidence for topic selection: what are real Shorts doing on YouTube for these search queries?
//   node tools/topic-research.mjs "barbarika story" "unheard hindu myths" [--n 15] [--max-days 540] [--out research/topics/barbarika.md]
// Uses yt-dlp (no API key). Ranks Shorts by views/day and by views-per-subscriber (outlier ratio).
// Outliers (small channel, big views) = the topic itself has pull. Big-channel hits only prove the channel is big.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { nicheDir } from "./common.mjs";

const args = process.argv.slice(2);
const flag = (n, d) => (args.includes("--" + n) ? args[args.indexOf("--" + n) + 1] : d);
const queries = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
if (!queries.length) throw new Error('usage: node tools/topic-research.mjs "query" ["query2" ...] [--n 15] [--out file.md]');
const N = +flag("n", 15);
const maxDays = +flag("max-days", 540);

function ytdlp(argv) {
  return spawnSync("python", ["-m", "yt_dlp", ...argv], { encoding: "utf8", maxBuffer: 1 << 28 });
}
const seen = new Map();
// phase 1: fast flat search (id, duration, views) for each query, two phrasings
const flat = new Map();
for (const q of queries) {
  for (const suffix of [" #shorts", " shorts"]) {
    process.stderr.write("searching: " + q + suffix + "\n");
    const r = ytdlp(["--no-warnings", "--flat-playlist", "--print", "%(id)s\t%(duration)s\t%(view_count)s\t%(title)s", `ytsearch${N * 4}:${q}${suffix}`]);
    for (const line of (r.stdout || "").split(/\r?\n/).filter(Boolean)) {
      const [id, dur, views, ...t] = line.split("\t");
      const d = parseFloat(dur);
      if (!id || Number.isNaN(d) || d > 62) continue;
      if (!flat.has(id)) flat.set(id, { id, dur: d, views: parseInt(views) || 0, title: t.join(" "), queries: new Set() });
      flat.get(id).queries.add(q);
    }
  }
}
process.stderr.write(`${flat.size} Shorts found; fetching details for the top ${Math.min(flat.size, N * 2)} by views\n`);
// phase 2: full metadata (upload date, subscribers) for the strongest candidates
const top = [...flat.values()].sort((a, b) => b.views - a.views).slice(0, N * 2);
for (const f of top) {
  const r = ytdlp(["--no-warnings", "--dump-json", "--skip-download", "https://www.youtube.com/watch?v=" + f.id]);
  try {
    const v = JSON.parse((r.stdout || "").trim().split(/\r?\n/)[0]);
    const up = v.upload_date ? new Date(`${v.upload_date.slice(0, 4)}-${v.upload_date.slice(4, 6)}-${v.upload_date.slice(6, 8)}`) : null;
    const days = up ? Math.max(1, (Date.now() - up.getTime()) / 86400000) : null;
    seen.set(f.id, { id: f.id, title: v.title, channel: v.channel || v.uploader, subs: v.channel_follower_count ?? null, views: v.view_count ?? f.views, likes: v.like_count ?? null, comments: v.comment_count ?? null, dur: v.duration, days, date: v.upload_date, queries: f.queries });
  } catch {
    seen.set(f.id, { ...f, channel: "?", subs: null, likes: null, comments: null, days: null });
  }
}
let rows = [...seen.values()].filter((v) => v.days === null || v.days <= maxDays);
rows.forEach((v) => {
  v.vpd = v.days ? v.views / v.days : null;
  v.outlier = v.subs ? v.views / v.subs : null;
  v.like = v.likes != null && v.views ? v.likes / v.views : null;
});
const fmt = (n) => (n == null ? "-" : n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? (n / 1e3).toFixed(1) + "K" : String(Math.round(n)));
const table = (list) =>
  "| # | Views | /day | Subs | Views per sub | Like % | Age | Channel | Title |\n|---|---|---|---|---|---|---|---|---|\n" +
  list.map((v, i) => `| ${i + 1} | ${fmt(v.views)} | ${fmt(v.vpd)} | ${fmt(v.subs)} | ${v.outlier ? v.outlier.toFixed(1) + "x" : "-"} | ${v.like ? (v.like * 100).toFixed(1) + "%" : "-"} | ${v.days ? Math.round(v.days) + "d" : "-"} | ${(v.channel || "").slice(0, 22)} | [${(v.title || "").slice(0, 70).replace(/\|/g, "/")}](https://youtube.com/shorts/${v.id}) |`).join("\n");

const byViews = [...rows].sort((a, b) => b.views - a.views).slice(0, 12);
const outliers = rows.filter((v) => v.subs && v.subs < 200000 && v.views >= 20000).sort((a, b) => b.outlier - a.outlier).slice(0, 12);
const hot = rows.filter((v) => v.vpd).sort((a, b) => b.vpd - a.vpd).slice(0, 12);
const total = rows.length;
const medianViews = [...rows].map((v) => v.views).sort((a, b) => a - b)[Math.floor(total / 2)] || 0;

let md = `# Topic research: ${queries.join(" | ")}\n\nDate: ${new Date().toISOString().slice(0, 10)} | ${total} Shorts (<= 62 s, <= ${maxDays} days) | median views ${fmt(medianViews)}\n\n> Evidence, not prophecy. Search results are a biased sample (YouTube ranks by its own relevance). Treat "views per sub" outliers as the strongest topic signal; raw views mostly reflect channel size.\n\n## Demand signal\n- Shorts found: ${total}\n- With >= 100K views: ${rows.filter((v) => v.views >= 1e5).length}\n- Small channels (<50K subs) with >= 20K views: ${rows.filter((v) => v.subs && v.subs < 50000 && v.views >= 20000).length}\n\n## Outliers: small channel, big views (topic has pull)\n${outliers.length ? table(outliers) : "_none found_"}\n\n## Most viewed\n${table(byViews)}\n\n## Fastest growing (views per day)\n${table(hot)}\n\n## Competing angles (titles)\n${byViews.slice(0, 8).map((v) => `- ${v.title}`).join("\n")}\n\n## Judgement still needed\n- Which angle is NOT already covered by the top results? (the gap is the video)\n- Can we source it (FACTS.md)? Can we make it visual in comic style?\n`;
const out = flag("out", path.join("research", "topics", `${new Date().toISOString().slice(0, 10)}-${queries[0].toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}.md`));
const outPath = path.isAbsolute(out) ? out : path.join(nicheDir(), out);
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, md);
fs.writeFileSync(outPath.replace(/\.md$/, ".json"), JSON.stringify(rows.map((v) => ({ ...v, queries: [...v.queries] })), null, 1));
console.log(md);
console.log("saved " + outPath);
