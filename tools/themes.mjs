// Theme registry: which visual themes exist and how to assemble one for a page (the video, asset sheets, thumbnails, previews).
//   3D styles (template/styles/catalog.json) share ONE engine: template/themes/toon3d/{kit.js,theme.js} plus a style layer
//   template/styles/_base.js + template/styles/<id>/{style.js,style.css}.
//   Characters are never built from code: every character is a glTF model from library/characters (see tools/characters.mjs). A style names the
//   packs it draws from (glb: { packs: [...] }); template/characters/pick.js decides which model a character gets; only the models a page
//   actually uses are copied into the page's assets/characters/ and fetched as plain .glb files (embedding them as JS strings stalls HyperFrames).
import fs from "node:fs";
import path from "node:path";
import { studio, readJson } from "./common.mjs";

const tpl = path.join(studio, "template");
const stylesDir = path.join(tpl, "styles");
const charLib = path.join(studio, "library", "characters");
const read = (...p) => fs.readFileSync(path.join(...p), "utf8");

export const catalog = () => readJson(path.join(stylesDir, "catalog.json"), []);
export const themeIds = () => catalog().map((c) => c.id);
export const is3dTheme = (id) => themeIds().includes(id);

// ---------------------------------------------------------------- casting (same code as the page)
const sandbox = {};
new Function("window", read(tpl, "characters", "pick.js"))(sandbox);
export const CHARPICK = sandbox.CHARPICK;
const charCatalog = () => readJson(path.join(charLib, "catalog.json"), { models: [] }).models;
const packMeta = () => { const p = readJson(path.join(charLib, "packs.json"), {}); delete p._doc; return p; };

/** the packs a theme draws characters from (style.js `glb: { packs: [...] }`), or opts.packs (episode.json "characterPacks") */
export function themePacks(id, opts = {}) {
  if (opts.packs && opts.packs.length) return opts.packs;
  const f = path.join(stylesDir, id, "style.js");
  const m = fs.existsSync(f) ? read(f).match(/glb:\s*\{\s*packs:\s*\[([^\]]*)\]/) : null;
  return m ? [...m[1].matchAll(/"([\w-]+)"/g)].map((x) => x[1]) : [];
}
export function castingPool(id, opts = {}) {
  const packs = themePacks(id, opts);
  return charCatalog().filter((m) => packs.includes(m.pack));
}
/** which model a character look gets in a theme (null if no pack has models: run `node tools/characters.mjs fetch`) */
export function castModel(id, look, opts = {}) {
  return CHARPICK.pick(look, castingPool(id, opts), charCatalog());
}

/** what a page needs for its characters: { files: { "glb-data.js": pool + meta }, copies: [[source file, path under assets/characters]] }.
 *  Only the models the `looks` (and opts.models ids) are cast to are copied, with their textures. The page fetches them as plain assets. */
export function characterAssets(id, looks = [], opts = {}) {
  const all = charCatalog(), pool = castingPool(id, opts), packs = packMeta();
  const used = new Map();
  for (const look of looks) { const m = CHARPICK.pick(look, pool, all); if (m) used.set(m.id, m); }
  for (const mid of opts.models || []) { const m = all.find((x) => x.id === mid); if (m) used.set(m.id, m); }
  const extra = [...used.values()].filter((m) => !pool.some((p) => p.id === m.id));
  const meta = {};
  for (const m of [...pool, ...extra]) meta[m.pack] = { height: packs[m.pack]?.height, hideGear: !!packs[m.pack]?.hideGear, armDrop: packs[m.pack]?.armDrop || 0 };
  const slim = (m) => ({ id: m.id, pack: m.pack, file: m.file, kind: m.kind, tags: m.tags });
  const files = { "glb-data.js": `window.GLB_POOL = ${JSON.stringify(pool.map(slim))};\nwindow.GLB_EXTRA = ${JSON.stringify(extra.map(slim))};\nwindow.GLB_PACKS = ${JSON.stringify(meta)};\n` };
  const copies = [];
  for (const m of used.values()) {
    copies.push([path.join(charLib, m.file), m.file]);
    for (const uri of m.externalTextures || []) {
      const tex = path.join(charLib, m.pack, uri);
      if (fs.existsSync(tex)) copies.push([tex, `${m.pack}/${uri}`]);
      else console.warn(`! texture ${uri} of ${m.id} not found in library/characters/${m.pack}`);
    }
  }
  return { files, copies };
}
export const GLB_HEAD = '<script src="assets/glb-data.js"></script>';
/** write the pool script and the model files into a project's assets folder; returns the <script> tag for the page head */
export function writeCharacterAssets(id, assetsDir, looks = [], opts = {}) {
  const { files, copies } = characterAssets(id, looks, opts);
  fs.mkdirSync(assetsDir, { recursive: true });
  fs.rmSync(path.join(assetsDir, "characters"), { recursive: true, force: true }); // drop models an earlier build copied
  for (const f of fs.readdirSync(assetsDir)) if (/^glb-.*\.js$/.test(f)) fs.rmSync(path.join(assetsDir, f));
  for (const [f, c] of Object.entries(files)) fs.writeFileSync(path.join(assetsDir, f), c);
  for (const [src, rel] of copies) { const dst = path.join(assetsDir, "characters", rel); fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); }
  return GLB_HEAD;
}
/** everything the page needs for the 3D engine, in load order: style base, the style, its selection, casting + glTF loader + adapter, then the kit */
export function kitBundle(id = "toon3d") {
  const sf = path.join(stylesDir, id, "style.js");
  const style = fs.existsSync(sf) ? read(sf) + "\n" : "";
  return read(stylesDir, "_base.js") + "\n" + style + `STYLES.select(${JSON.stringify(id)});\n` + read(tpl, "characters", "pick.js") + "\n" + read(tpl, "vendor", "gltf-loader.min.js") + "\n" + read(tpl, "characters", "glb-chars.js") + "\n" + read(tpl, "themes", "toon3d", "kit.js") + "\n";
}

/** pieces for template/base.html. `looks` = every character look the page will build (hero + npc props); head has the data script tags. */
export function themeBundle(id, looks = [], opts = {}) {
  if (is3dTheme(id)) {
    const base = path.join(tpl, "themes", "toon3d");
    const extra = id !== "toon3d" && fs.existsSync(path.join(stylesDir, id, "style.css")) ? "\n" + read(stylesDir, id, "style.css") : "";
    return {
      is3d: true,
      css: read(base, "style.css") + extra,
      head: (fs.existsSync(path.join(base, "head.html")) ? read(base, "head.html") : "") + GLB_HEAD,
      symbols: read(base, "symbols.html"),
      world: read(base, "world.html"),
      js: kitBundle(id) + read(base, "theme.js"),
    };
  }
  const dir = path.join(tpl, "themes", id);
  if (!fs.existsSync(dir)) throw new Error(`Unknown theme "${id}". Themes: ${themeIds().join(", ")}`);
  return { is3d: false, css: read(dir, "style.css"), head: fs.existsSync(path.join(dir, "head.html")) ? read(dir, "head.html") : "", symbols: read(dir, "symbols.html"), world: read(dir, "world.html"), js: read(dir, "theme.js") };
}
