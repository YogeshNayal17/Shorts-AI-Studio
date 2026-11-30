/* Comic Pop: thick ink lines, 3-step cel shading, halftone dots in the shadows, loud colours. */
STYLES.register("comic-pop", {
    // characters come from CC0 glTF packs in library/characters (casting: template/characters/pick.js); packs are tried in this order
    glb: { packs:["quaternius-ultimate","kaykit-adventurers","vuena-blocky"] },
  look: { sky: "#ffe066", ground: "#47b36b", wall: "#f7e3a1", floor: "#d9a066", void: "#2a1a6e", tube: "#ff6b81" },
  bands: [70, 160, 255],
  outline: 1.9,
  eyeScale: 1.1,
  light: { hemi: [0xffffff, 0xc8d0e0, 1.0], sun: [0xffffff, 1.25] },
  post: { poster: 7, halftone: { amt: 0.7, cell: 9 }, sat: 1.3, contrast: 1.12 },
  caps: { hi: "#ff3b30", base: "#ffffff" },
});
