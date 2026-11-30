// Render cover/thumbnail PNGs from episodes/<slug>/cover*.html using headless Edge/Chrome.
//   node tools/cover.mjs <slug>
// Each cover*.html declares its size in <body data-w="1080" data-h="1920">. Output: thumbnail-<name>.png (cover.html -> thumbnail.png)
// Placeholders: <!--DEFS--> (the <defs> block from scenes.html, so the episode art kit can be reused)
//               {{FONT}} (file URL of the Bangers font)
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { episodeDir, studio } from "../common.mjs";

const slug = process.argv[2];
if (!slug) throw new Error("usage: node tools/cover.mjs <slug>");
const dir = episodeDir(slug);
const browsers = [
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
];
const exe = browsers.find((b) => fs.existsSync(b));
if (!exe) throw new Error("no Edge/Chrome found");
const scenes = fs.existsSync(path.join(dir, "scenes.html")) ? fs.readFileSync(path.join(dir, "scenes.html"), "utf8") : "";
const sceneDefs = (scenes.match(/<defs>[\s\S]*?<\/defs>/) || [""])[0];
const symPath = path.join(studio, "template", "themes", "comic", "symbols.html");
const symbols = fs.existsSync(symPath) ? "<defs>" + fs.readFileSync(symPath, "utf8") + "</defs>" : "";
const defs = symbols + sceneDefs; // theme characters (wbody, whead, brahmin...) + episode-local art
const font = pathToFileURL(path.join(studio, "template", "fonts", "bangers-400.woff2")).href;
for (const f of fs.readdirSync(dir).filter((n) => /^cover.*\.html$/.test(n) && !n.endsWith(".out.html"))) {
  let html = fs.readFileSync(path.join(dir, f), "utf8").replace("<!--DEFS-->", defs).replaceAll("{{FONT}}", font);
  const w = +(html.match(/data-w="(\d+)"/) || [0, 1080])[1], h = +(html.match(/data-h="(\d+)"/) || [0, 1920])[1];
  const tmp = path.join(dir, f.replace(".html", ".out.html"));
  fs.writeFileSync(tmp, html);
  const out = path.join(dir, f.replace(/^cover/, "thumbnail").replace(/\.html$/, ".png"));
  const r = spawnSync(exe, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", `--window-size=${w},${h}`, "--virtual-time-budget=2000", `--screenshot=${out}`, pathToFileURL(tmp).href], { encoding: "utf8" });
  fs.rmSync(tmp, { force: true });
  console.log(fs.existsSync(out) ? `ok ${path.basename(out)} ${w}x${h}` : `FAILED ${f}\n${r.stderr}`);
}
