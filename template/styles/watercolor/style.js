/* Storybook Watercolor: pale washed colours, wobbly thin ink lines, pigment pooling at the edges, soft blur and paper grain (all post-process). */
(function () {
  const C = (h) => new THREE.Color(h);
  let sky = null;
  STYLES.register("watercolor", {
    // characters come from CC0 glTF packs in library/characters (casting: template/characters/pick.js); packs are tried in this order
    glb: { packs:["quaternius-ultimate","kenney-mini"] },
    look: { sky: "#cfe6f3", ground: "#9ccf8a", wall: "#f6e8cc", floor: "#d8b98c", void: "#4b3f7a", tube: "#e8a0ac" },
    bands: [215, 240, 255],
    mat(c, extra, gm) { const col = C(c); col.lerp(C("#ffffff"), 0.18); return new THREE.MeshToonMaterial(Object.assign({ color: col, gradientMap: gm }, extra || {})); },
    ink: new THREE.MeshBasicMaterial({ color: 0x5a4a6a, side: THREE.BackSide }),
    outline: 0.4,
    light: { hemi: [0xffffff, 0xe6dcc8, 1.15], sun: [0xffffff, 1.0] },
    bg() { return sky || (sky = STYLES.gradient([[0, "#b9d9ee"], [0.6, "#f4eddc"], [1, "#f6efe0"]])); },
    fogColor: "#f2ead8", fogNear: 28, fogFar: 62,
    post: { wobble: 0.011, blur: 1.2, edge: { amt: 0.55, color: "#4a3a5a" }, paper: 0.38, lift: 0.1, sat: 0.9, vig: 0.22, tint: [1, 0.99, 0.95] },
    caps: { hi: "#c2410c", base: "#3a2f4a" },
  });
})();
