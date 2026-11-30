// Syntax-checks the code cells of voice_batch.ipynb with the local Python: node tools/colab/check-notebook.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const nb = JSON.parse(fs.readFileSync(path.join(here, "voice_batch.ipynb"), "utf8"));
const src = nb.cells
  .filter((c) => c.cell_type === "code")
  .map((c) => c.source.join(""))
  .join("\n")
  .split("\n")
  .map((l) => (l.startsWith("!") ? "pass" : l))
  .join("\n");
const tmp = path.join(os.tmpdir(), "nb_check.py");
fs.writeFileSync(tmp, src);
const venv = path.join(here, "..", "..", ".venv-tts", "Scripts", "python.exe");
const r = spawnSync(fs.existsSync(venv) ? venv : "python", ["-m", "py_compile", tmp], { encoding: "utf8" });
console.log(r.status === 0 ? "notebook code cells: syntax OK" : r.stderr);
process.exit(r.status || 0);
