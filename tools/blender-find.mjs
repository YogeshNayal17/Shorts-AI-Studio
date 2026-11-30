// Locate Blender on any OS (env BLENDER, PATH, then the usual install folders). Shared by tools/blender.mjs and tools/characters.mjs.
import fs from "node:fs";
import path from "node:path";

export function findBlender() {
  if (process.env.BLENDER && fs.existsSync(process.env.BLENDER)) return process.env.BLENDER;
  const exe = process.platform === "win32" ? "blender.exe" : "blender";
  for (const d of (process.env.PATH || "").split(path.delimiter)) if (d && fs.existsSync(path.join(d, exe))) return path.join(d, exe);
  const roots = process.platform === "win32" ? ["C:/Program Files/Blender Foundation", "C:/Program Files (x86)/Blender Foundation"] : process.platform === "darwin" ? ["/Applications/Blender.app/Contents/MacOS"] : ["/usr/bin", "/snap/bin", "/opt", "/usr/local/bin"];
  for (const r of roots) {
    if (!fs.existsSync(r)) continue;
    if (fs.existsSync(path.join(r, exe))) return path.join(r, exe);
    for (const s of fs.readdirSync(r).sort().reverse()) if (fs.existsSync(path.join(r, s, exe))) return path.join(r, s, exe);
  }
  return null;
}
