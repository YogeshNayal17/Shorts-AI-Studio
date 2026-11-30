---
name: myth-research
description: Research and fact-check a myth or story for a Short and produce a sourced FACTS.md that separates primary-text claims from folk retellings, with links and wording guidance. Use after a topic is chosen and before writing the script, or when the user asks to verify, source, or fact-check a myth claim.
---

# Myth research -> FACTS.md

> Myth/scripture preset. The niche-neutral version is `shorts-research` (reads `niche.json`); this is the myth niche's research skill: follow both, this one wins where they differ.

Niche: `shorts-studio-v1.1/myth/`. Output: `myth/episodes/<slug>/1-research/FACTS.md` (create the episode with `node tools/new-episode.mjs <slug> "<Title>"` if it does not exist).

## Source hierarchy (highest first)
1. Primary text in translation: critical editions (e.g. BORI Mahabharata), Puranas (wisdomlib, dvaipayana.net, Archive.org translations), Vedas/Upanishads, regional epics.
2. Scholarly secondary: university presses, encyclopedic dictionaries (Bakker, Dictionary of Puranas), peer-reviewed articles.
3. Reputable reference (Wikipedia only to find citations, never as the final source).
4. Devotional/temple sites and blogs: usable ONLY as evidence of a tradition ("folk/devotional telling"), never as evidence of scripture.

## Procedure
1. Search the story name in several spellings (Barbarika/Barbarik/Barbareek; local scripts). Find where it actually appears: which text, chapter, verse.
2. Classify every claim you might use:
   - **Sourced**: in a primary text. Give text + chapter + link.
   - **Folk / retelling**: only in tradition. Give the tellings that disagree.
   - **Unverified / contested**: drop it, or flag as contested.
3. Note variant conflicts (who gave the weapon, who the mother was, the ending). Choose the version for the Short deliberately and say which.
4. Check sensitivities: living worship traditions (Khatu Shyam, Ayyappa, etc.), caste/sect claims, real shrines. State facts neutrally; no ridicule, no invented dialogue presented as scripture.
5. Write FACTS.md with exactly these sections: `## Sourced (primary text)`, `## Folk / retelling (say so in the script)`, `## Contested / dropped`, `## Sources` (full URLs), `## Wording rules` (e.g. "say 'folk tellings say' once near the start"; "never say 'the Mahabharata says' for folk parts").
6. **Audience angle (added Nov 2026 after weak reach).** The channel is English-language for a broad Indian/diaspora audience that knows the big names (Karna, Krishna, Arjuna, Draupadi, Bhishma, Abhimanyu, Hanuman, Shiva) and not the minor ones. Add a section `## Audience angle` to FACTS.md (after `## Wording rules`) with:
   - **Famous anchor**: the well-known figure the story connects to. The hook and title must lead with this name, not the obscure one.
   - **Common belief vs the text**: what most viewers assume, and what the source actually says (the best honest twist).
   - **Emotional core**: one line (betrayal, loyalty, injustice, a promise, a curse, sacrifice).
   - **Quotable line**: one sourced line or paraphrase worth putting in the hook.
   - **Series hook**: the next story this one naturally leads into (for "part 2 / tomorrow" endings).
   - **Search name**: the spelling people actually type, plus 2 variants.
   Keep section numbers and translator notes inside FACTS.md and the pinned comment only; do not plan to put them in the description.
7. Pull 2-3 vivid, true details that make visuals (objects, places, numbers) for the script and the comic scenes.

## Quality bar
- `## Audience angle` is filled and its famous anchor is a name a casual viewer already knows.
- Every number/name that will appear on screen is traceable to a link in FACTS.md.
- The script check (`tools/script-score.mjs`) fails if FACTS.md lists folk items and the script does not word them as folk. Keep that honest, do not game it.
- Say "I could not verify X" instead of guessing. Do not fabricate verse numbers.
