---
name: niche-setup
description: Set up a NEW niche (channel) in the shorts studio: interview the user, scaffold shorts-studio-v1.1/<niche>/ with tools/niche.mjs, generate the niche's profile, brief and its own skills (topic selection, research, style) from the templates, get approval, and mark the niche ready. Use when the user says "new" at the first-message question, "new niche", "new channel", or asks to add a different topic area. Always runs BEFORE any topic selection for that niche.
---

# Niche setup (new channel)

A niche is a folder `shorts-studio-v1.1/<niche>/` holding everything specific to one channel: `niche.json` (numbers), `NICHE.md` (the brief), `skills/` (the niche's own skills), `library/assets/`, `research/`, `episodes/`. General tools and skills stay in the studio root. Nothing else happens (no topics, no research on a video) until this setup is approved.

## 1. Interview (short, in groups of 3 or 4 questions; propose a sensible default for each so the user can answer "yes")
Use your agent's multiple-choice question tool if it has one, otherwise plain chat.
1. **Niche and promise**: what is the channel about in one sentence, and what does every Short promise the viewer? Name (display) and a short id (lowercase letters, digits, dashes; e.g. `space`, `finance-basics`).
2. **Audience**: who watches (age, region, language), what they already know, what makes them leave, language of the narration.
3. **Narrator and tone**: persona in one sentence (calm storyteller, excited teacher, dry explainer...), default voice (Gemini `Algenib` unless they prefer another; a voice audition happens later at the voice stage), anything the narrator never does.
4. **Sources and honesty**: what kind of source counts here (`scripture`, `science`, `history`, `tech`, `true-events`), sensitive areas, claims that must never be made.
5. **Content pillars and examples**: 3-5 recurring topic types and 2-3 example topics they would love to see.
6. **Look**: show `docs/themes/overview.png` (12 themes, same sample scene each; run `node tools/theme-preview.mjs` if missing), recommend one or two that fit the niche, and ask which theme (default `toon3d`). Then recurring characters or objects (people, animals, vehicles, machines, planets...) and any channels whose look they admire. The chosen id goes into `niche.json > visual.theme`.
7. **Publishing**: platforms (YouTube Shorts, TikTok, Reels), handle, hashtags, series naming, how they want the pinned comment to invite replies.
8. **Reference videos** (optional): 2-3 Shorts they want to resemble. Study them with the `youtube-research` skill (title, hook, length, structure) and summarise the pattern.

## 2. Scaffold
`node tools/niche.mjs new <id> --preset <blank|myth|science-3d> "<Display name>"` (from `shorts-studio-v1.1/`). It creates `<id>/` with `niche.json` (preset values plus `TODO` markers), `NICHE.md`, `skills/<id>-topic-selection`, `<id>-research`, `<id>-style` (templates with `TODO`), and the empty `episodes/`, `library/assets/`, `research/`. It also makes `<id>` the active niche. Pick `blank` unless a preset is close to the new channel.

Quick market check right after scaffolding: `node tools/topic-research.mjs "<seed query>" "<seed 2>"` (yt-dlp, no key; writes into `<id>/research/topics/`). Use the result to write real saturation guidance in the topic skill and to choose the hook rule.

## 3. Fill everything in (no `TODO` may remain; no generic filler)
- `<id>/niche.json`: name, niche, audience, persona, `narrator.style`, `visual.theme` (the chosen theme id), `visual.look` (character/prop colours; the theme supplies the environment), `visual.notes`, `hook.rule`, `topicPillars`, `seedQueries`, `sourceHierarchy`, `sensitivities`, `bannedClaims`, `publish.hashtags`, `publish.pinnedCommentStyle`. Leave `pacing` at the defaults unless the user wants something different.
- `<id>/NICHE.md`: the channel brief in plain words (short).
- `<id>/skills/<id>-topic-selection/SKILL.md`, `<id>-research/SKILL.md`, `<id>-style/SKILL.md`: replace each `TODO` with concrete content for this niche (real source tiers, real communities to mine, real examples of good and bad hooks, real recurring characters and props, real thumbnail and title patterns). Keep each file under about 120 lines. A finished worked example: `shorts-studio-v1.1/myth/skills/`.
- Do not state facts about sources or communities you have not verified: search, or ask the user.
- Do not create episode assets now: characters and props are designed per episode in the assets stage and then live in `<id>/library/assets/`.

## 4. Check, approve, finish
1. `node tools/niche.mjs check <id>` until it prints "setup complete".
2. Show the user: the profile summary, `NICHE.md`, and the headings of the three skills, with the 3 most opinionated choices called out. Ask: "Approve this setup, or what should change?" Stop and wait.
3. After approval: `node tools/niche.mjs ready <id>`, then `node tools/setup-agent.mjs` (so agents that auto-discover skills see the new ones).
4. End with the next question only: "Niche `<id>` is ready. Want me to suggest the first 5 topics?"

## Rules
- Never read or ask for API keys. Never start a topic, research or script stage here.
- Changing a niche later (new pillar, new rule) means editing these same files; record repeating lessons in `<id>-style > Lessons learned`.
