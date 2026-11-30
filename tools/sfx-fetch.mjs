// On-demand top-up from SFXMint (CC0): search is free with no key; downloads need a free SFXMint account key (3 different sounds/day).
//   node tools/sfx-fetch.mjs "heavy door slam" [--n 5] [--get 1]      search, optionally download the best N
// Key: SFXMINT_API_KEY in .env.local (get it by signing in at https://sfxmint.com; never commit it). Do not mirror-scrape the catalog.
import fs from "node:fs";
import path from "node:path";
import { studio, loadEnv, readJson, writeJson } from "./common.mjs";

loadEnv();
const args = process.argv.slice(2);
const flag = (n, d) => (args.includes("--" + n) ? args[args.indexOf("--" + n) + 1] : d);
const q = args.find((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
if (!q) throw new Error('usage: node tools/sfx-fetch.mjs "query" [--n 5] [--get 1]');
const r = await fetch(`https://sfxmint.com/api/v1/search?q=${encodeURIComponent(q)}`);
if (!r.ok) throw new Error("search failed " + r.status);
const res = (await r.json()).slice(0, +flag("n", 5));
res.forEach((s, i) => console.log(`${i + 1}. ${s.slug}  ${(s.duration_ms / 1000).toFixed(1)}s  [${s.category}]  ${s.title}  (${s.license || "CC0"})\n   ${s.page_url}`));
const get = +flag("get", 0);
if (get) {
  const key = process.env.SFXMINT_API_KEY;
  if (!key) throw new Error("SFXMINT_API_KEY not set. Sign in at https://sfxmint.com (free, no card), copy your key to shorts-studio-v1.1/.env.local, or download in the browser and drop the file into library/sfx/.");
  const lib = path.join(studio, "library", "sfx");
  const catP = path.join(lib, "catalog.json");
  const cat = readJson(catP, []);
  const src = path.join(studio, "library", "SOURCES.md");
  for (const s of res.slice(0, get)) {
    const d = await fetch(s.mp3_url, { headers: { Authorization: `Bearer ${key}` } });
    if (!d.ok) { console.error(`download ${s.slug} failed ${d.status} ${(await d.text()).slice(0, 160)}`); break; }
    const file = `sfxmint-${s.slug}.mp3`;
    fs.writeFileSync(path.join(lib, file), Buffer.from(await d.arrayBuffer()));
    const kind = /whoosh|swoosh|swipe/.test(s.slug + s.category) ? "whoosh" : /riser|build|sweep/.test(s.slug) ? "riser" : /impact|boom|hit|braam/.test(s.slug) ? "impact" : "ui";
    cat.push({ name: file.replace(/\.mp3$/, ""), file, kind, dur: s.duration_ms / 1000, hitAt: (s.acoustics?.peak_ms || 0) / 1000, tags: s.tags || [], source: `SFXMint CC0: ${s.page_url}` });
    fs.appendFileSync(src, `| ${file} | SFXMint | CC0 1.0 | ${s.page_url} |\n`);
    console.log("saved library/sfx/" + file);
  }
  writeJson(catP, cat);
}
