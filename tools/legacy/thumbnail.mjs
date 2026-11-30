// Three click-optimised thumbnail variants (A big text, B number/question, C versus) in 9:16 and 16:9, from a frame of the finished video.
//   node tools/thumbnail.mjs <slug> [--at 12.5] [--text "7 YEARS?"] [--sub "THE GUM LIE"] [--accent "#ff4d4d"] [--myth "STAYS 7 YEARS"] [--truth "LEAVES IN 2 DAYS"]
// Defaults come from PUBLISH.json > thumb {text, sub, at, accent, myth, truth}, then on_screen_hook. Text is capped at 3 words (reads on a phone).
// Source frame: <slug>.mp4 (else <slug>.preview.mp4); the hero region is cropped clear of captions and the headline pill, so no burned-in text leaks in.
// Output: thumbnail-{a,b,c}.png (1080x1920), thumbnail-{a,b,c}-wide.png (1280x720), thumbs-mobile.png (all at 150 px wide: the legibility test).
// Rules baked in: <= 3 words, huge outlined type, one focal hero, high contrast, nothing in the bottom 25% (platform UI).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { episodeDir, studio, readJson, loadChannel } from "../common.mjs";

const args = process.argv.slice(2);
const slug = args[0];
if (!slug) throw new Error('usage: node tools/thumbnail.mjs <slug> [--at s] [--text "..."] [--sub "..."] [--accent "#hex"]');
const opt = (n, d) => (args.includes("--" + n) ? args[args.indexOf("--" + n) + 1] : d);
const dir = episodeDir(slug);
const P = readJson(path.join(dir, "PUBLISH.json"), {});
const T = P.thumb || {};
const ep = readJson(path.join(dir, "episode.json"), {});
const ch = loadChannel();
const map = readJson(path.join(dir, "retention-map.json"), null);
const words = readJson(path.join(dir, "words.json"), []);
const mp4 = ["", ".preview"].map((s) => path.join(dir, `${slug}${s}.mp4`)).find((f) => fs.existsSync(f));
if (!mp4) throw new Error(`render first: node tools/build.mjs ${slug} --render (or --preview)`);

const cap3 = (s) => String(s || "").trim().split(/\s+/).slice(0, 3).join(" ").toUpperCase();
const text = cap3(opt("text", T.text || P.on_screen_hook || ep.title));
const sub = cap3(opt("sub", T.sub || ""));
const accent = opt("accent", T.accent || ch.visual?.look?.accent || "#ff4d4d");
const myth = String(opt("myth", T.myth || "EVERYONE SAYS")).toUpperCase();
const truth = String(opt("truth", T.truth || "REALITY")).toUpperCase();
const dur = ep.duration || words.at(-1)?.end || 50;
let at = +opt("at", T.at ?? 0);
if (!at) {
  const sentStart = [0];
  words.forEach((w, i) => { if (/[.!?]["'\u201d\u2019)\]]*$/.test(w.text) && words[i + 1]) sentStart.push(words[i + 1].start); });
  at = map?.twistSentence ? Math.min(dur - 1, sentStart[map.twistSentence - 1] + 0.9) : dur * 0.3;
}
const num = (text.match(/\d+[\d,.]*/) || [])[0];
const big = num || "?";

const work = path.join(dir, "assets");
fs.mkdirSync(work, { recursive: true });
const frame = path.join(work, "thumb-frame.png");
const r0 = spawnSync("ffmpeg", ["-y", "-v", "error", "-ss", String(at), "-i", mp4, "-frames:v", "1", "-vf", "scale=1080:1920", frame], { encoding: "utf8" });
if (r0.status !== 0) throw new Error("frame extract failed: " + r0.stderr);
const frameUrl = pathToFileURL(frame).href;
const font = pathToFileURL(path.join(studio, "template", "fonts", "bangers-400.woff2")).href;

const css = (w, h) => `
@font-face{font-family:'Bangers';src:url('${font}') format('woff2')}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:${w}px;height:${h}px;overflow:hidden;font-family:'Bangers','Archivo Black',sans-serif;background:#111}
.abs{position:absolute}
.hero{position:absolute;background:url('${frameUrl}') no-repeat;border:14px solid #fff;border-radius:34px;box-shadow:0 18px 0 rgba(0,0,0,.55)}
.type{position:absolute;text-transform:uppercase;line-height:.92;color:#ffe14a;-webkit-text-stroke:16px #111;paint-order:stroke fill;text-shadow:0 12px 0 #111;letter-spacing:.02em;text-align:center}
.pill{position:absolute;background:#fff;color:#111;border:8px solid #111;border-radius:30px;padding:10px 30px;text-transform:uppercase;box-shadow:0 8px 0 #111}
.bg{position:absolute;inset:0}
.dots{position:absolute;inset:0;background-image:radial-gradient(rgba(0,0,0,.16) 22%,transparent 24%);background-size:34px 34px}
`;
// hero crop of the 1080x1920 frame: x 150..930, y 440..1020 (clear of the headline pill and captions)
const heroBox = (w, h, scale, ox = 150, oy = 440) => `width:${w}px;height:${h}px;background-size:${1080 * scale}px ${1920 * scale}px;background-position:${-ox * scale}px ${-oy * scale}px`;
const fitBox = (lines, base, maxH) => Math.max(110, Math.min(base, Math.floor(maxH / (lines.length * 0.95))));
const fit = (s, base, perChar = 0.62) => Math.max(110, Math.min(base, Math.floor((1000 / Math.max(4, s.length)) * (1 / perChar) * 0.9)));

const V = {};
// A: big text on gradient, hero below, red ring on the hero
V.a = [1080, 1920, `<div class="bg" style="background:linear-gradient(160deg,${accent},#2a0f5c)"></div><div class="dots"></div>
 <div class="type" style="left:30px;width:1020px;top:110px;font-size:${Math.min(fitBox(text.split(" "), 330, 640), fit(text.split(" ").sort((x, y) => y.length - x.length)[0], 330, 0.55))}px">${text.replace(/ /g, "<br>")}</div>
 <div class="hero" style="left:150px;top:880px;${heroBox(780, 580, 1)};transform:rotate(-3deg)"></div>
 ${sub ? `<div class="pill" style="left:180px;top:760px;font-size:70px;transform:rotate(-3deg);z-index:3">${sub}</div>` : ""}`];// B: giant number/question mark behind the hero
V.b = [1080, 1920, `<div class="bg" style="background:radial-gradient(circle at 50% 40%,#fff3b0,${accent} 70%)"></div><div class="dots"></div>
 <div class="type" style="left:0;width:1080px;top:60px;font-size:${big.length > 3 ? 520 : 760}px;color:#fff;-webkit-text-stroke:26px #111;opacity:.97">${big}</div>
 <div class="hero" style="left:150px;top:880px;${heroBox(780, 580, 1)};transform:rotate(2deg)"></div>
 <div class="pill" style="left:90px;top:1500px;width:900px;text-align:center;font-size:${fit(sub || text, 110, 0.5)}px;transform:rotate(-1.5deg)">${sub || text}</div>`];
// C: versus split
V.c = [1080, 1920, `<div class="bg" style="background:#111"></div>
 <div class="abs" style="left:0;top:0;width:540px;height:1920px;background:linear-gradient(#5a1d1d,#2a0a0a)"></div>
 <div class="abs" style="left:540px;top:0;width:540px;height:1920px;background:linear-gradient(#17a55a,#0c4b2a)"></div>
 <div class="type" style="left:10px;width:520px;top:150px;font-size:${fit(myth, 150, 0.5)}px;color:#ffb3b3">${myth.replace(/ /g, "<br>")}</div>
 <div class="type" style="left:550px;width:520px;top:150px;font-size:${fit(truth, 150, 0.5)}px;color:#b6ffd0">${truth.replace(/ /g, "<br>")}</div>
 <div class="hero" style="left:150px;top:880px;${heroBox(780, 580, 1)}"></div>
 <div class="type" style="left:60px;width:960px;top:1500px;font-size:${fit(text, 170, 0.5)}px">${text}</div>`];

const W2 = {};
const heroW = (x, y, w, scale) => `left:${x}px;top:${y}px;${heroBox(w, w, scale, 260, 440)}`; // square crop x 260..820, y 440..1000: head + body, no captions
W2.a = [1280, 720, `<div class="bg" style="background:linear-gradient(120deg,${accent},#2a0f5c)"></div><div class="dots"></div>
 <div class="type" style="left:30px;width:700px;top:70px;font-size:${Math.min(fitBox(text.split(" "), 250, 580), fit(text.split(" ").sort((x, y) => y.length - x.length)[0], 250, 0.5))}px;text-align:left;-webkit-text-stroke:14px #111">${text.replace(/ /g, "<br>")}</div>
 <div class="hero" style="${heroW(730, 90, 500, 500 / 560)};transform:rotate(3deg)"></div>`];
W2.b = [1280, 720, `<div class="bg" style="background:radial-gradient(circle at 25% 50%,#fff3b0,${accent} 75%)"></div><div class="dots"></div>
 <div class="type" style="left:20px;width:560px;top:40px;font-size:${big.length > 3 ? 330 : 560}px;color:#fff;-webkit-text-stroke:20px #111">${big}</div>
 <div class="hero" style="${heroW(660, 70, 560, 1)};transform:rotate(-2deg)"></div>
 <div class="pill" style="left:30px;top:560px;font-size:${fit(sub || text, 78, 0.5)}px">${sub || text}</div>`];
W2.c = [1280, 720, `<div class="abs" style="left:0;top:0;width:640px;height:720px;background:linear-gradient(#5a1d1d,#2a0a0a)"></div><div class="abs" style="left:640px;top:0;width:640px;height:720px;background:linear-gradient(#17a55a,#0c4b2a)"></div>
 <div class="type" style="left:20px;width:600px;top:30px;font-size:${fit(myth, 120, 0.5)}px;color:#ffb3b3;-webkit-text-stroke:12px #111">${myth}</div>
 <div class="type" style="left:660px;width:600px;top:30px;font-size:${fit(truth, 120, 0.5)}px;color:#b6ffd0;-webkit-text-stroke:12px #111">${truth}</div>
 <div class="hero" style="${heroW(390, 200, 500, 500 / 560)}"></div>`];
const browsers = ["C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe", "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe", "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"];
const exe = browsers.find((b) => fs.existsSync(b));
if (!exe) throw new Error("no Edge/Chrome found");
const outs = [];
for (const [set, suffix] of [[V, ""], [W2, "-wide"]]) {
  for (const k of ["a", "b", "c"]) {
    const [w, h, body] = set[k];
    const tmp = path.join(dir, `thumb-${k}${suffix}.out.html`);
    fs.writeFileSync(tmp, `<!doctype html><html><head><meta charset="utf-8"><style>${css(w, h)}</style></head><body>${body}</body></html>`);
    const out = path.join(dir, `thumbnail-${k}${suffix}.png`);
    spawnSync(exe, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files", `--window-size=${w},${h}`, "--virtual-time-budget=2500", `--screenshot=${out}`, pathToFileURL(tmp).href], { encoding: "utf8" });
    fs.rmSync(tmp, { force: true });
    if (!fs.existsSync(out)) throw new Error("screenshot failed for " + out);
    outs.push(out);
  }
}
// legibility test: all vertical variants at 150 px wide next to each other
spawnSync("ffmpeg", ["-y", "-v", "error", ...["a", "b", "c"].flatMap((k) => ["-i", path.join(dir, `thumbnail-${k}.png`)]), "-filter_complex", "[0]scale=150:-1[a];[1]scale=150:-1[b];[2]scale=150:-1[c];[a][b][c]hstack=3", path.join(dir, "thumbs-mobile.png")]);
console.log(`thumbnails from frame at ${at.toFixed(1)} s (text "${text}"${sub ? `, sub "${sub}"` : ""}):\n` + outs.map((o) => "  " + path.relative(process.cwd(), o)).join("\n") + `\n  ${path.relative(process.cwd(), path.join(dir, "thumbs-mobile.png"))}  (look at this at phone size: can you read the words and see the hero?)`);
