---
name: indian-politics-style
description: The creative rules for the Indian Politics channel: narrator persona and voice direction, script wording, hook rule, visual look and recurring assets, thumbnail style, and publish style. Read this before writing a script, designing assets, building shots, making thumbnails, or writing titles and captions for Indian Politics.
---

# Indian Politics: style guide (the niche's prompts and taste)

General mechanics live in the studio skills (`shorts-script`, `shorts-assets`, `shorts-animation`, `shorts-publish-metadata`). This file only holds what is specific to Indian Politics. Numbers (pacing, palette, narrator) are in `niche.json`; this is the reasoning behind them.

## Narrator and voice direction
- **Persona**: A sharp, neutral, non-partisan explainer—calm, authoritative, never preachy, never taking sides. Talks to an 18–35 viewer like a smart friend breaking down how the system really works.
- **Delivery**: Default Gemini `Algenib` (auditioned at voice stage). Use `[style: crisp, measured]` on setups, `[style: brisk, clear]` on ladder steps, and `[style: slow, deliberate]` with a clean beat of silence before the twist or number shock.
- **Pronunciations**: Keep Hinglish natural; spell Hindi words phonetically if TTS stumbles (e.g., *Sansad*, *Sarpanch*, *Vidhayak*) and pin fixes in `tools/tts/pronunciations.json`.

## Script wording
- **Hook rule**: Lead with a familiar civic anchor (PM, CM, Voter, Lok Sabha, Supreme Court, ₹100 tax) or a counter-intuitive rule, never an obscure article number alone.
  - *Example 1*: "Ek single vote ne India ki poori central government gira di thi—aur woh vote ek CM ka tha."
  - *Example 2*: "Panch se lekar Prime Minister tak, sabse zyada power kiske paas hoti hai?"
  - *Example 3*: "Agar election mein NOTA ko sabse zyada votes mil jaayein, toh kya election cancel hoga?"
- **Language & pacing**: Clear Hinglish (conversational Hindi grammar + crisp English political terms like *Federal System, Executive, Judiciary, Article 108, Coalition*). Short sentences (8–14 words). Explain every constitutional term on first use.
- **Never use**: Partisan labels/slurs, "Shocking truth!", "Media aapko yeh nahi batayegi", or dry UPSC textbook phrasing ("As per sub-clause B of...").
- **Common belief vs truth**: Frame cleanly: "Zyadatar log sochte hain X, par Constitution mein likha hai Y."
- **Ending**: Loop back to the voter/citizen or tease the next episode in `research/series.md` (e.g., "Aur yeh sab chairs ek hi button se hilti hain—aapke vote se."). No "like and subscribe" filler.

## Visual look (toon3d)
- **Palette & mood**: Civic-editorial (`niche.json > visual.look`): deep navy (`#1b2a4a`), warm sandstone (`#d6b88d`), parchment (`#f4f1ea`), slate blue (`#3a506b`), saffron-gold (`#e07a2e`).
- **Sets used most**: `stage` (Parliament/assembly tiers), `room` (courtroom/cabinet), `city` (India map / constituency blocks), `void` (clean dark-navy infographic space for number/flow diagrams).
- **Characters**: Stylised generic archetypes (never photoreal caricatures of living politicians): `voter` (everyday citizen), `mp` (white kurta-jacket), `judge` (black robe), `speaker` (chair/gavel), `minister` (briefcase). Distinct by silhouette and accent colour.
- **Recurring props**: `parliament` (Sansad dome/chamber), `evm` / `ballot-box`, `constitution` (red/gold book), `gavel`, `kursi` (wooden/gold chair), `india-map`, `podium`.
- **Camera feel**: Smooth `push` into reveals, crisp `whip` or `pan` up hierarchy ladders, `close` on the Constitution/number pop, subtle shake on a government-fall or tie-breaker twist.
- **Never show**: Real party election symbols, living politicians' faces/caricatures, or comic "BAM/ZAP" text.

## Asset conventions
- Library: `indian-politics/library/assets/<id>.json` (lowercase, one word where possible: `voter`, `kursi`, `constitution`, `evm`, `sansad`).
- Sensitive subjects: Keep all figures stylised and generic; represent parties with neutral geometric colours/blocks rather than real party flags or symbols.
- Every asset sheet is shown to the user and approved before any video is built.

## Thumbnails
- **Layout**: Bold 3D hierarchy/versus or single striking object (`kursi`, `evm`, `constitution`) with a red arrow/circle or split contrast.
- **Text**: At most 3 words in bold high-contrast type (e.g., "WHO HAS POWER?", "1 VOTE FALL", "NOTA MYTH"), readable at 150 px, nothing in the bottom quarter.

## Publish style
- **Title pattern**: Question or number shock + keyword, e.g., `Panch to PM: Who Has Real Power in India?` or `What Happens If NOTA Wins? (Indian Constitution)`.
- **Hashtags**: `niche.json > publish.hashtags` (3–5 per platform).
- **Pinned comment**: Cite the primary source (e.g., `Source: Article 108, Constitution of India / ECI`) + one neutral debate question inviting replies.
- **Disclosure**: AI voice and 3D visuals disclosed on YouTube Shorts and Instagram Reels.

## Lessons learned (append after each episode; promote repeating patterns to rules above)
- 2026-11-29: For Hinglish narration, use Gemini TTS (`Algenib`) only and skip Kokoro in auditions (`--no-kokoro` / Gemini-only), as Kokoro is English-trained.
