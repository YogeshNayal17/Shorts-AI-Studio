// Make the studio's skills visible to whichever agent/IDE you use. Skills are plain SKILL.md folders:
//   studio skills  = shorts-studio-v1.1/skills/<name>/          (general: pipeline, script, assets, animation, ...)
//   niche skills   = shorts-studio-v1.1/<niche>/skills/<name>/  (niche-specific: topic, research, style)
// Agents discover skills in different folders, so this copies them (a generated, git-ignored mirror) into:
//   .agents/skills   Cursor, Codex, and other AGENTS.md tools
//   .claude/skills   Claude Code
//   .agent/skills    Google Antigravity
// An agent that cannot discover skills still works: AGENTS.md tells it to read the SKILL.md files by path.
//   node tools/setup-agent.mjs [--targets agents,claude,agent] [--to <dir>] [--dry] [--blender-mcp]
//     --blender-mcp  also add the optional BlenderMCP server entry (live Blender bridge, see docs/BLENDER.md) to the project-level MCP config of
//                    Cursor (.cursor/mcp.json), Claude Code (.mcp.json), Antigravity (.agents/mcp_config.json) and Gemini CLI (.gemini/settings.json)
//     --to <dir>   mirror into <dir> instead of the studio folder (e.g. a parent workspace root: --to .. --targets agents)
// Only skills this tool created are ever replaced or removed (tracked in .studio-skills.json in each target).
import fs from "node:fs";
import path from "node:path";
import { studio, listNiches } from "./common.mjs";

const args = process.argv.slice(2);
const flag = (n, d) => (args.includes("--" + n) ? args[args.indexOf("--" + n) + 1] : d);
const dry = args.includes("--dry");
const base = path.resolve(studio, flag("to", "."));
const targets = flag("targets", "agents,claude,agent").split(",").map((t) => t.trim()).filter(Boolean);
const TARGET_DIR = { agents: ".agents/skills", claude: ".claude/skills", agent: ".agent/skills" };

const sources = {}; // skill name -> source dir
const addFrom = (dir) => { if (fs.existsSync(dir)) for (const e of fs.readdirSync(dir, { withFileTypes: true })) if (e.isDirectory() && fs.existsSync(path.join(dir, e.name, "SKILL.md"))) sources[e.name] = path.join(dir, e.name); };
addFrom(path.join(studio, "skills"));
for (const n of listNiches()) addFrom(path.join(studio, "niche", n, "skills"));

const same = (a, b) => fs.existsSync(b) && fs.readFileSync(a).equals(fs.readFileSync(b));
let changed = 0;
function sync(from, to) {
  fs.mkdirSync(to, { recursive: true });
  const want = new Set();
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    want.add(e.name);
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) sync(a, b);
    else if (!same(a, b)) { changed++; if (!dry) fs.copyFileSync(a, b); }
  }
  for (const e of fs.readdirSync(to, { withFileTypes: true })) if (!want.has(e.name)) { changed++; if (!dry) fs.rmSync(path.join(to, e.name), { recursive: true, force: true }); }
}

for (const t of targets) {
  if (!TARGET_DIR[t]) throw new Error(`unknown target "${t}" (agents, claude, agent)`);
  const dst = path.join(base, TARGET_DIR[t]), manifest = path.join(dst, ".studio-skills.json");
  const before = fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest, "utf8")) : [];
  if (!dry) fs.mkdirSync(dst, { recursive: true });
  const names = Object.keys(sources);
  for (const s of before) if (!sources[s] && fs.existsSync(path.join(dst, s))) { changed++; console.log(`remove stale ${path.relative(base, path.join(dst, s))}`); if (!dry) fs.rmSync(path.join(dst, s), { recursive: true, force: true }); }
  for (const s of names) if (!dry || fs.existsSync(path.join(dst, s))) sync(sources[s], path.join(dst, s)); else changed++;
  if (!dry) fs.writeFileSync(manifest, JSON.stringify(names.sort(), null, 2));
  console.log(`${t.padEnd(7)} -> ${path.relative(process.cwd(), dst) || dst}  (${names.length} skills)`);
}
// Antigravity workspace rule (always on): same first-message protocol as AGENTS.md / .cursor/rules/studio.mdc.
// Best effort: Antigravity also reads GEMINI.md and AGENTS.md from the folder you open, which stay the primary source.
if (targets.includes("agent") && !dry) {
  const src = path.join(studio, ".cursor", "rules", "studio.mdc");
  if (fs.existsSync(src)) {
    const body = fs.readFileSync(src, "utf8").replace(/^---[\s\S]*?---\s*/, "");
    const dst = path.join(base, ".agent", "rules", "shorts-studio.md");
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.writeFileSync(dst, `---\ntrigger: always_on\ndescription: Shorts studio first-message protocol and hard rules\n---\n\n${body}`);
    console.log(`rule    -> ${path.relative(process.cwd(), dst) || dst}`);
  }
}
// Optional live bridge to the Blender window: merges one "blender" server into each agent's PROJECT-level MCP config (never the home folder).
if (args.includes("--blender-mcp")) {
  const entry = { command: "uvx", args: ["mcp-for-blender"] };
  for (const rel of [".cursor/mcp.json", ".mcp.json", ".agents/mcp_config.json", ".gemini/settings.json"]) {
    const f = path.join(base, rel);
    if (dry) { console.log(`would add blender MCP to ${rel}`); continue; }
    let j = {};
    if (fs.existsSync(f)) { try { j = JSON.parse(fs.readFileSync(f, "utf8")); } catch { console.warn(`! ${rel} is not valid JSON, left alone`); continue; } }
    j.mcpServers = Object.assign({}, j.mcpServers, { blender: entry });
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, JSON.stringify(j, null, 2) + "\n");
    console.log(`blender MCP -> ${rel}`);
  }
  console.log("Codex (global, not written): add to ~/.codex/config.toml\n  [mcp_servers.blender]\n  command = \"uvx\"\n  args = [\"mcp-for-blender\"]\nThen once: uvx mcp-for-blender install-addon, enable the add-on in Blender, N panel > Start MCP Server. Needs uv (winget install --id=astral-sh.uv -e). Details: docs/BLENDER.md");
}
console.log(`${changed} file change(s) ${dry ? "pending (dry run)" : "applied"}. Skills mirrored: ${Object.keys(sources).length}`);
