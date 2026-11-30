// Contact sheets of the character library: every model of a pack in its idle pose with its id, so a character can be cast by name.
//   node tools/characters.mjs gallery [pack ... | all]   -> docs/characters/<pack>-<page>.png and docs/characters/CHARACTERS.md
import fs from "node:fs";
import path from "node:path";
import { studio, run, HF_CLI, readJson } from "./common.mjs";
import { kitBundle, writeCharacterAssets } from "./themes.mjs";

const PER_PAGE = 18;
const tpl = path.join(studio, "template");

export async function renderGallery(packIds) {
  const packs = readJson(path.join(studio, "library", "characters", "packs.json"), {});
  const cat = readJson(path.join(studio, "library", "characters", "catalog.json"), { models: [] }).models;
  const out = path.join(studio, "docs", "characters"), work = path.join(out, "_work");
  fs.mkdirSync(work, { recursive: true });
  const kit = kitBundle("toon3d");
  const html = fs.readFileSync(path.join(tpl, "characters-gallery.html"), "utf8");
  const rows = [];
  for (const id of packIds) {
    const pack = packs[id];
    const models = cat.filter((m) => m.pack === id);
    if (!pack || !models.length) { console.warn(`${id}: no models (node tools/characters.mjs fetch ${id})`); continue; }
    const pages = [];
    for (let i = 0; i < models.length; i += PER_PAGE) pages.push(models.slice(i, i + PER_PAGE));
    for (let p = 0; p < pages.length; p++) {
      const name = `${id}-${p + 1}`, dir = path.join(work, name), assets = path.join(dir, "assets");
      fs.mkdirSync(path.join(assets, "fonts"), { recursive: true });
      for (const f of ["hyperframes.json", "meta.json", "package.json"]) fs.copyFileSync(path.join(tpl, "project", f), path.join(dir, f));
      fs.copyFileSync(path.join(tpl, "vendor", "three.min.js"), path.join(assets, "three.min.js"));
      const tags = writeCharacterAssets("toon3d", assets, [], { models: pages[p].map((m) => m.id), packs: [id] });
      const data = [{ title: `${pack.name} (${id})  page ${p + 1}/${pages.length}`, sub: `${pack.author} | ${pack.licence} | ${pack.source}`, models: pages[p].map((m) => ({ id: m.id, label: m.id.split("/")[1], note: `${m.kind}, ${m.clips.length} clips${m.tags.filter((t) => !["nonhuman"].includes(t)).length ? ", " + m.tags.slice(0, 3).join(" ") : ""}` })) }];
      fs.writeFileSync(path.join(dir, "index.html"), html.replace("<!--HEAD-->", tags).replace("/*KIT*/", kit).split("{{DURATION}}").join("1").replace("{{PAGES}}", JSON.stringify(data)));
      const snap = path.join(dir, "_snap");
      fs.rmSync(snap, { recursive: true, force: true });
      run("node", [HF_CLI, "snapshot", "--at", "0.5", "--no-end", "-o", snap, "--timeout", "170000"], { cwd: dir });
      const f = fs.readdirSync(snap).find((x) => /^frame-\d+-at-.*\.png$/.test(x));
      fs.copyFileSync(path.join(snap, f), path.join(out, name + ".png"));
      console.log(`  ${name}.png (${pages[p].length} models)`);
    }
    rows.push({ id, pack, models, pages: pages.length });
  }
  try { fs.rmSync(work, { recursive: true, force: true }); } catch { console.warn("note: docs/characters/_work is held by a HyperFrames background process; it is git-ignored, delete it later"); }
  // catalogue of everything (all packs, not only the ones rendered now)
  const md = ["# Character library", "", "Every character in a video is a CC0 glTF model from `library/characters/`. Pick one for an asset with `\"model\": \"<pack>/<Model>\"` in the asset spec, or steer the automatic choice with `\"tags\": [\"female\", \"suit\"]`. Pictures: `docs/characters/<pack>-<page>.png` (`node tools/characters.mjs gallery`).", "", "| pack | models | licence | look | author | source |", "|---|---|---|---|---|---|"];
  for (const [id, p] of Object.entries(packs)) { const ms = cat.filter((m) => m.pack === id); md.push(`| \`${id}\` | ${ms.length} | ${p.licence} | ${p.look} | ${p.author} | ${p.source} |`); }
  md.push("");
  for (const [id, p] of Object.entries(packs)) {
    const ms = cat.filter((m) => m.pack === id);
    if (!ms.length) continue;
    md.push(`## ${p.name} (\`${id}\`)`, "", ms.map((m) => `\`${m.id.split("/")[1]}\``).join(", "), "", `Clips (first model): ${ms[0].clips.slice(0, 14).join(", ") || "none (static)"}`, "");
  }
  fs.writeFileSync(path.join(out, "CHARACTERS.md"), md.join("\n"));
  console.log("  docs/characters/CHARACTERS.md");
}
