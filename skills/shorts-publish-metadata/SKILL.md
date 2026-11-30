---
name: shorts-publish-metadata
description: Generate upload metadata for one finished Short across YouTube Shorts, TikTok and Instagram Reels - titles, captions/descriptions, hashtags, pinned/first comments, on-screen hook, cover frame, long-form bridge and AI-disclosure notes - validate it against platform limits with tools/publish-meta.mjs, and output a copy-paste PUBLISH.md. Use when a video is rendered and the user asks for titles, captions, hashtags, descriptions, upload text, or "metadata".
---

# Shorts publish metadata

Project: `shorts-studio-v1.1/` (layout: `shorts-pipeline`). Input: finished episode (`2-script/script.txt`, `1-research/FACTS.md`, topic report, `5-video/REVIEW.md`). Output, all in `<niche>/episodes/<slug>/6-publish/`: `PUBLISH.json` (you write it) -> `node tools/publish-meta.mjs <slug> --cover 3` -> `PUBLISH.md`, `thumbnails/cover.png`. The tool then copies `PUBLISH.md` and `thumbnails/` into `output/` next to the final mp4: `output/` is the only folder the user opens to upload.

## Read first
`viral-captions-and-ctas` (SKILL.md, `references/caption-craft.md`, `hashtag-reality.md`, `ctas-that-work.md`, `pinned-comments.md`, `on-screen-text.md`, `anti-patterns.md`, `assets/bait-check.md`, `caption-template.md`, `pinned-comment-template.md`) and the platform skills `viral-youtube-shorts`, `viral-tiktok-content`, `viral-instagram-reels` (search/shelf, caption and search).

## Rules distilled from those references (the validator enforces them)
- **YouTube Shorts:** title <= 100 chars but only ~40 show, so put the primary keyword in the first 40 chars; no hashtags in the title; description <= 5000 with keyword + hook in the first ~125 chars; 3-5 hashtags in the description including `#Shorts` (more than 15 total are all ignored); pinned comment (heart + pin). CTA is the long-form bridge by topic, not "subscribe".
- **TikTok:** caption cap 4000 but visible ~80-100 chars; keyword in the first 100-150 chars; 3-5 niche hashtags, never #fyp/#viral/#foryou; one primary action.
- **Instagram Reels:** caption <= 2200, sweet spot 150-300, first ~125 chars are the headline; 3-5 niche hashtags in the caption (hashtags do not boost reach); design for sends ("send this to someone who...").
- No engagement bait ("comment YES", "like if", "follow for more"); one primary action per platform; do not echo the on-screen hook verbatim.
- Honest packaging: the title/thumbnail promise must be what the first 3 seconds and the body deliver.

## Reach rules (defaults for an English-language channel; the niche's `<niche>-style` skill overrides or extends them: read it first for title pattern, channel line, hashtags and pinned-comment style)
- **Title leads with the known anchor and a curiosity or twist**, e.g. "Why <famous name> wanted <thing> (<topic keyword>)", not "<obscure name>: the <topic> story". The keyword is what people search; the obscure name goes second.
- **YouTube description is short and human**: line 1 = hook (<=125 chars, keyword in it), line 2 = one sentence of context, line 3 = the channel statement from `NICHE.md` (a plain statement, not "subscribe now"), then 3-5 hashtags incl. #Shorts. No section numbers or citations in the description (they go in the pinned comment). Keep a one-line honesty note only when folk or unverified material is used.
- **Pinned comment**: starts with a question that invites an opinion in 1 word ("<A> or <B>: who was right?"), then a short sourcing line. Reply to every comment in the first hour.
- **Series framing**: name the series in the title or first line when applicable ("<Series name> #8") and tease the next story in the pinned comment.
- **Instagram**: first line is the hook with the famous name; second line is the send-to-a-friend prompt; 3-5 niche hashtags. Reels cover = the 9:16 thumbnail with 3-5 words.
- **Cover/on-screen hook** also carries the famous name or a visible twist.
- Test one variable per batch (title style) and record it in `<niche>/episodes/<slug>/6-publish/RESULTS.md` so the next batch uses what worked.

## Procedure
1. Pick the primary keyword (the name people search, plus a spelling variant in a hashtag). Confirm with `tools/topic-research.mjs` titles if unsure.
2. Write 3 title options per the hook archetype; choose one; keep a keyword-first version for search and a curiosity version for the feed, justify the pick.
3. Write caption/description per platform (different text, not copy-paste), a pinned comment that adds the sourcing note and one honest question ("Which version did you hear?"), on-screen hook (3-7 words), cover frame time.
4. Add `ai_disclosure: true` when voice or visuals are synthetic and note where to set the platform label; `credits` list (voice, art, SFX). Mention folk-vs-sourced status in the description for credibility.
5. Run `node tools/publish-meta.mjs <slug> --cover 3`; fix every FAIL, read WARNs. Show the user PUBLISH.md and the cover frame.

## Thumbnails (stage 7 of `shorts-pipeline`): use `tools/thumbnail3d.mjs`
Frame-crop thumbnails looked weak (a small picture inside a frame). Default now: `PUBLISH.json > thumb3d = { hero, chariot?, horses?, palette?, variants: [ {layout:"face", text, sub, mood, exaggerate}, {layout:"scene", text, sub, mood}, {layout:"versus", left, right, moodL, moodR} ] }`, then `node tools/thumbnail3d.mjs <slug>`. It renders the approved 3D assets with an exaggerated expression on a sunburst, huge outlined type (<= 3 words), a red ring + arrow on the scene variant, VS split on the third. The text must be the video's hook in <= 3 words and must be explained by the first 5 seconds (no thumbnail promise the video does not pay off). Look at `thumbs-mobile.png` at 150 px and judge honestly. Outputs land in `6-publish/thumbnails/` (`thumbnail-a/b/c.png` 9:16, `-wide.png` 16:9, `thumbs-mobile.png`); `publish-meta.mjs` copies them to `output/thumbnails/`. Frame-crop and hand-made comic covers are retired (they looked weak).



## Upload
This skill prepares metadata only. Uploading needs the user's own accounts (YouTube Studio / API OAuth, TikTok, Instagram). Do not store credentials; ask before any automated upload and use official APIs.
