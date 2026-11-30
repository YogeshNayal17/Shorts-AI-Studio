// Eye-catching thumbnails rendered from the REAL 3D assets (no cropped video frames):
//   variant "face"   : giant exaggerated face on a sunburst, huge outlined headline, optional pill
//   variant "scene"  : wide scene (chariot + horses + hero) with a ringed gap and a big red arrow
//   variant "versus" : two characters / two moods side by side with VS and two labels
//   node tools/thumbnail3d.mjs <slug>          reads PUBLISH.json > thumb3d, writes thumbnail-{a,b,c}.png (1080x1920) and -wide.png (1280x720)
// thumb3d: { hero: "<asset id>", chariot?: "<asset id>", horses?: ["<id>", ...], palette?: {a,b}, variants: [ {layout, text, sub, left, right, mood, moodL, moodR, span, shift, turn, exaggerate, textColor} ] }
// Rules: <= 3 words of headline, one face or one scene, extreme expression, 2-3 colours, arrow/ring only where it explains the hook.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { studio, epPaths, readJson, run, HF_CLI, loadNiche } from "./common.mjs";
import { loadAssets } from "./assets-lib.mjs";
import { kitBundle, is3dTheme, writeCharacterAssets } from "./themes.mjs";
import { npcLook } from "./assets-lib.mjs";

const slug = process.argv[2];
if (!slug) throw new Error("usage: node tools/thumbnail3d.mjs <slug>");
const E = epPaths(slug, { create: true });
const P = readJson(E.publishJson, {});
const T = P.thumb3d;
if (!T?.variants?.length) throw new Error("PUBLISH.json needs thumb3d.variants (see header of tools/thumbnail3d.mjs)");
const lib = loadAssets();
const need = [T.hero, T.chariot, ...(T.horses || [])].filter(Boolean);
for (const id of need) if (!lib[id]) throw new Error("asset not in library: " + id);
const ep = readJson(E.episode, {});
const look = { ...(loadNiche().visual?.look || {}), ...(ep.look || {}) };
const theme = ep.theme || loadNiche().visual?.theme || "toon3d";
const themeId = is3dTheme(theme) ? theme : "toon3d";
const kit = kitBundle(themeId); // thumbnails use the episode's theme and the same cast model as the video
const tpl = fs.readFileSync(path.join(studio, "template", "thumb-scene.html"), "utf8");
const spec = {
  palette: T.palette || { a: "#ffd23f", b: "#ff8a1a" },
  assets: { hero: lib[T.hero].spec, chariot: T.chariot ? lib[T.chariot].spec : null, horses: (T.horses || []).map((i) => lib[i].spec) },
  variants: T.variants.slice(0, 3),
};
const out = E.thumbScene;
const results = [];
for (const [name, W, H, suffix, res] of [["tall", 1080, 1920, "", "portrait"], ["wide", 1920, 1080, "-wide", "landscape"]]) {
  const proj = path.join(out, name);
  fs.mkdirSync(path.join(proj, "assets", "fonts"), { recursive: true });
  for (const f of ["hyperframes.json", "meta.json", "package.json"]) fs.copyFileSync(path.join(studio, "template", "project", f), path.join(proj, f));
  fs.copyFileSync(path.join(studio, "template", "vendor", "three.min.js"), path.join(proj, "assets", "three.min.js"));
  for (const f of fs.readdirSync(path.join(studio, "template", "fonts"))) fs.copyFileSync(path.join(studio, "template", "fonts", f), path.join(proj, "assets", "fonts", f));
  const glbHead = writeCharacterAssets(themeId, path.join(proj, "assets"), [npcLook(lib[T.hero].spec)], { packs: ep.characterPacks });
  const html = tpl
    .replace("<!--HEAD-->", () => glbHead)
    .replace("/*KIT*/", () => `window.LOOK = ${JSON.stringify(look)};\n` + kit)
    .split("{{W}}").join(String(W)).split("{{H}}").join(String(H)).split("{{RES}}").join(res)
    .split("{{DURATION}}").join(String(spec.variants.length))
    .replace("{{SPEC}}", () => JSON.stringify(spec));
  fs.writeFileSync(path.join(proj, "index.html"), html);
  const snap = path.join(proj, "_snap");
  fs.rmSync(snap, { recursive: true, force: true });
  const at = spec.variants.map((_, i) => (i + 0.5).toFixed(2)).join(",");
  spawnSync("node", [HF_CLI, "snapshot", "--at", at, "--no-end", "-o", snap], { cwd: proj, encoding: "utf8" });
  const frames = fs.readdirSync(snap).filter((f) => /^frame-\d+-at-.*\.png$/.test(f)).sort();
  frames.forEach((f, i) => {
    const dst = path.join(E.thumbs, `thumbnail-${"abc"[i]}${suffix}.png`);
    if (name === "wide") spawnSync("ffmpeg", ["-y", "-v", "error", "-i", path.join(snap, f), "-vf", "scale=1280:720", dst]);
    else fs.copyFileSync(path.join(snap, f), dst);
    results.push(path.relative(process.cwd(), dst));
  });
}
spawnSync("ffmpeg", ["-y", "-v", "error", ...["a", "b", "c"].flatMap((k) => ["-i", path.join(E.thumbs, `thumbnail-${k}.png`)]), "-filter_complex", "[0]scale=150:-1[a];[1]scale=150:-1[b];[2]scale=150:-1[c];[a][b][c]hstack=3", path.join(E.thumbs, "thumbs-mobile.png")]);
console.log("thumbnails:\n" + results.map((r) => "  " + r).join("\n") + "\n  thumbs-mobile.png (all three at 150 px: can you read the words and see the face?)");
