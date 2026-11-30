---
name: indian-politics-topic-selection
description: Niche overlay for choosing topics on the Indian Politics channel. Says where to mine candidates, which saturation checks to run, what makes a topic sourceable and showable here, and what to avoid. Use together with the general topic-selection skill whenever the user asks for topic ideas, a shortlist, or "what should I make next" for Indian Politics.
---

# Indian Politics: topic selection overlay

Run the general `topic-selection` skill (in `shorts-studio-v1.1/skills/`) and apply the rules below on top. Niche profile: `shorts-studio-v1.1/indian-politics/niche.json`; brief: `NICHE.md`. Write outputs to `indian-politics/research/topics/`.

## What a good topic is here
A topic that makes an 18–35 Indian viewer stop, watch to the end, and send it to a group chat because it reveals *how power actually works* behind a familiar headline. Reference benchmarks (`IAUz8HuzYe8` Panch to PM at 316K, `i1yQg3yOrYo` Parliament at 129K, `hhXyypnEbOY` Judiciary at 698K) show strong pull for visual power ladders, institutional breakdowns with crisp numbers, and surprising constitutional rules. Recurring emotions: curiosity, surprise ("wait, that's legal?"), and civic agency.

## The anchor rule
Lead with a familiar civic anchor (PM, CM, Voter, Lok Sabha, Supreme Court, ₹100 tax, EVM), never an obscure section number or forgotten politician alone.
- **Good**: "Ek single vote ne poori central government kaise gira di?" (1999 Vajpayee trust vote)
- **Good**: "Panch se PM tak—asli power kiske paas hoti hai?" (power hierarchy + voter twist)
- **Bad**: "Constitution ke Article 108 ka clause 4 kya kehta hai?" (textbook framing)
- **Bad**: "1977 ke ek state by-election ki kahani" (no familiar anchor in the first 3 seconds)

## Where to mine candidates
- Seeds from `niche.json > seedQueries` and `topicPillars`.
- Communities & forums: `r/IndiaSpeaks`, `r/india`, `r/IndianPolity`, UPSC/polity explainer comment sections, PRS Legislative Research bill trackers.
- Recurring question formats: "How does X actually work?", "What happens if...", "Who is more powerful: X vs Y?", "The 1 rule that...".
- Past results: `indian-politics/research/decisions.md` and `episodes/*/6-publish/RESULTS.md`.

## Saturation and demand checks
- `node tools/topic-research.mjs "<query>" --niche indian-politics` (yt-dlp, no key) or `node tools/outlier.mjs`.
- Note: Hinglish/Hindi polity queries often return >60s Shorts (62–95s is common in this niche, as seen in the 62s–94s reference benchmarks), so check `yt-dlp` directly if strict `<=62s` filtering returns 0 results.
- **Saturated**: 5+ recent 3D/animation Shorts (>100K views) explaining the exact same basic hierarchy (e.g., generic "3 branches of government") with no new twist.
- **Gap**: High search curiosity or trending bill/election question with only dry talking-head/UPSC whiteboard videos and no clean 3D visual ladder.

## Filters (a candidate must pass all)
1. **Sourceable**: verifiable in Tier 1–2 sources (`indian-politics-research`).
2. **Showable**: works in `toon3d` using ladders, chambers, maps, ballot boxes, constitution books, podiums, or chess pieces. **Easy**: hierarchies, vote math, bill journeys, historic turning points. **Hard**: abstract economic formulas without concrete props or scenes requiring likenesses of dozens of real living politicians.
3. **Safe**: strictly non-partisan; respects `niche.json > sensitivities` and `bannedClaims`.
4. **Twist**: has a real constitutional loophole, number shock, or voter-agency reversal at 70–85% of the runtime.

## Ranking tweaks
Favor **evergreen civic mechanics** and **historic turning points** (long shelf life on Shorts & Reels) over 24-hour breaking-news gossip, unless a current bill/event illustrates a timeless constitutional rule.

## Hard no's
- Partisan hit pieces, electioneering, or endorsing/mocking any living party or leader.
- Unverified WhatsApp/social-media conspiracy claims or sub-judice criminal allegations.
- Dry UPSC rote-memorization lists without a story, contrast, or twist.
