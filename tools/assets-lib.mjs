// Asset library helpers (characters, animals, vehicles, weapons, props) shared by build / assets-sheet / assets-approve.
// <niche>/library/assets/<id>.json = { id, name, kind, status: "pending"|"approved", notes, spec, history[], approvedAt? }
//   spec = a toon3d prop spec: { type: "npc"|"horse"|"elephant"|"chariot"|<weapon>|..., s, color, look:{...}, ... }
// Shots reference assets as { "ref": "<id>", x, y, z, action, mood, ... }; build merges the spec in, so an approved look cannot drift.
import fs from "node:fs";
import path from "node:path";
import { assetLibDir } from "./common.mjs";

/** the active niche's asset library: <niche>/library/assets (call after epPaths(slug) or with --niche / .active-niche set) */
export const assetDir = () => assetLibDir();
export const KINDS = ["character", "animal", "vehicle", "weapon", "prop"];

export function loadAssets() {
  fs.mkdirSync(assetDir(), { recursive: true });
  const out = {};
  for (const f of fs.readdirSync(assetDir()).filter((n) => n.endsWith(".json"))) {
    const txt = fs.readFileSync(path.join(assetDir(), f), "utf8");
    if (!txt.trim()) { console.warn(`! <niche>/library/assets/${f} is empty (interrupted write?); ignoring it. Recreate it from the episode's gen-assets script.`); continue; }
    const a = JSON.parse(txt);
    out[a.id] = a;
  }
  return out;
}
export function saveAsset(a) {
  fs.mkdirSync(assetDir(), { recursive: true });
  // atomic: write a temp file, then rename, so an interrupted process can never leave a half-written asset
  const dst = path.join(assetDir(), a.id + ".json"), tmp = dst + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(a, null, 2));
  fs.renameSync(tmp, dst);
}
const defined = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v !== undefined));
/** flat look object for buildHero from a spec ({color,pants,hair,skin} shorthand + look) */
export const lookOf = (spec) => defined({ body: spec.color, pants: spec.pants, hair: spec.hair, skin: spec.skin, model: spec.model, tags: spec.tags, name: spec.name, ...(spec.look || {}) });
/** the look the kit casts a character from, for an npc prop (the same expression as makeProp in template/themes/toon3d/kit.js) */
export const npcLook = (p) => Object.assign({ body: p.color, pants: p.pants, hair: p.hair, skin: p.skin, model: p.model, tags: p.tags, name: p.name }, p.look || {});
/** merge an asset spec with per-shot placement/animation fields */
export function expandRef(p, assets, used) {
  if (!p || !p.ref) return p;
  const a = assets[p.ref];
  if (!a) throw new Error(`shots.json references unknown asset "${p.ref}". Create it in <niche>/library/assets/${p.ref}.json (see skills/shorts-assets).`);
  used?.add(p.ref);
  const { ref, look, ...rest } = p;
  return { ...a.spec, ...rest, look: { ...(a.spec.look || {}), ...(look || {}) } };
}
export function unapproved(ids, assets) {
  return [...ids].filter((id) => assets[id] && assets[id].status !== "approved");
}
