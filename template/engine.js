/* Shorts engine: shared by every episode. Provided globals: WORDS, DURATION. */
window.__timelines = window.__timelines || {};
const tl = gsap.timeline({ paused: true });
const NS = "http://www.w3.org/2000/svg";
const $ = (s) => document.querySelector(s);
const CAPCOL = Object.assign({ hi: "#e9b64a", base: "#f0e2c0" }, window.CAPCOL || {}); // caption highlight / resting colours (a style may set window.CAPCOL)
const PAL = Object.assign({ red: "#d4442f", gold: "#e9b64a", ink: "#0b0806" }, window.PALETTE || {});
const mk = (tag, attrs, parent) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};

/* chakra symbol */
(function () {
  const g = $("#chakra");
  if (PAL.ink === "#151515") { mk("circle", { r: 92, fill: "none", stroke: PAL.ink, "stroke-width": 26 }, g); mk("circle", { r: 62, fill: "none", stroke: PAL.ink, "stroke-width": 13 }, g); }
  mk("circle", { r: 92, fill: "none", stroke: PAL.red, "stroke-width": 12 }, g);
  mk("circle", { r: 62, fill: "none", stroke: PAL.gold, "stroke-width": 5 }, g);
  for (let i = 0; i < 16; i++) {
    const a = (i * 360) / 16;
    mk("path", { d: "M-9,-92 L0,-124 L9,-92 Z", fill: PAL.red, stroke: PAL.ink === "#151515" ? PAL.ink : "none", "stroke-width": 4, transform: `rotate(${a})` }, g);
    mk("line", { x1: 0, y1: -62, x2: 0, y2: -92, stroke: PAL.gold, "stroke-width": 4, transform: `rotate(${a})` }, g);
  }
  mk("circle", { r: 14, fill: PAL.gold }, g);
})();

/* deterministic stars */
(function () {
  const g = $("#stars");
  if (!g || g.dataset.skip) return;
  let s = 7;
  const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 70; i++) mk("circle", { cx: r() * 1080, cy: r() * 900, r: 1 + r() * 2.2, fill: "#f0e2c0", opacity: 0.25 + r() * 0.5 }, g);
})();

/* headline text helper: T(html, start, end, size, "red|gold|sm", top) */
const TX = $("#texts");
function T(html, a, b, size, cls, top) {
  const d = document.createElement("div");
  d.className = "txt " + (cls || "");
  /* anti-clutter: banner is ALWAYS in the top zone (y~300), small, never on the hero.
     `size` only hints relative weight; `top` is ignored on purpose. */
  d.style.fontSize = Math.max(64, Math.min(Math.round(size * 0.5), 96)) + "px";
  d.style.top = "300px";
  d.innerHTML = html;
  TX.appendChild(d);
  tl.fromTo(d, { opacity: 0, scale: 1.25, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: 0.22, ease: "back.out(2)" }, a);
  tl.to(d, { opacity: 0, duration: 0.16, ease: "power1.in" }, b - 0.16);
  return d;
}

/* captions from word timings: auto-grouped, spoken word highlighted */
(function () {
  const groups = [];
  let cur = [];
  const flush = () => cur.length && (groups.push(cur), (cur = []));
  WORDS.forEach((w, i) => {
    cur.push(w);
    const chars = cur.map((x) => x.text).join(" ").length;
    const next = WORDS[i + 1];
    const endsClause = /[.!?;:]$/.test(w.text) || (/,$/.test(w.text) && cur.length >= 3);
    const gap = next ? next.start - w.end > 0.45 : true;
    if (cur.length >= 6 || chars > 28 || endsClause || gap) flush();
  });
  flush();
  const CAPS = $("#caps");
  groups.forEach((words, i) => {
    const start = words[0].start;
    const last = words[words.length - 1];
    const nextS = i + 1 < groups.length ? groups[i + 1][0].start : DURATION - 0.1;
    const end = Math.min(nextS - 0.02, last.end + 0.5);
    const g = document.createElement("div");
    g.className = "grp";
    const spans = words.map((w) => {
      const s = document.createElement("span");
      s.textContent = w.text;
      g.appendChild(s);
      return s;
    });
    CAPS.appendChild(g);
    tl.set(g, { opacity: 1 }, Math.max(0, start - 0.04));
    tl.set(g, { opacity: 0 }, end);
    words.forEach((w, k) => {
      tl.fromTo(spans[k], { scale: 1.18 }, { scale: 1, duration: 0.14, ease: "power2.out", immediateRender: false }, w.start);
      tl.set(spans[k], { color: CAPCOL.hi }, w.start);
      tl.set(spans[k], { color: CAPCOL.base }, k + 1 < words.length ? words[k + 1].start : end);
    });
  });
})();

/* global motion */
tl.fromTo("#barfill", { scaleX: 0, transformOrigin: "0 0" }, { scaleX: 1, duration: DURATION - 0.1, ease: "none" }, 0);
if ($("#ridge2")) tl.to("#ridge2", { x: -60, duration: DURATION, ease: "none" }, 0);
if ($("#ridge1")) tl.to("#ridge1", { x: 40, duration: DURATION, ease: "none" }, 0);
if ($("#stars")) tl.to("#stars", { x: -30, duration: DURATION, ease: "none" }, 0);
if (document.querySelector(".spin")) gsap.set(".spin", { svgOrigin: "0 0" });

/* every .scene: slow push-in + paper flash on its cut */
document.querySelectorAll(".scene").forEach((el, i) => {
  const a = parseFloat(el.dataset.start);
  const d = parseFloat(el.dataset.duration);
  tl.fromTo(el, { scale: 1.07 }, { scale: 1, duration: d, ease: "none", immediateRender: false }, a);
  tl.fromTo("#flash", { opacity: 0.55 }, { opacity: 0, duration: 0.28, ease: "power2.out", immediateRender: false }, a);
});
tl.set("#flash", { opacity: 0 }, 0);

/* comic sun rays (only when the theme provides #raysSpin) */
(function () {
  const g = $("#raysSpin");
  if (!g) return;
  /* quieter sun: 10 short rays, one tone, thin outline */
  for (let i = 0; i < 10; i++) mk("path", { d: "M-30,-245 L0,-370 L30,-245 Z", fill: "#ffe27a", stroke: "#151515", "stroke-width": 4, transform: "rotate(" + (i * 36) + ")" }, g);
  tl.to(g, { rotation: 40, svgOrigin: "0 0", duration: DURATION, ease: "none" }, 0);
})();
document.querySelectorAll(".scene").forEach((el, i) => {
  if (window.THEME_ONCUT) window.THEME_ONCUT(tl, parseFloat(el.dataset.start), i);
});
