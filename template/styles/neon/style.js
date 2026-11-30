/* Neon Synthwave: dark glowing materials, neon outlines, grid floor, striped sun, wireframe mountains, bloom + scanlines. */
(function () {
  const C = (h) => new THREE.Color(h);
  let sky = null;
  STYLES.register("neon", {
    // characters come from CC0 glTF packs in library/characters (casting: template/characters/pick.js); packs are tried in this order
    glb: { packs:["kenney-animated","vuena-blocky","quaternius-robot"] },
    look: { sky: "#12062b", ground: "#1b0b3d", wall: "#2a0f5c", floor: "#1b0b3d", void: "#0a0420", tube: "#ff2bd6" },
    bands: [140, 200, 255],
    mat(c, extra, gm) { const col = C(c); return new THREE.MeshToonMaterial(Object.assign({ color: col.clone().multiplyScalar(0.3), emissive: col.clone().multiplyScalar(0.62), gradientMap: gm }, extra || {})); },
    ink: new THREE.MeshBasicMaterial({ color: 0x35f2ff, side: THREE.BackSide }),
    outline: 0.9,
    light: { hemi: [0x7a6cff, 0x2a1050, 0.9], sun: [0xff8ad8, 0.6] },
    bg() { return sky || (sky = STYLES.gradient([[0, "#05010f"], [0.45, "#1b0640"], [0.78, "#7a1b7a"], [1, "#ff4f9a"]])); },
    fogColor: "#2a0a4a", fogNear: 18, fogFar: 52,
    post: { bloom: { amt: 1.15, r: 9, thresh: 0.3 }, scan: 0.07, vig: 0.35, sat: 1.2, contrast: 1.05 },
    caps: { hi: "#ffe14d", base: "#ffffff" },
    stage(g, E) {
      const floor = new THREE.Mesh(new THREE.BoxGeometry(70, 0.2, 70), new THREE.MeshBasicMaterial({ color: 0x14052e })); floor.position.set(0, -0.12, -14); g.add(floor);
      const lineMat = new THREE.MeshBasicMaterial({ color: 0xff3df0 });
      for (let i = -14; i <= 14; i += 2) { const a = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 70), lineMat); a.position.set(i, 0.0, -14); g.add(a); }
      for (let z = -40; z <= 10; z += 3) { const b = new THREE.Mesh(new THREE.BoxGeometry(70, 0.04, 0.07), lineMat); b.position.set(0, 0.0, z); g.add(b); }
      const cv = document.createElement("canvas"); cv.width = 256; cv.height = 256;
      const x = cv.getContext("2d"); const gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#fff36b"); gr.addColorStop(0.55, "#ff7a3d"); gr.addColorStop(1, "#ff2bd6");
      x.fillStyle = gr; x.beginPath(); x.arc(128, 128, 126, 0, Math.PI * 2); x.fill();
      x.globalCompositeOperation = "destination-out"; for (let i = 0; i < 7; i++) { x.fillRect(0, 118 + i * 20, 256, 3 + i * 1.7); }
      const sunTex = new THREE.CanvasTexture(cv); sunTex.colorSpace = THREE.SRGBColorSpace;
      const sun = new THREE.Mesh(new THREE.CircleGeometry(7, 48), new THREE.MeshBasicMaterial({ map: sunTex, transparent: true })); sun.position.set(0, 8, -38); g.add(sun);
      const wire = new THREE.MeshBasicMaterial({ color: 0x35f2ff, wireframe: true });
      [[-12, 5], [-5, 7], [4, 6], [11, 8], [17, 5]].forEach(([mx, h], i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(4.5 + (i % 2), h, 4), wire); m.position.set(mx, h / 2 - 0.1, -30 - (i % 2) * 3); m.rotation.y = Math.PI / 4; g.add(m); });
      const starGeo = new THREE.BufferGeometry(); const pts = [];
      for (let i = 0; i < 90; i++) pts.push((E.hash(i) - 0.5) * 60, 4 + E.hash(i + 50) * 18, -34 - E.hash(i + 90) * 8);
      starGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
      g.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.22 })));
    },
  });
})();
