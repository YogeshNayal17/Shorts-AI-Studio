// Outlier finder: Shorts that beat their own channel's normal (the format worked, not the audience).
//   node tools/outlier.mjs "what happens if you swallow gum" ["query2" ...] [--days 365] [--max-subs 300000]
//        [--min-views 30000] [--min-factor 3] [--n 12] [--out research/topics/x.md] [--lang en] [--region US]
//   node tools/outlier.mjs --selftest
// Needs YOUTUBE_API_KEY in .env.local (free: Google Cloud console > YouTube Data API v3, no billing; 10,000 units/day).
// Quota per query: search.list = 100 units + about 3-8 units of lookups. Without a key it tells you to use tools/topic-research.mjs (yt-dlp, no key).
import fs from "node:fs";
import path from "node:path";
import { nicheDir, loadEnv } from "./common.mjs";

const API = "https://www.googleapis.com/youtube/v3";
export const parseDur = (iso) => {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/.exec(iso || "");
  return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : NaN;
};
export const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0;
};
const chunk = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

export async function findOutliers(queries, o, key) {
  let units = 0;
  const get = async (ep, params, cost) => {
    units += cost;
    const u = `${API}/${ep}?${new URLSearchParams({ ...params, key })}`;
    const r = await fetch(u);
    if (!r.ok) throw new Error(`${ep} ${r.status}: ${(await r.text()).slice(0, 200)}`);
    return r.json();
  };
  const after = new Date(Date.now() - o.days * 864e5).toISOString();
  const ids = new Set();
  for (const q of queries) {
    const s = await get("search", { part: "snippet", q, type: "video", videoDuration: "short", order: "viewCount", publishedAfter: after, maxResults: 50, relevanceLanguage: o.lang, regionCode: o.region }, 100);
    (s.items || []).forEach((i) => ids.add(i.id.videoId));
  }
  const vids = [];
  for (const c of chunk([...ids], 50)) {
    const v = await get("videos", { part: "snippet,statistics,contentDetails", id: c.join(",") }, 1);
    for (const x of v.items || []) {
      const d = parseDur(x.contentDetails?.duration);
      if (!(d <= 62)) continue;
      vids.push({ id: x.id, title: x.snippet.title, channelId: x.snippet.channelId, channel: x.snippet.channelTitle, published: x.snippet.publishedAt, views: +x.statistics.viewCount || 0, likes: +x.statistics.likeCount || 0, comments: +x.statistics.commentCount || 0, dur: d });
    }
  }
  const chans = {};
  for (const c of chunk([...new Set(vids.map((v) => v.channelId))], 50)) {
    const r = await get("channels", { part: "statistics,contentDetails", id: c.join(",") }, 1);
    for (const x of r.items || []) chans[x.id] = { subs: +x.statistics.subscriberCount || 0, hidden: x.statistics.hiddenSubscriberCount, uploads: x.contentDetails?.relatedPlaylists?.uploads };
  }
  let cand = vids.filter((v) => chans[v.channelId] && v.views >= o.minViews && (chans[v.channelId].hidden || chans[v.channelId].subs <= o.maxSubs));
  cand.forEach((v) => (v.subs = chans[v.channelId].subs));
  // baseline: median views of the channel's recent uploads (settled, >= 7 days old, excluding this video)
  const base = {};
  for (const ch of [...new Set(cand.map((v) => v.channelId))]) {
    const up = chans[ch].uploads;
    if (!up) continue;
    const pl = await get("playlistItems", { part: "contentDetails", playlistId: up, maxResults: 30 }, 1);
    const vs = [];
    for (const c of chunk((pl.items || []).map((i) => i.contentDetails.videoId), 50)) {
      const r = await get("videos", { part: "statistics,snippet,contentDetails", id: c.join(",") }, 1);
      for (const x of r.items || []) if (Date.now() - Date.parse(x.snippet.publishedAt) > 7 * 864e5 && parseDur(x.contentDetails?.duration) <= 62) vs.push({ id: x.id, views: +x.statistics.viewCount || 0 });
    }
    base[ch] = vs;
  }
  for (const v of cand) {
    const others = (base[v.channelId] || []).filter((x) => x.id !== v.id).map((x) => x.views);
    v.baseline = others.length >= 5 ? median(others) : NaN;
    v.factor = v.baseline > 0 ? v.views / v.baseline : NaN;
    v.perSub = v.subs ? v.views / v.subs : NaN;
    v.ageDays = Math.max(1, Math.round((Date.now() - Date.parse(v.published)) / 864e5));
  }
  cand = cand.filter((v) => Number.isNaN(v.factor) ? v.perSub >= 5 : v.factor >= o.minFactor);
  cand.sort((a, b) => (b.factor || 0) - (a.factor || 0) || b.perSub - a.perSub);
  return { rows: cand.slice(0, o.n), units, scanned: vids.length };
}

export function toMarkdown(queries, res) {
  const f = (n) => (Number.isFinite(n) ? n.toFixed(1) : "n/a");
  let md = `# Outliers for: ${queries.join(" | ")}\n\n_${res.scanned} Shorts scanned, ${res.units} API units used. An outlier beat its own channel's median (factor) or its subscriber count (views/sub). It shows the FORMAT pulled; it does not prove you will get the same result. The sample is biased toward search-visible videos._\n\n| views | subs | factor | views/sub | age d | channel | title | url |\n|---:|---:|---:|---:|---:|---|---|---|\n`;
  for (const r of res.rows) md += `| ${r.views} | ${r.subs} | ${f(r.factor)} | ${f(r.perSub)} | ${r.ageDays} | ${r.channel} | ${r.title.replace(/\|/g, "/")} | https://youtube.com/shorts/${r.id} |\n`;
  return md;
}

async function selftest() {
  const assert = (c, m) => { if (!c) throw new Error("selftest failed: " + m); };
  assert(parseDur("PT45S") === 45 && parseDur("PT1M2S") === 62 && Number.isNaN(parseDur("x")), "parseDur");
  assert(median([1, 9, 5]) === 5 && median([1, 3]) === 2, "median");
  // mock the API: one small channel with a 20x outlier among 6 normal uploads
  const iso = (d) => new Date(Date.now() - d * 864e5).toISOString();
  const mk = (id, views, age) => ({ id, snippet: { title: "t" + id, channelId: "C1", channelTitle: "Small", publishedAt: iso(age) }, statistics: { viewCount: String(views) }, contentDetails: { duration: "PT40S" } });
  const all = [mk("hit", 2_000_000, 30), ...[1, 2, 3, 4, 5, 6].map((i) => mk("n" + i, 90_000 + i * 1000, 20 + i * 5))];
  const real = globalThis.fetch;
  globalThis.fetch = async (u) => {
    const url = new URL(u);
    const ep = url.pathname.split("/").pop();
    const body = ep === "search" ? { items: [{ id: { videoId: "hit" } }] }
      : ep === "channels" ? { items: [{ id: "C1", statistics: { subscriberCount: "40000" }, contentDetails: { relatedPlaylists: { uploads: "UP" } } }] }
      : ep === "playlistItems" ? { items: all.map((x) => ({ contentDetails: { videoId: x.id } })) }
      : { items: all.filter((x) => url.searchParams.get("id").split(",").includes(x.id)) };
    return { ok: true, json: async () => body };
  };
  try {
    const res = await findOutliers(["q"], { days: 365, maxSubs: 300000, minViews: 30000, minFactor: 3, n: 5, lang: "en", region: "US" }, "K");
    assert(res.rows.length === 1 && res.rows[0].id === "hit", "outlier detected");
    assert(res.rows[0].factor > 15, "factor computed " + res.rows[0].factor);
    assert(res.units >= 100, "quota counted");
    console.log(toMarkdown(["q"], res));
  } finally { globalThis.fetch = real; }
  console.log("selftest OK");
}

if (import.meta.url === new URL(process.argv[1], "file://").href || process.argv[1]?.endsWith("outlier.mjs")) {
  const args = process.argv.slice(2);
  if (args.includes("--selftest")) await selftest();
  else {
    loadEnv();
    const flag = (n, d) => (args.includes("--" + n) ? args[args.indexOf("--" + n) + 1] : d);
    const queries = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
    if (!queries.length) throw new Error('usage: node tools/outlier.mjs "query" ["query2" ...] [--days 365] [--max-subs 300000] [--min-views 30000] [--min-factor 3] [--n 12] [--out file.md]');
    const key = process.env.YOUTUBE_API_KEY;
    if (!key) {
      console.error("YOUTUBE_API_KEY not set (free key, no billing: Google Cloud console > APIs > YouTube Data API v3 > Credentials; add to shorts-studio-v1.1/.env.local).\nNo-key fallback: node tools/topic-research.mjs \"" + queries[0] + "\" (uses yt-dlp).");
      process.exit(2);
    }
    const res = await findOutliers(queries, { days: +flag("days", 365), maxSubs: +flag("max-subs", 300000), minViews: +flag("min-views", 30000), minFactor: +flag("min-factor", 3), n: +flag("n", 12), lang: flag("lang", "en"), region: flag("region", "US") }, key);
    const md = toMarkdown(queries, res);
    const out = flag("out");
    if (out) { fs.writeFileSync(path.resolve(nicheDir(), out), md); console.log("wrote " + out); }
    console.log(md);
  }
}
