// Niche manager. A niche = one channel = one folder <studio>/<niche>/ with niche.json, NICHE.md, skills/, library/, research/, episodes/.
//   node tools/niche.mjs list                              all niches (* = active) with setup status
//   node tools/niche.mjs use <name>                        make <name> the active niche (writes .active-niche)
//   node tools/niche.mjs show [name]                       print the merged profile
//   node tools/niche.mjs new <name> [--preset blank|myth|science-3d] ["Display name"]
//                                                          scaffold <name>/ (profile, NICHE.md, niche skills from templates, folders)
//   node tools/niche.mjs check [name]                      is the setup complete? (no TODO left, required fields, skills exist)
//   node tools/niche.mjs ready [name]                      run check; if it passes mark the niche ready for topic selection
// Presets live in presets/*.json; niche skill templates in presets/niche-skills/ ({{niche}} and {{name}} are substituted).
import fs from "node:fs";
import path from "node:path";
import { studio, listNiches, nicheDir, readJson, writeJson, writeActiveNiche, loadNiche, setNiche } from "./common.mjs";
import { themeIds } from "./themes.mjs";

const args = process.argv.slice(2);
const [cmd = "list", arg] = args;
const RESERVED = new Set(["tools", "template", "skills", "presets", "library", "docs", "models", "node_modules", "episodes", "research"]);
const presetsDir = path.join(studio, "presets");
const flag = (n, d) => (args.includes("--" + n) ? args[args.indexOf("--" + n) + 1] : d);

function copyTemplate(from, to, vars) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name.replace(/\{\{niche\}\}/g, vars.niche));
    if (e.isDirectory()) copyTemplate(a, b, vars);
    else fs.writeFileSync(b, fs.readFileSync(a, "utf8").replace(/\{\{niche\}\}/g, vars.niche).replace(/\{\{name\}\}/g, vars.name));
  }
}

function check(n) {
  const dir = nicheDir(n), p = readJson(path.join(dir, "niche.json"), null);
  const problems = [];
  if (!p) return ["niche.json missing"];
  const need = (ok, msg) => { if (!ok) problems.push(msg); };
  need(p.name && !/TODO/.test(p.name), "name");
  need(p.niche && !/TODO/.test(p.niche), "niche (one-line description)");
  need(p.audience && !/TODO/.test(p.audience), "audience");
  need(p.persona && !/TODO/.test(p.persona), "persona (narrator character)");
  need(p.narrator?.provider && p.narrator?.voice, "narrator.provider / narrator.voice");
  need(themeIds().includes(p.visual?.theme), `visual.theme (one of: ${themeIds().join(", ")}; see docs/themes/overview.png)`);
  need((p.topicPillars || []).length >= 3, "topicPillars (at least 3)");
  need((p.seedQueries || []).length >= 2, "seedQueries (at least 2)");
  need(p.sourceHierarchy, "sourceHierarchy (scripture | science | history | tech | true-events)");
  need((p.hook?.archetypes || []).length >= 3, "hook.archetypes (at least 3)");
  need((p.publish?.hashtags || []).length >= 2, "publish.hashtags (at least 2)");
  for (const k of ["topic", "research", "style"]) {
    const s = p.skills?.[k];
    need(s && fs.existsSync(path.join(dir, "skills", s, "SKILL.md")), `skills.${k} (niche skill folder ${s ? "skills/" + s : "not set"})`);
  }
  need(fs.existsSync(path.join(dir, "NICHE.md")), "NICHE.md");
  // anything still marked TODO in the files the agent must fill
  const scan = [path.join(dir, "niche.json"), path.join(dir, "NICHE.md")];
  const sk = path.join(dir, "skills");
  if (fs.existsSync(sk)) for (const s of fs.readdirSync(sk)) scan.push(path.join(sk, s, "SKILL.md"));
  for (const f of scan) if (fs.existsSync(f) && /TODO/.test(fs.readFileSync(f, "utf8"))) problems.push(`TODO left in ${path.relative(studio, f)}`);
  return problems;
}
const target = () => { const n = arg && !arg.startsWith("--") ? arg : null; if (n) { setNiche(n); return n; } return loadNiche().id; };

if (cmd === "list") {
  let act = ""; try { act = loadNiche().id; } catch {}
  const all = listNiches();
  if (!all.length) console.log("no niches yet. Create one: node tools/niche.mjs new <name>");
  for (const n of all) { const p = readJson(path.join(nicheDir(n), "niche.json"), {}); console.log(`${n === act ? "*" : " "} ${n.padEnd(18)} ${(p.setup?.status || "ready").padEnd(6)} ${p.name || ""} - ${p.niche || ""}`); }
  const pr = fs.readdirSync(presetsDir).filter((f) => f.endsWith(".json")).map((f) => f.replace(/\.json$/, ""));
  console.log(`\npresets for new niches: ${pr.join(", ")}`);
} else if (cmd === "use") {
  if (!arg) throw new Error("usage: use <name>");
  setNiche(arg);
  writeActiveNiche(arg);
  const p = loadNiche(arg), probs = p.setup?.status === "draft" ? check(arg) : [];
  console.log(`active niche: ${arg} (${p.name}; theme ${p.visual.theme}; voice ${p.narrator.provider}/${p.narrator.voice})`);
  if (probs.length) console.warn(`! setup is still a draft (${probs.length} open item(s)). Run: node tools/niche.mjs check ${arg}`);
} else if (cmd === "show") {
  console.log(JSON.stringify(loadNiche(target()), null, 2));
} else if (cmd === "new") {
  const name = (arg || "").toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,30}$/.test(name) || RESERVED.has(name)) throw new Error(`usage: new <name> [--preset blank|myth|science-3d]  (name: lowercase letters, digits, dashes; not one of ${[...RESERVED].join(", ")})`);
  if (fs.existsSync(nicheDir(name))) throw new Error("niche already exists: " + nicheDir(name));
  const preset = flag("preset", "blank");
  const presetFile = path.join(presetsDir, preset + ".json");
  if (!fs.existsSync(presetFile)) throw new Error(`unknown preset "${preset}". Presets: ${fs.readdirSync(presetsDir).filter((f) => f.endsWith(".json")).join(", ")}`);
  const display = args.find((a, i) => i > 1 && !a.startsWith("--") && args[i - 1] !== "--preset") || name;
  const dir = nicheDir(name);
  for (const d of ["episodes", "library/assets", "research/topics", "skills"]) fs.mkdirSync(path.join(dir, d), { recursive: true });
  const prof = readJson(presetFile);
  delete prof.preset; delete prof.note;
  writeJson(path.join(dir, "niche.json"), {
    ...prof, id: name, name: display, basedOn: preset,
    skills: { topic: `${name}-topic-selection`, research: `${name}-research`, style: `${name}-style` },
    setup: { status: "draft", createdAt: new Date().toISOString().slice(0, 10) },
  });
  copyTemplate(path.join(presetsDir, "niche-skills"), path.join(dir, "skills"), { niche: name, name: display });
  fs.copyFileSync(path.join(presetsDir, "NICHE.template.md"), path.join(dir, "NICHE.md"));
  const nm = fs.readFileSync(path.join(dir, "NICHE.md"), "utf8").replace(/\{\{niche\}\}/g, name).replace(/\{\{name\}\}/g, display);
  fs.writeFileSync(path.join(dir, "NICHE.md"), nm);
  fs.writeFileSync(path.join(dir, "research", "decisions.md"), `# ${display}: topic decisions\n\nOne line per pick: date | topic | why | result (fill the result 48 h after posting). Repeating patterns become rules in skills/${name}-style.\n`);
  fs.writeFileSync(path.join(dir, "research", "series.md"), `# ${display}: planned series / teasers\n\nOnly tease a Short that is actually planned, and list it here.\n`);
  writeActiveNiche(name);
  console.log(`created ${name}/ from preset "${preset}" and made it the active niche.\n  ${name}/niche.json   profile (fill every TODO)\n  ${name}/NICHE.md     the channel brief\n  ${name}/skills/      ${name}-topic-selection, ${name}-research, ${name}-style (templates to complete)\n  ${name}/episodes/, library/assets/, research/\nnext: complete the setup (skill niche-setup), then: node tools/niche.mjs ready ${name}`);
} else if (cmd === "check" || cmd === "ready") {
  const n = target();
  const probs = check(n);
  if (probs.length) { console.log(`niche "${n}": ${probs.length} open item(s)\n` + probs.map((x) => "  - " + x).join("\n")); process.exitCode = 2; }
  else if (cmd === "ready") {
    const f = path.join(nicheDir(n), "niche.json"), p = readJson(f);
    writeJson(f, { ...p, setup: { ...(p.setup || {}), status: "ready", readyAt: new Date().toISOString().slice(0, 10) } });
    console.log(`niche "${n}" is READY: next step is topic selection.`);
  } else console.log(`niche "${n}": setup complete.`);
} else throw new Error("usage: niche.mjs list | use <name> | show [name] | new <name> [--preset p] | check [name] | ready [name]");
