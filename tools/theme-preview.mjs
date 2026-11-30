// Render the SAME sample scene (environment, two characters, props, headline, captions) in each visual theme, so you can pick a theme
// before any video is made. Uses the real engine (template/themes/toon3d + template/styles/<id>), so what you see is what you get.
//   node tools/theme-preview.mjs                 all themes -> docs/themes/<id>.png (1080x1920), overview.png, THEMES.md
//   node tools/theme-preview.mjs minecraft anime only these (overview still lists every theme that has a PNG)
//   options: --at 2.6 (seconds into the sample)   --no-sheet (skip overview/THEMES.md)
import fs from "node:fs";
import path from "node:path";
import { studio, run, HF_CLI, readJson } from "./common.mjs";
import { catalog, themeBundle, writeCharacterAssets } from "./themes.mjs";
import { npcLook } from "./assets-lib.mjs";

const args = process.argv.slice(2);
const flag = (n, d) => (args.includes("--" + n) ? args[args.indexOf("--" + n) + 1] : d);
const demo = readJson(path.join(studio, "template", "theme-demo.json"));
const at = +flag("at", demo.at);
const all = catalog();
const ids = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--at");
const keep = args.includes("--keep"); // keep the scratch projects (docs/themes/_work) for debugging
const todo = ids.length ? ids.map((id) => all.find((c) => c.id === id) || (() => { throw new Error(`unknown theme "${id}". Themes: ${all.map((c) => c.id).join(", ")}`); })()) : all;
const out = path.join(studio, "docs", "themes");
const work = path.join(out, "_work");
fs.mkdirSync(work, { recursive: true });

const tpl = path.join(studio, "template");
const base = fs.readFileSync(path.join(tpl, "base.html"), "utf8");

function project(id) {
  const dir = path.join(work, id), assets = path.join(dir, "assets");
  fs.mkdirSync(path.join(assets, "fonts"), { recursive: true });
  for (const f of fs.readdirSync(path.join(tpl, "fonts"))) fs.copyFileSync(path.join(tpl, "fonts", f), path.join(assets, "fonts", f));
  for (const f of ["hyperframes.json", "meta.json", "package.json"]) fs.copyFileSync(path.join(tpl, "project", f), path.join(dir, f));
  fs.copyFileSync(path.join(tpl, "vendor", "three.min.js"), path.join(assets, "three.min.js"));
  // the sample scene casts a hero and a king-like npc from the theme's character packs
  const looks = [demo.hero, ...demo.shots.flatMap((s) => (s.props || []).filter((p) => p.type === "npc").map(npcLook))];
  const TB = themeBundle(id, looks), D = demo.duration;
  writeCharacterAssets(id, assets, looks);
  const shots = demo.shots.map((s, i) => ({ ...s, t1: demo.duration, i }));
  const scenes = shots.map((s, i) => `<div id="sh${i + 1}" class="shot clip" data-start="${s.t0}" data-duration="${D}" data-track-index="1" data-cam="${s.cam || "push"}"></div>`).join("\n");
  const art = `T(${JSON.stringify(demo.headline)}, 0.2, ${D - 0.2}, 150, "gold", 170);\n`;
  const html = base
    .replace("/*STYLE*/", () => TB.css).replace("<!--HEAD-->", () => TB.head).replace("<!--SYMBOLS-->", () => TB.symbols).replace("<!--WORLD-->", () => TB.world)
    .replace("/*THEMEJS*/", () => TB.js).replace("<!--SCENES-->", scenes).replace("<!--AUDIO-->", "").replace("/*ENGINE*/", () => fs.readFileSync(path.join(tpl, "engine.js"), "utf8")).replace("/*ART*/", () => art)
    .split("{{DURATION}}").join(String(D)).replace("{{WORDS}}", () => JSON.stringify(demo.words)).replace("{{SHOTS}}", () => JSON.stringify(shots))
    .replace("{{HERO_LOOK}}", () => JSON.stringify(demo.hero)).replace("{{LOOK}}", () => JSON.stringify({}));
  fs.writeFileSync(path.join(dir, "index.html"), html);
  return dir;
}

for (const c of todo) {
  const dir = project(c.id), snap = path.join(dir, "_snap");
  fs.rmSync(snap, { recursive: true, force: true });
  run("node", [HF_CLI, "snapshot", "--at", String(at), "--no-end", "-o", snap], { cwd: dir });
  const f = fs.readdirSync(snap).find((x) => /^frame-\d+-at-.*\.png$/.test(x));
  if (!f) throw new Error("no snapshot for " + c.id);
  fs.copyFileSync(path.join(snap, f), path.join(out, c.id + ".png"));
  fs.rmSync(snap, { recursive: true, force: true });
  console.log(`  ${c.id.padEnd(11)} -> docs/themes/${c.id}.png`);
}

if (!args.includes("--no-sheet")) {
  const have = all.filter((c) => fs.existsSync(path.join(out, c.id + ".png")));
  const dir = path.join(work, "sheet"), assets = path.join(dir, "assets");
  fs.mkdirSync(assets, { recursive: true });
  for (const f of ["hyperframes.json", "meta.json", "package.json"]) fs.copyFileSync(path.join(tpl, "project", f), path.join(dir, f));
  const cols = 6;
  const tiles = have.map((c, i) => {
    fs.copyFileSync(path.join(out, c.id + ".png"), path.join(assets, c.id + ".png"));
    const x = 20 + (i % cols) * 320, y = 100 + Math.floor(i / cols) * 640;
    return `        <div class="tile" style="left:${x}px;top:${y}px"><img src="assets/${c.id}.png" /><div class="id">${c.id}</div><div class="nm">${c.name}</div></div>`;
  }).join("\n");
  fs.writeFileSync(path.join(dir, "index.html"), fs.readFileSync(path.join(tpl, "themes-sheet.html"), "utf8").replace("<!--TILES-->", tiles));
  const snap = path.join(dir, "_snap");
  fs.rmSync(snap, { recursive: true, force: true });
  run("node", [HF_CLI, "snapshot", "--at", "0.5", "--no-end", "-o", snap], { cwd: dir });
  const f = fs.readdirSync(snap).find((x) => /^frame-\d+-at-.*\.png$/.test(x));
  fs.copyFileSync(path.join(snap, f), path.join(out, "overview.png"));
  fs.rmSync(snap, { recursive: true, force: true });
  const md = `# Visual themes\n\nPick one before the assets stage: the characters you approve are drawn in the chosen theme. The sample scene is rendered by the real engine, so a video looks like this.\n\n![overview](overview.png)\n\n| id | name | look | characters | best for | caption font |\n|---|---|---|---|---|---|\n${all.map((c) => `| \`${c.id}\` | ${c.name} | ${c.blurb} | ${c.characters || ""} | ${c.bestFor} | ${c.font} |`).join("\n")}\n\n## Choosing\n- Per channel: \`<niche>/niche.json > visual.theme\` (\`"theme": "minecraft"\`).\n- Per episode: \`episode.json > theme\`.\n- Change the theme BEFORE \`node tools/assets-sheet.mjs <slug>\`; asset sheets render in the chosen theme. Re-run the sheet and re-approve if you switch later.\n- Regenerate these previews: \`node tools/theme-preview.mjs\` (one theme: \`node tools/theme-preview.mjs anime\`).\n\n## Characters
Every character is a CC0 glTF model from \`library/characters/\` (13 packs, 145 models: Kenney, KayKit, Quaternius, Vuena). Nothing is built from code. A theme only chooses which packs it draws from (\`template/styles/<id>/style.js > glb.packs\`); the model for each character is picked by its tags, or named explicitly.
- See what exists: \`docs/characters/CHARACTERS.md\` and the pictures \`docs/characters/<pack>-<page>.png\` (\`node tools/characters.mjs gallery\`).
- Choose a model: in the asset spec set \`"model": "<pack>/<Model>"\` (e.g. \`"quaternius-ultimate/Wizard"\`), or steer the automatic pick with \`"tags": ["female", "suit"]\`. Models bring their own costume, so crowns, beards and weapons in an asset spec are not drawn; animals, monsters, robots and skeletons are only cast when a tag asks for them.
- The packs are mostly Western-fantasy or generic: right for generic, fantasy and modern channels, a poor fit for culturally specific costume. Cast by explicit model and check the asset sheet.
- Make or import your own with Blender (CPU only, any agent): \`docs/BLENDER.md\`.
- Thumbnails use the same cast model as the video.

## Add a theme\nCopy \`template/styles/<existing>/\` to a new id, edit \`style.js\` (materials, light, sky, stage, post-process) and \`style.css\` (headline and captions), add a row to \`template/styles/catalog.json\`, run the preview.\n`;
  fs.writeFileSync(path.join(out, "THEMES.md"), md);
  console.log("  overview    -> docs/themes/overview.png\n  catalog     -> docs/themes/THEMES.md");
}
if (!keep) { try { fs.rmSync(work, { recursive: true, force: true }); } catch { console.warn("note: docs/themes/_work is held by a HyperFrames background process; it is git-ignored, delete it later"); } } // scratch HyperFrames projects
