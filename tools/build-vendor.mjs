// Rebuild template/vendor/gltf-loader.min.js: three.js r160 GLTFLoader + SkeletonUtils as one IIFE that attaches to the global THREE
// already loaded from template/vendor/three.min.js (r160). Only needed when the three version changes. CPU only, needs network once.
//   node tools/build-vendor.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { studio } from "./common.mjs";

const work = path.join(os.tmpdir(), "studio-vendor");
fs.mkdirSync(work, { recursive: true });
const sh = (cmd, args) => { const r = spawnSync([cmd, ...args].join(" "), { cwd: work, shell: true, stdio: "inherit" }); if (r.status !== 0) throw new Error(cmd + " failed"); };
if (!fs.existsSync(path.join(work, "package.json"))) fs.writeFileSync(path.join(work, "package.json"), JSON.stringify({ name: "studio-vendor", private: true, type: "module" }));
if (!fs.existsSync(path.join(work, "node_modules", "three"))) sh("npm", ["install", "three@0.160.0", "esbuild", "--no-audit", "--no-fund"]);

const T = await import(path.join(work, "node_modules", "three", "build", "three.module.js").replace(/\\/g, "/").replace(/^([A-Za-z]):/, "file:///$1:"));
const names = Object.keys(T).filter((k) => /^[A-Za-z_$][\w$]*$/.test(k));
fs.writeFileSync(path.join(work, "shim.mjs"), "const T = window.THREE;\n" + names.map((k) => `export const ${k} = T.${k};`).join("\n") + "\n");
fs.writeFileSync(path.join(work, "entry.mjs"), 'import { GLTFLoader } from "./node_modules/three/examples/jsm/loaders/GLTFLoader.js";\nimport * as SkeletonUtils from "./node_modules/three/examples/jsm/utils/SkeletonUtils.js";\nwindow.THREE.GLTFLoader = GLTFLoader;\nwindow.THREE.SkeletonUtils = SkeletonUtils;\n');
sh("npx", ["esbuild", "entry.mjs", "--bundle", "--minify", "--format=iife", "--alias:three=./shim.mjs", "--outfile=gltf-loader.min.js"]);
fs.copyFileSync(path.join(work, "gltf-loader.min.js"), path.join(studio, "template", "vendor", "gltf-loader.min.js"));
console.log("wrote template/vendor/gltf-loader.min.js (" + Math.round(fs.statSync(path.join(studio, "template", "vendor", "gltf-loader.min.js")).size / 1024) + " KB)");
