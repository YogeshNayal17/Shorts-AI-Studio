// Render the asset approval sheet: every asset an episode uses (or --ids) from 4 angles, with name, notes and APPROVED/PENDING status.
//   node tools/assets-sheet.mjs <slug> [--ids krishna,chariot-gold] [--all]   (default: only assets still pending)
// Output: episodes/<slug>/4-assets/sheet/sheets/<id>.png (1920x1080 each), overview.png, SHEET.md.  Show these to the user BEFORE building the video.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { studio, epPaths, readJson, run, HF_CLI, loadNiche } from "./common.mjs";
import { loadAssets } from "./assets-lib.mjs";
import { kitBundle, is3dTheme, writeCharacterAssets } from "./themes.mjs";
import { npcLook } from "./assets-lib.mjs";

const args = process.argv.slice(2);
const slug = args[0];
if (!slug) throw new Error("usage: node tools/assets-sheet.mjs <slug> [--ids a,b] [--all]");
const opt = (n, d) => (args.includes("--" + n) ? args[args.indexOf("--" + n) + 1] : d);
const E = epPaths(slug, { create: true });
const lib = loadAssets();
const ep = readJson(E.episode, {});

// which assets: --ids, else everything the episode references (assets.json cast list, hero, shots.json refs)
let ids = opt("ids") ? opt("ids").split(",") : null;
if (!ids) {
  const cast = readJson(E.cast, null);
  const set = new Set(cast?.cast || []);
  if (ep.hero) set.add(ep.hero);
  for (const s of readJson(E.shots, [])) for (const p of s.props || []) if (p.ref) set.add(p.ref);
  ids = [...set];
}
if (!ids.length) throw new Error("no assets found for this episode: list them in episodes/<slug>/assets.json { cast: [...] } or reference them in shots.json");
const missing = ids.filter((i) => !lib[i]);
if (missing.length) throw new Error("not in library/assets/: " + missing.join(", "));
let list = ids.map((i) => lib[i]);
if (!args.includes("--all") && !opt("ids")) { const p = list.filter((a) => a.status !== "approved"); if (p.length) list = p; }

const out = E.sheet;
fs.mkdirSync(path.join(out, "assets"), { recursive: true });
for (const f of ["hyperframes.json", "meta.json", "package.json"]) if (!fs.existsSync(path.join(out, f))) fs.copyFileSync(path.join(studio, "template", "project", f), path.join(out, f));
fs.copyFileSync(path.join(studio, "template", "vendor", "three.min.js"), path.join(out, "assets", "three.min.js"));
const theme = readJson(E.episode, {}).theme || loadNiche().visual?.theme || "toon3d";
const themeId = is3dTheme(theme) ? theme : "toon3d";
const kit = kitBundle(themeId); // the approval sheet renders assets in the episode's chosen theme (see docs/themes)
// characters are cast to library models by the theme's packs (or the asset's own "model"); only those models are embedded
const looks = list.filter((a) => a.spec.type === "npc").map((a) => npcLook(a.spec));
const glbHead = writeCharacterAssets(themeId, path.join(out, "assets"), looks, { packs: ep.characterPacks });
const look = { ...(loadNiche().visual?.look || {}), ...(ep.look || {}) };
const duration = list.length;
const html = fs.readFileSync(path.join(studio, "template", "assets-sheet.html"), "utf8")
  .replace("<!--HEAD-->", () => glbHead)
  .replace("/*KIT*/", () => `window.LOOK = ${JSON.stringify(look)};\n` + kit)
  .split("{{DURATION}}").join(String(duration))
  .replace("{{ASSETS}}", () => JSON.stringify(list.map((a) => ({ id: a.id, name: a.name, kind: a.kind, status: a.status || "pending", notes: a.notes || "", spec: a.spec }))));
fs.writeFileSync(path.join(out, "index.html"), html);

const tmp = path.join(out, "_snap");
fs.rmSync(tmp, { recursive: true, force: true });
const at = list.map((_, i) => (i + 0.5).toFixed(2)).join(",");
run("node", [HF_CLI, "snapshot", "--at", at, "--no-end", "-o", tmp], { cwd: out });
const sheets = path.join(out, "sheets");
fs.rmSync(sheets, { recursive: true, force: true });
fs.mkdirSync(sheets, { recursive: true });
const frames = fs.readdirSync(tmp).filter((f) => /^frame-\d+-at-.*\.png$/.test(f)).sort();
list.forEach((a, i) => fs.copyFileSync(path.join(tmp, frames[i]), path.join(sheets, a.id + ".png")));
fs.rmSync(tmp, { recursive: true, force: true });
// overview: 2 columns
const cols = 2;
const rows = Math.ceil(list.length / cols);
const inputs = list.flatMap((a) => ["-i", path.join(sheets, a.id + ".png")]);
const filt = list.map((_, i) => `[${i}]scale=960:-1[s${i}]`).join(";") + ";" + list.map((_, i) => `[s${i}]`).join("") + `xstack=inputs=${list.length}:layout=${list.map((_, i) => `${(i % cols) * 960}_${Math.floor(i / cols) * 540}`).join("|")}[o]`;
if (list.length === 1) fs.copyFileSync(path.join(sheets, list[0].id + ".png"), path.join(out, "overview.png"));
else {
  const r = spawnSync("ffmpeg", ["-y", "-v", "error", ...inputs, "-filter_complex", filt, "-map", "[o]", path.join(out, "overview.png")], { encoding: "utf8" });
  if (r.status !== 0) console.warn("overview failed: " + r.stderr.slice(0, 200));
}
fs.writeFileSync(path.join(out, "SHEET.md"), `# Asset sheet: ${slug}\n\n| id | name | kind | status | notes |\n|---|---|---|---|---|\n${list.map((a) => `| ${a.id} | ${a.name} | ${a.kind} | ${a.status} | ${(a.notes || "").replace(/\|/g, "/")} |`).join("\n")}\n\nImages: sheets/<id>.png (four angles each), overview.png.\nApprove: \`node tools/assets-approve.mjs ${slug}\` (all) or \`--ids a,b\`. Change: edit library/assets/<id>.json (spec), re-run this tool with --ids.\n`);
console.log(`theme: ${theme}`);
console.log(`asset sheet: ${list.length} asset(s) -> ${E.niche}/episodes/${slug}/4-assets/sheet/\n` + list.map((a) => `  ${a.status.padEnd(8)} ${a.id}  ->  4-assets/sheet/sheets/${a.id}.png`).join("\n") + `\n  overview: 4-assets/sheet/overview.png`);
