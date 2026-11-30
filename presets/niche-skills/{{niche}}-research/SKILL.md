---
name: {{niche}}-research
description: Niche overlay for fact research on the {{name}} channel. Defines the source tiers that count here, how to label folk, disputed or opinion material, and the extra FACTS.md sections this niche needs. Use together with the general shorts-research skill after a topic is chosen and before scripting for {{name}}.
---

# {{name}}: research overlay

Run the general `shorts-research` skill and apply the rules below. Output: `{{niche}}/episodes/<slug>/1-research/FACTS.md`. Profile: `niche.json > sourceHierarchy`, `sensitivities`, `bannedClaims`.

## Source tiers (best first)
1. TODO primary sources for this niche (original text, paper, record, filing, interview).
2. TODO strong secondary sources (academic works, official bodies, major reference works).
3. TODO acceptable context (reputable journalism, museum or encyclopaedia entries with citations).
4. Leads only, never citations: blogs, social posts, other YouTube Shorts.

## Labelling
- **Sourced**: has a URL or citation in tier 1-2.
- **Folk / popular belief / retelling**: say so in the script ("folk tellings say").
- **Contested**: record the disagreement and which version the video uses.
- TODO niche-specific labels (e.g. "legend", "unverified claim", "company statement").

## Numbers and names on screen
Every number, date and name that appears on screen has its own URL in FACTS.md. Convert units to something visual for this audience: TODO examples.

## Extra FACTS.md sections for this niche
In addition to the standard sections (`## Sourced`, `## Folk / retelling`, `## Contested / dropped`, `## Sources`, `## Wording rules`, `## Audience angle`, `## Visual details`, `## Twist candidates`):
- TODO e.g. `## Pronunciations`, `## Timeline`, `## Who is who`.

## Red flags (stop and re-check)
TODO claims that are commonly repeated but wrong in this niche; sensitive areas from `niche.json > sensitivities`; anything that sounds like advice (medical, legal, financial).

## Done when
Every on-screen claim traces to FACTS.md, the twist is real and sourced, and the user has answered "OK to script?".
