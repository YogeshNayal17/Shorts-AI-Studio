---
name: blender-characters
description: Use Blender (headless, CPU only) to bring new characters into the shorts studio's character library: convert FBX/OBJ/Blender files to GLB with all animation clips, make restyled variants (chibi, low-poly), register your own exported models, and optionally drive a live Blender window over MCP. Works the same in Cursor, Claude Code, Codex, Antigravity and any agent that can run shell commands. Use when the user wants a new or different character, a new pack, a variant of a model, or says "use Blender".
---

# Blender and the character library

Every character in a video is a glTF model from `library/characters/` (catalog: `library/characters/catalog.json`, picture catalogue: `docs/characters/CHARACTERS.md`). No character is built from code. Blender is how new models get in. Full guide: `docs/BLENDER.md`. Blender never renders here (HyperFrames does), so no GPU is needed.

## Commands (run from `shorts-studio-v1.1/`, identical in every agent)
- `node tools/blender.mjs where` : which Blender will be used (env `BLENDER`, PATH, standard folders). If it prints "not found", tell the user the one fix: set env `BLENDER` to the executable.
- `node tools/blender.mjs convert <in.fbx|obj|blend|glb> <out.glb> [--anim clip.fbx ...] [--skin tex.png] [--textures dir]` : one GLB with every clip.
- `node tools/blender.mjs restyle <in.glb> <out.glb> --mode chibi [--head 1.5 --legs 0.65]` : big-head variant (rig and animations kept). `--mode lowpoly [--ratio 0.5]` only for dense models. `restyle <in.glb> --info` inspects.
- `node tools/blender.mjs run <script.py> [args]` : a Python script of your own (background mode).
- `node tools/characters.mjs fetch <pack|all>` / `scan` / `list [--pack id]` / `add <folder> --pack <id> [--tags a,b --licence CC0-1.0 --source url]` / `gallery [pack|all]`.

## Procedures
**New pack from the internet.** Check the licence first (CC0 or a licence that allows redistribution in a video project; record it in `library/SOURCES.md`). Add an entry to `library/characters/packs.json` (fetch recipe: `zip`, `urls`, `fbx`, or `fbx-anims`; `modelTags` regexes so models can be cast by tag), run `node tools/characters.mjs fetch <pack>`, then `gallery <pack>` and look at the PNGs before offering it.
**Variant of a model.** `restyle` into a folder, `characters.mjs add <folder> --pack <name> --tags ...`, `gallery <name>`, then use `"model": "<name>/<Model>"` in the asset spec.
**User models from the Blender window.** Ask them to export GLB (Skinning and Animation on, Apply Modifiers on, actions named Idle/Walk/Run/Jump/Wave/Death), drop it in a folder, then `characters.mjs add`.
**Live bridge (optional).** Only if the user wants the agent to drive the open Blender window: `uvx mcp-for-blender setup` (configures their agents and the add-on) or `node tools/setup-agent.mjs --blender-mcp` (project-level config for Cursor, Claude Code, Antigravity, Gemini CLI). The result must still be exported to GLB and registered so the studio uses a file, not the live session.

## Rules
- Only add models whose licence allows it; never claim a model is CC0 without a source page that says so.
- Keep outputs in `library/characters/<pack>/`; never commit `_cache/`.
- Look at the gallery image before saying a model is fine (conversions can lose textures; decimation can wreck faces).
- Do not paste or request API keys; Blender needs none.
