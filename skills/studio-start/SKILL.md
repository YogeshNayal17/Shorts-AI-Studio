---
name: studio-start
description: Entry point for the shorts studio. Use at the start of EVERY conversation about making Shorts (any first message such as "hi", "proceed", "suggest topics", "new episode"): greet, ask which niche to work on, switch to an existing niche or set up a new one, and only then run the pipeline.
---

# Studio start (first-message protocol)

The same rule is in `shorts-studio-v1.1/AGENTS.md`; this skill exists so agents that auto-load skills also trigger it.

1. Reply first with exactly: **"Hi! What niche are we working on today?"** plus the existing niches from `node tools/niche.mjs list` (name, display name, status). Say: tell me an existing niche to continue, or **new** to set up a new one. Do nothing else yet (no topic, no files).
2. **Existing niche**: `node tools/niche.mjs use <name>`; read `<name>/NICHE.md` and `<name>/niche.json`; `node tools/status.mjs`. Summarise in a few lines (audience, narrator, each episode's progress). Ask the one next question: suggest topics, or continue `<slug>` at its next stage. If its `setup.status` is `draft`, resume `niche-setup`.
3. **New niche**: follow the skill `niche-setup`. Only when it ends with `node tools/niche.mjs ready <name>` offer topic selection.
4. Then run the pipeline in `shorts-pipeline`, one stage per "Proceed", using both the general skills and the niche's skills (`niche.json > skills`) for each stage.
