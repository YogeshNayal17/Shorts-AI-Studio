---
name: shorts-assets
description: Asset stage of shorts-pipeline (before any animation). Works out the cast and props of an episode from the script (characters, animals, vehicles, weapons, objects), creates or reuses them in the shared asset library, renders an approval sheet (4 angles each, with status), STOPS for the user's approval or change requests, and only then marks them approved so the video can be built. Use when the user says "create the assets", "design the characters", "show me the characters/props", "approve assets", or after the voice is approved and before the animation starts.
---

# Shorts assets (stage 5a of `shorts-pipeline`; project `shorts-studio-v1.1/`; folder layout in `shorts-pipeline`)

Nothing is animated until the user has approved every character, animal, vehicle, weapon and key prop that the episode uses. `tools/build.mjs` enforces this for `toon3d`: it refuses to build while any referenced library asset is `pending` (override only with `--force-assets`, for internal tests).

## Procedure
1. **Cast list.** Read `2-script/script.txt`, `1-research/FACTS.md`, `2-script/retention-map.json`. List every named person, animal, vehicle, weapon and key object that appears on screen. Write `<niche>/episodes/<slug>/4-assets/cast.json`: `{ "cast": ["<asset-id>", ...] }` and set `episode.json > hero` to the protagonist's asset id.
2. **Reuse first.** `node tools/assets-approve.mjs list` shows the library. Approved assets are reused as they are (series continuity: the same recurring character looks identical in every episode). Only create what is missing or what must differ for this story.
3. **Create or edit assets** in `<niche>/library/assets/<id>.json` (a small script `<niche>/episodes/<slug>/4-assets/gen-assets.mjs` is the pattern: copy `myth/episodes/yudhishthira-chariot-3d/4-assets/gen-assets.mjs`, it imports `../../../../tools/assets-lib.mjs`; run it by redirecting output to a file, never pipe it into `Select -First`). Library files are written atomically, so an interrupted run cannot corrupt an approved asset:
   `{ id, name, kind: character|animal|vehicle|weapon|prop, notes (what the user will check), status: "pending", spec }`.
   - Character spec: `{ type: "npc", s, look: { body, pants, lower, skin, hair, h, w, hairStyle: cap|bald|bun|long|jata, headgear: none|crown|kirita|peacock|turban|helmet, gear, gem, beard: none|short|long, beardColor, mustache, outfit: tunic|armor|dhoti|ascetic|robe, trim, sash, cape, tilak, necklace, earrings, armbands, holds, holdsL } }` where `holds`/`holdsL` is a weapon type held in the right/left hand.
   - Animal/vehicle: `{ type: "horse"|"elephant"|"chariot", s, color, cloth, plume, flag, emblem, canopy }`.
   - Weapons: `mace bow warrow sword chakra conch trishul shield vajra flute umbrella`. Objects: `gate tree house rock star heart clock` and primitives.
   - Distinguish people by silhouette first (crown, beard, build, robe vs armour), colour second. Give each named person one unmistakable feature. Stylised archetypes only; say so in `notes` when iconography is simplified. Respect `<niche>/niche.json > sensitivities`: no mockery of deities or worship traditions.
4. **Render the sheet.** `node tools/assets-sheet.mjs <slug>` (pending assets only; `--all` for every asset, `--ids a,b` for some). Output `<niche>/episodes/<slug>/4-assets/sheet/sheets/<id>.png` (1920x1080, four angles, name, notes, PENDING badge) and `4-assets/sheet/overview.png`. Open the PNGs yourself first and fix anything obviously broken (floating parts, clipped meshes, unreadable silhouettes).
5. **Show the user** the sheets (embed the PNG paths) with one line per asset on what to look at, and ask: approve all, or which ones to change and how. STOP here.
6. **Change requests.** Edit the asset spec (or kit code in `template/themes/toon3d/kit.js` when a whole model needs work), re-run the sheet with `--ids`, show again. A changed spec automatically returns the asset to `pending`.
7. **Approval.** Only after the user says yes: `node tools/assets-approve.mjs <slug>` (all assets of the episode) or `--ids a,b`. Report which assets are approved. Then the next "Proceed" starts the animation (`shorts-animation`), where shots reference assets with `{ "ref": "<id>", x, y, z, action, mood }`.

## Casting characters (every character is a library model, never built from code)
An asset spec says who the character is; the character library says what they look like. 13 CC0 packs, 145 models (Kenney, KayKit, Quaternius, Vuena) live in `library/characters/`; the picture catalogue is `docs/characters/CHARACTERS.md` with sheets `docs/characters/<pack>-<page>.png` (regenerate: `node tools/characters.mjs gallery`).
Note: In the `folk-puppet` theme, characters are rendered directly from the asset spec's `look` (headgear, hairStyle, beard, outfit, dhoti, tilak, holds) as 2D articulated ink-outlined puppets — no Western 3D GLB pack is needed.
1. **Look at the options.** Show the user the theme's packs (`template/styles/<theme>/style.js > glb.packs`; sheets in `docs/characters/`). Models bring their own costume and are mostly Western-fantasy or generic: say so, and for culturally specific characters offer the closest models honestly rather than pretending they match.
2. **Cast each character.** In the asset spec set `"model": "<pack>/<Model>"` (explicit, wins over everything) or `"tags": ["female", "suit"]` to steer the automatic pick (tags: male, female, knight, king, wizard, elder, rogue, archer, warrior, soldier, suit, doctor, worker, casual, hero, pirate, viking, ninja, robot, zombie, animal, monster...; non-human models are only picked when a tag asks for them). `node tools/characters.mjs list --pack <id>` shows models, clips and tags. Skin and hair colours in the spec recolour untextured Skin/Hair materials.
3. **Render the sheet** (`assets-sheet.mjs`): it shows the model each character got, in the chosen theme. Look at it yourself first (T-pose, missing textures, wrong gender or size) and fix with `model` or `tags`.
4. **Need something else?** Another pack or a variant: skill `blender-characters` (`docs/BLENDER.md`): convert, restyle, register your own GLB, all CPU-only and the same in every agent.
Per episode, `episode.json > "characterPacks": ["pack", ...]` replaces the theme's packs. The asset library still stores the spec (tags, model, colours); changing a theme or a model returns an asset to pending, so re-approve after recasting.
## Quality bar for the sheet (check before showing)
- Every asset is recognisable at thumbnail size from its silhouette and colours.
- No part intersects another by accident; held weapons are in a hand, not in the face; nothing floats.
- Faces: eyes, brows, mouth readable; headgear sits on the head.
- Animals stand on four legs with a head, ears, tail (and trunk/tusks for elephants); vehicles have wheels that touch the ground line.
- Names and notes on the sheet say what the user is approving. Never claim photoreal or iconographically exact art; these are rounded toon models built from code.

## Limits (be honest with the user)
Models are procedural (primitives, lathes, tubes): clean and consistent, not sculpted. No hands with fingers, no cloth simulation, no per-character faces beyond the parametric features. If the user wants a specific asset to look richer, the options are: refine the code model, or import a CC0 GLB (not wired in yet), or AI image-to-3D via a free Hugging Face Space (needs a GPU quota, mesh must be decimated, static unless rigged).
