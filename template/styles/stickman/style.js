/* Stickman: clean sketchbook paper stage, bold black ink stickman characters, crisp marker-tinted props with thick ink outlines. */
(function () {
  const C = (h) => new THREE.Color(h);
  let sky = null;
  STYLES.register("stickman", {
    // characters come from CC0 glTF packs in library/characters (casting: template/characters/pick.js)
    glb: { packs: ["stickman"] },
    look: { sky: "#f7f4eb", ground: "#e8e3d5", wall: "#ffffff", floor: "#ebe6d8", void: "#222226", tube: "#e11d48" },
    bands: [120, 255],
    mat(c, extra, gm) {
      return new THREE.MeshToonMaterial(Object.assign({ color: C(c).lerp(C("#ffffff"), 0.16), gradientMap: gm }, extra || {}));
    },
    ink: new THREE.MeshBasicMaterial({ color: 0x141418, side: THREE.BackSide }),
    outline: 1.45,
    light: { hemi: [0xffffff, 0xe8e3d5, 1.35], sun: [0xffffff, 0.9] },
    bg() { return sky || (sky = STYLES.gradient([[0, "#fcfaf4"], [0.7, "#f6f2e7"], [1, "#ebe5d5"]])); },
    fogColor: "#f6f2e7", fogNear: 34, fogFar: 74,
    post: { paper: 0.22, contrast: 1.08, vig: 0.14, sat: 1.05 },
    caps: { hi: "#e11d48", base: "#141418" },
    stage(g, E) {
      const { part, hash, disc } = E;
      g.add(disc(16, "#f4f0e4"));
      // crisp ink horizon ring
      const ring = new THREE.Mesh(new THREE.RingGeometry(15.85, 16.05, 64), new THREE.MeshBasicMaterial({ color: 0x141418, side: THREE.DoubleSide }));
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.025;
      g.add(ring);
      // minimal sketchy hills in muted marker tones (behind the horizon only)
      for (let i = 0; i < 6; i++) {
        const h = part(new THREE.SphereGeometry(3.2 + hash(i) * 1.8, 20, 12), i % 2 ? "#d7e6cf" : "#e3edd9", 0.025);
        const a = -2.75 + i * 0.45;
        h.position.set(Math.cos(a) * 17, -1.25, Math.sin(a) * 14 - 6);
        h.scale.y = 0.55;
        g.add(h);
      }
      // puffy white clouds with ink outlines
      g.userData.clouds = [];
      for (let i = 0; i < 4; i++) {
        const c = new THREE.Group();
        for (let k = 0; k < 3; k++) {
          const b = part(new THREE.SphereGeometry(1.1 - k * 0.15, 14, 10), "#ffffff", 0.03);
          b.position.x = k * 1.0 - 1.0;
          b.scale.y = 0.7;
          c.add(b);
        }
        c.position.set(-9 + i * 6, 7.8 + (i % 2) * 1.4, -14);
        c.userData.drift = 0.2 + i * 0.05;
        g.add(c);
        g.userData.clouds.push(c);
      }
    },
  });
})();
