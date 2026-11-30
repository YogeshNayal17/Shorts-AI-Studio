/* Anime Cel: 3-step cel shading, thin dark-violet lines, big glossy eyes with highlights, glowing gradient sky, bloom, drifting petals. */
(function () {
  const C = (h) => new THREE.Color(h);
  let sky = null, petals = [];
  STYLES.register("anime", {
    // characters come from CC0 glTF packs in library/characters (casting: template/characters/pick.js); packs are tried in this order
    glb: { packs:["quaternius-ultimate","kenney-animated"] },
    look: { sky: "#6bb7ff", ground: "#7ed957", wall: "#ffe9d6", floor: "#d9b08c", void: "#2a1f5c", tube: "#ff9ac6" },
    bands: [100, 178, 255],
    ink: new THREE.MeshBasicMaterial({ color: 0x2b2140, side: THREE.BackSide }),
    outline: 0.6,
    eyeScale: 1.34, eyeTall: 1.2, pupilScale: 1.45, pupilColor: "#2f6df0", eyeHighlight: true,
    light: { hemi: [0xfff4f0, 0xa8c8ff, 1.2], sun: [0xfff1e0, 1.2], rim: [0x8fd0ff, 0.9] },
    bg() { return sky || (sky = STYLES.gradient([[0, "#3b8cff"], [0.5, "#9fd0ff"], [0.82, "#ffe0ec"], [1, "#fff1d6"]])); },
    fogColor: "#d6e9ff", fogNear: 28, fogFar: 64,
    post: { bloom: { amt: 0.6, r: 7, thresh: 0.62 }, sat: 1.22, contrast: 1.05, vig: 0.12, lift: 0.02 },
    caps: { hi: "#ff5fa2", base: "#ffffff" },
    onFrame(t) { petals.forEach((p) => { const s = p.userData.s; p.position.set(((s * 17 + t * (0.7 + s * 0.4)) % 16) - 8, 7.5 - ((t * (0.8 + s * 0.5) + s * 9) % 8), -1 - s * 6); p.rotation.set(t * 2 + s * 5, t * 1.5 + s, t * 1.1); }); },
    stage(g, E) {
      const { part, hash, disc } = E;
      g.add(disc(16, "#7ed957"));
      for (let i = 0; i < 6; i++) { const h = part(new THREE.SphereGeometry(3 + hash(i) * 2, 20, 12), i % 2 ? "#9be37a" : "#b4ec8d", 0.0); const a = -2.6 + i * 1.05; h.position.set(Math.cos(a) * 16, -1.2, Math.sin(a) * 16 - 4); h.scale.y = 0.6; g.add(h); }
      // cherry trees
      const sakura = (x, z, s) => { const t = new THREE.Group(); const tr = part(new THREE.CylinderGeometry(0.18, 0.26, 1.8, 10), "#7a4b3a", 0.03); tr.position.y = 0.9; t.add(tr); [[0, 2.5, 0, 1.15], [-0.8, 2.1, 0.2, 0.8], [0.85, 2.2, -0.1, 0.85], [0.1, 3.1, 0.1, 0.7]].forEach(([x2, y, z2, r], k) => { const b = part(new THREE.SphereGeometry(r, 16, 12), k % 2 ? "#ffb7d1" : "#ffc9dd", 0.02); b.position.set(x2, y, z2); t.add(b); }); t.position.set(x, 0, z); t.scale.setScalar(s); g.add(t); };
      sakura(-5.2, -4, 1.5); sakura(5.4, -5.2, 1.3); sakura(-2.6, -9, 1.6);
      g.userData.clouds = [];
      for (let i = 0; i < 4; i++) { const c = new THREE.Group(); for (let k = 0; k < 4; k++) { const b = part(new THREE.SphereGeometry(1.2 - k * 0.1, 14, 10), "#ffffff", 0.0); b.position.set(k * 1.0 - 1.4, k % 2 ? 0.3 : 0, 0); b.scale.y = 0.75; c.add(b); } c.position.set(-9 + i * 6, 7.5 + (i % 2) * 1.5, -14); c.userData.drift = 0.2 + i * 0.05; g.add(c); g.userData.clouds.push(c); }
      petals = [];
      const pm = new THREE.MeshBasicMaterial({ color: 0xffc2d9, side: THREE.DoubleSide });
      for (let i = 0; i < 26; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.13), pm); p.userData.s = hash(i * 3 + 1); g.add(p); petals.push(p); }
    },
  });
})();
