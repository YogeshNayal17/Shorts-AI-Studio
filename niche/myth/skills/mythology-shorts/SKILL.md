---
name: mythology-shorts
description: Entry point for the mythology/unheard-stories Shorts channel (the "myth" preset). Redirects to the 3D, staged shorts-pipeline. Use when the user says "new episode", "make a short about <myth>", "what's next" for the mythology channel.
---

# Mythology Shorts (the `myth` channel preset)

The old comic-theme orchestrator is retired. The framework is 3D only (`toon3d`) and everything lives in `shorts-studio-v1.1/`.

1. Make the niche active: `node tools/niche.mjs use myth` (run from `shorts-studio-v1.1/`).
2. Follow `shorts-pipeline` (stages, folder layout, one stage per "Proceed"), with the myth-specific skills `myth-topic-selection` (famous-anchor rule) and `myth-research` (primary-text tiers, Audience angle).
3. Every file of an episode lives in `shorts-studio-v1.1/myth/episodes/<slug>/` under `1-research` ... `6-publish`; the finished upload set is `output/`.
