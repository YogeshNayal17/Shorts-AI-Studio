---
name: topic-selection
description: Pick the next Short topic for ANY niche with a retention-first, evidence-backed process modelled on how top creators choose ideas (curiosity gap, stakes, a first frame that stops the scroll, a real twist). Generates 20+ candidates from the channel profile, runs the hook-conception test, finds outlier demand with tools/outlier.mjs (YouTube Data API) or tools/topic-research.mjs (yt-dlp), scores with tools/topic-score.mjs, and returns a ranked shortlist of 5. Use when the user says "suggest a topic", "what should I make next", "find a viral topic", "is X a good topic", or asks to compare topics.
---

# Topic selection (stage 1 of `shorts-pipeline`)

Project `shorts-studio-v1.1/` (layout: `shorts-pipeline`). Read `<niche>/niche.json` first (niche, audience, `topicPillars`, `seedQueries`, hook archetypes, `sensitivities`). Output `<niche>/research/topics/<date>-shortlist.md`; the user picks. Then read the niche's topic skill (`<niche>/niche.json > skills.topic`, e.g. `myth-topic-selection`) and apply it on top: it holds the anchor rule, where to mine candidates and what to avoid for this niche.

## What the best idea pickers actually do (apply all)
1. **Title/promise first.** If you cannot say the video in one honest, intriguing sentence (a question, a number, a contradiction), cut the idea. Package before production.
2. **First frame.** Name the image on screen in the first 2 seconds. If it is a talking head or a title card, the idea is weak for this format. Best: a mundane thing doing something impossible, a scale shift, a disaster in progress.
3. **Stakes and scale.** Someone or something is at risk, or the number is shockingly large or small.
4. **A twist the viewer cannot guess** and that is sourceable. No twist, no payoff, no replay.
5. **Broad before niche.** Understood by a 13-year-old and a 45-year-old with no context. Jargon-free.
6. **Proof of demand from OTHER small channels** (outliers), not from big channels' normal views.
7. **A different angle if saturated.** Many near-identical titles = you need a new first frame or new twist.
8. **Series potential.** The ending naturally opens the next topic.
9. **Feasibility with our engine.** Can the 2D comic or the toon 3D theme show it in 6-12 shots without faces of real people?

## Procedure
1. **Candidates (20-25).** Mine from: profile pillars; Reddit and X discussion via Cursor WebSearch/XSearch ("what do people ask about <niche>", "TIL", "ELI5" threads); search autocomplete (`python -m yt_dlp "ytsearch5:<seed>"`); comments on outlier videos; `viral-short-form-ideas` (pillars x 8 formats); past winners in `<niche>/episodes/*/6-publish/RESULTS.md`.
2. **Hook-conception test (60 s each).** Write 3 hooks per candidate (`viral-hooks` archetypes). No sharp hook = cut.
3. **Sourceability gate.** Core claim traceable to a primary/reliable source (see `shorts-research` tiers). Reject if not.
4. **Demand + saturation evidence** for the top 10:
   - With a key: `node tools/outlier.mjs "<query>" "<query2>" --out <niche>/research/topics/<date>-<slug>-outliers.md`
   - Without: `node tools/topic-research.mjs "<query>" --n 12`
   Count outliers (factor >= 3) and estimate saturation (share of near-identical titles in the top results, 0-1). Say that the sample is biased.
5. **Score.** Write `<niche>/research/topics/<date>-candidates.json` (schema at the top of `tools/topic-score.mjs`), then `node tools/topic-score.mjs <niche>/research/topics/<date>-candidates.json --out <niche>/research/topics/<date>-shortlist.md`. Scores are honest 1-10 judgements; do not inflate to hit a threshold.
6. **Present 5** with: working title, best hook (+ archetype), the first frame, the twist, outlier evidence (URLs), 2 risks. Mark one LEAD and one BACKUP. Stop and ask which to pick.
7. Append the user's pick and reason to `<niche>/research/decisions.md`.

## Rules
- Never claim a topic "will go viral"; state the evidence and how strong it is.
- Never pick on raw views; views per subscriber and factor over the channel's median matter.
- Do not use sensitive or harmful subjects for shock; respect `sensitivities` and `bannedClaims`.
- Reddit: use public pages through WebSearch/WebFetch only; do not scrape or use unofficial APIs.
