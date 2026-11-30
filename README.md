# Shorts studio (general purpose: any niche, any agent, 3D only, 1080x1920, length follows the voice)

A chat-driven pipeline: **topic -> research -> retention-engineered script -> voice -> asset approval -> 3D animation with SFX -> publish pack + thumbnails.** It is a general-purpose studio: the tools, templates and general skills live here, and **each channel is its own niche folder** next to them. It runs the same in Cursor, Claude Code, Codex, Antigravity, Gemini CLI or any agent that can read files and run Node: the instructions are in [`AGENTS.md`](AGENTS.md), everything else is plain files and `node tools/*.mjs`.

## Start here
Open this folder (or its parent) in your agent and say anything. The first reply is always **"Hi! What niche are we working on today?"** with the niches that exist.
- Say an existing niche (e.g. `myth`): the agent switches to it, shows where each episode stands, and asks whether to suggest topics or continue an episode.
- Say **new**: the agent interviews you, scaffolds `<niche>/`, writes the niche's profile, brief and its own skills (topic selection, research, style), asks you to approve, and only then offers topic selection.

## Layout
```
shorts-studio-v1.1/                 general-purpose, shared by every niche
  AGENTS.md  CLAUDE.md  GEMINI.md   agent instructions (AGENTS.md is the source; the others import it)
  tools/         every Node tool (+ tts/, colab/, hooks/, legacy/)      template/   video templates, 3D kit, fonts
  skills/        general skills: studio-start, niche-setup, shorts-pipeline, shorts-script, shorts-assets, shorts-animation, ...
  presets/       starting profiles + niche-skill templates used by `node tools/niche.mjs new`
  library/sfx/   shared sound effects + SOURCES.md          library/characters/   CC0 glTF characters (packs.json, catalog.json)                      models/  .venv-tts/  .env.local   this machine
  .cursor/  .claude/  .mcp.json     adapters for Cursor and Claude Code (rules, hooks, MCP)
  niche/<name>/                     one folder per channel (a folder with niche.json), e.g. niche/myth/; new niches always go inside niche/
    niche.json  NICHE.md            profile (numbers) and brief (words)
    skills/                         the niche's own skills: <niche>-topic-selection, <niche>-research, <niche>-style
    library/assets/                 approved characters and props (series continuity)
    research/                       topics/ (shortlists), decisions.md, series.md
    episodes/<slug>/
      episode.json                  the only loose file: title, hero, voice meta, headlines, review waivers
      1-research/                   FACTS.md
      2-script/                     script.txt, voice-script.txt, retention-map.json, HOOKS.md, SCRIPTCHECK.md
      3-voice/                      voice.wav, words.json, transcript.json, audition/, takes/ (all raw takes + backups)
      4-assets/                     cast.json, gen-assets.mjs, sheet/ (approval sheets)
      5-video/                      shots.json, sfx-plan.json, gen-shots.mjs, REVIEW.md, audio/, previews/, project/ (rebuilt; ignore)
      6-publish/                    PUBLISH.json, PUBLISH.md, thumbnails/, thumb-scene/, RESULTS.md
      output/                       FINAL FILES ONLY: <slug>.mp4, PUBLISH.md, thumbnails/   <- upload from here
      _archive/                     superseded drafts and leftovers (moved, never deleted)
```
`tools/common.mjs > epPaths(slug)` is the single definition of the episode paths; every tool uses it. Which niche a tool works on: `--niche <name>` flag, else env `STUDIO_NICHE`, else the active niche (`node tools/niche.mjs use <name>`); a slug is found in whichever niche contains it.

## Using it from another agent or IDE (no Cursor needed)
1. Install Node 18+, FFmpeg, Python 3 (optional: yt-dlp). Run `node tools/doctor.mjs`: it lists what is missing and the one-line fix. Keys go in `.env.local` (copy `.env.example`); the agent never reads that file.
2. Open the folder in your agent. `AGENTS.md` is read by Codex, Cursor, Antigravity, Windsurf and others; `CLAUDE.md` (Claude Code) and `GEMINI.md` (Gemini CLI / Antigravity) import it.
3. `node tools/setup-agent.mjs` mirrors all skills (general + every niche's) into `.agents/skills`, `.claude/skills` and `.agent/skills` so auto-discovering agents see them. Agents without skill discovery read the `SKILL.md` by path, as `AGENTS.md` says.
4. HyperFrames runs through `tools/hf-cli.mjs` (`npx hyperframes@<pinned>`), not through any editor plugin. First run needs network.
5. Hooks (blocking reads of `.env*`, episode lint, gate follow-up) are wired for Cursor (`.cursor/hooks.json`) and Claude Code (`.claude/settings.json`); other agents rely on the rule in `AGENTS.md`. `node tools/hooks/run-tests.mjs` tests the guard in both formats.
Adapters other than Cursor are written to each tool's documented conventions; check them once in your tool.

## Daily run (what you type, what happens)
```
You:  Hi                            -> "Hi! What niche are we working on today?" (existing niches listed)
You:  myth  (or: new)               -> switch niche + status, or the new-niche interview and setup
You:  Suggest topics                -> 5 ranked topics with hook, first frame, twist, outlier evidence (<niche>/research/topics/<date>-shortlist.md)
You:  <topic>. Proceed              -> 1-research/FACTS.md (sourced, folk vs sourced, twist, visual details)
You:  Proceed                       -> 2-script/: script, voice-script, retention-map, SCRIPTCHECK.md (hook, re-hooks, open loops, twist)
You:  Approve / change. Proceed     -> 20 s voice audition in 2-3 voices (3-voice/audition/)
You:  <voice>. Proceed              -> full voiceover + exact word timings (3-voice/)
You:  Proceed                       -> ASSET SHEETS: every character, animal, vehicle, prop from 4 angles (4-assets/sheet/sheets/*.png). You approve or request changes
You:  Approve assets. Proceed       -> shots, headlines, SFX plan, snapshots, draft preview (5-video/previews/)
You:  Approve. Proceed              -> review gate, final render to output/<slug>.mp4, video review
You:  Proceed                       -> 6-publish/ (PUBLISH.md for YouTube/TikTok/Instagram + 3 thumbnails), copied to output/
```
One stage per "Proceed". The agent stops at each approval point.

## Commands (what the agent runs; from this folder)
```
node tools/doctor.mjs                                               # is this machine ready? (tools, keys set/not set, niches, skills)
node tools/niche.mjs list | use <name> | show | new <name> [--preset blank|myth|science-3d] ["Display name"] | check | ready
node tools/status.mjs [--all]                                       # every episode's progress and next step
node tools/setup-agent.mjs [--targets agents,claude,agent] [--to <dir>]   # mirror skills for the agent you use
node tools/new-episode.mjs <slug> "<Title>"                         # <niche>/episodes/<slug>/ with all stage folders
node tools/outlier.mjs "<query>" [--out research/topics/x.md]       # YouTube outliers (needs free YOUTUBE_API_KEY); no key: tools/topic-research.mjs (yt-dlp). --out is relative to the niche folder
node tools/topic-score.mjs research/topics/<date>-candidates.json   # rank topics with the rubric
node tools/script-score.mjs <slug>                                  # gate 1: length, hook, re-hook spacing, open loops, twist, loop-back, sourcing
node tools/voice.mjs <slug> --audition                              # 20 s sample in 2-3 voices; add --include-qwen3 for the free HF voice
node tools/voice.mjs <slug> [--provider kokoro|qwen3|colab|elevenlabs] [--voice name]
node tools/trim-voice.mjs <slug>                                    # cut lead-in / tail dead air
node tools/assets-sheet.mjs <slug> [--ids a,b] [--all]              # asset approval sheet (4 angles each, status badge); STOP and show the user
node tools/assets-approve.mjs <slug> [--ids a,b] | list | --revoke  # only after the user approves; the build refuses pending assets
node tools/shots-plan.mjs <slug> --deco                             # toon3d shot plan (shots.json); shots reference assets with {ref:"id"}
node tools/beats-plan.mjs <slug>                                    # headlines from retention-map beats
node tools/build.mjs <slug> --check                                 # assemble + hyperframes check
node tools/sfx-synth.mjs ; node tools/sfx-plan.mjs <slug>           # SFX kit once; story-led SFX + music bed, ducked under the voice; build again
node tools/sentences.mjs <slug>                                     # sentence numbers + times (what retention-map, shots and headlines refer to)
node tools/sync-check.mjs <slug>                                    # after a preview/render: do the captions follow the voice? (exit 2 if they drift)
node tools/build.mjs <slug> --preview                               # draft-quality mp4 for approval (about 2 min for 85 s of 3D on an iGPU laptop)
node tools/build.mjs <slug> --render                                # review gate -> final render -> video review
node tools/characters.mjs list [--pack id] | fetch [pack|all] | scan | add <folder> --pack <id> | gallery [pack|all]   # the CC0 character library
node tools/blender.mjs convert <in.fbx> <out.glb> | restyle <in.glb> <out.glb> --mode chibi   # headless Blender (CPU only): see docs/BLENDER.md
node tools/theme-preview.mjs [id ...]                                # sample scene in every theme -> docs/themes/overview.png (pick a theme before assets)
node tools/thumbnail3d.mjs <slug>                                   # 3 click-optimised thumbnails from the real 3D assets (face / scene+arrow / versus), 9:16 + 16:9; spec in PUBLISH.json > thumb3d
node tools/publish-meta.mjs <slug>                                  # validate PUBLISH.json -> PUBLISH.md
node tools/migrate-episode.mjs <slug> [--dry]                       # convert an old flat episode folder to the staged layout
```
Add `--niche <name>` to any command to override the active niche.

## Voice (free-first)
| Provider | Cost | Quality / control | Setup |
|---|---|---|---|
| `gemini` (recommended expressive) | free tier of the Gemini Developer API (key in `.env.local`; Google may use free-tier text to improve its products; ~1-2 cents per Short if the free tier ever ends) | per-line acting: `[style: ...]` directions, inline sighs/gasps/laughs, pauses, 30 studio voices (Algenib gravelly, Gacrux mature, Charon informative...), 2,000+ library voices, voice design. Reads slowly: keep `[long pause]` to about 4 per script | `GEMINI_API_KEY` from aistudio.google.com/apikey; `--provider gemini --voice <name>`; audition runs 3 Gemini voices + Kokoro automatically when the key exists |
| `kokoro` (offline fallback) | free, local CPU, Apache-2.0 | clean, steady; pauses and per-sentence speed via tags; no emotion | one-time: `python -m venv .venv-tts`, then pip install `kokoro-onnx soundfile gradio_client google-genai` into it, put `kokoro-v1.0.onnx` + `voices-v1.0.bin` in `models/` (releases of github.com/thewh1teagle/kokoro-onnx, tag model-files-v1.0) |
| `qwen3` | free HF Space (ZeroGPU quota: about 5 GPU-min/day logged in via `HF_TOKEN`, about 2 anonymous) | plain-language style instruction (`niche.json > narrator.style`), noticeably more expressive | none; when quota is out the tool says so and suggests kokoro |
| `colab` | free Colab T4 | Chatterbox: `[laugh] [sigh]` tags, optional voice clone from a reference clip you have rights to | `tools/colab/voice_batch.ipynb` (regenerate with `node tools/colab/make-notebook.mjs`); not run from this machine, so test it once yourself |
| `elevenlabs` | paid Starter $6/mo has a commercial licence | best v3 audio tags | `ELEVENLABS_API_KEY` in `.env.local` |

Do not rotate or create multiple free accounts anywhere: ElevenLabs' free tier is non-commercial and multi-account use is prohibited and detected. Do not use `edge-tts` (no commercial licence) or research-only models (VibeVoice) for monetised videos. Direction tags in `voice-script.txt`: `[pause 0.4] [short pause] [long pause] [beat] [slow] [fast]` plus mood tags for the engines that understand them; captions never show tags.

## Framework rules (set by the owner)
- **3D only, theme chosen up front.** One 3D engine, 12 themes (`docs/themes/`). The theme is picked before the assets stage; videos are built once in it. No 2D versions, no second "alternative" renders (they waste credits): compare looks with the theme samples. Fix issues in the one episode.
- **Length follows the voice.** The audio is never sped up, trimmed or padded to hit a number (`--fit` exists but is opt-in). Expressive Gemini narration runs about 0.56 s/word, so 118-175 words gives 65-100 s. Hard limit 180 s.
- **Default narrator: Gemini `Algenib`**, directed per line with `[style: ...]`; each niche can choose another in `niche.json`.
- **One stage per "Proceed"**, and nothing starts before a niche is chosen and ready.

## Visual themes
One 3D engine (Three.js, rigged characters with word-synced mouths, 12 camera presets, 7 sets, 20 prop types) with a **style layer** per theme: materials, outlines, geometry (blocky or faceted), light, sky, stage, post-process shader, and the headline/caption look. **12 themes**, each rendered with the same sample scene (environment, two characters, props, headline, captions) so you can choose before making anything:

![themes](docs/themes/overview.png)

`toon3d` (default), `comic-pop`, `minecraft`, `pixel`, `paper`, `anime`, `lowpoly`, `clay`, `watercolor`, `neon`, `blueprint`, `noir`; descriptions and best-for in [`docs/themes/THEMES.md`](docs/themes/THEMES.md). Choose with `<niche>/niche.json > visual.theme` (channel default) or `episode.json > theme` (one episode), **before** the asset sheet: sheets, thumbnails and the video all render in that theme. Regenerate the samples with `node tools/characters.mjs list [--pack id] | fetch [pack|all] | scan | add <folder> --pack <id> | gallery [pack|all]   # the CC0 character library
node tools/blender.mjs convert <in.fbx> <out.glb> | restyle <in.glb> <out.glb> --mode chibi   # headless Blender (CPU only): see docs/BLENDER.md
node tools/theme-preview.mjs [id ...]`. Add a theme by copying a folder in `template/styles/` (see THEMES.md). Light-scene budget; see `shorts-animation`.
- **Characters are real models, not code.** Every character is a CC0 glTF model with animations from `library/characters/` (13 packs, 145 models: Kenney, KayKit, Quaternius, Vuena). Each theme draws from the packs that suit it; a character is cast by `"model"` or `"tags"` in its asset spec. See `docs/characters/CHARACTERS.md` (with pictures) and "Characters" in `docs/themes/THEMES.md`. New models, variants and packs come in through Blender, headless on CPU: `docs/BLENDER.md`.
- Per-niche palette in `<niche>/niche.json > visual.look` (characters, props); the theme supplies the environment colours.

## Assets (approve before animating)
Characters, animals, vehicles, weapons and key props live in `<niche>/library/assets/<id>.json` (shared by all episodes of that niche, so a series keeps the same recurring characters). `tools/assets-sheet.mjs` renders each from four angles with a PENDING/APPROVED badge; nothing is animated until you approve (`tools/assets-approve.mjs`). A changed asset returns to pending. The models come from `template/themes/toon3d/kit.js` (costume system, horse, elephant, chariot, weapons, generic props). They are procedural toon models, not sculpted art. Skill: `shorts-assets`.

## Quality gates
`script-score.mjs` (before voice) and `review.mjs` (before render, `--video` after) write SCRIPTCHECK.md / REVIEW.md. FAIL blocks; waive only with a reason in `episode.json > review.waive["check label"]`. They are retention-hygiene checklists, not view predictors; the judgement lists at the bottom need a human or agent read.

## Workspace layout (this machine)
```
AI Videos From Code/
  .cursor/, .agents/skills/   Cursor wiring if you open this parent folder (rule + hooks point into shorts-studio-v1.1; skills mirrored by setup-agent --to .. --targets agents). Not needed if you open shorts-studio-v1.1 itself.
  shorts-studio-v1.1/         THIS project (general studio + niche folders such as myth/)
```
Tidy rules: nothing is written to an episode root except `episode.json`; scratch and superseded files go to `_archive/`; delete `5-video/snaps/` when done; `5-video/project/` and `5-video/previews/` are disposable and git-ignored.

## Keys (`.env.local` in this folder, git-ignored; see `.env.example`)
Optional: `GEMINI_API_KEY` (default narrator), `YOUTUBE_API_KEY` (free, outlier research), `HF_TOKEN` (raises the free HF GPU quota), `SFXMINT_API_KEY` (free, 3 CC0 downloads/day), `ELEVENLABS_API_KEY` (paid plan for commercial use). A niche may add its own `<niche>/.env.local`. `node tools/doctor.mjs` shows which are set.

## Licences and sources
Every asset has a row in `library/SOURCES.md`. SFX are synthesized by us. Three.js (MIT), GSAP, Kokoro (Apache-2.0), HyperFrames (Apache-2.0). Existing legacy SFX files have unrecorded provenance and are ignored by `sfx-plan` unless `--legacy`.

## Gotchas
- Never put a `transform` attribute on an element GSAP tweens: wrap in a static `<g transform>` and tween the inner `<g>`.
- Run HyperFrames only through `tools/hf-cli.mjs` (`HF_CLI` in `tools/common.mjs`).
- Never pipe a tool's output into `head` / `Select -First`: it kills the process mid-write.
- Free tiers and model deprecations change fast (Gemini TTS preview shuts down Dec 18, 2026; Chatterbox is archived). Provider code stays pluggable.
- Set the AI-content disclosure on each platform; `PUBLISH.md` reminds you.
