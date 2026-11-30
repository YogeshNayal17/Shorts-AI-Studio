---
name: shorts-research
description: Niche-neutral domain research for a chosen Short topic. Gathers facts from the right source tier for the channel (scripture, science/medicine, history, tech, true events), separates sourced claims from folk or contested ones, finds vivid visual details and the audience angle, and writes a sourced FACTS.md. Use after a topic is picked and before scripting, or when the user asks to verify, fact-check or "research the topic".
---

# Shorts research -> `<niche>/episodes/<slug>/1-research/FACTS.md` (layout: `shorts-pipeline`)

Create the episode if missing: `node tools/new-episode.mjs <slug> "<Title>"` (makes all stage folders, run from `shorts-studio-v1.1/`). Keep raw notes and downloaded transcripts inside `1-research/`. Read `<niche>/niche.json` (`sourceHierarchy`, `sensitivities`, `bannedClaims`, `audience`). Then read the niche's research skill (`<niche>/niche.json > skills.research`, e.g. `myth-research`): it sets the source tiers, labelling and extra FACTS.md sections for this niche and wins over the generic tiers below.

## Source tiers by `sourceHierarchy`
- **science**: peer-reviewed papers and systematic reviews (PubMed, Google Scholar), then official bodies (WHO, NIH, CDC, NASA, ESA), then university explainers, then reputable science journalism. Blogs and YouTube are leads only.
- **history**: primary documents and archives, academic histories, museum/encyclopaedia entries with citations; Wikipedia only to find citations.
- **tech / business**: official docs, filings, primary announcements, then reputable reporting.
- **true events**: court records, official reports, at least two independent reputable outlets.
- Always: prefer the original source over a retelling; note dates; say "I could not verify X" instead of guessing.

## Procedure
1. Restate the topic as one question the video will answer. Collect 6-10 candidate facts using WebSearch/WebFetch (Cursor built-ins) and `youtube-research` for what competitors claim.
2. Classify every claim: **Sourced** (with URL), **Folk / popular belief** (word it as such), **Contested / dropped**. Record disagreements between sources and which version the video uses.
3. Numbers that will appear on screen need a URL each. Convert units to something visual and relatable (a bathtub, a bus, a football pitch).
4. Check `sensitivities` and `bannedClaims` from the profile; state them neutrally; no medical advice, no ridicule of beliefs.
5. Find the **twist**: the fact that contradicts what most viewers assume. That becomes the mid-video reversal.
6. Find 3-5 **visual details** that can be drawn or modelled (object, place, scale change, cross-section) and a **miniature/inside view** idea if the niche is science.
7. Write FACTS.md with sections: `## Sourced`, `## Folk / popular belief`, `## Contested / dropped`, `## Sources` (full URLs), `## Wording rules`, `## Audience angle` (anchor, common belief vs source, emotional core, quotable line, series hook, search name), `## Visual details`, `## Twist candidates`.

## Quality bar
- Every on-screen number/name is traceable to a URL in FACTS.md.
- The twist is real and sourced, not manufactured.
- The script gate (`tools/script-score.mjs`) later checks folk items are worded as folk; keep it honest.
- Stop after FACTS.md and ask: "OK to script?"
