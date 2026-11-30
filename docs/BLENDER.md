# Blender in the studio (works from Cursor, Claude Code, Codex, Antigravity, Gemini CLI, or no agent at all)

Blender is only used for **characters**: converting packs to GLB, making variants of a model, and authoring your own. It never renders a video (HyperFrames does), so **no GPU is needed**: everything below is CPU-only modelling, rigging and export.

The integration is plain files plus shell commands, so it behaves the same in every agent. There are three levels; you only need the first.

## Level 1: headless commands (no setup, every agent)
Any agent that can run a shell command can drive Blender through `node tools/blender.mjs`. Blender is found automatically (env `BLENDER`, then `PATH`, then the standard install folders on Windows, macOS and Linux). Check with `node tools/blender.mjs where`; `node tools/doctor.mjs` reports it too. Tested with Blender 5.2.

| command | what it does |
|---|---|
| `node tools/blender.mjs convert <in.fbx\|obj\|blend\|glb> <out.glb> [--anim clip.fbx ...] [--skin tex.png]` | one GLB with every animation clip (Quaternius and Kenney FBX packs, Mixamo downloads). `--anim` adds clips that live in separate FBX files. |
| `node tools/blender.mjs restyle <in.glb> <out.glb> --mode chibi [--head 1.5 --legs 0.65]` | big-head, short-leg variant that keeps the rig and animations |
| `node tools/blender.mjs restyle <in.glb> <out.glb> --mode lowpoly [--ratio 0.5]` | decimated copy. For dense models (10k+ triangles) only; low-poly packs lose their faces |
| `node tools/blender.mjs restyle <in.glb> --info` | meshes, bones, clips, triangle counts |
| `node tools/blender.mjs run <script.py> [args]` | your own Blender Python script (runs with `--background --factory-startup`) |

Typical jobs an agent can do on its own:
1. **Bring in a new pack.** Add it to `library/characters/packs.json` (download recipe) and run `node tools/characters.mjs fetch <pack>`; FBX files are converted with `convert` automatically. Then `node tools/characters.mjs gallery <pack>` to see the models.
2. **Make a variant.** `restyle ... --mode chibi`, then `node tools/characters.mjs add <folder> --pack my-variants --tags chibi` registers it; cast it with `"model": "my-variants/Rogue_chibi"` in an asset spec.
3. **Inspect before using.** `restyle <glb> --info` shows whether a model is skinned, how many clips it has, and its size.

## Level 2: hand off from the Blender window (you model, the agent registers)
Use this to author or fix a character by hand.
1. In Blender: **File > Export > glTF 2.0 (.glb)**. Keep **Include > Skinning** and **Animation** on, **Apply Modifiers** on, +Y up. Name actions in plain words (`Idle`, `Walk`, `Run`, `Jump`, `Wave`, `Death`): the studio finds clips by those keywords.
2. Save the `.glb` files in a folder, then run `node tools/characters.mjs add <folder> --pack <your-pack> --licence CC0-1.0 --tags hero,casual --source <where it came from>`.
3. `node tools/characters.mjs gallery <your-pack>` to look at it, then use `"model": "<your-pack>/<Name>"` in an asset spec.
Models without animations still work (they get a gentle sway). Only add models you have the right to use, and record the licence in `library/SOURCES.md`.

## Level 3 (optional): a live bridge so the agent can drive the open Blender window
This uses the community **BlenderMCP** project ([ahujasid/blender-mcp](https://github.com/ahujasid/blender-mcp), package `mcp-for-blender`): an MCP server plus a Blender add-on. It is not part of the studio and not required; Level 1 covers every workflow the studio needs. Use it when you want to say "make the head bigger and show me" while looking at Blender.

One command configures the clients it finds (it lists Claude Desktop, Claude Code, Codex, Cursor, VS Code, Windsurf, OpenCode and Antigravity) and installs the add-on:
```
uvx mcp-for-blender setup          # needs uv: winget install --id=astral-sh.uv -e   (macOS: brew install uv)
```
Or add the server by hand. The entry is the same everywhere, only the file differs:
```json
{ "mcpServers": { "blender": { "command": "uvx", "args": ["mcp-for-blender"] } } }
```
| agent | where |
|---|---|
| Cursor | `.cursor/mcp.json` in the project (or Settings > MCP) |
| Claude Code | `.mcp.json` in the project (or `claude mcp add blender -- uvx mcp-for-blender`) |
| Antigravity | `.agents/mcp_config.json` in the project, or `~/.gemini/config/mcp_config.json` for all projects |
| Gemini CLI | `.gemini/settings.json` in the project (same `mcpServers` object) |
| Codex | `~/.codex/config.toml`: `[mcp_servers.blender]` with `command = "uvx"` and `args = ["mcp-for-blender"]` |

`node tools/setup-agent.mjs --blender-mcp` writes the project-level entries for Cursor, Claude Code, Antigravity and Gemini CLI for you (it never touches your home folder and prints the Codex snippet).

Then, once: `uvx mcp-for-blender install-addon`, in Blender enable **Edit > Preferences > Add-ons > Interface: MCP for Blender**, press **N** in the 3D viewport and click **Start MCP Server** on the *MCP for Blender* tab (port 9876). Fully quit and reopen your agent after changing its MCP config. GUI apps do not always inherit your terminal PATH: if the agent cannot find `uvx`, put its full path in `command` (`where uvx` / `which uvx`).

Cautions: the add-on's socket has no authentication and can run Python inside Blender, so keep it on `localhost`; run only one MCP client against it at a time; when you are done, export the result to GLB and register it with Level 2 so the studio uses a file, not the live session.

## Troubleshooting
- `Blender not found`: set env `BLENDER` to `blender.exe` (Windows: `setx BLENDER "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe"`).
- A converted model is white or untextured: the FBX referenced a texture it could not find; pass `--textures <folder with the PNGs>` to `convert`.
- A model has no clips after converting: the animations were in separate files; pass them with `--anim`.
- Everything runs on CPU. Conversions take a few seconds per model; `characters.mjs fetch` runs three at a time.
