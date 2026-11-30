// Rank candidate topics with the retention-first rubric (see .agents/skills/topic-selection).
//   (paths are relative to the active niche folder; add --niche <name> to pick one)  node tools/topic-score.mjs research/topics/<date>-candidates.json [--out research/topics/<date>-shortlist.md] [--top 5]
//   node tools/topic-score.mjs --selftest
// candidates.json: [{ "topic": "...", "anchor": "...", "hooks": ["...", "..."], "hookArchetype": "...", "firstFrame": "...",
//   "scores": { "curiosity":1-10, "stakes":1-10, "visual":1-10, "broad":1-10, "twist":1-10, "series":1-10, "feasible":1-10 },
//   "sourceable": true, "outliers": <count of >=3x outliers found>, "saturation": 0-1 (share of near-identical top results),
//   "evidence": "queries/urls", "risks": ["..."] }]
import fs from "node:fs";
import path from "node:path";
import { nicheDir } from "./common.mjs";

export const WEIGHTS = { curiosity: 0.22, stakes: 0.12, visual: 0.18, broad: 0.14, twist: 0.18, series: 0.06, feasible: 0.1 };

export function scoreTopic(c) {
  const s = c.scores || {};
  const gates = [];
  if (c.sourceable !== true) gates.push("not sourceable");
  if (!Array.isArray(c.hooks) || c.hooks.length < 1) gates.push("no hook survived the 60-second hook test");
  if (!c.firstFrame) gates.push("no strong first frame (what is on screen in the first 2 s?)");
  for (const k of Object.keys(WEIGHTS)) if (!(s[k] >= 1 && s[k] <= 10)) gates.push(`missing score: ${k}`);
  if (gates.length) return { ...c, total: 0, gates };
  let total = 0;
  for (const [k, w] of Object.entries(WEIGHTS)) total += s[k] * w;
  const bonus = Math.min(1.0, (c.outliers || 0) * 0.25); // demand evidence, capped
  const penalty = Math.min(1.5, (c.saturation || 0) * 1.5); // many near-identical videos = need a different angle
  return { ...c, total: +(total + bonus - penalty).toFixed(2), bonus, penalty: +penalty.toFixed(2), gates };
}

export function rank(cands) {
  return cands.map(scoreTopic).sort((a, b) => b.total - a.total);
}

export function toMarkdown(ranked, top = 5) {
  let md = "# Topic shortlist\n\n_Rubric: curiosity .22, twist .18, visual .18, broad .14, stakes .12, feasible .10, series .06 (each 1-10). + up to 1.0 for demand outliers, - up to 1.5 for saturation. Hard gates: sourceable, a surviving hook, a strong first frame. Scores are judgement + evidence, not a view prediction._\n\n| # | topic | anchor | score | hook archetype | first frame | outliers | saturation | verdict |\n|--:|---|---|--:|---|---|--:|--:|---|\n";
  ranked.forEach((r, i) => {
    const verdict = r.gates.length ? "CUT: " + r.gates.join("; ") : i < top ? (i === 0 ? "LEAD" : i === 1 ? "BACKUP" : "candidate") : "reserve";
    md += `| ${i + 1} | ${r.topic} | ${r.anchor || ""} | ${r.total} | ${r.hookArchetype || ""} | ${r.firstFrame || ""} | ${r.outliers ?? ""} | ${r.saturation ?? ""} | ${verdict} |\n`;
  });
  const lead = ranked.find((r) => !r.gates.length);
  if (lead) {
    md += `\n## Recommendation\n**${lead.topic}**. Best hook: "${lead.hooks[0]}" (${lead.hookArchetype || "archetype?"}). First frame: ${lead.firstFrame}.\n\nEvidence: ${lead.evidence || "(none recorded)"}\n\nRisks:\n${(lead.risks || ["(none recorded)"]).map((x) => "- " + x).join("\n")}\n`;
  }
  return md;
}

if (process.argv[1]?.endsWith("topic-score.mjs")) {
  const args = process.argv.slice(2);
  if (args.includes("--selftest")) {
    const good = { topic: "A", hooks: ["h"], firstFrame: "f", sourceable: true, outliers: 2, saturation: 0.2, scores: Object.fromEntries(Object.keys(WEIGHTS).map((k) => [k, 8])) };
    const r = rank([good, { ...good, topic: "B", sourceable: false }, { ...good, topic: "C", scores: { ...good.scores, curiosity: 5 } }]);
    if (r[0].topic !== "A" || r[2].total !== 0 || !(r[0].total > r[1].total)) throw new Error("selftest failed " + JSON.stringify(r.map((x) => [x.topic, x.total])));
    console.log(toMarkdown(r)); console.log("selftest OK");
  } else {
    const file = args.find((a) => !a.startsWith("--"));
    if (!file) throw new Error("usage: node tools/topic-score.mjs candidates.json [--out file.md] [--top 5]");
    const flag = (n, d) => (args.includes("--" + n) ? args[args.indexOf("--" + n) + 1] : d);
    const md = toMarkdown(rank(JSON.parse(fs.readFileSync(path.resolve(nicheDir(), file), "utf8"))), +flag("top", 5));
    if (flag("out")) fs.writeFileSync(path.resolve(nicheDir(), flag("out")), md);
    console.log(md);
  }
}
