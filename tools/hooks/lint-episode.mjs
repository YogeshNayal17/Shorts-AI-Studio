// After the agent edits an episode.json, validate it. Never blocks; only warns on stderr.
// Cursor: afterFileEdit (stdin {file_path}); Claude Code: PostToolUse (stdin {tool_input:{file_path}}).
import fs from "node:fs";
let raw = "";
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  try {
    const input = JSON.parse(raw || "{}");
    const f = input.file_path || input.tool_input?.file_path || "";
    if (/episodes[\\/][^\\/]+[\\/]episode\.json$/.test(f) && fs.existsSync(f)) {
      const ep = JSON.parse(fs.readFileSync(f, "utf8")); // throws on invalid JSON
      const problems = [];
      if (!ep.slug) problems.push("missing slug");
      for (const b of ep.beats || []) if (!Array.isArray(b.t) || b.t.length !== 2 || !(b.t[1] > b.t[0])) problems.push(`beat with bad t: ${JSON.stringify(b).slice(0, 60)}`);
      for (const s of ep.sfx || []) if (!s.file || typeof s.t !== "number") problems.push(`sfx needs file and numeric t: ${JSON.stringify(s).slice(0, 60)}`);
      if (ep.duration && ep.duration > 180) problems.push(`duration ${ep.duration}s exceeds the 180 s hard limit`);
      if (problems.length) console.error("episode.json lint: " + problems.join("; "));
    }
  } catch (e) {
    console.error("episode.json lint: " + e.message);
  }
  process.stdout.write("{}");
  process.exit(0);
});
