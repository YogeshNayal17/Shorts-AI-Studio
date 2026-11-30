/* Paper Cut-out: matte lit paper pieces with a white cut edge and a soft offset shadow on a cardboard stage; layered paper hills. */
(function () {
  const C = (h) => new THREE.Color(h);
  const SHADOW = new THREE.MeshBasicMaterial({ color: 0x2b1d12, transparent: true, opacity: 0.2, depthWrite: false });
  let sky = null;
  const flat = (shape, d) => new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  STYLES.register("paper", {
    // characters come from CC0 glTF packs in library/characters (casting: template/characters/pick.js); packs are tried in this order
    glb: { packs:["kenney-mini"], flatZ:0.22 },
    look: { sky: "#cfe8ef", ground: "#c9a77c", wall: "#f3e3c3", floor: "#c9a77c", void: "#3b2a4a", tube: "#e9a0a8" },
    mat(c, extra) { return new THREE.MeshLambertMaterial(Object.assign({ color: C(c).lerp(C("#fff1d6"), 0.14) }, extra || {})); },
    ink: new THREE.MeshBasicMaterial({ color: 0xfff8ec, side: THREE.BackSide }),
    outline: 1.1,
    decorate(g, geo) { const s = new THREE.Mesh(geo, SHADOW); s.position.set(0.05, -0.07, -0.06); g.add(s); },
    light: { hemi: [0xfff8ee, 0xd8c6a8, 1.1], sun: [0xffffff, 0.6] },
    bg() { return sky || (sky = STYLES.gradient([[0, "#dff0f2"], [1, "#fbf3e2"]])); },
    fogColor: "#fbf3e2", fogNear: 32, fogFar: 70,
    post: { paper: 0.34, vig: 0.1, sat: 1.2, contrast: 1.04 },
    caps: { hi: "#d9482b", base: "#ffffff" },
    stage(g, E) {
      const { part, hash } = E;
      const board = part(new THREE.BoxGeometry(40, 0.5, 26), "#cfae82", 0.0); board.position.set(0, -0.25, -6); g.add(board);
      const cols = ["#86b97d", "#a3cc94", "#bcdca9", "#d3e8c3"];
      cols.forEach((c, i) => {
        const sh = new THREE.Shape();
        sh.moveTo(-22, -1);
        for (let x = -22; x <= 22; x += 1) sh.lineTo(x, 1.3 + i * 0.9 + 0.9 * Math.sin(x * 0.33 + i * 1.7) + 0.45 * Math.sin(x * 0.8 + i * 2.3));
        sh.lineTo(22, -1); sh.closePath();
        const m = part(flat(sh, 0.35), c, 0.0); m.position.set(0, -0.1 + i * 0.1, -4.5 - i * 3.4); g.add(m);
      });
      const pine = (x, z, s, c) => { const t = new THREE.Group(); const tri = new THREE.Shape(); tri.moveTo(0, 2.6); tri.lineTo(-1.0, 0.5); tri.lineTo(1.0, 0.5); tri.closePath(); const top = part(flat(tri, 0.14), c, 0.0); const tri2 = new THREE.Shape(); tri2.moveTo(0, 1.9); tri2.lineTo(-1.25, 0); tri2.lineTo(1.25, 0); tri2.closePath(); const low = part(flat(tri2, 0.14), c, 0.0); low.position.z = -0.08; const tr = part(new THREE.BoxGeometry(0.28, 0.6, 0.12), "#8a5a35", 0.0); tr.position.y = 0.1; t.add(low, top, tr); t.position.set(x, 0, z); t.scale.setScalar(s); g.add(t); };
      pine(-6, -3.4, 1.2, "#4f9a6a"); pine(-4.4, -4.6, 1.0, "#5faa78"); pine(5.6, -3.8, 1.25, "#4f9a6a"); pine(7.4, -5.2, 0.9, "#5faa78"); pine(-1.2, -7.4, 1.4, "#6ab483");
      g.userData.clouds = [];
      for (let i = 0; i < 4; i++) { const c = new THREE.Group(); [[0, 0, 1.0], [1.3, -0.15, 0.8], [-1.2, -0.2, 0.75], [0.3, 0.45, 0.7]].forEach(([x, y, r], k) => { const d = part(new THREE.CylinderGeometry(r, r, 0.14, 24), "#ffffff", 0.0); d.rotation.x = Math.PI / 2; d.position.set(x, y, k * 0.02); c.add(d); }); c.position.set(-9 + i * 6, 8.2 + (i % 2) * 1.5, -14); c.userData.drift = 0.2 + i * 0.05; g.add(c); g.userData.clouds.push(c); }
      const sun = new THREE.Group(); const disc = part(new THREE.CylinderGeometry(1.5, 1.5, 0.14, 32), "#ffd25a", 0.0); disc.rotation.x = Math.PI / 2; sun.add(disc);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const tri = new THREE.Shape(); tri.moveTo(-0.22, 0); tri.lineTo(0, 0.85); tri.lineTo(0.22, 0); tri.closePath(); const ray = part(flat(tri, 0.1), "#ffb83d", 0.0); ray.position.set(Math.sin(a) * 1.75, Math.cos(a) * 1.75, -0.05); ray.rotation.z = -a; sun.add(ray); }
      sun.position.set(6.5, 9.5, -18); g.add(sun);
    },
  });
})();
