---
name: myth-style
description: The creative rules for the Untold Myths channel (Indian epics and Puranas): narrator persona and voice direction, script wording and the famous-anchor hook rule, the toon3d look and recurring characters and props, thumbnail style, and publish style. Read this before writing a script, designing assets, building shots, making thumbnails, or writing titles and captions for the myth niche.
---

# Untold Myths: style guide

General mechanics live in the studio skills (`shorts-script`, `shorts-assets`, `shorts-animation`, `shorts-publish-metadata`). This file holds what is specific to this channel. Numbers are in `myth/niche.json`.

## Narrator and voice direction
- Persona: a calm, slightly ominous storyteller who respects the source. Never mocks worship traditions. Talks to the viewer like telling a friend a shocking story.
- Default voice: Gemini `Algenib` (gravelly). Direction that works: `[style: low, measured, hushed]` on setups, slower on the twist, one clear beat of silence before the reveal.
- Names are spelled as they should be read aloud (Bhima, not Beem). Pin mispronunciations in `tools/tts/pronunciations.json`.

## Script wording
- **Famous anchor in the first sentence.** The hook names someone a casual viewer knows (Karna, Krishna, Arjuna, Draupadi, Bhishma, Hanuman, Shiva). Never open with an unknown name alone ("Yuyutsu was..." is out; "Karna was offered a throne by Krishna himself, and said no" is in).
- **Common belief vs the text** beats a plain retelling: "Everyone thinks X. The Mahabharata says Y."
- Conversational: contractions, "he", "she", direct "you". No "the text records", translator names, or section numbers in the spoken script; sources go in the pinned comment and FACTS.md.
- Explain every term on first use (what a conch, a chariot wheel, a boon means) as if the viewer has never read the epic.
- Folk retellings are worded as folk ("folk tellings say") and never as "the Mahabharata says".
- One clear emotion per script (injustice, betrayal, loyalty, sacrifice).
- Ending: loop back to the first line, or tease a specific planned story listed in `myth/research/series.md` ("Tomorrow: the one man Krishna refused to save."). No "follow for more".

## Visual look (folk-puppet / toon3d)
- **Preferred theme: `folk-puppet`** (2D articulated ink-outlined puppets on a warm parchment/ochre battlefield diorama stage, dashed mustard callout badges, clean lower-third subtitles, generous 40-60% negative space). Classic `toon3d` remains available when full 3D is requested.
- Epic-dusk / parchment palette (`niche.json > visual.look`): warm ochre sky & sand, dark vignette at the bottom for readable subtitles, gold/mustard callout badges, crimson & teal character accents.
- Sets mostly `stage` (minimalist parchment battlefield), `plain`, `void` (heaven or hell), `forest`, `city` (palace).
- Characters are told apart by silhouette first (crown/mukut, beard, topknot/shikha, dhoti vs armour), colour second. Each named person has one unmistakable feature. They are stylised folk-art archetypes, not photoreal or comic exaggerations.
- Props that carry the stories: `chakravyuha` (multi-ring spiral formation viewed with `cam: "diorama"` or `"high"`), `chariot`, `horse`, `elephant`, `conch`, `mace`, `bow`, `gate`, `vajra`, `chakra`, `trishul`.
- Camera & framing: leave 40-60% clean negative space so small characters and formations read instantly. Use `diorama` / `high` for formations and battles, slow `push` into reveals, `whip` or `close` on re-hooks, a long push into the twist, the loudest visual (shake, panic) on the twist.
- Never show sound-effect words (BAM, ZAP) on screen.

## Asset conventions
- Library: `myth/library/assets/<id>.json`, lowercase one-word ids (`krishna`, `karna`, `chariot-gold`).
- Deities and worship figures are shown respectfully: no mockery, no comic exaggeration of sacred figures or shrines (`niche.json > sensitivities`). Say "stylised" in the asset notes when iconography is simplified.
- Reuse approved assets so the series keeps the same Krishna in every episode.

## Thumbnails
- Variants: face (famous character, exaggerated expression), scene + red ring/arrow on the strange object, versus (two characters). Text at most 3 words, the episode's hook, explained in the first 5 seconds.

## Publish style
- Title leads with the famous name and a twist or question, e.g. "Why Krishna Wanted Karna Alive (Mahabharata)". Keyword first for search, curiosity second.
- Series framing in the title or first line when applicable ("Untold Mahabharata #8").
- Pinned comment: a question answered in one word that asks which version of the story the viewer heard; sources go here.
- Hashtags: `niche.json > publish.hashtags` (3-5 per platform). AI disclosure on every platform.

## Lessons learned
- Nov 2026: unknown-name hooks got weak reach; the famous-anchor rule came from that.
- Episode 1 (yudhishthira-chariot): the script must explain every term and why the surprising thing happens (why the chariot floated, what the conch is) before the twist, or newcomers get lost.
