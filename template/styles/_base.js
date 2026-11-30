/* Style layer for the 3D engine. Loaded before kit.js; a style file then registers itself with STYLES.register(id, def) and the
   page selects it with STYLES.select(id) (sets window.STYLE and applies the geometry mode). No style selected = classic toon3d.
   def = {
     look:   environment palette {sky, ground, wall, floor, void, tube}   (character colours come from the asset library)
     bands:  toon gradient steps [0-255,...]                              mat(c, extra, gm): material factory
     ink:    outline material,  outline: outline thickness multiplier (0 = none),  decorate(group, geo, color): extra meshes per part
     geo:    "voxel" | "lowpoly" (swaps sphere/capsule/cylinder/... for blocky or faceted versions)
     light:  {hemi:[sky,ground,i], sun:[color,i], rim:[color,i]}   bg(set, base, C): scene background   noFog / fogColor / fogNear / fogFar
     stage(g, ENV): builds the "stage" set (hills, clouds ...)      onFrame(t, scene)
     eyeScale / pupilScale / eyeTall / eyeHighlight / pupilColor: face tweaks      post: post-process config (see makePost)
     caps:   {hi, base} caption highlight colours (read by engine.js)
   } */
window.STYLES = window.STYLES || {};
(function () {
  const STYLES = window.STYLES;
  const ORIG = {};
  ["SphereGeometry", "CapsuleGeometry", "CylinderGeometry", "ConeGeometry", "TorusGeometry", "LatheGeometry", "BoxGeometry"].forEach((k) => (ORIG[k] = THREE[k]));
  const Box = (w, h, d) => new ORIG.BoxGeometry(w, h, d);

  /* ---------------- geometry modes ---------------- */
  const GEO = {
    voxel: {
      SphereGeometry: function (r = 1, ws, hs, phiS = 0, phiL = Math.PI * 2, thS = 0, thL = Math.PI) {
        if (phiL > 6.2 && thL > 3.1 && thS === 0) return Box(2 * r, 2 * r, 2 * r);
        // partial sphere (hair cap, beard, helmet): a box around the cut surface, kept behind the face features
        const tmp = new ORIG.SphereGeometry(r, 16, 12, phiS, phiL, thS, thL);
        tmp.computeBoundingBox();
        const b = tmp.boundingBox;
        const zMax = thS > 0 ? Math.min(b.max.z, 0.5 * r) : b.max.z;
        const g = Box(b.max.x - b.min.x, b.max.y - b.min.y, zMax - b.min.z);
        g.translate((b.max.x + b.min.x) / 2, (b.max.y + b.min.y) / 2, (zMax + b.min.z) / 2);
        return g;
      },
      CapsuleGeometry: function (r = 1, len = 1) { return Box(2 * r, len + 2 * r, 2 * r); },
      CylinderGeometry: function (rt = 1, rb = 1, h = 1, seg = 8, hs, open, ts, tl) {
        if (open) return new ORIG.CylinderGeometry(rt, rb, h, 4, 1, true);
        if (tl !== undefined && tl < 6) return new ORIG.CylinderGeometry(rt, rb, h, 8, 1, false, ts, tl);
        const w = 2 * Math.max(rt, rb) * 0.92;
        return Box(w, h, w);
      },
      ConeGeometry: function (r = 1, h = 1, seg = 8) { if (seg === 4) return new ORIG.ConeGeometry(r, h, 4); const w = r * 1.5; return Box(w, h, w); },
      TorusGeometry: function (r = 1, t = 0.4, rs, ts, arc) { if (arc && arc < 6) return Box(2 * (r + t), r + t, 2 * t); const w = 2 * (r + t); return Box(w, 2 * t, w); },
      LatheGeometry: function (pts, segs) { return new ORIG.LatheGeometry(pts, 4); },
    },
    lowpoly: {
      SphereGeometry: function (r = 1, ws, hs, ...rest) { return new ORIG.SphereGeometry(r, 7, 5, ...rest); },
      CapsuleGeometry: function (r = 1, len = 1) { return new ORIG.CapsuleGeometry(r, len, 2, 6); },
      CylinderGeometry: function (rt = 1, rb = 1, h = 1, seg = 8, ...rest) { return new ORIG.CylinderGeometry(rt, rb, h, Math.min(seg, 7), ...rest); },
      ConeGeometry: function (r = 1, h = 1, seg = 8, ...rest) { return new ORIG.ConeGeometry(r, h, Math.min(seg, 6), ...rest); },
      TorusGeometry: function (r = 1, t = 0.4, rs, ts, arc) { return new ORIG.TorusGeometry(r, t, 4, 9, arc); },
      LatheGeometry: function (pts, segs) { return new ORIG.LatheGeometry(pts, 7); },
    },
  };
  STYLES.applyGeo = function (mode) {
    for (const k of Object.keys(ORIG)) THREE[k] = ORIG[k];
    if (mode && GEO[mode]) for (const [k, fn] of Object.entries(GEO[mode])) THREE[k] = fn;
  };

  /* ---------------- helpers for style files ---------------- */
  /** small grey noise texture (pixel textures use nearest filtering) */
  STYLES.noiseTex = function (n, lo, hi, nearest, seed = 1) {
    const d = new Uint8Array(n * n * 4);
    let s = seed * 9301 + 49297;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < n * n; i++) { const v = Math.round(lo + (hi - lo) * rnd()); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
    t.minFilter = nearest ? THREE.NearestFilter : THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = !nearest;
    t.needsUpdate = true;
    return t;
  };
  /** vertical gradient (top -> bottom) usable as scene.background; stops = [[0,"#hex"],[1,"#hex"]] */
  STYLES.gradient = function (stops, w = 4, h = 256, draw) {
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    const x = cv.getContext("2d");
    const g = x.createLinearGradient(0, 0, 0, h);
    stops.forEach(([p, c]) => g.addColorStop(p, c));
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    if (draw) draw(x, w, h);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  STYLES.hexRGB = (hex) => { const c = new THREE.Color(hex); return [Math.pow(c.r, 1 / 2.2), Math.pow(c.g, 1 / 2.2), Math.pow(c.b, 1 / 2.2)]; };

  /* ---------------- post-process (one uber shader; unused features cost nothing) ----------------
     cfg: scale (render at 1/scale and upscale with nearest = pixel art), palette [hex...] + dither,
          poster (levels), halftone {cell, amt}, grain, paper, bloom {amt, r, thresh}, tilt (tilt-shift blur), blur (px),
          wobble, edge {amt, color}, vig, sat, gray, contrast, hatch, scan, grid {bg}, tint [r,g,b], lift */
  const VERT = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
  const FRAG = `
    uniform sampler2D tex; uniform vec2 res; uniform vec2 low;
    uniform float uPalette, uDither, uPoster, uHalf, uCell, uGrain, uPaper, uBloom, uBloomR, uThresh, uTilt, uBlur, uWobble, uEdge, uVig, uSat, uGray, uContrast, uHatch, uScan, uGrid, uLift;
    uniform vec3 uEdgeCol, uTint, uBg; uniform vec3 pal[16];
    varying vec2 vUv;
    float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
    vec3 smp(vec2 uv){ return texture2D(tex, uv).rgb; }
    float lumOf(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
    float b2(vec2 p){ p = mod(p, 2.0); return mod(p.x * 3.0 + p.y * 2.0, 4.0); }
    float bayer(vec2 p){ return (b2(p) * 4.0 + b2(floor(p / 2.0))) / 16.0; }
    void main(){
      vec2 px = 1.0 / res; vec2 uv = vUv;
      if (uWobble > 0.0) uv += (vec2(vn(uv*res/70.0), vn(uv*res/70.0 + 9.0)) - 0.5) * uWobble + (vec2(vn(uv*res/18.0), vn(uv*res/18.0 + 4.0)) - 0.5) * uWobble * 0.35;
      float blurPx = uBlur + uTilt * smoothstep(0.12, 0.5, abs(uv.y - 0.5)) * 7.0;
      vec3 c;
      if (blurPx > 0.4) { c = smp(uv) * 0.2; float r = blurPx; for (int i = 0; i < 8; i++) { float a = float(i) * 0.7853982; c += smp(uv + vec2(cos(a), sin(a)) * px * r) * 0.1; } }
      else c = smp(uv);
      if (uBloom > 0.0) { vec3 g = vec3(0.0); for (int i = 0; i < 12; i++) { float a = float(i) * 0.5235988; vec2 d = vec2(cos(a), sin(a)); g += max(smp(uv + d*px*uBloomR) - uThresh, 0.0) + max(smp(uv + d*px*uBloomR*2.2) - uThresh, 0.0) * 0.7; } c += g * uBloom / 12.0; }
      if (uEdge > 0.0) { vec2 o = px * 1.6; float tl = lumOf(smp(uv+vec2(-o.x,o.y))), t = lumOf(smp(uv+vec2(0.0,o.y))), tr = lumOf(smp(uv+o)), l = lumOf(smp(uv+vec2(-o.x,0.0))), r = lumOf(smp(uv+vec2(o.x,0.0))), bl = lumOf(smp(uv-o)), b = lumOf(smp(uv+vec2(0.0,-o.y))), br = lumOf(smp(uv+vec2(o.x,-o.y)));
        float gx = -tl - 2.0*l - bl + tr + 2.0*r + br, gy = -tl - 2.0*t - tr + bl + 2.0*b + br; float e = smoothstep(0.12, 0.45, length(vec2(gx, gy))); c = mix(c, uEdgeCol, e * uEdge); }
      c = pow(max(c, 0.0), vec3(1.0/2.2));
      float L = lumOf(c);
      c = mix(vec3(L), c, uSat);
      c = mix(c, vec3(L), uGray);
      c = (c - 0.5) * uContrast + 0.5;
      if (uPoster > 0.0) c = floor(c * uPoster + 0.5) / uPoster;
      L = lumOf(c);
      if (uHalf > 0.0) { vec2 p = vUv * res; float a = 0.7853982; vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * p / uCell; vec2 f = fract(q) - 0.5; float d = length(f); float rr = (1.0 - L) * 0.78; float dots = (1.0 - smoothstep(rr - 0.07, rr + 0.07, d)) * step(L, 0.86); c = mix(c, c * 0.42, dots * uHalf); }
      if (uHatch > 0.0) { vec2 p = vUv * res; float line1 = smoothstep(0.55, 0.85, abs(sin((p.x + p.y) * 0.62))); float line2 = smoothstep(0.55, 0.85, abs(sin((p.x - p.y) * 0.62))); float dark1 = (1.0 - smoothstep(0.30, 0.55, L)); float dark2 = (1.0 - smoothstep(0.12, 0.32, L)); float m = clamp((1.0 - line1) * dark1 + (1.0 - line2) * dark2, 0.0, 1.0); c = mix(c, vec3(0.05), m * uHatch); }
      if (uGrain > 0.0) c *= 1.0 - uGrain * 0.5 + uGrain * h21(floor(vUv * res) + 3.7);
      if (uPaper > 0.0) { float fib = vn(vUv * res * vec2(0.9, 0.06)) * 0.5 + vn(vUv * res * vec2(0.05, 0.8)) * 0.5; c *= 1.0 - uPaper * 0.5 + uPaper * (0.55 * fib + 0.45 * h21(floor(vUv * res))); }
      if (uPalette > 0.5) { vec2 pp = floor(vUv * low); c += (bayer(pp) - 0.5) * uDither; float best = 1e9; vec3 pick = c; for (int i = 0; i < 16; i++) { vec3 d = c - pal[i]; float dd = dot(d, d); if (dd < best) { best = dd; pick = pal[i]; } } c = pick; }
      if (uScan > 0.0) c *= 1.0 - uScan * (0.5 + 0.5 * sin(vUv.y * res.y * 1.5708));
      if (uGrid > 0.0) { vec2 p = vUv * res; float gm = smoothstep(0.1, 0.0, distance(c, uBg)); vec2 m1 = mod(p, 54.0), m5 = mod(p, 270.0); vec2 d1 = min(m1, 54.0 - m1), d5 = min(m5, 270.0 - m5); float minor = 1.0 - smoothstep(0.0, 1.4, min(d1.x, d1.y)); float major = 1.0 - smoothstep(0.0, 2.2, min(d5.x, d5.y)); c = mix(c, vec3(1.0), gm * uGrid * (minor * 0.16 + major * 0.28)); }
      c *= uTint;
      c = mix(c, vec3(1.0), uLift);
      if (uVig > 0.0) { vec2 d = vUv - 0.5; c *= 1.0 - uVig * dot(d, d) * 1.9; }
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`;
  STYLES.makePost = function (renderer, cfg, W, H) {
    const scale = cfg.scale || 1;
    const lw = Math.ceil(W / scale), lh = Math.ceil(H / scale);
    const rt = new THREE.WebGLRenderTarget(lw, lh, { minFilter: scale > 1 ? THREE.NearestFilter : THREE.LinearFilter, magFilter: scale > 1 ? THREE.NearestFilter : THREE.LinearFilter, samples: scale > 1 ? 0 : 4 });
    const pal = (cfg.palette || []).map((h) => new THREE.Vector3(...STYLES.hexRGB(h)));
    while (pal.length < 16) pal.push(new THREE.Vector3(0, 0, 0));
    const h = cfg.halftone || {}, bl = cfg.bloom || {}, ed = cfg.edge || {};
    const U = (v) => ({ value: v });
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        tex: U(rt.texture), res: U(new THREE.Vector2(W, H)), low: U(new THREE.Vector2(lw, lh)), pal: { value: pal },
        uPalette: U(cfg.palette ? 1 : 0), uDither: U(cfg.dither ?? 0.08), uPoster: U(cfg.poster || 0), uHalf: U(h.amt || 0), uCell: U(h.cell || 9), uGrain: U(cfg.grain || 0), uPaper: U(cfg.paper || 0),
        uBloom: U(bl.amt || 0), uBloomR: U(bl.r || 6), uThresh: U(bl.thresh ?? 0.5), uTilt: U(cfg.tilt || 0), uBlur: U(cfg.blur || 0), uWobble: U(cfg.wobble || 0),
        uEdge: U(ed.amt || 0), uEdgeCol: U(new THREE.Vector3(...(ed.color ? STYLES.hexRGB(ed.color) : [0.05, 0.05, 0.05]))),
        uVig: U(cfg.vig || 0), uSat: U(cfg.sat ?? 1), uGray: U(cfg.gray || 0), uContrast: U(cfg.contrast ?? 1), uHatch: U(cfg.hatch || 0), uScan: U(cfg.scan || 0),
        uGrid: U(cfg.grid ? 1 : 0), uBg: U(new THREE.Vector3(...(cfg.grid ? STYLES.hexRGB(cfg.grid.bg) : [0, 0, 0]))), uTint: U(new THREE.Vector3(...(cfg.tint || [1, 1, 1]))), uLift: U(cfg.lift || 0),
      },
      vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false,
    });
    const quad = new THREE.Scene();
    quad.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
    const qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    return {
      render(scene, cam) {
        renderer.setRenderTarget(rt);
        renderer.render(scene, cam);
        renderer.setRenderTarget(null);
        renderer.render(quad, qcam);
      },
    };
  };

  STYLES.register = function (id, def) { STYLES[id] = Object.assign({ id }, def); };
  STYLES.select = function (id) {
    const s = STYLES[id];
    window.STYLE = s || {};
    if (s) STYLES.applyGeo(s.geo);
    if (s && s.caps) window.CAPCOL = s.caps;
    return window.STYLE;
  };
})();
