// =========================================================================
// THE BRIDGE MEMORY · noon, autumn 1971, lived through Silvia's hands (GAME_MASTER_GUIDE A-62, guide/08 §1.6 and §2.4,
// Master Bible §2.C and §12.A). It is not a station and it gives nothing: it is the scene that Station 31 (The Alignment)
// calls when Aurelia's iron pin goes into the ring and the rock shakes. The printed page “The Bridge” is her notebook of
// that spring, when she crossed the Southern Bridge running; this is the day that page could not know about.
//   1 the fire      a red sandstorm at noon, the ground shaking, smoke pouring from the high turret of the observatory;
//                   the Southern Bridge, two rows of stone arches over the gorge, and Hermes out on it. «Autumn 1971.»
//   2 the run       press and hold (or hold Space) to run; when the ground shakes, let go and she steadies herself
//                   against the stone parapet. Three tremors, each one announced. Running through one costs a few steps.
//   3 the break     three steps from him the keystone of the middle arch breaks; the stones under her drop away;
//                   time almost stops; the chart case is in her hand, the disc held to her chest.
//   4 the throw     draw back and let go (or hold Space and let go). Any throw that reaches lands in his arms;
//                   one that falls short makes the memory steady itself, and the moment comes again.
//   5 the fall      he reaches for her and only brushes her coat; she falls holding the disc; her loose maps whirl
//                   away in the dust; the picture tilts up to the red sky and his small figure at the edge; a name;
//                   the sand of the riverbed rises over everything, then white. Never a body, never a hurt.
//   6 four lines    three of Aurelia, one of Hermes, on a pale ground.
// window.BridgeMemory = { play({ onDone, from }), playing(), seen(), reset() }. play() builds its own overlay above
// everything, removes itself whole (listeners, the frame loop, the WebGL context, the sounds) and calls
// onDone({ throws, skipped }). With reduced motion, or without WebGL, it is four still plates and one button.
// Nothing here names a city, a gift or the man in the mask. Styles: hub/css/stations/s31b-bridge-memory.css.
// The look (12-12): the people wear the kit's cloth in folds and have hands (EclipseScenery.foldedLathe, EclipseFigure.hand);
// in the run the camera rides out over the gorge so the arches and the drop are in the picture; the camera never shakes.
// One unit is one metre. The deck runs from z = 0 (the observatory's crag) to z = -40 (the far side); +y is up and the
// paving is at y = 0. `s` is the distance along the bridge from her end (z = -s).
// =========================================================================
window.BridgeMemory = (function () {
  'use strict';
  var KEY = 'order_bridge_memory';
  var L = 40, BAYS = 5, SPAN = 8;            // five bays of eight metres, one above the other in two rows
  var W2 = 1.6, LANE = 0.72;                 // half the width of the deck; her line along it, near the right-hand parapet
  var PAR_IN = 1.28, PAR_H = 0.72;           // the parapet: its inner face (x) and its height above the paving
  var UPIER = 0.8, LPIER = 1.1;              // half the width of a pier, upper row and lower row
  var Y_MID = -15, Y_FLOOR = -32;            // the string course between the two rows; the dry riverbed
  var Y_SPR_UP = -4.7, Y_SPR_LO = -19.6;     // where the arches spring, upper row and lower row
  var KEY_S = 20, HALF = 3.2;                // the middle arch: its keystone, and half its opening
  var BAY0 = KEY_S - HALF, BAY1 = KEY_S + HALF;   // 16.8 … 23.2: what goes when the keystone breaks
  var STRIDE = 0.74, VMAX = 1.8;
  var HIM = [0.42, 0, -23.6], DIVE_Z = -24.5;     // Hermes, out on the far pier of the middle arch; where he throws himself down
  var U0 = 0.06, UB = (-HIM[2] - 3 * STRIDE) / L; // where she starts; where the keystone breaks: three strides from him
  var WAVES = [0.17, 0.29, 0.41];            // the three tremors, by how far she has come
  var DOME = [-7, 3.4, 9];                    // the observatory, up on its crag behind her
  var LOOKY = 0.45;                          // where her eyes rest in the frozen instant: on him, the gap at his feet below
  var LINES = [
    { who: 'aurelia', text: 'I went back into the fire for his charts. I would go back again.' },
    { who: 'aurelia', text: 'He called my name from the edge until dark. I heard every time. I could not make a sound.' },
    { who: 'aurelia', text: 'The Servant found me days later, walking the dry river with the disc in my arms, and I did not know my own name. I know it now.' },
    { who: 'hermes', text: 'I thought the gorge had kept you. It only kept you waiting.' }
  ];
  // what a screen reader is told at each beat (the picture, in words)
  var NARR = {
    fire: 'A memory. Autumn 1971, at noon. The ground is shaking and a red sandstorm fills the sky. Behind her, smoke pours from the high turret of the observatory. Ahead runs the Southern Bridge, two rows of stone arches over the gorge, and Hermes is out on it, beyond the middle arch.',
    run: 'Press and hold, or hold Space, to run across. When the ground shakes, let go, and she steadies herself against the stone parapet.',
    'break': 'Three steps from him, the keystone of the middle arch breaks. The stones under her drop away. Time almost stops. The chart case is in her hand, the disc is held to her chest, and he is right there, both arms out.',
    'throw': 'Pull back and let go to throw the case to him. When the arc turns gold, it will reach him. On a keyboard, hold Space, then let go.',
    steady: 'The case falls short. The memory steadies, and the moment comes again.',
    fall: 'He has the case. He reaches for her and only brushes her coat. She falls with the disc in her arms; her loose maps whirl away in the red dust, and far above, a voice calls one name.'
  };
  var T = null, P = null, SC = null, FX = null, NZ = null;
  var S = null;          // the scene that is playing (null when nothing plays)
  var force = null;      // for the probes: 'still' (plates drawn from the 3D scene) or 'flat' (painted plates, as without WebGL)
  var lastResult = null;

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function reduced() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function smooth(a, b, x) { var k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }
  function hash1(i) { var v = Math.sin(i * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); }
  function seen() { return get(KEY) === 'seen'; }
  function cue(kind, o) { try { return !!(window.EclipseAmbience && window.EclipseAmbience.sfx && window.EclipseAmbience.sfx(kind, o)); } catch (e) { return false; } }
  // a recorded sound of the chapter, or the synth that stands in for it until the recording is in the Hub
  function hear(name, o, synth) {
    if (S) S.heard.push(name);
    var r = false;
    try { r = (window.TowerFrame && window.TowerFrame.sound && window.TowerFrame.sound(name, o)) || false; } catch (e) { r = false; }
    if (!r && synth) { try { synth(); } catch (e2) {} }
    return r;
  }
  // how far she has fallen, t seconds into the fall (the memory is slow: eighteen metres in six seconds)
  function fallDrop(t) { var tt = Math.max(0, t - 0.9); return 18 * Math.pow(clamp(tt / 6, 0, 1.4), 1.6); }

  // ---------------------------------------------------------------------
  // 1. THE BRIDGE: where a point of its deck is, at this instant
  // ---------------------------------------------------------------------
  // a stone of the middle bay once the keystone has gone: it sinks most at the keystone, opens a gap at both piers, tilts
  // with the slump and, in the fall, drops at its own pace (r < 0: the line she stands on, with no tumble of its own)
  function slump(s, r, o) {
    var b = S.breakK, e = (s - KEY_S) / HALF, w = 1 - 0.4 * e * e, own = r < 0 ? 1 : lerp(1.15, 1.7, r);   // her own stone falls with her; the others fall faster, out from above her
    o.dy = -1.5 * b * w - S.dropAll * own - (r < 0 ? 0 : 0.4 * b * r);
    o.dz = 0.5 * b * e;
    o.rx = Math.atan(0.9 * b * e);
    return o;
  }
  // the stones between her and him go first: when the keystone breaks they drop out of the deck and hang in the slowed
  // air, so the gap she has to throw across, and the depth under it, are in the picture
  function gapAt(s, r) {
    if (!(S.breakK > 0) || s < S.ub * L + 0.45 || s > BAY1) return 0;
    return smooth(0.02, 0.3, S.breakK) * (5 + 7 * r) + 14 * clamp((S.breakK - 0.3) / 0.7, 0, 1) * (0.6 + 0.4 * r);
  }
  function inBay(s) { return s > BAY0 + 0.01 && s < BAY1 - 0.01; }
  function bridgeAt(u, o) {
    var s = L * clamp(u, 0, 1), t = S.bt, k = S.trem, x = 0, y = 0, z = -s, roll = 0;
    if (k > 0.001) { y += k * 0.035 * Math.sin(31 * t + u * 9); x += k * 0.03 * Math.sin(23 * t + 1.3 + u * 7); roll = k * 0.022 * Math.sin(17 * t + u * 5); }
    o.q = 0;
    if (S.breakK > 0 && inBay(s)) { var sl = slump(s, -1, S.w ? S.w.sl : {}); y += sl.dy; z += sl.dz; roll += 0.05 * S.breakK; o.q = 1; }
    o.x = x; o.y = y; o.z = z; o.roll = roll;
    return o;
  }

  // ---------------------------------------------------------------------
  // 2. THE WORLD (3D): the crag and its smoking turret, the gorge, the Southern Bridge, the far side and Hermes
  // ---------------------------------------------------------------------
  function buildWorld(canvas) {
    if (force === 'flat' || !T || !P || !SC || !canvas) return null;
    var renderer;
    try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
    var lowPower = (navigator.hardwareConcurrency || 4) <= 4;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.75));
    renderer.outputEncoding = T.sRGBEncoding;
    if (T.ReinhardToneMapping) { renderer.toneMapping = T.ReinhardToneMapping; renderer.toneMappingExposure = 1.05; }
    renderer.shadowMap.enabled = !lowPower;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    var scene = new T.Scene();
    var DUST = 0xa2603a;
    scene.background = new T.Color(DUST);
    scene.fog = new T.Fog(DUST, 12, 150);
    var camera = new T.PerspectiveCamera(54, 16 / 10, 0.05, 900);
    scene.add(camera);
    var rnd = NZ.rng(1971), own = [], TAU = Math.PI * 2;
    // PBR painted materials + noon red sandstorm environment reflections
    var pbrPaint = SC.paint();
    var paint = function (opts, rimColor, rimK) {
      var o = Object.assign({ roughness: 0.84, metalness: 0.04 }, opts || {});
      return pbrPaint(o, rimColor, rimK == null ? 0.14 : rimK);
    };
    if (SC.env) SC.env(renderer, scene, { mode: 'dust' });
    var tex = function (w, h, fn) { var t = P.canvasTex(w, h, fn); own.push(t); return t; };
    var glowTex = tex(64, 64, function (g, w) {
      var gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, w);
    });
    var glow = function (color, op, size, fog) {
      var s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: color, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: !!fog }));
      s.scale.setScalar(size); return s;
    };
    var mesh = function (geo, mat, x, y, z, parent, cast) { var m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast !== false; m.receiveShadow = true; (parent || scene).add(m); return m; };
    var limbGeo = new T.CylinderGeometry(0.86, 1, 1, 10, 1), ball = new T.SphereGeometry(1, 18, 14);
    var up = new T.Vector3(0, 1, 0), vd = new T.Vector3(), vm = new T.Vector3(), vs = new T.Vector3(), qq = new T.Quaternion(), m4 = new T.Matrix4();
    // a matrix that lays a unit cylinder from A to B
    var seg = function (ax, ay, az, bx, by, bz, r) {
      vd.set(bx - ax, by - ay, bz - az); var len = vd.length() || 1e-4; vd.multiplyScalar(1 / len);
      qq.setFromUnitVectors(up, vd); vm.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); vs.set(r, len, r);
      return m4.compose(vm, qq, vs);
    };
    var limb = function (mat, parent) { var m = new T.Mesh(limbGeo, mat); m.matrixAutoUpdate = false; m.castShadow = true; m.frustumCulled = false; parent.add(m); return m; };
    var layLimb = function (m, a, b, r) { m.matrix.copy(seg(a.x, a.y, a.z, b.x, b.y, b.z, r)); };

    // ---- the light: a hard noon sun through the dust, the red sky all round ----
    scene.add(new T.HemisphereLight(0xf0b483, 0x6a3520, 0.78));
    var sun = new T.DirectionalLight(0xffe0b4, 1.3);
    sun.position.set(16, 44, -10); sun.target.position.set(0, -6, -20);
    sun.castShadow = !lowPower; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008;
    var shc = sun.shadow.camera; shc.left = -30; shc.right = 30; shc.top = 30; shc.bottom = -30; shc.near = 2; shc.far = 120;
    scene.add(sun); scene.add(sun.target);
    var fill = new T.DirectionalLight(0xd08a5a, 0.3); fill.position.set(-20, 10, 14); scene.add(fill);

    var skyTex = tex(8, 256, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#7a3a1e'); gr.addColorStop(0.2, '#924a26'); gr.addColorStop(0.38, '#a85a32'); gr.addColorStop(0.47, '#b8683c'); gr.addColorStop(0.52, '#a65c36'); gr.addColorStop(1, '#5e2c18');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    var sky = new T.Mesh(new T.SphereGeometry(700, 24, 24), new T.MeshBasicMaterial({ map: skyTex, side: T.BackSide, fog: false, depthWrite: false, toneMapped: false }));
    sky.renderOrder = -10; scene.add(sky);
    // the sun, a pale coin through the blown sand, high over the far side
    var sunDisc = glow(0xffe9c4, 0.55, 150); sunDisc.position.set(70, 560, -330); sunDisc.renderOrder = -9; scene.add(sunDisc);
    var sunCore = glow(0xfff4dc, 0.7, 34); sunCore.position.copy(sunDisc.position); sunCore.renderOrder = -9; scene.add(sunCore);

    // ---- far mountains, brown in the dust, all round ----
    var ridge = function (R, y0, hgt, seed, low, high) {
      var n = 220, pos = [], col = [], idx = [], cl = new T.Color(low), ch = new T.Color(high);
      for (var i = 0; i <= n; i++) {
        var a = i / n * TAU, f = NZ.fbm(Math.cos(a) * 2.3 + 5, Math.sin(a) * 2.3 + 5, seed, 5, 0, 0), f2 = NZ.fbm(Math.cos(a) * 9 + 3, Math.sin(a) * 9 + 3, seed + 5, 3, 0, 0);
        var hh = hgt * (0.12 + 1.5 * Math.pow(f, 2.2) + 0.22 * f2 * f), x = Math.sin(a) * R, z = -Math.cos(a) * R, k = smooth(0.35, 0.95, hh / hgt);
        pos.push(x, y0, z, x, y0 + hh * 0.72, z, x, y0 + hh, z);
        col.push(cl.r, cl.g, cl.b, lerp(cl.r, ch.r, k * 0.25), lerp(cl.g, ch.g, k * 0.25), lerp(cl.b, ch.b, k * 0.25), lerp(cl.r, ch.r, k), lerp(cl.g, ch.g, k), lerp(cl.b, ch.b, k));
        if (i < n) { var q = i * 3; idx.push(q, q + 1, q + 3, q + 1, q + 4, q + 3, q + 1, q + 2, q + 4, q + 2, q + 5, q + 4); }
      }
      var geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
      var m = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide, toneMapped: false }));
      m.renderOrder = -8; scene.add(m); return m;
    };
    ridge(560, -60, 210, 11, 0x8a4626, 0x9c5430);
    ridge(380, -60, 120, 23, 0x763a20, 0x8a4a2a);

    // ---- canyon sandstone in strata: red & ochre cliffs with normal relief and drifted sand on flat ledges ----
    var strataTex = SC.tex.strata(17);
    var strataMap = strataTex.clone(); strataMap.needsUpdate = true; strataMap.wrapS = strataMap.wrapT = T.RepeatWrapping; strataMap.repeat.set(1, 1);
    if (strataTex.userData && strataTex.userData.__pbr) strataMap.userData = { __pbr: strataTex.userData.__pbr };
    own.push(strataMap);
    var spbr = strataTex.userData && strataTex.userData.__pbr;
    var rockMat = paint({ map: strataMap, normalMap: spbr && spbr.normalMap, normalScale: new T.Vector2(0.85, 0.85), roughness: 0.88, vertexColors: true }, 0xe0a070, 0.1);
    var facets = function (geo, seed, deepFrom, deepTo, sandLine, tone, smoothNorm) {
      tone = tone == null ? 1 : tone;
      if (smoothNorm) geo.computeVertexNormals();
      geo = geo.toNonIndexed();
      if (!smoothNorm) geo.computeVertexNormals();
      var p2 = geo.attributes.position, nr = geo.attributes.normal, col = new Float32Array(p2.count * 3);
      for (var i = 0; i < p2.count; i += 3) {
        var ny = nr.getY(i), yy = (p2.getY(i) + p2.getY(i + 1) + p2.getY(i + 2)) / 3, v = 0.82 + 0.18 * hash1(i * 0.37 + seed), c0, c1, c2;
        if (ny > (sandLine == null ? 0.62 : sandLine)) { c0 = 0.86 * v; c1 = 0.68 * v; c2 = 0.48 * v; }
        else {
          var dk = (deepFrom == null ? 1 : lerp(1, 0.45, smooth(deepFrom, deepTo, -yy))) * v, band = 0.90 + 0.10 * Math.sin(yy * 1.7 + hash1(seed) * 6), wm = hash1(i * 0.11 + seed * 3) * 0.06;
          c0 = (0.76 + wm) * dk * band * tone; c1 = (0.54 + wm * 0.5) * dk * band * tone; c2 = 0.38 * dk * band * tone;
        }
        for (var k = 0; k < 3; k++) { col[(i + k) * 3] = c0; col[(i + k) * 3 + 1] = c1; col[(i + k) * 3 + 2] = c2; }
      }
      geo.setAttribute('color', new T.BufferAttribute(col, 3));
      return geo;
    };
    // a wall of rock that faces +z: ledges, ribs and gullies; `top(x)` gives the height of its upper edge
    var wall = function (w, h, sw, sh, seed, o) {
      var geo = new T.PlaneGeometry(w, h, sw, sh), pos = geo.attributes.position, uv = geo.attributes.uv, i;
      for (i = 0; i < pos.count; i++) {
        var x = pos.getX(i), y = pos.getY(i), v = (y + h / 2) / h, tp = o.top ? o.top(x) : 0, calm = o.calm ? o.calm(x) : 1;
        var yy = tp - (1 - v) * h;
        var rib = 1 - Math.abs(NZ.fbm(x * 0.045 + 3, yy * 0.012 + 7, seed, 4, 0, 0) * 2 - 1), gul = NZ.fbm(x * 0.13 + 9, yy * 0.05 + 2, seed + 5, 4, 0, 0) - 0.5;
        var ledge = Math.abs(((yy * (o.ledge || 0.16) + NZ.fbm(x * 0.03, 1, seed + 9, 2, 0, 0) * 3) % 1 + 1) % 1 - 0.5) * 2;
        var d = (Math.pow(rib, 2) * (o.amp || 4) + gul * (o.amp || 4) * 0.8 + (ledge < 0.18 ? (o.amp || 4) * 0.28 : 0)) * calm;
        pos.setXYZ(i, x + (NZ.fbm(x * 0.2, yy * 0.2, seed + 11, 2, 0, 0) - 0.5) * 1.2 * calm, yy + (v > 0.999 ? 0 : gul * 0.8), d + (o.lean || 0) * (1 - v) * h);
        uv.setXY(i, x * 0.07, yy * 0.09);
      }
      var m = new T.Mesh(facets(geo, seed, o.deepFrom, o.deepTo, o.sand, o.tone, true), rockMat);
      m.receiveShadow = true; scene.add(m);
      return m;
    };
    // level ground, with sand drifted on it
    var ground = function (w, d, sw, sd, seed, hf, cx, cz) {
      var geo = new T.PlaneGeometry(w, d, sw, sd); geo.rotateX(-Math.PI / 2);
      var pos = geo.attributes.position, uv = geo.attributes.uv;
      for (var i = 0; i < pos.count; i++) {
        var gx = pos.getX(i), gz = pos.getZ(i);
        pos.setY(i, hf(gx + cx, gz + cz));
        uv.setXY(i, gx * 0.08, gz * 0.08);
      }
      var m = new T.Mesh(facets(geo, seed, null, null, 0.5, 1, true), rockMat); m.position.set(cx, 0, cz); m.receiveShadow = true; scene.add(m);
      return m;
    };
    var boulder = function (x, y, z, sx, sy, sz, seed) {
      var geo = new T.IcosahedronGeometry(1, 3), pos = geo.attributes.position, uv = geo.attributes.uv;
      for (var i = 0; i < pos.count; i++) {
        var px = pos.getX(i), py = pos.getY(i), pz = pos.getZ(i);
        var n = NZ.fbm(px * 1.3 + seed, py * 1.3 + pz * 0.9 + 4, seed, 4, 0, 0), n2 = NZ.fbm(pz * 2.4 + 2, px * 2.4 - py + seed, seed + 3, 3, 0, 0);
        var k = 0.62 + 0.62 * n + 0.2 * (n2 > 0.55 ? 0.55 : n2);
        pos.setXYZ(i, px * k * sx, Math.max(-0.35 * sy, py * k * sy), pz * k * sz);
        uv.setXY(i, (px + pz) * 0.35, py * 0.5);
      }
      var m = new T.Mesh(facets(geo, seed, null, null, 0.62, 1, true), rockMat); m.position.set(x, y, z); m.rotation.y = hash1(seed) * 6; m.castShadow = true; m.receiveShadow = true; scene.add(m);
      return m;
    };
    var calmAt = function (x) { return smooth(3, 9, Math.abs(x)); };   // the faces are smooth where the bridge goes into them
    var farTop = function (x) { return smooth(4, 26, Math.abs(x)) * (4 + NZ.fbm(x * 0.05 + 2, 5, 31, 3, 0, 0) * 16); };
    var nearTop = function (x) { return smooth(8, 40, Math.abs(x)) * (2 + NZ.fbm(x * 0.05 + 7, 3, 37, 3, 0, 0) * 10); };   // low by the bridge head: the observatory shows above it
    var farFace = wall(240, 70, 96, 30, 17, { amp: 3.6, calm: calmAt, top: farTop, deepFrom: 4, deepTo: 34, ledge: 0.13 });
    farFace.position.set(0, 0, -L - 0.35);
    var nearFace = wall(240, 70, 96, 30, 19, { amp: 3.6, calm: calmAt, top: function (x) { return nearTop(-x); }, deepFrom: 4, deepTo: 34, ledge: 0.15 });
    nearFace.rotation.y = Math.PI; nearFace.position.set(0, 0, 0.35);
    // the far side: the ground the deck runs on to, and the shoulder of the massif behind
    ground(240, 60, 80, 20, 21, function (x, z) { return farTop(x) * smooth(-40, -44, z) + smooth(-48, -90, z) * 14 + (NZ.fbm(x * 0.12, z * 0.12, 33, 3, 0, 0) - 0.5) * 0.9 * smooth(1, 4, Math.abs(x)); }, 0, -70);
    // her side: the crag the observatory stands on, rising behind the bridge head
    ground(240, 60, 80, 20, 5, function (x, z) {
      var hill = DOME[1] * smooth(14, 5, Math.hypot(x - DOME[0], z - DOME[2])) + smooth(3, 8, Math.hypot(x - DOME[0], z - DOME[2])) * DOME[1] * 0.2 * smooth(26, 10, Math.hypot(x - DOME[0], z - DOME[2]));
      return Math.max(nearTop(-x) * smooth(0, 4, z), hill) + (NZ.fbm(x * 0.1 + 4, z * 0.1 + 8, 7, 3, 0, 0) - 0.5) * 0.9 * smooth(2, 5, Math.abs(x));
    }, 0, 30);
    [[-6, 0.5, -42.5, 1.6, 1.2, 1.5, 41], [5.6, 0.6, -43.4, 2.2, 1.5, 1.9, 43], [-11, 1.5, -46, 3.4, 2.6, 3, 47], [12, 2, -47, 4, 3.2, 3.4, 53], [-3.8, 0.4, 2.4, 1.4, 1.0, 1.3, 71], [6.2, 0.6, 2.6, 2, 1.4, 1.7, 73], [-15, 1.2, 4, 3.4, 2.6, 3.2, 79]]
      .forEach(function (b) { boulder(b[0], b[1], b[2], b[3], b[4], b[5], b[6]); });
    // the dry riverbed far below, and the dune the storm heaped under the middle arches
    var sandMap = SC.tex.sand(7).map.clone(); sandMap.needsUpdate = true; sandMap.wrapS = sandMap.wrapT = T.RepeatWrapping; sandMap.repeat.set(26, 4); own.push(sandMap);
    var bed = new T.PlaneGeometry(320, 44, 160, 22); bed.rotateX(-Math.PI / 2);
    (function () {
      var p = bed.attributes.position;
      for (var i = 0; i < p.count; i++) {
        var x = p.getX(i), z = p.getZ(i) - 20, dune = 6 * Math.exp(-Math.pow((x - 3) / 9, 2) - Math.pow((z + 21) / 7, 2));
        p.setY(i, dune + (NZ.fbm(x * 0.06, z * 0.1, 51, 3, 0, 0) - 0.5) * 1.6 - 0.8 * Math.exp(-Math.pow((z + 20) / 5, 2)));
      }
      bed.computeVertexNormals();
    })();
    var riverbed = mesh(bed, paint({ map: sandMap, color: 0xe2aa76 }), 0, Y_FLOOR, -20, null, false);

    // ---- the Southern Bridge: dressed ashlar stone, cutwater buttresses, two tiers of round arches ----
    var masKit = SC.tex.masonry(4, 7, 5);
    var stoneMap = masKit.map.clone(), stoneBump = masKit.bump.clone();
    [stoneMap, stoneBump].forEach(function (t) { t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 6, 1 / 4.2); own.push(t); });
    var stone = paint({ map: stoneMap, bumpMap: stoneBump, bumpScale: 0.95, roughness: 0.82, color: 0xf2d6ae }, 0xffcf98, 0.06);
    // a shape drawn in (s, y), extruded across the bridge: the matrix turns s into -z and the depth into x
    var toWorld = function (depth) { return new T.Matrix4().set(0, 0, 1, -depth / 2, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 0, 1); };
    var extrude = function (shape, depth) { var g = new T.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: false, curveSegments: 28 }); g.applyMatrix4(toWorld(depth)); return g; };
    // one row of piers and arches, from sa to sb, as a single outline: arches open down to its foot
    var row = function (sa, sb, yTop, yBot, pier, ys, ks) {
      var sh = new T.Shape();
      sh.moveTo(sa, yTop); sh.lineTo(sa, yBot);
      ks.forEach(function (k) {
        var s0 = k * SPAN + pier, s1 = (k + 1) * SPAN - pier, r = (s1 - s0) / 2;
        sh.lineTo(s0, yBot); sh.lineTo(s0, ys); sh.absarc(s0 + r, ys, r, Math.PI, 0, true); sh.lineTo(s1, yBot);
      });
      sh.lineTo(sb, yBot); sh.lineTo(sb, yTop); sh.lineTo(sa, yTop);
      return sh;
    };
    var bridge = new T.Group(); scene.add(bridge);
    var add = function (geo, mat) { var m = new T.Mesh(geo, mat || stone); m.castShadow = true; m.receiveShadow = true; bridge.add(m); return m; };
    add(extrude(row(-6, 46, Y_MID - 0.6, Y_FLOOR - 4, LPIER, Y_SPR_LO, [0, 1, 2, 3, 4]), 2 * W2 + 1.4));     // the lower row, wider
    for (var kp = 0; kp <= 5; kp++) {
      var ps = kp * SPAN, cutW = 2 * W2 + 2.2;
      add(new T.CylinderGeometry(0.45, 0.72, (Y_MID - 0.6) - (Y_FLOOR - 3), 4)).position.set(cutW / 2 - 0.1, (Y_MID + Y_FLOOR - 3.6) / 2, -ps);
      add(new T.CylinderGeometry(0.45, 0.72, (Y_MID - 0.6) - (Y_FLOOR - 3), 4)).position.set(-cutW / 2 + 0.1, (Y_MID + Y_FLOOR - 3.6) / 2, -ps);
    }
    add(new T.BoxGeometry(2 * W2 + 1.8, 0.6, 52)).position.set(0, Y_MID - 0.3, -20);                         // the string course between them
    add(new T.BoxGeometry(2 * W2 + 2.1, 0.24, 52)).position.set(0, Y_MID + 0.08, -20);                       // projecting string cornice trim
    add(extrude(row(-6, BAY0, -0.5, Y_MID, UPIER, Y_SPR_UP, [0, 1]), 2 * W2));                                // the upper row, her side of the middle arch
    add(extrude(row(BAY1, 46, -0.5, Y_MID, UPIER, Y_SPR_UP, [3, 4]), 2 * W2));                                // and the far side
    [[-6, BAY0], [BAY1, 46]].forEach(function (p) { add(new T.BoxGeometry(2 * W2 + 0.3, 0.22, p[1] - p[0])).position.set(0, -0.58, -(p[0] + p[1]) / 2); });   // the cornice under the paving
    // the middle arch: thirteen voussoirs and four blocks of spandrel, each its own stone, because they will fall
    var bay = [];
    var piece = function (geo) {
      geo.computeBoundingBox(); var c = new T.Vector3(); geo.boundingBox.getCenter(c); geo.translate(-c.x, -c.y, -c.z);
      var m = add(geo); m.position.copy(c);
      bay.push({ m: m, s: -c.z, x: c.x, y: c.y, r: rnd(), sp: [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5] });
      return m;
    };
    var RI = HALF, RO = HALF + 0.8, NV = 13;
    for (var vi = 0; vi < NV; vi++) {
      var a0 = Math.PI * vi / NV, a1 = Math.PI * (vi + 1) / NV, sh = new T.Shape();
      sh.moveTo(KEY_S + RI * Math.cos(a0), Y_SPR_UP + RI * Math.sin(a0)); sh.lineTo(KEY_S + RO * Math.cos(a0), Y_SPR_UP + RO * Math.sin(a0));
      sh.absarc(KEY_S, Y_SPR_UP, RO, a0, a1, false); sh.lineTo(KEY_S + RI * Math.cos(a1), Y_SPR_UP + RI * Math.sin(a1)); sh.absarc(KEY_S, Y_SPR_UP, RI, a1, a0, true);
      piece(extrude(sh, 2 * W2 - 0.04));
    }
    var key = bay[(NV - 1) / 2];
    var ext = function (s) { var d = s - KEY_S; return Y_SPR_UP + Math.sqrt(Math.max(0, RO * RO - d * d)); };
    [[BAY0, BAY0 + 1.6], [BAY0 + 1.6, KEY_S], [KEY_S, BAY1 - 1.6], [BAY1 - 1.6, BAY1]].forEach(function (p) {
      var sh2 = new T.Shape(), n = 10, i;
      sh2.moveTo(p[0], -0.5); sh2.lineTo(p[1], -0.5);
      for (i = 0; i <= n; i++) { var s = lerp(p[1], p[0], i / n); sh2.lineTo(s, ext(s) + 0.01); }
      sh2.lineTo(p[0], -0.5);
      piece(extrude(sh2, 2 * W2 - 0.04));
    });
    // the paving and the parapets, block by block (those over the middle arch move)
    var blockTex = tex(64, 64, function (g, w, h) {
      var im = g.createImageData(w, h), d = im.data;
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var e = Math.min(x, y, w - 1 - x, h - 1 - y), edge = e < 2 ? 0.7 : (e < 4 ? 0.9 : 1), v = (200 + (NZ.hash2(x, y, 3) - 0.5) * 34 + (NZ.fbm(x / 14, y / 14, 9, 3, 0, 0) - 0.5) * 60) * edge, o = (y * w + x) * 4;
        d[o] = v; d[o + 1] = v * 0.9; d[o + 2] = v * 0.78; d[o + 3] = 255;
      }
      g.putImageData(im, 0, 0);
    });
    var blockMat = paint({ map: blockTex, bumpMap: masKit.bump, bumpScale: 0.45, roughness: 0.82, color: 0xf0d2a8 }, 0xffcf98, 0.05);
    var RL = 0.8, R0 = -4, NR = 63;              // rows of 0.8 m from s = -3.2 to 47.2
    var pave = new T.InstancedMesh(new T.BoxGeometry(1.58, 0.5, RL - 0.025), blockMat, NR * 2);
    var para = new T.InstancedMesh(new T.BoxGeometry(0.32, PAR_H - 0.1, RL - 0.025), blockMat, NR * 2);
    var capGeo = new T.CylinderGeometry(0.17, 0.21, RL - 0.01, 6, 1); capGeo.rotateX(Math.PI / 2); capGeo.scale(1, 0.62, 1);   // the coping: a rounded, chamfered stone on top
    var cap = new T.InstancedMesh(capGeo, blockMat, NR * 2);
    [pave, para, cap].forEach(function (m) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); });
    var deck = [], D0 = new T.Object3D(), pc = new T.Color();
    for (var ri = 0; ri < NR; ri++) {
      var s0 = (R0 + ri + 0.5) * RL, moving = inBay(s0);
      for (var side = 0; side < 2; side++) {
        var sx = side ? 1 : -1, j = ri * 2 + side, tone = 0.86 + 0.18 * hash1(j * 3.1);
        var b0 = { mesh: pave, j: j, x: sx * 0.8, y: -0.25, s: s0, r: hash1(j * 7.3), sp: [hash1(j * 1.9) - 0.5, hash1(j * 5.3) - 0.5, hash1(j * 9.1) - 0.5], moving: moving };
        var b1 = { mesh: para, j: j, x: sx * (W2 - 0.16), y: (PAR_H - 0.1) / 2, s: s0, r: hash1(j * 4.7), sp: [hash1(j * 2.9) - 0.5, hash1(j * 6.1) - 0.5, hash1(j * 8.3) - 0.5], moving: moving };
        var b2 = { mesh: cap, j: j, x: sx * (W2 - 0.16), y: PAR_H - 0.1 + 0.06, s: s0, r: b1.r, sp: b1.sp, moving: moving };
        pave.setColorAt(j, pc.setRGB(tone, tone * 0.97, tone * 0.93)); para.setColorAt(j, pc.setRGB(tone * 1.02, tone, tone * 0.95)); cap.setColorAt(j, pc.setRGB(tone * 1.06, tone * 1.03, tone * 0.98));
        [b0, b1, b2].forEach(function (b) { D0.position.set(b.x, b.y, -b.s); D0.rotation.set(0, 0, 0); D0.updateMatrix(); b.mesh.setMatrixAt(b.j, D0.matrix); if (b.moving) deck.push(b); });
      }
    }
    pave.instanceMatrix.needsUpdate = true; para.instanceMatrix.needsUpdate = true; cap.instanceMatrix.needsUpdate = true;

    // ---- the observatory on its crag: ashlar buttresses, cornice, patinated copper dome & burning turret ----
    var towerMap = masKit.map.clone(), towerBump = masKit.bump.clone();
    [towerMap, towerBump].forEach(function (t) { t.needsUpdate = true; t.repeat.set(9, 3); own.push(t); });
    var towerMat = paint({ map: towerMap, bumpMap: towerBump, bumpScale: 0.9, roughness: 0.82, color: 0xe8c8a0 }, 0xffc080, 0.06);
    var copperKit = SC.tex.patinatedCopper(71);
    var copperMap = copperKit.map.clone(); copperMap.needsUpdate = true; copperMap.repeat.set(6, 3); own.push(copperMap);
    mesh(new T.CylinderGeometry(4.6, 5, 8.4, 32, 1), towerMat, DOME[0], DOME[1] + 4.2, DOME[2]);
    for (var bti = 0; bti < 10; bti++) {
      var ba = bti / 10 * TAU;
      var bt = mesh(new T.BoxGeometry(0.45, 7.8, 0.48), towerMat, DOME[0] + Math.cos(ba) * 4.78, DOME[1] + 3.9, DOME[2] + Math.sin(ba) * 4.78);
      bt.rotation.y = -ba;
    }
    mesh(new T.CylinderGeometry(5.15, 4.95, 0.55, 32, 1), paint({ color: 0xc9a47a, roughness: 0.78 }), DOME[0], DOME[1] + 8.5, DOME[2]);
    var domeCopper = paint({ map: copperMap, color: 0xaac4b8, metalness: 0.74, roughness: 0.4 }, 0xffc890, 0.22);
    var ribBrass = paint({ color: 0xa27e3c, metalness: 0.86, roughness: 0.28 }, 0xffe0a0, 0.25);
    mesh(new T.SphereGeometry(4.6, 32, 16, 0, TAU, 0, Math.PI / 2), domeCopper, DOME[0], DOME[1] + 8.7, DOME[2]);
    for (var rb = 0; rb < 6; rb++) { var rib = mesh(new T.TorusGeometry(4.63, 0.065, 6, 24, Math.PI), ribBrass, DOME[0], DOME[1] + 8.7, DOME[2], null, false); rib.rotation.y = rb / 6 * Math.PI; }
    var TUR = [DOME[0] - 3.1, DOME[1] + 8.4, DOME[2] - 2.6];
    mesh(new T.CylinderGeometry(1.2, 1.35, 5.6, 20, 1), towerMat, TUR[0], TUR[1] + 2.8, TUR[2]);
    mesh(new T.CylinderGeometry(1.42, 1.25, 0.28, 20), towerMat, TUR[0], TUR[1] + 5.6, TUR[2]);
    mesh(new T.ConeGeometry(1.62, 2.4, 20, 1), domeCopper, TUR[0], TUR[1] + 6.8, TUR[2]);
    var winTex = tex(64, 128, function (g, w, h) {
      g.clearRect(0, 0, w, h);
      g.beginPath(); g.moveTo(4, h); g.lineTo(4, 34); g.quadraticCurveTo(w / 2, -14, w - 4, 34); g.lineTo(w - 4, h); g.closePath(); g.clip();
      var gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#fff1b8'); gr.addColorStop(0.35, '#ffb347'); gr.addColorStop(0.75, '#e2581a'); gr.addColorStop(1, '#7a1f08');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    var winMat = new T.MeshBasicMaterial({ map: winTex, transparent: true, toneMapped: false, fog: true });
    var wins = [[1.6, 4.2], [2.3, 3.8], [2.9, 2.0], [1.0, 1.8]].map(function (wv) {   // the turret's windows, the ones that look at the bridge and the gorge
      var a = wv[0], r = 1.25;
      var m = mesh(new T.PlaneGeometry(0.5, 0.95), winMat, TUR[0] + Math.sin(a) * r, TUR[1] + wv[1], TUR[2] + Math.cos(a) * r, null, false);
      m.rotation.y = a; return m;
    });
    // the fire inside the turret: small tongues at its windows and its top, nothing like the whole dome
    var flameTex = SC.tex.flame();
    var flames = [];
    var flameAt = function (x, y, z, w, h, tone) {
      var s = new T.Sprite(new T.SpriteMaterial({ map: flameTex, color: [0xffe2a0, 0xffa040, 0xe8501a][tone], transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: true }));
      s.center.set(0.5, 0.08); s.position.set(x, y, z); scene.add(s);
      flames.push({ s: s, w: w, h: h, per: 0.55 + rnd() * 0.75, ph: rnd(), x: x, y: y, z: z, lean: (rnd() - 0.3) * 0.5, op: tone === 0 ? 0.7 : (tone === 1 ? 0.55 : 0.4) });
    };
    wins.forEach(function (m) { for (var i = 0; i < 2; i++) flameAt(m.position.x + Math.sin(m.rotation.y) * 0.2, m.position.y + 0.1 + 0.2 * i, m.position.z + Math.cos(m.rotation.y) * 0.2, 0.5, 1.0 + 0.4 * i, (i + 1) % 3); });
    for (var fi = 0; fi < 5; fi++) flameAt(TUR[0] + (rnd() - 0.5) * 1.2, TUR[1] + 5.6, TUR[2] + (rnd() - 0.5) * 1.2, 0.9 + rnd() * 0.8, 1.6 + rnd() * 1.6, fi % 3);
    var fire = new T.PointLight(0xff7a2a, 1.2, 24, 1.6); fire.position.set(TUR[0] + 1.6, TUR[1] + 3, TUR[2] + 0.4); scene.add(fire);
    var halo = glow(0xff7a30, 0.22, 7, true); halo.position.set(TUR[0], TUR[1] + 5.8, TUR[2]); scene.add(halo);

    // ---- the chart case & brass disc: brushed pewter, machined brass caps, pebbled leather & metallic engraved disc ----
    var ironKit = SC.tex.metal('iron', 71), brassKit = SC.tex.metal('brass', 71), lthTex = SC.tex.leather(0x5a3820, 71).clone();
    var ironMap = ironKit.map.clone(), brassMap = brassKit.map.clone();
    [ironMap, brassMap, lthTex].forEach(function (t) { t.needsUpdate = true; own.push(t); });
    var pewter = paint({ map: ironMap, color: 0x8e96a6, metalness: 0.84, roughness: 0.34 }, 0xffd8a8, 0.08), brass = paint({ map: brassMap, color: 0xd0a850, metalness: 0.88, roughness: 0.24 }, 0xffe0a8, 0.12), leather = paint({ map: lthTex, color: 0x704628, roughness: 0.62 }, 0xffb070, 0.14);
    var makeCase = function () {
      var g = new T.Group();
      mesh(new T.CylinderGeometry(0.054, 0.054, 0.58, 22), pewter, 0, 0, 0, g);
      [-0.29, 0.29].forEach(function (y) { mesh(new T.CylinderGeometry(0.06, 0.06, 0.06, 22), brass, 0, y, 0, g); });
      mesh(new T.SphereGeometry(0.022, 12, 10), brass, 0, 0.33, 0, g);
      [-0.13, 0.13].forEach(function (y) { mesh(new T.CylinderGeometry(0.057, 0.057, 0.018, 22), brass, 0, y, 0, g); });
      return g;
    };
    var discTex = tex(256, 256, function (g, w) {
      var c = w / 2, i, gr = g.createRadialGradient(c * 0.8, c * 0.7, 8, c, c, c);
      gr.addColorStop(0, '#f6d58c'); gr.addColorStop(0.55, '#c99a44'); gr.addColorStop(1, '#7a5420');
      g.fillStyle = gr; g.fillRect(0, 0, w, w);
      g.strokeStyle = 'rgba(70,42,12,0.75)'; g.lineWidth = 2.6;
      [0.96, 0.8, 0.62, 0.3].forEach(function (k) { g.beginPath(); g.arc(c, c, c * k, 0, 7); g.stroke(); });
      for (i = 0; i < 24; i++) { var a = i / 24 * Math.PI * 2; g.beginPath(); g.arc(c + Math.cos(a) * c * 0.71, c + Math.sin(a) * c * 0.71, 4.2, 0, 7); g.fillStyle = 'rgba(70,42,12,0.8)'; g.fill(); }
      g.beginPath(); g.arc(c, c, c * 0.18, Math.PI / 2, Math.PI * 1.5); g.fillStyle = 'rgba(70,42,12,0.85)'; g.fill();
    });
    var discMatFace = paint({ map: discTex, metalness: 0.86, roughness: 0.24 }, 0xffe0a8, 0.08);
    var discMats = [brass, discMatFace, discMatFace];
    var makeDisc = function (r) { return new T.Mesh(new T.CylinderGeometry(r, r, r * 0.08, 44, 1), discMats); };

    // ---- the people of the memory are dressed like the people of the other rooms: woven cloth in folds (the kit's
    // foldedLathe and cloth), hands with fingers (EclipseFigure). In a red sandstorm everyone is wrapped up ----
    var FIG = window.EclipseFigure;
    var lin = function (h) { return new T.Color(h).convertSRGBToLinear(); };   // the kit's people take their colours in linear light
    var cloth = function (a, b, seed, rx, ry) { var t = SC.tex.cloth(a, b, 3, seed).clone(); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; own.push(t); return t; };
    var pleats = function (k, n) { return function (th, t) { return { r: 1 + k * Math.sin(th * n + t * 2) * (1 - t * 0.7) + 0.02 * Math.sin(th * 4 + 1), y: t < 0.05 ? 0.014 * Math.sin(th * n) : 0 }; }; };
    var folded = function (profile, mat, parent, k, n, segs) { var m = new T.Mesh(SC.foldedLathe(profile, segs || 40, pleats(k, n)), mat); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
    // a hand: its wrist at the origin, the fingers down -y (a ball only if the figure kit is missing)
    var handOf = function (mat, size, curl, side, parent) {
      var h;
      if (FIG && FIG.hand) { h = FIG.hand({ mat: mat, size: size, curl: curl, side: side }); h.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); }
      else { h = new T.Group(); var b = new T.Mesh(ball, mat); b.scale.set(0.04 * size, 0.05 * size, 0.03 * size); b.position.y = -0.05 * size; h.add(b); }
      parent.add(h); return h;
    };
    var sleeveGeo = new T.CylinderGeometry(0.8, 1, 1, 14, 1, true);

    var hairTex = tex(128, 128, function (g, w, h) {
      g.fillStyle = '#8a8480'; g.fillRect(0, 0, w, h);
      var r = NZ.rng(9);
      for (var i = 0; i < 420; i++) { var x = r() * w, y = r() * h, l = 18 + r() * 60; g.strokeStyle = r() < 0.4 ? 'rgba(255,240,220,0.22)' : 'rgba(20,10,6,0.5)'; g.lineWidth = 0.6 + r() * 1.4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 8, y + l / 2, x + (r() - 0.5) * 10, y + l); g.stroke(); }
    });
    hairTex.wrapS = hairTex.wrapT = T.RepeatWrapping; hairTex.repeat.set(3, 1.5);
    // ---- Aurelia, from behind: a long travelling coat, the blue scarf, her braid. She has no face in this scene ----
    var her = (function () {
      var g = new T.Group(), body = new T.Group(); g.add(body); scene.add(g);
      var coat = paint({ map: cloth(0x6a4a34, 0x7c5a40, 81, 3, 3), color: 0xc8b8a8, roughness: 0.86, side: T.DoubleSide }, 0xffc890, 0.16);
      var hair = paint({ map: hairTex, color: 0x5a3622 }, 0xffc080, 0.3), skin = paint({ color: lin(0xc89070), roughness: 0.66 }, 0xffc090, 0.2);
      var blue = paint({ color: 0x23469c, emissive: 0x10286a, emissiveIntensity: 0.4, side: T.DoubleSide }), dark = paint({ color: 0x2e2622 }, 0xffb070, 0.08);
      // the coat: a fitted body, and a skirt cut in pleats that swings from the waist
      folded([[0.215, 0.93], [0.17, 1.0], [0.168, 1.1], [0.186, 1.27], [0.18, 1.385], [0.125, 1.445], [0.065, 1.47], [0, 1.475]], coat, body, 0.025, 7).scale.set(1.16, 1, 0.82);
      var skirt = new T.Group(); skirt.position.y = 0.96; body.add(skirt);
      folded([[0.34, -0.66], [0.31, -0.55], [0.26, -0.3], [0.205, -0.06], [0.2, 0.02]], coat, skirt, 0.07, 9).scale.set(1.12, 1, 0.86);
      mesh(new T.TorusGeometry(0.19, 0.018, 6, 28), leather, 0, 0.965, 0, body).scale.set(1.12, 0.82, 1);       // the belt
      [-1, 1].forEach(function (s) { var m = mesh(ball, coat, s * 0.195, 1.385, 0, body); m.scale.set(0.088, 0.078, 0.09); });
      folded([[0.072, 1.43], [0.09, 1.49], [0.1, 1.55]], coat, body, 0.04, 6, 24);                              // the collar, turned up against the sand
      mesh(new T.CylinderGeometry(0.043, 0.048, 0.1, 10), skin, 0, 1.5, 0, body);
      var head = mesh(new T.SphereGeometry(1, 24, 18), hair, 0, 1.635, 0.002, body); head.scale.set(0.1, 0.12, 0.11);
      var bun = mesh(ball, hair, 0, 1.6, 0.085, body); bun.scale.set(0.06, 0.055, 0.045);
      var scarf = mesh(new T.TorusGeometry(0.086, 0.032, 8, 20), blue, 0, 1.512, 0, body); scarf.rotation.x = Math.PI / 2; scarf.scale.set(1.12, 0.9, 1);
      var tailGeo = new T.PlaneGeometry(0.1, 0.5, 1, 8), tail = new T.Mesh(tailGeo, blue); tail.castShadow = true; tail.frustumCulled = false; body.add(tail);
      var NB = 12, braid = [];
      for (var i = 0; i < NB; i++) { var b = mesh(ball, i === NB - 2 ? blue : hair, 0, 0, 0, body); var br = i === NB - 1 ? 0.016 : (i === NB - 2 ? 0.014 : 0.027 - i * 0.0011); b.scale.set(br, br * 1.35, br * 0.85); braid.push(b); }
      var wisps = [-1, 1, 0.3].map(function (s) { var w = new T.Mesh(new T.PlaneGeometry(0.016, 0.2, 1, 5), hair); w.material.side = T.DoubleSide; w.userData.s = s; w.frustumCulled = false; body.add(w); return w; });
      var legs = [-1, 1].map(function (s) {
        var lg = new T.Group(); lg.position.set(s * 0.085, 0.9, 0); body.add(lg);
        mesh(new T.CylinderGeometry(0.068, 0.05, 0.6, 10), dark, 0, -0.3, 0, lg);
        mesh(new T.CylinderGeometry(0.056, 0.05, 0.26, 10), leather, 0, -0.7, 0, lg);                        // a riding boot
        var boot = mesh(ball, leather, 0, -0.84, -0.04, lg); boot.scale.set(0.056, 0.05, 0.12);
        return lg;
      });
      var arms = [-1, 1].map(function (s) {
        return { s: s, up: limb(coat, body), fore: limb(coat, body), hand: handOf(skin, 0.85, s < 0 ? 0.7 : 0.45, s, body), sh: new T.Vector3(s * 0.205, 1.38, 0), el: new T.Vector3(), tg: new T.Vector3(), pole: new T.Vector3(s * 0.5, -0.6, 0.85) };
      });
      var caseG = new T.Group(); caseG.position.set(0.02, 1.19, 0.19); body.add(caseG);   // on her back
      caseG.add(makeCase());
      var strap = mesh(new T.TorusGeometry(0.2, 0.012, 5, 28), leather, 0, 1.2, 0.01, body); strap.scale.set(0.95, 1.25, 0.72); strap.rotation.z = -0.62; strap.rotation.y = 0.1;
      var disc = makeDisc(0.12); disc.position.set(-0.02, 1.16, -0.2); disc.rotation.x = Math.PI / 2 - 0.25; disc.castShadow = true; body.add(disc);   // at her chest
      return { g: g, body: body, skirt: skirt, legs: legs, arms: arms, caseG: caseG, braid: braid, tail: tail, wisps: wisps, br: 0, brV: 0 };
    })();

    // ---- Hermes at twenty-something, out on the far pier of the middle arch: a hooded travelling cloak, a scarf over his
    // mouth against the sand. Never a face: the hood keeps it in shadow ----
    var him = (function () {
      var g = new T.Group(); g.position.set(HIM[0], HIM[1], HIM[2]); scene.add(g);
      var cloak = paint({ map: cloth(0x4a3a2e, 0x5a4636, 83, 3, 3), color: 0xb8aca0, roughness: 0.9, side: T.DoubleSide }, 0xffc890, 0.16);
      var mantle = paint({ map: cloth(0x6e4c32, 0x8a6444, 85, 4, 4), color: 0xc0b0a0, roughness: 0.88, side: T.DoubleSide }, 0xffc890, 0.2);
      var skin = paint({ color: lin(0x9a6848), roughness: 0.66 }, 0xffc890, 0.12), dark = paint({ color: 0x241c18 }, 0xffb060, 0.08);
      [-1, 1].forEach(function (s) {
        mesh(new T.CylinderGeometry(0.062, 0.056, 0.3, 10), dark, s * 0.1, 0.2, 0, g);
        var bt = mesh(ball, dark, s * 0.1, 0.05, 0.05, g); bt.scale.set(0.058, 0.055, 0.125);
      });
      folded([[0.3, 0.12], [0.295, 0.18], [0.27, 0.45], [0.245, 0.8], [0.232, 1.05], [0.25, 1.26], [0.27, 1.38], [0.2, 1.47], [0.1, 1.52], [0.075, 1.54]], cloak, g, 0.07, 9).scale.z = 0.8;
      mesh(new T.TorusGeometry(0.236, 0.02, 6, 28), leather, 0, 1.02, 0, g).scale.set(1, 0.8, 1);                   // his belt
      folded([[0.1, 1.55], [0.19, 1.52], [0.26, 1.46], [0.29, 1.36], [0.29, 1.2], [0.285, 1.1]], mantle, g, 0.06, 7).scale.z = 0.84;   // the cape over his shoulders
      var headG = new T.Group(); headG.position.set(0, 1.64, 0); g.add(headG);
      var hood = mesh(new T.SphereGeometry(0.15, 28, 18, Math.PI / 2 + 0.8, TAU - 1.6, 0, Math.PI * 0.84), mantle, 0, 0, -0.02, headG); hood.scale.set(1, 1.12, 1.12);
      var rim = mesh(new T.TorusGeometry(0.118, 0.026, 8, 28), mantle, 0, -0.004, 0.08, headG); rim.scale.set(1, 1.2, 1);
      mesh(new T.CircleGeometry(0.125, 20), new T.MeshBasicMaterial({ color: 0x0c0705 }), 0, -0.004, 0.066, headG, false).scale.y = 1.2;   // the shadow inside the hood
      var wrap = mesh(new T.SphereGeometry(0.11, 20, 12, 0, TAU, Math.PI * 0.52, Math.PI * 0.4), cloak, 0, -0.03, 0.02, headG); wrap.scale.set(1, 1.1, 1.05);   // the scarf over his mouth
      var arms = [-1, 1].map(function (s) {
        return { s: s, up: limb(cloak, g), fore: limb(cloak, g), hand: handOf(skin, 1, 0.3, s, g), sh: new T.Vector3(s * 0.22, 1.4, 0), el: new T.Vector3(), tg: new T.Vector3(), pole: new T.Vector3(s * 0.35, -1, -0.25) };
      });
      var held = makeCase(); held.visible = false; held.rotation.z = Math.PI / 2 - 0.25; held.position.set(0, 1.25, 0.22); g.add(held);
      return { g: g, arms: arms, held: held, head: headG };
    })();

    // ---- her hands, as she sees them in the frozen instant (they belong to the camera): the case, and the disc ----
    var fp = (function () {
      var g = new T.Group(); camera.add(g); g.visible = false;
      var coat = paint({ map: cloth(0x6a4a34, 0x7c5a40, 81, 2, 2), color: 0xc8b8a8, roughness: 0.86 }, 0xffc890, 0.12), skin = paint({ color: lin(0xb88264), roughness: 0.66 }, 0xffc090, 0.12);
      var arms = [-1, 1].map(function (s) {
        var shut = handOf(skin, 0.8, s > 0 ? 0.8 : 0.55, s, g), open = handOf(skin, 0.8, 0.05, s, g); open.visible = false;
        var cuff = new T.Mesh(new T.CylinderGeometry(0.034, 0.03, 0.05, 14), coat); cuff.frustumCulled = false; g.add(cuff);
        var sl = new T.Mesh(sleeveGeo, coat); sl.matrixAutoUpdate = false; sl.frustumCulled = false; g.add(sl);   // a sleeve that narrows to the wrist
        return { s: s, up: sl, hand: shut, open: open, cuff: cuff, a: new T.Vector3(), b: new T.Vector3() };
      });
      var cs = makeCase(); g.add(cs);
      cs.traverse(function (o) { o.frustumCulled = false; o.castShadow = false; });
      var dsc = makeDisc(0.13); dsc.frustumCulled = false; dsc.castShadow = false; g.add(dsc);
      g.traverse(function (o) { o.castShadow = false; o.frustumCulled = false; });
      return { g: g, arms: arms, cs: cs, disc: dsc, k: 0 };
    })();
    var flying = makeCase(); flying.visible = false; scene.add(flying);
    var trail = glow(0xffe2a8, 0, 0.9); scene.add(trail);
    // the arc of faint light that shows where the case will fly
    var pr = renderer.getPixelRatio();
    var ARC = 26, arcPos = new Float32Array(ARC * 3), arcCol = new Float32Array(ARC * 3);
    var arcGeo = new T.BufferGeometry(); arcGeo.setAttribute('position', new T.BufferAttribute(arcPos, 3)); arcGeo.setAttribute('color', new T.BufferAttribute(arcCol, 3));
    var arc = new T.Points(arcGeo, new T.PointsMaterial({ map: glowTex, size: 7 * pr, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, fog: false, toneMapped: false }));
    arc.frustumCulled = false; arc.visible = false; arc.renderOrder = 20; scene.add(arc);
    var reachGlow = glow(0xffd890, 0, 2.4); reachGlow.position.set(HIM[0], 1.35, HIM[2] + 0.3); scene.add(reachGlow);

    // ---- her loose maps, that the wind takes in the fall ----
    var paperTex = tex(64, 80, function (g, w, h) {
      g.fillStyle = '#efe2c4'; g.fillRect(0, 0, w, h);
      var r = NZ.rng(23), i;
      g.strokeStyle = 'rgba(60,40,20,0.55)'; g.lineWidth = 0.8;
      for (i = 0; i < 5; i++) { g.beginPath(); g.moveTo(r() * w, r() * h); g.lineTo(r() * w, r() * h); g.lineTo(r() * w, r() * h); g.stroke(); }
      g.fillStyle = 'rgba(40,30,20,0.7)'; for (i = 0; i < 26; i++) { g.beginPath(); g.arc(r() * w, r() * h, 0.6 + r() * 1.2, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(120,80,40,0.35)'; g.strokeRect(2, 2, w - 4, h - 4);
    });
    var paperMat = new T.MeshLambertMaterial({ map: paperTex, side: T.DoubleSide, color: 0xffffff });
    var sheets = [];
    for (var pi = 0; pi < 8; pi++) {
      var sm = new T.Mesh(new T.PlaneGeometry(0.3, 0.38), paperMat); sm.visible = false; sm.frustumCulled = false; scene.add(sm);
      sheets.push({ m: sm, ox: (rnd() - 0.5) * 3.2, oy: -0.3 - rnd() * 0.8, oz: -1.6 - rnd() * 1.8, w: 0.5 + rnd() * 0.8, lift: 0.2 + rnd() * 0.6, sp: [rnd() * 4 - 2, rnd() * 5 - 2.5, rnd() * 3 - 1.5], d: pi * 0.11 });
    }

    // ---- sparks from the turret, its smoke, the dust of the stones, the sand that blows across, the veils of the storm ----
    var deep = function () { return -400; };
    var sparks = FX ? FX.particles(scene, { max: lowPower ? 80 : 160, additive: true, wind: [3, 0, -1], heightAt: deep, renderOrder: 8 }) : null;
    var smoke = FX ? FX.particles(scene, { max: lowPower ? 70 : 140, wind: [3.6, 0.2, -1.4], heightAt: deep, renderOrder: 6 }) : null;
    var dust = FX ? FX.particles(scene, { max: lowPower ? 140 : 280, wind: [2.6, 0, -0.6], heightAt: deep, renderOrder: 7 }) : null;
    var NSAND = lowPower ? 500 : 1100, sandPos = new Float32Array(NSAND * 3), sandSeed = new Float32Array(NSAND);
    for (var si = 0; si < NSAND; si++) { sandPos[si * 3] = (rnd() - 0.5) * 22; sandPos[si * 3 + 1] = (rnd() - 0.5) * 14; sandPos[si * 3 + 2] = (rnd() - 0.5) * 32; sandSeed[si] = rnd(); }
    var sandGeo = new T.BufferGeometry(); sandGeo.setAttribute('position', new T.BufferAttribute(sandPos, 3));
    var sand = new T.Points(sandGeo, new T.PointsMaterial({ map: glowTex, size: 0.07, sizeAttenuation: true, color: 0xf0bc88, transparent: true, opacity: 0.8, depthWrite: false, fog: true }));
    sand.frustumCulled = false; sand.renderOrder = 7; scene.add(sand);
    var veilTex = tex(128, 128, function (g, w, h) {
      var im = g.createImageData(w, h), d = im.data;
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var v = NZ.fbm(x / w * 4, y / h * 4, 91, 4, 4, 4), e = smooth(0, 0.35, x / w) * smooth(0, 0.35, 1 - x / w) * smooth(0, 0.35, y / h) * smooth(0, 0.35, 1 - y / h), o = (y * w + x) * 4;
        d[o] = 200; d[o + 1] = 130; d[o + 2] = 84; d[o + 3] = clamp((v - 0.25) * 2, 0, 1) * e * 255;
      }
      g.putImageData(im, 0, 0);
    });
    var veils = [];
    for (var vk = 0; vk < (lowPower ? 8 : 14); vk++) {
      var vsp = new T.Sprite(new T.SpriteMaterial({ map: veilTex, color: 0xd08858, transparent: true, opacity: 0.16 + rnd() * 0.14, depthWrite: false, fog: false }));
      vsp.scale.set(30 + rnd() * 40, 16 + rnd() * 20, 1); vsp.position.set(-60 + rnd() * 120, -30 + rnd() * 42, -60 + rnd() * 80); vsp.material.rotation = (rnd() - 0.5) * 0.4;
      vsp.userData.v = 2 + rnd() * 3; scene.add(vsp); veils.push(vsp);
    }
    // the smoke of the fire, carried out over the gorge by the storm: a dark pall high over the bridge
    for (var pk = 0; pk < (lowPower ? 4 : 7); pk++) {
      var psp = new T.Sprite(new T.SpriteMaterial({ map: veilTex, color: 0x4a2c1e, transparent: true, opacity: 0.4 + rnd() * 0.25, depthWrite: false, fog: false }));
      psp.scale.set(36 + rnd() * 40, 12 + rnd() * 12, 1); psp.position.set(-50 + rnd() * 100, 14 + rnd() * 22, -8 - rnd() * 50); psp.material.rotation = (rnd() - 0.5) * 0.3;
      psp.userData.v = 3 + rnd() * 2; scene.add(psp); veils.push(psp);
    }

    var post = null;
    try {
      post = FX && FX.post ? FX.post(renderer, { bloom: 0.45, threshold: 0.82, knee: 0.3, spread: 1.1, vignette: 0.5, grain: 0.085, ca: 0.45, sat: 0.94, contrast: 1.06, gain: [1.05, 0.99, 0.92], lift: [0.04, 0.02, 0.01], shade: 0.22, shadeColor: [0.62, 0.4, 0.3] }) : null;
    } catch (e) { post = null; }
    var shake = null;   // never a camera shake (a house rule): the tremor lives in the stones, the dust and the people

    return { T: T, renderer: renderer, scene: scene, camera: camera, lowPower: lowPower, own: own, post: post, shake: shake, fire: fire, halo: halo, flames: flames, sunDisc: sunDisc,
      bay: bay, key: key, deck: deck, pave: pave, para: para, cap: cap, riverbed: riverbed, her: her, him: him, fp: fp, flying: flying, trail: trail, arc: arc, arcPos: arcPos, arcCol: arcCol, ARC: ARC, reachGlow: reachGlow, sheets: sheets,
      sparks: sparks, smoke: smoke, dust: dust, sand: sand, sandPos: sandPos, sandSeed: sandSeed, NSAND: NSAND, veils: veils, TUR: TUR, seg: seg, layLimb: layLimb,
      o: {}, sl: {}, sl2: {}, dummy: new T.Object3D(), v1: new T.Vector3(), v2: new T.Vector3(), v3: new T.Vector3(), cam: { p: new T.Vector3(), l: new T.Vector3(), fov: 54, roll: 0, set: false },
      tp: new T.Vector3(), tl: new T.Vector3(), q1: new T.Quaternion(), qFlip: new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI), dn: new T.Vector3(0, -1, 0), emitA: 0, emitC: 0, ft: 0, fallEye: new T.Vector3(), handAt: new T.Vector3() };
  }

  function disposeWorld(W) {
    if (!W) return;
    try {
      W.scene.traverse(function (o) {
        if (o.geometry && !o.isSprite) o.geometry.dispose();
        var m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(function (x) { x.dispose(); });
      });
      W.own.forEach(function (t) { t.dispose(); });
      if (W.post) W.post.dispose();
      W.renderer.dispose();
      if (W.renderer.forceContextLoss) W.renderer.forceContextLoss();
    } catch (e) {}
  }

  // a hand at the end of its forearm: the wrist on `to`, the fingers on along the line from `from`
  function aimHand(W, h, from, to) {
    var d = W.v3.subVectors(to, from); if (d.lengthSq() < 1e-8) d.set(0, -1, 0); d.normalize();
    W.q1.setFromUnitVectors(W.dn, d); h.quaternion.copy(W.q1); h.position.copy(to);
  }
  // two bones from a shoulder to a hand: where the elbow goes
  function elbow(sh, tg, a, b, pole, out, tmp) {
    tmp.subVectors(tg, sh); var dist = tmp.length() || 1e-4; tmp.multiplyScalar(1 / dist);
    var d = clamp(dist, 0.06, a + b - 0.004), x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x));
    if (dist > d) tg.copy(sh).addScaledVector(tmp, d);
    out.copy(pole).addScaledVector(tmp, -pole.dot(tmp)); if (out.lengthSq() < 1e-6) out.set(0, -1, 0); out.normalize();
    out.multiplyScalar(h).addScaledVector(tmp, x).add(sh);
    return out;
  }

  // the camera's own numbers, by the shape of the screen
  function rig() {
    var a = S.vw / Math.max(1, S.vh);
    if (a < 0.8) return { cs: 2.5, ch: 3.6, cb: 6.6, cl: 2.8, lx: -0.2, c0: 0.35, fov: 66, fp: 84, narrow: true };
    return { cs: 5.2, ch: 3.0, cb: 5.6, cl: 2.6, lx: -1.8, c0: 0.75, fov: 56, fp: 74, narrow: false };
  }

  // ---- one frame of the world: dtS is the time the memory itself feels (slowed at the break), dt the real one ----
  function drawWorld(dtS, dt) {
    var W = S.w, i, R = rig();
    W.ft += dtS;
    // on the bridge the storm closes in: the far wall of the gorge goes soft in the blown sand
    var fallFog = S.stage === 'fall' ? smooth(1.2, 3.4, S.t) : 0;   // in the fall the red dust closes over the stones; the sky and his figure stay
    W.scene.fog.near = S.shotB ? lerp(4, 1.5, fallFog) : 12; W.scene.fog.far = S.shotB ? lerp(64, 26, fallFog) : 150;
    var ft = W.ft, flick = 0.82 + 0.12 * Math.sin(ft * 11.3) + 0.08 * Math.sin(ft * 23.7 + 1) + 0.05 * Math.sin(ft * 5.1);

    // the fire in the turret
    W.fire.intensity = 1.2 * flick; W.halo.material.opacity = 0.14 + 0.1 * flick;
    for (i = 0; i < W.flames.length; i++) {
      var f = W.flames[i], k = (ft / f.per + f.ph) % 1, sw = Math.sin(ft * 5 + f.ph * 20);
      f.s.scale.set(f.w * (1.05 - 0.55 * k) * (1 + 0.08 * sw), f.h * (0.3 + 0.95 * k), 1);
      f.s.position.set(f.x + (0.5 * k * k + f.lean * k) * f.h * 0.3, f.y + k * f.h * 0.22, f.z - k * k * f.h * 0.12);
      f.s.material.opacity = f.op * Math.pow(Math.sin(Math.PI * Math.min(1, k * 1.08)), 0.7);
      f.s.material.rotation = -(0.4 * k + f.lean * 0.4 + 0.05 * sw);
    }

    // the stones of the middle arch: where they are, once the keystone has gone
    var D = W.dummy, sl = W.sl2, b = S.breakK, fk = clamp(S.dropAll / 18, 0, 1.5), tr = S.trem;
    for (i = 0; i < W.bay.length; i++) {
      var p = W.bay[i], m = p.m, extra = p === W.key ? 0.9 * b : 0;
      if (b <= 0) { m.position.set(p.x, p.y, -p.s); m.rotation.set(0, 0, 0); continue; }
      slump(p.s, p.r, sl); var gp = gapAt(p.s, p.r);
      m.position.set(p.x + p.sp[2] * (b * 0.6 + gp * 0.5), p.y + sl.dy - extra - gp, -p.s + sl.dz);
      m.rotation.set(sl.rx + p.sp[0] * (b * 0.5 + fk * 3 + gp * 0.3), p.sp[1] * (fk * 2 + gp * 0.2), p.sp[2] * (b * 0.4 + fk * 2.6 + gp * 0.25));
    }
    var any = b > 0 || tr > 0.01;
    if (any || !W.deckSet) {
      for (i = 0; i < W.deck.length; i++) {
        var q = W.deck[i];
        if (b > 0) {
          slump(q.s, q.r, sl); var gq = gapAt(q.s, q.r);
          D.position.set(q.x * (1 + 0.04 * b) + q.sp[2] * (b * 0.3 + gq * 0.4), q.y + sl.dy - gq, -q.s + sl.dz);
          D.rotation.set(sl.rx + q.sp[0] * (b * 0.35 + fk * 2.6 + gq * 0.35), q.sp[1] * (b * 0.2 + fk * 1.8 + gq * 0.2), q.sp[2] * (b * 0.3 + fk * 2.2 + gq * 0.3));
        } else { D.position.set(q.x, q.y + tr * 0.012 * Math.sin(S.bt * 37 + q.j), -q.s); D.rotation.set(0, 0, 0); }
        D.updateMatrix(); q.mesh.setMatrixAt(q.j, D.matrix);
      }
      W.pave.instanceMatrix.needsUpdate = true; W.para.instanceMatrix.needsUpdate = true; W.cap.instanceMatrix.needsUpdate = true; W.deckSet = b <= 0 && tr <= 0.01;
    }

    poseHer(W, R, dt);
    poseHim(W, dt);
    poseCamera(W, R, dt);
    poseHands(W, R, dt);
    poseCase(W);
    poseSheets(W);
    air(W, dtS, dt);

    var pp2 = W.post && W.post.params;
    if (pp2) {
      pp2.bloom = 0.45 + S.bloomUp * 0.8; pp2.sat = 0.94 - 0.55 * S.breath; pp2.vignette = 0.5 + 0.16 * S.trem - 0.2 * S.bloomUp; pp2.ca = 0.45 + 1.2 * S.trem + 1.5 * S.breath;
    }
    if (W.post) W.post.render(W.scene, W.camera, dt); else W.renderer.render(W.scene, W.camera);
  }

  function poseHer(W, R, dt) {
    var H = W.her, o = W.o, v = W.v1, tmp = W.v2, i;
    H.g.visible = S.fpK < 0.42 && S.stage !== 'fall';
    if (!H.g.visible) return;
    var run = S.vK, ph = S.step * Math.PI, st = S.down, t = S.bt, gr = Math.max(S.grip, st * 0.6);
    if (!S.shotB) { bridgeAt(U0, o); H.g.position.set(LANE, 0.02, o.z); H.g.rotation.set(0, Math.PI, 0); }   // out of the smoke, looking back at the turret
    else { bridgeAt(S.u, o); H.g.position.set(o.x + LANE + 0.17 * gr, o.y + 0.03, o.z); H.g.rotation.set(0, 0, o.roll * 0.5); }
    H.body.rotation.x = -(0.11 * run + 0.5 * st + 0.08 * S.grip);
    H.skirt.rotation.x = -(0.2 * run + 0.05 * Math.abs(Math.sin(ph)) * run + 0.035 * (1 + Math.sin(t * 2.3)));   // the coat's skirt streams back in the wind
    H.skirt.rotation.z = 0.04 * Math.sin(t * 1.7) + 0.03 * Math.sin(ph) * run;
    H.body.rotation.z = 0.045 * Math.sin(ph) * run - 0.17 * gr;        // leaning onto the parapet
    H.body.position.y = -0.3 * st - 0.1 * gr + 0.028 * Math.abs(Math.sin(ph)) * run;
    H.legs[0].rotation.x = 0.75 * Math.sin(ph) * run + 0.5 * st; H.legs[1].rotation.x = -0.75 * Math.sin(ph) * run + 0.2 * st;
    // the case is heavy on her back: it swings a little behind each step
    H.caseG.rotation.z = -0.62 + 0.1 * Math.sin(ph - 0.7) * run + 0.05 * S.trem * Math.sin(t * 14) + 0.12 * st;
    H.caseG.rotation.x = 0.07 * Math.sin(ph * 2 - 0.4) * run - 0.1 * st;
    H.caseG.position.y = 1.19 - 0.022 * Math.abs(Math.sin(ph - 0.5)) * run;
    // the braid
    var want = 0.3 * Math.sin(ph - 0.9) * run + 0.25 * S.trem * Math.sin(t * 9);
    H.brV += ((want - H.br) * 60 - H.brV * 7) * Math.min(dt, 0.05); H.br += H.brV * Math.min(dt, 0.05);
    for (i = 0; i < H.braid.length; i++) { var a = H.br * (0.3 + i * 0.1), d = i * 0.034; H.braid[i].position.set(-0.07 + (i % 2 ? 0.005 : -0.005) + Math.sin(a) * d, 1.55 - Math.cos(a) * d, 0.1 + Math.min(d, 0.2) * 0.42 + 0.02 * st * i); }
    // the scarf's tail and the loose hair, in the wind that crosses the bridge
    var tp = H.tail.geometry.attributes.position, wind = 1 + 0.4 * Math.sin(t * 1.3);
    for (i = 0; i < tp.count; i++) {
      var rw = Math.floor(i / 2), k = rw / 8, sd = i % 2 ? 1 : -1;
      tp.setXYZ(i, 0.07 + k * 0.4 * wind, 1.51 + sd * 0.045 * (1 - k * 0.4) - k * 0.1 + 0.045 * k * Math.sin(t * 9 - k * 5), 0.03 - k * 0.12 + 0.05 * k * Math.sin(t * 7 - k * 4));
    }
    tp.needsUpdate = true; H.tail.geometry.computeVertexNormals();
    H.wisps.forEach(function (w) {
      var wp = w.geometry.attributes.position, s2 = w.userData.s;
      for (var q = 0; q < wp.count; q++) { var k2 = Math.floor(q / 2) / 5, sd2 = q % 2 ? 1 : -1; wp.setXYZ(q, s2 * 0.085 + k2 * 0.17 * wind + sd2 * 0.008, 1.66 - Math.abs(s2) * 0.04 - k2 * 0.05 + 0.03 * k2 * Math.sin(t * 11 + s2 * 3 - k2 * 4), 0.05 - k2 * 0.05 * s2); }
      wp.needsUpdate = true;
    });
    // the arms: the left holds the disc to her chest; the right swings as she runs, and steadies her on the parapet
    H.g.updateMatrixWorld(true);
    H.arms.forEach(function (A) {
      if (A.s < 0) A.tg.set(0.07, 1.13 + 0.015 * Math.sin(ph) * run, -0.25);
      else {
        var sw = Math.sin(ph) * -A.s;
        A.tg.set(A.s * 0.25, 1.04 + 0.05 * sw * run - 0.06 * (1 - run), -0.08 - 0.2 * sw * run);
        if (!S.shotB) A.tg.set(0.13, 1.66, -0.2);                        // a hand up against the heat
        if (gr > 0.01 && S.shotB) {
          v.set(PAR_IN + 0.06, o.y + PAR_H + 0.03, o.z - 0.12); H.body.worldToLocal(v);
          A.tg.lerp(v, gr);
        }
      }
      elbow(A.sh, A.tg, 0.3, 0.28, A.pole, A.el, tmp);
      W.layLimb(A.up, A.sh, A.el, 0.066); W.layLimb(A.fore, A.el, A.tg, 0.054);
      aimHand(W, A.hand, A.el, A.tg);
    });
  }

  function poseHim(W, dt) {
    var M = W.him, tmp = W.v2, reach = S.reachK, hug = S.hugK, dive = S.diveK, call = S.callK;
    var beck = 0.5 + 0.5 * Math.sin(S.clock * 2.6), brace = S.warnK * (1 - reach);
    M.g.position.set(HIM[0], HIM[1] - 0.06 * brace, lerp(HIM[2], DIVE_Z, smooth(0, 0.6, dive)));
    M.g.rotation.x = 0.14 * reach * (1 - hug) + 0.1 * brace + 1.3 * dive;   // in the fall he throws himself down at the edge
    M.arms.forEach(function (A) {
      if (A.s > 0) A.tg.set(lerp(0.32, 0.48, beck), lerp(1.35, 1.82, beck), 0.32);    // calling her on
      else A.tg.set(-0.42, 1.28, 0.3);                                                 // an arm out to her
      if (brace > 0) { tmp.set(A.s * 0.55, 1.02, 0.12); A.tg.lerp(tmp, brace); }    // when the ground shakes, his balance
      if (reach > 0) { tmp.set(A.s * 0.42, 1.45, 0.55); A.tg.lerp(tmp, reach); }
      if (hug > 0) { tmp.set(A.s * 0.12, 1.27 + (A.s > 0 ? 0.05 : 0), 0.25); A.tg.lerp(tmp, hug); }
      if (dive > 0 && A.s > 0) { tmp.set(0.12, 1.55, 0.95); A.tg.lerp(tmp, dive); }  // down over the edge, after her coat
      if (call > 0 && A.s > 0) { tmp.set(0.18, 1.7, 0.75); A.tg.lerp(tmp, call * 0.4); }
      elbow(A.sh, A.tg, 0.31, 0.29, A.pole, A.el, tmp);
      W.layLimb(A.up, A.sh, A.el, 0.078); W.layLimb(A.fore, A.el, A.tg, 0.064);
      aimHand(W, A.hand, A.el, A.tg);
    });
    M.held.visible = hug > 0.5;
    W.reachGlow.material.opacity = S.reachHint * (0.32 + 0.1 * Math.sin(S.clock * 5));
  }

  function poseCamera(W, R, dt) {
    var c = W.cam, o = W.o, tp = W.tp, tl = W.tl, fov = R.fov, roll = 0, k = 1 - Math.exp(-dt * 6), cam = W.camera;
    if (S.stage === 'fall' && S.t > 0) {
      var tt = Math.max(0, S.t - 0.9), drop = fallDrop(S.t), pitch = lerp(S.pitch0, 1.12, smooth(0, 4.6, tt));
      roll = 0.16 * smooth(0, 6, tt); fov = lerp(R.fp, R.fp + 12, smooth(0, 5, tt));
      var out = 2.6 * smooth(0, 6, tt);   // the stones tip her outwards: looking up, the side of the bridge and its arches
      tp.set(W.fallEye.x + out, W.fallEye.y - drop, W.fallEye.z + 0.5 * smooth(0, 6, tt));
      tl.set(tp.x - 0.1 - 0.6 * out, tp.y + Math.sin(pitch) * 10, tp.z - Math.cos(pitch) * 10);
      c.p.copy(tp); c.l.copy(tl); c.fov = fov; c.roll = roll;
    } else {
      if (!S.shotB) {   // the whole bridge from the gorge, the turret smoking on its crag
        var push = smooth(0, 5.2, S.t);
        if (R.narrow) { tp.set(84 - 5 * push, 2 + 1.5 * push, -12); tl.set(0, -5, -12); fov = 84; }
        else { tp.set(52 - 5 * push, 1 + 1.5 * push, -9); tl.set(0, -4, -12); fov = 60; }
      } else {
        // the camera rides out over the gorge, above and behind her right shoulder: the side of the bridge, its arches and
        // the drop to the riverbed are in the picture. It follows the calm line of the deck: it never trembles with it
        var trem0 = S.trem; S.trem = 0; bridgeAt(S.u, o); S.trem = trem0;
        var hx = o.x + LANE, lean = smooth(0.06, 0.22, S.u);
        tp.set(hx + R.cs * lerp(R.c0, 1, lean), o.y + R.ch, Math.min(o.z + R.cb, 0.4));   // never back over the crag
        tl.set(hx + R.lx, o.y - R.cl, o.z - 9);
        fov = R.fov + 2 * S.vK; roll = 0;
        if (S.fpK > 0) {
          var e = S.fpK;
          tp.set(lerp(tp.x, hx + 0.02, e), lerp(tp.y, o.y + 1.6, e), lerp(tp.z, o.z + 0.45, e));   // her eyes, a half step back: the gap is in the picture
          tl.set(lerp(tl.x, HIM[0] + 0.15, e), lerp(tl.y, LOOKY, e), lerp(tl.z, HIM[2], e));
          fov = lerp(fov, R.fp, e); roll *= 1 - 0.6 * e;
        }
      }
      if (!c.set || S.snap) { c.p.copy(tp); c.l.copy(tl); c.fov = fov; c.roll = roll; c.set = true; S.snap = false; }
      else { c.p.lerp(tp, k); c.l.lerp(tl, k); c.fov += (fov - c.fov) * k; c.roll += (roll - c.roll) * k; }
    }
    cam.position.copy(c.p); cam.up.set(0, 1, 0); cam.lookAt(c.l); cam.rotateZ(c.roll);
    if (Math.abs(cam.fov - c.fov) > 0.01) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
    cam.updateMatrixWorld(true);
  }

  // her forearms in the camera's own space: the right hand with the case, the left arm holding the disc to her chest
  function poseHands(W, R, dt) {
    var F = W.fp, show = S.fpShow, g = S.gather, th = S.fpThrown, sink = S.fpSink, sinkD = S.discSink, nar = R.narrow;
    F.g.visible = show > 0.01 && (sink < 0.99 || sinkD < 0.99);
    if (!F.g.visible) return;
    var low = (1 - show) * 0.5;
    var cx = (nar ? 0.1 : 0.2) + 0.1 * g, cy = (nar ? -0.4 : -0.27) - 0.08 * g - low - sink * 0.8, cz = (nar ? -1.0 : -0.9) + 0.2 * g;
    F.cs.visible = th < 0.5 && !S.caseAway;
    F.cs.position.set(cx, cy, cz); F.cs.rotation.set(0.25, 0.3 * g, 0.55 - 0.35 * g);
    var dx = nar ? -0.1 : -0.2, dy = (nar ? -0.5 : -0.4) - low - sinkD * 0.8, dz = nar ? -0.85 : -0.8;
    F.disc.position.set(dx, dy, dz); F.disc.rotation.set(1.12, 0, 0.2);
    F.arms.forEach(function (A) {
      var wx, wy, wz;
      if (A.s > 0) {
        wx = cx + 0.03; wy = cy - 0.05; wz = cz + 0.05;
        if (th > 0) { wx = lerp(wx, nar ? 0.08 : 0.16, th); wy = lerp(wy, (nar ? -0.32 : -0.2) - sink * 0.8, th); wz = lerp(wz, nar ? -1.15 : -1.05, th); }
        A.a.set((nar ? 0.3 : 0.5) + 0.1 * g, wy - 0.45, (nar ? -0.8 : -0.7) + 0.1 * g);
      } else {
        wx = dx + 0.12; wy = dy + 0.01; wz = dz + 0.02;
        A.a.set(nar ? -0.42 : -0.62, wy - 0.12, dz + 0.12);
      }
      A.b.set(wx, wy, wz);
      W.layLimb(A.up, A.a, A.b, 0.042);
      var open = A.s > 0 ? th : 0;
      A.hand.visible = open < 0.5; A.open.visible = open >= 0.5;
      aimHand(W, open < 0.5 ? A.hand : A.open, A.a, A.b);
      A.cuff.position.copy(A.b); A.cuff.quaternion.copy(W.q1).multiply(W.qFlip);
    });
    // where the case leaves her hand, in the world
    W.handAt.set(cx, cy + 0.02, cz).applyMatrix4(W.camera.matrixWorld);
  }

  // where the case is at `s` (0 her hand … 1 the end of its flight)
  function flightPoint(f, s, out) {
    out.x = lerp(f.sx, f.ex, s); out.z = lerp(f.sz, f.ez, s); out.y = lerp(f.sy, f.ey, s) + f.h * 4 * s * (1 - s);
    return out;
  }
  function need() { return [0.5, 0.4, 0.3, 0.12][Math.min(3, S.shortN)]; }   // each short throw asks a little less of the next
  function planFlight(power, ang, from) {
    var p = clamp(power, 0, 1), a = clamp(ang, -0.5, 0.5), reach = p >= need();
    var tx = HIM[0], ty = 1.3, tz = HIM[2] + 0.3, dx = tx - from.x, dz = tz - from.z, D = Math.sqrt(dx * dx + dz * dz) || 1, f = { sx: from.x, sy: from.y, sz: from.z, reach: reach, p: p, a: a };
    if (reach) { f.ex = tx + clamp(Math.tan(a) * 0.8, -0.3, 0.3); f.ey = ty; f.ez = tz; f.h = 0.9 - 0.45 * smooth(need(), 1, p); f.dur = 1.3 - 0.25 * smooth(need(), 1, p); f.hang = 1; }
    else {
      var Rg = D * (0.2 + 0.5 * p / Math.max(0.3, need())), ca = Math.cos(a), sa = Math.sin(a), ux = dx / D, uz = dz / D;
      f.ex = from.x + (ux * ca - uz * sa) * Rg * 1.25; f.ez = from.z + (uz * ca + ux * sa) * Rg * 1.25; f.ey = from.y - 9; f.h = 0.5 + p * 0.8; f.dur = 1.5; f.hang = 0.8;
    }
    return f;
  }

  function poseCase(W) {
    var f = S.flight, v = W.v3, i;
    W.flying.visible = false; W.trail.material.opacity = 0; W.arc.visible = false;
    if (S.stage === 'throw' && S.sub === 'aim' && S.power > 0.04 && W.fp.g.visible) {
      var pf = planFlight(S.power, S.angle, W.handAt), reach = pf.reach;
      for (i = 0; i < W.ARC; i++) {
        var s = (i + 1) / W.ARC * (reach ? 1 : 0.86); flightPoint(pf, s, v);
        W.arcPos[i * 3] = v.x; W.arcPos[i * 3 + 1] = v.y; W.arcPos[i * 3 + 2] = v.z;
        var pulse = 0.55 + 0.45 * Math.sin(S.clock * 7 - i * 0.55), fade = (reach ? 1 : 1 - smooth(0.45, 0.86, s)) * smooth(0, 0.12, s) * (0.5 + 0.5 * pulse);
        W.arcCol[i * 3] = fade * (reach ? 1 : 0.8); W.arcCol[i * 3 + 1] = fade * (reach ? 0.82 : 0.78); W.arcCol[i * 3 + 2] = fade * (reach ? 0.45 : 0.85);
      }
      W.arc.geometry.attributes.position.needsUpdate = true; W.arc.geometry.attributes.color.needsUpdate = true; W.arc.visible = true;
      S.reachHint += ((reach ? 1 : 0) - S.reachHint) * 0.2;
    } else S.reachHint *= 0.85;
    if (f && (S.sub === 'flight' || S.sub === 'steady')) {
      flightPoint(f, f.s, v);
      W.flying.visible = true; W.flying.position.copy(v); W.flying.rotation.set(f.s * 5.2, 0.4, Math.PI / 2 + f.s * 2.1);
      W.trail.position.copy(v); W.trail.material.opacity = 0.22 * (S.sub === 'steady' ? 1 + S.breath : 1); W.trail.scale.setScalar(clamp(v.distanceTo(W.camera.position) * 0.075, 0.12, 0.85));
    }
  }

  // her loose maps: out of her coat as she goes, and up into the dust, turning (they fall slower than she does)
  function poseSheets(W) {
    var on = S.stage === 'fall' && S.t > 1.0, E = W.fallEye, drop = fallDrop(S.t);
    W.sheets.forEach(function (p, i) {
      var tt = S.t - 1.0 - p.d;
      p.m.visible = on && tt > 0;
      if (!p.m.visible) return;
      p.m.position.set(E.x + p.ox + p.w * tt * 0.9 + 0.12 * Math.sin(tt * 3 + i), E.y + p.oy - drop * 0.22 + p.lift * tt, E.z + p.oz - 0.25 * tt);
      p.m.rotation.set(p.sp[0] * tt + i, p.sp[1] * tt, p.sp[2] * tt + i * 0.7);
    });
  }

  // sparks and smoke from the turret, dust from the stones, sand across the bridge, the veils of the storm
  function air(W, dtS, dt) {
    var cam = W.camera.position, i, still = S.mode !== 'live', TU = W.TUR;
    if (W.sparks && dtS > 0) {
      W.emitA += dtS * (W.lowPower ? 6 : 12);
      while (W.emitA >= 1) {
        W.emitA -= 1;
        W.sparks.emit({ x: TU[0] + (Math.random() - 0.5) * 1.4, y: TU[1] + 5.4 + Math.random() * 1.5, z: TU[2] + (Math.random() - 0.5) * 1.4 }, 1,
          { color: Math.random() < 0.3 ? 0xffd27a : 0xff8a30, size: [0.06, 0.16], grow: 0.5, spread: 0.4, speed: [0.3, 1.6], up: [1, 3.6], life: [1.6, 3.4], alpha: 0.9, gravity: 0.25, drag: 0.4, fadeIn: 0.05, evenReduced: still });
      }
      // embers of the turret, carried on the wind across the bridge and past her (a few, never a swarm)
      if (S.shotB && S.stage !== 'fall') {
        W.emitE = (W.emitE || 0) + dtS * (W.lowPower ? 3 : 5);
        while (W.emitE >= 1) {
          W.emitE -= 1;
          W.sparks.emit({ x: cam.x - 9 + Math.random() * 6, y: cam.y - 2 + Math.random() * 5, z: cam.z - 2 - Math.random() * 14 }, 1,
            { color: Math.random() < 0.4 ? 0xffc060 : 0xff7a28, size: [0.03, 0.07], grow: 0, spread: 0.2, speed: [0.2, 0.6], dir: { x: 3.5, z: -0.6 }, up: [-0.2, 0.6], life: [2.2, 3.6], alpha: 0.95, gravity: -0.05, drag: 0.05, fadeIn: 0.15, evenReduced: still });
        }
      }
      W.sparks.update(dtS, W.camera, W.renderer);
    }
    if (W.smoke && dtS > 0) {
      W.emitC += dtS * 7;
      while (W.emitC >= 1) {
        W.emitC -= 1;
        W.smoke.emit({ x: TU[0] + (Math.random() - 0.5) * 1.2, y: TU[1] + 6.5 + Math.random() * 1.5, z: TU[2] + (Math.random() - 0.5) * 1.2 }, 1,
          { color: Math.random() < 0.5 ? 0x3a2a22 : 0x524036, size: [2.2, 4.2], grow: 3.2, spread: 1.0, speed: [0.3, 1.0], up: [1.8, 3.4], life: [6, 10], alpha: 0.55, gravity: 0.2, drag: 0.2, fadeIn: 0.25, evenReduced: still });
      }
      W.smoke.update(dtS, W.camera, W.renderer);
    }
    if (W.dust && dtS > 0) {
      // in a tremor, dust and grit come out of the joints of the arches
      if (S.trem > 0.3 && S.stage === 'run' && Math.random() < S.trem * dtS * 30) {
        var zz = -L * S.u - 2 - Math.random() * 12;
        W.dust.emit({ x: (Math.random() < 0.5 ? -1 : 1) * (W2 + 0.1), y: -0.7 - Math.random() * 3, z: zz }, 2, { color: 0xc08a5c, size: [0.4, 1.0], grow: 1.4, spread: 0.3, speed: [0.1, 0.4], up: [-0.6, 0.2], life: [1.4, 2.6], alpha: 0.5, gravity: 0.4, drag: 0.6, fadeIn: 0.1, evenReduced: still });
      }
      W.dust.update(dtS, W.camera, W.renderer);
    }
    // the sand lives in a box that travels with the camera; in the fall it goes up past the lens
    var sp = W.sandPos, rise = S.stage === 'fall' ? smooth(0.6, 2.5, S.t) : 0, vx = 8 * (1 - 0.5 * rise), vy = lerp(-0.3, 2.2, rise), vz = -1.2, tt = S.bt;
    for (i = 0; i < W.NSAND; i++) {
      var k = i * 3, sd = W.sandSeed[i];
      sp[k] += (vx * (0.6 + sd * 0.8) + Math.sin(tt * 1.7 + sd * 40) * 0.8) * dtS; sp[k + 1] += (vy * (0.5 + sd) + Math.sin(tt * 2.3 + sd * 70) * 0.35) * dtS; sp[k + 2] += vz * dtS;
      var rx = sp[k] - cam.x, ry = sp[k + 1] - cam.y, rz = sp[k + 2] - cam.z;
      if (rx > 11) sp[k] -= 22; else if (rx < -11) sp[k] += 22;
      if (ry > 7) sp[k + 1] -= 14; else if (ry < -7) sp[k + 1] += 14;
      if (rz > 6) sp[k + 2] -= 32; else if (rz < -26) sp[k + 2] += 32;
      if (rx * rx + ry * ry + rz * rz < 1.6) sp[k + 1] += ry < 0 ? -3 : 3;
    }
    W.sand.geometry.attributes.position.needsUpdate = true;
    W.sand.material.opacity = 0.8 * (1 - 0.4 * S.bloomUp);
    for (i = 0; i < W.veils.length; i++) { var vl = W.veils[i]; vl.position.x += vl.userData.v * dtS; if (vl.position.x > 70) vl.position.x -= 140; }
  }

  // ---------------------------------------------------------------------
  // 3. THE PLATES WITHOUT WEBGL: four small paintings, gradients and silhouettes
  // ---------------------------------------------------------------------
  function paintPlate(cv, n) {
    var g = cv.getContext('2d'), w = cv.width, h = cv.height, m = Math.min(w, h), i, gr, r = function (k) { return hash1(k * 3.7 + n * 19); };
    if (!g) return;
    var STONE = '#e2bd8e', SHADE = '#a8764c', DARK = '#3a2216';
    var duskSky = function (top, hz) {
      gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, top || '#6e3420'); gr.addColorStop(hz * 0.6, '#9a4e2c'); gr.addColorStop(hz, '#c4784a'); gr.addColorStop(Math.min(1, hz + 0.1), '#a85e36'); gr.addColorStop(1, '#5e2c18');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    };
    var dots = function (count, col, y0, y1, size) { g.fillStyle = col; for (i = 0; i < count; i++) { g.globalAlpha = 0.25 + 0.6 * r(i + 500); g.beginPath(); g.arc(r(i) * w, lerp(y0, y1, r(i + 100)) * h, size * (0.5 + r(i + 300)) * m / 900, 0, 7); g.fill(); } g.globalAlpha = 1; };
    var streaks = function (count, y0, y1) {   // the storm blowing across: long pale strokes
      g.lineCap = 'round';
      for (i = 0; i < count; i++) { var y = lerp(y0, y1, r(i + 700)) * h, x = r(i + 800) * w * 1.2 - 0.1 * w, l = (0.1 + 0.3 * r(i + 900)) * w; g.strokeStyle = 'rgba(236,180,128,' + (0.05 + 0.12 * r(i + 950)).toFixed(3) + ')'; g.lineWidth = (2 + 10 * r(i + 990)) * m / 900; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - l * 0.04); g.stroke(); }
    };
    var haze = function (y0, y1, a) { gr = g.createLinearGradient(0, y0 * h, 0, y1 * h); gr.addColorStop(0, 'rgba(176,100,60,0)'); gr.addColorStop(1, 'rgba(176,100,60,' + a + ')'); g.fillStyle = gr; g.fillRect(0, y0 * h, w, (y1 - y0) * h); };
    var crag = function (pts, col) { g.fillStyle = col; g.beginPath(); g.moveTo(pts[0][0] * w, pts[0][1] * h); for (i = 1; i < pts.length; i++) g.lineTo(pts[i][0] * w, pts[i][1] * h); g.closePath(); g.fill(); };
    var smokePlume = function (x, y, sc) { for (i = 0; i < 16; i++) { var k = i / 15; g.fillStyle = 'rgba(' + Math.round(50 + 30 * k) + ',' + Math.round(38 + 24 * k) + ',' + Math.round(30 + 20 * k) + ',' + (0.55 - 0.32 * k).toFixed(2) + ')'; g.beginPath(); g.arc(x + k * k * sc * 3.4 + (r(i) - 0.5) * sc * 0.2, y - k * sc * 1.5 - (r(i + 20) - 0.5) * sc * 0.2, sc * (0.12 + 0.42 * k), 0, 7); g.fill(); } };
    // the Southern Bridge in elevation: two rows of round arches, the upper on the lower
    var elevation = function (x0, x1, yDeck, yFloor) {
      var len = x1 - x0, bay = len / 5, yMid = yDeck + (yFloor - yDeck) * 0.46, path = function (ya, yb, inset, spring) {
        g.rect(x0, ya, len, yb - ya);
        for (var k = 0; k < 5; k++) { var a0 = x0 + k * bay + bay * inset, a1 = x0 + (k + 1) * bay - bay * inset, rr = (a1 - a0) / 2, ys = ya + (yb - ya) * spring; g.moveTo(a0, yb); g.lineTo(a0, ys); g.arc(a0 + rr, ys, rr, Math.PI, 0, false); g.lineTo(a1, yb); g.closePath(); }
      };
      g.save();
      g.beginPath(); path(yDeck, yMid, 0.1, 0.36); path(yMid + (yFloor - yDeck) * 0.012, yFloor, 0.14, 0.3);
      g.fillStyle = STONE; g.fill('evenodd');
      g.clip('evenodd');
      g.strokeStyle = 'rgba(120,76,44,0.32)'; g.lineWidth = Math.max(1, m / 900);
      for (var c = 0; c < 40; c++) { var yy = lerp(yDeck, yFloor, c / 40); g.beginPath(); g.moveTo(x0, yy); g.lineTo(x1, yy); g.stroke(); }
      gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(90,50,30,0.25)'); gr.addColorStop(0.5, 'rgba(90,50,30,0)'); gr.addColorStop(1, 'rgba(90,50,30,0.3)'); g.fillStyle = gr; g.fillRect(x0, yDeck, len, yFloor - yDeck);
      g.restore();
      g.fillStyle = SHADE; g.fillRect(x0 - len * 0.01, yMid - (yFloor - yDeck) * 0.004, len * 1.02, (yFloor - yDeck) * 0.02);   // the string course
      g.fillStyle = '#d6aa7a'; g.fillRect(x0, yDeck - (yFloor - yDeck) * 0.035, len, (yFloor - yDeck) * 0.035);                 // the parapet
    };
    var figure = function (x, y, sc, armsOut) {   // a small dark figure standing (sc = its height in pixels)
      g.fillStyle = DARK; g.strokeStyle = DARK; g.lineCap = 'round';
      g.beginPath(); g.ellipse(x, y - sc * 0.9, sc * 0.09, sc * 0.1, 0, 0, 7); g.fill();
      g.beginPath(); g.moveTo(x - sc * 0.13, y - sc * 0.78); g.lineTo(x + sc * 0.13, y - sc * 0.78); g.lineTo(x + sc * 0.16, y - sc * 0.32); g.lineTo(x - sc * 0.16, y - sc * 0.32); g.fill();
      g.lineWidth = sc * 0.08; g.beginPath(); g.moveTo(x - sc * 0.07, y - sc * 0.34); g.lineTo(x - sc * 0.08, y); g.moveTo(x + sc * 0.07, y - sc * 0.34); g.lineTo(x + sc * 0.08, y);
      if (armsOut) { g.moveTo(x - sc * 0.12, y - sc * 0.72); g.lineTo(x - sc * 0.46, y - sc * 0.58); g.moveTo(x + sc * 0.12, y - sc * 0.72); g.lineTo(x + sc * 0.46, y - sc * 0.58); }
      else { g.moveTo(x + sc * 0.12, y - sc * 0.72); g.lineTo(x + sc * 0.3, y - sc * 1.05); g.moveTo(x - sc * 0.12, y - sc * 0.72); g.lineTo(x - sc * 0.32, y - sc * 0.5); }
      g.stroke();
    };
    if (n === 1) {
      duskSky('#6a3220', 0.55);
      gr = g.createRadialGradient(0.62 * w, 0.06 * h, 0, 0.62 * w, 0.06 * h, m * 0.45); gr.addColorStop(0, 'rgba(255,236,196,0.55)'); gr.addColorStop(1, 'rgba(255,236,196,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      crag([[0, 0.6], [0.12, 0.52], [0.3, 0.58], [0.48, 0.5], [0.66, 0.56], [0.86, 0.49], [1, 0.55], [1, 0.7], [0, 0.7]], 'rgba(132,66,38,0.7)');
      haze(0.4, 0.75, 0.55);
      var x0 = 0.25 * w, x1 = 0.79 * w, yD = 0.53 * h, yF = 0.95 * h;
      g.fillStyle = '#d4a06c'; g.fillRect(0, 0.93 * h, w, 0.07 * h);                                   // the dry riverbed
      g.beginPath(); g.ellipse(0.52 * w, 0.95 * h, 0.16 * w, 0.03 * h, 0, Math.PI, 0); g.fill();         // the dune under the middle arches
      elevation(x0, x1, yD, yF);
      crag([[0, 0.5], [0.08, 0.46], [0.2, 0.47], [0.255, 0.53], [0.27, 1], [0, 1]], '#7a3c22');            // her crag
      crag([[0.775, 0.53], [0.8, 0.5], [0.9, 0.44], [1, 0.42], [1, 1], [0.79, 1]], '#743820');              // the far side
      // the observatory: the tower, the dome, the high turret smoking
      var tx = 0.12 * w, ty = 0.47 * h, tw = 0.09 * w, th2 = 0.1 * h;
      g.fillStyle = '#c99c6c'; g.fillRect(tx - tw / 2, ty - th2, tw, th2);
      g.fillStyle = '#5e4a30'; g.beginPath(); g.ellipse(tx, ty - th2, tw * 0.5, tw * 0.42, 0, Math.PI, 0); g.fill();
      g.fillStyle = '#c29468'; g.fillRect(tx - tw * 0.42, ty - th2 - tw * 0.85, tw * 0.22, tw * 0.75);
      g.fillStyle = '#4a3420'; g.beginPath(); g.moveTo(tx - tw * 0.46, ty - th2 - tw * 0.85); g.lineTo(tx - tw * 0.31, ty - th2 - tw * 1.1); g.lineTo(tx - tw * 0.16, ty - th2 - tw * 0.85); g.fill();
      g.fillStyle = '#ffb04a'; g.fillRect(tx - tw * 0.35, ty - th2 - tw * 0.6, tw * 0.07, tw * 0.14); g.fillRect(tx - tw * 0.35, ty - th2 - tw * 0.35, tw * 0.07, tw * 0.14);
      smokePlume(tx - tw * 0.31, ty - th2 - tw * 1.1, m * 0.16);
      figure(x0 + (x1 - x0) * 0.04, yD - (yF - yD) * 0.035, m * 0.03, false);                            // her, at the bridge head
      figure(x0 + (x1 - x0) * 0.59, yD - (yF - yD) * 0.035, m * 0.032, true);                            // him, beyond the middle arch
      streaks(46, 0.05, 0.95); dots(110, '#f2c894', 0, 1, 1.6);
    } else if (n === 2 || n === 3) {
      duskSky('#7a3a22', 0.46);
      var vx = 0.48 * w, vy = 0.44 * h;
      crag([[0.2, 0.46], [0.32, 0.4], [0.44, 0.43], [0.52, 0.38], [0.66, 0.42], [0.8, 0.39], [0.8, 0.47], [0.2, 0.47]], 'rgba(120,58,32,0.75)');
      haze(0.3, 0.55, 0.5);
      if (n === 2) {
        // the deck running away to him, the parapets on both hands
        g.fillStyle = '#d8b07e'; g.beginPath(); g.moveTo(0.02 * w, h); g.lineTo(vx - 0.03 * w, vy + 0.01 * h); g.lineTo(vx + 0.03 * w, vy + 0.01 * h); g.lineTo(0.98 * w, h); g.fill();
        g.strokeStyle = 'rgba(110,70,40,0.35)'; g.lineWidth = Math.max(1, m / 700);
        for (i = 1; i < 18; i++) { var e = Math.pow(i / 18, 2.2), yy = lerp(vy + 0.01 * h, h, e), half = lerp(0.03 * w, 0.48 * w, e); g.beginPath(); g.moveTo(vx - half, yy); g.lineTo(vx + half, yy); g.stroke(); }
        g.beginPath(); g.moveTo(vx, vy + 0.01 * h); g.lineTo(0.5 * w, h); g.stroke();
        g.fillStyle = '#c99868'; g.beginPath(); g.moveTo(0, 0.74 * h); g.lineTo(vx - 0.03 * w, vy - 0.005 * h); g.lineTo(vx - 0.03 * w, vy + 0.012 * h); g.lineTo(0.02 * w, h); g.lineTo(0, h); g.fill();
        g.fillStyle = '#e2bc8a'; g.beginPath(); g.moveTo(w, 0.66 * h); g.lineTo(vx + 0.03 * w, vy - 0.005 * h); g.lineTo(vx + 0.03 * w, vy + 0.012 * h); g.lineTo(0.98 * w, h); g.lineTo(w, h); g.fill();
        figure(vx - 0.004 * w, vy + 0.012 * h, m * 0.06, true);
        // her, from behind, steadying herself on the right-hand parapet, the case across her back
        var hx = 0.64 * w, hy = 0.9 * h, s2 = m * 0.4;
        g.fillStyle = '#2a1c18'; g.beginPath(); g.moveTo(hx - s2 * 0.2, hy); g.lineTo(hx - s2 * 0.17, hy - s2 * 0.62); g.quadraticCurveTo(hx, hy - s2 * 0.74, hx + s2 * 0.17, hy - s2 * 0.62); g.lineTo(hx + s2 * 0.2, hy); g.fill();
        g.fillStyle = '#4a2c1c'; g.beginPath(); g.ellipse(hx, hy - s2 * 0.82, s2 * 0.085, s2 * 0.105, 0, 0, 7); g.fill();
        g.fillStyle = '#23469c'; g.fillRect(hx - s2 * 0.08, hy - s2 * 0.72, s2 * 0.16, s2 * 0.05);
        g.strokeStyle = '#2a1c18'; g.lineWidth = s2 * 0.07; g.lineCap = 'round'; g.beginPath(); g.moveTo(hx + s2 * 0.15, hy - s2 * 0.58); g.lineTo(hx + s2 * 0.34, hy - s2 * 0.42); g.stroke();
        g.strokeStyle = '#8d93a0'; g.lineWidth = s2 * 0.06; g.beginPath(); g.moveTo(hx + s2 * 0.12, hy - s2 * 0.66); g.lineTo(hx - s2 * 0.12, hy - s2 * 0.28); g.stroke();
        g.strokeStyle = '#c79a48'; g.lineWidth = s2 * 0.068; g.lineCap = 'butt'; g.beginPath(); g.moveTo(hx + s2 * 0.12, hy - s2 * 0.66); g.lineTo(hx + s2 * 0.1, hy - s2 * 0.62); g.moveTo(hx - s2 * 0.1, hy - s2 * 0.32); g.lineTo(hx - s2 * 0.12, hy - s2 * 0.28); g.stroke();
      } else {
        // the broken edge ahead, him on it with both arms out; the gap; the stones under her tilting away
        var ey = 0.6 * h;
        g.fillStyle = '#d8b07e'; g.fillRect(0.12 * w, ey - 0.04 * h, 0.76 * w, 0.04 * h);
        g.fillStyle = '#b8895a'; g.beginPath(); g.moveTo(0.12 * w, ey); for (i = 0; i <= 12; i++) g.lineTo(lerp(0.12, 0.88, i / 12) * w, ey + (0.04 + 0.05 * r(i + 60)) * h); g.lineTo(0.88 * w, ey); g.fill();
        g.fillStyle = '#c99868'; g.fillRect(0.06 * w, ey - 0.1 * h, 0.07 * w, 0.1 * h); g.fillRect(0.87 * w, ey - 0.1 * h, 0.07 * w, 0.1 * h);
        figure(0.5 * w, ey - 0.04 * h, m * 0.34, true);
        gr = g.createLinearGradient(0, ey + 0.05 * h, 0, h); gr.addColorStop(0, 'rgba(90,44,24,0.9)'); gr.addColorStop(1, 'rgba(150,84,48,0.6)'); g.fillStyle = gr; g.fillRect(0, ey + 0.08 * h, w, h);
        for (i = 0; i < 9; i++) { g.save(); g.translate(r(i + 30) * w, lerp(0.72, 0.98, r(i + 40)) * h); g.rotate((r(i + 50) - 0.5) * 1.5); g.fillStyle = r(i) > 0.5 ? '#c99868' : '#a8764c'; var bs = m * (0.03 + 0.06 * r(i + 70)); g.fillRect(-bs, -bs * 0.6, bs * 2, bs * 1.2); g.restore(); }
        // her hands: the case in the right, the disc held to her chest in the left
        var cw = Math.min(0.5 * w, 0.6 * m);
        g.save(); g.translate(0.66 * w, 0.88 * h); g.rotate(-0.5);
        g.fillStyle = '#8d93a0'; g.fillRect(-cw / 2, -cw * 0.08, cw, cw * 0.16); g.fillStyle = '#c79a48'; g.fillRect(-cw / 2 - cw * 0.02, -cw * 0.09, cw * 0.09, cw * 0.18); g.fillRect(cw / 2 - cw * 0.07, -cw * 0.09, cw * 0.09, cw * 0.18);
        g.fillStyle = '#c4906e'; g.beginPath(); g.ellipse(cw * 0.05, cw * 0.06, cw * 0.075, cw * 0.1, -0.3, 0, 7); g.fill();
        g.strokeStyle = '#5d4c46'; g.lineWidth = cw * 0.15; g.lineCap = 'round'; g.beginPath(); g.moveTo(cw * 0.08, cw * 0.16); g.lineTo(cw * 0.3, cw * 0.7); g.stroke();
        g.restore();
        var dxp = 0.2 * w, dyp = 0.84 * h, dr = 0.15 * m;
        g.strokeStyle = '#5d4c46'; g.lineWidth = cw * 0.15; g.lineCap = 'round'; g.beginPath(); g.moveTo(-0.05 * w, h); g.lineTo(dxp + dr * 0.5, dyp + dr * 0.3); g.stroke();   // the arm under it
        gr = g.createRadialGradient(dxp - dr * 0.3, dyp - dr * 0.3, 2, dxp, dyp, dr); gr.addColorStop(0, '#f6d58c'); gr.addColorStop(1, '#8a6024'); g.fillStyle = gr; g.beginPath(); g.ellipse(dxp, dyp, dr, dr * 0.62, -0.2, 0, 7); g.fill();
        g.strokeStyle = 'rgba(70,42,12,0.7)'; g.lineWidth = Math.max(1, m / 500); [0.8, 0.55].forEach(function (k) { g.beginPath(); g.ellipse(dxp, dyp, dr * k, dr * 0.62 * k, -0.2, 0, 7); g.stroke(); });
        g.fillStyle = '#c4906e'; g.beginPath(); g.ellipse(dxp + dr * 0.75, dyp + dr * 0.1, dr * 0.2, dr * 0.26, 0.4, 0, 7); g.fill();   // her fingers on its rim
      }
      streaks(40, 0.05, 1); dots(90, '#f2c894', 0.1, 1, 2.2);
    } else {
      // looking up as she falls: the red sky, the sun a pale coin, the broken arches above and him small at the edge
      gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#c87e4e'); gr.addColorStop(0.5, '#a85a34'); gr.addColorStop(1, '#6a321c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      gr = g.createRadialGradient(0.22 * w, 0.14 * h, 0, 0.22 * w, 0.14 * h, m * 0.4); gr.addColorStop(0, 'rgba(255,240,206,0.8)'); gr.addColorStop(0.12, 'rgba(255,230,190,0.35)'); gr.addColorStop(1, 'rgba(255,220,170,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      // the far side of the bridge above her, in shade: the upper row of arches, the sky through them, its broken end on the
      // left where the middle arch was, and him lying at the edge with an arm down after her
      var by = 0.5 * h, bx = 0.4 * w;
      g.save(); g.beginPath();
      g.moveTo(bx, 0); g.lineTo(w, 0); g.lineTo(w, by);
      for (i = 0; i <= 8; i++) g.lineTo(lerp(w, bx + 0.03 * w, i / 8), by + (r(i + 80) - 0.5) * 0.02 * h);
      for (i = 0; i <= 8; i++) g.lineTo(bx + (r(i + 90) - 0.3) * 0.05 * w, lerp(by, 0, i / 8));
      g.closePath();
      [0.62, 0.88].forEach(function (cx) { var aw = 0.085 * w, ys = 0.22 * h; g.moveTo(cx * w - aw, by); g.lineTo(cx * w - aw, ys); g.arc(cx * w, ys, aw, Math.PI, 0, false); g.lineTo(cx * w + aw, by); g.closePath(); });
      g.fillStyle = '#6e4028'; g.fill('evenodd'); g.clip('evenodd');
      g.strokeStyle = 'rgba(40,20,10,0.35)'; g.lineWidth = Math.max(1, m / 900);
      for (i = 1; i < 16; i++) { g.beginPath(); g.moveTo(bx, i / 16 * by); g.lineTo(w, i / 16 * by); g.stroke(); }
      g.restore();
      g.fillStyle = '#8a5434'; g.fillRect(bx, 0, w - bx, 0.035 * h);                               // the paving's edge and the parapet, far up
      g.fillStyle = '#3a2216'; g.beginPath(); g.ellipse(bx + 0.035 * w, 0.03 * h, m * 0.02, m * 0.018, 0, 0, 7); g.fill();   // him, at the broken edge
      g.strokeStyle = '#3a2216'; g.lineWidth = m * 0.011; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx + 0.03 * w, 0.04 * h); g.lineTo(bx - 0.005 * w, 0.11 * h); g.stroke();
      for (i = 0; i < 7; i++) { g.save(); g.translate(lerp(0.1, 0.9, r(i + 10)) * w, lerp(0.55, 0.92, r(i + 20)) * h); g.rotate(r(i + 30) * 3); var bs2 = m * (0.02 + 0.05 * r(i + 40)); g.fillStyle = '#6a3e24'; g.fillRect(-bs2, -bs2 * 0.6, bs2 * 2, bs2 * 1.2); g.restore(); }
      for (i = 0; i < 8; i++) { g.save(); g.translate(lerp(0.05, 0.38, r(i + 110)) * w + (i % 2) * 0.5 * w, lerp(0.4, 0.9, r(i + 120)) * h); g.rotate(r(i + 130) * 6); var ps = m * (0.025 + 0.02 * r(i + 140)); g.fillStyle = 'rgba(240,228,196,0.92)'; g.fillRect(-ps * 0.8, -ps, ps * 1.6, ps * 2); g.strokeStyle = 'rgba(80,56,30,0.4)'; g.lineWidth = 1; g.strokeRect(-ps * 0.8, -ps, ps * 1.6, ps * 2); g.restore(); }
      haze(0.5, 1, 0.7);
      streaks(50, 0.2, 1); dots(160, '#f2c894', 0.1, 1, 2.6);
    }
  }

  // ---------------------------------------------------------------------
  // 4. THE OVERLAY
  // ---------------------------------------------------------------------
  var HAND = '<svg viewBox="0 0 48 58"><path d="M19 31V9a4 4 0 0 1 8 0v14l2.2-.5a3.6 3.6 0 0 1 4.4 2.4l.4 1.2 1.7-.3a3.4 3.4 0 0 1 3.9 2.6l.3 1.5h1a3.2 3.2 0 0 1 3.1 3.5l-.6 9.1C42.9 49.5 37.8 54 30.8 54h-3c-4.4 0-7.6-1.6-10.4-5.200L8.500 37.200a3.400 3.400 0 0 1 5.200-4.300L19 38z"/></svg>';
  function buildDom() {
    var r = document.createElement('div');
    r.className = 'bm-root'; r.id = 'bridge-memory'; r.tabIndex = -1;
    r.setAttribute('role', 'dialog'); r.setAttribute('aria-modal', 'true'); r.setAttribute('aria-label', 'A memory: the Southern Bridge, autumn 1971');
    r.innerHTML = '<canvas class="bm-canvas" aria-hidden="true"></canvas><canvas class="bm-plate" aria-hidden="true" hidden></canvas>' +
      '<i class="bm-soft"></i><i class="bm-edge"></i><i class="bm-blink"></i>' +
      '<p class="bm-date" aria-hidden="true"></p><p class="bm-name" aria-hidden="true"></p>' +
      '<div class="bm-ghost" aria-hidden="true"><i></i>' + HAND + '<b><span></span><small></small></b></div>' +
      '<i class="bm-dust"></i><i class="bm-white"></i><i class="bm-dawn"></i>' +
      '<div class="bm-lines" aria-hidden="true"><small class="bm-who"></small><p class="bm-line"></p><i class="bm-hold"><b></b></i></div>' +
      '<div class="bm-actions"><button type="button" class="bm-btn bm-go" hidden></button><button type="button" class="bm-btn bm-throw" hidden></button></div>' +
      '<button type="button" class="bm-skip" hidden></button><p class="bm-sr" aria-live="polite"></p>';
    var q = function (c) { return r.querySelector(c); };
    var el = { root: r, canvas: q('.bm-canvas'), plate: q('.bm-plate'), edge: q('.bm-edge'), soft: q('.bm-soft'), blink: q('.bm-blink'), date: q('.bm-date'), name: q('.bm-name'), ghost: q('.bm-ghost'), ghostText: q('.bm-ghost span'), ghostSub: q('.bm-ghost small'),
      dust: q('.bm-dust'), white: q('.bm-white'), dawn: q('.bm-dawn'), lines: q('.bm-lines'), who: q('.bm-who'), line: q('.bm-line'), hold: q('.bm-hold b'), go: q('.bm-go'), 'throw': q('.bm-throw'), skip: q('.bm-skip'), sr: q('.bm-sr') };
    el.date.textContent = 'Autumn 1971.'; el.name.textContent = 'Aurelia!';
    el.go.textContent = 'Go on'; el['throw'].textContent = 'Throw the case'; el.skip.textContent = 'Skip';
    document.body.appendChild(r);
    return el;
  }
  function style(node, prop, v) { var k = '_' + prop; if (node[k] !== v) { node[k] = v; node.style[prop] = v; } }
  function say(text) { if (S && S.el.sr.textContent !== text) S.el.sr.textContent = text; }
  function on(target, type, fn, opts) { target.addEventListener(type, fn, opts); S.listeners.push([target, type, fn, opts]); }

  // the ghost hand: what to do, shown once, with no words but its label
  function ghost(kind) { if (S.ghost.kind !== kind) { S.ghost.kind = kind; S.ghost.t = 0; } }
  function drawGhost(dt) {
    var G = S.ghost, el = S.el, w = S.vw, h = S.vh, m = Math.min(w, h), x = w * 0.5, y = h * 0.74, press = 0, op = 0, text = '', sub = '', keys = !!(window.matchMedia && window.matchMedia('(hover: hover)').matches);
    G.t += dt;
    if (G.kind === 'run') { var c = G.t % 2.6; op = smooth(0, 0.35, G.t); press = smooth(0.3, 0.55, c) * (1 - smooth(2.2, 2.5, c)); y += (1 - press) * -10; text = 'Hold to run'; sub = keys ? 'or hold Space · let go when the ground shakes' : 'let go when the ground shakes'; }
    else if (G.kind === 'letgo') { op = smooth(0, 0.25, G.t); press = 1 - smooth(0.2, 0.5, G.t % 1.4); y += (1 - press) * -26; text = 'Let go'; sub = 'the ground shakes: hold on to the wall'; }
    else if (G.kind === 'throw') {
      var c2 = G.t % 3.1, pull = (S.shortN ? 0.3 : 0.22) * m, k = smooth(0.5, 1.6, c2);
      op = smooth(0, 0.3, c2) * (1 - smooth(2.3, 2.8, c2)); press = smooth(0.2, 0.45, c2) * (1 - smooth(1.9, 2.0, c2));
      y = h * 0.5 + pull * k - (c2 > 2 ? smooth(2, 2.3, c2) * pull * 0.5 : 0); x = w * 0.5 - pull * 0.12 * k;
      text = S.shortN ? 'Pull back further, then let go' : 'Pull back, then let go'; sub = (keys ? 'or hold Space, then let go · ' : '') + 'a gold arc reaches him';
    }
    style(el.ghost, 'opacity', String(+op.toFixed(3)));
    if (op > 0) {
      style(el.ghost, 'transform', 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)');
      el.ghost.style.setProperty('--press', press.toFixed(2));
      if (el.ghostText.textContent !== text) el.ghostText.textContent = text;
      if (el.ghostSub.textContent !== sub) el.ghostSub.textContent = sub;
    }
  }

  // ---------------------------------------------------------------------
  // 5. THE BEATS
  // ---------------------------------------------------------------------
  function enter(stage) {
    S.stage = stage; S.t = 0;
    if (stage !== 'run') { S.pointers = {}; S.keyHold = false; }   // a hand already down when the bridge appears is already running
    S.drag = null; S.keyGather = false;
    var el = S.el;
    el.root.setAttribute('data-stage', stage);
    if (stage === 'fire') {
      S.shotB = false; S.onBridge = 0; S.u = U0; S.v = 0; S.vK = 0; S.snap = true; S.white = 0; S.canvasOn = 0;
      say(NARR.fire);
    } else if (stage === 'run') {
      S.shotB = true; S.onBridge = 1; S.idle = 0;
      say(NARR.run);
    } else if (stage === 'break') {
      S.shotB = true; S.onBridge = 1; S.u = Math.max(S.u, UB); S.ub = S.u; S.trem = 0; S.warnK = 0; S.grip = 0; S.down = 0; S.stumbleT = 0; S.wave.phase = '';
      stopRunLoop();
      hear('stone_break', { volume: 0.9 }, function () { cue('crack', { v: 0.55 }); cue('stone', { dur: 1.6 }); cue('thud'); });
      S.seen.keystone = S.clock;
      if (S.w) { if (S.w.shake) S.w.shake.add(0.8); if (S.w.post) S.w.post.flash(0xfff0d8, 0.45, 0.6); puff(26, 1); }
      say(NARR['break']);
    } else if (stage === 'throw') {
      S.shotB = true; S.onBridge = 1; S.u = Math.max(S.u, UB); S.ub = S.u; S.slow = 0.04; S.fpK = 1; S.fpShow = 1; S.reachK = 1; S.breakK = Math.max(S.breakK, 0.3); S.sub = 'aim'; S.power = 0; S.angle = 0; S.idle = 0; S.fpThrown = 0; S.caseAway = false;
      say(NARR['throw']);
    } else if (stage === 'fall') {
      S.shotB = true; S.slow = 0.05; S.fpK = 1; S.fpShow = 1; S.fpThrown = 1; S.caseAway = true; S.reachK = 1; S.breakK = Math.max(S.breakK, 0.3); S.sub = ''; S.flight = null; S.power = 0;
      ghost('');
      if (S.w) {
        bridgeAt(S.u, S.w.o); S.w.fallEye.set(S.w.o.x + LANE + 0.02, S.w.o.y + 1.6, S.w.o.z + 0.45);
        S.pitch0 = Math.atan2(LOOKY - S.w.fallEye.y, Math.abs(HIM[2] - S.w.fallEye.z));
        if (S.w.dust) S.w.dust.emit({ x: HIM[0], y: 1.3, z: HIM[2] + 0.3 }, 10, { color: 0xd8a878, size: [0.15, 0.4], grow: 0.8, spread: 0.3, speed: [0.3, 1.0], up: [0.2, 0.8], life: [0.6, 1.2], alpha: 0.6, gravity: 0, drag: 0.8, evenReduced: true });
        if (S.w.post) S.w.post.flash(0xffe6b8, 0.14, 0.5);
      }
      hear('case_caught', { volume: 0.9 }, function () { cue('thud'); cue('bell', { f: 1318.5, v: 0.07, len: 1.6 }); });
      S.seen.caught = S.clock;
      say(NARR.fall);
    } else if (stage === 'white') {
      S.white = 1; S.dawn = 0; S.dust = 0; stopRunLoop();
      if (S.w) { disposeWorld(S.w); S.w = null; }
      el.canvas.hidden = true; el.plate.hidden = true;
      ghost(''); el.go.hidden = true; el['throw'].hidden = true;
    } else if (stage === 'lines') {
      S.white = 1; S.dawn = 1; S.line = -1; nextLine();
    } else if (stage === 'clear') {
      S.fade = 1; say('');
    }
  }
  // dust out of the broken arch (and, with `grit`, small stones falling from it)
  function puff(n, grit) {
    var W = S.w; if (!W || !W.dust) return;
    for (var i = 0; i < n; i++) W.dust.emit({ x: (Math.random() - 0.5) * 3.6, y: -0.6 - Math.random() * 3.5, z: -KEY_S - (Math.random() - 0.5) * 5 }, 1,
      { color: Math.random() < 0.5 ? 0xd2a070 : 0xa87048, size: [0.6, 1.6], grow: 1.6, spread: 0.6, speed: [0.2, 1.0], up: [-0.2, 0.8], life: [1.4, 3], alpha: 0.55, gravity: 0.05, drag: 0.5, fadeIn: 0.05, evenReduced: true });
    if (grit) for (var j = 0; j < 18; j++) W.dust.emit({ x: (Math.random() - 0.5) * 3, y: -0.4 - Math.random() * 1.5, z: -KEY_S - (Math.random() - 0.5) * 6 }, 1,
      { color: 0x8a5a38, size: [0.05, 0.14], grow: 0, spread: 0.2, speed: [0, 0.4], up: [-0.5, 0], life: [1.5, 3], alpha: 0.95, gravity: 3, drag: 0.1, evenReduced: true });
  }
  function stopRunLoop() { if (S.runLoop && S.runLoop.stop) { try { S.runLoop.stop(); } catch (e) {} } S.runLoop = null; }
  function holding() { if (S.keyHold) return true; for (var k in S.pointers) return true; return false; }

  var BEAT = {
    // the white of the rock shaking takes the room away; the storm, the turret, the bridge; the date; a blink; her shoulder
    fire: function (dt) {
      var t = S.t, el = S.el;
      S.white = t < 0.5 ? t / 0.5 : 1 - smooth(0.5, 2.0, t);
      S.canvasOn = t >= 0.45 ? 1 : 0;
      style(el.date, 'opacity', String(+(smooth(1.7, 2.6, t) * (1 - smooth(4.0, 4.55, t))).toFixed(3)));
      S.blink = smooth(4.4, 4.62, t) * (1 - smooth(4.66, 5.1, t));
      if (!S.shotB && t >= 4.64) { S.shotB = true; S.onBridge = 1; S.snap = true; S.seen.bridge = S.clock; hear('shout', null, function () { cue('echo', { f: 330, n: 2 }); }); }
      if (t >= 5.1) enter('run');
    },
    run: function (dt) {
      var W = S.wave, hold = holding(), el = S.el;
      S.blink = 0; S.white = 0; style(el.date, 'opacity', '0');
      // the tremors
      if (!W.phase && W.i < WAVES.length && S.u >= WAVES[W.i]) {
        W.phase = 'warn'; W.t = 0; W.hit = false; S.seen['wave' + (W.i + 1)] = S.clock;
        hear('tremor', { volume: 0.85 }, function () { cue('stone', { dur: 3.6 }); cue('groan', { dur: 2.4 }); });
      }
      if (W.phase) {
        W.t += dt;
        if (W.phase === 'warn') { S.warnK = smooth(0, 0.5, W.t); S.trem += (0.32 * smooth(0, 1.5, W.t) - S.trem) * Math.min(1, dt * 6); if (W.t >= 1.5) { W.phase = 'buck'; W.t = 0; if (S.w && S.w.shake) S.w.shake.add(0.35); } }
        else if (W.phase === 'buck') {
          S.trem += (1 - S.trem) * Math.min(1, dt * 7);
          if (hold && !W.hit && S.stumbleT <= 0 && W.t < 1.45) {   // she ran into it: a stumble, a few steps lost, never more
            W.hit = true; S.stumbles++; S.stumbleT = 1.3; S.back = 1.1 / L; S.v = 0;
            cue('thud'); cue('crack', { v: 0.12 });
            if (S.w && S.w.shake) S.w.shake.add(0.55);
          }
          if (W.t >= 1.8) { W.phase = 'ease'; W.t = 0; }
        } else { S.warnK = 1 - smooth(0, 0.9, W.t); S.trem += (0 - S.trem) * Math.min(1, dt * 3.5); if (W.t >= 0.9) { W.phase = ''; W.i++; S.trem = 0; S.warnK = 0; } }
      }
      if (S.stumbleT > 0) S.stumbleT -= dt;
      S.down += ((S.stumbleT > 0.35 ? 1 : 0) - S.down) * Math.min(1, dt * (S.stumbleT > 0.35 ? 12 : 5));
      var canRun = hold && S.stumbleT <= 0 && W.phase !== 'buck';
      var wantGrip = (W.phase === 'buck' || (W.phase === 'warn' && W.t > 1.1) || (W.phase === 'ease' && W.t < 0.4)) && !canRun;
      S.grip += ((wantGrip ? 1 : 0) - S.grip) * Math.min(1, dt * 9);
      S.v += ((canRun ? VMAX : 0) - S.v) * Math.min(1, dt * (canRun ? 3.6 : 8));
      S.vK = S.v / VMAX;
      var du = S.v * dt / L;
      if (S.back > 0) { var b = Math.min(S.back, dt * 0.07 * 30 / L); S.back -= b; du -= b; }
      S.u = Math.max(U0, S.u + du);
      var before = Math.floor(S.step); S.step += S.v * dt / STRIDE;
      if (Math.floor(S.step) !== before) {   // a foot on the paving
        S.steps++;
        if (S.runLoop === 'synth') cue('steleKnock', { pair: S.steps % 2, fromBelow: S.steps % 4 === 0 });
      }
      if (S.vK > 0.3 && !S.runLoop) S.runLoop = hear('bridge_run_loop', { loop: true, volume: 0.55 }) || 'synth';
      else if (S.vK < 0.12 && S.runLoop) stopRunLoop();
      // the ghost hand: how to run, once; and, on her first tremor, to let go
      if (hold) { S.idle = 0; S.taught.run = true; } else S.idle += dt;
      if (!S.replay && W.i === 0 && (W.phase === 'warn' || W.phase === 'buck') && hold && !W.hit) ghost('letgo');
      else if (!hold && !W.phase && S.idle > (S.taught.run ? 5 : (S.replay ? 3.5 : 0.9))) ghost('run');
      else ghost('');
      if (S.u >= UB) enter('break');
    },
    'break': function (dt) {
      var t = S.t;
      S.slow = lerp(1, 0.04, smooth(0, 0.55, t));
      S.breakK = 0.3 * (1 - Math.pow(1 - clamp(t / 0.5, 0, 1), 2)) + 0.004 * t;
      S.v *= Math.max(0, 1 - dt * 10); S.vK = S.v / VMAX;
      S.fpK = smooth(0.2, 1.5, t); S.fpShow = smooth(0.9, 1.8, t); S.reachK = smooth(0.1, 0.9, t);
      ghost('');
      if (!S.note && t >= 1.1) { S.note = true; hear('high_note', null, function () { cue('bell', { f: 2093, v: 0.045, len: 7 }); }); }
      if (t >= 2.4) enter('throw');
    },
    'throw': function (dt) {
      var f = S.flight;
      S.breakK = Math.min(0.34, S.breakK + dt * 0.003);
      if (S.sub === 'aim') {
        if (S.keyGather) S.power = Math.min(1, S.power + dt * 0.75);
        var busy = S.drag != null || S.keyGather;
        if (busy) { S.idle = 0; ghost(''); } else { S.idle += dt; if (S.idle > (S.replay && !S.shortN ? 4 : 1.1)) ghost('throw'); }
        S.fpThrown += (0 - S.fpThrown) * Math.min(1, dt * 6);
      } else if (S.sub === 'flight') {
        f.t += dt; f.s = Math.min(f.hang, f.t / f.dur * f.hang);
        S.fpThrown += (1 - S.fpThrown) * Math.min(1, dt * 14);
        if (f.t >= f.dur) { if (f.reach) enter('fall'); else { S.sub = 'steady'; S.st = 0; say(NARR.steady); S.seen.steady = S.clock; cue('bell', { f: 523.25, v: 0.05, len: 2.6 }); } }
      } else if (S.sub === 'steady') {   // the memory steadies: two seconds run backwards, and the moment comes again
        S.st += dt;
        var k = clamp(S.st / 2, 0, 1), e = k * k * (3 - 2 * k);
        f.s = f.hang * (1 - e); S.breath = Math.sin(Math.PI * k);
        S.fpThrown = 1 - smooth(0.6, 1, k);
        if (S.st >= 2) { S.sub = 'aim'; S.flight = null; S.breath = 0; S.caseAway = false; S.shortN++; S.power = 0; S.idle = 9; say(NARR['throw']); }
      }
      S.gather += ((S.sub === 'aim' ? S.power : 0) - S.gather) * Math.min(1, dt * 14);
    },
    // the case is caught; he reaches for her; the stones go; she falls holding the disc; the sky; a name; the sand; white
    fall: function (dt) {
      var t = S.t, el = S.el;
      S.slow = lerp(0.05, 0.45, smooth(0.1, 1.2, t));
      S.hugK = smooth(0, 0.35, t); S.diveK = smooth(0.55, 1.15, t); S.gather = 0; S.reachHint = 0;
      if (t >= 0.9 && !S.gone) {
        S.gone = true; S.seen.gone = S.clock;
        hear('stone_break', { volume: 0.5, rate: 0.7 }, function () { cue('groan', { dur: 2.6 }); cue('whoosh', { dur: 2.2 }); });
        if (S.w && S.w.shake) S.w.shake.add(0.5);
        puff(20, 1);
      }
      if (t >= 1.15 && !S.brushed) { S.brushed = true; S.seen.brush = S.clock; cue('whoosh', { dur: 0.35 }); }   // his hand, on her coat, for an instant
      if (t >= 0.9) S.breakK = Math.min(1, S.breakK + dt * 0.5);
      S.dropAll = fallDrop(t);
      S.fpSink = smooth(1.3, 3.0, t); S.discSink = smooth(2.0, 3.9, t); S.callK = smooth(1.6, 2.6, t);
      S.bloomUp = smooth(4.2, 7, t);
      if (t >= 2.9 && !S.called) { S.called = true; S.seen.name = S.clock; hear('name_call', null, function () { cue('echo', { f: 392, n: 3 }); }); }
      // his voice, written above him at the edge
      var op = smooth(2.9, 3.7, t) * (1 - smooth(5.2, 6.2, t));
      style(el.name, 'opacity', String(+op.toFixed(3)));
      if (op > 0 && S.w) placeName();
      // far below, the sand the storm heaped in the riverbed: it rises over everything (never a hurt, only dust)
      S.dust = 0.9 * smooth(4.3, 5.6, t);
      if (t >= 4.6 && !S.dune) { S.dune = true; S.seen.dune = S.clock; cue('whoosh', { dur: 1.6 }); }
      S.white = smooth(4.9, 7.2, t);
      if (t >= 7.3) enter('white');
    },
    white: function (dt) {
      var t = S.t;
      S.white = 1; S.dawn = smooth(0.7, 2.9, t); S.dust = 0;
      style(S.el.name, 'opacity', '0');
      if (t >= 3.1) enter('lines');
    },
    lines: function (dt) {
      var ln = S.ln, el = S.el, IN = S.mode === 'live' ? 1.6 : 0.5, op;
      ln.t += dt;
      if (ln.out < 0) {
        op = smooth(0, IN, ln.t);
        style(el.hold, 'transform', 'scaleX(' + (1 - clamp((ln.t - IN) / 6, 0, 1)).toFixed(3) + ')');
        if (ln.t >= IN + 6 || ln.pressed) ln.out = 0;
      } else { ln.out += dt; op = 1 - smooth(0, 0.7, ln.out); if (ln.out >= 0.95) { nextLine(); return; } }
      style(el.lines, 'opacity', String(+op.toFixed(3)));
    },
    clear: function (dt) {
      S.fade = 1 - smooth(0, 1.4, S.t);
      if (S.t >= 1.45) finish(false);
    },
    // reduced motion, or no WebGL: four still plates
    plate: function (dt) {
      var t = S.t, el = S.el;
      S.blink = 1 - smooth(0, 0.35, t);
      if (S.plate === 1) style(el.date, 'opacity', String(+smooth(0.3, 0.8, t).toFixed(3))); else style(el.date, 'opacity', '0');
      if (S.plate === 4) { style(el.name, 'opacity', String(+(smooth(0.6, 1.2, t) * (1 - smooth(4.5, 5.2, t))).toFixed(3))); S.dust = 0.8 * smooth(4.4, 5.4, t); S.white = smooth(5.2, 6.6, t); if (t >= 6.7) enter('white'); }
      else if (S.plate !== 3 && t >= 9) setPlate(S.plate + 1);
    }
  };
  // «Aurelia!» is written small, just above him where he lies at the edge
  function placeName() {
    var W = S.w, v = W.v1.set(HIM[0], 0.4, -BAY1 - 0.4 - 1.6 * (1 - S.diveK)).project(W.camera);
    var x = clamp((v.x * 0.5 + 0.5) * S.vw, S.vw * 0.2, S.vw * 0.8), y = clamp((-v.y * 0.5 + 0.5) * S.vh - Math.min(S.vw, S.vh) * 0.07, S.vh * 0.12, S.vh * 0.86);
    style(S.el.name, 'transform', 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%,-50%)');
  }
  function nextLine() {
    var el = S.el;
    S.line++;
    if (S.line >= LINES.length) { style(el.lines, 'opacity', '0'); enter('clear'); return; }
    var l = LINES[S.line];
    S.ln = { t: 0, out: -1, pressed: false };
    el.lines.className = 'bm-lines is-' + l.who;
    el.who.textContent = l.who === 'hermes' ? 'Hermes · on the Field Wire' : 'Aurelia';
    el.line.textContent = l.text;
    style(el.lines, 'opacity', '0'); style(el.hold, 'transform', 'scaleX(1)');
    say((l.who === 'hermes' ? 'Hermes: ' : 'Aurelia: ') + l.text);
    S.seen['line' + S.line] = S.clock;
  }
  function advance() {
    if (!S) return false;
    if (S.stage === 'lines' && S.ln && S.ln.out < 0 && S.ln.t >= 0.9) { S.ln.pressed = true; return true; }
    if (S.stage === 'plate' && S.plate !== 3 && S.t >= 0.5) { if (S.plate === 4) { if (S.t < 5.2) S.t = 5.2; } else setPlate(S.plate + 1); return true; }
    return false;
  }

  // ---- the plates ----
  var PLATE_SAY = [NARR.fire, 'She runs along the bridge with the chart case at her side and the disc held to her chest. The ground shakes, and she steadies herself against the stone parapet.', NARR['break'], NARR.fall];
  function setPlate(n) {
    var el = S.el;
    S.plate = n; S.stage = 'plate'; S.t = 0; S.blink = 1;
    el.root.setAttribute('data-stage', 'plate' + n);
    el.go.hidden = n === 3 || n === 4; el['throw'].hidden = n !== 3;
    style(el.name, 'transform', 'translate(' + Math.round(S.vw * 0.5) + 'px,' + Math.round(S.vh * 0.3) + 'px) translate(-50%,-50%)');
    say(PLATE_SAY[n - 1]);
    S.seen['plate' + n] = S.clock;
    drawPlate();
    if (n === 4 && S.w) placeName();
    var b = n === 3 ? el['throw'] : (n === 4 ? null : el.go);
    if (b) { try { b.focus({ preventScroll: true }); } catch (e) {} } else { try { el.root.focus({ preventScroll: true }); } catch (e2) {} }
  }
  // a still of the 3D scene at the pose of plate n (or the painting, when there is no WebGL)
  function drawPlate() {
    var n = S.plate, W = S.w, el = S.el;
    if (!W) {
      el.plate.hidden = false; el.canvas.hidden = true;
      var pr = Math.min(window.devicePixelRatio || 1, 2); el.plate.width = Math.round(S.vw * pr); el.plate.height = Math.round(S.vh * pr);
      paintPlate(el.plate, n);
      return;
    }
    S.canvasOn = 1; S.snap = true; S.trem = 0; S.warnK = 0; S.grip = 0; S.down = 0; S.vK = 0; S.v = 0; S.fpK = 0; S.fpShow = 0; S.fpThrown = 0; S.fpSink = 0; S.discSink = 0; S.caseAway = false; S.reachK = 0; S.hugK = 0; S.diveK = 0; S.callK = 0; S.breakK = 0; S.dropAll = 0; S.bloomUp = 0; S.slow = 1;
    var keep = S.stage, keepT = S.t;
    if (n === 1) { S.shotB = false; S.onBridge = 0; S.u = U0; S.t = 3; }
    else if (n === 2) { S.shotB = true; S.onBridge = 1; S.u = 0.3; S.trem = 0.8; S.warnK = 1; S.grip = 1; S.step = 0.3; }
    else if (n === 3) { S.shotB = true; S.onBridge = 1; S.u = UB; S.ub = UB; S.breakK = 0.3; S.fpK = 1; S.fpShow = 1; S.reachK = 1; }
    else { S.shotB = true; S.onBridge = 1; S.u = UB; S.ub = UB; S.breakK = 1; S.fpK = 1; S.fpShow = 0; S.reachK = 1; S.hugK = 1; S.diveK = 1; S.callK = 1; S.stage = 'fall'; S.t = 4.6; S.gone = true; S.dropAll = fallDrop(4.6);
      var b0 = S.breakK; S.breakK = 0.3; S.dropAll = 0; bridgeAt(S.u, W.o); W.fallEye.set(W.o.x + LANE + 0.02, W.o.y + 1.6, W.o.z + 0.45); S.breakK = b0; S.dropAll = fallDrop(4.6); S.pitch0 = 0.1; }
    // let the air fill before the plate is taken: smoke over the turret, sand on the wind
    W.cam.set = false;
    for (var i = 0; i < 46; i++) { S.bt += 1 / 15; if (i === 44) S.bt = n * 3.7; poseCamera(W, rig(), 0.016); air(W, 1 / 15, 1 / 15); }
    if (n === 3) puff(22, 1);
    if (n === 3 && W.dust) { for (var j = 0; j < 10; j++) air(W, 1 / 15, 1 / 15); }
    drawWorld(0.02, 0.02);
    S.stage = keep; S.t = keepT;
  }
  function plateThrow() {
    if (!S || S.stage !== 'plate' || S.plate !== 3) return false;
    S.throws++; S.seen.caught = S.clock;
    hear('case_throw', { volume: 0.8 }, function () { cue('whoosh', { dur: 0.7 }); });
    hear('case_caught', { volume: 0.9 }, function () { cue('thud'); cue('bell', { f: 1318.5, v: 0.07, len: 1.6 }); });
    setPlate(4);
    hear('name_call', null, function () { cue('echo', { f: 392, n: 3 }); });
    return true;
  }

  // ---- the throw ----
  function doThrow(power, ang) {
    if (!S || S.stage !== 'throw' || S.sub !== 'aim') return null;
    var p = clamp(power, 0, 1);
    if (p < 0.08) { S.power = 0; return null; }
    var from = S.w ? S.w.handAt.clone() : { x: LANE, y: 0.4, z: -L * UB };
    var f = planFlight(p, ang || 0, from);
    f.t = 0; f.s = 0;
    S.flight = f; S.sub = 'flight'; S.throws++; S.caseAway = true; S.power = 0; S.keyGather = false; S.drag = null; S.taught['throw'] = true;
    ghost('');
    hear('case_throw', { volume: 0.8 }, function () { cue('whoosh', { dur: 0.8 }); });
    S.seen['throw' + S.throws] = S.clock;
    return f.reach;
  }
  function dragPower(p) {
    var dx = p.x - p.x0, dy = p.y - p.y0, m = Math.min(S.vw, S.vh), d = Math.sqrt(dx * dx + dy * dy);
    S.power = clamp(d / (0.3 * m), 0, 1);
    S.angle = dy >= 0 ? clamp(-Math.atan2(dx, Math.max(dy, 1)), -0.5, 0.5) : clamp(Math.atan2(dx, -dy), -0.5, 0.5);   // a sling: pull down and left, it flies up and right
  }

  // ---------------------------------------------------------------------
  // 6. THE FRAME
  // ---------------------------------------------------------------------
  function step(dt) {
    if (!S) return;
    S.clock += dt; S.t += dt;
    BEAT[S.stage](dt);
    if (!S) return;
    var el = S.el, live = S.mode === 'live';
    if (S.w && live) { S.bt += dt * S.slow; drawWorld(dt * S.slow, dt); }
    drawGhost(dt);
    style(el.dust, 'opacity', String(+S.dust.toFixed(3)));
    style(el.white, 'opacity', String(+S.white.toFixed(3)));
    style(el.dawn, 'opacity', String(+S.dawn.toFixed(3)));
    style(el.blink, 'opacity', String(+S.blink.toFixed(3)));
    style(el.canvas, 'opacity', S.canvasOn ? '1' : '0');
    style(el.root, 'opacity', String(+S.fade.toFixed(3)));
    var quake = live && S.stage === 'run' && (S.warnK > 0.25 || S.trem > 0.12);   // the edges shake from the first moment of the warning
    if (quake !== S.quake) { S.quake = quake; el.root.classList.toggle('is-tremor', quake); }
    var br = S.breath > 0.02;
    if (br !== S.br) { S.br = br; el.root.classList.toggle('is-steady', br); }
    if (br) el.root.style.setProperty('--bm-breath', S.breath.toFixed(2));
  }
  function loop(now) {
    if (!S) return;
    S.raf = requestAnimationFrame(loop);
    var dt = S.last ? Math.min(0.05, (now - S.last) / 1000) : 0.016;
    S.last = now;
    if (dt > 0) step(dt);
  }
  function resize() {
    if (!S) return;
    S.vw = window.innerWidth; S.vh = window.innerHeight;
    if (S.w) { S.w.renderer.setSize(S.vw, S.vh, false); S.w.camera.aspect = S.vw / Math.max(1, S.vh); S.w.camera.updateProjectionMatrix(); S.w.cam.set = false; }
    if (S.stage === 'plate') drawPlate();
  }

  // ---- hands and keys ----
  function bind() {
    var el = S.el, r = el.root;
    on(r, 'pointerdown', function (e) {
      if (!S || (e.target.closest && e.target.closest('button'))) return;
      if (e.button != null && e.button > 0) return;
      e.preventDefault();
      try { r.setPointerCapture(e.pointerId); } catch (x) {}
      S.pointers[e.pointerId] = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
      if (S.stage === 'throw' && S.sub === 'aim' && S.drag == null && !S.keyGather) { S.drag = e.pointerId; S.power = 0; S.angle = 0; }
      else advance();
    });
    on(r, 'pointermove', function (e) {
      var p = S && S.pointers[e.pointerId]; if (!p) return;
      p.x = e.clientX; p.y = e.clientY;
      if (S.stage === 'throw' && S.sub === 'aim' && S.drag === e.pointerId) dragPower(p);
    });
    var up = function (e) {
      var p = S && S.pointers[e.pointerId]; if (!p) return;
      delete S.pointers[e.pointerId];
      if (S.drag === e.pointerId) { S.drag = null; if (S.stage === 'throw' && S.sub === 'aim') { if (e.type === 'pointercancel') S.power = 0; else doThrow(S.power, S.angle); } }
    };
    on(r, 'pointerup', up); on(r, 'pointercancel', up);
    on(r, 'contextmenu', function (e) { e.preventDefault(); });
    on(r, 'selectstart', function (e) { e.preventDefault(); });
    on(r, 'wheel', function (e) { e.preventDefault(); }, { passive: false });
    on(r, 'touchmove', function (e) { e.preventDefault(); }, { passive: false });
    // the keys belong to the memory while it plays: nothing underneath hears them
    on(window, 'keydown', function (e) {
      if (!S) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var btn = e.target && e.target.closest && e.target.closest('.bm-root button');
      e.stopPropagation();
      if (e.key === 'Tab') { var vis = [el.skip, el.go, el['throw']].filter(function (b) { return !b.hidden; }); if (!vis.length) { e.preventDefault(); return; } if (vis.indexOf(document.activeElement) < 0 || vis.length === 1) { e.preventDefault(); vis[0].focus(); } return; }
      if (e.key === 'Escape') { e.preventDefault(); if (S.replay) skip(); return; }
      if (btn && (e.key === ' ' || e.key === 'Enter')) return;   // a button under the fingers is pressed as a button
      if (e.key === ' ' || e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'Enter') {
        e.preventDefault();
        if (e.repeat) return;
        if (S.stage === 'throw' && S.sub === 'aim' && S.drag == null) { S.keyGather = true; S.power = Math.max(S.power, 0.1); S.angle = 0; }
        else if (e.key !== 'Enter' && (S.stage === 'run' || S.stage === 'fire')) S.keyHold = true;
        else advance();
      }
    }, true);
    on(window, 'keyup', function (e) {
      if (!S) return;
      e.stopPropagation();
      if (e.key === ' ' || e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'Enter') {
        S.keyHold = false;
        if (S.keyGather) { S.keyGather = false; if (S.stage === 'throw' && S.sub === 'aim') doThrow(S.power, 0); }
      }
    }, true);
    on(window, 'keypress', function (e) { if (S) e.stopPropagation(); }, true);
    on(window, 'blur', function () { if (S) { S.pointers = {}; S.keyHold = false; if (S.keyGather || S.drag != null) { S.keyGather = false; S.drag = null; S.power = 0; } } });
    on(window, 'resize', resize);
    on(document, 'focusin', function (e) { if (S && !r.contains(e.target)) { try { r.focus({ preventScroll: true }); } catch (x) {} } });
    on(el.skip, 'click', function () { skip(); });
    on(el.go, 'click', function () { advance(); });
    on(el['throw'], 'click', function () { plateThrow(); });
  }

  // ---------------------------------------------------------------------
  // 7. PLAY, AND THE WAY OUT
  // ---------------------------------------------------------------------
  function play(opts) {
    if (S) return false;
    opts = opts || {};
    T = window.THREE; P = window.EclipsePaint; SC = window.EclipseScenery; FX = window.EclipseFX; NZ = SC && SC.noise;
    S = { onDone: typeof opts.onDone === 'function' ? opts.onDone : null, from: opts.from || '', replay: seen(), stage: 'idle', t: 0, clock: 0, bt: 0, mode: 'live', throws: 0, ended: false,
      u: U0, ub: UB, v: 0, vK: 0, step: 0, steps: 0, pointers: {}, keyHold: false, keyGather: false, drag: null, wave: { i: 0, phase: '', t: 0, hit: false }, stumbles: 0, stumbleT: 0, back: 0, down: 0, grip: 0,
      trem: 0, warnK: 0, breakK: 0, slow: 1, shotB: false, onBridge: 0, snap: true, fpK: 0, fpShow: 0, fpThrown: 0, fpSink: 0, discSink: 0, caseAway: false, gather: 0, reachK: 0, hugK: 0, diveK: 0, callK: 0, reachHint: 0,
      power: 0, angle: 0, sub: '', flight: null, shortN: 0, dropAll: 0, st: 0, breath: 0, bloomUp: 0, pitch0: 0, gone: false, brushed: false, called: false, dune: false, note: false,
      line: -1, ln: null, plate: 0, white: 0, dawn: 0, dust: 0, blink: 0, fade: 1, canvasOn: 0, ghost: { kind: '', t: 0 }, taught: {}, idle: 0, heard: [], seen: {}, listeners: [], runLoop: null,
      vw: window.innerWidth, vh: window.innerHeight, el: null, w: null, raf: 0, last: 0, focusBack: document.activeElement, hushed: false, quake: false, br: false };
    S.el = buildDom();
    try { S.w = buildWorld(S.el.canvas); } catch (e) { S.w = null; try { console.warn('bridge memory: no 3D scene (' + (e && e.message) + ')'); } catch (x) {} }
    S.mode = !S.w ? 'flat' : ((reduced() || force === 'still') ? 'still' : 'live');
    S.el.root.setAttribute('data-mode', S.mode);
    S.el.skip.hidden = !S.replay;
    bind();
    resize();
    // no hush: the ambience now plays the memory's own music (peaks_bridge) while the overlay is up
    try { S.el.root.focus({ preventScroll: true }); } catch (e4) {}
    if (S.mode === 'live') enter('fire'); else setPlate(1);
    step(0.001);
    if (S) S.raf = requestAnimationFrame(loop);
    return true;
  }
  function teardown() {
    var s = S; if (!s) return;
    if (s.raf) cancelAnimationFrame(s.raf);
    stopRunLoop();
    s.listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
    s.listeners = [];
    if (s.hushed) { try { window.EclipseAmbience.hush(false); } catch (e) {} }
    disposeWorld(s.w); s.w = null;
    if (s.el && s.el.root.parentNode) s.el.root.parentNode.removeChild(s.el.root);
    S = null;
    try { if (s.focusBack && s.focusBack.focus && document.contains(s.focusBack)) s.focusBack.focus({ preventScroll: true }); } catch (e2) {}
  }
  function finish(skipped) {
    if (!S || S.ended) return;
    S.ended = true;
    var res = { throws: S.throws, skipped: !!skipped }, cb = S.onDone;
    set(KEY, 'seen');
    teardown();
    lastResult = res;
    if (cb) cb(res);
  }
  function skip() { if (!S || !S.replay) return false; finish(true); return true; }
  function reset() { if (S) { S.onDone = null; S.ended = true; teardown(); } del(KEY); lastResult = null; }

  // ---- for the smoke tests and the probes ----
  var r2 = function (v) { return +(+v).toFixed(3); };
  window.__bridgememory = {
    lines: LINES, narration: NARR, data: { length: L, bays: BAYS, rows: 2, keystone: KEY_S, start: U0, breakAt: r2(UB), him: HIM[2], waves: WAVES.slice() },
    stage: function () { return S ? (S.stage === 'plate' ? 'plate' + S.plate : S.stage) : 'idle'; },
    state: function () {
      if (!S) return { playing: false, stage: 'idle', seen: seen(), last: lastResult };
      return { playing: true, stage: S.stage === 'plate' ? 'plate' + S.plate : S.stage, sub: S.sub, mode: S.mode, gl: !!S.w, t: r2(S.t), clock: r2(S.clock), replay: S.replay, from: S.from, u: r2(S.u), speed: r2(S.v), holding: holding(),
        wave: { n: S.wave.i, phase: S.wave.phase }, tremor: r2(S.trem), grip: r2(S.grip), stumbles: S.stumbles, steps: S.steps, slow: r2(S.slow), breakK: r2(S.breakK), power: r2(S.power), angle: r2(S.angle * 180 / Math.PI), need: need(),
        throws: S.throws, short: S.shortN, line: S.line, white: r2(S.white), dawn: r2(S.dawn), dust: r2(S.dust), fade: r2(S.fade), ghost: S.ghost.kind, skip: !S.el.skip.hidden, heard: S.heard.slice(), seen: Object.assign({}, S.seen), listeners: S.listeners.length };
    },
    frames: function (n, dt) { for (var i = 0; i < (n || 1) && S; i++) step(dt || 1 / 30); return S ? S.stage : 'idle'; },
    // jump to a beat: 'fire', 'bridge' (the second shot), 'run', 'wave' (just before the next tremor), 'break', 'throw', 'fall', 'white', 'lines', 'clear'
    go: function (beat) {
      if (!S) return false;
      if (S.mode !== 'live') { var pn = { fire: 1, run: 2, 'break': 3, 'throw': 3, fall: 4 }[beat]; if (pn) { setPlate(pn); return true; } }
      if (beat === 'bridge') { enter('fire'); S.t = 4.7; S.shotB = true; S.onBridge = 1; S.canvasOn = 1; return true; }
      if (beat === 'wave') { if (S.stage !== 'run') enter('run'); if (S.wave.i < WAVES.length && !S.wave.phase) S.u = WAVES[S.wave.i] - 0.004; S.canvasOn = 1; return true; }
      if (!S.w && { fire: 1, run: 1, 'break': 1, 'throw': 1, fall: 1 }[beat]) return false;
      if (beat === 'run' || beat === 'break' || beat === 'throw' || beat === 'fall') { S.canvasOn = 1; S.white = 0; S.blink = 0; style(S.el.date, 'opacity', '0'); }
      if (beat === 'break' || beat === 'throw' || beat === 'fall') S.u = UB;
      if (beat === 'fall') { enter('throw'); if (S.w) { S.snap = true; drawWorld(0.001, 0.016); } }
      if (!BEAT[beat]) return false;
      enter(beat); return true;
    },
    hold: function (on) { if (S) S.keyHold = !!on; },
    advance: advance,
    throwAt: function (power, angle) { return doThrow(power, (angle || 0) * Math.PI / 180); },
    plateThrow: plateThrow,
    skip: skip,
    force: function (m) { force = m === 'still' || m === 'flat' ? m : null; return force; },
    // where things are on the screen (client pixels), for a hand that must find them
    hermesAt: function () { if (!S || !S.w) return null; var v = S.w.v1.set(HIM[0], 1.3, HIM[2]).project(S.w.camera); return [Math.round((v.x * 0.5 + 0.5) * S.vw), Math.round((-v.y * 0.5 + 0.5) * S.vh)]; },
    world: function () {
      if (!S || !S.w) return { gl: false };
      var W = S.w, c = W.camera, hp = W.him.g.position;
      return { gl: true, post: !!W.post, cam: [r2(c.position.x), r2(c.position.y), r2(c.position.z)], fov: r2(c.fov), her: W.her.g.visible, hands: W.fp.g.visible, caseInHands: W.fp.cs.visible && W.fp.g.visible, caseFlying: W.flying.visible, arc: W.arc.visible,
        heldByHim: W.him.held.visible, him: [r2(hp.x), r2(hp.y), r2(hp.z)], keystone: r2(W.key.m.position.y), sheets: W.sheets.filter(function (p) { return p.m.visible; }).length, sparks: W.sparks ? W.sparks.count() : 0, calls: W.renderer.info.render.calls };
    },
    gfx: function () { return S && S.w; },
    last: function () { return lastResult; }
  };

  return { play: play, playing: function () { return !!S; }, seen: seen, reset: reset };
})();
