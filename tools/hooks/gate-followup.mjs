// Cursor stop hook: if a gate report (SCRIPTCHECK.md / REVIEW.md) was written in the last 20 minutes and has FAIL rows,
// ask the agent to address them. Scans every niche: <studio>/<niche>/episodes/<slug>/{2-script/SCRIPTCHECK.md, 5-video/REVIEW.md}.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const studio = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
let raw = "";
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  try {
    const fails = [], now = Date.now();
    for (const n of fs.readdirSync(path.join(studio, "niche"), { withFileTypes: true })) {
      if (!n.isDirectory() || !fs.existsSync(path.join(studio, "niche", n.name, "niche.json"))) continue;
      const eps = path.join(studio, "niche", n.name, "episodes");
      if (!fs.existsSync(eps)) continue;
      for (const slug of fs.readdirSync(eps)) {
        for (const [report, stage] of [["SCRIPTCHECK.md", "2-script"], ["REVIEW.md", "5-video"]]) {
          const p = path.join(eps, slug, stage, report);
          if (!fs.existsSync(p) || now - fs.statSync(p).mtimeMs > 20 * 60 * 1000) continue;
          const bad = fs.readFileSync(p, "utf8").split(/\r?\n/).filter((l) => /^\|\s*FAIL\s*\|/.test(l));
          if (bad.length) fails.push(`${path.relative(studio, p)}: ${bad.map((l) => l.split("|")[2].trim()).join("; ")}`);
        }
      }
    }
    if (fails.length) {
      process.stdout.write(JSON.stringify({ followup_message: "Gate FAILs found. Fix them or waive each with a written reason in episode.json > review.waive, then re-run the gate:\n" + fails.join("\n") }));
      process.exit(0);
    }
  } catch {}
  process.stdout.write("{}");
  process.exit(0);
});
