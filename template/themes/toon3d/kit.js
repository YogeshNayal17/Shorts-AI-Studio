/* toon kit: reusable stylised models (characters with costumes, animals, vehicles, weapons, generic props).
   Shared by theme.js (the video) and tools/assets-sheet.mjs (the approval sheet), so what you approve is exactly what renders.
   Needs the global THREE (r160 build). All geometry is procedural: outlines come from an inverted hull. */
window.TOON = (function () {
  const LOOKDEF = { sky: "#7fd3e8", ground: "#58b368", wall: "#f3d9a4", floor: "#b9854f", void: "#241a4d", hero: "#ffb347", cloth2: "#3b6fd4", accent: "#ff5a4f", skin: "#f6cfa6", hair: "#3a2a1e", tube: "#e87a8a" };
  let LOOK = Object.assign({}, LOOKDEF);
  const C = (hex) => new THREE.Color(hex);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const ease = { out: (x) => 1 - Math.pow(1 - x, 3), back: (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }, io: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2) };
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  /* optional style layer (template/styles/*): window.STYLE may swap materials, outline, face and geometry. Absent = the classic toon look. */
  const S = window.STYLE || {};
  const BANDS = S.bands || [150, 195, 232, 255];
  const gm = new THREE.DataTexture(new Uint8Array(BANDS), BANDS.length, 1, THREE.RedFormat);
  gm.minFilter = gm.magFilter = THREE.NearestFilter;
  gm.needsUpdate = true;
  const toon = (c, extra) => (S.mat ? S.mat(c, extra, gm) : new THREE.MeshToonMaterial(Object.assign({ color: C(c), gradientMap: gm }, extra || {})));
  const inkMat = S.ink || new THREE.MeshBasicMaterial({ color: 0x111111, side: THREE.BackSide });
  const V = (a) => new THREE.Vector3(a[0], a[1], a[2] || 0);

  /** mesh + inverted-hull outline. Off-centre geometry (tubes, lathes) is re-centred so the outline stays even. */
  function part(geo, color, ol = 0.045, extra, center = false) {
    const g = new THREE.Group();
    const c = new THREE.Vector3();
    let off = false;
    if (center) { geo.computeBoundingBox(); geo.boundingBox.getCenter(c); off = true; geo.translate(-c.x, -c.y, -c.z); }
    g.add(new THREE.Mesh(geo, toon(color, extra)));
    const olk = ol * (S.outline == null ? 1 : S.outline); // style outline multiplier (0 = no outline)
    if (olk) { const o = new THREE.Mesh(geo, inkMat); o.scale.setScalar(1 + olk); g.add(o); }
    if (S.decorate) S.decorate(g, geo, color); // e.g. blueprint edge lines, paper drop shadow
    if (off) g.position.copy(c);
    return g;
  }
  const put = (o, x, y, z) => (o.position.set(x, y || 0, z || 0), o);
  const rot = (o, x, y, z) => (o.rotation.set(x || 0, y || 0, z || 0), o);
  const tube = (pts, r, color, ol = 0.05, seg = 28) => part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V)), seg, r, 8, false), color, ol, undefined, true);
  const lathe = (profile, color, ol = 0.03, segs = 28, extra) => part(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), segs), color, ol, extra);
  const ext = (shape, d = 0.25, bevel = 0.05) => new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 12 });
  const ring = (r, t, color, ol = 0.0) => part(new THREE.TorusGeometry(r, t, 8, 28), color, ol);
  const cone = (r, h, color, ol = 0.04, seg = 12) => part(new THREE.ConeGeometry(r, h, seg), color, ol);
  const cyl = (rt, rb, h, color, ol = 0.04, seg = 14) => part(new THREE.CylinderGeometry(rt, rb, h, seg), color, ol);
  const sph = (r, color, ol = 0.04, sx = 1, sy = 1, sz = 1) => { const m = part(new THREE.SphereGeometry(r, 18, 14), color, ol); m.scale.set(sx, sy, sz); return m; };
  const box = (x, y, z, color, ol = 0.03) => part(new THREE.BoxGeometry(x, y, z), color, ol);
  const GOLD = "#e0b040", SILVER = "#c9ced8", DARK = "#2a1a12";

  /* ---------------- weapons (shared by held items and standalone props) ---------------- */
  const WEAPONS = {
    mace(p) {
      const g = new THREE.Group();
      g.add(put(cyl(0.065, 0.075, 1.5, "#6b3f1f"), 0, 0.75, 0));
      g.add(put(cyl(0.12, 0.12, 0.1, GOLD), 0, 0.1, 0));
      const head = sph(0.34, p.color || GOLD, 0.04); head.position.y = 1.7; g.add(head);
      g.add(put(ring(0.34, 0.045, "#b88a28"), 0, 1.7, 0));
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; const s = cone(0.07, 0.2, "#fff0b0", 0.0, 8); s.position.set(Math.cos(a) * 0.37, 1.7, Math.sin(a) * 0.37); s.rotation.set(Math.sin(a) * 1.5, 0, -Math.cos(a) * 1.5); g.add(s); }
      g.add(put(cone(0.1, 0.28, "#fff0b0", 0.0, 8), 0, 2.15, 0));
      return g;
    },
    bow(p) {
      const g = new THREE.Group();
      const c = p.color || "#7a4a22";
      g.add(tube([[0, -1.0], [0.2, -0.55], [0.32, 0], [0.2, 0.55], [0, 1.0]], 0.04, c, 0.05));
      g.add(put(cyl(0.06, 0.06, 0.32, "#3b2410"), 0.31, 0, 0));
      for (const y of [-1.0, 1.0]) g.add(put(sph(0.06, GOLD, 0.0), 0, y, 0));
      g.add(put(box(0.015, 2.0, 0.015, "#f0f0f0", 0), 0, 0, 0));
      return g;
    },
    warrow(p) {
      const g = new THREE.Group();
      const sh = cyl(0.025, 0.025, 1.5, "#8a5a2b", 0.0, 8); sh.rotation.z = Math.PI / 2; g.add(sh);
      const hd = cone(0.07, 0.22, SILVER, 0.0, 8); hd.rotation.z = -Math.PI / 2; hd.position.x = 0.85; g.add(hd);
      for (const a of [0, 1.57, 3.14, 4.71]) { const f = box(0.28, 0.1, 0.01, p.color || "#d4442f", 0); f.position.set(-0.62, Math.sin(a) * 0.05, Math.cos(a) * 0.05); f.rotation.x = a; g.add(f); }
      return g;
    },
    sword(p) {
      const g = new THREE.Group();
      const s = new THREE.Shape(); s.moveTo(-0.09, 0); s.lineTo(0.09, 0); s.lineTo(0.07, 1.25); s.lineTo(0, 1.45); s.lineTo(-0.07, 1.25); s.closePath();
      const blade = part(ext(s, 0.03, 0.01), SILVER, 0.04); blade.position.set(0, 0.35, -0.015); g.add(blade);
      g.add(put(box(0.5, 0.08, 0.1, p.color || GOLD), 0, 0.34, 0));
      g.add(put(cyl(0.05, 0.05, 0.32, "#5a2d12"), 0, 0.16, 0));
      g.add(put(sph(0.08, p.color || GOLD, 0.03), 0, -0.02, 0));
      return g;
    },
    chakra(p) {
      const g = new THREE.Group();
      const sp = new THREE.Group();
      sp.add(ring(0.55, 0.06, p.color || GOLD, 0.05));
      sp.add(ring(0.3, 0.035, "#b88a28"));
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const s = cone(0.09, 0.28, p.color || GOLD, 0.0, 6); s.position.set(Math.cos(a) * 0.68, Math.sin(a) * 0.68, 0); s.rotation.z = a - Math.PI / 2; sp.add(s); }
      for (let i = 0; i < 7; i++) { const sp2 = box(0.6, 0.03, 0.03, "#b88a28", 0); sp2.position.set(0, 0, 0); sp2.rotation.z = (i * Math.PI) / 7; sp.add(sp2); }
      sp.add(sph(0.1, "#fff0b0", 0.0));
      g.add(sp); g.userData.spinner = sp;
      return g;
    },
    conch(p) {
      const g = new THREE.Group();
      const c = p.color || "#f6ead6";
      let x = 0;
      for (let i = 0; i < 9; i++) {
        const r = 0.34 * Math.pow(0.84, i);
        const m = sph(r, i % 2 ? c : "#f0dfc4", 0.04); m.position.set(x, 0.05 * Math.sin(i * 1.2), 0.05 * Math.cos(i * 1.2)); g.add(m); x += r * 0.9;
      }
      g.add(put(cone(0.045, 0.2, c, 0.0, 6), x + 0.05, 0, 0));
      const mouth = part(new THREE.ConeGeometry(0.34, 0.5, 16, 1, true), "#f4a6a0", 0.0, { side: THREE.DoubleSide }); mouth.rotation.z = Math.PI / 2; mouth.position.set(-0.45, 0, 0); g.add(mouth);
      g.add(put(ring(0.34, 0.05, c, 0.03), -0.7, 0, 0).rotateY(Math.PI / 2));
      for (let i = 0; i < 5; i++) { const s = cone(0.05, 0.12, "#fff7e6", 0.0, 6); const a = i * 0.6 + 0.2; s.position.set(0.1 + i * 0.12, Math.sin(a) * 0.3 * Math.pow(0.8, i), Math.cos(a) * 0.3 * Math.pow(0.8, i)); g.add(s); }
      return g;
    },
    trishul(p) {
      const g = new THREE.Group();
      const c = p.color || GOLD;
      g.add(put(cyl(0.05, 0.055, 2.3, "#6b3f1f"), 0, 1.15, 0));
      g.add(put(cone(0.1, 0.55, c, 0.04, 8), 0, 2.55, 0));
      g.add(tube([[-0.36, 2.2], [-0.4, 2.55], [-0.3, 2.8]], 0.035, c, 0.05, 12));
      g.add(tube([[0.36, 2.2], [0.4, 2.55], [0.3, 2.8]], 0.035, c, 0.05, 12));
      g.add(put(box(0.8, 0.07, 0.07, c), 0, 2.2, 0));
      g.add(put(sph(0.1, c, 0.03), 0, 2.2, 0));
      return g;
    },
    shield(p) {
      const g = new THREE.Group();
      const d = cyl(0.62, 0.62, 0.08, p.color || "#b7332a", 0.04, 28); d.rotation.x = Math.PI / 2; g.add(d);
      g.add(put(ring(0.58, 0.05, GOLD), 0, 0, 0.05));
      g.add(put(sph(0.17, GOLD, 0.03, 1, 1, 0.5), 0, 0, 0.08));
      return g;
    },
    vajra(p) {
      const g = new THREE.Group();
      const c = p.color || GOLD;
      g.add(put(cyl(0.09, 0.09, 0.5, c), 0, 0, 0));
      g.add(put(sph(0.16, c, 0.03), 0, 0, 0));
      for (const s of [1, -1]) {
        g.add(rot(put(cone(0.22, 0.4, c, 0.04, 10), 0, s * 0.45, 0), 0, 0, s > 0 ? 0 : Math.PI));
        for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; g.add(tube([[Math.cos(a) * 0.2, s * 0.5], [Math.cos(a) * 0.28, s * 0.85], [0, s * 1.2]].map((q, k) => [q[0], q[1], Math.sin(a) * (k === 2 ? 0 : [0.2, 0.28][k])]), 0.035, c, 0.05, 12)); }
      }
      return g;
    },
    flute(p) {
      const g = new THREE.Group();
      const f = cyl(0.045, 0.045, 1.3, p.color || "#8a5a2b", 0.04, 10); f.rotation.z = Math.PI / 2; g.add(f);
      for (let i = 0; i < 5; i++) g.add(put(sph(0.022, "#111111", 0), -0.3 + i * 0.15, 0.04, 0.0));
      for (const x of [-0.65, 0.65]) g.add(rot(put(ring(0.05, 0.015, GOLD), x, 0, 0), 0, Math.PI / 2, 0));
      return g;
    },
    umbrella(p) {
      const g = new THREE.Group();
      g.add(put(cyl(0.04, 0.04, 2.2, "#6b3f1f", 0.03, 8), 0, 1.1, 0));
      g.add(put(part(new THREE.ConeGeometry(1.2, 0.7, 24, 1, true), p.color || "#d4442f", 0.03, { side: THREE.DoubleSide }), 0, 2.35, 0));
      g.add(rot(put(ring(1.2, 0.05, GOLD), 0, 2.0, 0), Math.PI / 2, 0, 0));
      g.add(put(sph(0.1, GOLD, 0.03), 0, 2.75, 0));
      return g;
    },
  };

  /* ---------------- characters ---------------- */
  const defined = (o) => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v !== undefined));
  /** look: body (shirt/robe), pants, skin, hair; h,w (build); hairStyle cap|bald|bun|long|jata; headgear none|crown|kirita|peacock|turban|helmet|jata;
      beard none|short|long; beardColor; mustache; outfit tunic|armor|dhoti|robe|ascetic; trim; sash; cape; tilak; necklace; earrings; armbands; holds (weapon type, right hand), holdsL (left hand), holdColor */
  /** Characters are glTF models from library/characters (template/characters/glb-chars.js, casting in pick.js): no character is built from code.
      look = the asset look plus { model: "pack/Model", tags: [...] } (see pick.js). The returned rig keeps the interface the pose code uses. */
  function buildHero(look = {}) {
    if (S.buildHero) return S.buildHero(look);
    return window.GLBCHAR.build(look);
  }
  const MOODS = {
    neutral: { brow: 0, browY: 0, eye: 1, eyeY: 1, m0: 0.12, mw: 1.3 },
    happy: { brow: 0, browY: 0.03, eye: 1, eyeY: 0.8, m0: 0.3, mw: 1.9 },
    worried: { brow: -0.42, browY: 0.04, eye: 1.05, eyeY: 1, m0: 0.1, mw: 1.0 },
    angry: { brow: 0.5, browY: -0.03, eye: 1, eyeY: 0.85, m0: 0.2, mw: 1.5 },
    shock: { brow: -0.1, browY: 0.1, eye: 1.4, eyeY: 1.35, m0: 0.75, mw: 1.0 },
    sad: { brow: -0.32, browY: 0, eye: 1, eyeY: 0.9, m0: 0.06, mw: 0.9 },
  };
  /** static facial expression for a rig (thumbnails, sheets); exaggerate > 1 pushes it further */
  function setMood(h, mood, exaggerate = 1) {
    if (h.custom) { h.custom.mood(mood, exaggerate); return; } // glTF characters: no face rig, a bigger head stands in for exaggeration
    const m = MOODS[mood] || MOODS.neutral;
    h.eyes.forEach((e) => e.scale.set(1 + (m.eye - 1) * exaggerate, 1 + (m.eye * m.eyeY - 1) * exaggerate, 1));
    h.brows.forEach((b, i) => { b.rotation.z = (i === 0 ? -1 : 1) * m.brow * exaggerate; b.position.y = 0.33 + m.browY * exaggerate; });
    const o = Math.min(1, m.m0 * exaggerate);
    h.mouth.scale.set(m.mw * (1 - 0.18 * o), 0.18 + o * 1.5, 0.55);
  }
  const restPose = (h) => { h.armL.rotation.set(0, 0, -0.14); h.armR.rotation.set(0, 0, 0.14); };

  /* ---------------- animals ---------------- */
  function buildHorse(p) {
    const g = new THREE.Group();
    const c = p.color || "#8a5a3b", dk = p.mane || "#2a1a12";
    const body = part(new THREE.CapsuleGeometry(0.36, 0.95, 8, 16), c); body.rotation.z = Math.PI / 2; body.position.set(0, 1.25, 0); g.add(body);
    g.add(put(sph(0.4, c, 0.04, 1, 1.05, 1), -0.55, 1.3, 0));
    g.add(put(sph(0.4, c, 0.04, 1, 1.05, 1), 0.5, 1.3, 0));
    const neck = part(new THREE.CylinderGeometry(0.17, 0.27, 0.85, 14), c); neck.position.set(-0.78, 1.7, 0); neck.rotation.z = 0.7; g.add(neck);
    const head = part(new THREE.CylinderGeometry(0.11, 0.19, 0.62, 12), c); head.position.set(-1.12, 2.0, 0); head.rotation.z = 1.08; g.add(head);
    g.add(put(sph(0.14, c, 0.04, 1.1, 0.9, 0.95), -1.4, 1.84, 0));
    for (const z of [-1, 1]) {
      g.add(put(cone(0.06, 0.2, c, 0.03, 6), -1.0, 2.33, z * 0.1));
      g.add(put(sph(0.045, "#111111", 0.0), -1.18, 2.08, z * 0.15));
    }
    for (let i = 0; i < 6; i++) { const m = sph(0.09, dk, 0.03, 0.6, 1.3, 1.1); m.position.set(-0.52 - i * 0.08, 2.0 - i * 0.14 + 0.02, 0); m.rotation.z = 0.7; g.add(m); }
    g.add(tube([[0.7, 1.45, 0], [1.0, 1.2, 0.04], [1.1, 0.75, 0.02], [1.05, 0.35, 0]], 0.09, dk, 0.05));
    for (const [x, z, f] of [[-0.58, 0.2, 1], [-0.58, -0.2, 1], [0.5, 0.2, -1], [0.5, -0.2, -1]]) {
      g.add(put(rot(part(new THREE.CylinderGeometry(0.17, 0.12, 0.66, 12), c, 0.04), 0, 0, f * 0.1), x, 0.86, z));
      g.add(put(part(new THREE.CylinderGeometry(0.1, 0.085, 0.58, 12), c, 0.04), x - f * 0.02, 0.32, z));
      g.add(put(cyl(0.125, 0.13, 0.1, "#222222", 0.03, 10), x - f * 0.02, 0.05, z));
    }
    if (p.cloth !== false) {
      g.add(put(box(0.7, 0.07, 0.95, p.cloth || "#c0392b"), 0.0, 1.62, 0));
      g.add(put(box(0.72, 0.09, 0.08, GOLD, 0.0), 0.0, 1.58, 0.5));
      g.add(put(box(0.72, 0.09, 0.08, GOLD, 0.0), 0.0, 1.58, -0.5));
      g.add(put(cone(0.05, 0.3, p.plume || "#d4442f", 0.0, 6), -1.0, 2.55, 0));
    }
    return g;
  }
  function buildElephant(p) {
    const g = new THREE.Group();
    const c = p.color || "#8d94a3", dk = "#7a8190";
    g.add(put(sph(1, c, 0.035, 1.55, 1.15, 1.1), 0, 1.75, 0));
    g.add(put(sph(0.78, c, 0.04, 1, 1.0, 0.95), -1.5, 2.0, 0));
    g.add(put(sph(0.52, c, 0.04, 0.9, 1.0, 1.0), -1.55, 2.5, 0));
    g.add(tube([[-2.0, 1.85], [-2.35, 1.35], [-2.3, 0.8], [-2.05, 0.35], [-1.85, 0.55]], 0.22, c, 0.04));
    for (const z of [0.78, -0.78]) {
      const ear = part(new THREE.SphereGeometry(0.62, 18, 12), dk, 0.035); ear.scale.set(0.16, 1.0, 0.95); ear.position.set(-1.25, 2.15, z * 1.05); g.add(ear);
      const inner = part(new THREE.SphereGeometry(0.46, 14, 10), "#e8a0a8", 0.0); inner.scale.set(0.12, 0.9, 0.85); inner.position.set(-1.25, 2.1, z * 1.1); g.add(inner);
      g.add(tube([[-2.0, 1.75, z * 0.55], [-2.35, 1.5, z * 0.6], [-2.4, 1.15, z * 0.55]], 0.075, "#fff7e0", 0.04, 12));
      g.add(put(sph(0.07, "#111111", 0.0), -2.0, 2.3, z * 0.55));
    }
    for (const [x, z] of [[-0.9, 0.6], [-0.9, -0.6], [0.9, 0.6], [0.9, -0.6]]) {
      g.add(put(cyl(0.34, 0.37, 1.1, c, 0.035, 14), x, 0.55, z));
      g.add(put(ring(0.36, 0.04, GOLD, 0.0).rotateX(Math.PI / 2), x, 0.2, z));
    }
    g.add(tube([[1.55, 1.9, 0], [1.75, 1.5, 0.05], [1.75, 0.9, 0]], 0.06, dk, 0.05, 12));
    g.add(put(sph(0.12, "#3a3f4a", 0.0), 1.75, 0.8, 0));
    if (p.cloth !== false) {
      const blanket = part(new THREE.BoxGeometry(1.7, 0.1, 1.6), p.cloth || "#c0392b", 0.03); blanket.position.set(-0.05, 2.78, 0); g.add(blanket);
      g.add(put(box(1.7, 0.18, 0.1, GOLD, 0.0), -0.05, 2.7, 0.8));
      g.add(put(box(1.7, 0.18, 0.1, GOLD, 0.0), -0.05, 2.7, -0.8));
      g.add(put(sph(0.2, GOLD, 0.03, 0.5, 1, 1), -2.1, 2.55, 0));
    }
    return g;
  }

  /* ---------------- vehicles ---------------- */
  function buildChariot(p) {
    const g = new THREE.Group();
    const gold = p.color || "#d4a62a", dark = "#5a3a1c";
    const prof = new THREE.Shape(); prof.moveTo(-1.0, 0.7); prof.quadraticCurveTo(-1.1, 1.5, -0.7, 1.75); prof.lineTo(0.6, 1.75); prof.lineTo(1.0, 1.35); prof.lineTo(1.0, 0.7); prof.closePath();
    const bodyGeo = ext(prof, 1.3, 0.04);
    const body = part(bodyGeo, gold, 0.03); body.position.z = -0.65; g.add(body);
    g.add(put(box(2.2, 0.1, 1.5, "#8a5a2b"), 0, 0.72, 0));
    for (const z of [0.68, -0.68]) { g.add(put(sph(0.28, p.emblem || "#d4442f", 0.03, 1, 1, 0.25), 0.1, 1.15, z * 1.0)); g.add(put(ring(0.3, 0.035, "#fff0b0", 0.0), 0.1, 1.15, z * 1.02)); }
    g.add(put(box(0.1, 0.12, 1.6, "#fff0b0", 0.0), -0.9, 1.75, 0));
    g.add(put(cyl(0.05, 0.05, 1.3, dark, 0.03, 8), 0.0, 0.65, 0).rotateX(Math.PI / 2));
    g.add(put(box(2.8, 0.09, 0.09, "#7a4b2a"), -2.15, 0.88, 0));
    g.add(put(sph(0.1, gold, 0.03), -3.55, 0.88, 0));
    g.add(put(box(0.1, 0.1, 1.2, "#7a4b2a"), -3.1, 1.0, 0));
    const wheels = [];
    for (const z of [0.82, -0.82]) {
      const w = new THREE.Group(); w.position.set(0, 0.7, z);
      w.add(ring(0.66, 0.08, dark, 0.03));
      w.add(ring(0.5, 0.025, GOLD, 0.0));
      w.add(sph(0.14, gold, 0.03, 1, 1, 0.7));
      for (let i = 0; i < 6; i++) { const sp = box(1.3, 0.07, 0.07, dark, 0.0); sp.rotation.z = (i * Math.PI) / 6; w.add(sp); }
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; w.add(put(sph(0.04, GOLD, 0.0), Math.cos(a) * 0.66, Math.sin(a) * 0.66, 0.08)); }
      wheels.push(w); g.add(w);
    }
    g.userData.wheels = wheels;
    if (p.flag !== false) {
      g.add(put(cyl(0.035, 0.035, 1.9, "#6b3f1f", 0.03, 8), 0.75, 2.2, 0.55));
      const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.lineTo(0.95, 0.22); fs.lineTo(0, 0.55); fs.closePath();
      const flag = part(ext(fs, 0.03, 0.01), p.flag || "#d4442f", 0.03); flag.position.set(0.8, 2.8, 0.52); flag.rotation.y = 0.0; g.add(flag);
      g.add(put(sph(0.08, GOLD, 0.0), 0.75, 3.2, 0.55));
    }
    if (p.canopy) { const u = WEAPONS.umbrella({ color: p.canopy === true ? "#d4442f" : p.canopy }); u.position.set(0.3, 0.75, 0); u.scale.setScalar(0.75); g.add(u); }
    return g;
  }

  /* ---------------- generic props ---------------- */
  const PCOL = () => [LOOK.accent, LOOK.cloth2, "#ffd23f", "#45c486", "#b36bff"];
  function starShape(r1, r2, n) { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2; (i ? s.lineTo : s.moveTo).call(s, Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return s; }
  function heartShape() { const s = new THREE.Shape(); s.moveTo(0, -0.55); s.bezierCurveTo(-0.9, 0.1, -0.5, 0.75, 0, 0.35); s.bezierCurveTo(0.5, 0.75, 0.9, 0.1, 0, -0.55); return s; }

  /** returns a Group (not added to any scene); caller positions it. spec: { type, color, s, s2, look, ... } */
  function buildDossier(p) {
    const g = new THREE.Group();
    const coverCol = p.color || "#b5442e";
    const gold = p.gold || "#e0b040";
    // back & front crimson cover + cream page block + dark spine
    g.add(put(part(new THREE.BoxGeometry(1.02, 1.38, 0.16), "#f4f1ea", 0.03), 0.03, 0, 0));
    g.add(put(part(new THREE.BoxGeometry(1.04, 1.42, 0.05), coverCol, 0.035), 0, 0, 0.095));
    g.add(put(part(new THREE.BoxGeometry(1.04, 1.42, 0.05), coverCol, 0.035), 0, 0, -0.095));
    g.add(put(part(new THREE.BoxGeometry(0.12, 1.43, 0.24), "#6e2217", 0.035), -0.47, 0, 0));
    // stylised golden Indian emblem (Ashoka Lion Capital + Chakra)
    g.add(put(part(new THREE.BoxGeometry(0.24, 0.045, 0.04), gold, 0.02), 0.02, 0.31, 0.13));
    g.add(put(part(new THREE.TorusGeometry(0.055, 0.012, 8, 20), gold, 0.01), 0.02, 0.23, 0.13));
    for (const dx of [-0.065, 0, 0.065]) g.add(put(part(new THREE.SphereGeometry(0.052, 12, 10), gold, 0.02), 0.02 + dx, 0.40, 0.13));
    g.add(put(part(new THREE.SphereGeometry(0.06, 12, 10), gold, 0.02), 0.02, 0.45, 0.135));
    // crisp heading plaque via CanvasTexture
    const cv = document.createElement("canvas");
    cv.width = 512; cv.height = 256;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#7a2216";
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 236);
    ctx.fillStyle = gold;
    ctx.textAlign = "center";
    ctx.font = "bold 40px Georgia, serif";
    ctx.fillText(p.subtitle || "CONSTITUTION", 256, 95);
    ctx.fillStyle = "#f4f1ea";
    ctx.font = "bold 52px Arial, sans-serif";
    ctx.fillText(p.title || "AMENDMENT BILL", 256, 175);
    const tex = new THREE.CanvasTexture(cv);
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.42), new THREE.MeshBasicMaterial({ map: tex }));
    g.add(put(plaque, 0.03, -0.18, 0.126));
    return g;
  }

  function buildSansad(p) {
    const g = new THREE.Group();
    const emerald = p.floorColor || "#1e5c4a";
    const seatCol = p.seatColor || "#2d7d5e";
    const wood = p.woodColor || "#7a4824";
    const woodLight = "#b87a38";
    const gold = "#e0b040";
    // semicircular emerald floor + rectangular Speaker bay at -Z
    const semi = new THREE.CylinderGeometry(2.45, 2.5, 0.14, 32, 1, false, -Math.PI / 2, Math.PI);
    g.add(put(part(semi, emerald, 0.025), 0, 0.07, 0));
    g.add(put(part(new THREE.BoxGeometry(4.9, 0.14, 1.35), emerald, 0.025), 0, 0.07, -0.67));
    // back wall + Speaker's golden niche & dais
    g.add(put(part(new THREE.BoxGeometry(2.1, 1.35, 0.14), "#256653", 0.03), 0, 0.78, -1.28));
    g.add(put(part(new THREE.BoxGeometry(0.62, 0.85, 0.06), "#5c361a", 0.02), 0, 0.88, -1.2));
    g.add(put(part(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 18), gold, 0.02), 0, 1.15, -1.16));
    g.getObjectByProperty;
    g.add(put(part(new THREE.BoxGeometry(1.9, 0.34, 0.34), wood, 0.03), 0, 0.31, -0.98));
    g.add(put(part(new THREE.BoxGeometry(0.28, 0.46, 0.22), "#8c5228", 0.025), 0, 0.62, -1.06));
    // side upper galleries anchored to side-back walls
    for (const sx of [-1.85, 1.85]) {
      g.add(put(part(new THREE.BoxGeometry(1.15, 1.25, 0.14), "#256653", 0.03), sx, 0.73, -1.28));
      g.add(put(part(new THREE.BoxGeometry(0.95, 0.14, 0.55), wood, 0.025), sx, 0.95, -0.98));
      g.add(put(part(new THREE.BoxGeometry(0.85, 0.14, 0.22), "#3a2212", 0.02), sx, 1.07, -0.92));
    }
    // central clerk's teakwood table
    g.add(put(part(new THREE.BoxGeometry(0.42, 0.24, 0.96), woodLight, 0.025), 0, 0.26, -0.22));
    // 4 stepped concentric semicircular rows of desks + green seats (with radial aisle gaps)
    const radii = [0.95, 1.32, 1.69, 2.06];
    radii.forEach((r, ri) => {
      const y = 0.14 + ri * 0.08;
      const count = 9 + ri * 2;
      for (let k = 0; k < count; k++) {
        const frac = (k + 0.5) / count;
        const ang = (frac - 0.5) * Math.PI * 0.92; // -83 deg to +83 deg around +Z
        if (Math.abs(ang) < 0.11 || Math.abs(Math.abs(ang) - 0.56) < 0.07) continue; // radial aisles
        const x = Math.sin(ang) * r;
        const z = Math.cos(ang) * r;
        const blk = new THREE.Group();
        blk.add(put(part(new THREE.BoxGeometry(0.26, 0.18, 0.11), wood, 0.02), 0, 0.09, -0.06));
        blk.add(put(part(new THREE.BoxGeometry(0.26, 0.16, 0.14), seatCol, 0.02), 0, 0.08, 0.07));
        blk.position.set(x, y, z);
        blk.rotation.y = ang;
        g.add(blk);
      }
    });
    return g;
  }

  function buildBar(p) {
    const g = new THREE.Group();
    const w = p.w || 0.85, h = p.h || 1.5, d = p.d || 0.75;
    const col = p.color || "#3a506b";
    g.add(put(part(new THREE.BoxGeometry(w, h, d), col, 0.03), 0, h / 2, 0));
    if (p.label || p.value) {
      const cv = document.createElement("canvas");
      cv.width = 256; cv.height = 192;
      const ctx = cv.getContext("2d");
      ctx.fillStyle = "#14213d";
      ctx.fillRect(0, 0, 256, 192);
      ctx.strokeStyle = "#f4f1ea";
      ctx.lineWidth = 8;
      ctx.strokeRect(6, 6, 244, 180);
      ctx.textAlign = "center";
      if (p.value) {
        ctx.fillStyle = "#ffd23f";
        ctx.font = "bold 60px Arial, sans-serif";
        ctx.fillText(p.value, 128, p.label ? 84 : 116, 224);
      }
      if (p.label) {
        ctx.fillStyle = "#f4f1ea";
        ctx.font = "bold 44px Arial, sans-serif";
        ctx.fillText(p.label, 128, p.value ? 150 : 114, 224);
      }
      const tex = new THREE.CanvasTexture(cv);
      const pw = Math.min(w * 0.88, 0.76), ph = pw * 0.75;
      const plaque = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: tex }));
      g.add(put(plaque, 0, Math.max(ph * 0.58, h - ph * 0.65), d / 2 + 0.025));
    }
    return g;
  }

  function buildBook(p) {
    const g = new THREE.Group();
    const coverCol = p.color || "#9e2a1c";
    const gold = p.gold || "#e0b040";
    g.add(put(part(new THREE.BoxGeometry(1.02, 1.38, 0.18), "#f4f1ea", 0.03), 0.03, 0, 0));
    g.add(put(part(new THREE.BoxGeometry(1.04, 1.42, 0.05), coverCol, 0.035), 0, 0, 0.095));
    g.add(put(part(new THREE.BoxGeometry(1.04, 1.42, 0.05), coverCol, 0.035), 0, 0, -0.095));
    g.add(put(part(new THREE.BoxGeometry(0.14, 1.43, 0.25), "#5e1910", 0.035), -0.47, 0, 0));
    const cv = document.createElement("canvas");
    cv.width = 512; cv.height = 640;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = coverCol;
    ctx.fillRect(0, 0, 512, 640);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 16;
    ctx.strokeRect(24, 24, 464, 592);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 4;
    ctx.strokeRect(42, 42, 428, 556);
    ctx.fillStyle = gold;
    ctx.textAlign = "center";
    ctx.font = "bold 62px Georgia, serif";
    ctx.fillText(p.title || "MAHABHARAT", 256, 285, 400);
    if (p.subtitle) {
      ctx.fillStyle = "#f4f1ea";
      ctx.font = "bold 36px Arial, sans-serif";
      ctx.fillText(p.subtitle, 256, 360, 400);
    }
    const tex = new THREE.CanvasTexture(cv);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.24), new THREE.MeshBasicMaterial({ map: tex }));
    g.add(put(front, 0.03, 0, 0.125));
    return g;
  }

  function buildScroll(p) {
    const g = new THREE.Group();
    const paper = p.color || "#f3e5ab";
    const wood = "#5c3419";
    const gold = "#e0b040";
    // Wood rollers top & bottom
    for (const y of [-0.62, 0.62]) {
      g.add(rot(put(part(new THREE.CylinderGeometry(0.08, 0.08, 1.15, 16), wood, 0.03), 0, y, 0.04), 0, 0, Math.PI / 2));
      for (const x of [-0.6, 0.6]) g.add(put(part(new THREE.SphereGeometry(0.095, 12, 10), gold, 0.02), x, y, 0.04));
    }
    // Parchment sheet with crisp text
    g.add(put(part(new THREE.BoxGeometry(0.96, 1.18, 0.04), paper, 0.02), 0, 0, 0));
    const cv = document.createElement("canvas");
    cv.width = 512; cv.height = 640;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, 512, 640);
    ctx.strokeStyle = "#8b5a2b";
    ctx.lineWidth = 10;
    ctx.strokeRect(20, 20, 472, 600);
    ctx.fillStyle = "#4a2511";
    ctx.textAlign = "center";
    ctx.font = "bold 62px Georgia, serif";
    ctx.fillText(p.title || "MAHABHARAT", 256, 240, 440);
    // Decorative lines below title
    ctx.fillStyle = "#8b5a2b";
    for (let i = 0; i < 4; i++) ctx.fillRect(96, 300 + i * 52, 320, 12);
    const tex = new THREE.CanvasTexture(cv);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.14), new THREE.MeshBasicMaterial({ map: tex }));
    g.add(put(face, 0, 0, 0.024));
    return g;
  }

  function buildBed(p) {
    const g = new THREE.Group();
    const wood = p.wood || "#6e3d1e";
    const gold = "#e0b040";
    // Frame + 4 corner posts
    g.add(put(part(new THREE.BoxGeometry(2.5, 0.28, 1.35), wood, 0.03), 0, 0.34, 0));
    for (const [px, pz] of [[-1.18, -0.6], [1.18, -0.6], [-1.18, 0.6], [1.18, 0.6]]) {
      g.add(put(part(new THREE.CylinderGeometry(0.07, 0.08, 0.72, 12), wood, 0.02), px, 0.36, pz));
      g.add(put(part(new THREE.SphereGeometry(0.085, 10, 8), gold, 0.02), px, 0.75, pz));
    }
    // Headboard at +X
    g.add(put(part(new THREE.BoxGeometry(0.12, 0.62, 1.32), wood, 0.03), 1.18, 0.68, 0));
    // Mattress + bolster pillow at +X + crimson silk blanket
    g.add(put(part(new THREE.BoxGeometry(2.32, 0.22, 1.22), "#f4efe6", 0.03), 0, 0.56, 0));
    g.add(rot(put(part(new THREE.CylinderGeometry(0.15, 0.15, 0.95, 14), gold, 0.02), 0.92, 0.76, 0), Math.PI / 2, 0, 0));
    g.add(put(part(new THREE.BoxGeometry(1.15, 0.25, 1.26), p.blanket || "#b5442e", 0.03), -0.58, 0.58, 0));
    return g;
  }

  function buildChakravyuha(p) {
    const g = new THREE.Group();
    const spinGrp = new THREE.Group();
    g.add(spinGrp);
    const rings = Math.max(2, p.rings || 5);
    const r0 = p.innerRadius ?? 2.6;
    const step = p.ringStep ?? 1.1;
    const gap = p.gap ?? 0.42;
    const gapAt = p.gapAngle ?? Math.PI * 0.5;
    const cols = p.colors || ["#9e2a22", "#c85a17", "#d99b26", "#5c2b4a", "#c9962c"];
    const pts = [];
    for (let r = 0; r < rings; r++) {
      const rad = r0 + (rings - 1 - r) * step;
      const count = Math.max(18, Math.round((2 * Math.PI * rad) / 0.52));
      const col = new THREE.Color(cols[r % cols.length]);
      const gAt = gapAt + r * (p.spiralStep ?? 0.28);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const da = Math.abs(Math.atan2(Math.sin(a - gAt), Math.cos(a - gAt)));
        if (gap > 0 && da < gap * (r === rings - 1 ? 0.85 : 1.0)) continue;
        pts.push({ x: Math.cos(a) * rad, z: Math.sin(a) * rad, a, col });
      }
    }
    const n = pts.length;
    const bodyGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.72, 8);
    const shieldGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.06, 12);
    shieldGeo.rotateX(Math.PI / 2);
    const spearGeo = new THREE.ConeGeometry(0.06, 0.24, 6);
    const bodyMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const shieldMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const spearMat = new THREE.MeshBasicMaterial({ color: 0xf4efe6 });
    const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, n);
    const shields = new THREE.InstancedMesh(shieldGeo, shieldMat, n);
    const spears = new THREE.InstancedMesh(spearGeo, spearMat, n);
    const dummy = new THREE.Object3D();
    const gold = new THREE.Color("#e6b84c");
    pts.forEach((pt, i) => {
      dummy.position.set(pt.x, 0.38, pt.z);
      dummy.rotation.set(0, -pt.a + Math.PI / 2, 0);
      dummy.updateMatrix();
      bodies.setMatrixAt(i, dummy.matrix);
      bodies.setColorAt(i, pt.col);

      dummy.position.set(pt.x + Math.cos(pt.a) * 0.16, 0.42, pt.z + Math.sin(pt.a) * 0.16);
      dummy.updateMatrix();
      shields.setMatrixAt(i, dummy.matrix);
      shields.setColorAt(i, pt.col.clone().lerp(gold, 0.35));

      dummy.position.set(pt.x - Math.sin(pt.a) * 0.12, 1.05, pt.z + Math.cos(pt.a) * 0.12);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      spears.setMatrixAt(i, dummy.matrix);
    });
    bodies.instanceMatrix.needsUpdate = true;
    if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
    shields.instanceMatrix.needsUpdate = true;
    if (shields.instanceColor) shields.instanceColor.needsUpdate = true;
    spears.instanceMatrix.needsUpdate = true;
    spinGrp.add(bodies, shields, spears);
    g.userData.spinnerY = spinGrp;
    return g;
  }

  function makeProp(p, idx = 0) {
    const col = p.color || PCOL()[idx % PCOL().length];
    const g = new THREE.Group();
    const t = p.type || "box";
    if (S.makeProp) { const custom = S.makeProp(t, p, idx); if (custom) { g.add(custom); if (custom.userData.wheels) g.userData.wheels = custom.userData.wheels; g.scale.setScalar(p.s || 1); return g; } }
    if (t === "box") g.add(part(new THREE.BoxGeometry(1, 1, 1), col));
    else if (t === "sphere") g.add(part(new THREE.SphereGeometry(0.6, 22, 16), col));
    else if (t === "cone") g.add(put(part(new THREE.ConeGeometry(0.55, 1.2, 20), col), 0, 0.6, 0));
    else if (t === "cylinder") g.add(part(new THREE.CylinderGeometry(0.5, 0.5, 1.2, 22), col));
    else if (t === "pipe") g.add(rot(part(new THREE.CylinderGeometry(0.6, 0.6, 2.4, 24, 1, true), col, 0.0, { side: THREE.DoubleSide }), 0, 0, Math.PI / 2));
    else if (t === "torus") g.add(part(new THREE.TorusGeometry(0.55, 0.2, 14, 28), col));
    else if (t === "pill") g.add(part(new THREE.CapsuleGeometry(0.3, 0.8, 6, 14), col));
    else if (t === "blob") g.add(part(new THREE.IcosahedronGeometry(0.62, 1), col));
    else if (t === "rock") g.add(part(new THREE.DodecahedronGeometry(0.7, 0), p.color || "#9a9aa5"));
    else if (t === "bubble") g.add(part(new THREE.SphereGeometry(0.65, 20, 14), col, 0.02, { transparent: true, opacity: 0.62 }));
    else if (t === "coin") g.add(rot(part(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 28), p.color || "#ffd23f"), Math.PI / 2, 0, 0));
    else if (t === "star") g.add(put(part(ext(starShape(0.65, 0.3, 5)), p.color || "#ffd23f"), 0, 0, -0.12));
    else if (t === "heart") g.add(put(part(ext(heartShape()), p.color || "#ff4d6d"), 0, 0, -0.12));
    else if (t === "arrow") { g.add(put(part(new THREE.CylinderGeometry(0.15, 0.15, 0.9, 12), col), 0, -0.2, 0)); g.add(put(part(new THREE.ConeGeometry(0.42, 0.7, 16), col), 0, 0.5, 0)); }
    else if (t === "tree") { g.add(put(part(new THREE.CylinderGeometry(0.16, 0.2, 0.8, 10), "#7a4b2a"), 0, 0.4, 0)); g.add(put(part(new THREE.ConeGeometry(0.75, 1.1, 14), p.color || "#2f9e5b"), 0, 1.2, 0)); g.add(put(part(new THREE.ConeGeometry(0.55, 0.9, 14), p.color || "#38b36a"), 0, 1.85, 0)); }
    else if (t === "house") { g.add(put(part(new THREE.BoxGeometry(1.4, 1, 1.2), col), 0, 0.5, 0)); g.add(rot(put(part(new THREE.ConeGeometry(1.1, 0.8, 4), "#b5442e"), 0, 1.4, 0), 0, Math.PI / 4, 0)); }
    else if (t === "clock") { const f = rot(part(new THREE.CylinderGeometry(0.8, 0.8, 0.14, 32), "#ffffff"), Math.PI / 2, 0, 0); const hh = put(part(new THREE.BoxGeometry(0.07, 0.5, 0.05), "#111111", 0), 0, 0.25, 0.1); const hp = new THREE.Group(); hp.add(hh); const mh = put(part(new THREE.BoxGeometry(0.05, 0.7, 0.05), "#111111", 0), 0, 0.35, 0.12); const mp = new THREE.Group(); mp.add(mh); g.add(f, part(new THREE.TorusGeometry(0.8, 0.07, 10, 36), "#222222", 0), hp, mp); g.userData.hands = [hp, mp]; }
    else if (t === "gate") {
      const c = p.color || "#ff3b30";
      g.add(put(part(new THREE.CylinderGeometry(0.28, 0.32, 3.2, 12), "#3b1f1f"), -1.4, 1.6, 0));
      g.add(put(part(new THREE.CylinderGeometry(0.28, 0.32, 3.2, 12), "#3b1f1f"), 1.4, 1.6, 0));
      g.add(put(part(new THREE.TorusGeometry(1.4, 0.26, 10, 24, Math.PI), "#3b1f1f"), 0, 3.2, 0));
      for (const x of [-1.4, 1.4]) g.add(put(sph(0.22, "#ff9a3b", 0.0, 1, 1.4, 1), x, 3.3, 0));
      g.add(put(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.2), new THREE.MeshBasicMaterial({ color: C(c), transparent: true, opacity: 0.8 })), 0, 1.6, -0.05));
    }
    else if (t === "chariot") { const c = buildChariot(p); g.add(c); g.userData.wheels = c.userData.wheels; }
    else if (t === "chakravyuha") { const cv = buildChakravyuha(p); g.add(cv); g.userData.spinnerY = cv.userData.spinnerY; }
    else if (t === "horse") g.add(buildHorse(p));
    else if (t === "elephant") g.add(buildElephant(p));
    else if (t === "dossier") g.add(buildDossier(p));
    else if (t === "book") g.add(buildBook(p));
    else if (t === "scroll") g.add(buildScroll(p));
    else if (t === "bed") g.add(buildBed(p));
    else if (t === "sansad") g.add(buildSansad(p));
    else if (t === "bar") g.add(buildBar(p));
    else if (WEAPONS[t]) { const w = WEAPONS[t](p); g.add(w); if (w.userData.spinner) g.userData.spinner = w.userData.spinner; }
    else if (t === "npc") {
      const n = buildHero(Object.assign({ body: p.color, pants: p.pants, hair: p.hair, skin: p.skin, model: p.model, tags: p.tags, name: p.name }, p.look || {}));
      g.add(n.root); g.userData.npc = n;
    } else g.add(part(new THREE.BoxGeometry(1, 1, 1), col));
    g.scale.setScalar(p.s || 1);
    if (p.s2) g.scale.set(p.s2[0], p.s2[1], p.s2[2]);
    return g;
  }

  /** bounding box of the VISIBLE meshes only (Box3.setFromObject also counts hidden ones, e.g. the unused gear in a glTF character) */
  function visibleBox(root) {
    root.updateMatrixWorld(true);
    const b = new THREE.Box3(), tmp = new THREE.Box3();
    root.traverse((o) => {
      if (!(o.isMesh && o.visible && o.geometry)) return;
      if (o.isSkinnedMesh) { o.skeleton.update(); o.computeBoundingBox(); tmp.copy(o.boundingBox); } // skinned meshes are sized by their bones, not the mesh node (Blender-converted packs differ here)
      else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); tmp.copy(o.geometry.boundingBox); }
      tmp.applyMatrix4(o.matrixWorld); b.union(tmp);
    });
    return b;
  }
  return { LOOKDEF, STYLE: S, WEAPONS, visibleBox, look: (o) => ((LOOK = Object.assign({}, LOOKDEF, o || {})), LOOK), C, clamp, ease, hash, toon, part, put, rot, buildHero, restPose, setMood, MOODS, makeProp, WEAPONS, PROP_TYPES: ["box", "sphere", "cone", "cylinder", "pipe", "torus", "pill", "blob", "rock", "bubble", "coin", "star", "heart", "arrow", "tree", "house", "clock", "gate", "chariot", "chakravyuha", "horse", "elephant", "dossier", "book", "scroll", "bed", "sansad", "bar", "npc", ...Object.keys(WEAPONS)] };
})();
