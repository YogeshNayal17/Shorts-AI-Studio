/* Ink Noir: grayscale 3-step shading, heavy black ink outline, diagonal hatching in the shadows, film grain and warm old-paper tint. */
(function () {
  const C = (h) => new THREE.Color(h);
  let sky = null;
  STYLES.register("noir", {
    // characters come from CC0 glTF packs in library/characters (casting: template/characters/pick.js); packs are tried in this order
    glb: { packs:["quaternius-ultimate"] },
    look: { sky: "#e6e2d8", ground: "#8a877f", wall: "#d9d4c8", floor: "#a6a196", void: "#1c1c1c", tube: "#777777" },
    bands: [85, 165, 255],
    mat(c, extra, gm) { const col = C(c), L = 0.2126 * col.r + 0.7152 * col.g + 0.0722 * col.b; col.setRGB(L, L, L); return new THREE.MeshToonMaterial(Object.assign({ color: col, gradientMap: gm }, extra || {})); },
    outline: 1.6,
    light: { hemi: [0xffffff, 0xbdb7aa, 1.0], sun: [0xffffff, 1.3] },
    bg() { return sky || (sky = STYLES.gradient([[0, "#cfcabf"], [1, "#efebe0"]])); },
    fogColor: "#e2ddd0", fogNear: 24, fogFar: 56,
    post: { gray: 1, hatch: 0.9, contrast: 1.2, grain: 0.1, paper: 0.3, vig: 0.38, tint: [1, 0.97, 0.88] },
    caps: { hi: "#ffffff", base: "#f2eee4" },
  });
})();
