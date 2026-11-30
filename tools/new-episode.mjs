// node tools/new-episode.mjs <slug> "<Title>" [--niche <name>]  -> creates <niche>/episodes/<slug>/ (staged folders, see epPaths in common.mjs) with stubs from niche.json
import fs from "node:fs";
import path from "node:path";
import { epPaths, writeJson, loadNiche, nicheName, nicheDir } from "./common.mjs";

const [slug, title = slug] = process.argv.slice(2);
if (!slug) throw new Error('usage: node tools/new-episode.mjs <slug> "<Title>"');
const niche = nicheName();
const ch = loadNiche(niche);
if (ch.setup?.status === "draft") throw new Error(`Niche "${niche}" is still a draft. Finish its setup first (skill niche-setup), then: node tools/niche.mjs ready ${niche}`);
const root = path.join(nicheDir(niche), "episodes", slug);
if (fs.existsSync(root)) throw new Error("episode already exists: " + root);
fs.mkdirSync(root, { recursive: true });
const P = epPaths(slug, { create: true, niche });
const [w0, w1] = ch.pacing.targetWords;
fs.writeFileSync(
  P.script,
  `# ${title}\n# Niche: ${ch.name || ch.id} (${ch.id}). One paragraph per beat. Lines starting with # are ignored. ${w0}-${w1} words (video length follows the voice, about 0.55 s/word with Gemini).\n# Hook first. Explain every term on first use. Re-hook every ${ch.pacing.reHookEverySeconds.join("-")} s. Hold the payoff for the end. Mark folk/uncertain claims in the wording.\n\nWrite the hook here.\n`
);
fs.writeFileSync(
  P.facts,
  `# ${title} - fact sheet\n\n## Sourced\n- \n\n## Folk / retelling (say so in the script)\n- \n\n## Contested / dropped\n- \n\n## Sources\n- \n\n## Wording rules\n- \n\n## Audience angle\n- Anchor:\n- Common belief vs the source:\n- Emotional core:\n- Quotable line:\n- Series hook:\n- Search name:\n`
);
writeJson(P.episode, {
  slug,
  title,
  niche: ch.id,
  theme: ch.visual.theme,
  hero: "",
  music: { drone: true, volume: 0.35 },
  voice: { provider: ch.narrator.provider, id: ch.narrator.voice },
  beats: [],
});
console.log(
  `created ${niche}/episodes/${slug}/ (theme ${ch.visual.theme})\n` +
    `  1-research/   FACTS.md\n  2-script/     script.txt (+ voice-script.txt, retention-map.json, HOOKS.md)\n  3-voice/      voice, words, takes/\n  4-assets/     cast.json, sheet/\n  5-video/      shots.json, audio/, previews/, project/\n  6-publish/    PUBLISH.json, thumbnails/\n  output/       the finished files to upload\n` +
    `next: research -> node tools/script-score.mjs ${slug} -> node tools/voice.mjs ${slug} --audition -> node tools/assets-sheet.mjs ${slug} -> node tools/build.mjs ${slug} --preview`
);
