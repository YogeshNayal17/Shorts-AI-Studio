// Mark assets approved (or send them back).  Only run this AFTER the user has looked at the sheet and said yes.
//   node tools/assets-approve.mjs <slug>                       approve every asset this episode uses
//   node tools/assets-approve.mjs <slug> --ids krishna,drona   approve only these
//   node tools/assets-approve.mjs --ids krishna --revoke       back to pending (after a change request)
//   node tools/assets-approve.mjs list                         show the whole library
import path from "node:path";
import { epPaths, readJson } from "./common.mjs";
import { loadAssets, saveAsset } from "./assets-lib.mjs";

const args = process.argv.slice(2);
const opt = (n, d) => (args.includes("--" + n) ? args[args.indexOf("--" + n) + 1] : d);
if (args[0] && args[0] !== "list" && !args[0].startsWith("--")) epPaths(args[0]); // resolves the niche from the episode slug
const lib = loadAssets();
if (args[0] === "list") {
  for (const a of Object.values(lib)) console.log(`${(a.status || "pending").padEnd(8)} ${a.kind.padEnd(9)} ${a.id}  ${a.name}`);
  process.exit(0);
}
let ids = opt("ids") ? opt("ids").split(",") : null;
if (!ids) {
  const slug = args[0];
  if (!slug || slug.startsWith("--")) throw new Error("usage: node tools/assets-approve.mjs <slug> [--ids a,b] [--revoke] | list");
  const E = epPaths(slug);
  const ep = readJson(E.episode, {});
  const set = new Set(readJson(E.cast, { cast: [] }).cast || []);
  if (ep.hero) set.add(ep.hero);
  for (const s of readJson(E.shots, [])) for (const p of s.props || []) if (p.ref) set.add(p.ref);
  ids = [...set];
}
const revoke = args.includes("--revoke");
for (const id of ids) {
  const a = lib[id];
  if (!a) { console.warn("unknown asset: " + id); continue; }
  a.status = revoke ? "pending" : "approved";
  a.history = [...(a.history || []), { at: new Date().toISOString(), event: revoke ? "revoked" : "approved" }];
  if (!revoke) a.approvedAt = new Date().toISOString();
  saveAsset(a);
  console.log(`${a.status.padEnd(8)} ${id}`);
}
