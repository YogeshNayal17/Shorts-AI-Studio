---
name: {{niche}}-style
description: The creative rules for the {{name}} channel: narrator persona and voice direction, script wording, hook rule, visual look and recurring assets, thumbnail style, and publish style. Read this before writing a script, designing assets, building shots, making thumbnails, or writing titles and captions for {{name}}.
---

# {{name}}: style guide (the niche's prompts and taste)

General mechanics live in the studio skills (`shorts-script`, `shorts-assets`, `shorts-animation`, `shorts-publish-metadata`). This file only holds what is specific to {{name}}. Numbers (pacing, palette, narrator) are in `niche.json`; this is the reasoning behind them.

## Narrator and voice direction
- Persona: TODO (copy `niche.json > persona`, then expand: who is talking to whom).
- Delivery tags that work for this niche: TODO e.g. `[style: hushed, measured]` on setups, `[style: slow, heavy]` on the twist.
- Pronunciations to pin (also add to `tools/tts/pronunciations.json` if the voice gets them wrong): TODO.

## Script wording
- Hook rule: TODO (copy `niche.json > hook.rule` and give 3 example hooks that fit this channel).
- Vocabulary level and sentence length: TODO.
- Words and phrases never used: TODO (jargon, clickbait the audience distrusts, anything off-brand).
- How common belief vs truth is framed: TODO.
- Ending: TODO (loop back to the first line, or tease a planned next episode listed in `research/series.md`).

## Visual look (toon3d)
- Palette and mood: TODO (the hex values live in `niche.json > visual.look`).
- Sets used most (stage, room, void, forest, city, tube, plain): TODO.
- Recurring characters and how each is recognised at thumbnail size (silhouette first, colour second): TODO.
- Recurring props and objects to keep in the library: TODO.
- Camera feel: TODO (e.g. slow pushes on reveals, whips on re-hooks).
- Never show: TODO.

## Asset conventions
- Library: `{{niche}}/library/assets/<id>.json`. Id style: lowercase, one word where possible.
- How to depict sensitive subjects: TODO (real people, deities, brands, medical situations).
- Every asset sheet is shown to the user and approved before any video is built.

## Thumbnails
- Layout that works here: TODO (face + 3-word text / scene + arrow / versus).
- Text rules: at most 3 words, readable at 150 px, nothing in the bottom quarter.

## Publish style
- Title pattern: TODO. Series name and numbering: TODO.
- Hashtags: `niche.json > publish.hashtags` (3-5 per platform).
- Pinned comment: TODO (a one-word-answer question that fits this audience).
- Disclosure: AI voice and visuals are disclosed on every platform.

## Lessons learned (append after each episode; promote repeating patterns to rules above)
- (none yet)
