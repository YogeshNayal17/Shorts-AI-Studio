#!/usr/bin/env node
// Portable HyperFrames launcher: runs `npx --yes hyperframes@<pinned version> <args>` from any agent or IDE.
// (Replaces the Cursor/Codex plugin-cache launcher, so nothing depends on a particular editor.)
//   node tools/hf-cli.mjs render --output x.mp4        run from inside the HyperFrames project folder
// Env: HYPERFRAMES_VERSION (default below), HF_NPX (explicit npx-cli.js path if auto-detection fails).
// Needs Node.js with npm, and network access the first time (npx caches the package afterwards).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const VERSION = process.env.HYPERFRAMES_VERSION || "0.9.78";
const cwd = process.cwd();
const cliArgs = ["--yes", `hyperframes@${VERSION}`, ...process.argv.slice(2)];
// npm reads its package, bin links and .npmrc from the folder it starts in, so npx starts in the home folder and
// HyperFrames moves into the project (HYPERFRAMES_PLUGIN_CWD) before running the command.
const env = { ...process.env, HYPERFRAMES_PLUGIN_CWD: cwd, HYPERFRAMES_SKIP_SKILLS: "1", HYPERFRAMES_NO_UPDATE_CHECK: "1" }; // our skills are managed by this studio, not by the HyperFrames installer

let command = "npx", args = cliArgs;
if (process.platform === "win32") {
  const cand = [process.env.HF_NPX, process.env.npm_execpath && path.join(path.dirname(process.env.npm_execpath), "npx-cli.js"), path.join(path.dirname(process.execPath), "node_modules", "npm", "bin", "npx-cli.js")].filter(Boolean);
  const npx = cand.find((f) => fs.existsSync(f));
  if (!npx) { console.error("Cannot find npx-cli.js. Install Node.js with npm, or set HF_NPX to its path."); process.exit(1); }
  command = process.execPath; args = [npx, ...cliArgs];
}
const r = spawnSync(command, args, { cwd: os.homedir(), env, stdio: "inherit", windowsHide: true });
if (r.error) { console.error(r.error.message); process.exit(1); }
process.exit(r.status ?? 1);
