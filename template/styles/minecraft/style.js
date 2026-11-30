/* Blocky Voxel: every shape becomes a cube (geo "voxel"), pixel-textured Lambert blocks, block terrain, trees and clouds. */
(function () {
  let tex = null;
  let sky = null;
  STYLES.register("minecraft", {
    // characters come from CC0 glTF packs in library/characters (casting: template/characters/pick.js); packs are tried in this order
    glb: { packs:["kenney-blocky","vuena-blocky"] },
    geo: "voxel",
    outline: 0,
    look: { sky: "#86c2ff", ground: "#5fae45", wall: "#c9a46a", floor: "#8a6a43", void: "#1a1630", tube: "#7a5a8a" },
    mat(c, extra) {
      if (!tex) tex = STYLES.noiseTex(16, 196, 255, true, 3);
      return new THREE.MeshLambertMaterial(Object.assign({ color: new THREE.Color(c), map: tex }, extra || {}));
    },
    light: { hemi: [0xffffff, 0x9aa38e, 1.3], sun: [0xfff6dd, 0.85] },
    bg() { return sky || (sky = STYLES.gradient([[0, "#6fb2ff"], [1, "#c2e1ff"]])); },
    fogColor: "#c2e1ff", fogNear: 30, fogFar: 70,
    post: { sat: 1.1, contrast: 1.04 },
    caps: { hi: "#ffdd33", base: "#ffffff" },
    stage(g, E) {
      const mat = window.STYLE.mat("#ffffff");
      const grass = ["#5fae45", "#69b84c", "#58a23f", "#6cbc50"], dirt = ["#8a5a2b", "#7b4f26", "#946133"];
      const hgt = (x, z) => (z < -6 ? 1 + Math.floor(E.hash(x * 7 + z * 3) * 2 + (Math.abs(x) > 4 ? 1 : 0)) : 0); // low hills far back
      const blocks = [], caps = [];
      for (let x = -13; x <= 13; x++) for (let z = -13; z <= 26; z++) { const h = hgt(x, z); blocks.push([x, -0.8, z]); for (let y = 0; y < h; y++) blocks.push([x, y + 0.2, z]); caps.push([x, h - 0.15, z]); } // dirt column topped by a 0.3 grass cap
      const m4 = new THREE.Matrix4(), col = new THREE.Color();
      const make = (geo, list, palette, seed) => { const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, y, z], i) => { m4.setPosition(x, y, z); im.setMatrixAt(i, m4); col.set(palette[Math.floor(E.hash(i * 3 + seed) * palette.length)]); im.setColorAt(i, col); }); g.add(im); };
      make(new THREE.BoxGeometry(1, 1, 1), blocks, dirt, 1);
      make(new THREE.BoxGeometry(1, 0.3, 1), caps, grass, 7);
      const tree = (x, z, s) => { const t = new THREE.Group(); const trunk = E.part(new THREE.BoxGeometry(0.6, 2.4, 0.6), "#6b4a2b", 0); trunk.position.y = 1.2; const l1 = E.part(new THREE.BoxGeometry(2.4, 1.3, 2.4), "#2f8a35", 0); l1.position.y = 2.9; const l2 = E.part(new THREE.BoxGeometry(1.5, 1.0, 1.5), "#3aa142", 0); l2.position.y = 3.9; t.add(trunk, l1, l2); t.position.set(x, 0, z); t.scale.setScalar(s); g.add(t); };
      tree(-6.5, -3, 1.2); tree(6.5, -4.5, 1.0); tree(-3.5, -8, 1.1); tree(2, -9, 1.3);
      g.userData.clouds = [];
      for (let i = 0; i < 4; i++) { const c = new THREE.Group(); [[0, 0, 0, 3.2, 2], [1.6, 0.35, 0.3, 2, 1.6], [-1.5, 0.2, -0.2, 1.8, 1.7]].forEach(([x, y, z, w, d]) => { const b = E.part(new THREE.BoxGeometry(w, 0.7, d), "#ffffff", 0); b.position.set(x, y, z); c.add(b); }); c.position.set(-9 + i * 6, 8.5 + (i % 2) * 1.6, -14); c.userData.drift = 0.25 + i * 0.05; g.add(c); g.userData.clouds.push(c); }
      const sun = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 0.3), new THREE.MeshBasicMaterial({ color: 0xffe14d })); sun.position.set(7, 10.5, -22); g.add(sun);
    },
  });
})();
