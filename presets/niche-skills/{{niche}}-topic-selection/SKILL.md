---
name: {{niche}}-topic-selection
description: Niche overlay for choosing topics on the {{name}} channel. Says where to mine candidates, which saturation checks to run, what makes a topic sourceable and showable here, and what to avoid. Use together with the general topic-selection skill whenever the user asks for topic ideas, a shortlist, or "what should I make next" for {{name}}.
---

# {{name}}: topic selection overlay

Run the general `topic-selection` skill (in `shorts-studio-v1.1/skills/`) and apply the rules below on top. Niche profile: `shorts-studio-v1.1/{{niche}}/niche.json`; brief: `NICHE.md`. Write outputs to `{{niche}}/research/topics/`.

## What a good topic is here
TODO 3-5 sentences: the kind of story or fact that makes this audience stop, finish and send it to a friend. Name the recurring emotion (surprise, injustice, awe, fear, curiosity).

## The anchor rule
TODO what the viewer already knows and the hook must lead with (a famous name, a daily object, a common belief). Give 2 good and 2 bad examples for this niche.

## Where to mine candidates
- Seeds from `niche.json > seedQueries` and `topicPillars`.
- TODO communities / forums / subreddits / channels where this audience asks questions.
- TODO recurring question formats ("TIL", "ELI5", "who was", "why does").
- Past results: `{{niche}}/research/decisions.md` and `episodes/*/6-publish/RESULTS.md`.

## Saturation and demand checks
- `node tools/topic-research.mjs "<query>" --niche {{niche}}` (no key, yt-dlp) or `node tools/outlier.mjs` (free YouTube API key).
- TODO what counts as saturated for this niche (e.g. more than N Shorts above X views from big channels with the same angle) and what counts as a gap.

## Filters (a candidate must pass all)
1. **Sourceable**: a source from the top two tiers in `{{niche}}-research` exists.
2. **Showable**: can be told with the 3D toon kit using characters/props in `{{niche}}/library/assets` or ones we can build. TODO list what is easy and what is hard here.
3. **Safe**: respects `niche.json > sensitivities` and `bannedClaims`.
4. **Twist**: there is a real reversal or number shock that can land at 70-80% of the runtime.

## Ranking tweaks
TODO any weights that differ from the default rubric in `tools/topic-score.mjs` (e.g. favour evergreen over trending).

## Hard no's
TODO topics or angles never to do on this channel.
