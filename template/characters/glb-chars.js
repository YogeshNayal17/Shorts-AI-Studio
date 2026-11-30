/* glTF character adapter. Every character in a video is a model from library/characters (CC0 packs); nothing is built from code.
   It gives a model the rig interface the kit and pose code expect, so shots, assets and the pose code do not change per pack.
   Injected by tools/themes.mjs: THREE + GLTFLoader + SkeletonUtils (vendor/gltf-loader.min.js), CHARPICK (pick.js), and the data scripts
   window.GLB_POOL / GLB_EXTRA (catalog entries), GLB_PACKS (per-pack meta); the .glb files themselves are plain assets in assets/characters/<pack>/
   (textures sit next to them), fetched by the loader.
   Animation is deterministic: AnimationMixer.setTime(shot-local time), no render loop. Clips are matched by keyword, so any pack's
   naming works (Idle / idle / Idle_Loop, Walk / Walking_A, ...). Models without clips get a procedural sway. */
(function () {
  const T = THREE;
  const POOL = window.GLB_POOL || [], EXTRA = window.GLB_EXTRA || [], PACKS = window.GLB_PACKS || {};
  const BASE = window.GLB_BASE || "assets/characters/";
  window.__ASSET_PROMISES = window.__ASSET_PROMISES || [];
  // HyperFrames waits for every window.__hf.buildReady promise before its first seek, so models are parsed before anything is captured
  window.__hf = window.__hf || {}; window.__hf.buildReady = window.__hf.buildReady || {};
  let nInst = 0;
  const cache = {};
  function load(m) {
    if (!cache[m.id]) cache[m.id] = new T.GLTFLoader().loadAsync(BASE + m.file); // textures referenced by the .glb resolve next to it
    return cache[m.id];
  }

  /* action -> clip keywords (first keyword with a matching clip wins, exact name before partial) */
  const KEYS = { idle: ["idle", "stand", "static"], walk: ["walk"], run: ["run", "sprint"], jump: ["jump"], sit: ["sit"], die: ["death", "die", "fall"], wave: ["wave", "cheer", "victory", "hello", "emote-yes", "dance"], point: ["interact", "point", "holding-right", "pickup", "punch"], no: ["emote-no", "shrug", "no", "hit"], shock: ["dodge", "hit", "fall", "jump"] };
  const ACTION = { walk: "walk", panic: "run", jump: "jump", sit: "sit", fall: "die", point: "point", wave: "wave", shrug: "no" };
  const ONESHOT = /death|die|jump|hit|dodge|sit|wave|cheer|victory|interact|punch|pickup|hello|emote|fall/i;
  const WEAPONISH = /Sword|Shield|Axe|Staff|Wand|Spellbook|Knife|Crossbow|Throwable|Mug|Dagger|Bow/i;
  const HELD = { sword: ["1H_Sword"], mace: ["1H_Axe", "1H_Sword"], bow: ["1H_Crossbow"], warrow: ["1H_Crossbow"], trishul: ["2H_Staff"], staff: ["2H_Staff"], umbrella: ["2H_Staff"], shield: ["Round_Shield", "Barbarian_Round_Shield"] };
  function findClip(names, key) {
    for (const k of KEYS[key] || []) {
      const hit = names.find((n) => n.toLowerCase() === k) || names.find((n) => n.toLowerCase().includes(k));
      if (hit) return hit;
    }
    return null;
  }

  const ghost = () => { const g = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 2.4, 12), new T.MeshBasicMaterial({ color: 0x8a8a8a })); g.position.y = 1.2; return g; }; // only shown when no model resolves

  function build(look) {
    look = look || {};
    const model = window.CHARPICK.pick(look, POOL, EXTRA);
    const root = new T.Group(), rig = new T.Group();
    root.add(rig);
    const stub = () => new T.Group();
    const shadow = new T.Mesh(new T.CircleGeometry(0.75, 24), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22 }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02;
    root.add(shadow);
    const h = { root, rig, head: stub(), eyes: [stub(), stub()], pupils: [stub(), stub()], brows: [stub(), stub()], mouth: stub(), armL: stub(), armR: stub(), legL: stub(), legR: stub(), shadow, glb: model ? model.id : null, ready: !model };
    if (!model) {
      console.error("no character model for look", JSON.stringify(look), "(is a pack fetched? node tools/characters.mjs list)");
      rig.add(ghost());
      h.custom = { model: null, mood() {}, pose(t, lt, sh, hs) { root.position.set(hs.x, hs.y || 0, hs.z); root.rotation.y = hs.ry; root.scale.setScalar(hs.s); } };
      return h;
    }
    const pack = PACKS[model.pack] || {};
    const style = (window.STYLE && window.STYLE.glb) || {};
    let inst = null, mixer = null, headBone = null, headScale = 1;
    const clips = {};
    const ready = load(model).then((gltf) => {
      inst = T.SkeletonUtils.clone(gltf.scene);
      const holds = HELD[look.holds] || [];
      inst.traverse((o) => {
        if (pack.hideGear && o.isMesh && WEAPONISH.test(o.name)) o.visible = holds.includes(o.name); // KayKit ships all gear in one file
        if (!headBone && /(^|[^a-z])head$/i.test(o.name)) headBone = o;
        if (!o.isMesh) return;
        // per-instance materials: some FBX conversions leave alpha 0 on opaque materials (invisible), and untextured "Skin" / "Hair" materials take the
        // asset's own skin / hair colours (a near-black skin material, as in Quaternius, falls back to a neutral tone)
        const fix = (mt) => {
          if (!mt) return mt;
          let m = mt;
          const isSkin = /skin/i.test(mt.name || ""), isHair = /hair/i.test(mt.name || "");
          if (mt.opacity < 0.05 && !mt.transparent) { m = mt.clone(); m.opacity = 1; }
          if (!mt.map && mt.color && (isSkin || isHair)) {
            const luma = 0.2126 * mt.color.r + 0.7152 * mt.color.g + 0.0722 * mt.color.b;
            const want = isSkin ? look.skin || (luma < 0.05 ? "#dba583" : null) : look.hair;
            if (want) { if (m === mt) m = mt.clone(); m.color.set(want); }
          }
          return m;
        };
        o.material = Array.isArray(o.material) ? o.material.map(fix) : fix(o.material);
      });
      rig.add(inst);
      mixer = new T.AnimationMixer(inst);
      // some packs carry a 1-frame bind-pose twin of every clip ("idle" next to "Idle"): keep the longer one per case-insensitive name
      const longest = {};
      gltf.animations.forEach((c) => { const n = String(c.name).split("|").pop(), k = n.toLowerCase(); if (!longest[k] || c.duration > longest[k].c.duration) longest[k] = { n, c }; });
      Object.values(longest).forEach((o) => (clips[o.n] = o.c));
      const idle = findClip(Object.keys(clips), "idle");
      if (idle) { mixer.clipAction(clips[idle]).play(); mixer.setTime(0.4); dropArms(); } // static users (asset sheets, thumbnails) see an idle pose, not the bind pose
      // size and ground the model AFTER the idle pose is applied: some converted packs only get their unit scale from the animation
      const box = window.TOON.visibleBox(inst), size = new T.Vector3();
      box.getSize(size);
      const k = (pack.height || 3.05) / Math.max(0.001, size.y);
      inst.scale.multiplyScalar(k);
      inst.position.y = -box.min.y * k;
      h.ready = true; // callers that measure the rig (asset sheet, gallery) wait for this: before it the box is only the shadow disc
      if (style.flatZ) inst.scale.z *= style.flatZ; // paper theme: flat cut-out puppets
      if (headBone && headScale !== 1) headBone.scale.multiplyScalar(headScale);
    });
    window.__ASSET_PROMISES.push(ready);
    window.__hf.buildReady["glb-" + (++nInst) + "-" + model.id] = ready;
    const q = new T.Quaternion(), e = new T.Euler();
    /* packs whose idle keeps the arms out in a T (Kenney animated): swing the upper arms down by pack.armDrop radians, in world space after each clip pose */
    const wq = new T.Quaternion(), pq = new T.Quaternion(), zr = new T.Quaternion(), zax = new T.Vector3(0, 0, 1), arms = [];
    function dropArms() {
      if (!pack.armDrop || !inst) return;
      if (!arms.length) inst.traverse((o) => { if (/^(Left|Right)Arm$/.test(o.name)) arms.push(o); });
      inst.updateMatrixWorld(true);
      for (const a of arms) {
        zr.setFromAxisAngle(zax, (/^Left/.test(a.name) ? -1 : 1) * pack.armDrop);
        a.parent.getWorldQuaternion(pq);
        a.quaternion.premultiply(wq.copy(pq).invert().multiply(zr).multiply(pq)); // parent-space equivalent of the world-space swing
      }
    }
    h.custom = {
      model: model.id,
      /** thumbnails: a bigger head for an exaggerated expression (models have no face rig) */
      mood(mood, ex) { headScale = 1 + 0.12 * Math.max(0, (ex || 1) - 1) + (mood === "shock" ? 0.06 : 0); if (headBone) headBone.scale.multiplyScalar(headScale); },
      pose(t, lt, sh, hs, sp) {
        const act = sh.action || "talk", mood = sh.mood || "neutral";
        let px = hs.x, hy = hs.y || 0, yaw = 0, jump = 0, sway = false;
        if (act === "walk") { px += (lt / Math.max(0.5, sh.t1 - sh.t0) - 0.5) * 3.2 * (sh.dir || 1); yaw = 0.5 * (sh.dir || 1); }
        if (act === "jump") { const p = (lt * 1.6) % 1; jump = 1.1 * Math.sin(Math.PI * p); }
        if (act === "float") jump = 0.5 + 0.18 * Math.sin(t * 2);
        if (act === "panic") px += 0.04 * Math.sin(t * 41);
        if (hs.drop) { const f = Math.min(1, Math.max(0, (lt - hs.drop.at) / 0.22)); hy = hy + ((hs.drop.to ?? 0) - hy) * f * f; }
        if (inst && mixer) {
          const names = Object.keys(clips);
          const idleish = act === "talk" || act === "freeze" || act === "float" || act === "jump";
          const key = idleish ? (mood === "shock" && act === "talk" ? "shock" : "idle") : ACTION[act] || "idle";
          const name = findClip(names, key) || findClip(names, "idle");
          if (name) {
            const clip = clips[name], dur = Math.max(0.001, clip.duration), once = ONESHOT.test(name) && !/idle/i.test(name);
            mixer.stopAllAction();
            mixer.clipAction(clip).play();
            mixer.setTime(act === "freeze" ? 0.4 : once ? Math.min(lt, dur - 0.001) : lt % dur);
            if (!/run|walk|sprint|jump/i.test(name)) dropArms();
          } else sway = true; // a model without clips: procedural sway
          if (headBone && (act === "talk" || act === "point" || act === "wave" || act === "shrug")) { // talking: small nods on the spoken beats
            e.set(0.06 * sp.beat + 0.03 * Math.sin(t * 1.9), 0.07 * Math.sin(t * 0.9 + 1), 0); q.setFromEuler(e);
            headBone.quaternion.multiply(q);
          }
        }
        root.position.set(px, hy + jump, hs.z);
        root.rotation.set(0, hs.ry + yaw, 0);
        root.scale.setScalar(hs.s);
        if (sway && inst) { rig.rotation.z = 0.04 * Math.sin(t * 1.6); rig.position.y = 0.05 * Math.abs(Math.sin(t * 2.2 + (sp.beat || 0))); }
        shadow.scale.setScalar(1 - 0.35 * Math.min(1.2, jump));
      },
    };
    return h;
  }
  window.GLBCHAR = { build };
})();
