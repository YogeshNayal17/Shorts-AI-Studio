// Health check for a new machine or a new agent/IDE: node tools/doctor.mjs
// Prints OK / WARN / MISSING with a fix hint. Never prints key values, only whether they are set.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { studio, listNiches, loadEnv, HF_CLI } from "./common.mjs";

loadEnv();
const rows = [];
const add = (level, what, hint = "") => rows.push({ level, what, hint });
const sh = (cmd, a) => { const r = spawnSync([cmd, ...a].join(" "), { encoding: "utf8", shell: true }); return r.status === 0 ? (r.stdout || r.stderr || "").split(/\r?\n/)[0].trim() : null; };

const nodeMajor = +process.versions.node.split(".")[0];
add(nodeMajor >= 18 ? "OK" : "MISSING", `Node.js ${process.versions.node}`, "Install Node 18 or newer (nodejs.org).");
const ff = sh("ffmpeg", ["-version"]), fp = sh("ffprobe", ["-version"]);
add(ff && fp ? "OK" : "MISSING", ff ? "ffmpeg + ffprobe" : "ffmpeg / ffprobe", "Install FFmpeg and put it on PATH (winget install Gyan.FFmpeg | brew install ffmpeg | apt install ffmpeg).");
const npx = sh("npx", ["--version"]);
add(npx ? "OK" : "MISSING", `npx ${npx || ""}`.trim(), "Comes with Node.js/npm.");
if (npx && !args().includes("--quick")) {
  const v = spawnSync("node", [HF_CLI, "--version"], { encoding: "utf8" });
  add(v.status === 0 ? "OK" : "WARN", `HyperFrames launcher (${(v.stdout || "").trim() || "failed"})`, "Needs network the first time (npx downloads hyperframes). Set HYPERFRAMES_VERSION to pin another release.");
}
const py = sh("python", ["--version"]) || sh("python3", ["--version"]);
add(py ? "OK" : "WARN", py || "Python 3", "Needed for the Gemini/Kokoro voice scripts and yt-dlp.");
const venvPy = path.join(studio, ".venv-tts", process.platform === "win32" ? "Scripts" : "bin", process.platform === "win32" ? "python.exe" : "python");
add(fs.existsSync(venvPy) ? "OK" : "WARN", "voice virtualenv (.venv-tts)", "python -m venv .venv-tts ; .venv-tts/<Scripts|bin>/pip install google-genai kokoro-onnx soundfile gradio_client  (see README > Voice).");
add(fs.existsSync(path.join(studio, "models", "kokoro-v1.0.onnx")) ? "OK" : "WARN", "Kokoro model (offline voice fallback)", "Optional. Put kokoro-v1.0.onnx + voices-v1.0.bin in models/ (see README).");
const blenderOut = spawnSync(process.execPath, [path.join(studio, "tools", "blender.mjs"), "where"], { encoding: "utf8" });
add(blenderOut.status === 0 ? "OK" : "INFO", blenderOut.status === 0 ? `Blender (${blenderOut.stdout.trim()})` : "Blender not found", "Optional: for restyling glTF characters headlessly on CPU (node tools/blender.mjs). Install Blender or set env BLENDER, or pip install bpy.");
const ytdlp = sh("python", ["-m", "yt_dlp", "--version"]);
add(ytdlp ? "OK" : "WARN", ytdlp ? `yt-dlp ${ytdlp}` : "yt-dlp", "Optional, for topic research without an API key: pip install yt-dlp");
for (const [k, why, lvl] of [["GEMINI_API_KEY", "default narrator (Gemini TTS)", "WARN"], ["YOUTUBE_API_KEY", "outlier research (optional)", "INFO"], ["HF_TOKEN", "raises free HF GPU quota (optional)", "INFO"], ["SFXMINT_API_KEY", "extra SFX downloads (optional)", "INFO"], ["ELEVENLABS_API_KEY", "paid voice (optional)", "INFO"]]) {
  add(process.env[k] ? "OK" : lvl, `${k} ${process.env[k] ? "is set" : "not set"} (${why})`, "Put it in shorts-studio-v1.1/.env.local (copy .env.example). Never paste keys into chat.");
}
const niches = listNiches();
add(niches.length ? "OK" : "WARN", `niches: ${niches.join(", ") || "none"}`, "Create one: node tools/niche.mjs new <name>");
const mirrored = [".agents/skills", ".claude/skills", ".agent/skills"].filter((d) => fs.existsSync(path.join(studio, d, "shorts-pipeline", "SKILL.md")));
add(mirrored.length ? "OK" : "WARN", `skills mirrored for agents: ${mirrored.join(", ") || "none"}`, "Run: node tools/setup-agent.mjs (agents without skill discovery can still read skills/*/SKILL.md by path).");
const cat = JSON.parse(fs.existsSync(path.join(studio, "library", "characters", "catalog.json")) ? fs.readFileSync(path.join(studio, "library", "characters", "catalog.json"), "utf8") : "{\"models\":[]}").models;
add(cat.length ? "OK" : "WARN", `character library: ${cat.length} models in ${new Set(cat.map((m) => m.pack)).size} packs`, "Fetch the CC0 packs: node tools/characters.mjs fetch all  (FBX packs need Blender)");
add(fs.existsSync(path.join(studio, "AGENTS.md")) ? "OK" : "MISSING", "AGENTS.md (the universal agent instructions)");

function args() { return process.argv.slice(2); }
const icon = { OK: "OK     ", WARN: "WARN   ", MISSING: "MISSING", INFO: "info   " };
for (const r of rows) console.log(`${icon[r.level]} ${r.what}${r.level !== "OK" && r.hint ? "\n         -> " + r.hint : ""}`);
const miss = rows.filter((r) => r.level === "MISSING").length;
console.log(miss ? `\n${miss} required item(s) missing.` : "\nRequired tools present.");
process.exitCode = miss ? 2 : 0;
