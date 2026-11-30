// The character library: CC0 glTF characters in library/characters/<pack>/ described by packs.json and catalog.json.
//   node tools/characters.mjs list [--pack id]                 what is in the library (packs, models, kinds, animations)
//   node tools/characters.mjs fetch [pack ... | all] [--force]  download packs and make GLBs (FBX is converted with Blender, CPU only)
//   node tools/characters.mjs scan                             rebuild catalog.json from the GLB files (run after adding models)
//   node tools/characters.mjs add <folder> --pack <id> [--name "..."] [--licence CC0-1.0] [--source url] [--tags a,b] [--look lowpoly] [--height 3.05]
//                                                              register your own GLBs (e.g. exported from Blender) as a pack
//   node tools/characters.mjs gallery [pack ... | all]         render every model (idle pose) with its id -> docs/characters/ (pick a model by id)
//   node tools/characters.mjs clean                            delete the download cache (library/characters/_cache)
// Use a model for a character: set  "model": "<pack>/<Model>"  in the asset spec, or "tags": ["female","suit"] to steer the automatic choice.
import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { studio, readJson, writeJson } from "./common.mjs";
import { findBlender } from "./blender-find.mjs";

export const libDir = path.join(studio, "library", "characters");
const packsFile = path.join(libDir, "packs.json");
const catalogFile = path.join(libDir, "catalog.json");
const cacheDir = path.join(libDir, "_cache");
export const loadPacks = () => { const p = readJson(packsFile, {}); delete p._doc; return p; };
export const loadCatalog = () => readJson(catalogFile, { models: [] });

const posix = (p) => p.split(path.sep).join("/");
function walk(dir, out = []) { if (!fs.existsSync(dir)) return out; for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const f = path.join(dir, e.name); e.isDirectory() ? walk(f, out) : out.push(f); } return out; }
async function download(url, dest) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return dest;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 shorts-studio" }, redirect: "follow" });
  if (!r.ok) throw new Error(`download failed (${r.status}): ${url}`);
  fs.writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
  return dest;
}
function unzip(zip, dest) {
  fs.mkdirSync(dest, { recursive: true });
  let r = spawnSync("tar", ["-xf", zip, "-C", dest], { encoding: "utf8" }); // bsdtar reads zip on Windows 10+, macOS, most Linux
  if (r.status !== 0) r = spawnSync("unzip", ["-q", "-o", zip, "-d", dest], { encoding: "utf8" });
  if (r.status !== 0) throw new Error("cannot unzip " + zip + " (need tar or unzip on PATH)");
}
const matchAll = (files, root, regexes) => files.filter((f) => regexes.some((re) => new RegExp(re, "i").test(posix(path.relative(root, f)))));

/** run Blender convert.py jobs, `jobs` at a time */
function blenderConvert(tasks, jobs = 3) {
  const bl = findBlender();
  if (!bl) throw new Error("Blender not found (needed to convert FBX). Set env BLENDER or install it: https://www.blender.org");
  const script = path.join(studio, "tools", "blender", "convert.py");
  let i = 0, done = 0, failed = [];
  return new Promise((resolve) => {
    const next = () => {
      if (i >= tasks.length) { if (done + failed.length === tasks.length) resolve(failed); return; }
      const t = tasks[i++];
      fs.mkdirSync(path.dirname(t.out), { recursive: true });
      const args = ["--background", "--factory-startup", "--python", script, "--", t.input, t.out, ...(t.anims || []).flatMap((a) => ["--anim", a]), ...(t.skin ? ["--skin", t.skin] : []), ...(t.textures ? ["--textures", t.textures] : [])];
      const p = spawn(bl, args, { stdio: ["ignore", "pipe", "pipe"] });
      let log = "";
      p.stdout.on("data", (d) => (log += d)); p.stderr.on("data", (d) => (log += d));
      p.on("close", (code) => {
        if (code === 0 && fs.existsSync(t.out)) { done++; console.log(`  converted ${path.basename(t.out)} (${done + failed.length}/${tasks.length})`); } else { failed.push(t.out); console.warn(`  FAILED ${path.basename(t.out)}: ${log.split("\n").filter((l) => /Error|error/.test(l)).slice(-2).join(" | ")}`); }
        next();
      });
    };
    for (let k = 0; k < Math.min(jobs, tasks.length); k++) next();
    if (!tasks.length) resolve([]);
  });
}

async function fetchPack(id, pack, force) {
  const dest = path.join(libDir, id);
  if (!force && fs.existsSync(dest) && walk(dest).some((f) => f.endsWith(".glb"))) { console.log(`${id}: already present (use --force to refetch)`); return; }
  fs.mkdirSync(dest, { recursive: true });
  const f = pack.fetch;
  console.log(`${id}: ${pack.name} by ${pack.author} (${pack.licence})`);
  const copyLicence = (root, regexes) => { const m = matchAll(walk(root), root, regexes || [])[0]; if (m) fs.copyFileSync(m, path.join(dest, "LICENSE.txt")); };
  if (f.type === "urls") {
    for (const file of f.files) fs.writeFileSync(path.join(dest, path.basename(file)), fs.readFileSync(await download(f.base + file, path.join(cacheDir, id, path.basename(file)))));
    if (f.licence) { try { fs.writeFileSync(path.join(dest, "LICENSE.txt"), fs.readFileSync(await download(f.base + f.licence, path.join(cacheDir, id, "LICENSE")))); } catch { /* licence file optional */ } }
  } else if (f.type === "zip" || f.type === "fbx") {
    const zip = await download(f.url || f.zip, path.join(cacheDir, id + ".zip"));
    const ex = path.join(cacheDir, id);
    unzip(zip, ex);
    const files = walk(ex);
    if (f.type === "zip") {
      for (const m of matchAll(files, ex, f.include)) fs.copyFileSync(m, path.join(dest, path.basename(m)));
      const tx = matchAll(files, ex, f.textures || []);
      if (tx.length) { fs.mkdirSync(path.join(dest, "Textures"), { recursive: true }); tx.forEach((m) => fs.copyFileSync(m, path.join(dest, "Textures", path.basename(m)))); }
      copyLicence(ex, f.licence);
    } else {
      const fbx = matchAll(files, ex, f.include);
      if (!fbx.length) throw new Error(id + ": no FBX matched");
      const failed = await blenderConvert(fbx.map((m) => ({ input: m, out: path.join(dest, path.basename(m, path.extname(m)) + ".glb"), textures: ex })), 3); // the whole extracted pack: textures often sit in a sibling Textures/ folder
      if (failed.length) console.warn(`  ${failed.length} model(s) failed in ${id}`);
      fs.writeFileSync(path.join(dest, "LICENSE.txt"), `${pack.name} by ${pack.author}\nLicence: CC0 1.0 Universal (public domain), https://creativecommons.org/publicdomain/zero/1.0/\nSource: ${pack.source}\nConverted from FBX to GLB with Blender (tools/blender/convert.py).\n`);
    }
  } else if (f.type === "fbx-anims") {
    const tasks = [];
    for (let z = 0; z < f.zips.length; z++) {
      const zip = await download(f.zips[z], path.join(cacheDir, `${id}-${z + 1}.zip`));
      const ex = path.join(cacheDir, `${id}-${z + 1}`);
      unzip(zip, ex);
      const files = walk(ex), model = matchAll(files, ex, [f.model])[0], anims = matchAll(files, ex, [f.anims]), skins = matchAll(files, ex, [f.skins]).filter((s) => !/Source/.test(s));
      if (z === 0) copyLicence(ex, f.licence);
      for (const s of skins) tasks.push({ input: model, anims, skin: s, out: path.join(dest, `s${z + 1}-${path.basename(s, ".png")}.glb`), textures: path.dirname(s) });
    }
    const failed = await blenderConvert(tasks, 3);
    if (failed.length) console.warn(`  ${failed.length} model(s) failed in ${id}`);
  } else throw new Error(`${id}: unknown fetch type ${f.type}`);
  console.log(`${id}: ${walk(dest).filter((x) => x.endsWith(".glb")).length} model(s)`);
}

/** read the JSON chunk of a GLB */
export function readGlb(file) {
  const b = fs.readFileSync(file);
  if (b.toString("utf8", 0, 4) !== "glTF") throw new Error("not a GLB: " + file);
  return JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12)));
}
const clipName = (n) => String(n).split("|").pop();

function scan() {
  const packs = loadPacks(), models = [];
  for (const [id, pack] of Object.entries(packs)) {
    const dir = path.join(libDir, id);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter((x) => x.toLowerCase().endsWith(".glb")).sort()) {
      const base = path.basename(f, ".glb");
      let j; try { j = readGlb(path.join(dir, f)); } catch (e) { console.warn("skip", id + "/" + f, e.message); continue; }
      const skins = (j.skins || []).length, clips = (j.animations || []).map((a) => clipName(a.name));
      let tris = 0, min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9];
      for (const m of j.meshes || []) for (const p of m.primitives) {
        const pos = j.accessors[p.attributes.POSITION];
        if (p.indices != null) tris += Math.round(j.accessors[p.indices].count / 3); else tris += Math.round(pos.count / 3);
        if (pos.min && pos.max) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], pos.min[k]); max[k] = Math.max(max[k], pos.max[k]); }
      }
      const ext = (j.images || []).filter((im) => im.uri && !im.uri.startsWith("data:")).map((im) => im.uri);
      const tags = new Set([pack.look].filter(Boolean));
      for (const [re, t] of pack.modelTags || []) if (new RegExp(re, "i").test(base)) t.forEach((x) => tags.add(x));
      models.push({ id: `${id}/${base}`, pack: id, file: `${id}/${f}`, kind: skins ? "skinned" : clips.length ? "rigid" : "static", clips, tris, size: +(max[1] - min[1]).toFixed(2), tags: [...tags], externalTextures: ext, bytes: fs.statSync(path.join(dir, f)).size });
    }
  }
  writeJson(catalogFile, { generated: new Date().toISOString().slice(0, 10), models });
  return models;
}

const [cmd = "list", ...rest] = process.argv.slice(2);
const flag = (n, d) => (rest.includes("--" + n) ? rest[rest.indexOf("--" + n) + 1] : d);
const positional = rest.filter((a, i) => !a.startsWith("--") && !(rest[i - 1] || "").startsWith("--"));

if (import.meta.url === new URL(process.argv[1], "file://").href || process.argv[1]?.endsWith("characters.mjs")) {
  if (cmd === "list") {
    const cat = loadCatalog(), only = flag("pack");
    const packs = loadPacks();
    for (const [id, p] of Object.entries(packs)) {
      if (only && only !== id) continue;
      const ms = cat.models.filter((m) => m.pack === id);
      console.log(`${id.padEnd(26)} ${String(ms.length).padStart(3)} models  ${p.licence.padEnd(8)} ${p.look.padEnd(8)} ${p.name} (${p.author})${ms.length ? "" : "   <- not fetched: node tools/characters.mjs fetch " + id}`);
      if (only) ms.forEach((m) => console.log(`   ${m.id.padEnd(44)} ${m.kind.padEnd(8)} ${String(m.clips.length).padStart(3)} clips ${String(m.tris).padStart(6)} tris  ${m.tags.join(",")}`));
    }
    console.log(`\n${cat.models.length} models in ${new Set(cat.models.map((m) => m.pack)).size} packs. Details: node tools/characters.mjs list --pack <id>`);
  } else if (cmd === "fetch") {
    const packs = loadPacks(), ids = !positional.length || positional.includes("all") ? Object.keys(packs) : positional;
    for (const id of ids) { if (!packs[id]) throw new Error(`unknown pack ${id}. Packs: ${Object.keys(packs).join(", ")}`); await fetchPack(id, packs[id], rest.includes("--force")); }
    const m = scan();
    console.log(`catalog: ${m.length} models`);
  } else if (cmd === "scan") {
    const m = scan();
    console.log(`catalog.json: ${m.length} models in ${new Set(m.map((x) => x.pack)).size} packs`);
  } else if (cmd === "add") {
    const src = positional[0], id = flag("pack");
    if (!src || !id) throw new Error('usage: add <folder> --pack <id> [--name "..."] [--licence CC0-1.0] [--source url] [--tags a,b] [--look lowpoly] [--height 3.05]');
    const files = walk(path.resolve(src)).filter((f) => /\.glb$/i.test(f));
    if (!files.length) throw new Error("no .glb files in " + src);
    const dest = path.join(libDir, id);
    fs.mkdirSync(dest, { recursive: true });
    files.forEach((f) => fs.copyFileSync(f, path.join(dest, path.basename(f))));
    const raw = readJson(packsFile, {});
    raw[id] = raw[id] || { name: flag("name", id), author: flag("author", "me"), licence: flag("licence", "CC0-1.0"), source: flag("source", ""), look: flag("look", "custom"), height: +flag("height", 3.05), fetch: { type: "local" }, modelTags: [[".*", flag("tags", "custom").split(",")]] };
    writeJson(packsFile, raw);
    scan();
    console.log(`added ${files.length} model(s) to pack "${id}". Check the licence is recorded (packs.json) and add a row to library/SOURCES.md.`);
  } else if (cmd === "clean") {
    fs.rmSync(cacheDir, { recursive: true, force: true });
    console.log("download cache removed");
  } else if (cmd === "gallery") {
    const { renderGallery } = await import("./characters-gallery.mjs");
    await renderGallery(positional.includes("all") || !positional.length ? Object.keys(loadPacks()) : positional);
  } else throw new Error("usage: characters.mjs list | fetch [pack|all] | scan | add <folder> --pack <id> | gallery [pack|all] | clean");
}
