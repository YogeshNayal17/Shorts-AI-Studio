# Shorts studio: instructions for any AI agent

This folder is a general-purpose, agent-independent studio that turns a niche into finished 9:16 Shorts through conversation: topic, research, script, voice, asset approval, 3D animation with SFX, publish pack. It works the same in Cursor, Claude Code, Codex, Antigravity, Gemini CLI, Windsurf or a plain chat with a shell: everything is plain files plus Node scripts (`tools/*.mjs`). Run every command from this folder (`shorts-studio-v1.1/`).

## FIRST MESSAGE PROTOCOL (mandatory, every new conversation)
Whatever the user's first message says ("Hi", "proceed", "suggest topics", anything), your first reply is:

> **Hi! What niche are we working on today?**
> Existing: `<list from node tools/niche.mjs list: name, display name, status>`
> Tell me an existing niche to continue, or say **new** to set up a new one.

Do not start any pipeline stage, write any file, or pick a topic before the niche is chosen. (If the first message already names a niche, skip the question and go to step 1 with it.)

1. **Existing niche.** Run `node tools/niche.mjs use <name>`. Read `<name>/NICHE.md` and `<name>/niche.json`, run `node tools/status.mjs`, and read the skills listed in `niche.json > skills` when you reach the stage they cover. Reply in a few lines: the niche, its audience and narrator, the state of each episode. Then ask the one next question: "Suggest topics, or continue `<slug>` at `<next stage>`?" If the niche's `setup.status` is `draft`, resume setup (step 2) instead.
2. **New niche.** Follow the skill `niche-setup` (`skills/niche-setup/SKILL.md`): interview the user, run `node tools/niche.mjs new <name> --preset <p>`, generate the niche's skills and brief from the templates, show them for approval, then `node tools/niche.mjs ready <name>`. Only after that, offer topic selection.

After the niche is ready, the pipeline below runs for that niche until the publish pack.

## One stage per "Proceed" (stop at every arrow)
The user advances the pipeline by saying "proceed" (or giving the answer you asked for). Never run two stages in one reply. End each stage with: what was produced, its file paths, the numbers that matter, and the exact next question. The full playbook is the skill `shorts-pipeline`.

| # | Stage | Skill / tool | Output (inside `<niche>/episodes/<slug>/`) | Then ask |
|---|---|---|---|---|
| 1 | Topic | `topic-selection` + the niche's topic skill | ranked shortlist of 5 in `<niche>/research/topics/` | Which topic? |
| 2 | Research | `shorts-research` + the niche's research skill | `1-research/FACTS.md` | OK to script? |
| 3 | Script | `shorts-script` + the niche's style skill, then `tools/script-score.mjs` | `2-script/*` | Approve the script? |
| 4a | Voice audition | `node tools/voice.mjs <slug> --audition` | `3-voice/audition/` (20 s, 3 voices) | Which voice? |
| 4b | Voice | `node tools/voice.mjs <slug>`, `tools/trim-voice.mjs` | `3-voice/voice.wav`, `words.json` | Approve the voice? |
| 5a | Theme + casting + assets | confirm the theme (`docs/themes/overview.png`), cast characters from `docs/characters/CHARACTERS.md`, then `shorts-assets`, `tools/assets-sheet.mjs` | `4-assets/sheet/`, `<niche>/library/assets/` | Approve these characters/props? |
| 5b | Cut-scene storyboard | `shorts-animation`: `shots.json` / `gen-shots.mjs`, `beats-plan.mjs`, `sfx-plan.mjs`, `build.mjs` (no render), `tools/storyboard.mjs` | `5-video/shots.json`, `5-video/storyboard/`, `5-video/STORYBOARD.md` | Approve these cut scenes and actions? |
| 5c | Animation preview | `shorts-animation`, `tools/build.mjs --preview`, `sync-check.mjs` | `5-video/previews/<slug>.preview.mp4` | Approve the preview? |
| 6 | Render + gate | `tools/build.mjs --render`, `review.mjs`, `sync-check.mjs` | `output/<slug>.mp4` | Looks right? |
| 7 | Publish | `shorts-publish-metadata`, `thumbnail3d.mjs`, `publish-meta.mjs` | `6-publish/*`, copied to `output/` | Upload |
| 8 | Learn | `shorts-evaluate` gate 3 | `6-publish/RESULTS.md`, `research/decisions.md` | - |

Never build or render video (`--preview` / `--render`) until the user has approved both the assets (`tools/assets-approve.mjs`) AND the cut-scene storyboard (`5-video/STORYBOARD.md`); never jump directly from approved assets to video generation.

## Where things live
```
shorts-studio-v1.1/                general-purpose (shared by every niche)
  AGENTS.md  CLAUDE.md  GEMINI.md  README.md       agent instructions (this file is the source)
  tools/       all Node tools (+ tts/, hooks/, legacy/)       template/   video templates, 3D kit, fonts
  skills/      general skills: shorts-pipeline, shorts-script, shorts-assets, shorts-animation, niche-setup, ...
  presets/     starting profiles and niche-skill templates for `niche.mjs new`
  library/sfx/ shared sound effects (+ SOURCES.md)        models/ .venv-tts/ .env.local   machine-level
  niche/<name>/                    one folder per channel (has niche.json); new niches always go inside niche/
    niche.json  NICHE.md           profile (numbers) and brief (words)
    skills/                        the niche's own skills: <niche>-topic-selection, <niche>-research, <niche>-style
    library/assets/                approved characters and props (series continuity)
    research/                      topics/ (shortlists), decisions.md, series.md
    episodes/<slug>/               episode.json + 1-research 2-script 3-voice 4-assets 5-video 6-publish output _archive
```
`tools/common.mjs > epPaths(slug)` is the single definition of the episode paths; scripts must use it. Which niche a tool uses: `--niche <name>` flag, else env `STUDIO_NICHE`, else the active niche (`node tools/niche.mjs use <name>`), and a slug is found in whichever niche contains it. Only `episode.json` lives at an episode root; scratch and superseded files go to `_archive/`; finals only in `output/`.

## Skills
Skills are plain folders with a `SKILL.md`: general ones in `skills/`, niche ones in `<niche>/skills/`. If your agent auto-discovers skills, run `node tools/setup-agent.mjs` once to mirror them into `.agents/skills`, `.claude/skills` and `.agent/skills`. If it does not, open the `SKILL.md` that matches the current stage by path and follow it. The niche skills extend the general ones: apply both (the niche skill wins where they differ).

## Hard rules
- **Secrets.** Keys live in `.env.local` (git-ignored). Never read, print, echo or ask for them; never paste them into chat. Tools load them themselves. `node tools/doctor.mjs` reports only set / not set.
- **No invented facts.** Every claim in a script traces to `1-research/FACTS.md`. Folk material is labelled as folk.
- **3D engine, theme chosen up front.** Videos are built once, in the theme the user picked from `docs/themes/` (14 themes: toon3d, comic-pop, minecraft, pixel, paper, anime, lowpoly, clay, watercolor, neon, blueprint, noir, stickman, folk-puppet). Before the assets stage, show `docs/themes/overview.png` (make it with `node tools/theme-preview.mjs`) and have the user confirm the theme; compare looks with those samples, never by rendering alternative versions of an episode. Fix problems in the one episode.
- **Length follows the voice.** Never cut, speed up or pad audio to hit a number (hard limit 180 s; expressive episodes run 55-90 s). 1080x1920. Keep text and key objects clear of the bottom 670 px and platform edges.
- **Quality gates** (`2-script/SCRIPTCHECK.md`, `5-video/REVIEW.md`) are hygiene checklists, not view predictors. A FAIL blocks the render; waive only with a written reason in `episode.json > review.waive`.
- **Free-first.** CC0 / permissive assets recorded in `library/SOURCES.md`. Do not rotate or create multiple free accounts. Do not use `edge-tts` or research-only models (VibeVoice) for monetised output.
- **Characters are library models, never built from code.** CC0 glTF packs in `library/characters/` (`node tools/characters.mjs list`), cast by `model` / `tags` in the asset spec. New or changed models come in through Blender, headless and CPU-only: skill `blender-characters`, `docs/BLENDER.md` (identical in every agent).
- **Paid or generative image/video tools** of your agent (image or video generation) only on an explicit user request.
- **HyperFrames** only through `tools/hf-cli.mjs` (`HF_CLI` in `tools/common.mjs`), never a global install.
- Never pipe a tool's output into `head` / `Select -First`: it kills the process mid-write. Redirect to a file and read that.
- Disclose AI voice and visuals on every platform (`PUBLISH.md` reminds).

## Agent notes
- **Cursor:** `.cursor/rules/studio.mdc` (always on) repeats the first-message protocol; `.cursor/hooks.json` wires the secret guard, episode lint and gate follow-up. If the workspace root is a parent folder, the parent's `.cursor/` must point to this folder.
- **Claude Code:** `CLAUDE.md` imports this file; `.claude/settings.json` registers the secret guard hook. Skills mirror: `node tools/setup-agent.mjs`.
- **Codex / Antigravity / Gemini CLI / others:** read this `AGENTS.md` (Antigravity also reads `GEMINI.md`). No hooks: the secret rule above is a promise you must keep. Skills: mirror with `setup-agent.mjs` or read by path.
- **Missing capabilities.** Web search/fetch is whatever your agent offers; without it use `node tools/topic-research.mjs` (yt-dlp) and ask the user to paste sources. If a tool needs something missing, run `node tools/doctor.mjs` and tell the user the one fix.
