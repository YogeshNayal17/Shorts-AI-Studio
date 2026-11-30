// Synthesizes a royalty-free SFX kit with ffmpeg (no downloads, no licence questions) into library/sfx/ and writes library/sfx/catalog.json.
//   node tools/sfx-synth.mjs [--force]
// Every sound is generated from math (aevalsrc), so it is ours (CC0 by us). `hitAt` = seconds from file start to the moment that should land on a cut/word.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { studio, writeJson, readJson } from "./common.mjs";

const lib = path.join(studio, "library", "sfx");
fs.mkdirSync(lib, { recursive: true });
const force = process.argv.includes("--force");
const SR = 48000;
const env = (k, t) => `exp(-${k}*t)`;

// kind: whoosh | impact | riser | hit | ui | sting | ambience
const S = [
  { name: "synth-whoosh-short", kind: "whoosh", dur: 0.5, hitAt: 0.22, tags: ["cut", "transition"], expr: "random(0)*sin(PI*t/0.5)^2*0.8", af: "highpass=f=500,lowpass=f=7000,afade=t=in:d=0.12" },
  { name: "synth-whoosh-long", kind: "whoosh", dur: 0.9, hitAt: 0.45, tags: ["cut", "transition", "slow"], expr: "random(0)*sin(PI*t/0.9)^2*0.8", af: "highpass=f=250,lowpass=f=4500" },
  { name: "synth-swoosh-up", kind: "whoosh", dur: 0.6, hitAt: 0.5, tags: ["transition", "rise"], expr: "(0.5*random(0)+0.5*sin(2*PI*(300*t+1500*t*t)))*pow(t/0.6,1.5)*(1-pow(t/0.6,12))*0.7", af: "highpass=f=300,lowpass=f=8000" },
  { name: "synth-swoosh-down", kind: "whoosh", dur: 0.6, hitAt: 0.1, tags: ["transition", "fall"], expr: "(0.5*random(0)+0.5*sin(2*PI*(1800*t-1500*t*t)))*exp(-3.5*t)*0.8", af: "highpass=f=250,lowpass=f=8000" },
  { name: "synth-impact-boom", kind: "impact", dur: 1.8, hitAt: 0.0, tags: ["twist", "reveal", "title"], expr: "(0.9*sin(2*PI*(48*t+4.8*(1-exp(-25*t))))*exp(-2.6*t)+0.35*sin(2*PI*96*t)*exp(-5*t)+0.5*random(0)*exp(-40*t))*0.9", af: "lowpass=f=2500" },
  { name: "synth-impact-hit", kind: "impact", dur: 0.7, hitAt: 0.0, tags: ["beat", "emphasis"], expr: "(0.9*sin(2*PI*(55*t+3.6*(1-exp(-30*t))))*exp(-7*t)+0.4*random(0)*exp(-60*t))*0.9", af: "lowpass=f=3500" },
  { name: "synth-impact-soft", kind: "impact", dur: 0.9, hitAt: 0.0, tags: ["beat", "soft"], expr: "(0.7*sin(2*PI*(70*t+2*(1-exp(-20*t))))*exp(-5*t)+0.15*random(0)*exp(-80*t))*0.8", af: "lowpass=f=1200" },
  { name: "synth-riser-3s", kind: "riser", dur: 3.0, hitAt: 3.0, tags: ["build", "before-twist"], expr: "(0.55*random(0)+0.45*sin(2*PI*(150*t+110*t*t)))*pow(t/3.0,2.2)*0.8", af: "highpass=f=120,afade=t=out:st=2.94:d=0.06" },
  { name: "synth-riser-1.5s", kind: "riser", dur: 1.5, hitAt: 1.5, tags: ["build", "short"], expr: "(0.5*random(0)+0.5*sin(2*PI*(300*t+400*t*t)))*pow(t/1.5,2)*0.75", af: "highpass=f=200,afade=t=out:st=1.45:d=0.05" },
  { name: "synth-braam", kind: "impact", dur: 2.0, hitAt: 0.0, tags: ["twist", "ominous", "reveal"], expr: "0.28*(sin(2*PI*55*t)+0.8*sin(2*PI*55.9*t)+0.6*sin(2*PI*110*t)+0.5*sin(2*PI*165.7*t)+0.3*sin(2*PI*220.5*t))*exp(-1.7*t)*min(1,t*40)", af: "lowpass=f=1100" },
  { name: "synth-heartbeat", kind: "ambience", dur: 1.3, hitAt: 0.0, tags: ["tension", "danger"], expr: "(0.9*sin(2*PI*60*t)*exp(-14*t)+0.7*sin(2*PI*55*(t-0.26))*exp(-16*(t-0.26))*gt(t,0.26))*0.9", af: "lowpass=f=300" },
  { name: "synth-pop", kind: "ui", dur: 0.18, hitAt: 0.0, tags: ["label", "headline"], expr: "sin(2*PI*(900*t-2500*t*t))*exp(-28*t)*0.8", af: "highpass=f=150" },
  { name: "synth-tick", kind: "ui", dur: 0.08, hitAt: 0.0, tags: ["label", "counter"], expr: "random(0)*exp(-120*t)*0.7", af: "highpass=f=2500,lowpass=f=9000" },
  { name: "synth-ding", kind: "ui", dur: 1.3, hitAt: 0.0, tags: ["correct", "payoff"], expr: "(0.45*sin(2*PI*1568*t)*exp(-4*t)+0.25*sin(2*PI*2349*t)*exp(-6*t)+0.1*sin(2*PI*3136*t)*exp(-9*t))*min(1,t*200)", af: "" },
  { name: "synth-sparkle", kind: "ui", dur: 1.0, hitAt: 0.0, tags: ["payoff", "magic"], expr: "(0.3*sin(2*PI*2093*t)*exp(-6*t)+0.3*sin(2*PI*2637*(t-0.1))*exp(-6*(t-0.1))*gt(t,0.1)+0.3*sin(2*PI*3136*(t-0.2))*exp(-6*(t-0.2))*gt(t,0.2)+0.25*sin(2*PI*4186*(t-0.3))*exp(-7*(t-0.3))*gt(t,0.3))", af: "" },
  { name: "synth-sting-suspense", kind: "sting", dur: 2.2, hitAt: 0.0, tags: ["suspense", "reveal"], expr: "0.18*(sin(2*PI*880*t)+sin(2*PI*932.3*t)+sin(2*PI*1108.7*t)+0.6*sin(2*PI*466.2*t))*exp(-1.1*t)*min(1,t*12)*(0.8+0.2*sin(2*PI*7*t))", af: "highpass=f=200" },
  { name: "synth-glitch", kind: "ui", dur: 0.4, hitAt: 0.0, tags: ["glitch", "cut"], expr: "(random(0)*0.6+0.4*sin(2*PI*220*t*(1+mod(floor(t*40),4))))*(1-gt(mod(floor(t*40),3),1))*(1-pow(t/0.4,4))*0.6", af: "highpass=f=200,lowpass=f=8000" },
  { name: "synth-shutter", kind: "ui", dur: 0.3, hitAt: 0.0, tags: ["photo", "freeze"], expr: "(random(0)*exp(-90*t)+0.8*random(0)*exp(-90*(t-0.09))*gt(t,0.09))*0.7", af: "highpass=f=1200,lowpass=f=9000" },
  { name: "synth-swell-reverse", kind: "riser", dur: 2.0, hitAt: 2.0, tags: ["build", "reverse-cymbal"], expr: "random(0)*pow(t/2.0,3)*0.7", af: "highpass=f=2500,lowpass=f=12000,afade=t=out:st=1.95:d=0.05" },
];

const catPath = path.join(lib, "catalog.json");
const catalog = readJson(catPath, []).filter((c) => !c.name.startsWith("synth-"));
// legacy files shipped with the studio
const legacy = {
  "whoosh-a.mp3": { kind: "whoosh", hitAt: 0.25, tags: ["cut"] }, "whoosh-b.mp3": { kind: "whoosh", hitAt: 0.25, tags: ["cut"] },
  "impact-a.mp3": { kind: "impact", hitAt: 0.0, tags: ["beat"] }, "impact-b.mp3": { kind: "impact", hitAt: 0.0, tags: ["beat"] },
  "riser.mp3": { kind: "riser", hitAt: 10.0, tags: ["build"] }, "body.mp3": { kind: "ambience", hitAt: 0.0, tags: ["body"] },
};
for (const [f, m] of Object.entries(legacy)) if (fs.existsSync(path.join(lib, f)) && !catalog.some((c) => c.file === f)) catalog.push({ name: f.replace(/\.\w+$/, ""), file: f, ...m, source: "studio (existing)" });

let made = 0;
for (const s of S) {
  const file = `${s.name}.wav`;
  const out = path.join(lib, file);
  if (!fs.existsSync(out) || force) {
    const af = [s.af, "alimiter=limit=0.89"].filter(Boolean).join(",");
    const r = spawnSync("ffmpeg", ["-y", "-v", "error", "-f", "lavfi", "-i", `aevalsrc='${s.expr}':s=${SR}:d=${s.dur}`, "-af", af, "-ac", "1", out], { encoding: "utf8" });
    if (r.status !== 0) { console.error(`FAILED ${s.name}: ${r.stderr.slice(0, 300)}`); continue; }
    made++;
  }
  // measure to catch silent/clipped renders
  const v = spawnSync("ffmpeg", ["-v", "info", "-i", out, "-af", "volumedetect", "-f", "null", "-"], { encoding: "utf8" });
  const max = parseFloat(/max_volume: (-?[\d.]+) dB/.exec(v.stderr || "")?.[1]);
  const mean = parseFloat(/mean_volume: (-?[\d.]+) dB/.exec(v.stderr || "")?.[1]);
  catalog.push({ name: s.name, file, kind: s.kind, dur: s.dur, hitAt: s.hitAt, tags: s.tags, peakDb: max, meanDb: mean, source: "synthesized by tools/sfx-synth.mjs (CC0 by the studio)" });
  if (!(max > -14)) console.warn(`! ${s.name} is very quiet (max ${max} dB)`);
}
writeJson(catPath, catalog);
console.log(`sfx kit: ${S.length} synthesized (${made} regenerated), catalog has ${catalog.length} entries -> library/sfx/catalog.json`);
