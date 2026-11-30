/* Claymation: soft matte clay with a fingerprint bump, no outlines, warm light, tilt-shift blur and a touch of grain. */
(function () {
  const C = (h) => new THREE.Color(h);
  let bump = null, sky = null;
  STYLES.register("clay", {
    // characters come from CC0 glTF packs in library/characters (casting: template/characters/pick.js); packs are tried in this order
    glb: { packs:["kenney-mini","quaternius-cute-monsters"] },
    look: { sky: "#bfe3ff", ground: "#8fcf7a", wall: "#f6dcc0", floor: "#d9a97a", void: "#3a2f6b", tube: "#e8909c" },
    outline: 0,
    mat(c, extra) {
      if (!bump) { bump = STYLES.noiseTex(64, 90, 210, false, 5); bump.repeat.set(7, 7); }
      const col = C(c); col.lerp(C("#fff0dc"), 0.1);
      return new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: 0.96, metalness: 0, bumpMap: bump, bumpScale: 3.2 }, extra || {}));
    },
    light: { hemi: [0xfff4e8, 0xa8957c, 1.1], sun: [0xfff6ea, 1.6] },
    bg() { return sky || (sky = STYLES.gradient([[0, "#bfe3ff"], [1, "#fff1dc"]])); },
    fogColor: "#e8f1f4", fogNear: 30, fogFar: 70,
    post: { tilt: 1.0, sat: 1.1, vig: 0.2, grain: 0.05 },
    caps: { hi: "#ff7a3d", base: "#ffffff" },
  });
})();
