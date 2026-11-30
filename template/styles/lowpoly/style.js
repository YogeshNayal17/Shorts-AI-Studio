/* Low-Poly: faceted shapes (geo "lowpoly"), flat shading, no outlines, sunset gradient sky, peach fog. */
(function () {
  const C = (h) => new THREE.Color(h);
  let sky = null;
  STYLES.register("lowpoly", {
    // characters come from CC0 glTF packs in library/characters (casting: template/characters/pick.js); packs are tried in this order
    glb: { packs:["kaykit-adventurers","kaykit-skeletons","quaternius-rpg"] },
    geo: "lowpoly",
    outline: 0,
    look: { sky: "#ffb48a", ground: "#6fb36a", wall: "#f4d9b0", floor: "#b98a5a", void: "#2b2a6b", tube: "#e87a8a" },
    mat(c, extra) { return new THREE.MeshLambertMaterial(Object.assign({ color: C(c), flatShading: true }, extra || {})); },
    light: { hemi: [0xffe6d0, 0x6f7fb0, 0.95], sun: [0xfff0d8, 1.3] },
    bg() { return sky || (sky = STYLES.gradient([[0, "#6c6fd1"], [0.5, "#ffb38a"], [1, "#ffe6bd"]])); },
    fogColor: "#ffd2ae", fogNear: 20, fogFar: 56,
    post: { sat: 1.12, vig: 0.12 },
    caps: { hi: "#ffd23f", base: "#ffffff" },
    stage(g, E) {
      const { part, hash } = E;
      const gd = part(new THREE.CylinderGeometry(16, 16, 0.4, 7), "#6fb36a", 0.0); gd.position.y = -0.2; g.add(gd);
      const cols = ["#5aa65e", "#7cc47a", "#4b9a6a", "#8ccf86", "#65b36f", "#3f8f62"];
      for (let i = 0; i < 7; i++) { const r = 3.2 + hash(i) * 2.2; const h = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), STYLE.mat(cols[i % cols.length])); const a = -2.9 + i * 0.43; h.position.set(Math.cos(a) * 15, -1.2, Math.sin(a) * 15 - 3); h.scale.set(1.3, 0.75, 1.1); h.rotation.y = i; g.add(h); }
      const pine = (x, z, s) => { const t = new THREE.Group(); const tr = part(new THREE.CylinderGeometry(0.15, 0.2, 0.7, 6), "#8a5a35", 0.0); tr.position.y = 0.35; t.add(tr); [[0.9, 1.1, 0.7], [0.7, 1.75, 1.4], [0.5, 2.3, 2.0]].forEach(([r, h, y], k) => { const c = part(new THREE.ConeGeometry(r, h, 6), k % 2 ? "#4aa06b" : "#3f9060", 0.0); c.position.y = y; t.add(c); }); t.position.set(x, 0, z); t.scale.setScalar(s); g.add(t); };
      pine(-5.4, -3.2, 1.3); pine(-3.8, -5, 1.1); pine(5.5, -3.6, 1.4); pine(7, -5.4, 1.0); pine(-0.6, -8.2, 1.5); pine(2.4, -7.2, 1.2);
      g.userData.clouds = [];
      for (let i = 0; i < 4; i++) { const c = new THREE.Group(); [[0, 0, 1.1], [1.2, 0.1, 0.85], [-1.1, 0.0, 0.8]].forEach(([x, y, r]) => { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), new THREE.MeshLambertMaterial({ color: 0xfff3e6, flatShading: true })); b.position.set(x, y, 0); b.scale.y = 0.75; c.add(b); }); c.position.set(-9 + i * 6, 7.8 + (i % 2) * 1.5, -14); c.userData.drift = 0.2 + i * 0.05; g.add(c); g.userData.clouds.push(c); }
      const sun = new THREE.Mesh(new THREE.IcosahedronGeometry(2.1, 1), new THREE.MeshBasicMaterial({ color: 0xffe08a })); sun.position.set(-6, 9, -20); g.add(sun);
    },
  });
})();
