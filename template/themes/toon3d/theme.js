/* toon3d theme: stylised Three.js world, drawn purely from the seek time (deterministic, no render loop).
   Inputs (injected by tools/build.mjs): WORDS, DURATION, window.SHOTS (see tools/shots-plan.mjs), window.LOOK.
   Budget rules (iGPU / software WebGL): < 40 visible meshes per shot, MeshToonMaterial only, no real-time shadows, pixelRatio 1. */
window.PALETTE = { red: "#ff4d4d", gold: "#ffd23f", ink: "#111111" };
window.THEME_ONCUT = function () {};

(function () {
  const W = 1080, H = 1920;
  const STYLE = TOON.STYLE; // style layer (template/styles/<id>): materials, light, post-process, custom stage. {} = classic toon3d
  const LOOK = TOON.look(Object.assign({}, window.LOOK, STYLE.look || {}));
  const { C, clamp, ease, hash, toon, part, buildHero, makeProp } = TOON;

  const canvas = document.getElementById("gl3d");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(38, W / H, 0.1, 120);
  const LT = Object.assign({ hemi: [0xffffff, 0xb4c4d8, 1.05], sun: [0xffffff, 1.15] }, STYLE.light || {});
  scene.add(new THREE.HemisphereLight(LT.hemi[0], LT.hemi[1], LT.hemi[2]));
  const sun = new THREE.DirectionalLight(LT.sun[0], LT.sun[1]);
  sun.position.set(4, 8, 6);
  scene.add(sun);
  if (LT.rim) { const rim = new THREE.DirectionalLight(LT.rim[0], LT.rim[1]); rim.position.set(-5, 4, -6); scene.add(rim); }
  const post = STYLE.post ? STYLES.makePost(renderer, STYLE.post, W, H) : null;
  const drawScene = () => (post ? post.render(scene, cam) : renderer.render(scene, cam));

  /* mouth openness from word timings: syllable-like pulses inside each spoken word */
  function wordAt(t) {
    let lo = 0, hi = WORDS.length - 1, ans = -1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (WORDS[m].start <= t) (ans = m), (lo = m + 1); else hi = m - 1; }
    return ans;
  }
  function speech(t) {
    const i = wordAt(t);
    if (i < 0) return { open: 0, beat: 0, idx: -1 };
    const w = WORDS[i];
    const dur = Math.max(0.12, w.end - w.start);
    const p = (t - w.start) / dur;
    if (p > 1.15) return { open: 0, beat: Math.exp(-(t - w.start) * 6), idx: i };
    const syl = Math.max(1, Math.round(w.text.replace(/[^a-z]/gi, "").length / 3.2));
    const open = (0.25 + 0.75 * Math.pow(Math.abs(Math.sin(Math.PI * syl * clamp(p, 0, 1))), 0.8)) * (0.7 + 0.3 * hash(i));
    return { open: clamp(open, 0, 1), beat: Math.exp(-(t - w.start) * 6), idx: i };
  }

  const MOODS = {
    neutral: { brow: 0, browY: 0, eye: 1, eyeY: 1, m0: 0.12, mw: 1.3 },
    happy: { brow: 0, browY: 0.03, eye: 1, eyeY: 0.8, m0: 0.3, mw: 1.9 },
    worried: { brow: -0.42, browY: 0.04, eye: 1.05, eyeY: 1, m0: 0.1, mw: 1.0 },
    angry: { brow: 0.5, browY: -0.03, eye: 1, eyeY: 0.85, m0: 0.2, mw: 1.5 },
    shock: { brow: -0.1, browY: 0.1, eye: 1.4, eyeY: 1.35, m0: 0.75, mw: 1.0 },
    sad: { brow: -0.32, browY: 0, eye: 1, eyeY: 0.9, m0: 0.06, mw: 0.9 },
  };

  function poseHero(h, t, lt, sh, hs) {
    if (h.custom) { h.custom.pose(t, lt, sh, hs, sh.mute ? { open: 0, beat: 0, idx: -1 } : speech(t)); return; } // glTF character: clip-driven
    const mood = MOODS[sh.mood] || MOODS.neutral;
    const sp = sh.mute ? { open: 0, beat: 0, idx: -1 } : speech(t);
    const act = sh.action || "talk";
    const talking = act === "talk" || act === "point" || act === "shrug" || act === "walk";
    const ph = hs.phase || 0;
    let bob = 0.025 * Math.sin(t * 2.4 + ph), tiltZ = 0.03 * Math.sin(t * 1.3 + ph), yaw = 0.18 * Math.sin(t * 0.7 + ph), sx = 1, sy = 1;
    // arms: out = swing away from the body (0 hanging, ~3 overhead), fwd = swing toward the viewer
    let L = { out: 0.12, fwd: 0 }, R = { out: 0.12, fwd: 0 };
    let legL = 0, legR = 0, jumpY = 0, px = hs.x, rotZ = 0;
    const amp = talking ? 1 : 0.3;
    const odd = sp.idx % 2 ? 1 : 0;
    if (talking) {
      R = { out: 0.45 + 0.3 * Math.sin(t * 3.3 + ph) * amp + 0.4 * sp.beat * odd, fwd: 0.25 * sp.beat * odd };
      L = { out: 0.4 + 0.22 * Math.sin(t * 2.7 + 1.3 + ph) * amp + 0.35 * sp.beat * (1 - odd), fwd: 0.2 * sp.beat * (1 - odd) };
      bob += 0.04 * sp.beat;
    }
    if (act === "point") { R = { out: 1.35, fwd: 0.15 }; L = { out: 0.15, fwd: 0 }; yaw += 0.35; }
    else if (act === "wave") { R = { out: 2.5 + 0.3 * Math.sin(lt * 9), fwd: 0 }; L = { out: 0.12, fwd: 0 }; }
    else if (act === "shrug") { const k = ease.out(clamp(lt / 0.3, 0, 1)); L = { out: 0.5 + 0.4 * k, fwd: 0.2 * k }; R = { out: 0.5 + 0.4 * k, fwd: 0.2 * k }; bob += 0.09 * k; tiltZ += 0.1 * k; }
    else if (act === "panic") { L = { out: 2.6 + 0.25 * Math.sin(t * 28), fwd: 0 }; R = { out: 2.6 + 0.25 * Math.sin(t * 28 + 1), fwd: 0 }; px += 0.04 * Math.sin(t * 41); tiltZ += 0.08 * Math.sin(t * 33); }
    else if (act === "jump") {
      const p = (lt * 1.6) % 1, up = Math.sin(Math.PI * p);
      jumpY = 1.1 * up; sy = 1 + 0.18 * up - 0.22 * Math.max(0, 0.15 - p) / 0.15; sx = 1 / Math.sqrt(sy);
      L = { out: 0.5 + 2.0 * up, fwd: 0 }; R = { out: 0.5 + 2.0 * up, fwd: 0 };
    } else if (act === "walk") {
      const sw = Math.sin(lt * 8);
      legL = 0.7 * sw; legR = -0.7 * sw; L = { out: 0.15, fwd: 0.6 * sw }; R = { out: 0.15, fwd: -0.6 * sw }; bob += 0.06 * Math.abs(sw);
      px += (lt / Math.max(0.5, sh.t1 - sh.t0) - 0.5) * 3.2 * (sh.dir || 1);
      yaw = 0.5 * (sh.dir || 1);
    } else if (act === "fall") {
      const k = ease.out(clamp((lt - 0.15) / 0.5, 0, 1));
      rotZ = -1.5 * k; jumpY = -0.25 * k; L = { out: 0.5 + 1.3 * k, fwd: 0 }; R = { out: 0.5 + 1.3 * k, fwd: 0 };
    } else if (act === "float") { jumpY = 0.5 + 0.18 * Math.sin(t * 2); L = { out: 0.9, fwd: 0 }; R = { out: 0.9, fwd: 0 }; legL = 0.25; legR = -0.2; }
    else if (act === "sit") { legL = -1.45; legR = -1.45; jumpY = -0.52; bob *= 0.4; }
    else if (act === "freeze") { yaw = 0; bob = 0; tiltZ = 0; L = { out: 0.1, fwd: 0 }; R = { out: 0.1, fwd: 0 }; }
    h.rig.position.set(0, Math.max(-0.6, jumpY) + bob, 0);
    h.rig.rotation.set(0, yaw, tiltZ + rotZ);
    h.rig.scale.set(sx, sy, sx);
    h.armL.rotation.set(-L.fwd, 0, -L.out);
    h.armR.rotation.set(-R.fwd, 0, R.out);
    h.legL.rotation.x = legL; h.legR.rotation.x = legR;
    h.head.rotation.set(0.04 * Math.sin(t * 1.9) + 0.07 * sp.beat, 0.1 * Math.sin(t * 0.9 + 1), 0);
    // face
    const bph = (t + 0.7) % 3.3;
    const blink = bph > 3.15 ? 1 - Math.sin(((bph - 3.15) / 0.15) * Math.PI) : 1;
    h.eyes.forEach((e) => e.scale.set(mood.eye, mood.eye * mood.eyeY * Math.max(0.08, blink), 1));
    h.pupils.forEach((p, i) => p.position.set(0.035 * Math.sin(t * 0.8 + i), 0.015 * Math.sin(t * 1.1), 0.07));
    h.brows.forEach((b, i) => { b.rotation.z = (i === 0 ? -1 : 1) * mood.brow; b.position.y = 0.33 + mood.browY + 0.03 * sp.beat; });
    const open = Math.max(mood.m0, act === "freeze" ? 0.05 : sp.open);
    h.mouth.scale.set(mood.mw * (1 - 0.18 * open), 0.18 + open * 1.5, 0.55);
    let hy = hs.y || 0;
    if (hs.drop) { const f = clamp((lt - hs.drop.at) / 0.22, 0, 1); hy = hy + ((hs.drop.to ?? 0) - hy) * f * f; }
    h.root.position.set(px, hy, hs.z);
    h.root.rotation.y = hs.ry;
    h.root.scale.setScalar(hs.s);
    h.shadow.scale.setScalar(1 - 0.35 * clamp(jumpY, 0, 1.2));
  }

  /* ---------------- sets ---------------- */
  const sets = {};
  function mkSet(name, build) { const g = new THREE.Group(); build(g); g.visible = false; scene.add(g); sets[name] = g; return g; }
  const disc = (r, c) => { const m = part(new THREE.CylinderGeometry(r, r, 0.3, 56), c, 0.0); m.position.y = -0.15; return m; };
  const ENV = { part, hash, LOOK, C, put: TOON.put, rot: TOON.rot, disc };
  mkSet("stage", (g) => {
    if (STYLE.stage) return STYLE.stage(g, ENV);
    g.add(disc(16, LOOK.ground));
    for (let i = 0; i < 6; i++) { const h = part(new THREE.SphereGeometry(3 + hash(i) * 2, 20, 12), i % 2 ? "#4aa65c" : "#52b565", 0.0); const a = -2.6 + i * 1.05; h.position.set(Math.cos(a) * 16, -1.2, Math.sin(a) * 16 - 4); h.scale.y = 0.6; g.add(h); }
    for (let i = 0; i < 4; i++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const b = part(new THREE.SphereGeometry(1.1 - k * 0.15, 14, 10), "#ffffff", 0.0); b.position.x = k * 1.0 - 1.0; b.scale.y = 0.7; c.add(b); } c.position.set(-9 + i * 6, 7.5 + (i % 2) * 1.5, -14); c.userData.drift = 0.2 + i * 0.05; g.add(c); g.userData.clouds = (g.userData.clouds || []).concat([c]); }
  });
  mkSet("room", (g) => {
    const fl = part(new THREE.BoxGeometry(18, 0.3, 14), LOOK.floor, 0.0); fl.position.y = -0.15; g.add(fl);
    const bw = part(new THREE.BoxGeometry(18, 9, 0.3), LOOK.wall, 0.0); bw.position.set(0, 4.5, -5); g.add(bw);
    const lw = part(new THREE.BoxGeometry(0.3, 9, 14), "#ecc98d", 0.0); lw.position.set(-9, 4.5, 2); g.add(lw);
    const bb = part(new THREE.BoxGeometry(18, 0.4, 0.4), "#ffffff", 0.0); bb.position.set(0, 0.2, -4.8); g.add(bb);
    const win = part(new THREE.BoxGeometry(3, 3, 0.2), LOOK.sky, 0.03); win.position.set(4, 5, -4.8); g.add(win);
  });
  mkSet("void", (g) => {
    const ring = part(new THREE.CylinderGeometry(4.5, 4.5, 0.2, 48), "#4b3a96", 0.0); ring.position.y = -0.1; g.add(ring);
    const rim = part(new THREE.TorusGeometry(4.5, 0.09, 8, 60), "#ffd23f", 0.0); rim.rotation.x = Math.PI / 2; g.add(rim);
    g.userData.sparks = [];
    for (let i = 0; i < 28; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06 + hash(i) * 0.07, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })); s.userData.seed = i; g.add(s); g.userData.sparks.push(s); }
  });
  mkSet("forest", (g) => {
    g.add(disc(16, "#4f9d4a"));
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = 5.5 + hash(i + 3) * 5; const tr = makeTreeMesh(); tr.position.set(Math.cos(a) * r, 0, Math.sin(a) * r - 2); tr.scale.setScalar(1.3 + hash(i) * 1.1); g.add(tr); }
  });
  function makeTreeMesh() { const g = new THREE.Group(); const tr = part(new THREE.CylinderGeometry(0.16, 0.2, 0.8, 10), "#7a4b2a"); tr.position.y = 0.4; const a = part(new THREE.ConeGeometry(0.75, 1.1, 12), "#2f9e5b"); a.position.y = 1.2; const b = part(new THREE.ConeGeometry(0.55, 0.9, 12), "#38b36a"); b.position.y = 1.85; g.add(tr, a, b); return g; }
  mkSet("city", (g) => {
    g.add(disc(18, "#7b8493"));
    for (let i = 0; i < 12; i++) { const h = 2 + hash(i * 3) * 6, w = 1.6 + hash(i) * 1.4; const b = part(new THREE.BoxGeometry(w, h, w), ["#d4745e", "#6b8fd4", "#e0c36a", "#8cc7a1"][i % 4]); const a = -1.3 + (i / 11) * 2.6 + Math.PI; b.position.set(Math.sin(a) * (9 + (i % 3) * 2), h / 2, -Math.cos(a) * (9 + (i % 3) * 2) - 3); g.add(b); }
  });
  mkSet("tube", (g) => {
    const tube = part(new THREE.CylinderGeometry(3.6, 3.6, 60, 28, 1, true), LOOK.tube, 0.0, { side: THREE.BackSide });
    tube.rotation.x = Math.PI / 2; tube.position.set(0, 1.4, -8); g.add(tube);
    for (let i = 0; i < 16; i++) { const r = part(new THREE.TorusGeometry(3.55, 0.28, 10, 30), i % 2 ? "#c95b72" : "#d86a80", 0.0); r.position.set(0, 1.4, 6 - i * 3.6); g.add(r); }
    const fl = part(new THREE.BoxGeometry(5.5, 0.2, 60), "#f0a0ae", 0.0); fl.position.set(0, -0.1, -8); g.add(fl);
  });
  mkSet("plain", () => {});
  const BG = { stage: LOOK.sky, room: LOOK.wall, void: LOOK.void, forest: LOOK.sky, city: LOOK.sky, tube: LOOK.tube, plain: LOOK.sky };

  /* ---------------- shots ---------------- */
  const raw = (window.SHOTS || []).slice().sort((a, b) => a.t0 - b.t0);
  const SHOTS = raw.map((s, i) => Object.assign({ cam: "push", action: "talk", mood: "neutral", set: i ? raw[i - 1].set || "stage" : "stage", props: [], kind: "3d" }, s, { i, t1: s.t1 != null ? s.t1 : raw[i + 1] ? raw[i + 1].t0 : DURATION }));
  SHOTS.forEach((s, i) => { if (!s.set) s.set = i ? SHOTS[i - 1].set : "stage"; });
  const heroState = (s) => Object.assign({ x: 0, z: 0, ry: 0, s: 1, phase: 0, visible: true }, s.hero || {});
  const hero = buildHero(window.HERO_LOOK || {});
  scene.add(hero.root);
  const propMeshes = [];
  SHOTS.forEach((s) => (s.props || []).forEach((p, k) => { const g = makeProp(p, k + s.i); g.visible = false; scene.add(g); propMeshes.push({ shot: s.i, spec: p, g }); }));
  const world = document.getElementById("world");

  /* distances are tuned for 9:16 (horizontal field is only ~0.39 x distance): hero fills ~1/3 of the frame height in
     wide/push shots so captions (y 1050-1250) and the headline pill (y ~300) stay clear. dy shifts the frame up. */
  const CAMS = {
    wide: (lt, d, f) => ({ p: [f[0], 2.8, 17.5 - 1.2 * (lt / d)], l: [f[0], 1.5, f[2]] }),
    diorama: (lt, d, f) => ({ p: [f[0], 11.5 - 0.8 * (lt / d), f[2] + 14.5], l: [f[0], 0.4, f[2]], dy: 120 }),
    push: (lt, d, f) => ({ p: [f[0] * 0.5, 2.4, 12.8 - 4.6 * ease.io(lt / d)], l: [f[0], 1.6, f[2]] }),
    pull: (lt, d, f) => ({ p: [f[0] * 0.5, 2.3, 8.0 + 5.0 * ease.out(lt / d)], l: [f[0], 1.6, f[2]] }),
    close: (lt, d, f) => ({ p: [f[0], 2.6, 8.4 - 1.1 * (lt / d)], l: [f[0], 2.35, f[2]], dy: 20 }),
    orbit: (lt, d, f) => { const a = -0.7 + 1.4 * ease.io(lt / d); return { p: [f[0] + Math.sin(a) * 11.5, 2.6, f[2] + Math.cos(a) * 11.5], l: [f[0], 1.6, f[2]] }; },
    orbitR: (lt, d, f) => { const a = 0.7 - 1.4 * ease.io(lt / d); return { p: [f[0] + Math.sin(a) * 11.5, 2.6, f[2] + Math.cos(a) * 11.5], l: [f[0], 1.6, f[2]] }; },
    low: (lt, d, f) => ({ p: [f[0] + 1.6, 0.45 + 0.6 * (lt / d), 10.0 - 0.8 * (lt / d)], l: [f[0], 2.0, f[2]] }),
    high: (lt, d, f) => ({ p: [f[0], 11.0 - 1.6 * (lt / d), 8.0], l: [f[0], 0.6, f[2]] }),
    side: (lt, d, f) => ({ p: [f[0] + 11.5, 2.0, f[2] + 1.5 - 1.5 * (lt / d)], l: [f[0], 1.5, f[2]] }),
    dutch: (lt, d, f) => ({ p: [f[0] * 0.5, 2.2, 12.0 - 4.2 * ease.io(lt / d)], l: [f[0], 1.7, f[2]], roll: 0.16 }),
    whip: (lt, d, f) => ({ p: [f[0] * 0.5, 2.4, 11.0 - 2.4 * (lt / d)], l: [f[0] + 4.0 * Math.exp(-7 * lt), 1.7, f[2]] }),
    top: (lt, d, f) => ({ p: [f[0], 16, 0.1], l: [f[0], 0, f[2]] }),
  };  const tmp = new THREE.Vector3();

  function draw(t) {
    let sh = null;
    for (let k = SHOTS.length - 1; k >= 0; k--) if (SHOTS[k].t0 <= t) { sh = SHOTS[k]; break; }
    if (!sh) sh = SHOTS[0];
    if (!sh) { drawScene(); return; }
    const lt = Math.max(0, t - sh.t0), d = Math.max(0.3, sh.t1 - sh.t0);
    const is2d = sh.kind === "2d";
    canvas.style.visibility = is2d ? "hidden" : "visible";
    world.style.background = is2d ? sh.bg || LOOK.sky : "";
    if (is2d) return;
    const bg = sh.bg || BG[sh.set] || LOOK.sky;
    scene.background = STYLE.bg ? STYLE.bg(sh.set, bg, C) : C(bg);
    scene.fog = sh.set === "room" || sh.set === "tube" || sh.set === "void" || STYLE.noFog ? null : new THREE.Fog(C(STYLE.fogColor || bg), STYLE.fogNear || 26, STYLE.fogFar || 60);
    for (const [name, g] of Object.entries(sets)) g.visible = name === sh.set;
    const st = sets.stage;
    if (st.userData.clouds) st.userData.clouds.forEach((c, i) => (c.position.x = ((-9 + i * 6 + t * c.userData.drift + 30) % 36) - 18));
    if (sh.set === "void") sets.void.userData.sparks.forEach((s) => { const sd = s.userData.seed; s.position.set(Math.sin(sd * 3.1) * 5.5, ((t * (0.25 + hash(sd) * 0.4) + hash(sd + 9) * 8) % 8), Math.cos(sd * 2.3) * 4 - 1); });
    const hs = heroState(sh);
    hero.root.visible = hs.visible !== false && sh.hero !== false;
    if (hero.root.visible) poseHero(hero, t, lt, Object.assign({}, sh, { mute: sh.heroMute }), hs);
    for (const pm of propMeshes) {
      const sp = pm.spec;
      const on = pm.shot === sh.i && lt >= (sp.delay || 0);
      pm.g.visible = on;
      if (!on) continue;
      const k = lt - (sp.delay || 0), a = sp.anim || "pop", base = sp.s || 1;
      let sc = 1, y = sp.y || 0, x = sp.x || 0, z = sp.z || 0, ry = sp.ry || 0, rz = sp.rz || 0;
      if (a === "pop" || a === "spin" || a === "bob" || a === "shake") sc = ease.back(clamp(k / 0.35, 0, 1));
      if (a === "grow") sc = 0.15 + 0.85 * ease.out(clamp(k / d, 0, 1));
      if (a === "spin") ry += k * 1.6;
      if (a === "bob") y += 0.16 * Math.sin(k * 3.2);
      if (a === "shake") x += 0.06 * Math.sin(k * 45);
      if (a === "fall") { const f = clamp(k / 0.7, 0, 1); y += 5 * (1 - f * f); sc = 1; }
      if (a === "drift") x += k * (sp.vx || 0.8);
      if (a === "pulse") sc = 1 + 0.12 * Math.sin(k * 6);
      if (a === "vanish") sc = 1 - ease.io(clamp((k - (sp.at ?? 0.4)) / 1.0, 0, 1));
      if (a === "drop") { const f = clamp((k - (sp.at ?? 0.3)) / 0.22, 0, 1); y = (sp.y || 0) + ((sp.y2 ?? 0) - (sp.y || 0)) * f * f; sc = 1; }
      if (a === "bounce") y += Math.abs(Math.sin(k * 6)) * 0.35;
      if (a === "hover") y += 0.06 * Math.sin(k * 3);
      if (a === "swing") rz += 0.9 * Math.sin(k * 7);
      pm.g.position.set(x, y, z);
      pm.g.rotation.set(sp.rx || 0, ry, rz);
      if (sp.s2) pm.g.scale.set(sp.s2[0] * sc, sp.s2[1] * sc, sp.s2[2] * sc); else pm.g.scale.setScalar(base * Math.max(0.0001, sc));
      if (pm.g.userData.spinner) pm.g.userData.spinner.rotation.z = -k * (sp.spin ?? 2);
      if (pm.g.userData.spinnerY) pm.g.userData.spinnerY.rotation.y = -k * (sp.spin ?? 0.35);
      const wheels = pm.g.userData.wheels;
      if (wheels) wheels.forEach((w) => (w.rotation.z = -k * (sp.spin ?? 3)));
      const hands = pm.g.userData.hands;
      if (hands) { hands[1].rotation.z = -k * (sp.spin || 2.5); hands[0].rotation.z = -k * (sp.spin || 2.5) / 12; }
      const npc = pm.g.userData.npc;
      if (npc) poseHero(npc, t, lt, { action: sp.action || "idle", mood: sp.mood || "neutral", mute: !sp.speak, t0: sh.t0, t1: sh.t1 }, { x: 0, z: 0, ry: sp.nry || 0, s: 1, phase: (sp.phase || 1.7) });
    }
    // camera
    let f = [hs.x, 1.7, hs.z];
    if (typeof sh.focus === "number" && sh.props && sh.props[sh.focus]) { const p = sh.props[sh.focus]; f = [p.x || 0, (p.y || 0) + 0.8, p.z || 0]; }
    else if (Array.isArray(sh.focus)) f = sh.focus;
    const c = (CAMS[sh.cam] || CAMS.push)(lt, d, f);
    const shk = sh.shake ? (sh.shakeAt != null ? (lt >= sh.shakeAt ? Math.exp(-(lt - sh.shakeAt) * 3) : 0) : 1) : 0;
    const sh2 = shk * (sh.shake || 0) * (Math.sin(t * 61) + Math.sin(t * 37 + 1)) * 0.5;
    if (sh.zoom) { c.p = [c.l[0] + (c.p[0] - c.l[0]) * sh.zoom, c.l[1] + (c.p[1] - c.l[1]) * sh.zoom, c.l[2] + (c.p[2] - c.l[2]) * sh.zoom]; }
    cam.position.set(c.p[0] + sh2 * 0.06, c.p[1] + sh2 * 0.05, c.p[2]);
    cam.lookAt(c.l[0], c.l[1], c.l[2]);
    if (c.roll) cam.rotateZ(c.roll);
    cam.fov = 38 + 7 * Math.exp(-10 * lt) + (sh.fov || 0);
    cam.setViewOffset(W, H, 0, sh.dy != null ? sh.dy : c.dy != null ? c.dy : 260, W, H);
    cam.updateProjectionMatrix();
    if (STYLE.onFrame) STYLE.onFrame(t, scene);
    drawScene();
  }
  window.__toon3d = { draw, SHOTS };
  draw(0);
  window.addEventListener("hf-seek", (e) => draw(e.detail.time));
})();
