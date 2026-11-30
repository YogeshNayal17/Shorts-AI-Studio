/* Blueprint: unlit blue-tone fills mapped from each colour's brightness, thick white line-art, drafting grid on the background and floor. */
(function () {
  const C = (h) => new THREE.Color(h);
  const BG = "#12408c";
  STYLES.register("blueprint", {
    // characters come from CC0 glTF packs in library/characters (casting: template/characters/pick.js); packs are tried in this order
    glb: { packs:["quaternius-robot","vuena-blocky","kenney-mini"] },
    look: { sky: BG, ground: "#58b368", wall: "#e8c98f", floor: "#a07a4a", void: "#0b2a63", tube: "#d38a9a" },
    mat(c, extra) {
      const col = C(c), L = Math.pow(0.2126 * col.r + 0.7152 * col.g + 0.0722 * col.b, 0.7);
      const k = 0.05 + 0.85 * L;
      return new THREE.MeshBasicMaterial(Object.assign({ color: new THREE.Color(0.02 + 0.28 * k, 0.1 + 0.4 * k, 0.32 + 0.42 * k) }, extra || {}));
    },
    ink: new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide }),
    outline: 0.9,
    bg(set, base, C2) { return C2(BG); },
    noFog: true,
    post: { grid: { bg: BG }, vig: 0.25, contrast: 1.05 },
    caps: { hi: "#7ff0ff", base: "#ffffff" },
    stage(g, E) {
      const { part, hash, disc } = E;
      g.add(disc(16, "#58b368"));
      const gl = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 });
      for (let i = -12; i <= 12; i += 2) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.02, 30), gl); a.position.set(i, 0.02, -8); g.add(a); const b = new THREE.Mesh(new THREE.BoxGeometry(30, 0.02, 0.035), gl); b.position.set(0, 0.02, i - 6); g.add(b); }
      for (let i = 0; i < 6; i++) { const h = part(new THREE.SphereGeometry(3 + hash(i) * 2, 20, 12), i % 2 ? "#4aa65c" : "#52b565", 0.0); const a = -2.6 + i * 1.05; h.position.set(Math.cos(a) * 16, -1.2, Math.sin(a) * 16 - 4); h.scale.y = 0.6; g.add(h); }
      g.userData.clouds = [];
      for (let i = 0; i < 4; i++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const b = part(new THREE.SphereGeometry(1.1 - k * 0.15, 14, 10), "#ffffff", 0.0); b.position.x = k * 1.0 - 1.0; b.scale.y = 0.7; c.add(b); } c.position.set(-9 + i * 6, 7.5 + (i % 2) * 1.5, -14); c.userData.drift = 0.2 + i * 0.05; g.add(c); g.userData.clouds.push(c); }
    },
  });
})();
