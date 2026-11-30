---
name: shorts-evaluate
description: Evaluate a Short at three gates - script (before voice), build/video (before posting), and post-publish learning - using tools/script-score.mjs, tools/review.mjs and the vyral hook, VVSA and platform checklists. Produces SCRIPTCHECK.md, REVIEW.md and RESULTS.md with pass/warn/fail and a human judgement list. Use when the user asks "is this good", "will this work", "review/score the video", "virality check", or before any upload.
---

# Shorts evaluate (hygiene + judgement, never prediction)

Project: `shorts-studio-v1.1/` (layout: `shorts-pipeline`). There is no reliable virality predictor. This skill measures what is measurable, forces the judgement calls, and learns from real results.

## Gate 1 - script (before voice credits)
`node tools/script-score.mjs <slug>` -> `<niche>/episodes/<slug>/2-script/SCRIPTCHECK.md`. Then run the judgement list in that file using:
- `viral-hooks/assets/hook-checklist.md` (core pass-fail, three-layer, anti-pattern sweep),
- `viral-short-form-ideas/references/idea-evaluation.md` (CTR / AVD / AVP / Wow, CCN, excitement gate),
- the topic report's saturation section (is this hook what everyone already uses?).
Do not proceed with any FAIL.

## Gate 2 - built video (before posting)
`node tools/build.mjs <slug> --render` runs `tools/review.mjs` before and after render -> `<niche>/episodes/<slug>/5-video/REVIEW.md`. `node tools/sync-check.mjs <slug>` must print SYNC OK on the rendered video.
Checks: voice start, hook length/tension/named entity, headline in the first 1.5 s, speech rate, length, dead air, sentence length, tail, scene length/cut rate, headline coverage/read time, captions, hyperframes check errors, safe zones, and on the mp4: motion density, static frames, frozen picture, loudness (LUFS), true peak, silence.
Then apply `viral-youtube-shorts/assets/shorts-vvsa-checklist.md` by LOOKING at the video and snapshots (`plugin-cli.mjs snapshot --at ...`): first frame is the hook, on-screen text on frame 1 readable on mute, a shot reset every 2-4 s, payoff before the drop-off point, last beat loops, captions in the middle third, nothing important in the top 20 % / bottom 25 %, contrast (text and key objects must separate from the background; fix colours, do not waive).
**Clutter check (required, look at a snapshot of EVERY scene, especially the last):** at most 3 distinct shapes (banner, hero, one supporting object); no two focal objects overlapping; backdrop dimmed when something new enters; hero and banner not in the same box; nothing meaningful in the bottom 1400+ zone. If a frame fails, move/scale/remove objects (see "Composition rules" in `shorts-script`), re-snapshot, do not waive.
Platform fit: `viral-youtube-shorts`, `viral-tiktok-content`, `viral-instagram-reels` SKILL.md (completion-rate math, sends, originality/watermark rules).
Waivers only with a written reason in `episode.json > review.waive`.

## Gate 3 - after publishing (learning loop)
After 24-48 h write `<niche>/episodes/<slug>/6-publish/RESULTS.md`: YouTube VVSA (swiped-away vs viewed), retention curve shape (3 s cliff / slow bleed / late cliff, see `viral-youtube-shorts/references/shorts-retention.md`), Engaged Views, likes/comments/sends/shares; TikTok completion + shares; IG sends per reach. Diagnose with `viral-*/references/diagnose-flop.md` or `shorts-retention.md`, map each finding to a fix in the template/script rules, and add repeating patterns to `<niche>/research/decisions.md` (the user will later turn stable patterns into rules).

## Reporting
Show the user the gate status, the three biggest risks, and what was NOT measured. Never present the checklist score as a predicted view count.
