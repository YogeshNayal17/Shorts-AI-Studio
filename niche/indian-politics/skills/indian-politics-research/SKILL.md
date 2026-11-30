---
name: indian-politics-research
description: Niche overlay for fact research on the Indian Politics channel. Defines the source tiers that count here, how to label folk, disputed or opinion material, and the extra FACTS.md sections this niche needs. Use together with the general shorts-research skill after a topic is chosen and before scripting for Indian Politics.
---

# Indian Politics: research overlay

Run the general `shorts-research` skill and apply the rules below. Output: `indian-politics/episodes/<slug>/1-research/FACTS.md`. Profile: `niche.json > sourceHierarchy`, `sensitivities`, `bannedClaims`.

## Source tiers (best first)
1. **Primary official records**: Constitution of India (`legislative.gov.in` / `constitutionofindia.net`), Lok Sabha & Rajya Sabha official records (`sansad.in`), Election Commission of India (`eci.gov.in`), Supreme Court of India judgments (`sci.gov.in`), Press Information Bureau (`pib.gov.in`), Gazette of India.
2. **Strong secondary research**: PRS Legislative Research (`prsindia.org`), Law Commission of India reports, Union Budget documents, peer-reviewed constitutional/political history works.
3. **Acceptable context**: Reputable national journalism (The Hindu, Indian Express, PTI, Mint, BBC) for timeline context or verbatim parliamentary quotes, with named URLs.
4. **Leads only, never citations**: Blogs, Wikipedia, social media posts, podcasts, or other YouTube Shorts.

## Labelling
- **Sourced**: backed by a direct URL/citation in Tier 1–2 (or Tier 3 for dated historical events).
- **Folk / popular belief**: common civic myths (e.g., "President can veto anything" or "NOTA cancels elections"); label clearly as popular belief before contrasting with the rule.
- **Contested**: constitutional grey areas, pending court challenges, or disputed political motives; record both sides neutrally and state which factual scope the Short uses.
- **Historical account**: post-independence political memoirs/archives; attribute to the named source, never as omniscient fact.

## Numbers and names on screen
Every article number, seat count, vote margin, court count, date, and rupee figure on screen must have its own URL in `FACTS.md`. Convert large numbers into visual comparisons for young viewers (e.g., "543 seats = 272 majority line", "₹100 tax split into exact shares", "25 High Courts across 28 states + 8 UTs").

## Extra FACTS.md sections for this niche
In addition to the standard sections (`## Sourced`, `## Folk / retelling`, `## Contested / dropped`, `## Sources`, `## Wording rules`, `## Audience angle`, `## Visual details`, `## Twist candidates`):
- `## Constitutional / Legal Basis` (exact Articles, Acts, or ECI rules involved)
- `## Timeline` (key dates/votes in chronological order)
- `## Neutrality Check` (what partisan framing was stripped out and why)

## Red flags (stop and re-check)
- Confusing Lok Sabha max strength (550/543 elected) with Rajya Sabha (250/245).
- Confusing Money Bill (Article 110) vs Financial Bill vs Ordinary Bill.
- Misstating NOTA rules, Anti-Defection (10th Schedule) exceptions, or President vs Governor powers.
- Anything that sounds like partisan spin, legal advice, or unverified allegation.

## Done when
Every on-screen claim traces to a Tier 1–3 URL in `FACTS.md`, neutrality is verified, the twist is real and sourced, and the user has answered "OK to script?".
