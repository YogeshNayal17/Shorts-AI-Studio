// Runs test-fixtures.json against the hook scripts: node tools/hooks/run-tests.mjs
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const dir = path.dirname(fileURLToPath(import.meta.url));
const cases = JSON.parse(fs.readFileSync(path.join(dir, "test-fixtures.json"), "utf8"));
let bad = 0;
for (const c of cases) {
  const r = spawnSync("node", [path.join(dir, c.script + ".mjs")], { input: JSON.stringify(c.input), encoding: "utf8" });
  const claude = !!c.input.tool_name; // Claude Code signals deny with exit code 2, Cursor with {"permission":"deny"}
  const got = claude ? (r.status === 2 ? "deny" : "allow") : (JSON.parse(r.stdout || "{}").permission || "none");
  const ok = got === c.expect;
  if (!ok) bad++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${c.name} (got ${got})`);
}
process.exit(bad ? 1 : 0);
