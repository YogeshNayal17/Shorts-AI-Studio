---
name: shorts-script
description: Write the retention-engineered spoken script for a vertical Short (about 55-90 s, length follows the voice) (any niche) from a FACTS.md: hook options, a Zack-D-style structure (cold open, setup, value, proof, escalation, twist, resolution, loop), an open-loop plan with a re-hook every 8-10 s, a voice-direction script (pauses, pace, emphasis), a retention-map.json and a shot plan. Outputs 2-script/script.txt, voice-script.txt, HOOKS.md and retention-map.json ready for tools/script-score.mjs, tools/voice.mjs and tools/build.mjs. Use when the user says "write the script", "give me hooks", or after research completes.
---

# Shorts script (hook -> escalation -> payoff -> loop)

Project: `shorts-studio-v1.1/` (layout: `shorts-pipeline`). Needs `<niche>/episodes/<slug>/1-research/FACTS.md`. Writes everything into `<niche>/episodes/<slug>/2-script/`: `script.txt`, `voice-script.txt`, `retention-map.json`, `HOOKS.md`, and (from the gate) `SCRIPTCHECK.md`. Beats go in `episode.json`.

## Read first (do not reinvent)
- `viral-hooks` (SKILL.md, `references/hook-archetypes.md`, `three-layer-hook.md`, `assets/hook-checklist.md`): verbal + visual + on-screen text hook layers.
- `viral-short-form` (`assets/script-template.md`, `references/formats.md`, `metrics-honesty.md`): structure and honest expectations.
- `viral-youtube-shorts` (`assets/shorts-script-template.md`, `references/shorts-retention.md`): 3-second gate, loop design, cut cadence.
- Optional style references the user owns: `hook-generator`, `reels-scripting` (LinkedIn/Instagram tuned; borrow the two-line contrast idea only). `voice-builder` output (`voice.md`) if present, so the script sounds like the creator.
- Topic research files (`<niche>/research/topics/*.md`): avoid hooks and angles that saturate the top results.

## Reach rules (defaults for an English-language channel; the niche's `<niche>-style` skill and `niche.json > hook.rule` override or extend them: read that skill first)
- **A known anchor in the first sentence.** The hook must contain something a casual viewer already knows (a famous name, an everyday object, a common belief; see FACTS.md `## Audience angle`). Never open with an unknown name or term alone. Example from the myth niche: "Yuyutsu was..." is out; "Karna was offered a throne by Krishna himself, and said no" is in.
- **Voice-first, in 1 second.** No silence or music-only intro; the first spoken word lands at 0.0-0.3 s. Hook line <= 12 words, plain English, no archaic or scholarly phrasing.
- **Conversational tone.** Talk like telling a friend a shocking story: contractions, "he", "she", direct "you". No "the text records", author or translator names, section numbers or citations in the spoken script. Sourcing goes in the pinned comment.
- **Common belief vs truth** beats a plain retelling: "Everyone thinks X. The source says Y."
- **Re-hook at 8-10 s and a mid-point reversal.** Cut something every 2-3 s visually.
- **Series ending.** Last line is either the loop back to line 1 or a teaser for the next specific story ("Tomorrow: <the specific planned story>."). Only tease a Short that is actually planned, and put it in `<niche>/research/series.md` . No "follow for more".
- **One clear emotion** (surprise, injustice, awe, fear, curiosity...; the niche style names its recurring one) carried by the whole script.

## Procedure
1. **Hook batch.** Write 6 hooks from DIFFERENT archetypes (curiosity gap, stake, contrarian, number, in-media-res, withheld reveal). Each <= 16 words, a concrete noun/number/name, honest to the facts. Save to `2-script/HOOKS.md` with archetype + the on-screen 3-7 word headline + the first frame. Pick one (state why); never pick the same hook the saturation report shows everyone using without a new twist.
2. **Structure (channel profile `pacing` sets the numbers: default 118-175 words, 55-90 s soft target, 180 s hard limit).** Zack-D-style runtime shares, adapt to the topic:
   - **Hook ~20% / 0-3 s lands the stake**: a cold open in the middle of the action, or a mundane action that dives into an impossible world. First frame shows something happening. No "hey guys", no "today we", no channel intro, no subscribe.
   - **Setup ~15%**: the normal / the common belief, who or what, why it matters. Word folk or popular-belief material as such.
   - **Value ~20%**: the clear mechanism, step by step, one idea per sentence, each step visibly different.
   - **Proof ~6%**: a number, close-up or piece of evidence that makes it real.
   - **Escalation ~8%**: complicate it, raise the stakes, add a second obstacle.
   - **Twist ~20% (lands at 65-80% of runtime)**: the reversal that breaks the viewer's assumption. Must be real and sourced.
   - **Resolution + loop ~10%**: pay off the biggest open loop in the last 8 s, then end on a line that makes the first line replay (callback or question). No "follow for more".
   **Open-loop plan (mandatory):** open at least 4 loops, each a question the viewer genuinely wants closed ("but why did it not move?", "and then the second thing happened"). Stagger them: open the next before closing the previous, close the smallest early, hold the biggest to the final 8 s. Re-hook (new question, reversal, escalation, or a number shock) every 8-10 s. Never answer the hook question in the first half.
3. **Spoken-voice rules:** <= 22 words per sentence, short words, one idea per sentence, vary rhythm, read aloud. Spell hard names as they should be read aloud (phonetically, e.g. "Bhima" not "Beem"); add pronunciation notes in a `# ` comment line at the top of `2-script/script.txt` for the voice generator.
4. **Beats + visuals.** For each sentence group write: headline (<= 5 words, big), the scene object+verb (concrete thing doing something, as a 3D toon shot), SFX moment. Put headlines into `episode.json > beats` (`{t:[start,end], text, size, cls}`) only AFTER voice timings exist; draft them as a table in `HOOKS.md`.
5. **Run `node tools/script-score.mjs <slug>`** and fix every FAIL. Then work through its judgement list explicitly (hook archetype, honesty, mute test, loop, re-hook, CCN fit, CTR/AVD/AVP/Wow scores).
6. **Write `voice-script.txt`** (same words as `script.txt`, plus direction tags; see "Voice direction" below) and **`retention-map.json`** (see "Retention map" below). `script-score.mjs` reads the map.
7. Show the user: chosen hook + 2 alternates, final script, estimated length, the Retention table of `SCRIPTCHECK.md`, and the open-loop list in plain words. Get approval before generating the full voice.

## Retention map (`<niche>/episodes/<slug>/2-script/retention-map.json`)
Sentence numbers are 1-based over `script.txt` sentences (split on . ! ?).
```json
{
  "firstFrame": "what is on screen in the first 2 s (something happening, never a title card)",
  "loops": [ { "id": "L1", "opens": 1, "closes": 18, "question": "will the boy survive?" },
             { "id": "L2", "opens": 3, "closes": 6,  "question": "why does it not move?" } ],
  "twistSentence": 14,
  "beats": [ { "sentence": 1, "role": "hook", "shot": "bubble pops, camera dives into stomach", "headline": "7 YEARS?" } ]
}
```
Optional: `"twistWord": "dropped"` (sound hit lands on that word of the twist sentence) and per-beat `"word": "dropped"` (headline appears on that word). `node tools/sentences.mjs <slug>` lists sentence numbers and times. Rules: >= 4 loops; every `closes` is after `opens`; the biggest loop closes in the last 8 s; the twist is at 60-85% of the runtime; one distinct `shot` per beat with a new shot at least every 3-5 s (profile `cutEverySeconds`), so the plan has >= runtime / 5 shots. `role` is one of hook, setup, value, proof, escalation, twist, resolution, loop. `headline` is the 1-3 word on-screen label (key beats only).

## Voice direction (`voice-script.txt`)
Identical words to `script.txt`. Add tags only where delivery changes; `tools/voice.mjs` translates them per provider and strips them from captions.
- Acting (gemini provider): `[style: hushed, awed, slow]` sets the delivery of the text that follows, until the next `[style: ...]`; write one per beat, short and concrete (emotion + volume + pace). Pauses become `<short pause>` / `<medium pause>` (the model has no long-pause tag). Budget: expressive reads run about 0.5 s/word, so keep slow/long-pause beats to the 3-4 key moments and say "quick" elsewhere; `voice.mjs` speeds the take up to 1.3x to fit, but aim for <= 1.2x. Names the model mispronounces go in the PRON table of `tools/tts/gemini_tts.py` (IPA).
- Silence: `[beat]` 0.35 s, `[short pause]` 0.25 s, `[long pause]` 0.8 s, `[pause 0.5]`. Put one `[long pause]` right before the twist and a `[beat]` after each hook.
- Pace: `[slow]` / `[fast]` apply to the next sentence only (slow for the twist and the last line, fast for escalation).
- Mood (ElevenLabs v3 and Chatterbox only; Kokoro ignores them): `[whispering]`, `[excited]`, `[serious]`, `[sighs]`, `[laughs]`, `[chuckle]`, `[gasp]`. Qwen3-TTS takes one plain-language style line from the channel profile instead.
- Spell names as read aloud; numbers as words if the engine misreads them ("seven years").
- Read it out loud once: every tag should have a reason a listener would feel.

## Length budget per narrator
Gemini (default narrator, expressive): about 0.56 s per word. ElevenLabs measured on episodes 1-2: about 0.42 s per word (127 words = 53 s, 135 words = 57.6 s). Local Kokoro at speed 0.95 with the tags above runs about 0.40-0.45 s per word including pauses. `tools/voice.mjs` writes the measured `voice.secPerWord` into `episode.json`, and `script-score.mjs` uses it afterwards, so re-run the gate after the voice exists. Keep scripts at the channel's `targetWords` (profile `pacing`, default 118-175; length follows the voice) and no scene longer than 15 s (the review gate blocks that). If you change a script after art exists, keep the sentence order, regenerate the voice, then rebuild the shots: shots are anchored to sentence numbers (see `shorts-animation`, `gen-shots.mjs`), so they follow the new voice automatically; fix headlines whose words are no longer spoken. (`tools/legacy/retime.mjs` is for old flat comic episodes only.)

## Composition rules (anti-clutter, mandatory for every scene plan; written for the 2D comic theme, the zones and one-hero idea carry over to toon3d)
Learned from episode 1: the last scene stacked the sun, hill, head, chakra and a headline banner in one 600 px area and read as noise. Viewers do not look at one spot; they read the headline, then the subject, then the captions. Plan each scene like this:
- **One hero, max one supporting object per scene.** Name them in the plan ("hero: the pilot; support: the paper plane"). Everything else is quiet backdrop.
- **Zones (1080x1920):** headline banner y 270-620; hero/action y 650-1100; caption band y 1100-1400 (navy); bottom 1400+ is platform UI and stays decorative only. Do not put hero + support + banner inside the same ~500 px box.
- **No overlap of two focal objects.** Place hero and support side by side (left/right thirds) or in different zones; never stacked. Overlap is only for deliberate contact (arrow hits target).
- **Background steps back:** when a foreground object enters, dim, shrink or stop the backdrop (sun/rays opacity ~0.35) instead of letting it compete.
- **Time-share instead of stacking:** introduce objects one at a time; when a new one arrives, move or remove the previous one (move it off to a third, or fade it) within 0.5 s.
- **Use the free space:** if the top or one side is empty, move the hero there or scale it up. Empty space is fine, an overloaded centre is not.
- **Template enforces the basics (episode 1 lesson, whole video was cluttered):** banners are always small (<= 96 px font) in the top zone (y 300) and the `top` argument is ignored; never two banners at once (end each before the next starts); sun/ray/dot textures are kept quiet (0.45-0.75 opacity, 10 rays). Do not fight this per scene. Hero art lives in y 650-1100, scaled so it clears the banner.
- **No sound-effect words on screen.** Never show BAM/ZAP/POW/WHOOSH/KRAK text (user feedback, ep 2). On-screen text is only headlines and captions that carry meaning. The comic theme's cut-word effect is disabled; do not re-add decorative words. (Audio SFX under the cuts are fine.)
- **Headline = new information, not a repeat of the caption.** Prefer 1-3 word labels (names, numbers, "18 days") on key beats only; skip a banner on beats that need no label. Calm beats are fine.
- **Squint test:** blur the frame mentally; you should see at most 3 distinct shapes (banner, hero, support). More = cut something.

## Rules
- Facts only from FACTS.md; no new claims. Folk parts are worded as folk.
- One topic per Short. No lists of five things.
- Do not promise virality; give the evidence-based reasons the script should hold attention.
