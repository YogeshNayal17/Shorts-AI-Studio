// Pre-voice script check -> episodes/<slug>/SCRIPTCHECK.md. Run BEFORE paying for voice generation.
//   node tools/script-score.mjs <slug>
// Mechanical checks from the vyral hook checklist, Shorts VVSA checklist and our sourcing rules.
// It cannot judge whether the hook is surprising or true; the agent/human completes the judgement list.
import fs from "node:fs";
import path from "node:path";
import { epPaths, loadChannel, readJson } from "./common.mjs";

const slug = process.argv[2];
if (!slug) throw new Error("usage: node tools/script-score.mjs <slug>");
const P = epPaths(slug, { create: true });
const raw = fs.readFileSync(P.script, "utf8");
const text = raw.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith("#")).join(" ").replace(/\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();
const facts = fs.existsSync(P.facts) ? fs.readFileSync(P.facts, "utf8") : "";
const sentences = text.match(/[^.!?]+[.!?]+/g)?.map((s) => s.trim()) || [text];
const words = text.split(" ");
const hook = sentences[0] || "";
const hw = hook.split(" ").length;
const rows = [];
const add = (area, status, label, detail = "") => rows.push({ area, status, label, detail });

// length (channel profile: pacing.targetWords / targetSeconds; measured seconds-per-word once a voice exists)
const ch = loadChannel();
const ep = readJson(P.episode, {});
const spw = ep.voice?.secPerWord || ch.narrator.secPerWord || 0.4;
const est = words.length * spw;
const [wLo, wHi] = ch.pacing.targetWords;
const [sLo, sHi] = ch.pacing.targetSeconds;
add("Length", words.length >= wLo && words.length <= wHi ? "PASS" : words.length >= wLo - 15 && words.length <= wHi + 12 ? "WARN" : "FAIL", "word count", `${words.length} words = about ${est.toFixed(0)} s at ${spw.toFixed(2)} s/word (${ep.voice?.secPerWord ? "measured" : "assumed"}); channel target ${wLo}-${wHi} words`);
const maxS = ch.pacing.maxSeconds || 180;
add("Length", est <= maxS ? "PASS" : "FAIL", `fits the platform limit (${maxS} s)`, `${est.toFixed(0)} s estimated (video length follows the voice)`);
add("Length", est >= sLo - 3 && est <= sHi + 3 ? "PASS" : "WARN", "inside channel target length", `${est.toFixed(0)} s vs target ${sLo}-${sHi} s`);

// hook (vyral hook checklist, mechanical parts)
add("Hook", hw <= 16 ? "PASS" : hw <= 22 ? "WARN" : "FAIL", "hook lands fast", `${hw} words ~ ${(hw / 2.6).toFixed(1)} s spoken (first clause should land in ~2 s; whole hook sentence <= ~4 s): "${hook}"`);
add("Hook", /^(hey|hi|hello|welcome|today|so today|in this video|let me tell|let's talk|did you know)/i.test(hook) ? "FAIL" : "PASS", "no filler opener", "welcome/hey guys/today we/story-opener patterns fail the hook checklist");
add("Hook", /\b(\d+|one|two|three|single|never|only|last|first|nobody|secret|forgotten|unheard|forbidden|why|how|but|could have|million)\b/i.test(hook) ? "PASS" : "WARN", "stake, number or contrast in the hook");
add("Hook", /\b[A-Z][a-z]{3,}/.test(hook.replace(/^\W*\w+/, "")) ? "PASS" : "WARN", "names a specific person/thing in the hook");
add("Hook", /\b(subscribe|follow|like and)\b/i.test(text.slice(0, 200)) ? "FAIL" : "PASS", "no subscribe ask in the first seconds");

// structure
const longest = Math.max(...sentences.map((s) => s.split(" ").length));
add("Structure", longest <= 22 ? "PASS" : "WARN", "sentence length", `longest ${longest} words (ear-friendly <= 22)`);
add("Structure", sentences.length >= 8 ? "PASS" : "WARN", "enough beats", `${sentences.length} sentences (a new visual/idea every ~4-6 s)`);
const turn = sentences.findIndex((s) => /\b(but|so|until|then|however|instead|yet)\b/i.test(s));
add("Structure", turn > 0 && turn <= Math.ceil(sentences.length * 0.5) ? "PASS" : "WARN", "turn/escalation in the first half", turn >= 0 ? `first turn word in sentence ${turn + 1}` : "no but/so/until beat found");
const last = sentences[sentences.length - 1] || "";
add("Structure", last.split(" ").length <= 14 ? "PASS" : "WARN", "ends short and strong", `"${last}"`);
const repeated = [...new Set(words.map((w) => w.toLowerCase().replace(/\W/g, "")).filter((w) => w.length > 6))].filter((w) => words.filter((x) => x.toLowerCase().replace(/\W/g, "") === w).length >= 5);
add("Structure", repeated.length ? "WARN" : "PASS", "repetition", repeated.length ? `word(s) used 5+ times: ${repeated.join(", ")}` : "none");

// sourcing
const folkListed = /Folk/i.test(facts) && /^-\s+\S/m.test((facts.split(/## Folk[^\n]*/i)[1] || "").split(/\n## /)[0]);
add("Sourcing", facts.length > 200 ? "PASS" : "FAIL", "FACTS.md exists and is filled", facts.length ? `${facts.length} chars` : "missing");
add("Sourcing", /https?:\/\//.test(facts) ? "PASS" : "FAIL", "sources linked in FACTS.md");
add("Sourcing", !folkListed || /\b(folk|tellings|tradition|legend|some say|devotees|according to)\b/i.test(text) ? "PASS" : "FAIL", "folk claims are worded as folk", folkListed ? "FACTS lists folk items; script must say so" : "no folk list");
add("Sourcing", /\b(100%|guaranteed|proven|scientists|historians agree)\b/i.test(text) ? "WARN" : "PASS", "no overclaiming words");

// retention engineering: re-hook spacing, open loops, twist position, cut cadence, loop-back
{
  const secs = [];
  let t = 0;
  for (const s of sentences) { secs.push(t); t += s.split(" ").length * spw + 0.15; }
  const total = t;
  const trigger = /\?|\b(but|until|then|except|yet|turns out|instead|suddenly|however|actually|the (real|truth|catch|problem|twist)|what nobody|nobody (knew|told)|here is|here's|that is when|that's when|and then)\b/i;
  const hooks = sentences.map((s, i) => (i === 0 || trigger.test(s) ? secs[i] : null)).filter((x) => x !== null);
  hooks.push(total);
  let maxGap = 0, at = 0;
  for (let i = 1; i < hooks.length; i++) if (hooks[i] - hooks[i - 1] > maxGap) (maxGap = hooks[i] - hooks[i - 1]), (at = hooks[i - 1]);
  const [rLo, rHi] = ch.pacing.reHookEverySeconds;
  add("Retention", maxGap <= rHi + 3 ? "PASS" : maxGap <= rHi + 8 ? "WARN" : "FAIL", "re-hook spacing", `longest stretch without a question/reversal/escalation word: ${maxGap.toFixed(1)} s starting ~${at.toFixed(0)} s (aim a re-hook every ${rLo}-${rHi} s)`);
  add("Retention", /\?/.test(sentences.slice(0, 3).join(" ")) || trigger.test(sentences[1] || "") ? "PASS" : "WARN", "second beat re-hooks within ~6 s", "a question or reversal in sentences 1-3");
  const hookWordsSet = new Set((hook.toLowerCase().match(/[a-z]{5,}/g) || []));
  const callback = (last.toLowerCase().match(/[a-z]{5,}/g) || []).some((w) => hookWordsSet.has(w));
  const endsQ = /\?\s*$/.test(last);
  add("Retention", callback || endsQ ? "PASS" : "WARN", "ending loops back to the hook", callback ? "last line reuses a hook word" : endsQ ? "last line is an open question (question loop)" : "no hook word reused in the last line, and it is not a question (design a callback or question loop)");

  const mapPath = P.retention;
  const map = readJson(mapPath, null);
  if (!map) {
    add("Retention", "WARN", "retention-map.json present", "write it (see shorts-script > Retention map): first frame, open loops with open/close sentence numbers, twist sentence, one shot per beat");
  } else {
    add("Retention", map.firstFrame && map.firstFrame.length > 12 ? "PASS" : "FAIL", "first frame defined", map.firstFrame || "missing: what is on screen in the first 2 s?");
    const loops = map.loops || [];
    add("Retention", loops.length >= 4 ? "PASS" : loops.length === 3 ? "WARN" : "FAIL", "open loops", `${loops.length} loops (aim >= 4: each opens a question the viewer needs closed)`);
    const bad = loops.filter((l) => !(l.closes > l.opens) || l.closes > sentences.length || l.opens < 1);
    add("Retention", bad.length === 0 ? "PASS" : "FAIL", "every loop opens before it closes", bad.length ? bad.map((l) => l.id).join(", ") : "ok");
    const biggest = [...loops].sort((a, b) => b.closes - b.opens - (a.closes - a.opens))[0];
    if (biggest) {
      const closeAt = secs[Math.min(sentences.length - 1, biggest.closes - 1)];
      add("Retention", total - closeAt <= 9 ? "PASS" : "WARN", "biggest loop pays off late", `loop ${biggest.id} closes at ~${closeAt.toFixed(0)} s of ${total.toFixed(0)} s (hold the main payoff for the last ~8 s)`);
      const earlyAll = loops.every((l) => secs[l.closes - 1] < total - 12);
      if (earlyAll) add("Retention", "WARN", "something stays open until the end", "all loops close early; viewers can leave before the finish");
    }
    if (map.twistSentence) {
      const pos = secs[map.twistSentence - 1] / total;
      add("Retention", pos >= 0.6 && pos <= 0.85 ? "PASS" : "WARN", "twist position", `${(pos * 100).toFixed(0)}% of runtime (aim 60-85%)`);
    } else add("Retention", "WARN", "twist defined", "set twistSentence in retention-map.json");
    const shots = new Set((map.beats || []).map((b) => (b.shot || "").trim().toLowerCase()).filter(Boolean));
    const need = Math.floor(total / ch.pacing.cutEverySeconds[1]);
    add("Retention", shots.size >= need ? "PASS" : shots.size >= Math.floor(need * 0.75) ? "WARN" : "FAIL", "shot plan covers the cut cadence", `${shots.size} distinct shots planned, need >= ${need} (a new shot every ${ch.pacing.cutEverySeconds.join("-")} s)`);
  }
}

const order = { FAIL: 0, WARN: 1, PASS: 2 };
const c = { PASS: 0, WARN: 0, FAIL: 0 };
rows.forEach((r) => c[r.status]++);
let md = `# Script check: ${slug}\n\n**${c.FAIL ? "REWRITE" : c.WARN ? "OK WITH NOTES" : "CLEAR"}** | ${c.PASS} pass, ${c.WARN} warn, ${c.FAIL} fail\n\n> Mechanical hygiene only. It cannot tell if the hook is surprising or honest.\n\n`;
for (const area of [...new Set(rows.map((r) => r.area))]) {
  md += `## ${area}\n| | Check | Detail |\n|---|---|---|\n`;
  rows.filter((r) => r.area === area).sort((a, b) => order[a.status] - order[b.status]).forEach((r) => (md += `| ${r.status} | ${r.label} | ${r.detail.replace(/\|/g, "/")} |\n`));
  md += "\n";
}
md += `## Judgement (agent/human completes before voice)\n- [ ] Hook archetype named (curiosity gap / stake / contrarian / number / in media res) and it is NOT a hook already saturated in topic research.\n- [ ] Hook is honest: the body pays off exactly what it promises.\n- [ ] Visual hook on mute: what is the first frame + 3-5 word headline?\n- [ ] Loop: does the last line invite the first? (design the final beat)\n- [ ] Escalation/re-hook around 5-8 s, then every 8-10 s (read the Retention table above: do the flagged stretches really lack a new question or reversal?).
- [ ] Open loops: list them. Is each one a question a viewer would genuinely wait for? Is the biggest one honestly paid off at the end?
- [ ] Twist: is it real, sourced, and not guessable from the hook?\n- [ ] CCN fit: does a new viewer get it with zero context?\n- [ ] Score the idea: CTR / AVD / AVP / Wow (1-10) and press-record excitement gate (viral-short-form-ideas/references/idea-evaluation.md).\n`;
fs.writeFileSync(P.scriptcheck, md);
console.log(md);
if (c.FAIL) process.exit(2);
