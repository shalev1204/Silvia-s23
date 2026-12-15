/* The Frozen Descent · WORLD (window.FDWorld). Everything drawn that is not an actor or the UI: the mountain (snow track,
   banks, the ice cave, the Chasm Pass and the old stone bridge), the obstacles CORE collides with, gold coins, the five lost
   sled-bells, the leg gates, the sky and the peaks, falling snow, the sled's spray, bursts, the gusts and the avalanche.
   FDWorld.configureRenderer(T, renderer, lowPower) · FDWorld.create(T, scene, { course, lowPower, renderer, camera, sound })
   → { obstacles, coins, sparks, gates, update(dt, ctx), speedLines(k), burst(kind, pos, o), resetLeg(i), legGate(q),
       gust(dir, D), avalanche(on) }.
   The track is static geometry merged per 60 m chunk (vertex colours, one Lambert material, one ice material); obstacles
   are single meshes on shared geometries, shown only near the sled; coins are one instanced mesh refilled each frame.
   Plain ES2017, no modules, no allocation in the per-frame path. */
(function () {
  'use strict';

  var LANES = [-2.2, 0, 2.2];
  var CH = 60;                      // chunk length (m)
  var AHEAD = 210, BEHIND = 26;     // what is shown around the sled (m)

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  function configureRenderer(T, renderer, lowPower) {
    renderer.outputEncoding = T.sRGBEncoding;
    if (T.ACESFilmicToneMapping) { renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; }
    renderer.shadowMap.enabled = !lowPower;
    if (!lowPower) renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.setClearColor(0x9fb3cc, 1);
  }

  // ---------------------------------------------------------------------------------------------------- the looks
  // one look per leg, blended across the leg boundaries: sky top / horizon, fog colour & range, hemisphere sky / ground,
  // sun colour & strength, bank profile (7 points [x, rise]) left and right
  var P_OPEN = [[3.3, 0], [5, 0.3], [8, 1.0], [12, 2.5], [18, 5], [26, 9], [40, 16]];
  var P_FOREST = [[3.3, 0], [5, 0.4], [8, 1.4], [12, 3.5], [18, 7], [26, 12], [40, 20]];
  var P_CAVE = [[3.3, 0], [4.6, 1.2], [5.3, 3.5], [5.1, 5.8], [4.1, 7.4], [2.3, 8.3], [0, 8.6]];
  var P_WALL = [[3.3, 0], [4.5, 0.8], [5.5, 3], [6.5, 8], [8, 15], [11, 24], [16, 36]];
  var P_DROP = [[3.3, 0], [4.0, -0.3], [4.6, -3], [5.2, -12], [6.5, -28], [8, -50], [10, -80]];
  var P_WIDE = [[3.3, 0], [6, 0.4], [10, 1.4], [16, 3.5], [24, 7], [34, 12], [50, 20]];
  var LOOKS = [
    // (15-12 scenery) each look also has a sun disc in the sky (dir, strength), stars, an aurora, and a tint for the far peaks
    { sky: [0x5f86c4, 0xf3dcc8], fog: [0xd4e0ee, 40, 190], hemi: [0xdfeaff, 0x7a8aa6, 1.0], sun: [0xfff0dc, 1.15], L: P_OPEN, R: P_OPEN, snow: 0xf1f5fb,
      sd: [-0.45, 0.32, -1], sk: 1.0, sc: 0xfff2d8, star: 0, aur: 0, peak: 0xffffff, pa: 1 },
    { sky: [0x47658f, 0xc7d6e6], fog: [0xb4c6da, 26, 150], hemi: [0xcfdcf0, 0x4f5f78, 0.95], sun: [0xffe6c8, 0.95], L: P_FOREST, R: P_FOREST, snow: 0xe6edf5,
      sd: [-0.5, 0.26, -1], sk: 0.6, sc: 0xffe6c8, star: 0, aur: 0, peak: 0xe2e9f3, pa: 1 },
    { sky: [0x0c1a30, 0x1d3e66], fog: [0x163556, 8, 70], hemi: [0x8ec7ff, 0x0d2440, 1.1], sun: [0x9fd0ff, 0.35], L: P_CAVE, R: P_CAVE, snow: 0xcfe6fa,
      sd: [0, 1, 0], sk: 0, sc: 0xffffff, star: 0, aur: 0, peak: 0x6a86aa, pa: 1 },
    { sky: [0x52637d, 0xbcc8d6], fog: [0xa3b1c3, 30, 170], hemi: [0xd5deea, 0x5a6578, 0.95], sun: [0xf2ecdf, 0.85], L: P_WALL, R: P_DROP, snow: 0xe9eef4,
      sd: [0.5, 0.22, -1], sk: 0.45, sc: 0xf6efe2, star: 0, aur: 0, peak: 0xdde3ec, pa: 1 },
    // the avalanche at sunset: a low orange sun straight down the run, alpenglow on the peaks
    { sky: [0x3c4c84, 0xf2b98e], fog: [0xe2cbbd, 36, 180], hemi: [0xffe3cf, 0x6a6a8a, 1.0], sun: [0xffc896, 1.2], L: P_WIDE, R: P_WIDE, snow: 0xf6efea,
      sd: [0.12, 0.07, -1], sk: 1.25, sc: 0xffb070, star: 0, aur: 0, peak: 0xffcdb4, pa: 1 },
    // (15-12) the whiteout: a blizzard, the sky one grey-white, the track fades out some 30 m ahead
    { sky: [0xaab4c2, 0xe4e9ef], fog: [0xe1e6ec, 3, 36], hemi: [0xeef2f8, 0x9aa4b2, 1.05], sun: [0xf4f6fa, 0.4], L: P_WIDE, R: P_WIDE, snow: 0xf2f5f9,
      sd: [0, 1, 0], sk: 0, sc: 0xffffff, star: 0, aur: 0, peak: 0xe4e9ef, pa: 0.08 },
    // (15-12 scenery) out of the blizzard: the clear dusk over the hut, the first stars and an aurora; lanterns down to the door
    { sky: [0x16204e, 0xc98f8a], fog: [0x8a86a8, 40, 200], hemi: [0xd6dcff, 0x5a5a86, 1.05], sun: [0xe6e2ff, 0.8], L: P_WIDE, R: P_WIDE, snow: 0xe8eaf6,
      sd: [0.1, -0.05, -1], sk: 0.5, sc: 0xff9a70, star: 0.9, aur: 1.0, peak: 0xb8b4d8, pa: 1 }
  ];

  // ---------------------------------------------------------------------------------------------------- geometry helpers
  function Arr() { this.p = []; this.n = []; this.c = []; }
  Arr.prototype.tri = function (a, b, c, col, nrm) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= l; ny /= l; nz /= l;
    if (nrm) { nx = nrm[0]; ny = nrm[1]; nz = nrm[2]; }
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    for (var i = 0; i < 3; i++) { this.n.push(nx, ny, nz); this.c.push(col.r, col.g, col.b); }
  };
  // a quad a-b-c-d counter-clockwise seen from the side it faces
  Arr.prototype.quad = function (a, b, c, d, col, col2) {
    this.tri(a, b, c, col);
    this.tri(a, c, d, col2 || col);
  };
  // a quad with a vertical gradient: a, b at the bottom (colour c0), c, d at the top (colour c1)
  Arr.prototype.quadG = function (a, b, c, d, c0, c1) {
    var s = this.p.length;
    this.tri(a, b, c, c0); this.tri(a, c, d, c0);
    var cs = this.c, k = s;   // recolour the top vertices (c, d): triangle 1 vertex 3, triangle 2 vertices 2 and 3
    cs[k + 6] = c1.r; cs[k + 7] = c1.g; cs[k + 8] = c1.b;
    cs[k + 12] = c1.r; cs[k + 13] = c1.g; cs[k + 14] = c1.b;
    cs[k + 15] = c1.r; cs[k + 16] = c1.g; cs[k + 17] = c1.b;
    return this;
  };
  // append a geometry (non-indexed, with a color attribute) transformed by matrix m
  Arr.prototype.geo = function (g, m, nm) {
    var pa = g.attributes.position.array, na = g.attributes.normal.array, ca = g.attributes.color.array, e = m.elements, ne = nm.elements;
    for (var i = 0; i < pa.length; i += 3) {
      var x = pa[i], y = pa[i + 1], z = pa[i + 2];
      this.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
      var a = na[i], b = na[i + 1], c = na[i + 2];
      var nx = ne[0] * a + ne[3] * b + ne[6] * c, ny = ne[1] * a + ne[4] * b + ne[7] * c, nz = ne[2] * a + ne[5] * b + ne[8] * c, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      this.n.push(nx / l, ny / l, nz / l);
      this.c.push(ca[i], ca[i + 1], ca[i + 2]);
    }
  };
  Arr.prototype.build = function (T) {
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    return g;
  };
  // several primitive geometries, each with its own colour and transform → one non-indexed geometry with vertex colours
  function merged(T, parts) {
    var A = new Arr(), m = new T.Matrix4(), nm = new T.Matrix3();
    parts.forEach(function (pt) {
      var g = pt.g.index ? pt.g.toNonIndexed() : pt.g;
      if (!g.attributes.normal) g.computeVertexNormals();
      var col = new T.Color(pt.c), n = g.attributes.position.count, ca = new Float32Array(n * 3);
      for (var i = 0; i < n; i++) {
        var v = pt.jit ? (hash(i * 3.7 + pt.jit) - 0.5) * pt.jitA : 0;
        ca[i * 3] = clamp(col.r + v, 0, 1); ca[i * 3 + 1] = clamp(col.g + v, 0, 1); ca[i * 3 + 2] = clamp(col.b + v, 0, 1);
      }
      g.setAttribute('color', new T.Float32BufferAttribute(ca, 3));
      m.compose(new T.Vector3(pt.x || 0, pt.y || 0, pt.z || 0), new T.Quaternion().setFromEuler(new T.Euler(pt.rx || 0, pt.ry || 0, pt.rz || 0)), new T.Vector3(pt.sx || 1, pt.sy || 1, pt.sz || 1));
      nm.getNormalMatrix(m);
      A.geo(g, m, nm);
    });
    return A.build(T);
  }
  function softTexture(T, inner, outer) {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 31);
    g.addColorStop(0, inner); g.addColorStop(1, outer);
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  }

  // =================================================================================================== create
  function create(T, scene, opts) {
    var C = opts.course, low = !!opts.lowPower, camera = opts.camera, renderer = opts.renderer;
    var snd = typeof opts.sound === 'function' ? opts.sound : function () {};
    var NL = C.legs.length;
    var root = new T.Group();
    scene.add(root);
    var col = new T.Color(), colB = new T.Color(), tmpV = new T.Vector3();

    // ---------------------------------------------------------------- lights, fog, sky, peaks
    var hemi = new T.HemisphereLight(0xdfeaff, 0x7a8aa6, 1.0);
    root.add(hemi);
    var sun = new T.DirectionalLight(0xfff0dc, 1.1);
    sun.position.set(-8, 18, 6);
    root.add(sun); root.add(sun.target);
    if (!low) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      var sc = sun.shadow.camera; sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 60;
      sun.shadow.bias = -0.0008;
    }
    var caveLight = new T.PointLight(0x9fd6ff, 0, 22, 1.6);
    root.add(caveLight);
    scene.fog = new T.Fog(0xd4e0ee, 40, 190);

    var skyU = { uTop: { value: new T.Color(0x5f86c4) }, uHor: { value: new T.Color(0xf3dcc8) }, uSunD: { value: new T.Vector3(-0.45, 0.32, -1).normalize() },
      uSunC: { value: new T.Color(0xfff2d8) }, uSunK: { value: 1 }, uStar: { value: 0 }, uAur: { value: 0 }, uTime: { value: 0 } };
    var sky = new T.Mesh(new T.SphereGeometry(240, 24, 12), new T.ShaderMaterial({
      uniforms: skyU, side: T.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: [
        'uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uSunD; uniform vec3 uSunC; uniform float uSunK; uniform float uStar; uniform float uAur; uniform float uTime;',
        'varying vec3 vP;',
        'float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
        'void main(){',
        '  vec3 d = normalize(vP);',
        '  float h = clamp(d.y * 1.6 + 0.12, 0.0, 1.0); vec3 c = mix(uHor, uTop, pow(h, 0.8));',
        '  float sd = max(dot(d, uSunD), 0.0);',
        '  c += uSunC * uSunK * (smoothstep(0.9993, 0.9997, sd) * 1.2 + pow(sd, 40.0) * 0.35 + pow(sd, 6.0) * 0.12);',
        '  if (uStar > 0.001 && d.y > 0.0) {',
        '    vec2 uv = vec2(atan(d.z, d.x) * 70.0, d.y * 110.0); vec2 cl = floor(uv); vec2 f = fract(uv) - 0.5;',
        '    float r = h21(cl); vec2 o = vec2(h21(cl + 3.1), h21(cl + 7.7)) - 0.5;',
        '    float st = step(0.955, r) * smoothstep(0.16, 0.0, length(f - o * 0.6)) * (0.65 + 0.35 * sin(uTime * 2.3 + r * 60.0));',
        '    c += vec3(0.95, 0.97, 1.0) * st * uStar * smoothstep(0.03, 0.3, d.y);',
        '  }',
        '  if (uAur > 0.001) {',
        '    float a = atan(d.z, d.x);',
        '    float b = d.y - (0.30 + 0.06 * sin(a * 3.0 + uTime * 0.12) + 0.025 * sin(a * 8.0 - uTime * 0.21));',
        '    float cur = exp(-b * b * 260.0) + 0.7 * exp(-(b - 0.06) * (b - 0.06) * 70.0) * step(0.0, b);',
        '    float rays = 0.55 + 0.45 * sin(a * 55.0 + uTime * 0.5 + sin(a * 11.0 + uTime * 0.2) * 2.5);',
        '    vec3 ac = mix(vec3(0.30, 1.0, 0.62), vec3(0.62, 0.42, 1.0), smoothstep(-0.01, 0.12, b));',
        '    c += ac * cur * rays * uAur * 0.5 * smoothstep(-0.4, 0.2, -d.z);',
        '  }',
        '  gl_FragColor = vec4(c, 1.0);',
        '#include <encodings_fragment>',
        '}'].join('\n')
    }));
    sky.renderOrder = -10;
    sky.frustumCulled = false;
    root.add(sky);

    // the ring of peaks: jagged, white crowns, blue-grey flanks; x/z follow the camera, y stays put (so they rise as we drop)
    var peaks = (function () {
      var A = new Arr(), N = 96, R = 220, base = -160, cT = new T.Color(0xf4f7fb), cM = new T.Color(0x8796ad), cB = new T.Color(0x4d5b73);
      var hs = [];
      for (var i = 0; i <= N; i++) {
        var k = i % N;
        hs.push(22 + 26 * Math.abs(Math.sin(k * 0.37) + 0.5 * Math.sin(k * 1.13 + 1)) + 12 * hash(k * 1.7) * hash(k * 0.3));
      }
      for (var j = 0; j < N; j++) {
        var a0 = j / N * Math.PI * 2, a1 = (j + 1) / N * Math.PI * 2, h0 = hs[j], h1 = hs[j + 1];
        var x0 = Math.cos(a0) * R, z0 = Math.sin(a0) * R, x1 = Math.cos(a1) * R, z1 = Math.sin(a1) * R;
        var mid = 0.55;
        var b0 = [x0, base, z0], b1 = [x1, base, z1], m0 = [x0, h0 * mid, z0], m1 = [x1, h1 * mid, z1], t0 = [x0, h0, z0], t1 = [x1, h1, z1];
        A.quadG(b0, b1, m1, m0, cB, cM);
        A.quadG(m0, m1, t1, t0, cM, cT);
      }
      var g = A.build(T);
      var m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide, transparent: true }));
      m.frustumCulled = false; m.renderOrder = -9;
      return m;
    })();
    root.add(peaks);
    // (15-12 scenery) the foothills: a ring of lower, forested ridges between the run and the peaks, snow on their crowns
    var hills = (function () {
      var A = new Arr(), N = 120, R = 128, base = -60, cF = new T.Color(), cS = new T.Color(), cD = new T.Color(0x324a48);
      var hs = [];
      for (var i = 0; i <= N; i++) { var k = i % N; hs.push(10 + 9 * Math.abs(Math.sin(k * 0.23 + 2) + 0.6 * Math.sin(k * 0.71)) + 5 * hash(k * 2.3)); }
      for (var j = 0; j < N; j++) {
        var a0 = j / N * Math.PI * 2, a1 = (j + 1) / N * Math.PI * 2, h0 = hs[j], h1 = hs[j + 1];
        var x0 = Math.cos(a0) * R, z0 = Math.sin(a0) * R, x1 = Math.cos(a1) * R, z1 = Math.sin(a1) * R;
        var tl = 0.72 + 0.1 * hash(j * 1.9);   // the tree line
        cF.setHex(hash(j * 3.1) < 0.5 ? 0x3b5653 : 0x46605c); cS.setHex(0xe9eff6);
        var b0 = [x0, base, z0], b1 = [x1, base, z1], m0 = [x0, h0 * tl, z0], m1 = [x1, h1 * tl, z1], t0 = [x0, h0, z0], t1 = [x1, h1, z1];
        A.quadG(b0, b1, m1, m0, cD, cF);
        A.quadG(m0, m1, t1, t0, cS, cS);
      }
      var m = new T.Mesh(A.build(T), new T.MeshBasicMaterial({ vertexColors: true, fog: true, side: T.DoubleSide }));
      m.frustumCulled = false; m.renderOrder = -8;
      return m;
    })();
    root.add(hills);

    // ---------------------------------------------------------------- materials
    var mBase = new T.MeshLambertMaterial({ vertexColors: true });
    var mIce = new T.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x9fd0ff, emissive: 0x0d2a48, emissiveIntensity: 1 });
    var mGlow = new T.MeshBasicMaterial({ vertexColors: true });

    // ---------------------------------------------------------------- the track, banks, cave, chasm (static chunks)
    var chunks = {};   // ci → { base: Arr, ice: Arr, glow: Arr }
    function chunkOf(D, kind) {
      var ci = Math.floor(D / CH), c = chunks[ci] || (chunks[ci] = { ci: ci, base: new Arr(), ice: new Arr(), glow: new Arr() });
      return c[kind || 'base'];
    }
    var D_FROM = -C.RUNUP - 60, D_TO = C.total + C.END_PAD + 70;
    // (15-12) the looks come from the course's look segments (a leg may change look part way: the ice overhang at the start
    // of the Stone Bridge); blended over ±18 m round each change. Returns LOOKS indices.
    var SEGS = (C.lookSegs && C.lookSegs.length) ? C.lookSegs : C.legs.map(function (L, i) { return { D: C.legStart(i), look: Math.min(i, LOOKS.length - 1) }; });
    function lookAt(D) {   // index blend: { a, b, t }
      var k = 0, edge = 18;
      while (k < SEGS.length - 1 && D >= SEGS[k + 1].D) k++;
      var a = SEGS[k].look, b = a, t = 0;
      if (k > 0 && D < SEGS[k].D + edge) { b = SEGS[k - 1].look; t = 1 - smooth((D - (SEGS[k].D - edge)) / (2 * edge)); }
      else if (k < SEGS.length - 1 && D > SEGS[k + 1].D - edge) { b = SEGS[k + 1].look; t = smooth((D - (SEGS[k + 1].D - edge)) / (2 * edge)); }
      LK.a = a; LK.b = b; LK.t = t;
      return LK;
    }
    var LK = { a: 0, b: 0, t: 0 };
    function drawable(sf) { return sf.h != null && sf.kind !== 'plank'; }
    var SFa = {}, SFb = {};
    function isIce(D, lane) { return C.iceAt(D, lane); }

    // lane strips: exact intervals of drawable ground per lane, rows ≤ 2 m
    (function strips() {
      for (var lane = 0; lane < 3; lane++) {
        var x0 = LANES[lane] - 1.1, x1 = LANES[lane] + 1.1, runs = [], on = false, start = 0;
        for (var D = D_FROM; D <= D_TO; D += 0.25) {
          var ok = drawable(C.surface(D, lane, SFa)) || D < 0 || D >= C.total;
          if (ok && !on) { on = true; start = D; }
          if (!ok && on) { on = false; runs.push([start, D - 0.25]); }
        }
        if (on) runs.push([start, D_TO]);
        runs.forEach(function (r) {
          // exact gap edges: walk back/forward to the 0.01 m
          var a = r[0], b = r[1];
          if (a > D_FROM) { while (a - 0.02 > D_FROM && drawable(C.surface(a - 0.02, lane, SFa))) a -= 0.02; }
          if (b < D_TO) { while (drawable(C.surface(b + 0.02, lane, SFa))) b += 0.02; }
          var n = Math.max(1, Math.ceil((b - a) / 2));
          for (var k = 0; k < n; k++) {
            var d0 = a + (b - a) * k / n, d1 = a + (b - a) * (k + 1) / n;
            var y0 = C.groundH(d0), y1 = C.groundH(d1);
            var look = LOOKS[lookAt(d0).a];
            var ice = isIce((d0 + d1) / 2, lane);
            col.setHex(ice ? 0xa8d4f2 : look.snow);
            var v = (hash(Math.floor(d0 * 0.5) * 7 + lane) - 0.5) * 0.05;
            col.r += v; col.g += v; col.b += v;
            colB.copy(col).multiplyScalar(0.94);   // a faint groove down the middle of the lane (old sled tracks)
            var arr = chunkOf(d0, ice ? 'ice' : 'base');
            var xm = LANES[lane];
            arr.quad([x0, y0, -d0], [xm - 0.25, y0, -d0], [xm - 0.25, y1, -d1], [x0, y1, -d1], col);
            arr.quad([xm - 0.25, y0, -d0], [xm + 0.25, y0, -d0], [xm + 0.25, y1, -d1], [xm - 0.25, y1, -d1], colB);
            arr.quad([xm + 0.25, y0, -d0], [x1, y0, -d0], [x1, y1, -d1], [xm + 0.25, y1, -d1], col);
          }
        });
      }
    })();

    // gaps across all three lanes: a crack (≤ 20 m) gets dark walls, a chasm (> 20 m) is open (the stone bridge)
    var gapsAll = [];
    (function findGaps() {
      var on = false, s = 0;
      for (var D = 0; D < C.total; D += 0.25) {
        var g = C.surface(D, 0, SFa).h == null && C.surface(D, 2, SFb).h == null && C.surface(D, 1, SFa).kind !== 'kicker'
          && (C.surface(D, 1, SFa).h == null || SFa.kind === 'plank');
        if (g && !on) { on = true; s = D; }
        if (!g && on) { on = false; gapsAll.push({ D0: s, D1: D - 0.25 }); }
      }
    })();
    function inGap(D) { for (var i = 0; i < gapsAll.length; i++) if (D >= gapsAll[i].D0 - 0.5 && D <= gapsAll[i].D1 + 0.5) return gapsAll[i]; return null; }
    gapsAll.forEach(function (g) {
      var wide = g.D1 - g.D0 > 20;
      g.wide = wide;
      if (wide) return;
      var yN = C.groundH(g.D0 - 0.1), yF = C.groundH(g.D1 + 0.3), arr = chunkOf(g.D0, 'base'), cW = new T.Color(0x52627a), cD = new T.Color(0x1d2738);
      // the far wall (faces the sled), the two side walls, the dark floor far below
      arr.quadG([-3.3, yF - 14, -g.D1], [3.3, yF - 14, -g.D1], [3.3, yF, -g.D1], [-3.3, yF, -g.D1], cD, cW);
      arr.quad([-3.3, yN - 14, -g.D0], [-3.3, yN, -g.D0], [-3.3, yF, -g.D1], [-3.3, yF - 14, -g.D1], cD, cW);
      arr.quad([3.3, yN - 14, -g.D0], [3.3, yF - 14, -g.D1], [3.3, yF, -g.D1], [3.3, yN, -g.D0], cD, cW);
      // the near lip (seen while landing short)
      arr.quad([-3.3, yN, -g.D0], [3.3, yN, -g.D0], [3.3, yN - 14, -g.D0], [-3.3, yN - 14, -g.D0], cW, cD);
    });

    // banks: rows every 2 m, a 7-point profile per side blended between the legs' looks; a lane that falls away (a void)
    // makes that side drop from the last lane that holds; open chasms have no banks (the bridge stands alone)
    var PL = [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], PR = [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]];
    function profile(D, side, out) {
      var lk = lookAt(D), A = LOOKS[lk.a][side], B = LOOKS[lk.b][side];
      for (var i = 0; i < 7; i++) { out[i][0] = lerp(A[i][0], B[i][0], lk.t); out[i][1] = lerp(A[i][1], B[i][1], lk.t); }
      return out;
    }
    function edgeX(D, side) {   // the inner edge of the bank on that side
      if (side < 0) { if (C.surface(D, 0, SFa).h != null || D < 0 || D >= C.total) return -3.3; return C.surface(D, 1, SFa).h != null ? -1.1 : 1.1; }
      if (C.surface(D, 2, SFa).h != null || D < 0 || D >= C.total) return 3.3;
      return C.surface(D, 1, SFa).h != null ? 1.1 : -1.1;
    }
    (function banks() {
      var prev = null;
      for (var D = D_FROM; D <= D_TO; D += 2) {
        var g = inGap(D), cut = g && g.wide;
        var y = C.groundH(D);
        var row = { D: D, y: y, cut: cut, L: [], R: [] };
        [-1, 1].forEach(function (side) {
          var ex = edgeX(D, side), drop = Math.abs(ex) < 3;
          var pr = drop ? P_DROP : profile(D, side < 0 ? 'L' : 'R', side < 0 ? PL : PR);
          var k0 = pr[0][0], pts = side < 0 ? row.L : row.R;
          for (var i = 0; i < 7; i++) {
            var px = Math.abs(ex) + (pr[i][0] - k0) * (i === 0 ? 0 : 1);
            if (pr === P_CAVE || (!drop && LOOKS[lookAt(D).a][side < 0 ? 'L' : 'R'] === P_CAVE)) px = pr[i][0] + (Math.abs(ex) - 3.3);
            pts.push([side * px, y + pr[i][1]]);
          }
        });
        if (prev && !prev.cut && !row.cut) {
          var arr = chunkOf(prev.D, 'base');
          var caveA = lookAt(prev.D), cave = (caveA.a === 2 && caveA.t < 0.5) || (caveA.b === 2 && caveA.t > 0.5);
          var lk = LOOKS[caveA.a];
          [['L', -1], ['R', 1]].forEach(function (sd) {
            var A = prev[sd[0]], B = row[sd[0]];
            for (var i = 0; i < 6; i++) {
              var a0 = [A[i][0], A[i][1], -prev.D], a1 = [A[i + 1][0], A[i + 1][1], -prev.D], b0 = [B[i][0], B[i][1], -row.D], b1 = [B[i + 1][0], B[i + 1][1], -row.D];
              var steep = Math.abs(A[i + 1][1] - A[i][1]) / Math.max(0.1, Math.abs(A[i + 1][0] - A[i][0]));
              var r = hash(Math.floor(prev.D) * 3 + i * 17 + (sd[1] > 0 ? 5 : 0));
              if (cave) col.setHex(i >= 4 ? 0x4f86b8 : i >= 2 ? 0x6fa6d6 : 0xa9d2f2);
              else if (steep > 1.4) col.setHex(A[i + 1][1] < A[i][1] ? 0x4b5566 : 0x6b7384);
              else col.setHex(lk.snow);
              var v = (r - 0.5) * (steep > 1.4 ? 0.12 : 0.05);
              col.r = clamp(col.r + v, 0, 1); col.g = clamp(col.g + v, 0, 1); col.b = clamp(col.b + v, 0, 1);
              colB.copy(col).multiplyScalar(0.96);
              // winding so the face points at the track
              if (sd[1] < 0) arr.quad(a0, b0, b1, a1, col, colB); else arr.quad(a0, a1, b1, b0, col, colB);
            }
          });
        }
        prev = row;
      }
    })();

    // ---------------------------------------------------------------- prop library (merged, vertex coloured)
    var LIB = {};
    LIB.pine = merged(T, [
      { g: new T.CylinderGeometry(0.16, 0.24, 1.6, 6), c: 0x4a3322, y: 0.8 },
      { g: new T.ConeGeometry(1.5, 2.4, 8), c: 0x22402f, y: 2.2, jit: 1, jitA: 0.06 },
      { g: new T.ConeGeometry(1.15, 2.0, 8), c: 0x274a36, y: 3.4, jit: 2, jitA: 0.06 },
      { g: new T.ConeGeometry(0.8, 1.7, 8), c: 0x2c523b, y: 4.5, jit: 3, jitA: 0.06 },
      { g: new T.ConeGeometry(1.25, 0.6, 8), c: 0xf2f6fb, y: 2.95 },
      { g: new T.ConeGeometry(0.92, 0.5, 8), c: 0xf2f6fb, y: 4.05 },
      { g: new T.ConeGeometry(0.55, 0.5, 8), c: 0xf6f9fd, y: 5.1 }
    ]);
    LIB.rock = merged(T, [
      { g: new T.DodecahedronGeometry(1, 0), c: 0x6d7482, sy: 0.8, jit: 4, jitA: 0.1 },
      { g: new T.DodecahedronGeometry(0.82, 0), c: 0xf1f5fa, y: 0.34, sy: 0.45, sx: 0.95, sz: 0.95 }
    ]);
    LIB.drift = merged(T, [
      { g: new T.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), c: 0xf4f8fc, sx: 1.0, sy: 0.68, sz: 0.75, jit: 5, jitA: 0.03 }
    ]);
    LIB.log = merged(T, [
      { g: new T.CylinderGeometry(0.3, 0.3, 1, 9), c: 0x5a3e28, rz: Math.PI / 2, y: 0.3, jit: 6, jitA: 0.06 },
      { g: new T.BoxGeometry(1, 0.08, 0.36), c: 0xf2f6fb, y: 0.6 },
      { g: new T.CylinderGeometry(0.24, 0.24, 0.02, 9), c: 0xc79a62, rz: Math.PI / 2, x: 0.5, y: 0.3 },
      { g: new T.CylinderGeometry(0.24, 0.24, 0.02, 9), c: 0xc79a62, rz: Math.PI / 2, x: -0.5, y: 0.3 }
    ]);
    LIB.branch = merged(T, [
      { g: new T.CylinderGeometry(0.11, 0.15, 1, 7), c: 0x4a3322, rz: Math.PI / 2, y: 1.12 },
      { g: new T.ConeGeometry(0.34, 0.42, 6), c: 0x24452f, y: 0.98, x: -0.3, rx: Math.PI },
      { g: new T.ConeGeometry(0.34, 0.42, 6), c: 0x2a4c35, y: 0.98, x: 0.05, rx: Math.PI },
      { g: new T.ConeGeometry(0.34, 0.42, 6), c: 0x24452f, y: 0.98, x: 0.38, rx: Math.PI },
      { g: new T.BoxGeometry(1, 0.07, 0.26), c: 0xf2f6fb, y: 1.24 }
    ]);
    LIB.trunk = merged(T, [
      { g: new T.CylinderGeometry(0.3, 0.42, 7, 7), c: 0x4a3322, y: 3.5 },
      { g: new T.ConeGeometry(2.0, 3.6, 8), c: 0x22402f, y: 5.6 },
      { g: new T.ConeGeometry(1.4, 2.8, 8), c: 0x2c523b, y: 7.4 }
    ]);
    LIB.post = merged(T, [
      { g: new T.CylinderGeometry(0.07, 0.08, 1.8, 6), c: 0x7a5232, y: 0.9 },
      { g: new T.CylinderGeometry(0.085, 0.085, 0.3, 6), c: 0xb8402e, y: 1.65 }
    ]);
    LIB.stoneBeam = merged(T, [
      { g: new T.BoxGeometry(1, 0.55, 0.9), c: 0x8e8577, y: 1.12, jit: 7, jitA: 0.06 },
      { g: new T.BoxGeometry(1, 0.08, 0.7), c: 0xf2f6fb, y: 1.43 }
    ]);
    LIB.pillar = merged(T, [
      { g: new T.BoxGeometry(0.7, 2.6, 0.8), c: 0x857c6e, y: 1.3, jit: 8, jitA: 0.08 },
      { g: new T.BoxGeometry(0.75, 0.12, 0.85), c: 0xf2f6fb, y: 2.66 }
    ]);
    LIB.crystal = merged(T, [
      { g: new T.ConeGeometry(0.25, 1.4, 5), c: 0x9fe0ff, y: 0.7 },
      { g: new T.ConeGeometry(0.18, 1.0, 5), c: 0xc9f0ff, y: 0.5, x: 0.3, rz: -0.4 },
      { g: new T.ConeGeometry(0.15, 0.8, 5), c: 0x7fc8f5, y: 0.4, x: -0.25, rz: 0.5 }
    ]);
    LIB.icicleSmall = merged(T, [{ g: new T.ConeGeometry(0.16, 1.2, 5), c: 0xbfe6ff, rx: Math.PI, y: -0.6 }]);
    // (15-12 scenery) a tall slim fir heavy with snow
    LIB.fir = merged(T, [
      { g: new T.CylinderGeometry(0.14, 0.22, 1.4, 6), c: 0x45301f, y: 0.7 },
      { g: new T.ConeGeometry(1.15, 2.6, 7), c: 0x1d3a2c, y: 2.2, jit: 41, jitA: 0.06 },
      { g: new T.ConeGeometry(0.95, 2.3, 7), c: 0x21412f, y: 3.5, jit: 42, jitA: 0.06 },
      { g: new T.ConeGeometry(0.72, 2.0, 7), c: 0x254733, y: 4.7, jit: 43, jitA: 0.06 },
      { g: new T.ConeGeometry(0.46, 1.7, 7), c: 0x294c37, y: 5.9 },
      { g: new T.ConeGeometry(1.05, 0.7, 7), c: 0xf4f8fc, y: 2.75 },
      { g: new T.ConeGeometry(0.86, 0.6, 7), c: 0xf4f8fc, y: 3.95 },
      { g: new T.ConeGeometry(0.64, 0.55, 7), c: 0xf6f9fd, y: 5.1 },
      { g: new T.ConeGeometry(0.4, 0.7, 7), c: 0xf8fbfe, y: 6.5 }
    ]);
    // a bare birch: white bark with dark marks, a few thin branches
    LIB.birch = merged(T, [
      { g: new T.CylinderGeometry(0.09, 0.14, 5.2, 6), c: 0xe8e4da, y: 2.6, jit: 44, jitA: 0.05 },
      { g: new T.BoxGeometry(0.2, 0.06, 0.2), c: 0x2a2622, y: 1.3 }, { g: new T.BoxGeometry(0.2, 0.05, 0.2), c: 0x2a2622, y: 2.4, ry: 0.6 },
      { g: new T.BoxGeometry(0.18, 0.05, 0.18), c: 0x2a2622, y: 3.5, ry: 1.1 },
      { g: new T.CylinderGeometry(0.03, 0.05, 1.6, 4), c: 0xcfc9bd, y: 3.6, x: 0.45, rz: -0.9 },
      { g: new T.CylinderGeometry(0.03, 0.05, 1.4, 4), c: 0xcfc9bd, y: 4.2, x: -0.4, rz: 0.8 },
      { g: new T.CylinderGeometry(0.025, 0.04, 1.2, 4), c: 0xcfc9bd, y: 4.8, z: 0.35, rx: 0.8 },
      { g: new T.CylinderGeometry(0.02, 0.035, 1.0, 4), c: 0xcfc9bd, y: 3.0, z: -0.35, rx: -0.9 }
    ]);
    // a snow-buried bush, twigs poking out
    LIB.bush = merged(T, [
      { g: new T.SphereGeometry(0.7, 8, 5), c: 0xf2f6fb, sy: 0.55, jit: 45, jitA: 0.03 },
      { g: new T.SphereGeometry(0.5, 8, 5), c: 0xeef3f9, x: 0.6, y: 0.05, sy: 0.6 },
      { g: new T.CylinderGeometry(0.02, 0.03, 0.8, 4), c: 0x4a3322, x: -0.2, y: 0.5, rz: 0.4 },
      { g: new T.CylinderGeometry(0.02, 0.03, 0.7, 4), c: 0x4a3322, x: 0.3, y: 0.5, rz: -0.5 },
      { g: new T.CylinderGeometry(0.02, 0.03, 0.6, 4), c: 0x4a3322, x: 0.7, y: 0.4, rz: -0.2 }
    ]);
    LIB.stump = merged(T, [
      { g: new T.CylinderGeometry(0.42, 0.52, 0.6, 8), c: 0x5a3e28, y: 0.3, jit: 46, jitA: 0.06 },
      { g: new T.CylinderGeometry(0.46, 0.44, 0.18, 8), c: 0xf4f8fc, y: 0.66 }
    ]);
    // a stretch of split-rail fence (2.6 m long, along the run)
    LIB.fence = merged(T, [
      { g: new T.CylinderGeometry(0.07, 0.08, 1.3, 5), c: 0x6e4a2c, y: 0.65, z: -1.3 },
      { g: new T.CylinderGeometry(0.07, 0.08, 1.3, 5), c: 0x6e4a2c, y: 0.65, z: 1.3 },
      { g: new T.BoxGeometry(0.08, 0.1, 2.8), c: 0x7a5434, y: 0.55 },
      { g: new T.BoxGeometry(0.08, 0.1, 2.8), c: 0x7a5434, y: 1.0 },
      { g: new T.BoxGeometry(0.14, 0.07, 2.8), c: 0xf4f8fc, y: 1.08 },
      { g: new T.BoxGeometry(0.16, 0.05, 0.16), c: 0xf4f8fc, y: 1.32, z: -1.3 }, { g: new T.BoxGeometry(0.16, 0.05, 0.16), c: 0xf4f8fc, y: 1.32, z: 1.3 }
    ]);
    // a woodcutter's cabin: log walls, a deep snow roof, a stone chimney, a woodpile (its lit window is drawn apart, glowing)
    LIB.cabin = merged(T, [
      { g: new T.BoxGeometry(4.6, 2.4, 3.6), c: 0x6a4428, y: 1.2, jit: 47, jitA: 0.07 },
      { g: new T.CylinderGeometry(0.01, 3.4, 1.9, 4), c: 0xf4f8fc, y: 3.35, ry: Math.PI / 4, sx: 1.25, sz: 0.95 },
      { g: new T.BoxGeometry(0.7, 2.6, 0.7), c: 0x6e665a, y: 3.6, x: 1.4, jit: 48, jitA: 0.08 },
      { g: new T.BoxGeometry(0.8, 0.14, 0.8), c: 0xf4f8fc, y: 4.95, x: 1.4 },
      { g: new T.BoxGeometry(1.0, 1.8, 0.1), c: 0x3a2616, y: 0.9, z: 1.82, x: -1.2 },
      { g: new T.BoxGeometry(1.6, 0.8, 0.7), c: 0x7a5434, y: 0.4, x: 3.0, z: 0.6, jit: 49, jitA: 0.1 },
      { g: new T.BoxGeometry(1.7, 0.16, 0.8), c: 0xf4f8fc, y: 0.88, x: 3.0, z: 0.6 }
    ]);
    LIB.cabinWin = merged(T, [{ g: new T.BoxGeometry(0.9, 0.7, 0.1), c: 0xffc46a, y: 1.4, x: 0.9, z: 1.82 }]);
    // a red deer, still, watching the run (head turned to the track)
    LIB.deer = merged(T, [
      { g: new T.BoxGeometry(0.5, 0.55, 1.4), c: 0x6b4a33, y: 1.15, jit: 50, jitA: 0.05 },
      { g: new T.BoxGeometry(0.22, 0.7, 0.28), c: 0x6b4a33, y: 1.6, z: 0.62, rx: -0.4 },
      { g: new T.BoxGeometry(0.22, 0.24, 0.5), c: 0x5e4029, y: 1.98, z: 0.84 },
      { g: new T.CylinderGeometry(0.05, 0.06, 0.9, 4), c: 0x4a3322, y: 0.45, x: -0.17, z: 0.5 },
      { g: new T.CylinderGeometry(0.05, 0.06, 0.9, 4), c: 0x4a3322, y: 0.45, x: 0.17, z: 0.5 },
      { g: new T.CylinderGeometry(0.05, 0.06, 0.9, 4), c: 0x4a3322, y: 0.45, x: -0.17, z: -0.52 },
      { g: new T.CylinderGeometry(0.05, 0.06, 0.9, 4), c: 0x4a3322, y: 0.45, x: 0.17, z: -0.52 },
      { g: new T.CylinderGeometry(0.02, 0.03, 0.6, 4), c: 0xcbb38a, y: 2.35, x: -0.14, z: 0.74, rz: 0.4 },
      { g: new T.CylinderGeometry(0.02, 0.03, 0.6, 4), c: 0xcbb38a, y: 2.35, x: 0.14, z: 0.74, rz: -0.4 },
      { g: new T.CylinderGeometry(0.015, 0.02, 0.3, 4), c: 0xcbb38a, y: 2.5, x: -0.3, z: 0.8, rz: 1.1 },
      { g: new T.CylinderGeometry(0.015, 0.02, 0.3, 4), c: 0xcbb38a, y: 2.5, x: 0.3, z: 0.8, rz: -1.1 },
      { g: new T.BoxGeometry(0.16, 0.14, 0.1), c: 0xe8dcc8, y: 1.3, z: -0.72 }
    ]);
    // a lantern on a post (the flame drawn apart, glowing)
    LIB.lantern = merged(T, [
      { g: new T.CylinderGeometry(0.06, 0.08, 2.2, 5), c: 0x3a2a1c, y: 1.1 },
      { g: new T.BoxGeometry(0.5, 0.06, 0.06), c: 0x3a2a1c, y: 2.15, x: 0.22 },
      { g: new T.BoxGeometry(0.3, 0.06, 0.3), c: 0x2a2018, y: 2.05, x: 0.44 },
      { g: new T.ConeGeometry(0.24, 0.2, 4), c: 0xf4f8fc, y: 2.18, x: 0.44, ry: Math.PI / 4 },
      { g: new T.BoxGeometry(0.3, 0.05, 0.3), c: 0x2a2018, y: 1.66, x: 0.44 }
    ]);
    LIB.lanternGlow = merged(T, [{ g: new T.BoxGeometry(0.22, 0.36, 0.22), c: 0xffcf7a, y: 1.86, x: 0.44 }]);
    // the stump of an old watchtower on the far side of the chasm
    LIB.ruin = merged(T, [
      { g: new T.CylinderGeometry(2.4, 2.8, 7, 10), c: 0x8a8173, y: 3.5, jit: 51, jitA: 0.08 },
      { g: new T.BoxGeometry(1.2, 2.2, 1.2), c: 0x857c6e, y: 8.0, x: -1.5, jit: 52, jitA: 0.08 },
      { g: new T.BoxGeometry(1.2, 1.4, 1.2), c: 0x857c6e, y: 7.6, x: 1.4, z: 0.6 },
      { g: new T.BoxGeometry(1.0, 3.0, 1.0), c: 0x7c7466, y: 8.4, z: -1.6 },
      { g: new T.CylinderGeometry(2.5, 2.5, 0.25, 10), c: 0xf4f8fc, y: 7.05 },
      { g: new T.BoxGeometry(0.6, 1.2, 0.2), c: 0x23262e, y: 4.2, z: 2.6 },
      { g: new T.BoxGeometry(1.3, 0.16, 1.3), c: 0xf4f8fc, y: 9.2, x: -1.5 }
    ]);
    // a frozen waterfall hanging down a cliff (ice)
    LIB.icefall = merged(T, (function () {
      var parts = [];
      for (var i = 0; i < 7; i++) parts.push({ g: new T.ConeGeometry(0.5 + hash(i * 3) * 0.5, 10 + hash(i * 5) * 8, 6), c: i % 2 ? 0xc6ecff : 0x9fd6fa, x: -1.6 + i * 0.55, y: -(5 + hash(i * 5) * 4), rx: Math.PI, jit: 53 + i, jitA: 0.04 });
      parts.push({ g: new T.BoxGeometry(4.4, 1.2, 1.0), c: 0xd8f1ff, y: 0.2 });
      return parts;
    })());
    // a broken pine, snapped by the avalanche, its top lying in the snow
    LIB.snag = merged(T, [
      { g: new T.CylinderGeometry(0.2, 0.3, 2.6, 6), c: 0x4a3322, y: 1.3, rz: 0.12 },
      { g: new T.ConeGeometry(0.3, 0.5, 6), c: 0xc79a62, y: 2.7, rz: 0.12, rx: Math.PI },
      { g: new T.CylinderGeometry(0.06, 0.2, 4.4, 6), c: 0x4a3322, y: 0.3, x: 2.0, z: 0.5, rz: Math.PI / 2 - 0.1, ry: 0.4 },
      { g: new T.ConeGeometry(0.9, 2.4, 7), c: 0x22402f, y: 0.6, x: 3.4, z: 1.0, rz: Math.PI / 2 - 0.1, ry: 0.4 },
      { g: new T.SphereGeometry(0.9, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), c: 0xf4f8fc, x: 0.2, sy: 0.5 }
    ]);
    // a little mountain chapel with an open bell-cote (its window drawn apart, glowing)
    LIB.chapel = merged(T, [
      { g: new T.BoxGeometry(3.6, 3.0, 5.4), c: 0xcfc6b4, y: 1.5, jit: 60, jitA: 0.05 },
      { g: new T.CylinderGeometry(0.01, 3.0, 1.8, 4), c: 0xf4f8fc, y: 3.9, ry: Math.PI / 4, sx: 0.85, sz: 1.35 },
      { g: new T.BoxGeometry(1.2, 1.6, 1.2), c: 0xcfc6b4, y: 5.3, z: 2.2 },
      { g: new T.BoxGeometry(0.7, 0.9, 1.3), c: 0x2a2622, y: 5.35, z: 2.2 },
      { g: new T.CylinderGeometry(0.01, 0.95, 0.9, 4), c: 0xf4f8fc, y: 6.55, z: 2.2, ry: Math.PI / 4 },
      { g: new T.SphereGeometry(0.26, 8, 6), c: 0xc9a050, y: 5.3, z: 2.2 },
      { g: new T.BoxGeometry(1.1, 2.0, 0.1), c: 0x4a3322, y: 1.0, z: 2.72 }
    ]);
    LIB.chapelWin = merged(T, [{ g: new T.CylinderGeometry(0.35, 0.35, 0.1, 10), c: 0xffc46a, y: 2.4, z: 2.74, rx: Math.PI / 2 }]);
    // a spire of black rock in the blizzard
    LIB.spire = merged(T, [
      { g: new T.ConeGeometry(1.6, 9, 6), c: 0x4d5462, y: 4.5, jit: 61, jitA: 0.1 },
      { g: new T.ConeGeometry(1.0, 6, 5), c: 0x575e6c, y: 3, x: 1.4, z: 0.5, jit: 62, jitA: 0.1 },
      { g: new T.ConeGeometry(0.9, 1.2, 6), c: 0xf2f6fb, y: 6.6, sx: 0.8, sz: 0.8 },
      { g: new T.SphereGeometry(1.8, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), c: 0xf2f6fb, sy: 0.4 }
    ]);
    // a tall waymark pole with a rag of red cloth (the old shepherds' marks through the whiteout)
    LIB.waymark = merged(T, [
      { g: new T.CylinderGeometry(0.08, 0.1, 3.6, 5), c: 0x5a3e28, y: 1.8, rz: 0.06 },
      { g: new T.BoxGeometry(0.04, 0.4, 0.6), c: 0xb8402e, y: 3.2, z: 0.3 },
      { g: new T.BoxGeometry(0.16, 0.5, 0.16), c: 0xf4f8fc, y: 3.7 }
    ]);
    LIB.cairn = merged(T, [
      { g: new T.DodecahedronGeometry(0.55, 0), c: 0x6e7480, y: 0.35, sy: 0.6 },
      { g: new T.DodecahedronGeometry(0.4, 0), c: 0x7d838e, y: 0.82, sy: 0.6 },
      { g: new T.DodecahedronGeometry(0.28, 0), c: 0x6e7480, y: 1.16, sy: 0.65 },
      { g: new T.DodecahedronGeometry(0.22, 0), c: 0xf2f6fb, y: 1.38, sy: 0.45 }
    ]);
    var M4 = new T.Matrix4(), N3 = new T.Matrix3(), Q = new T.Quaternion(), E = new T.Euler(), S3 = new T.Vector3(), P3 = new T.Vector3();
    function place(kind, lib, x, y, D, ry, s, sy) {
      E.set(0, ry || 0, 0); Q.setFromEuler(E); P3.set(x, y, -D); S3.set(s || 1, (sy || 1) * (s || 1), s || 1);
      M4.compose(P3, Q, S3); N3.getNormalMatrix(M4);
      chunkOf(D, kind).geo(lib, M4, N3);
    }
    // bank height under (x, D) from the current profile (for scenery)
    function bankY(x, D) {
      var side = x < 0 ? 'L' : 'R', pr = profile(D, side, side === 'L' ? PL : PR), ax = Math.abs(x);
      if (ax <= pr[0][0]) return C.groundH(D);
      for (var i = 0; i < 6; i++) if (ax <= pr[i + 1][0] || i === 5) {
        var t = clamp((ax - pr[i][0]) / Math.max(0.01, pr[i + 1][0] - pr[i][0]), 0, 1);
        return C.groundH(D) + lerp(pr[i][1], pr[i + 1][1], t);
      }
      return C.groundH(D);
    }

    // ---------------------------------------------------------------- scenery per leg
    (function scenery() {
      var dens = low ? 0.5 : 1;
      for (var D = D_FROM + 4; D < D_TO; D += 4) {
        var lk = lookAt(D), leg = lk.a, g = inGap(D), r = hash(D * 1.31), r2 = hash(D * 2.17 + 4), r3 = hash(D * 0.73 + 9);
        if (g && g.wide) continue;
        var cave = leg === 2 && lk.t < 0.4;
        var voidL = edgeX(D, -1) > -3, voidR = edgeX(D, 1) < 3;
        if (cave) {
          if (r < 0.5 * dens) place('glow', LIB.crystal, (r2 < 0.5 ? -1 : 1) * (4.4 + r3 * 0.5), C.groundH(D) + 0.2, D, r * 6, 0.8 + r2);
          if (r2 < 0.6 * dens) place('ice', LIB.icicleSmall, (r3 - 0.5) * 6, C.groundH(D) + 8.1, D, 0, 0.7 + r, 1 + r3);
          continue;
        }
        // marker posts down the open slopes (speed cues), every 24 m
        if ((leg === 0 || leg === 4 || leg === 5) && Math.floor(D) % 24 < 4 && D > -C.RUNUP) {
          if (!voidL) place('base', LIB.post, -3.9, C.groundH(D), D, 0, 1);
          if (!voidR) place('base', LIB.post, 3.9, C.groundH(D), D, 0, 1);
        }
        // pines: thick in the forest, scattered elsewhere; never on a cliff side
        var pineP = leg === 1 ? 0.95 : leg === 4 ? 0.45 : leg === 3 ? 0.12 : 0.25;
        for (var k = 0; k < 3; k++) {
          var rk = hash(D * 3.7 + k * 13.1);
          if (rk > pineP * dens) continue;
          var side = hash(D * 5.3 + k) < 0.5 ? -1 : 1;
          if ((side < 0 && voidL) || (side > 0 && voidR) || (leg === 3 && side > 0)) continue;
          var near = leg === 1 ? 4.6 : 6;
          var x = side * (near + hash(D * 9.1 + k * 3) * (leg === 1 ? 22 : 30));
          var s = 0.8 + hash(D + k * 7) * 0.9;
          place('base', LIB.pine, x, bankY(x, D) - 0.2, D + hash(D * 4 + k) * 4, hash(D * 6 + k) * 6, s);
        }
        // rocks on the banks
        if (r3 < (leg === 3 ? 0.55 : 0.25) * dens) {
          var sd = r < 0.5 ? -1 : 1;
          if (!((sd < 0 && voidL) || (sd > 0 && voidR))) {
            var xr = sd * (4.2 + r2 * 14);
            place('base', LIB.rock, xr, bankY(xr, D) - 0.2, D, r * 6, 0.6 + r * 1.4);
          }
        }
        if (leg === 3 && r2 < 0.06) place('base', LIB.cairn, -4.4, C.groundH(D), D, r, 1);
      }
      // the far side of the chasm (the Chasm Pass look): a cliff face across the gorge to the right, and the gorge under the bridge
      var s4 = 0, e4 = -1;
      for (var si = 0; si < SEGS.length; si++) if (SEGS[si].look === 3) { s4 = SEGS[si].D; e4 = si + 1 < SEGS.length ? SEGS[si + 1].D : C.total; break; }
      for (var D2 = s4 - 20; D2 < e4 + 20; D2 += 6) {
        var y = C.groundH(D2), arr = chunkOf(D2, 'base');
        col.setHex(0x5d6676); colB.setHex(0x8a93a3);
        var w = hash(D2) * 4;
        arr.quad([40 + w, y - 90, -D2], [40 + w, y - 90, -(D2 + 6)], [36 + w, y + 14 + w * 2, -(D2 + 6)], [36 + w, y + 14 + w * 2, -D2], col, colB);
      }
    })();

    // the stone bridge (planks of kind 'stone'): a narrow deck in the middle lane, low curbs, two tiers of ashlar arches
    var bridgeArr = null;
    C.legs.forEach(function (leg, li) {
      leg.planks.forEach(function (pk) {
        var s = C.legStart(li), D0 = s + pk.z0, D1 = s + pk.z1, x = LANES[pk.lane];
        var stone = new T.Color(0x9a8f80), dark = new T.Color(0x6c6458), snowC = new T.Color(0xf2f6fb);
        var n = Math.ceil((D1 - D0) / 2);
        for (var k = 0; k < n; k++) {
          var d0 = D0 + (D1 - D0) * k / n, d1 = D0 + (D1 - D0) * (k + 1) / n;
          var y0 = C.surface(d0 + 0.01, pk.lane, SFa).h, y1 = C.surface(Math.min(D1 - 0.01, d1), pk.lane, SFb).h;
          var arr = chunkOf(d0, 'base');
          // the deck top (snow-dusted), the sides (stone courses)
          col.copy(snowC).multiplyScalar(0.96 + hash(k) * 0.04);
          arr.quad([x - 1.25, y0, -d0], [x + 1.25, y0, -d0], [x + 1.25, y1, -d1], [x - 1.25, y1, -d1], col);
          col.copy(k % 2 ? stone : dark);
          arr.quad([x - 1.25, y0 - 1.4, -d0], [x - 1.25, y0, -d0], [x - 1.25, y1, -d1], [x - 1.25, y1 - 1.4, -d1], col);
          arr.quad([x + 1.25, y0 - 1.4, -d0], [x + 1.25, y1 - 1.4, -d1], [x + 1.25, y1, -d1], [x + 1.25, y0, -d0], col);
          // curb stones every other block
          if (k % 2 === 0) { place('base', LIB.stoneBeam, x - 1.35, y0 - 0.95, d0 + 1, 0, 1, 0.5); place('base', LIB.stoneBeam, x + 1.35, y0 - 0.95, d0 + 1, 0, 1, 0.5); }
        }
        // two tiers of arches under it: piers every 13 m, arch rings (half tori) between
        var pierN = Math.max(2, Math.round((D1 - D0) / 13));
        var ring = new T.TorusGeometry(1, 0.42, 5, 10, Math.PI);
        var ringG = merged(T, [{ g: ring, c: 0x8e8577, jit: 11, jitA: 0.08 }]);
        var pierG = merged(T, [{ g: new T.BoxGeometry(2.4, 1, 2.2), c: 0x8a8173, jit: 12, jitA: 0.07 }]);
        for (var q = 0; q <= pierN; q++) {
          var dq = D0 + (D1 - D0) * q / pierN, yq = C.surface(clamp(dq, D0 + 0.01, D1 - 0.01), pk.lane, SFa).h;
          E.set(0, 0, 0); Q.setFromEuler(E);
          P3.set(x, yq - 1.4 - 22, -dq); S3.set(1, 44, 1); M4.compose(P3, Q, S3); N3.getNormalMatrix(M4); chunkOf(dq, 'base').geo(pierG, M4, N3);
          if (q < pierN) {
            var dm = dq + (D1 - D0) / pierN / 2, span = (D1 - D0) / pierN / 2 - 1.1;
            [0, 1].forEach(function (tier) {
              E.set(0, Math.PI / 2, 0); Q.setFromEuler(E);
              P3.set(x, yq - 1.4 - (tier ? 12 : 0) - 0.2, -dm); S3.set(span, span * 0.8, 1.2);
              M4.compose(P3, Q, S3); N3.getNormalMatrix(M4); chunkOf(dm, 'base').geo(ringG, M4, N3);
            });
          }
        }
        bridgeArr = { D0: D0, D1: D1 };
      });
    });

    // (15-12 scenery) a second pass of scenery, one character per look: birches and fences under the dome, a deep fir
    // forest with a woodcutter's cabin and deer, ice falls in the overhang, a ruined watchtower and frozen falls across the
    // chasm, snapped pines and a chapel in the avalanche, black spires and waymarks in the whiteout, lanterns down to the hut
    (function sceneryMore() {
      var dens = low ? 0.5 : 1, cabin = 0, deer = 0, chapel = 0, ruin = 0, lastLamp = -99, lampSide = 1, lastMark = -99;
      var lookStart = {};
      SEGS.forEach(function (q) { if (lookStart[q.look] == null) lookStart[q.look] = q.D; });
      function bank(x, D) { return bankY(x, D) - 0.15; }
      for (var D = D_FROM + 2; D < D_TO; D += 3) {
        var lk = lookAt(D), L = lk.a, g = inGap(D);
        if (g && g.wide) continue;
        var voidL = edgeX(D, -1) > -3, voidR = edgeX(D, 1) < 3;
        var r = hash(D * 7.13 + 1), r2 = hash(D * 3.91 + 5), r3 = hash(D * 1.77 + 11), r4 = hash(D * 5.37 + 17);
        var sd = r2 < 0.5 ? -1 : 1, ok = !((sd < 0 && voidL) || (sd > 0 && voidR)), x;
        if (L === 0) {
          if (ok && r < 0.2 * dens) { x = sd * (7 + r3 * 22); place('base', LIB.birch, x, bank(x, D), D, r4 * 6, 0.8 + r * 1.6); }
          if (ok && r3 < 0.22 * dens) { x = sd * (5.4 + r4 * 9); place('base', LIB.bush, x, bank(x, D), D, r * 6, 0.7 + r2 * 0.8); }
          if (!voidL && D < (lookStart[1] || 200) - 20 && D > -C.RUNUP - 20) place('base', LIB.fence, -5.6, bank(-5.6, D), D, (r - 0.5) * 0.08, 1, 0.9 + r4 * 0.2);
        } else if (L === 1) {
          if (ok && r < 0.62 * dens) { x = sd * (5.2 + r3 * 24); place('base', LIB.fir, x, bank(x, D), D, r4 * 6, 0.8 + r * 0.8); }
          var sd2 = -sd, ok2 = !((sd2 < 0 && voidL) || (sd2 > 0 && voidR));
          if (ok2 && r4 < 0.28 * dens) { x = sd2 * (6 + r * 18); place('base', LIB.fir, x, bank(x, D), D + 1.5, r3 * 6, 0.9 + r2 * 0.7); }
          if (ok && r3 < 0.1 * dens) { x = sd * (8 + r * 14); place('base', LIB.birch, x, bank(x, D), D, r * 6, 0.9 + r4); }
          if (ok && r4 > 0.86) { x = sd * (5.3 + r * 4); place('base', LIB.stump, x, bank(x, D), D, r * 6, 0.8 + r3 * 0.6); }
          if (ok && r2 > 0.8) { x = sd * (5.4 + r3 * 6); place('base', LIB.bush, x, bank(x, D), D, r * 6, 0.7 + r4 * 0.6); }
          if (!cabin && !voidR && D > (lookStart[1] || 0) + 110) {
            cabin = 1; place('base', LIB.cabin, 17, bank(17, D) + 0.1, D, -Math.PI / 2, 1); place('glow', LIB.cabinWin, 17, bank(17, D) + 0.1, D, -Math.PI / 2, 1);
            place('base', LIB.fence, 13.5, bank(13.5, D - 4), D - 4, 0, 1); place('base', LIB.fence, 13.5, bank(13.5, D + 4), D + 4, 0, 1);
          }
          if (deer < 2 && D > (lookStart[1] || 0) + (deer ? 260 : 40) && r < 0.5) {
            var dx = deer ? 12.5 : -11.5;
            if (!((dx < 0 && voidL) || (dx > 0 && voidR))) {
              deer++;
              place('base', LIB.deer, dx, bank(dx, D), D, dx < 0 ? Math.PI / 2 - 0.5 : -Math.PI / 2 + 0.5, 1);
              place('base', LIB.deer, dx + (dx < 0 ? -2.2 : 2.4), bank(dx + (dx < 0 ? -2.2 : 2.4), D + 2.5), D + 2.5, dx < 0 ? 0.9 : -0.9, 0.85);
            }
          }
        } else if (L === 2) {
          if (r < 0.14 * dens) place('ice', LIB.icefall, sd * 4.7, C.groundH(D) + 8.2, D, Math.PI / 2, 0.32 + r3 * 0.1);
        } else if (L === 3) {
          if (!ruin && D > (lookStart[3] || 0) + 70) { ruin = 1; place('base', LIB.ruin, 47, C.groundH(D) + 15, D + 30, 0.4, 1.3); }
          if (r < 0.07) place('ice', LIB.icefall, 36.6 + r3, C.groundH(D) + 14, D, Math.PI / 2, 1.4 + r4 * 0.8);
          if (!voidL && r3 < 0.16 * dens) { x = -(5.2 + r * 10); place('base', LIB.rock, x, bank(x, D), D, r4 * 6, 0.5 + r2); }
        } else if (L === 4) {
          if (ok && r < 0.16 * dens) { x = sd * (6 + r3 * 16); place('base', LIB.snag, x, bank(x, D), D, r4 * 6, 0.8 + r2 * 0.5); }
          if (ok && r3 < 0.1 * dens) { x = sd * (6 + r4 * 10); place('base', LIB.bush, x, bank(x, D), D, r * 6, 0.8 + r2 * 0.6); }
          if (!chapel && !voidL && D > (lookStart[4] || 0) + 150) {
            chapel = 1; place('base', LIB.chapel, -17, bank(-17, D), D, Math.PI / 2 + 0.25, 1.1); place('glow', LIB.chapelWin, -17, bank(-17, D), D, Math.PI / 2 + 0.25, 1.1);
          }
        } else if (L === 5) {
          if (ok && r < 0.1 * dens) { x = sd * (11 + r3 * 20); place('base', LIB.spire, x, bank(x, D) - 0.4, D, r4 * 6, 0.8 + r2 * 0.9); }
          if (D - lastMark > 21) { lastMark = D; var mx = (Math.floor(D / 21) % 2 ? 1 : -1) * 6.4; if (!((mx < 0 && voidL) || (mx > 0 && voidR))) place('base', LIB.waymark, mx, bank(mx, D), D, r * 6, 1); }
        } else if (L === 6) {
          if (ok && r < 0.3 * dens) { x = sd * (7 + r3 * 20); place('base', LIB.fir, x, bank(x, D), D, r4 * 6, 0.8 + r * 0.7); }
          if (D - lastLamp > 15) {
            lastLamp = D; lampSide = -lampSide; var lx = lampSide * 4.7;
            if (!((lx < 0 && voidL) || (lx > 0 && voidR))) {
              place('base', LIB.lantern, lx, bank(lx, D), D, lx < 0 ? 0 : Math.PI, 1);
              place('glow', LIB.lanternGlow, lx, bank(lx, D), D, lx < 0 ? 0 : Math.PI, 1);
            }
          }
        }
      }
      // two lanterns at each end of the stone bridge, on the banks beside the road
      C.legs.forEach(function (leg, li) {
        leg.planks.forEach(function (pk) {
          var s0 = C.legStart(li);
          [s0 + pk.z0 - 3, s0 + pk.z1 + 3].forEach(function (Db) {
            [-3.95, 3.95].forEach(function (lx) {
              if ((lx < 0 && edgeX(Db, -1) > -3) || (lx > 0 && edgeX(Db, 1) < 3)) return;
              place('base', LIB.lantern, lx, C.groundH(Db), Db, lx < 0 ? 0 : Math.PI, 1);
              place('glow', LIB.lanternGlow, lx, C.groundH(Db), Db, lx < 0 ? 0 : Math.PI, 1);
            });
          });
        });
      });
    })();

    // kickers (snow ramps): a wedge across the lanes it covers
    C.kickerList().forEach(function (k) {
      var lanes = k.lanes.slice().sort(), xa = LANES[lanes[0]] - 1.1, xb = LANES[lanes[lanes.length - 1]] + 1.1;
      var n = 6, arr = chunkOf(k.D0, 'base');
      for (var i = 0; i < n; i++) {
        var d0 = k.D0 + k.len * i / n, d1 = k.D0 + k.len * (i + 1) / n;
        var y0 = C.surface(d0 + 0.001, lanes[0], SFa).h, y1 = C.surface(Math.min(k.D - 0.001, d1), lanes[0], SFb).h;
        var g0 = C.groundH(d0), g1 = C.groundH(d1);
        col.setHex(0xf6f9fd); colB.setHex(0xdde7f2);
        arr.quad([xa, y0 + 0.02, -d0], [xb, y0 + 0.02, -d0], [xb, y1 + 0.02, -d1], [xa, y1 + 0.02, -d1], i % 2 ? col : colB);
        col.setHex(0xc9d6e6);
        arr.quad([xa, g0 - 0.05, -d0], [xa, y0, -d0], [xa, y1, -d1], [xa, g1 - 0.05, -d1], col);
        arr.quad([xb, g0 - 0.05, -d0], [xb, g1 - 0.05, -d1], [xb, y1, -d1], [xb, y0, -d0], col);
      }
      // the lip face, and two little flag posts
      var yl = C.surface(k.D - 0.001, lanes[0], SFa).h, gl = C.groundH(k.D + 0.01);
      col.setHex(0xaebfd4);
      arr.quad([xa, gl - 1, -k.D], [xb, gl - 1, -k.D], [xb, yl, -k.D], [xa, yl, -k.D], col);
      place('base', LIB.post, xa - 0.25, yl - 0.3, k.D, 0, 1);
      place('base', LIB.post, xb + 0.25, yl - 0.3, k.D, 0, 1);
    });

    var chimney = new T.Object3D();
    // the observatory dome above the start and the old shed; the shepherds' hut and the great boulder at the end
    (function setPieces() {
      var y0 = C.groundH(-C.RUNUP - 30);
      var dome = merged(T, [
        { g: new T.CylinderGeometry(8, 8.5, 6, 24), c: 0xd8d2c4, y: 3, jit: 21, jitA: 0.04 },
        { g: new T.SphereGeometry(8.2, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), c: 0xb98a4a, y: 6, jit: 22, jitA: 0.05 },
        { g: new T.BoxGeometry(1.6, 6, 8.4), c: 0x2a2f3a, y: 10.5, rx: 0 },
        { g: new T.CylinderGeometry(8.6, 8.6, 0.4, 24), c: 0x8a6a3a, y: 6 },
        { g: new T.BoxGeometry(2.4, 3.6, 0.4), c: 0x4a3322, y: 1.8, z: 8.4 },
        { g: new T.SphereGeometry(8.4, 24, 6, 0, Math.PI * 2, 0, 0.5), c: 0xf4f7fb, y: 6.2 }
      ]);
      place('base', dome, 0, y0 - 0.5, -C.RUNUP - 34, Math.PI, 1);
      var shed = merged(T, [
        { g: new T.BoxGeometry(3.2, 2.4, 3), c: 0x6e4a2c, y: 1.2, jit: 23, jitA: 0.06 },
        { g: new T.ConeGeometry(2.7, 1.5, 4), c: 0xf2f6fb, y: 3.15, ry: Math.PI / 4, sx: 1.2 }
      ]);
      place('base', shed, -7, bankY(-7, -C.RUNUP - 10), -C.RUNUP - 10, 0.3, 1);
      var hutD = C.total + C.END_PAD - 4, yh = C.groundH(hutD);
      var hut = merged(T, [
        { g: new T.BoxGeometry(6, 1.2, 5), c: 0x7c7466, y: 0.6, jit: 24, jitA: 0.07 },
        { g: new T.BoxGeometry(5.6, 2.2, 4.6), c: 0x6a4428, y: 2.3, jit: 25, jitA: 0.06 },
        { g: new T.CylinderGeometry(0.01, 4.4, 2.4, 4), c: 0xf4f7fb, y: 4.6, ry: Math.PI / 4, sz: 0.85 },
        { g: new T.BoxGeometry(0.7, 1.8, 0.7), c: 0x6e665a, y: 5.2, x: 1.6 },
        { g: new T.BoxGeometry(1.2, 2, 0.12), c: 0x3a2616, y: 1.6, z: 2.36 }
      ]);
      place('base', hut, 0, yh, hutD + 4, 0, 1);
      var win = merged(T, [{ g: new T.BoxGeometry(0.9, 0.7, 0.1), c: 0xffc46a, y: 2.4, x: -1.6, z: 2.34 }]);
      place('glow', win, 0, yh, hutD + 4, 0, 1);
      var boulder = merged(T, [
        { g: new T.DodecahedronGeometry(4, 1), c: 0x6a7180, sy: 0.85, jit: 26, jitA: 0.1 },
        { g: new T.DodecahedronGeometry(3.3, 1), c: 0xf2f6fb, y: 1.9, sy: 0.4 }
      ]);
      place('base', boulder, -8.5, yh - 0.8, hutD - 6, 0.6, 1);
      chimney.position.set(1.6, yh + 6.3, -(hutD + 4));
    })();

    // the gates at the end of each leg: two poles, a rope of pennants (one gate per leg finish)
    var gates = [];
    (function buildGates() {
      var pen = merged(T, [
        { g: new T.CylinderGeometry(0.09, 0.11, 4.2, 6), c: 0x6e4a2c, x: -3.6, y: 2.1 },
        { g: new T.CylinderGeometry(0.09, 0.11, 4.2, 6), c: 0x6e4a2c, x: 3.6, y: 2.1 },
        { g: new T.BoxGeometry(7.2, 0.04, 0.04), c: 0x3a2616, y: 4.0 },
        { g: new T.ConeGeometry(0.22, 0.5, 3), c: 0xd8b46a, x: -2.4, y: 3.7, rx: Math.PI },
        { g: new T.ConeGeometry(0.22, 0.5, 3), c: 0x2a4a8a, x: -1.2, y: 3.7, rx: Math.PI },
        { g: new T.ConeGeometry(0.22, 0.5, 3), c: 0xd8b46a, x: 0, y: 3.7, rx: Math.PI },
        { g: new T.ConeGeometry(0.22, 0.5, 3), c: 0x2a4a8a, x: 1.2, y: 3.7, rx: Math.PI },
        { g: new T.ConeGeometry(0.22, 0.5, 3), c: 0xd8b46a, x: 2.4, y: 3.7, rx: Math.PI }
      ]);
      for (var i = 0; i < NL - 1; i++) {
        var D = C.legEnd(i) + 4, y = C.groundH(D);
        place('base', pen, 0, y, D, 0, 1);
        gates.push({ D: D, y: y, z: -D, leg: i });
      }
    })();

    // build the chunk meshes
    var chunkList = [];
    Object.keys(chunks).forEach(function (k) {
      var c = chunks[k], g;
      ['base', 'ice', 'glow'].forEach(function (kind) {
        var A = c[kind];
        if (!A.p.length) return;
        g = A.build(T);
        var m = new T.Mesh(g, kind === 'base' ? mBase : kind === 'ice' ? mIce : mGlow);
        m.receiveShadow = !low && kind !== 'glow';
        m.matrixAutoUpdate = false;
        m.userData.ci = c.ci;
        root.add(m);
        chunkList.push(m);
      });
      c.base = c.ice = c.glow = null;
    });

    // ---------------------------------------------------------------- obstacles (shared geometry, one mesh each)
    var GEO = {
      rock: LIB.rock, boulder: LIB.rock, drift: LIB.drift, log: LIB.log, branch: LIB.branch, pine: LIB.pine,
      iceBlock: merged(T, [{ g: new T.BoxGeometry(1, 1, 1), c: 0x9fd2f2, y: 0.5, jit: 31, jitA: 0.05 }, { g: new T.BoxGeometry(1.02, 0.08, 1.02), c: 0xf2f8fd, y: 1.02 }]),
      tumbler: merged(T, [{ g: new T.IcosahedronGeometry(0.62, 1), c: 0xf2f6fb, jit: 32, jitA: 0.06 }, { g: new T.BoxGeometry(0.2, 1.3, 0.2), c: 0x5a3e28, rz: 0.7 }]),
      curtain: merged(T, (function () {
        // the frozen fall it hangs from runs on up into the cave roof (it does not float in the air)
        var parts = [{ g: new T.BoxGeometry(1, 0.6, 0.5), c: 0xbfe6ff, y: 4.1 }, { g: new T.BoxGeometry(0.92, 5.2, 0.34), c: 0xaedcf8, y: 6.9, jit: 35, jitA: 0.05 }];
        for (var i = 0; i < 9; i++) parts.push({ g: new T.ConeGeometry(0.11 + hash(i) * 0.06, 3.2 - hash(i + 3) * 0.6, 5), c: i % 2 ? 0xc6ecff : 0x9fd6fa, x: -0.45 + i * 0.11, y: 4.1 - (3.2 - hash(i + 3) * 0.6) / 2, rx: Math.PI });
        return parts;
      })()),
      arch: LIB.stoneBeam,
      icicle: merged(T, [{ g: new T.ConeGeometry(0.42, 3.0, 6), c: 0xbfe6ff, rx: Math.PI, y: 1.5, jit: 33, jitA: 0.05 }, { g: new T.ConeGeometry(0.2, 1.4, 5), c: 0xe2f5ff, rx: Math.PI, y: 1.9, x: 0.28 }]),
      iceWall: merged(T, [{ g: new T.BoxGeometry(1, 1, 1), c: 0x8fc6ee, y: 0.5, jit: 34, jitA: 0.06 }]),
      // (15-12) a fork's ridge: a spine of dark rock with snow along its top (unit box, scaled to its width, height and length)
      ridge: merged(T, [{ g: new T.BoxGeometry(1, 0.86, 1, 1, 1, 6), c: 0x59606c, y: 0.43, jit: 35, jitA: 0.08 }, { g: new T.BoxGeometry(1.15, 0.16, 1.0), c: 0xf2f6fb, y: 0.92 }])
    };
    var TUMBLE_S = 0.8;   // the rolling snowball's size (radius 0.62 × this)
    var shadowTex = softTexture(T, 'rgba(8,20,40,0.85)', 'rgba(8,20,40,0)');
    var shadowGeo = new T.PlaneGeometry(1, 1);
    shadowGeo.rotateX(-Math.PI / 2);
    var obstacles = C.obstacleList().map(function (o) {
      var xa = o.x != null ? o.x - o.width / 2 : LANES[o.lanes[0]] - o.width / 2, xb = o.x != null ? o.x + o.width / 2 : LANES[o.lanes[o.lanes.length - 1]] + o.width / 2, w = xb - xa;
      var ice = o.kind === 'iceBlock' || o.kind === 'curtain' || o.kind === 'icicle' || o.kind === 'iceWall';
      var m = new T.Mesh(GEO[o.kind] || LIB.rock, ice ? mIce : mBase);
      m.castShadow = !low && o.kind !== 'curtain';
      m.receiveShadow = false;
      var h = o.h, cx = (xa + xb) / 2, zc = -(o.D + o.depth / 2);
      var extra = null;
      switch (o.kind) {
        case 'rock': m.scale.set(w * 0.52, 1.25, o.depth * 0.6); m.position.set(cx, h + 0.55, zc); m.rotation.y = hash(o.D) * 6; break;
        case 'boulder': m.scale.set(w * 0.55, 1.6, o.depth * 0.55); m.position.set(cx, h + 0.8, zc); m.rotation.y = hash(o.D) * 6; break;
        case 'drift': m.scale.set(w * 0.52, 1, o.depth * 0.55); m.position.set(cx, h, zc); break;
        case 'log': m.scale.set(w, 1, 1); m.position.set(cx, h, zc); m.rotation.y = (hash(o.D) - 0.5) * 0.15; break;
        case 'branch': {
          // (12-12 audit) the trunk stands off the track (never in a lane the sled rides through) and the branch reaches
          // from it to the far edge of what it blocks, not past it: the needles hang only over the lanes that duck.
          // A branch over the middle lane alone grows from the pine (or rock) beside it, which is its trunk.
          var left = o.lanes[0] === 0 ? true : o.lanes[o.lanes.length - 1] === 2 ? false : null, tx;
          if (left === null) {
            var nb = C.obstacleList().filter(function (q) { return q.cls === 'full' && Math.abs(q.D - o.D) < 1.6 && (q.lane === 0 || q.lane === 2); });
            left = !nb.length || nb.some(function (q) { return q.lane === 0; });
            tx = nb.length ? LANES[left ? 0 : 2] : (left ? -4.3 : 4.3);
            if (!nb.length) { extra = new T.Mesh(LIB.trunk, mBase); extra.position.set(tx, h, zc); extra.castShadow = !low; }
          } else {
            tx = left ? xa - 0.9 : xb + 0.9;
            extra = new T.Mesh(LIB.trunk, mBase); extra.position.set(tx, h, zc); extra.castShadow = !low;
          }
          // LIB.branch: the stick spans x -0.5..0.5, the needles -0.64..0.72 (unit scale)
          var bs = left ? (xb + 0.15 - tx) / 1.22 : (tx - (xa - 0.15)) / 1.14;
          m.scale.set(bs, 1, 1); m.position.set(left ? xb + 0.15 - 0.72 * bs : xa - 0.15 + 0.64 * bs, h, zc);
          break;
        }
        // (12-12 audit) a little slimmer: its lowest boughs stay out of the next lane
        case 'pine': m.scale.set(0.8, 1.05, 0.8); m.position.set(cx, h, zc); m.rotation.y = hash(o.D) * 6; break;
        case 'iceBlock': m.scale.set(w * 0.95, 0.68, o.depth); m.position.set(cx, h, zc); break;
        case 'iceWall': m.scale.set(w, 4.2, o.depth); m.position.set(cx, h, zc); break;
        case 'ridge': m.scale.set(w, o.y1 - o.y0, o.depth * 1.02); m.position.set(cx, o.y0, zc); break;
        // (12-12 audit) the icicle tips come down to where the curtain hits (0.78 m: a seated rider cannot pass under them)
        case 'curtain': m.scale.set(w + 0.4, 1, 1); m.position.set(cx, h - 0.46, zc); break;
        // (12-12 audit) the beam's underside at 0.78 m, where it hits (a ducked rider passes cleanly under it)
        case 'arch': m.scale.set(w + 0.8, 1, 1.2); m.position.set(cx, h - 0.06, zc);
          extra = new T.Group();
          var p1 = new T.Mesh(LIB.pillar, mBase), p2 = new T.Mesh(LIB.pillar, mBase);
          p1.position.set(xa - 0.5, h, zc); p2.position.set(xb + 0.5, h, zc); extra.add(p1, p2); break;
        case 'icicle': m.position.set(cx, h, zc); break;
        // (12-12 audit) the snowball drawn as tall as it hits (0.95 m): a hop that clears it visibly clears it
        case 'tumbler': m.scale.setScalar(TUMBLE_S); m.position.set(cx, h + 0.62 * TUMBLE_S, zc); break;
        default: m.position.set(cx, h + 0.5, zc);
      }
      m.visible = false;
      root.add(m);
      if (extra) { extra.visible = false; root.add(extra); }
      var shadow = null;
      if (o.kind === 'icicle') {
        shadow = new T.Mesh(shadowGeo, new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0 }));
        shadow.position.set(cx, h + 0.04, zc); shadow.scale.set(1.6, 1, 1.6); shadow.visible = false; shadow.renderOrder = 2;
        root.add(shadow);
      }
      var ob = {
        id: o.id, kind: o.kind, lane: o.lane, lanes: o.lanes, x0: xa, x1: xb, y0: o.y0, y1: o.y1, z0: -(o.D + o.depth), z1: -o.D,
        moving: o.moving, speed: o.speed, mesh: m, extra: extra, shadow: shadow, D: o.D, leg: o.leg, fallen: false, cracked: false,
        baseY: m.position.y, depth: o.depth, duel: !!o.duel, slot: o.slot, fork: o.fork, hk: o.hk, hidden: !!o.duel || o.fork != null, rise: null,
        update: function (dt) {
          if (!o.moving) return;
          ob.z0 += o.speed * dt; ob.z1 += o.speed * dt;
          var Dn = -ob.z1, g = C.deckH(Dn, o.lane);
          ob.y0 = g; ob.y1 = g + (o.y1 - o.y0);
          m.position.z = (ob.z0 + ob.z1) / 2; m.position.y = g + 0.62 * TUMBLE_S;
          m.rotation.x -= dt * o.speed / (0.62 * TUMBLE_S);
          ob.rolling = true;
        },
        reset: function () {
          ob.z0 = -(o.D + o.depth); ob.z1 = -o.D; ob.y0 = o.y0; ob.y1 = o.y1;
          m.position.z = zc; m.position.y = ob.baseY; m.rotation.x = 0;
          ob.fallen = false; ob.cracked = false; ob.rolling = false;
          ob.rise = null; if (ob.duel || ob.fork != null) ob.hidden = true;
        }
      };
      return ob;
    });

    // ---------------------------------------------------------------- coins (one instanced mesh, refilled each frame)
    var coinList = C.coinList();
    var coinGeo = new T.CylinderGeometry(0.28, 0.28, 0.07, 16);
    coinGeo.rotateX(Math.PI / 2);
    var coinMat = new T.MeshStandardMaterial({ color: 0xffc94a, metalness: 0.45, roughness: 0.32, emissive: 0x8a5a10, emissiveIntensity: 0.7 });
    var COINS_MAX = 90;
    var coinMesh = new T.InstancedMesh(coinGeo, coinMat, COINS_MAX);
    coinMesh.frustumCulled = false;
    coinMesh.count = 0;
    root.add(coinMesh);
    var coins = coinList.map(function (c) {
      var co = { id: c.id, lane: c.lane, z: -c.D, y: c.y, leg: c.leg, D: c.D, taken: false, takenT: 0,
        take: function () { co.taken = true; co.takenT = 0.0001; },
        reset: function () { co.taken = false; co.takenT = 0; } };
      return co;
    });
    var coinsSorted = coins.slice().sort(function (a, b) { return a.D - b.D; });
    var coinDummy = new T.Object3D();

    // ---------------------------------------------------------------- the lost sled-bells
    var bellGeo = merged(T, [
      { g: new T.SphereGeometry(0.3, 16, 12), c: 0xe8eef6 },
      { g: new T.TorusGeometry(0.31, 0.04, 6, 18), c: 0xd8b46a, rx: Math.PI / 2 },
      { g: new T.TorusGeometry(0.09, 0.03, 6, 12), c: 0xd8b46a, y: 0.34 },
      { g: new T.BoxGeometry(0.06, 0.16, 0.34), c: 0x1a1d24, y: -0.2 }
    ]);
    var bellMat = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.4, roughness: 0.3, emissive: 0x4a6080, emissiveIntensity: 0.7 });
    var haloTex = softTexture(T, 'rgba(230,240,255,0.95)', 'rgba(160,200,255,0)');
    var sparks = C.sparkList().map(function (s) {
      var g = new T.Group();
      var m = new T.Mesh(bellGeo, bellMat); m.castShadow = !low;
      var halo = new T.Sprite(new T.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.8 }));
      halo.scale.set(1.9, 1.9, 1);
      g.add(halo); g.add(m);
      g.position.set(LANES[s.lane], s.y, -s.D);
      g.visible = false;
      root.add(g);
      var sp = { id: s.id, D: s.D, leg: s.leg, mesh: m, group: g, halo: halo, taken: false,
        take: function () { sp.taken = true; g.visible = false; }, reset: function () { sp.taken = false; } };
      return sp;
    });
    // a beam of light rising from each bell (seen from far)
    var beamGeo = new T.CylinderGeometry(0.12, 0.5, 18, 8, 1, true);
    beamGeo.translate(0, 9, 0);
    var beamMat = new T.MeshBasicMaterial({ color: 0xcfe2ff, transparent: true, opacity: 0.09, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
    sparks.forEach(function (sp) { var b = new T.Mesh(beamGeo, beamMat); b.position.y = -0.2; sp.group.add(b); });

    // ---------------------------------------------------------------- particles (one soft pool, one additive pool)
    function Pool(n, additive) {
      var g = new T.BufferGeometry();
      this.n = n; this.pos = new Float32Array(n * 3); this.colA = new Float32Array(n * 4); this.size = new Float32Array(n);
      this.vel = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n); this.base = new Float32Array(n * 4);
      this.grav = new Float32Array(n); this.drag = new Float32Array(n); this.s0 = new Float32Array(n); this.s1 = new Float32Array(n);
      this.next = 0;
      g.setAttribute('position', new T.BufferAttribute(this.pos, 3).setUsage(T.DynamicDrawUsage));
      g.setAttribute('aColor', new T.BufferAttribute(this.colA, 4).setUsage(T.DynamicDrawUsage));
      g.setAttribute('aSize', new T.BufferAttribute(this.size, 1).setUsage(T.DynamicDrawUsage));
      this.u = { uScale: { value: 400 } };
      var mat = new T.ShaderMaterial({
        uniforms: this.u, transparent: true, depthWrite: false, blending: additive ? T.AdditiveBlending : T.NormalBlending,
        vertexShader: 'attribute vec4 aColor; attribute float aSize; uniform float uScale; varying vec4 vC; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vC = vec4(aColor.rgb, aColor.a * smoothstep(1.2, 4.5, -mv.z)); gl_PointSize = aSize * uScale / max(0.2, -mv.z); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'varying vec4 vC; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.08, length(d)) * vC.a; if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb, a);\n#include <encodings_fragment>\n}'
      });
      this.points = new T.Points(g, mat);
      this.points.frustumCulled = false;
      this.g = g;
      root.add(this.points);
    }
    Pool.prototype.emit = function (x, y, z, vx, vy, vz, life, size0, size1, c, a, grav, drag) {
      var i = this.next; this.next = (this.next + 1) % this.n;
      this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z;
      this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
      this.life[i] = life; this.max[i] = life; this.s0[i] = size0; this.s1[i] = size1;
      this.base[i * 4] = c.r; this.base[i * 4 + 1] = c.g; this.base[i * 4 + 2] = c.b; this.base[i * 4 + 3] = a;
      this.grav[i] = grav || 0; this.drag[i] = drag || 0;
    };
    Pool.prototype.update = function (dt) {
      var alive = 0;
      for (var i = 0; i < this.n; i++) {
        if (this.life[i] <= 0) { if (this.colA[i * 4 + 3] !== 0) { this.colA[i * 4 + 3] = 0; alive++; } continue; }
        alive++;
        this.life[i] -= dt;
        var k = clamp(this.life[i] / this.max[i], 0, 1), d = 1 - this.drag[i] * dt;
        this.vel[i * 3] *= d; this.vel[i * 3 + 2] *= d; this.vel[i * 3 + 1] = this.vel[i * 3 + 1] * d - this.grav[i] * dt;
        this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
        this.size[i] = lerp(this.s1[i], this.s0[i], k);
        this.colA[i * 4] = this.base[i * 4]; this.colA[i * 4 + 1] = this.base[i * 4 + 1]; this.colA[i * 4 + 2] = this.base[i * 4 + 2];
        this.colA[i * 4 + 3] = this.base[i * 4 + 3] * Math.min(1, k * 2.5);
      }
      if (alive) { this.g.attributes.position.needsUpdate = true; this.g.attributes.aColor.needsUpdate = true; this.g.attributes.aSize.needsUpdate = true; }
    };
    var soft = new Pool(low ? 380 : 760, false), glow = new Pool(low ? 160 : 320, true);
    var cWhite = new T.Color(0xf6f9ff), cSnow = new T.Color(0xe6eef8), cGold = new T.Color(0xffd27a), cIce = new T.Color(0xbfe6ff),
      cGrey = new T.Color(0x7d8696), cSilver = new T.Color(0xe8f0ff), cBlue = new T.Color(0x9fc6ff), cPowder = new T.Color(0xf2f5fa);
    function rnd() { return Math.random(); }
    function burst(kind, pos, o) {
      if (!pos) return;
      var i, x = pos.x, y = pos.y, z = pos.z, n;
      o = o || {};
      switch (kind) {
        case 'dust': for (i = 0; i < 10; i++) soft.emit(x + (rnd() - 0.5) * 0.8, y + 0.1, z + rnd() * 0.6, (rnd() - 0.5) * 3, 1 + rnd() * 2, 1 + rnd() * 2, 0.6, 0.35, 0.9, cSnow, 0.85, 4, 2); break;
        case 'land': for (i = 0; i < 20; i++) soft.emit(x + (rnd() - 0.5), y + 0.1, z + rnd() * 0.5, (rnd() - 0.5) * 6, 1.5 + rnd() * 2.5, (rnd() - 0.3) * 3, 0.8, 0.4, 1.2, cWhite, 0.9, 5, 2.5); break;
        case 'chips': for (i = 0; i < 14; i++) soft.emit(x, y, z, (rnd() - 0.5) * 7, 2 + rnd() * 4, (rnd() - 0.5) * 5, 0.8, 0.18, 0.1, rnd() < 0.5 ? cIce : cGrey, 1, 14, 0.5); break;
        case 'stumble': for (i = 0; i < 16; i++) soft.emit(x, y, z, (rnd() - 0.5) * 5, 1 + rnd() * 3, (rnd() - 0.5) * 3, 0.7, 0.3, 0.9, cSnow, 0.9, 6, 2); break;
        case 'crash': for (i = 0; i < 34; i++) soft.emit(x, y, z, (rnd() - 0.5) * 9, 1 + rnd() * 6, (rnd() - 0.5) * 6, 1.1, 0.5, 1.6, cWhite, 0.95, 7, 1.8); break;
        case 'coin': for (i = 0; i < 7; i++) glow.emit(x, y, z, (rnd() - 0.5) * 3, 1 + rnd() * 2.5, (rnd() - 0.5) * 2, 0.45, 0.28, 0.05, cGold, 1, 5, 1); break;
        case 'spark': for (i = 0; i < 28; i++) glow.emit(x, y, z, (rnd() - 0.5) * 6, (rnd() - 0.3) * 6, (rnd() - 0.5) * 6, 1.0, 0.4, 0.05, i % 3 ? cSilver : cGold, 1, 2, 1.5); break;
        case 'win': for (i = 0; i < 46; i++) glow.emit(x, y, z, (rnd() - 0.5) * 8, 2 + rnd() * 6, (rnd() - 0.5) * 8, 1.6, 0.45, 0.06, i % 2 ? cGold : cSilver, 1, 4, 1); break;
        case 'near': for (i = 0; i < 6; i++) soft.emit(x, y, z, (o.side || 1) * (2 + rnd() * 3), rnd() * 1.5, 3 + rnd() * 3, 0.35, 0.25, 0.6, cWhite, 0.8, 0, 1); break;
        case 'perfect': for (i = 0; i < 18; i++) { var a = i / 18 * Math.PI * 2; glow.emit(x, y, z, Math.cos(a) * 4, 1 + rnd(), Math.sin(a) * 4, 0.55, 0.3, 0.05, cGold, 1, 1, 2); } break;
        case 'line': for (i = 0; i < 20; i++) glow.emit(x, y, z, (rnd() - 0.5) * 4, 2 + rnd() * 4, (rnd() - 0.5) * 3, 0.9, 0.3, 0.05, cGold, 1, 5, 1); break;
        case 'stride': n = 10 + (o.level || 2) * 3; for (i = 0; i < n; i++) { var b = i / n * Math.PI * 2; glow.emit(x, y, z, Math.cos(b) * 5, 0.5, Math.sin(b) * 5, 0.5, 0.3, 0.05, cGold, 0.9, 0, 3); } break;
        case 'milestone': for (i = 0; i < 10; i++) glow.emit(x + (rnd() - 0.5) * 2, y, z, (rnd() - 0.5) * 2, 2 + rnd() * 2, 0, 0.7, 0.25, 0.05, cBlue, 0.9, 2, 1); break;
        case 'gate': for (i = 0; i < 36; i++) glow.emit(x + (rnd() - 0.5) * 7, y + 3.5, z, (rnd() - 0.5) * 2, rnd() * 2, (rnd() - 0.5) * 2, 1.4, 0.32, 0.08, i % 2 ? cGold : cBlue, 1, 3, 0.6); break;
        default: for (i = 0; i < 8; i++) soft.emit(x, y, z, (rnd() - 0.5) * 3, 1 + rnd() * 2, (rnd() - 0.5) * 3, 0.6, 0.3, 0.8, cSnow, 0.8, 4, 2);
      }
    }

    // falling snow around the camera (streaks a little with speed); in the cave it becomes drifting ice dust
    var FALL = low ? 160 : 320;
    var fallPos = new Float32Array(FALL * 3), fallOff = new Float32Array(FALL * 3);
    for (var fi = 0; fi < FALL; fi++) { fallOff[fi * 3] = (rnd() - 0.5) * 40; fallOff[fi * 3 + 1] = (rnd() - 0.2) * 22; fallOff[fi * 3 + 2] = -rnd() * 60 + 6; }
    var fallGeo = new T.BufferGeometry();
    fallGeo.setAttribute('position', new T.BufferAttribute(fallPos, 3).setUsage(T.DynamicDrawUsage));
    var fallMat = new T.PointsMaterial({ color: 0xffffff, size: 0.16, map: softTexture(T, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, opacity: 0.85, fog: true });
    var fall = new T.Points(fallGeo, fallMat);
    fall.frustumCulled = false;
    root.add(fall);

    // ---------------------------------------------------------------- the avalanche: a churning white wall of spheres
    var AV_N = low ? 26 : 48;
    var avMat = new T.MeshLambertMaterial({ color: 0xf4f7fc, emissive: 0x8090a8, emissiveIntensity: 0.25 });
    var avMesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), avMat, AV_N);
    avMesh.frustumCulled = false;
    avMesh.visible = false;
    root.add(avMesh);
    var avSeed = [];
    for (var ai = 0; ai < AV_N; ai++) avSeed.push({ x: -26 + 52 * (ai / (AV_N - 1)) + (rnd() - 0.5) * 2, r: 2.4 + rnd() * 3.2, ph: rnd() * 6, back: rnd() * 6, up: rnd() * 5 });
    var cloudTex = softTexture(T, 'rgba(250,252,255,0.95)', 'rgba(240,245,252,0)');
    var avCloud = new T.Sprite(new T.SpriteMaterial({ map: cloudTex, transparent: true, depthWrite: false, opacity: 0.9, fog: true }));
    avCloud.scale.set(90, 40, 1);
    avCloud.visible = false;
    root.add(avCloud);
    var avDummy = new T.Object3D();
    var av = { on: false, winD: 0, winSet: false };

    // ---------------------------------------------------------------- gusts
    var gusts = [];   // { dir, D, t }
    function gust(dir, D) { gusts.push({ dir: dir, D: D, t: 1.7 }); }

    // ---------------------------------------------------------------- per frame
    var speedK = 0, chimneyT = 0, sprayT = 0, lastLeg = -1;
    var fogC = new T.Color(), skyT = new T.Color(), skyH = new T.Color(), hS = new T.Color(), hG = new T.Color(), sC = new T.Color();
    function update(dt, ctx) {
      if (!ctx) return;
      var D = ctx.D, cam = ctx.camera || camera, ph = ctx.phase, t = ctx.t || 0, rdt = ctx.realDt || dt;
      // looks
      var lk = lookAt(Math.max(0, D)), A = LOOKS[lk.a], B = LOOKS[lk.b], k = lk.t;
      skyT.setHex(A.sky[0]).lerp(colB.setHex(B.sky[0]), k); skyH.setHex(A.sky[1]).lerp(colB.setHex(B.sky[1]), k);
      skyU.uTop.value.copy(skyT); skyU.uHor.value.copy(skyH);
      // (15-12 scenery) the sun, the stars, the aurora, the peaks' light
      skyU.uSunD.value.set(lerp(A.sd[0], B.sd[0], k), lerp(A.sd[1], B.sd[1], k), lerp(A.sd[2], B.sd[2], k)).normalize();
      skyU.uSunC.value.setHex(A.sc).lerp(colB.setHex(B.sc), k);
      skyU.uSunK.value = lerp(A.sk, B.sk, k); skyU.uStar.value = lerp(A.star, B.star, k); skyU.uAur.value = lerp(A.aur, B.aur, k);
      skyU.uTime.value = t;
      peaks.material.color.setHex(A.peak).lerp(colB.setHex(B.peak), k); peaks.material.opacity = lerp(A.pa, B.pa, k);
      hills.material.color.copy(peaks.material.color);
      fogC.setHex(A.fog[0]).lerp(colB.setHex(B.fog[0]), k);
      scene.fog.color.copy(fogC); scene.fog.near = lerp(A.fog[1], B.fog[1], k); scene.fog.far = lerp(A.fog[2], B.fog[2], k);
      if (renderer && renderer.setClearColor) renderer.setClearColor(fogC, 1);
      hemi.color.copy(hS.setHex(A.hemi[0]).lerp(colB.setHex(B.hemi[0]), k));
      hemi.groundColor.copy(hG.setHex(A.hemi[1]).lerp(colB.setHex(B.hemi[1]), k));
      hemi.intensity = lerp(A.hemi[2], B.hemi[2], k);
      sun.color.copy(sC.setHex(A.sun[0]).lerp(colB.setHex(B.sun[0]), k)); sun.intensity = lerp(A.sun[1], B.sun[1], k);
      var caveK = (lk.a === 2 ? 1 - k : 0) + (lk.b === 2 ? k : 0);
      caveLight.intensity = caveK * 1.6;
      caveLight.position.set(ctx.x, ctx.y + 3, -D - 4);
      var whiteK = (lk.a === 5 ? 1 - k : 0) + (lk.b === 5 ? k : 0);
      fallMat.opacity = Math.min(1, 0.85 * (1 - caveK * 0.6) + 0.15 * whiteK);
      fallMat.size = 0.16 + 0.08 * whiteK;
      // (15-12) a glimpse (the clouds open on the stars before a fork): the snow thins and the track shows further ahead
      var gk = clamp(ctx.glimpse || 0, 0, 1) * whiteK;
      if (gk > 0) { scene.fog.far = lerp(scene.fog.far, 80, gk); scene.fog.near = lerp(scene.fog.near, 10, gk); fallMat.opacity *= 1 - 0.55 * gk; }
      // (15-12) the blizzard: snow streams across the track, thick near the sled
      if (whiteK > 0.05) {
        var nb = Math.round(whiteK * (1 - 0.7 * gk) * (low ? 3 : 6));
        for (var wb = 0; wb < nb; wb++) {
          soft.emit(-14 + rnd() * 4, ctx.y + 0.2 + rnd() * 4.5, -D - 4 - rnd() * 26, 16 + rnd() * 8, (rnd() - 0.4) * 1.2, (ctx.speed || 0) * 0.3 * rnd(), 0.9, 0.45, 1.1, cPowder, 0.75, 0, 0.15);
        }
      }
      // sun & shadows follow the sled
      sun.position.set(ctx.x - 7, ctx.y + 16, -D + 6);
      sun.target.position.set(ctx.x, ctx.y, -D - 4);
      sun.target.updateMatrixWorld();
      // sky, peaks follow the camera
      if (cam) { sky.position.copy(cam.position); peaks.position.set(cam.position.x, cam.position.y - 30, cam.position.z); hills.position.set(cam.position.x, cam.position.y - 16, cam.position.z); }
      // chunks
      for (var i = 0; i < chunkList.length; i++) {
        var m = chunkList[i], c0 = m.userData.ci * CH;
        m.visible = c0 + CH > D - BEHIND - 30 && c0 < D + AHEAD + 40;
      }
      // obstacles: show near ones; icicles fall as the sled comes; their shadows grow first
      var sp = Math.max(8, ctx.speed || 12);
      for (var j = 0; j < obstacles.length; j++) {
        var o = obstacles[j], od = -o.z1, near = od > D - BEHIND && od < D + AHEAD && !o.hidden;
        if (o.mesh.visible !== near) { o.mesh.visible = near; if (o.extra) o.extra.visible = near; }
        if (!near) { if (o.shadow) o.shadow.visible = false; continue; }
        // (15-12) a duel drift slides in off the bank: it rises out of the snow in a third of a second
        if (o.rise != null && o.rise < 1) {
          o.rise = Math.min(1, o.rise + rdt / 0.35);
          var re = 1 - (1 - o.rise) * (1 - o.rise);
          o.mesh.position.y = o.baseY - 0.9 * (1 - re);
        }
        if (o.kind === 'icicle') {
          var ahead = od - D, fallAt = sp * 1.45, landAt = sp * 0.75;
          var f = ahead > fallAt ? 0 : ahead < landAt ? 1 : 1 - (ahead - landAt) / (fallAt - landAt);
          if (ph !== 'run' && ph !== 'crash' && ahead > 0) f = ahead > fallAt ? 0 : f;
          f = f * f;
          o.mesh.position.y = o.baseY + 6.5 * (1 - f);
          if (f > 0 && !o.cracked && ph === 'run') { o.cracked = true; snd('icicle'); }
          if (f >= 1 && !o.fallen) { o.fallen = true; burst('chips', { x: o.mesh.position.x, y: o.baseY + 0.3, z: o.mesh.position.z }); }
          o.shadow.visible = ahead > -2 && ahead < sp * 3.2;
          if (o.shadow.visible) {
            var sk = clamp(1 - (ahead - landAt) / (sp * 3.2 - landAt), 0, 1);
            o.shadow.material.opacity = 0.25 + 0.6 * sk;
            o.shadow.scale.set(0.8 + 1.4 * sk, 1, 0.8 + 1.4 * sk);
            o.shadow.position.y = C.groundH(od) + 0.05;
          }
        }
      }
      // coins
      var n = 0, spin = t * 3.2;
      for (var q = 0; q < coinsSorted.length && n < COINS_MAX; q++) {
        var co = coinsSorted[q];
        if (co.D < D - 1.5 && !(co.taken && co.takenT > 0 && co.takenT <= 0.28)) continue;
        if (co.D > D + 150) break;
        var s = 1, y = co.y, x = LANES[co.lane], z = co.z;
        if (co.taken) {
          if (co.takenT <= 0 || co.takenT > 0.28) continue;
          co.takenT += rdt;
          var kt = co.takenT / 0.28;
          s = 1 + kt * 0.6; y += kt * 1.2; x = lerp(x, ctx.x, kt); z = lerp(z, -D, kt * 0.8);
          s *= 1 - kt;
        }
        coinDummy.position.set(x, y + Math.sin(t * 3 + co.D) * 0.06, z);
        coinDummy.rotation.set(0, spin + co.D * 0.3, 0);
        coinDummy.scale.setScalar(Math.max(0.001, s));
        coinDummy.updateMatrix();
        coinMesh.setMatrixAt(n++, coinDummy.matrix);
      }
      coinMesh.count = n;
      coinMesh.instanceMatrix.needsUpdate = true;
      // bells
      for (var b = 0; b < sparks.length; b++) {
        var sb = sparks[b], vis = !sb.taken && sb.D > D - 4 && sb.D < D + AHEAD;
        sb.group.visible = vis;
        if (vis) { sb.mesh.rotation.y = t * 1.6; sb.mesh.rotation.z = Math.sin(t * 4) * 0.35; sb.halo.material.opacity = 0.6 + Math.sin(t * 5 + b) * 0.25; }
      }
      // the sled's spray: a plume from the runners (thicker on a lane change, glittering on ice)
      if ((ph === 'run' || ph === 'countdown') && ctx.onGround && ph === 'run') {
        sprayT += rdt * (low ? 26 : 50) * clamp((ctx.speed || 0) / 16, 0.3, 1.4);
        var lean = ctx.lane != null ? (-2.2 + ctx.lane * 2.2) - ctx.x : 0;
        var onIce = C.iceAt(D, ctx.lane);
        while (sprayT >= 1) {
          sprayT -= 1;
          var sd2 = rnd() < 0.5 ? -0.36 : 0.36;
          var fwd = -(ctx.speed || 0) * 0.8;
          if (onIce) glow.emit(ctx.x + sd2, ctx.y + 0.05, -D + 0.7, (rnd() - 0.5) * 1.5, 0.6 + rnd(), fwd + 2 + rnd() * 2, 0.35, 0.12, 0.02, cIce, 0.9, 3, 1);
          else soft.emit(ctx.x + sd2, ctx.y + 0.08, -D + 0.75, (rnd() - 0.5) * 1.6 - lean * 2.2, 0.8 + rnd() * 1.6, fwd + 3 + rnd() * 3, 0.55, 0.16, 0.6, cSnow, 0.75, 5, 2.2);
        }
      }
      // gusts: blowing snow streams across the track ahead
      for (var gi = gusts.length - 1; gi >= 0; gi--) {
        var gg = gusts[gi];
        gg.t -= rdt;
        if (gg.t <= 0) { gusts.splice(gi, 1); continue; }
        for (var e2 = 0; e2 < (low ? 3 : 6); e2++) {
          var gz = -(gg.D + (rnd() - 0.6) * 14);
          soft.emit(-gg.dir * (8 + rnd() * 6), C.groundH(gg.D) + 0.3 + rnd() * 2.4, gz, gg.dir * (13 + rnd() * 6), (rnd() - 0.3) * 1.5, (rnd() - 0.5) * 2, 1.2, 0.3, 0.7, cPowder, 0.7, 0, 0.2);
        }
      }
      // falling snow
      var fs = (ctx.speed || 0) * (ph === 'run' ? 1 : 0.2);
      for (var fk = 0; fk < FALL; fk++) {
        var oy = fallOff[fk * 3 + 1] - dt * (1.6 + (fk % 5) * 0.2), oz = fallOff[fk * 3 + 2] + dt * fs * 0.55, ox = fallOff[fk * 3] + Math.sin(t * 0.7 + fk) * dt * 0.6;
        if (oy < -6) oy += 24;
        if (oz > 8) oz -= 64;
        fallOff[fk * 3] = ox; fallOff[fk * 3 + 1] = oy; fallOff[fk * 3 + 2] = oz;
        fallPos[fk * 3] = ctx.x + ox; fallPos[fk * 3 + 1] = ctx.y + oy; fallPos[fk * 3 + 2] = -D + oz;
      }
      fallGeo.attributes.position.needsUpdate = true;
      // the avalanche
      updateAvalanche(dt, ctx, rdt);
      // the hut's chimney smoke near the end
      if (D > C.total - 150) {
        chimneyT += rdt * 6;
        while (chimneyT >= 1) { chimneyT -= 1; soft.emit(chimney.position.x + (rnd() - 0.5) * 0.3, chimney.position.y, chimney.position.z, 0.3 + rnd() * 0.4, 1.2 + rnd() * 0.6, (rnd() - 0.5) * 0.4, 3.0, 0.6, 2.4, cGrey, 0.5, -0.1, 0.3); }
      }
      // particles
      var hpx = renderer && renderer.domElement ? renderer.domElement.height : 800;
      var sc2 = hpx / (2 * Math.tan(((cam && cam.fov) || 60) * Math.PI / 360));
      soft.u.uScale.value = sc2; glow.u.uScale.value = sc2;
      soft.update(rdt); glow.update(rdt);
      lastLeg = ctx.leg;
    }
    function updateAvalanche(dt, ctx, rdt) {
      var on = ctx.aval != null && (ctx.phase === 'run' || ctx.phase === 'crash' || ctx.phase === 'countdown' || ctx.phase === 'fail' || ctx.phase === 'paused' || ctx.phase === 'win' || ctx.phase === 'end');
      avMesh.visible = on; avCloud.visible = on;
      if (!on) { av.winSet = false; return; }
      var t = ctx.t || 0, Dw;
      var settle = 0;
      if (ctx.phase === 'win' || ctx.phase === 'end') {
        if (!av.winSet) { av.winSet = true; av.winD = ctx.D - Math.max(4, ctx.aval); av.winT = 0; av.settle = !!ctx.avalSettle; }
        av.winT += rdt;
        // (15-12) won in the duel, above the hut: the white wall slows on the flat and dies down behind her;
        // otherwise it comes on, splits on the boulder and roars past the hut on both sides
        if (av.settle) { Dw = av.winD + 7 * (1 - Math.exp(-av.winT * 1.1)); settle = clamp(av.winT / 3.2, 0, 1); }
        else Dw = av.winD + av.winT * 16;
      } else { av.winSet = false; Dw = ctx.D - Math.max(-3, ctx.aval); }
      var gy = C.groundH(Math.max(0, Dw)), hutD = C.total + C.END_PAD - 4, split = clamp((Dw - (hutD - 30)) / 20, 0, 1);
      for (var i = 0; i < AV_N; i++) {
        var s = avSeed[i], x = s.x;
        if (split > 0 && Math.abs(x) < 14) x = (x < 0 ? -1 : 1) * lerp(Math.abs(x), 14 + Math.abs(x) * 0.6, split);
        var wob = Math.sin(t * 2.3 + s.ph) * 0.6;
        avDummy.position.set(x, gy + s.up + s.r * 0.6 + wob + Math.abs(x) * 0.18 - settle * (s.r + 3), -(Dw - s.back));
        avDummy.rotation.set(t * 0.8 + s.ph, t * 0.6, 0);
        avDummy.scale.setScalar(Math.max(0.001, s.r * (1 + Math.sin(t * 3 + s.ph) * 0.08) * (1 - 0.5 * settle)));
        avDummy.updateMatrix();
        avMesh.setMatrixAt(i, avDummy.matrix);
      }
      avMesh.instanceMatrix.needsUpdate = true;
      avCloud.position.set(0, gy + 14 - settle * 6, -(Dw - 12));
      avCloud.material.opacity = 0.9 * (1 - 0.7 * settle);
      // powder thrown off the front, thick when it is close
      var close = clamp(1 - (ctx.aval || 0) / 30, 0, 1), n = (low ? 2 : 4) + Math.round(close * (low ? 3 : 8));
      if (ctx.phase === 'win' || ctx.phase === 'end') n = Math.round((low ? 4 : 10) * (1 - 0.8 * settle));
      for (var k = 0; k < n; k++) {
        soft.emit((rnd() - 0.5) * (split > 0 ? 40 : 30) + (split > 0 ? (rnd() < 0.5 ? -16 : 16) : 0), gy + rnd() * 9, -(Dw + 1 + rnd() * 3),
          (rnd() - 0.5) * 3, 2 + rnd() * 3, -(6 + rnd() * 6), 1.3, 1.2, 3.4, cPowder, 0.8, -0.5, 0.5);
      }
    }
    function resetLeg(i) {
      obstacles.forEach(function (o) { if (o.leg >= i) o.reset(); });
      coins.forEach(function (c) { if (c.leg >= i) c.reset(); });
      sparks.forEach(function (s) { if (s.leg >= i) s.reset(); });
      gusts.length = 0;
      av.winSet = false;
    }
    function legGate(q) { var g = gates[q]; if (g) burst('gate', { x: 0, y: g.y, z: g.z }); }

    return {
      obstacles: obstacles, coins: coins, sparks: sparks, gates: gates,
      update: update, speedLines: function (k) { speedK = k; }, burst: burst, resetLeg: resetLeg, legGate: legGate,
      gust: gust, avalanche: function (on) { av.on = !!on; },
      info: function () { return { chunks: chunkList.length, obstacles: obstacles.length, coins: coins.length, bells: sparks.length, gaps: gapsAll.length, bridge: bridgeArr }; }
    };
  }

  window.FDWorld = { create: create, configureRenderer: configureRenderer, LOOKS: LOOKS };
})();
