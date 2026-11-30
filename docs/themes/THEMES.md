# Visual themes

Pick one before the assets stage: the characters you approve are drawn in the chosen theme. The sample scene is rendered by the real engine, so a video looks like this.

![overview](overview.png)

| id | name | look | characters | best for | caption font |
|---|---|---|---|---|---|
| `toon3d` | Toon 3D | Rounded cartoon figures, ink outlines, bright flat colours. The studio default. | Kenney Mini, Vuena, KayKit and Quaternius characters, picked by tags | explainers, stories, family-friendly channels | Bangers |
| `comic-pop` | Comic Pop | Thick ink lines, halftone dots and loud primary colours, like a printed comic page. | Quaternius, KayKit and Vuena characters | action, hype, fun facts, superhero energy | Bangers |
| `minecraft` | Blocky Voxel | Everything is built from cubes with pixel textures: block characters, block trees, block clouds. | Kenney Blocky and Vuena blocky characters | gaming, how-it-works, challenges, kids | Silkscreen |
| `pixel` | Pixel Art 16-bit | Low-resolution retro game look: 16-colour palette, dithering, chunky pixels. | Kenney Animated (retro) and Kenney Mini toy characters | retro, tech history, nostalgia, gaming | Press Start 2P |
| `paper` | Paper Cut-out | Layered cut paper with white edges and soft drop shadows on a cardboard stage. | Kenney Mini characters squashed flat like cut-out puppets | folk tales, culture, calm storytelling | Chewy |
| `anime` | Anime Cel | Big sparkly eyes, crisp cel shading, glowing sky, thin coloured lines, drifting petals. | Quaternius (ninjas, kimono, witches, elves...) and Kenney Animated characters | drama, emotion, myths, heroes | Anton |
| `lowpoly` | Low-Poly | Faceted flat-shaded shapes and sunset gradients, no outlines. | KayKit Adventurers and Skeletons, Quaternius RPG characters | nature, travel, science, calm tech | Rubik |
| `clay` | Claymation | Soft matte clay with fingerprint texture and a miniature tilt-shift blur. | Kenney Mini toy characters and Quaternius cute monsters | friendly explainers, kids, food, comedy | Fredoka |
| `watercolor` | Storybook Watercolor | Washed-out colour, wobbly ink lines, pigment edges and paper grain. | Quaternius and Kenney Mini characters | fairy tales, history, gentle stories | Caveat Brush |
| `neon` | Neon Synthwave | Dark night, glowing neon outlines, grid floor and a striped sun, with bloom. | Kenney Animated, Vuena blocky and the Quaternius robot | tech, crime, space, the future | Orbitron |
| `blueprint` | Blueprint | White technical line-art on a blue drafting grid. | Quaternius robot, Vuena and Kenney Mini characters | engineering, inventions, how things work, finance | Share Tech Mono |
| `noir` | Ink Noir | Black-and-white hatching, heavy ink lines and film grain on old paper. | Quaternius characters (suits, doctors, old classy...) | mystery, true crime, the dark side of history | Special Elite |
| `stickman` | Stickman Sketch | Bold black-ink stickman figures on a clean sketchbook stage with hand-drawn outlines. | Rigged & animated CC0 Stickman pack (hero, king, wizard, suit, knight, female) | explainers, comedy, storytelling, facts, commentary | Caveat Brush |
| `folk-puppet` | Folk Puppet 2D | Minimalist 2D articulated puppets with crisp ink outlines, warm parchment diorama stage, and clean negative space. | Articulated 2D folk-puppet characters with cultural headgear, dhotis, beards and weapons | mythology, epics, Indian history, folk tales | Rubik |

## Choosing
- Per channel: `<niche>/niche.json > visual.theme` (`"theme": "minecraft"`).
- Per episode: `episode.json > theme`.
- Change the theme BEFORE `node tools/assets-sheet.mjs <slug>`; asset sheets render in the chosen theme. Re-run the sheet and re-approve if you switch later.
- Regenerate these previews: `node tools/theme-preview.mjs` (one theme: `node tools/theme-preview.mjs anime`).

## Characters
Every character is a CC0 glTF model from `library/characters/` (13 packs, 145 models: Kenney, KayKit, Quaternius, Vuena). Nothing is built from code. A theme only chooses which packs it draws from (`template/styles/<id>/style.js > glb.packs`); the model for each character is picked by its tags, or named explicitly.
- See what exists: `docs/characters/CHARACTERS.md` and the pictures `docs/characters/<pack>-<page>.png` (`node tools/characters.mjs gallery`).
- Choose a model: in the asset spec set `"model": "<pack>/<Model>"` (e.g. `"quaternius-ultimate/Wizard"`), or steer the automatic pick with `"tags": ["female", "suit"]`. Models bring their own costume, so crowns, beards and weapons in an asset spec are not drawn; animals, monsters, robots and skeletons are only cast when a tag asks for them.
- The packs are mostly Western-fantasy or generic: right for generic, fantasy and modern channels, a poor fit for culturally specific costume. Cast by explicit model and check the asset sheet.
- Make or import your own with Blender (CPU only, any agent): `docs/BLENDER.md`.
- Thumbnails use the same cast model as the video.

## Add a theme
Copy `template/styles/<existing>/` to a new id, edit `style.js` (materials, light, sky, stage, post-process) and `style.css` (headline and captions), add a row to `template/styles/catalog.json`, run the preview.
