/* Pixel Art 16-bit: the 3D scene is rendered at 1/4 resolution, snapped to a 16-colour palette with ordered dithering, and upscaled
   with nearest-neighbour. A dark outline hull gives sprite-style outlines. */
STYLES.register("pixel", {
    // characters come from CC0 glTF packs in library/characters (casting: template/characters/pick.js); packs are tried in this order
    glb: { packs:["kenney-animated","kenney-mini"] },
  look: { sky: "#41a6f6", ground: "#38b764", wall: "#ffcd75", floor: "#b13e53", void: "#1a1c2c", tube: "#5d275d" },
  bands: [110, 190, 255],
  ink: new THREE.MeshBasicMaterial({ color: 0x1a1c2c, side: THREE.BackSide }),
  outline: 1.5,
  light: { hemi: [0xffffff, 0xb4c4d8, 1.1], sun: [0xffffff, 1.15] },
  post: {
    scale: 4,
    dither: 0.07,
    palette: ["#1a1c2c", "#5d275d", "#b13e53", "#ef7d57", "#ffcd75", "#a7f070", "#38b764", "#257179", "#29366f", "#3b5dc9", "#41a6f6", "#73eff7", "#f4f4f4", "#94b0c2", "#566c86", "#333c57"],
  },
  caps: { hi: "#ffcd75", base: "#f4f4f4" },
});
