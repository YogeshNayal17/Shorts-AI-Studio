// Validate PUBLISH.json against platform rules and write copy-paste PUBLISH.md (+ optional cover frame).
//   node tools/publish-meta.mjs <slug> [--cover 3.0]
// PUBLISH.json shape (the agent writes it, see skill shorts-publish-metadata):
// { "youtube": {title, description, hashtags[], pinned_comment, primary_keyword},
//   "tiktok": {caption, hashtags[], pinned_comment, primary_keyword},
//   "instagram": {caption, hashtags[], first_comment, primary_keyword},
//   "on_screen_hook": "3-7 words", "long_form_bridge": "title or none", "ai_disclosure": true, "credits": ["..."] }
// Rules come from the vyral viral-captions-and-ctas references (hashtag-reality, caption-craft).
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { epPaths } from "./common.mjs";

const args = process.argv.slice(2);
const slug = args[0];
if (!slug) throw new Error("usage: node tools/publish-meta.mjs <slug> [--cover seconds]");
const E = epPaths(slug, { create: true });
const P = JSON.parse(fs.readFileSync(E.publishJson, "utf8"));
const rows = [];
const add = (area, status, label, detail = "") => rows.push({ area, status, label, detail });
const GENERIC = /^#?(fyp|foryou|foryoupage|viral|trending|explore|instagood|love|reels|reel|shorts?video|fypシ)$/i;
const tags = (a) => (a || []).map((t) => (t.startsWith("#") ? t : "#" + t));
// append hashtags once; skip if the text already ends with them
const withTags = (text, list) => {
  const t = (text || "").trim(), line = tags(list).join(" ");
  return tags(list).every((h) => t.includes(h)) ? t : t + "\n\n" + line;
};
const kw = (s, k) => k && s.toLowerCase().includes(k.toLowerCase());
const BAIT = /(comment (yes|"?yes"?|below)|link in bio for|dm me|share (this )?if you|tag (a )?friend|like if|subscribe (now|to)|follow for)/i;

function hashtagChecks(area, list, { required, where }) {
  const t = tags(list);
  add(area, t.length >= 3 && t.length <= 5 + (required ? 1 : 0) ? "PASS" : t.length <= 15 ? "WARN" : "FAIL", "hashtag count", `${t.length} (${where}: 3-5${required ? " plus " + required : ""})`);
  const bad = t.filter((x) => GENERIC.test(x));
  add(area, bad.length ? "FAIL" : "PASS", "no generic hashtags", bad.length ? bad.join(" ") + " carry no signal" : "niche only");
  if (required) add(area, t.some((x) => x.toLowerCase() === required.toLowerCase()) ? "PASS" : "FAIL", `${required} present`);
}

if (P.youtube) {
  const y = P.youtube;
  add("YouTube", y.title && y.title.length <= 100 ? "PASS" : "FAIL", "title <= 100 chars", `${(y.title || "").length}`);
  add("YouTube", kw((y.title || "").slice(0, 40), y.primary_keyword) ? "PASS" : "WARN", "keyword in first 40 chars of title (only ~40 show on the tile)", y.primary_keyword || "no primary_keyword");
  add("YouTube", !/#/.test(y.title || "") ? "PASS" : "WARN", "no hashtags in the title (they appear above it from the description)");
  add("YouTube", (y.description || "").length <= 5000 ? "PASS" : "FAIL", "description <= 5000", `${(y.description || "").length}`);
  add("YouTube", kw((y.description || "").slice(0, 125), y.primary_keyword) ? "PASS" : "WARN", "keyword in first 125 chars of description");
  hashtagChecks("YouTube", y.hashtags, { required: "#Shorts", where: "description" });
  add("YouTube", /\b(parva|section [IVXLC\d]+|ganguli|translation)\b/i.test(y.description || "") ? "WARN" : "PASS", "no parva/section/translator notes in description (put them in the pinned comment)");
  add("YouTube", (y.description || "").length <= 700 ? "PASS" : "WARN", "description is short and human (<= ~700 chars)", `${(y.description || "").length}`);
  add("YouTube", BAIT.test((y.title || "") + (y.description || "")) ? "WARN" : "PASS", "no engagement-bait phrases");
  add("YouTube", y.pinned_comment ? "PASS" : "WARN", "pinned comment prepared");
}
if (P.tiktok) {
  const t = P.tiktok;
  add("TikTok", (t.caption || "").length <= 4000 ? "PASS" : "FAIL", "caption <= 4000", `${(t.caption || "").length}`);
  add("TikTok", (t.caption || "").split("\n")[0].length <= 100 ? "PASS" : "WARN", "visible line <= ~80-100 chars", `${(t.caption || "").split("\n")[0].length}`);
  add("TikTok", kw((t.caption || "").slice(0, 150), t.primary_keyword) ? "PASS" : "WARN", "keyword in first 100-150 chars");
  hashtagChecks("TikTok", t.hashtags, { where: "caption" });
  add("TikTok", BAIT.test(t.caption || "") ? "WARN" : "PASS", "no engagement-bait phrases");
}
if (P.instagram) {
  const i = P.instagram;
  add("Instagram", (i.caption || "").length <= 2200 ? "PASS" : "FAIL", "caption <= 2200", `${(i.caption || "").length}`);
  const l = (i.caption || "").length;
  add("Instagram", l >= 100 && l <= 300 ? "PASS" : "WARN", "caption 150-300 sweet spot", `${l}`);
  add("Instagram", (i.caption || "").split("\n")[0].length <= 125 ? "PASS" : "WARN", "visible line <= ~125 chars");
  hashtagChecks("Instagram", i.hashtags, { where: "caption" });
  add("Instagram", BAIT.test(i.caption || "") ? "WARN" : "PASS", "no engagement-bait phrases");
}
const words = (P.on_screen_hook || "").trim().split(/\s+/).filter(Boolean).length;
add("Package", words >= 3 && words <= 7 ? "PASS" : "WARN", "on-screen hook 3-7 words", `"${P.on_screen_hook || ""}"`);
add("Package", P.ai_disclosure === true ? "PASS" : "WARN", "AI/synthetic content disclosure decided", "label AI voice/visuals where the platform asks (YouTube altered/synthetic setting, TikTok AI label)");
add("Package", P.long_form_bridge ? "PASS" : "WARN", "long-form bridge named (or 'none')");
const thumbs = ["a", "b", "c"].filter((k) => fs.existsSync(path.join(E.thumbs, `thumbnail-${k}.png`)));
add("Package", thumbs.length === 3 ? "PASS" : "WARN", "3 thumbnail variants generated", thumbs.length ? thumbs.join(", ") : `run: node tools/thumbnail3d.mjs ${slug}`);
if (P.thumb?.text) { const n = P.thumb.text.trim().split(/\s+/).length; add("Package", n <= 3 ? "PASS" : "WARN", "thumbnail text <= 3 words (tools/thumbnail3d.mjs trims it)", `"${P.thumb.text}"`); }
add("Package", fs.existsSync(path.join(E.thumbs, "thumbs-mobile.png")) ? "PASS" : "WARN", "mobile-size legibility strip exists (thumbs-mobile.png): open it and read the words at 150 px");

const order = { FAIL: 0, WARN: 1, PASS: 2 };
const c = { PASS: 0, WARN: 0, FAIL: 0 };
rows.forEach((r) => c[r.status]++);
let md = `# Publish pack: ${slug}\n\n**${c.FAIL ? "FIX BEFORE POSTING" : c.WARN ? "OK WITH NOTES" : "READY"}** | ${c.PASS} pass, ${c.WARN} warn, ${c.FAIL} fail\n\n`;
const block = (title, body) => (body ? `### ${title}\n\`\`\`\n${body}\n\`\`\`\n\n` : "");
if (P.youtube) md += `## YouTube Shorts\n${block("Title", P.youtube.title)}${block("Description", withTags(P.youtube.description, P.youtube.hashtags))}${block("Pinned comment", P.youtube.pinned_comment)}`;
if (P.tiktok) md += `## TikTok\n${block("Caption", withTags(P.tiktok.caption, P.tiktok.hashtags))}${block("Pinned comment / reply", P.tiktok.pinned_comment)}`;
if (P.instagram) md += `## Instagram Reels\n${block("Caption", withTags(P.instagram.caption, P.instagram.hashtags))}${block("First comment", P.instagram.first_comment)}`;
const thumbMd = thumbs.length ? `## Thumbnails\n${thumbs.map((k) => `- Variant ${k.toUpperCase()}: thumbnail-${k}.png (9:16) and thumbnail-${k}-wide.png (16:9)`).join("\n")}\n- thumbs-mobile.png shows all three at phone size. Pick one by the 150 px test: readable words, one clear hero, nothing important in the bottom quarter.\n- Use the 9:16 file where the platform lets you set a Shorts/Reels/TikTok cover; use the -wide file for a YouTube long-form bridge video. A/B the two best variants across your next two posts and write the winner in 6-publish/RESULTS.md.\n\n` : "";
md += thumbMd;
md += `## Package\n- On-screen hook: ${P.on_screen_hook}\n- Long-form bridge: ${P.long_form_bridge || "none"}\n- Credits: ${(P.credits || []).join("; ") || "none"}\n\n## Checks\n`;
for (const area of [...new Set(rows.map((r) => r.area))]) {
  md += `### ${area}\n| | Check | Detail |\n|---|---|---|\n`;
  rows.filter((r) => r.area === area).sort((a, b) => order[a.status] - order[b.status]).forEach((r) => (md += `| ${r.status} | ${r.label} | ${String(r.detail).replace(/\|/g, "/")} |\n`));
  md += "\n";
}
md += `## Upload checklist\n- [ ] Upload ${slug}.mp4 (9:16, no watermarks). Set YouTube "altered/synthetic content" honestly.\n- [ ] Paste title/caption + hashtags. Pin the comment within 30-60 min.\n- [ ] Cover: thumbnail-a/b/c.png (9:16, from tools/thumbnail3d.mjs) for Reels/TikTok/Shorts cover; thumbnail-*-wide.png (16:9) for a YouTube long-form bridge. cover.png (a plain frame) is a fallback. On-screen hook must read on mute.\n- [ ] After 24-48 h read VVSA / retention (YouTube), completion + sends (IG), completion (TikTok). Note the learnings in ${E.niche}/episodes/${slug}/6-publish/RESULTS.md.\n`;
fs.writeFileSync(E.publishMd, md);
// finished files for upload, in one place: output/
fs.mkdirSync(path.join(E.output, "thumbnails"), { recursive: true });
fs.copyFileSync(E.publishMd, path.join(E.output, "PUBLISH.md"));
for (const f of fs.existsSync(E.thumbs) ? fs.readdirSync(E.thumbs) : []) if (/\.(png|jpg)$/.test(f)) fs.copyFileSync(path.join(E.thumbs, f), path.join(E.output, "thumbnails", f));
const ci = args.indexOf("--cover");
if (ci >= 0) {
  const mp4 = path.join(E.output, `${slug}.mp4`);
  if (fs.existsSync(mp4)) spawnSync("ffmpeg", ["-y", "-v", "error", "-ss", args[ci + 1] || "3", "-i", mp4, "-frames:v", "1", path.join(E.thumbs, "cover.png")]);
}
console.log(md);
if (c.FAIL) process.exit(2);
