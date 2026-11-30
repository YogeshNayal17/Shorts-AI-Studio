/* Folk Puppet 2D: minimalist articulated 2D puppets with bold dark-brown ink outlines,
   warm parchment/ochre battlefield diorama stage, and generous negative space. */
(function () {
  const C = (h) => new THREE.Color(h);
  const INK = "#241409";
  let sky = null;

  /* ---- 2D canvas helpers ---- */
  function mkTex(w, h, draw) {
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const ctx = cv.getContext("2d");
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    draw(ctx, w, h);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
    return t;
  }
  function mkCard(wWorld, hWorld, wPx, hPx, draw, pivotTop = false) {
    const tex = mkTex(wPx, hPx, draw);
    const geo = new THREE.PlaneGeometry(wWorld, hWorld);
    if (pivotTop) geo.translate(0, -hWorld * 0.42, 0);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.12, side: THREE.DoubleSide });
    return new THREE.Mesh(geo, mat);
  }
  function pin(ctx, x, y, r = 7) {
    ctx.fillStyle = "#e6b84c"; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  function strokeFill(ctx, fill, lw = 7) {
    ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke();
  }

  /* ---- 2D articulated puppet character ---- */
  function buildPuppetHero(look = {}) {
    const skin = look.skin || "#d99e73";
    const body = look.body || "#e0a938";
    const pants = look.pants || "#1f6e58";
    const hair = look.hair || "#1e1612";
    const trim = look.trim || "#f2c44d";
    const outfit = look.outfit || "dhoti";
    const headgear = look.headgear || (look.crown ? "crown" : "none");
    const hairStyle = look.hairStyle || "long";
    const beard = look.beard || "none";
    const beardCol = look.beardColor || hair;
    const holds = look.holds || "";

    const root = new THREE.Group();
    const rig = new THREE.Group();
    root.add(rig);

    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.72, 24), new THREE.MeshBasicMaterial({ color: 0x1a0e05, transparent: true, opacity: 0.28 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02;
    root.add(shadow);

    // Legs (pivot at hip y = 1.12)
    const mkLeg = (xOff) => {
      const g = new THREE.Group();
      g.position.set(xOff, 1.12, xOff > 0 ? 0.02 : -0.02);
      const m = mkCard(0.52, 1.12, 140, 300, (ctx) => {
        if (outfit === "robe") {
          // Full-length saree/robe skirt panel + sandal
          ctx.beginPath();
          ctx.roundRect(38, 14, 64, 240, 12);
          strokeFill(ctx, pants, 7);
          ctx.strokeStyle = trim; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(40, 236); ctx.lineTo(100, 236); ctx.stroke();
        } else {
          // Dhoti upper + bare calf + sandal
          ctx.beginPath();
          ctx.roundRect(42, 14, 56, 130, 16);
          strokeFill(ctx, outfit === "ascetic" ? "#d98236" : pants, 7);
          ctx.strokeStyle = trim; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(44, 134); ctx.lineTo(96, 134); ctx.stroke();
          ctx.beginPath();
          ctx.roundRect(50, 142, 40, 118, 12);
          strokeFill(ctx, skin, 7);
        }
        // Anklet + foot
        ctx.beginPath();
        ctx.roundRect(44, 252, 66, 28, 12);
        strokeFill(ctx, "#8c4a1c", 6);
        pin(ctx, 70, 32, 6);
      }, true);
      g.add(m);
      return g;
    };
    const legL = mkLeg(-0.18), legR = mkLeg(0.18);
    rig.add(legL, legR);

    // Quiver behind torso if archer
    if (holds === "bow" || (look.tags || []).includes("archer")) {
      const qv = mkCard(0.55, 0.95, 140, 240, (ctx) => {
        ctx.save(); ctx.translate(70, 120); ctx.rotate(-0.32);
        ctx.beginPath(); ctx.roundRect(-22, -70, 44, 140, 10); strokeFill(ctx, "#7a3b18", 7);
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath(); ctx.moveTo(i * 10, -70); ctx.lineTo(i * 10, -102);
          ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
          ctx.fillStyle = "#d9442b"; ctx.beginPath(); ctx.arc(i * 10, -104, 7, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      });
      qv.position.set(-0.22, 1.85, -0.06);
      rig.add(qv);
    }

    // Torso (y = 1.48)
    const torso = mkCard(1.0, 1.15, 256, 300, (ctx) => {
      // Waistband + chest
      ctx.beginPath();
      ctx.moveTo(64, 42); ctx.lineTo(192, 42); ctx.lineTo(176, 210); ctx.lineTo(80, 210); ctx.closePath();
      strokeFill(ctx, outfit === "ascetic" ? skin : body, 8);
      // Gold chest medallion / necklace
      ctx.beginPath(); ctx.arc(128, 92, 26, 0, Math.PI * 2); strokeFill(ctx, trim, 6);
      ctx.fillStyle = "#b8281c"; ctx.beginPath(); ctx.arc(128, 92, 10, 0, Math.PI * 2); ctx.fill();
      // Sash / sacred thread
      ctx.beginPath(); ctx.moveTo(76, 48); ctx.lineTo(172, 188);
      ctx.strokeStyle = look.sash || trim; ctx.lineWidth = 11; ctx.stroke();
      // Belt
      ctx.beginPath(); ctx.roundRect(74, 194, 108, 30, 8); strokeFill(ctx, trim, 6);
    });
    torso.position.set(0, 1.48, 0.01);
    rig.add(torso);

    // Arms (pivot at shoulder y = 1.88)
    const mkArm = (side, weapon) => {
      const g = new THREE.Group();
      g.position.set(side * 0.34, 1.88, side > 0 ? 0.04 : -0.03);
      const armMesh = mkCard(0.45, 1.02, 128, 280, (ctx) => {
        ctx.beginPath(); ctx.roundRect(42, 16, 44, 185, 18); strokeFill(ctx, skin, 7);
        // Armband + wrist bangle
        ctx.beginPath(); ctx.roundRect(38, 64, 52, 18, 6); strokeFill(ctx, trim, 5);
        ctx.beginPath(); ctx.roundRect(40, 165, 48, 16, 6); strokeFill(ctx, trim, 5);
        pin(ctx, 64, 34, 7);
        pin(ctx, 64, 114, 5);
        // Hand
        ctx.beginPath(); ctx.arc(64, 212, 18, 0, Math.PI * 2); strokeFill(ctx, skin, 6);
      }, true);
      g.add(armMesh);
      if (weapon === "bow") {
        const bw = mkCard(0.7, 1.85, 160, 420, (ctx) => {
          ctx.beginPath(); ctx.moveTo(62, 24); ctx.quadraticCurveTo(132, 210, 62, 396);
          ctx.strokeStyle = INK; ctx.lineWidth = 16; ctx.stroke();
          ctx.strokeStyle = "#8a4b1e"; ctx.lineWidth = 9; ctx.stroke();
          ctx.beginPath(); ctx.moveTo(62, 24); ctx.lineTo(62, 396);
          ctx.strokeStyle = "#f2e6c9"; ctx.lineWidth = 3; ctx.stroke();
        });
        bw.position.set(0.08 * side, -0.78, 0.02);
        g.add(bw);
      } else if (weapon === "mace") {
        const mc = mkCard(0.6, 1.5, 140, 340, (ctx) => {
          ctx.beginPath(); ctx.roundRect(62, 100, 16, 210, 6); strokeFill(ctx, "#7a441a", 6);
          ctx.beginPath(); ctx.arc(70, 72, 42, 0, Math.PI * 2); strokeFill(ctx, "#e6b84c", 7);
        });
        mc.position.set(0, -0.82, 0.02);
        g.add(mc);
      } else if (weapon === "sword") {
        const sw = mkCard(0.5, 1.5, 128, 340, (ctx) => {
          ctx.beginPath(); ctx.moveTo(64, 18); ctx.lineTo(78, 220); ctx.lineTo(50, 220); ctx.closePath();
          strokeFill(ctx, "#d8dee8", 6);
          ctx.beginPath(); ctx.roundRect(36, 220, 56, 16, 6); strokeFill(ctx, trim, 5);
        });
        sw.position.set(0, -0.85, 0.02);
        g.add(sw);
      }
      return g;
    };
    const armL = mkArm(-1, look.holdsL || "");
    const armR = mkArm(1, holds);
    rig.add(armL, armR);

    // Head group (y = 2.18)
    const head = new THREE.Group();
    head.position.set(0, 2.18, 0.03);
    rig.add(head);

    const headCard = mkCard(1.15, 1.35, 300, 350, (ctx) => {
      // Back hair (flare behind shoulders for robe/female, sleeker behind neck for warrior)
      if (hairStyle === "long") {
        ctx.beginPath();
        if (outfit === "robe") ctx.roundRect(74, 110, 152, 195, 44);
        else ctx.roundRect(92, 114, 116, 145, 32);
        strokeFill(ctx, hair, 7);
      }
      // Neck + Face
      ctx.beginPath(); ctx.roundRect(128, 210, 44, 54, 12); strokeFill(ctx, skin, 7);
      ctx.beginPath(); ctx.ellipse(150, 162, 58, 66, 0, 0, Math.PI * 2); strokeFill(ctx, skin, 8);
      // Earring
      ctx.beginPath(); ctx.arc(92, 178, 12, 0, Math.PI * 2); strokeFill(ctx, trim, 5);
      // Beard
      if (beard === "long") {
        ctx.beginPath(); ctx.moveTo(100, 176); ctx.quadraticCurveTo(150, 298, 200, 176);
        ctx.quadraticCurveTo(150, 210, 100, 176); strokeFill(ctx, beardCol, 7);
      } else if (beard === "short") {
        ctx.beginPath(); ctx.arc(150, 182, 46, 0.15, Math.PI - 0.15); strokeFill(ctx, beardCol, 6);
      }
      // Hair cap / topknot
      if (hairStyle === "jata" || hairStyle === "bun") {
        ctx.beginPath(); ctx.arc(150, 82, 28, 0, Math.PI * 2); strokeFill(ctx, hair, 7);
      }
      if (hairStyle !== "bald") {
        ctx.beginPath(); ctx.arc(150, 134, 58, Math.PI * 1.05, Math.PI * 1.95); strokeFill(ctx, hair, 7);
      }
      // Tilak
      if (look.tilak !== false) {
        ctx.fillStyle = "#c92a1d";
        ctx.beginPath(); ctx.roundRect(145, 118, 10, 24, 4); ctx.fill();
      }
      // Headgear
      if (headgear === "crown" || headgear === "kirita") {
        ctx.beginPath();
        ctx.moveTo(96, 118); ctx.lineTo(116, 48); ctx.lineTo(150, 18); ctx.lineTo(184, 48); ctx.lineTo(204, 118); ctx.closePath();
        strokeFill(ctx, "#e6b84c", 7);
        ctx.fillStyle = "#c92a1d"; ctx.beginPath(); ctx.arc(150, 78, 11, 0, Math.PI * 2); ctx.fill();
      } else if (headgear === "peacock") {
        ctx.beginPath(); ctx.roundRect(96, 98, 108, 24, 8); strokeFill(ctx, "#e6b84c", 6);
        ctx.beginPath(); ctx.ellipse(174, 52, 18, 36, 0.3, 0, Math.PI * 2); strokeFill(ctx, "#1e8c6a", 6);
        ctx.fillStyle = "#2b4ca8"; ctx.beginPath(); ctx.arc(174, 48, 8, 0, Math.PI * 2); ctx.fill();
      } else if (headgear === "turban") {
        ctx.beginPath(); ctx.ellipse(150, 104, 66, 36, 0, 0, Math.PI * 2); strokeFill(ctx, trim, 7);
      } else if (headgear === "helmet") {
        ctx.beginPath(); ctx.arc(150, 122, 62, Math.PI, 0); strokeFill(ctx, "#8a94a3", 7);
        ctx.fillStyle = "#c92a1d"; ctx.beginPath(); ctx.roundRect(144, 34, 12, 30, 4); ctx.fill();
      }
    });
    headCard.position.set(0, 0.22, 0);
    head.add(headCard);

    // Animated eyes, pupils, brows, mouth (in local head space)
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const pupMat = new THREE.MeshBasicMaterial({ color: 0x1a1008, side: THREE.DoubleSide });
    const brwMat = new THREE.MeshBasicMaterial({ color: 0x1a1008, side: THREE.DoubleSide });
    const mthMat = new THREE.MeshBasicMaterial({ color: 0x3b120c, side: THREE.DoubleSide });
    const eyes = [], pupils = [], brows = [];
    for (const sx of [-0.12, 0.12]) {
      const e = new THREE.Mesh(new THREE.CircleGeometry(0.042, 14), eyeMat);
      e.position.set(sx, 0.22, 0.03); head.add(e); eyes.push(e);
      const p = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), pupMat);
      p.position.set(sx, 0.22, 0.04); head.add(p); pupils.push(p);
      const b = new THREE.Mesh(new THREE.PlaneGeometry(0.095, 0.024), brwMat);
      b.position.set(sx, 0.30, 0.04); head.add(b); brows.push(b);
    }
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.042, 14), mthMat);
    mouth.position.set(0, 0.07, 0.04);
    head.add(mouth);

    return { root, rig, head, eyes, pupils, brows, mouth, armL, armR, legL, legR, shadow };
  }

  /* ---- 2D-styled Chariot & Horse props ---- */
  function buildPuppetChariot(p) {
    const g = new THREE.Group();
    const gold = p.color || "#d9a236";
    const body = mkCard(3.2, 2.4, 512, 384, (ctx) => {
      // Pole
      ctx.beginPath(); ctx.roundRect(14, 240, 170, 14, 6); strokeFill(ctx, "#7a441a", 6);
      // Carriage box
      ctx.beginPath(); ctx.roundRect(170, 160, 210, 110, 14); strokeFill(ctx, gold, 8);
      ctx.beginPath(); ctx.roundRect(160, 148, 230, 22, 8); strokeFill(ctx, "#8c4a1c", 6);
      // Flag pole + banner
      ctx.beginPath(); ctx.roundRect(350, 32, 10, 130, 4); strokeFill(ctx, "#5a2e10", 5);
      ctx.beginPath(); ctx.moveTo(360, 36); ctx.lineTo(458, 64); ctx.lineTo(360, 92); ctx.closePath();
      strokeFill(ctx, p.flag || "#1e8c6a", 6);
    });
    body.position.set(-0.55, 1.35, 0);
    g.add(body);
    // Spoked wheel (spins!)
    const wheel = mkCard(1.45, 1.45, 256, 256, (ctx) => {
      ctx.beginPath(); ctx.arc(128, 128, 108, 0, Math.PI * 2);
      ctx.strokeStyle = INK; ctx.lineWidth = 24; ctx.stroke();
      ctx.strokeStyle = "#8c4a1c"; ctx.lineWidth = 14; ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104);
        ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.stroke();
        ctx.strokeStyle = "#b87a30"; ctx.lineWidth = 4; ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(128, 128, 22, 0, Math.PI * 2); strokeFill(ctx, gold, 6);
    });
    wheel.position.set(0.0, 0.72, 0.04);
    g.add(wheel);
    g.userData.wheels = [wheel];
    return g;
  }

  function buildPuppetHorse(p) {
    const c = p.color || "#efe6d5";
    const cloth = p.cloth === false ? null : (p.cloth || "#b8281c");
    const m = mkCard(2.6, 2.2, 420, 360, (ctx) => {
      // Legs
      for (const x of [118, 148, 244, 274]) {
        ctx.beginPath(); ctx.roundRect(x, 200, 22, 125, 9); strokeFill(ctx, c, 7);
        ctx.beginPath(); ctx.roundRect(x - 2, 310, 26, 18, 6); strokeFill(ctx, "#3a2210", 5);
      }
      // Tail
      ctx.beginPath(); ctx.moveTo(286, 175); ctx.quadraticCurveTo(335, 205, 320, 268);
      ctx.strokeStyle = INK; ctx.lineWidth = 16; ctx.stroke();
      ctx.strokeStyle = "#7a441a"; ctx.lineWidth = 9; ctx.stroke();
      // Body + neck + head
      ctx.beginPath(); ctx.roundRect(105, 148, 188, 82, 38); strokeFill(ctx, c, 8);
      ctx.beginPath(); ctx.moveTo(124, 172); ctx.lineTo(84, 88); ctx.lineTo(128, 82); ctx.lineTo(164, 162); ctx.closePath();
      strokeFill(ctx, c, 8);
      ctx.beginPath(); ctx.ellipse(76, 98, 44, 24, -0.5, 0, Math.PI * 2); strokeFill(ctx, c, 7);
      // Saddlecloth
      if (cloth) {
        ctx.beginPath(); ctx.roundRect(154, 144, 92, 54, 10); strokeFill(ctx, cloth, 6);
        ctx.strokeStyle = "#e6b84c"; ctx.lineWidth = 4; ctx.strokeRect(160, 150, 80, 42);
      }
      // Eye + bridle
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(86, 86, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#b8281c"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(56, 108); ctx.lineTo(118, 114); ctx.stroke();
    });
    m.position.set(0, 1.08, 0);
    const g = new THREE.Group(); g.add(m);
    return g;
  }

  STYLES.register("folk-puppet", {
    glb: { packs: ["folk-puppet"] },
    look: { sky: "#c8964e", ground: "#b5823c", wall: "#d4a45c", floor: "#9e6f30", void: "#24160b", tube: "#a84a28" },
    bands: [128, 255],
    mat(c, extra) {
      return new THREE.MeshBasicMaterial(Object.assign({ color: C(c).lerp(C("#f5d69b"), 0.08) }, extra || {}));
    },
    ink: new THREE.MeshBasicMaterial({ color: 0x241409, side: THREE.BackSide }),
    outline: 1.35,
    noFog: true,
    light: { hemi: [0xfff0d4, 0x8a5e28, 1.2], sun: [0xffe8c2, 0.7] },
    bg() {
      return sky || (sky = STYLES.gradient([
        [0.0, "#9e6224"],
        [0.24, "#cfa054"],
        [0.58, "#c28c40"],
        [0.82, "#593918"],
        [1.0, "#1c1107"],
      ]));
    },
    post: { paper: 0.14, vig: 0.24, sat: 1.08, contrast: 1.06 },
    caps: { hi: "#f5c542", base: "#f7f1e3" },
    buildHero: buildPuppetHero,
    makeProp(t, p) {
      if (t === "chariot") return buildPuppetChariot(p);
      if (t === "horse") return buildPuppetHorse(p);
      return null;
    },
    stage(g) {
      // Minimalist warm parchment battlefield ground — clean negative space, subtle horizon ridge
      const ground = new THREE.Mesh(
        new THREE.CircleGeometry(32, 64),
        new THREE.MeshBasicMaterial({ color: 0xb8843b })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.y = -0.02;
      g.add(ground);
      // Subtle distant desert ridge silhouette
      const ridge = new THREE.Shape();
      ridge.moveTo(-28, 0);
      ridge.lineTo(-18, 1.3);
      ridge.lineTo(-8, 0.6);
      ridge.lineTo(4, 1.6);
      ridge.lineTo(16, 0.7);
      ridge.lineTo(28, 1.2);
      ridge.lineTo(28, -0.5);
      ridge.lineTo(-28, -0.5);
      ridge.closePath();
      const ridgeMesh = new THREE.Mesh(
        new THREE.ShapeGeometry(ridge),
        new THREE.MeshBasicMaterial({ color: 0x8f5622 })
      );
      ridgeMesh.position.set(0, 0, -24);
      g.add(ridgeMesh);
    },
  });
})();
