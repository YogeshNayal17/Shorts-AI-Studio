---
name: myth-topic-selection
description: Pick the next topic for the mythology/unheard-stories Shorts channel using evidence. Generates candidate myths, checks real YouTube Shorts demand and saturation with tools/topic-research.mjs, filters by sourceability and visual potential, and returns a ranked shortlist with a recommended angle. Use when the user says "what should I make next", "suggest myths", "find a viral topic", "is X a good topic", or asks to compare topics.
---

# Myth topic selection

> Myth/scripture preset. The niche-neutral version is `topic-selection` (reads `niche.json`); this is the myth niche's topic skill: follow both, this one wins where they differ.

Niche: `shorts-studio-v1.1/myth/`. Output: a ranked shortlist in `myth/research/topics/` plus a one-paragraph recommendation. The user makes the final pick.

## Inputs to read first
- `viral-short-form-ideas` (pillars, mining, evidence filters) and its `references/idea-evaluation.md` (hook-conception test, CCN fit, CTR/AVD/AVP/Wow scoring, excitement gate, backup idea).
- `youtube-research` (yt-dlp search/transcripts) when you need to look inside a competitor Short.
- Past results: `myth/episodes/*/6-publish/RESULTS.md` (what actually worked on this channel beats any generic rule).

## Procedure
1. **Candidates (15-25).** Pillars for this channel: unheard myths, a surprising twist, a morally sharp choice, a strange object/place, a "who was X really" figure. Mine from: epics and Puranas (less-told characters), regional folk traditions, comments on competitor Shorts, search autocomplete (`python -m yt_dlp "ytsearch5:<seed>"` titles), and the channel's own comments. Drop anything you cannot source (step 3) or that needs real people's faces.
2. **Hook-conception test (60 s each).** Write 3 hooks per candidate. If none is sharp, cut the topic. Name each hook's archetype (`viral-hooks/references/hook-archetypes.md`).
3. **Sourceability gate.** Is there a primary text (Purana, epic critical edition, scripture translation, reputable academic) for the core of the story? Anything resting only on devotional blogs is "folk": allowed, but must be worded as folk. Reject topics that are sectarian-sensitive without a neutral framing, or that invent facts.
4. **Demand + saturation evidence.** For the top 8, run:
   `node tools/topic-research.mjs "<topic> story" "<local-name> <deity/epic>" --n 12`
   Read the report: outliers (small channel, big views) = the topic has pull; many near-identical titles = saturated hook, so the video needs a different angle; no results = either untapped or no demand (check Google/Instagram before trusting). Treat the sample as biased and say so. Try Hindi/regional-script queries too.
5. **Score** each survivor: CTR / AVD / AVP / Wow (1-10, `idea-evaluation.md`), plus Sourceable (Y/N), Visual (can comic art show it in 6 scenes?), Gap (angle not already in the top results). Keep a backup idea for every slot.
6. **Recommend** one lead + one backup with: working title, hook line (archetype), the angle that differs from competitors, 3 risks (sourcing/sensitivity/saturation), and the exact query/results that support it.

## Famous-anchor rule (added Nov 2026)
The first 7 Shorts leaned on obscure names (Yuyutsu, Shalya, Bhurishravas) and got little pull. From now on:
- Every candidate needs a **famous anchor** (Karna, Krishna, Arjuna, Draupadi, Bhishma, Abhimanyu, Hanuman, Shiva...) that a casual viewer recognises in the title. Obscure figures are allowed only framed through the anchor ("Karna's own charioteer betrayed him").
- Prefer a "common belief vs what the text says" twist, a moral dilemma, or "who was right?" framing.
- Rotate: at most 1 in 3 Shorts may be a minor-character profile. Favour 3-5 part series so each Short ends with a reason to come back.
- Score **Anchor** (1-10) as another column; reject Anchor < 6 unless the hook is exceptional.
- Check at least one query with the famous name alone to see demand, and compare views with the minor-character queries.

## Output format
`myth/research/topics/<date>-shortlist.md`: table (topic | hook archetype | demand evidence | saturation | sourceable | visual | score | verdict) + recommendation. Then ask the user to pick.

## Rules
- Never claim a topic "will go viral". Say what evidence supports it and how strong it is.
- Never pick on raw views alone; views-per-subscriber outliers and gap angles matter more.
- Record the user's pick and reason in `myth/research/decisions.md` so patterns accumulate (the user wants to turn repeated patterns into a rule later).
