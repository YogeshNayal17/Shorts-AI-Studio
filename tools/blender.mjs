// Run a Blender script headless (no GPU needed for modelling/rigging/export). Finds Blender on any OS.
//   node tools/blender.mjs restyle <in.glb> <out.glb> --mode lowpoly [--ratio 0.5]
//   node tools/blender.mjs restyle <in.glb> <out.glb> --mode chibi [--head 1.5] [--legs 0.65]
//   node tools/blender.mjs restyle <in.glb> --info
//   node tools/blender.mjs convert <in.fbx|obj|blend|glb> <out.glb> [--anim clip.fbx ...] [--skin tex.png] [--textures dir]   -> one GLB with every clip
//   node tools/blender.mjs where                       print the Blender that will be used
//   node tools/blender.mjs run <script.py> [args...]   any script of yours (args after the script go after "--")
// Blender is found via env BLENDER, then PATH, then the usual install folders. `pip install bpy` is an alternative with no GUI install.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { studio } from "./common.mjs";
import { findBlender } from "./blender-find.mjs";

const [cmd, ...rest] = process.argv.slice(2);
const bl = findBlender();
if (cmd === "where") { console.log(bl || "Blender not found (set env BLENDER to blender.exe, or install it, or: pip install bpy)"); process.exit(bl ? 0 : 1); }
if (!bl) { console.error("Blender not found. Set env BLENDER to the executable path."); process.exit(1); }
let script, args;
if (cmd === "restyle") { script = path.join(studio, "tools", "blender", "restyle.py"); args = rest; }
else if (cmd === "convert") { script = path.join(studio, "tools", "blender", "convert.py"); args = rest; }
else if (cmd === "run") { script = path.resolve(rest[0]); args = rest.slice(1); }
else { console.error("usage: blender.mjs convert <in> <out.glb> | restyle <in.glb> <out.glb> --mode lowpoly|chibi | restyle <in.glb> --info | where | run <script.py> [args]"); process.exit(1); }
const r = spawnSync(bl, ["--background", "--factory-startup", "--python", script, "--", ...args.map((a) => (/^[^-].*\.(glb|gltf|fbx|obj|blend|png)$/i.test(a) ? path.resolve(a) : a))], { stdio: "inherit" });
process.exit(r.status ?? 1);
