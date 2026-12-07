/* The Rooftop Pursuit · WORLD (window.RPWorld). The rooftop city at dusk: slate decks, terracotta slopes, lit attic windows,
   chimney smoke and embers, laundry lines, market canopies, bell towers, a parallax skyline, the moon, and the clock tower
   that grows as the run nears it. Obstacles with exact hitboxes, coins, lens sparks, ramps and plank bridges.

   RPWorld.create(THREE, scene, opts) → world
     opts: { course (window.RPCourse, with its helpers), camera, renderer, lowPower, shadows (default !lowPower) }
   world:
     obstacles[]  { id, kind, cls, lane, lanes, span, leg, D, x0, x1, y0, y1, z0, z1, moving, speed, update(dt), reset() }
                  z0 < z1 (z1 = -D, the near face); barrels move toward +z in update(dt) (CORE wakes them and steps them).
     coins[]      { id, leg, lane, D, x, z, y, taken, take(), reset() }        (take(): the coin flies into Hermes in 0.3 s with a
                  sparkle trail, then is gone; CORE still plays burst('coin')). Idle spin + glint; inside 1.2 m a coin drifts up to
                  0.4 m toward Hermes (visual only; needs ctx.x/ctx.y in update).
     sparks[]     { id, leg, lane, D, x, z, y, base, taken, take(), reset() } (same order as RPCourse.sparkList()); each carries a
                  column of light seen from ~250 m; take() flares it out.
     gates[]      { leg, D, z, y }   leg-finish gates with ribbons at legEnd(i) − 0.5     marks[] { m, D, z, y } chalk marks every 100 m
     legGate(i, o) the gate shower of leg i (same as burst('gate', {x:0, y:gate.y+5.6, z:gate.z}))
     legs[]       { index, name, D0, D1, length, speed }     finish { D, z, y, towerD, towerZ }
     roofHeightAt(z, lane) → deck height (number; GAP_Y in a gap)   gapAt(z, lane) → bool   surfaceAt(z, lane) → RPCourse.surface
     update(dt, ctx)       ctx = { D | z, speed, camera, phase }  (every render frame: streaming, sky, smoke, embers, coins…)
     speedLines(k)         0…1 streaks round the camera          burst(kind, {x,y,z}, o)  dust|land|chips|stumble|crash|coin|spark|win|ember
                           |near (o.side −1/1: obstacle side)|perfect|line|stride (o.level 1–5)|milestone|gate. Unknown kinds: silent.
                           prefers-reduced-motion: no particles, no speed lines, no coin bob (world.reduced = true).
     resetLeg(i)           obstacles, coins and sparks of leg i and after come back
     stats()               pool sizes; dispose()
   Everything is instanced and streamed in a window around the player; ~45–70 draw calls (shadows included).
   Nothing here draws a letter, an hour or a hint. Plain ES2017, IIFE. */
(function () {
  'use strict';

  var LANES = [-2.2, 0, 2.2];
  var GAP_Y = -12;            // roofHeightAt() in a gap: the alley far below
  var DECK = 3.6;             // half width of the running deck (curbs at ±3.6)
  var EAVE_X = 7.8, EAVE_Y = -2.6;   // our row's slopes drop from the curb to the eaves
  var BOT = -18;              // bottom of every building body (hidden by fog and darkness)
  var STREET_X = 11.5;        // side buildings start here

  // ---------------------------------------------------------------- colour helpers (independent of ColorManagement.legacyMode)
  function s2l(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function lin(hex) { return [s2l(((hex >> 16) & 255) / 255), s2l(((hex >> 8) & 255) / 255), s2l((hex & 255) / 255)]; }
  function disp(hex) { return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255]; }
  function setLin(color, hex) { var c = lin(hex); color.setRGB(c[0], c[1], c[2]); return color; }
  function setDisp(color, hex) { var c = disp(hex); color.setRGB(c[0], c[1], c[2]); return color; }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  // ---------------------------------------------------------------- course helpers (used when the course has none)
  function withHelpers(course) {
    if (course && typeof course.surface === 'function' && typeof course.obstacleList === 'function' && typeof course.legStart === 'function') return course;
    var src = course || { legs: [] };
    var legs = (src.legs || []).map(function (l) {
      return { name: l.name || '', length: l.length || 300, speed: l.speed || [9, 12], roofs: l.roofs || [{ z0: 0, z1: l.length || 300, h: 0 }],
        ramps: l.ramps || [], planks: l.planks || [], obstacles: l.obstacles || [], coins: l.coins || [], sparks: l.sparks || [] };
    });
    if (!legs.length) legs = [{ name: 'The slate roofs', length: 300, speed: [9, 12], roofs: [{ z0: 0, z1: 300, h: 0 }], ramps: [], planks: [], obstacles: [], coins: [], sparks: [] }];
    var K = {
      chimneyRow: { cls: 'low', y0: 0, y1: 0.9, depth: 0.8, width: 1.7 }, brazier: { cls: 'low', y0: 0, y1: 0.9, depth: 0.8, width: 1.2 },
      crate: { cls: 'low', y0: 0, y1: 0.9, depth: 1.0, width: 1.5 }, barrel: { cls: 'low', y0: 0, y1: 0.9, depth: 0.9, width: 1.3, moving: true },
      laundry: { cls: 'high', y0: 1.1, y1: 2.4, depth: 0.3, width: 1.9 }, beam: { cls: 'high', y0: 1.1, y1: 2.4, depth: 0.5, width: 1.9 },
      sign: { cls: 'high', y0: 1.1, y1: 2.4, depth: 0.4, width: 1.7 }, stack: { cls: 'full', y0: 0, y1: 3, depth: 1.4, width: 1.7 },
      dormer: { cls: 'full', y0: 0, y1: 3, depth: 2.2, width: 1.9 }, tank: { cls: 'full', y0: 0, y1: 3, depth: 2.0, width: 1.9 }
    };
    var LANDING = 20, RUNUP = 40, END_PAD = 14, RAMP_LEN = 6, COIN_STEP = 2.5, COIN_Y = 0.9, ARC_PEAK = 1.5;
    function legStart(i) { var s = 0; for (var k = 0; k < i && k < legs.length; k++) s += legs[k].length + LANDING; return s; }
    function legEnd(i) { return legStart(i) + legs[i].length; }
    var TOTAL = legEnd(legs.length - 1);
    function legAt(D) { for (var i = 0; i < legs.length; i++) if (D < legEnd(i)) return i; return legs.length - 1; }
    function roofAt(leg, d) { for (var k = 0; k < leg.roofs.length; k++) { var r = leg.roofs[k]; if (d >= r.z0 && d < r.z1) return r; } return null; }
    function before(leg, d) { var b = null; leg.roofs.forEach(function (r) { if (r.z1 <= d + 1e-6 && (!b || r.z1 > b.z1)) b = r; }); return b || leg.roofs[0]; }
    function after(leg, d) { var b = null; leg.roofs.forEach(function (r) { if (r.z0 >= d - 1e-6 && (!b || r.z0 < b.z0)) b = r; }); return b || leg.roofs[leg.roofs.length - 1]; }
    function surface(D, lane) {
      if (D < 0) return { h: legs[0].roofs[0].h, kind: 'runup' };
      if (D >= TOTAL) { var lr = legs[legs.length - 1].roofs; return { h: lr[lr.length - 1].h, kind: 'ledge' }; }
      for (var i = 0; i < legs.length; i++) {
        var s = legStart(i), leg = legs[i];
        if (D < s) return { h: leg.roofs[0].h, kind: 'landing' };
        if (D >= s + leg.length) continue;
        var d = D - s, k;
        for (k = 0; k < leg.ramps.length; k++) {
          var rp = leg.ramps[k], len = rp.len || RAMP_LEN;
          if (rp.lane === lane && d >= rp.z - len && d < rp.z) {
            var r0 = roofAt(leg, rp.z - len - 0.01), lo = r0 ? r0.h : before(leg, rp.z - len).h;
            var r1 = roofAt(leg, rp.z + 0.01), hi = r1 ? r1.h : after(leg, rp.z).h;
            return { h: lo + (hi - lo) * (d - (rp.z - len)) / len, kind: 'ramp', D0: s + rp.z - len, D1: s + rp.z };
          }
        }
        for (k = 0; k < leg.planks.length; k++) {
          var pk = leg.planks[k];
          if (pk.lane === lane && d >= pk.z0 && d < pk.z1) {
            var a = before(leg, pk.z0).h, b = after(leg, pk.z1).h;
            return { h: a + (b - a) * (d - pk.z0) / (pk.z1 - pk.z0), kind: 'plank', D0: s + pk.z0, D1: s + pk.z1 };
          }
        }
        var r = roofAt(leg, d);
        if (r) return { h: r.h, kind: 'roof', D0: s + r.z0, D1: s + r.z1 };
        var rb = before(leg, d), ra = after(leg, d);
        return { h: null, kind: 'gap', nearH: rb.h, farH: ra.h, D0: s + rb.z1, D1: s + ra.z0 };
      }
      return { h: 0, kind: 'ledge' };
    }
    function deckH(D, lane) { var sf = surface(D, lane); return sf.h != null ? sf.h : sf.nearH; }
    return {
      legs: legs, LANES: LANES, LANDING: LANDING, RUNUP: RUNUP, END_PAD: END_PAD, RAMP_LEN: RAMP_LEN, BARREL_WAKE: 40, COIN_STEP: COIN_STEP,
      COIN_Y: COIN_Y, ARC_PEAK: ARC_PEAK, KINDS: K, total: TOTAL, legStart: legStart, legEnd: legEnd, legAt: legAt, surface: surface, deckH: deckH,
      obstacleList: function () {
        var out = [];
        legs.forEach(function (leg, li) {
          var s = legStart(li);
          leg.obstacles.forEach(function (o) {
            var k = K[o.kind] || K.crate, span = o.span || 1, lanes = [];
            for (var q = o.lane; q < o.lane + span && q < 3; q++) lanes.push(q);
            var h = deckH(s + o.d + 0.01, o.lane);
            out.push({ id: 'o' + out.length, leg: li, D: s + o.d, lane: o.lane, lanes: lanes, kind: o.kind, cls: k.cls, span: span, speed: o.speed || 0,
              h: h, y0: h + k.y0, y1: h + k.y1, depth: k.depth, width: k.width, moving: !!k.moving });
          });
        });
        return out;
      },
      coinList: function () {
        var out = [];
        legs.forEach(function (leg, li) {
          var s = legStart(li);
          leg.coins.forEach(function (c) {
            var n = Math.max(1, Math.round((c.d1 - c.d0) / COIN_STEP));
            for (var q = 0; q <= n; q++) {
              var d = c.d0 + (c.d1 - c.d0) * q / n, u = q / n;
              var base = c.arc ? Math.max(deckH(s + c.d0, c.lane), deckH(s + c.d1, c.lane)) : deckH(s + d, c.lane);
              out.push({ id: 'c' + out.length, leg: li, D: s + d, lane: c.lane, y: base + COIN_Y + (c.arc ? ARC_PEAK * 4 * u * (1 - u) : 0) });
            }
          });
        });
        return out;
      },
      sparkList: function () {
        var out = [];
        legs.forEach(function (leg, li) {
          var s = legStart(li);
          leg.sparks.forEach(function (k) { out.push({ id: 's' + out.length, leg: li, D: s + k.d, lane: k.lane, y: deckH(s + k.d, k.lane) + k.y }); });
        });
        return out;
      }
    };
  }

  // A small course so the world always has something to draw (same format as rp-course.js)
  var PLACEHOLDER = { legs: [
    { name: 'The slate roofs', length: 200, speed: [9, 11], roofs: [{ z0: 0, z1: 90, h: 0 }, { z0: 94, z1: 200, h: 1.2 }], ramps: [{ z: 94, lane: 1 }], planks: [],
      obstacles: [{ d: 30, lane: 1, kind: 'stack' }, { d: 50, lane: 0, kind: 'laundry', span: 3 }, { d: 70, lane: 2, kind: 'crate' }, { d: 120, lane: 1, kind: 'barrel', speed: 4 }],
      coins: [{ d0: 10, d1: 26, lane: 1 }], sparks: [{ d: 92, lane: 2, y: 2.2 }] }
  ] };

  // =================================================================================================================
  // The uber material: one shader for the whole city. Vertex colour × a procedural pattern (bricks, slates, tiles, planks,
  // lit windows…) chosen per vertex (aPat), emissive glow per vertex (aGlow), a moonlit rim and graphite cross-hatching in the
  // shadows (the engraving look). Patterns < 10 use the mesh's own coordinates (props that move); ≥ 10 world coordinates.
  // =================================================================================================================
  var FRAG_HEAD = [
    '#if __VERSION__ >= 300',
    '#define RP_FW(x) fwidth(x)',
    '#else',
    '#define RP_FW(x) (x * 0.0 + 0.02)',
    '#endif',
    'varying float vGlow; varying float vPat; varying vec3 vPL; varying vec3 vNL; varying vec3 vPW; varying vec3 vNW;',
    'uniform float uTime; uniform float uHatch; uniform vec3 uInk; uniform vec3 uRimC; uniform vec3 uHazeC; uniform float uHazeK;',
    'vec3 rpEmit = vec3(0.0); vec2 rpUV = vec2(0.0);',
    'float rpH(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
    'float rpN(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(rpH(i), rpH(i + vec2(1.0, 0.0)), f.x), mix(rpH(i + vec2(0.0, 1.0)), rpH(i + vec2(1.0, 1.0)), f.x), f.y); }',
    'float rpGrid(float v, float wd) { float w = RP_FW(v); float d = abs(fract(v) - 0.5);',
    '  return mix(smoothstep(0.5 - wd - w, 0.5 - wd + w, d), wd * 2.0, smoothstep(0.25, 0.7, w)); }',
    'float rpBox(vec2 f, vec2 c, vec2 hs) { vec2 w = vec2(RP_FW(f)) + 1e-4; vec2 d = abs(f - c) - hs; vec2 m = 1.0 - smoothstep(-w, w, d); return m.x * m.y; }',
    'vec3 rpAshlar(vec3 c, vec2 uv, float bw, float bh) {',
    '  vec2 b = vec2(uv.x / bw, uv.y / bh); float row = floor(b.y); b.x += mod(row, 2.0) * 0.5;',
    '  float m = max(rpGrid(b.y, 0.045), rpGrid(b.x, 0.03));',
    '  c *= 0.84 + 0.26 * rpH(floor(b) + vec2(row * 3.7, 1.0)); c *= 0.88 + 0.2 * rpN(uv * 2.3);',
    '  return mix(c, c * 0.5, m); }',
    'vec3 rpPattern(vec3 c) {',
    '  float pat = floor(vPat + 0.5);',
    '  bool wld = pat > 9.5;',
    '  vec3 p = wld ? vPW : vPL;',
    '  vec3 n = normalize(wld ? vNW : vNL);',
    '  vec3 an = abs(n); float top = 0.0; vec2 uv;',
    '  if (an.y >= an.x && an.y >= an.z) { uv = p.xz; top = 1.0; }',
    '  else if (an.x >= an.z) uv = vec2(p.z, p.y);',
    '  else uv = vec2(p.x, p.y);',
    '  rpUV = uv;',
    '  if (pat < 0.5) return c;',
    '  if (pat == 1.0 || pat == 14.0) {',   // brick
    '    vec2 b = vec2(uv.x / 0.25, uv.y / 0.085); float row = floor(b.y); b.x += mod(row, 2.0) * 0.5;',
    '    float m = max(rpGrid(b.y, 0.1), rpGrid(b.x, 0.05));',
    '    c *= 0.78 + 0.36 * rpH(floor(b) + vec2(row * 7.0, 3.0));',
    '    return mix(c, c * 0.45 + 0.01, m); }',
    '  if (pat == 2.0) {',   // wood planks
    '    float v = uv.y / 0.17; float j = rpGrid(v, 0.06);',
    '    float g = rpN(vec2(uv.x * 2.0 + floor(v) * 5.3, uv.y * 26.0));',
    '    c *= (0.8 + 0.3 * g) * (0.88 + 0.22 * rpH(vec2(floor(v), 9.0)));',
    '    return mix(c, c * 0.42, j); }',
    '  if (pat == 3.0) { return c * (0.82 + 0.3 * rpN(uv * 7.0)); }',   // metal
    '  if (pat == 4.0) {',   // awning stripes (along the local z)
    '    float s = (top > 0.5 ? uv.y : uv.x) / 0.55; float w = RP_FW(s) + 0.02;',
    '    float band = smoothstep(0.25 - w, 0.25 + w, abs(fract(s) - 0.5));',
    '    c = mix(c, vec3(0.78, 0.66, 0.44), band);',
    '    return c * (0.9 + 0.12 * rpN(uv * 9.0)); }',
    '  if (pat == 5.0 || pat == 15.0) {',   // plaster
    '    c *= 0.8 + 0.32 * rpN(uv * 1.6);',
    '    if (pat == 15.0 && top < 0.5) { float fy = (uv.y + 40.0) / 3.1; c = mix(c, c * 1.22, rpGrid(fy, 0.035)); }',
    '    return c; }',
    '  if (pat == 6.0 || pat == 12.0) {',   // roof tiles, courses parallel to the eaves
    '    if (pat == 12.0 && top < 0.5) return c * (0.55 + 0.2 * rpN(uv * 1.5));',
    '    float course = (pat == 12.0 ? abs(p.x) : -p.y) / 0.27;',
    '    float along = (pat == 12.0 ? p.z : (p.x + p.z) * 0.7) / 0.23 + mod(floor(course), 2.0) * 0.5;',
    '    float fc = fract(course);',
    '    c *= (0.62 + 0.48 * smoothstep(0.0, 0.6, fc)) * (0.85 + 0.3 * rpH(vec2(floor(along), floor(course))));',
    '    c = mix(c, c * 0.5, rpGrid(along, 0.05));',
    '    return c * (0.85 + 0.25 * rpN(p.xz * 0.4)); }',
    '  if (pat == 7.0) { c *= 0.9 + 0.12 * rpN(uv * 14.0); return c * (0.86 + 0.14 * sin(uv.x * 11.0)); }',   // cloth
    '  if (pat == 8.0 || pat == 9.0) {',   // staves (tank: round y; barrel: round x)
    '    float a = pat == 8.0 ? atan(p.z, p.x) : atan(p.y, p.z); float v = a * 4.0;',
    '    float j = rpGrid(v, 0.05); c *= 0.8 + 0.3 * rpH(vec2(floor(v), 4.0));',
    '    c *= 0.9 + 0.15 * rpN(vec2(v, p.y * 9.0 + p.x * 9.0));',
    '    return mix(c, c * 0.42, j); }',
    '  if (pat == 10.0) {',   // the running deck: slates, lead seams between the lanes
    '    if (top < 0.5) return rpAshlar(c * 1.6 + vec3(0.03, 0.025, 0.02), uv, 0.8, 0.3);',
    '    vec2 s = vec2(p.x / 0.46, p.z / 0.32); float row = floor(s.y); s.x += mod(row, 2.0) * 0.5;',
    '    float j = max(rpGrid(s.y, 0.07), rpGrid(s.x, 0.04));',
    '    c *= 0.72 + 0.42 * rpH(floor(s) + vec2(0.0, row * 3.1));',
    '    c *= 0.82 + 0.3 * rpN(p.xz * vec2(0.5, 0.18));',
    '    c = mix(c, c * 0.36, j);',
    '    float fw = RP_FW(p.x) + 0.004;',
    '    float seam = 1.0 - smoothstep(0.07 - fw, 0.07 + fw, abs(abs(p.x) - 1.1));',
    '    float ridge = 1.0 - smoothstep(0.015 - fw, 0.015 + fw, abs(abs(p.x) - 1.1));',
    '    c = mix(c, vec3(0.085, 0.09, 0.105), seam);',
    '    c = mix(c, vec3(0.32, 0.31, 0.3), ridge * 0.8);',
    '    return c; }',
    '  if (pat == 11.0) {',   // facades with windows (lit at random)
    '    c *= 0.76 + 0.36 * rpN(uv * vec2(0.45, 0.8));',
    '    if (top > 0.5) return c * 0.6;',
    '    float fy = (uv.y + 40.0) / 3.1;',
    '    c = mix(c, c * 1.25, rpGrid(fy, 0.035));',
    '    vec2 g = vec2(uv.x / 2.5, fy); vec2 cell = floor(g); vec2 f = fract(g);',
    '    float face = floor(n.x * 2.0 + 2.5) * 13.0 + floor(n.z * 2.0 + 2.5) * 5.0;',
    '    float win = rpBox(f, vec2(0.5, 0.52), vec2(0.15, 0.24));',
    '    float frame = clamp(rpBox(f, vec2(0.5, 0.52), vec2(0.23, 0.3)) - win, 0.0, 1.0);',
    '    float r = rpH(cell + vec2(face, 1.7));',
    '    float lit = step(r, 0.34);',
    '    vec3 warm = vec3(1.0, 0.5, 0.17) * (0.55 + 0.6 * rpH(cell * 1.7 + face));',
    '    float bars = max(rpGrid(f.x * 2.0 - 0.5, 0.05), rpGrid(f.y * 3.0, 0.05)) * win;',
    '    vec3 glass = mix(vec3(0.012, 0.014, 0.024), warm * 0.4, lit) * (1.0 - bars * 0.7);',
    '    c = mix(c, c * 0.3, frame);',
    '    c = mix(c, glass, win);',
    '    rpEmit += warm * win * lit * (1.0 - bars * 0.8) * 1.5;',
    '    return c; }',
    '  if (pat == 13.0) return rpAshlar(c, uv, 0.9, 0.42);',
    '  if (pat == 16.0) return rpAshlar(c, uv, 0.7, 0.35);',
    '  return c;',
    '}'
  ].join('\n');

  function patchUber(sh, mat, U) {
    sh.uniforms.uTime = U.uTime;
    sh.uniforms.uHatch = U.uHatch;
    sh.uniforms.uInk = U.uInk;
    sh.uniforms.uRimC = U.uRimC;
    sh.uniforms.uHazeC = mat.userData.rpHazeC;
    sh.uniforms.uHazeK = mat.userData.rpHazeK;
    sh.vertexShader = 'attribute float aGlow;\nattribute float aPat;\nuniform float uTime;\n' +
      'varying float vGlow; varying float vPat; varying vec3 vPL; varying vec3 vNL; varying vec3 vPW; varying vec3 vNW;\n' +
      sh.vertexShader
        .replace('#include <begin_vertex>', [
          '#include <begin_vertex>',
          'vPL = position; vNL = normal; vGlow = aGlow; vPat = aPat;',
          '#ifdef RP_SWAY',
          '{ float ph = 0.0;',
          '#ifdef USE_INSTANCING',
          '  ph = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;',
          '#endif',
          '  float w = clamp(-position.y / 1.3, 0.0, 1.0); w = w * (0.35 + 0.65 * w);',
          '  transformed.z += w * (sin(uTime * 2.1 + ph + position.x * 1.3) * 0.13 + sin(uTime * 3.7 + ph * 1.7 + position.x * 2.1) * 0.05);',
          '  transformed.x += w * sin(uTime * 1.6 + ph) * 0.04; }',
          '#endif'
        ].join('\n'))
        .replace('#include <project_vertex>', [
          '#include <project_vertex>',
          '{ vec4 rw = vec4(transformed, 1.0); vec3 rn = objectNormal;',
          '#ifdef USE_INSTANCING',
          '  rw = instanceMatrix * rw; mat3 im = mat3(instanceMatrix);',
          '  rn = im * (rn / vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2])));',
          '#endif',
          '  rw = modelMatrix * rw; vPW = rw.xyz; vNW = normalize(mat3(modelMatrix) * rn); }'
        ].join('\n'));
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_HEAD)
      .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb = rpPattern(diffuseColor.rgb);')
      .replace('#include <lights_physical_fragment>', [
        '#include <lights_physical_fragment>',
        '#ifdef RP_SPECK',
        '  material.specularColor *= RP_SPECK; material.specularF90 *= RP_SPECK;',   // matte slate and plaster: no grazing glare toward the dusk
        '#endif'
      ].join('\n'))
      .replace('#include <emissivemap_fragment>', [
        '#include <emissivemap_fragment>',
        '  totalEmissiveRadiance += diffuseColor.rgb * vGlow * 2.2 + rpEmit;',
        '  totalEmissiveRadiance += uRimC * pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 3.0);'
      ].join('\n'))
      .replace('#include <output_fragment>', [
        '#ifndef RP_NOHATCH',
        '  { float lumD = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) + 0.002;',
        '    float lumL = dot(outgoingLight - totalEmissiveRadiance, vec3(0.3, 0.59, 0.11));',
        '    float sh = lumL / lumD;',
        '    vec2 hu = rpUV * 12.0;',
        '    float h1 = rpGrid((hu.x + hu.y) * 0.7071, 0.17);',
        '    float h2 = rpGrid((hu.x - hu.y) * 0.7071, 0.17);',
        '    float ink = clamp(h1 * (1.0 - smoothstep(0.12, 0.5, sh)) + h2 * (1.0 - smoothstep(0.03, 0.2, sh)), 0.0, 1.0) * uHatch;',
        '    outgoingLight = mix(outgoingLight, outgoingLight * 0.3 + uInk, ink); }',
        '#endif',
        '#include <output_fragment>'
      ].join('\n'))
      .replace('#include <fog_fragment>', '#include <fog_fragment>\n#ifdef RP_HAZE\n  gl_FragColor.rgb = mix(gl_FragColor.rgb, uHazeC, uHazeK);\n#endif');
  }

  // =================================================================================================================
  // RPWorld.create
  // =================================================================================================================
  function create(T, scene, opts) {
    opts = opts || {};
    var lowPower = opts.lowPower != null ? !!opts.lowPower : ((navigator.hardwareConcurrency || 4) <= 4);
    var shadows = opts.shadows != null ? !!opts.shadows : !lowPower;
    var camera = opts.camera || null;
    var renderer = opts.renderer || null;
    var C = withHelpers(opts.course || window.RPCourse || PLACEHOLDER);
    var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var AHEAD = lowPower ? 150 : 195, BEHIND = 16;
    var FOG_NEAR = 34, FOG_FAR = AHEAD - 2;
    var camFar = camera && camera.far ? camera.far : 260;
    var SKY_R = Math.min(240, camFar * 0.9);
    var RUNUP = C.RUNUP || 40, END_PAD = C.END_PAD || 14, TOTAL = C.total;
    var TOWER_D = TOTAL + END_PAD;
    var LEGN = C.legs.length;

    var root = new T.Group();
    root.name = 'rp-world';
    scene.add(root);
    var disposables = [];
    function keep(x) { disposables.push(x); return x; }

    // ---------------------------------------------------------------- palette (display-space for fog/sky/particles)
    var PAL = {
      fog: 0x2a2134, skyTop: 0x080a17, skyHigh: 0x141533, skyMid: 0x2b2343, horizonBack: 0x34283f, horizonAhead: 0xb2603a,
      ember: 0xffa04a, gold: 0xffd682, smoke: 0x6c6070, dust: 0x9a8a7c, chips: 0x2a2c34
    };
    scene.fog = new T.Fog(0xffffff, FOG_NEAR, FOG_FAR);
    setDisp(scene.fog.color, PAL.fog);
    scene.background = setDisp(new T.Color(), PAL.fog);

    var U = {
      uTime: { value: 0 },
      uHatch: { value: lowPower ? 0 : 0.55 },
      uInk: { value: new T.Color(0, 0, 0) },
      uRimC: { value: new T.Color(0, 0, 0) }
    };
    setLin(U.uInk.value, 0x0c0a12).multiplyScalar(0.5);
    setLin(U.uRimC.value, 0x8a96d8).multiplyScalar(0.16);

    function uberMat(o) {
      o = o || {};
      var m = new T.MeshStandardMaterial({ vertexColors: true, roughness: o.roughness != null ? o.roughness : 0.84, metalness: o.metalness || 0,
        side: o.side || T.FrontSide, fog: o.fog !== false });
      m.defines = Object.assign({}, m.defines || {});
      var key = 'rp-uber';
      if (o.sway) { m.defines.RP_SWAY = ''; key += '-s'; }
      if (o.haze) { m.defines.RP_HAZE = ''; key += '-h'; }
      if (lowPower) { m.defines.RP_NOHATCH = ''; key += '-n'; }
      if (o.spec != null) { m.defines.RP_SPECK = o.spec.toFixed(2); key += '-k' + o.spec; }
      if (o.ic) key += '-c';
      m.userData.rpOpts = o;
      m.userData.rpHazeC = { value: setDisp(new T.Color(), PAL.fog) };
      m.userData.rpHazeK = { value: 0 };
      m.extensions = { derivatives: true };
      m.onBeforeCompile = function (sh) { patchUber(sh, m, U); };
      m.customProgramCacheKey = function () { return key; };
      return keep(m);
    }
    // r149 does not switch programs when a shared material meets an InstancedMesh with instanceColor after one without
    // (needsProgramChange ignores instancingColor), so pools with per-instance colours get their own twin material.
    function colorTwin(m) {
      if (!m.userData.rpOpts) return m;
      if (!m.userData.rpTwin) m.userData.rpTwin = uberMat(Object.assign({}, m.userData.rpOpts, { ic: true }));
      return m.userData.rpTwin;
    }
    var M = {
      city: uberMat({ spec: 0.3 }),
      metal: uberMat({ metalness: 0.55, roughness: 0.38 }),
      cloth: uberMat({ sway: !reduced, side: T.DoubleSide, roughness: 0.92, spec: 0.2 }),
      tower: uberMat({ haze: true, fog: false, spec: 0.3 })
    };

    // ---------------------------------------------------------------- geometry builder (merged, vertex colour + pattern + glow)
    var _m4 = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(), _n3 = new T.Matrix3();
    var _v = new T.Vector3(), _w = new T.Vector3();
    function Builder() { this.P = []; this.N = []; this.UV = []; this.C = []; this.G = []; this.K = []; }
    Builder.prototype.add = function (geo, o) {
      o = o || {};
      var g = geo.index ? geo.toNonIndexed() : geo;
      _e.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ');
      _q.setFromEuler(_e);
      _m4.compose(_p.set(o.x || 0, o.y || 0, o.z || 0), _q, _s.set(o.sx || 1, o.sy || 1, o.sz || 1));
      _n3.getNormalMatrix(_m4);
      var P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv;
      var c = lin(o.c == null ? 0xffffff : o.c), glow = o.glow || 0, pat = o.pat || 0;
      for (var i = 0; i < P.count; i++) {
        _v.fromBufferAttribute(P, i).applyMatrix4(_m4);
        this.P.push(_v.x, _v.y, _v.z);
        if (N) { _w.fromBufferAttribute(N, i).applyMatrix3(_n3).normalize(); this.N.push(_w.x, _w.y, _w.z); } else this.N.push(0, 1, 0);
        if (UV) this.UV.push(UV.getX(i), UV.getY(i)); else this.UV.push(0, 0);
        this.C.push(c[0], c[1], c[2]); this.G.push(glow); this.K.push(pat);
      }
      if (g !== geo) g.dispose();
      geo.dispose();
      return this;
    };
    Builder.prototype.box = function (w, h, d, o) { return this.add(new T.BoxGeometry(w, h, d), o); };
    Builder.prototype.cyl = function (rt, rb, h, seg, o) { return this.add(new T.CylinderGeometry(rt, rb, h, seg || 10, 1, !!(o && o.open), (o && o.t0) || 0, (o && o.tl) || Math.PI * 2), o); };
    Builder.prototype.cone = function (r, h, seg, o) { return this.add(new T.ConeGeometry(r, h, seg || 10), o); };
    Builder.prototype.torus = function (r, t, o) { return this.add(new T.TorusGeometry(r, t, 6, (o && o.seg) || 20), o); };
    Builder.prototype.sphere = function (r, o) { return this.add(new T.SphereGeometry(r, (o && o.ws) || 10, (o && o.hs) || 8, 0, Math.PI * 2, 0, (o && o.half) ? Math.PI / 2 : Math.PI), o); };
    Builder.prototype.plane = function (w, h, o) { return this.add(new T.PlaneGeometry(w, h, (o && o.ws) || 1, (o && o.hs) || 1), o); };
    Builder.prototype.prism = function (pts, o) {   // triangle (or polygon) in XY, extruded along z from -0.5 to 0.5
      var sh = new T.Shape();
      sh.moveTo(pts[0], pts[1]);
      for (var i = 2; i < pts.length; i += 2) sh.lineTo(pts[i], pts[i + 1]);
      sh.closePath();
      var g = new T.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false });
      g.translate(0, 0, -0.5);
      return this.add(g, o);
    };
    Builder.prototype.lathe = function (pts, seg, o) { return this.add(new T.LatheGeometry(pts.map(function (q) { return new T.Vector2(q[0], q[1]); }), seg || 14), o); };
    Builder.prototype.geo = function () {
      var g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(this.N, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(this.UV, 2));
      g.setAttribute('color', new T.Float32BufferAttribute(this.C, 3));
      g.setAttribute('aGlow', new T.Float32BufferAttribute(this.G, 1));
      g.setAttribute('aPat', new T.Float32BufferAttribute(this.K, 1));
      g.computeBoundingSphere();
      return keep(g);
    };

    // ---------------------------------------------------------------- instanced pools, streamed by distance D
    var pools = [];
    function Pool(name, geo, mat, o) {
      o = o || {};
      this.name = name; this.geo = geo; this.mat = mat; this.o = o;
      this.items = []; this.mesh = null; this.sig = ''; this.maxLen = 0; this.dyn = !!o.dyn;
      pools.push(this);
    }
    var _mm = new T.Matrix4();
    Pool.prototype.add = function (x, y, z, ry, sx, sy, sz, color, rx, rz) {
      _e.set(rx || 0, ry || 0, rz || 0);
      _q.setFromEuler(_e);
      _mm.compose(_p.set(x, y, z), _q, _s.set(sx == null ? 1 : sx, sy == null ? (sx == null ? 1 : sx) : sy, sz == null ? (sx == null ? 1 : sx) : sz));
      var len = Math.max(Math.abs(sz || 1), Math.abs(sx || 1)) * 0.5 + 2;
      var it = { D0: -z - len, D1: -z + len, e: new Float32Array(_mm.elements), c: color == null ? null : color };
      this.items.push(it);
      return it;
    };
    Pool.prototype.addSpan = function (it, D0, D1) { it.D0 = Math.min(it.D0, D0); it.D1 = Math.max(it.D1, D1); return it; };
    Pool.prototype.finalize = function () {
      var it = this.items, self = this;
      it.sort(function (a, b) { return a.D0 - b.D0; });
      this.D0s = new Float32Array(it.length);
      var ends = [];
      for (var i = 0; i < it.length; i++) { this.D0s[i] = it[i].D0; this.maxLen = Math.max(this.maxLen, it[i].D1 - it[i].D0); ends.push(it[i].D1); }
      ends.sort(function (a, b) { return a - b; });
      // capacity: the most items any window can hold
      var W = BEHIND + AHEAD + 4, cap = 0;
      function upper(arr, v) { var lo = 0, hi = arr.length; while (lo < hi) { var m = (lo + hi) >> 1; if (arr[m] <= v) lo = m + 1; else hi = m; } return lo; }
      var first = it.length ? it[0].D0 - W : 0, last = it.length ? ends[ends.length - 1] : 0;
      for (var a = first; a <= last; a += 2) cap = Math.max(cap, upper(this.D0s, a + W) - upper(ends, a));
      cap = Math.max(1, cap + 2);
      if (this.o.capacity) cap = this.o.capacity;
      this.cap = cap;
      var hasColor = it.some(function (q) { return q.c != null; }) || this.o.colors;
      if (hasColor) this.mat = colorTwin(this.mat);
      var mesh = new T.InstancedMesh(this.geo, this.mat, cap);
      mesh.name = 'rp-' + this.name;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.count = 0;
      mesh.castShadow = shadows && !!this.o.cast;
      mesh.receiveShadow = shadows && this.o.receive !== false;
      if (this.o.renderOrder != null) mesh.renderOrder = this.o.renderOrder;
      if (hasColor) {
        var white = new T.Color(1, 1, 1);
        for (var k = 0; k < cap; k++) mesh.setColorAt(k, white);
        mesh.instanceColor.setUsage(T.DynamicDrawUsage);
        it.forEach(function (q) { if (q.c != null && !q.c.isColor) q.c = self.o.display ? setDisp(new T.Color(), q.c) : setLin(new T.Color(), q.c); });
      }
      mesh.visible = false;
      this.mesh = mesh;
      root.add(mesh);
    };
    Pool.prototype.refresh = function (near, far) {
      if (this.dyn) return;
      var it = this.items, D0s = this.D0s, n = 0;
      var lo = 0, hi = it.length, v = near - this.maxLen;
      while (lo < hi) { var m = (lo + hi) >> 1; if (D0s[m] < v) lo = m + 1; else hi = m; }
      var start = lo; lo = start; hi = it.length;
      while (lo < hi) { var m2 = (lo + hi) >> 1; if (D0s[m2] < far) lo = m2 + 1; else hi = m2; }
      var end = lo, firstIn = -1, lastIn = -1;
      for (var i = start; i < end; i++) if (it[i].D1 > near) { if (firstIn < 0) firstIn = i; lastIn = i; n++; }
      var sig = firstIn + ':' + lastIn + ':' + n;
      if (sig === this.sig) return;
      this.sig = sig;
      var arr = this.mesh.instanceMatrix.array, col = this.mesh.instanceColor, k = 0;
      for (i = start; i < end && k < this.cap; i++) {
        var q = it[i];
        if (q.D1 <= near) continue;
        arr.set(q.e, k * 16);
        if (col) { if (q.c) col.setXYZ(k, q.c.r, q.c.g, q.c.b); else col.setXYZ(k, 1, 1, 1); }
        k++;
      }
      this.mesh.count = k;
      this.mesh.visible = k > 0;
      this.mesh.instanceMatrix.needsUpdate = true;
      if (col) col.needsUpdate = true;
    };

    // ---------------------------------------------------------------- billboards (glows, flames): one draw call each
    function canvasTex(w, h, draw) {
      var cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      draw(cv.getContext('2d'), w, h);
      var t = new T.CanvasTexture(cv);
      return keep(t);
    }
    var glowTex = canvasTex(64, 64, function (g, w) {
      var gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(255,255,255,0.55)');
      gr.addColorStop(0.5, 'rgba(255,255,255,0.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, w);
    });
    var flameTex = canvasTex(64, 128, function (g, w, h) {
      for (var i = 0; i < 3; i++) {
        var s = 1 - i * 0.3;
        var gr = g.createRadialGradient(w / 2, h * 0.78, 2, w / 2, h * 0.62, h * 0.5 * s);
        gr.addColorStop(0, i === 2 ? 'rgba(255,250,220,1)' : i === 1 ? 'rgba(255,200,90,0.9)' : 'rgba(255,110,30,0.75)');
        gr.addColorStop(1, 'rgba(255,80,10,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(w / 2, h * (0.08 + i * 0.12));
        g.bezierCurveTo(w * (0.5 + 0.42 * s), h * 0.5, w * (0.5 + 0.36 * s), h * 0.95, w / 2, h * 0.95);
        g.bezierCurveTo(w * (0.5 - 0.36 * s), h * 0.95, w * (0.5 - 0.42 * s), h * 0.5, w / 2, h * (0.08 + i * 0.12));
        g.fill();
      }
    });
    function billboardMat(tex, flick, stretch) {
      return keep(new T.ShaderMaterial({
        uniforms: { map: { value: tex }, uTime: U.uTime, uFogNear: { value: FOG_NEAR }, uFogFar: { value: FOG_FAR + 30 }, uFlick: { value: flick }, uStretch: { value: stretch } },
        vertexShader: [
          'varying vec2 vUv; varying vec3 vC; varying float vA;',
          'uniform float uTime; uniform float uFogNear; uniform float uFogFar; uniform float uFlick; uniform float uStretch;',
          'void main() {',
          '  vec4 c = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);',
          '  float s = length(instanceMatrix[0].xyz);',
          '  float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 0.61 + instanceMatrix[3].y * 2.3;',
          '  float fl = 1.0 + uFlick * (sin(uTime * 8.0 + ph) * 0.08 + sin(uTime * 19.0 + ph * 2.3) * 0.06 + sin(uTime * 3.1 + ph * 0.7) * 0.05);',
          '  c.xy += position.xy * s * vec2(1.0, mix(1.0, fl * fl, uStretch));',
          '  c.z += 0.25 * s;',
          '  gl_Position = projectionMatrix * c;',
          '  vUv = uv;',
          '#ifdef USE_INSTANCING_COLOR',
          '  vC = instanceColor;',
          '#else',
          '  vC = vec3(1.0);',
          '#endif',
          '  vA = (1.0 - smoothstep(uFogNear, uFogFar, -c.z)) * mix(fl, 1.0, uStretch * 0.6);',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform sampler2D map; varying vec2 vUv; varying vec3 vC; varying float vA;',
          'void main() { vec4 t = texture2D(map, vUv); gl_FragColor = vec4(vC * t.rgb, t.a * vA); }'
        ].join('\n'),
        transparent: true, depthWrite: false, blending: T.AdditiveBlending
      }));
    }
    var glowGeo = keep(new T.PlaneGeometry(1, 1));
    var flameGeo = keep(new T.PlaneGeometry(1, 2));
    flameGeo.translate(0, 0.85, 0);

    // ---------------------------------------------------------------- the props (local origin on the deck, +z faces the player)
    function geoRoofRow() {
      var b = new Builder();
      b.box(DECK * 2, 0.3, 1, { y: -0.15, c: 0x40464f, pat: 10 });
      [-1, 1].forEach(function (s) {
        b.box(0.24, 0.26, 1, { x: s * DECK, y: 0.05, c: 0xc6b897, pat: 13 });
        var dx = EAVE_X - DECK - 0.12, dy = -EAVE_Y, len = Math.sqrt(dx * dx + dy * dy), ang = Math.atan2(dy, dx);
        b.box(len + 0.3, 0.2, 1, { x: s * (DECK + 0.12 + dx / 2), y: EAVE_Y / 2 - 0.06, rz: -s * ang, c: 0x7c4c2c, pat: 12 });
        b.prism(s > 0 ? [DECK, -0.3, DECK, EAVE_Y, EAVE_X, EAVE_Y] : [-DECK, -0.3, -EAVE_X, EAVE_Y, -DECK, EAVE_Y], { c: 0x9c8a74, pat: 11 });
        b.box(0.22, 0.34, 1, { x: s * (EAVE_X + 0.1), y: EAVE_Y - 0.06, c: 0x3a2a20, pat: 2 });
      });
      b.box(EAVE_X * 2, EAVE_Y - BOT, 1, { y: (EAVE_Y + BOT) / 2, c: 0x8e7e6c, pat: 11 });
      return b.geo();
    }
    function geoRim() {   // the stone lip on a roof edge (overhang toward +z)
      var b = new Builder();
      b.box(DECK * 2 + 0.3, 0.2, 0.5, { y: 0.0, z: -0.13, c: 0xe2d3b2, pat: 13 });
      b.box(DECK * 2 + 0.1, 0.26, 0.24, { y: -0.36, z: -0.02, c: 0x3a2e34, pat: 0 });
      b.box(EAVE_X * 2 + 0.2, 0.22, 0.3, { y: EAVE_Y - 0.25, z: -0.02, c: 0xb9aa8c, pat: 13 });
      return b.geo();
    }
    function geoLanternPost() {
      var b = new Builder();
      b.cyl(0.05, 0.07, 1.55, 8, { y: 0.78, c: 0x26242a, pat: 3 });
      b.box(0.16, 0.1, 0.16, { y: 0.06, c: 0x26242a, pat: 3 });
      b.box(0.2, 0.3, 0.2, { y: 1.72, c: 0xffc070, glow: 1.6 });
      b.cone(0.18, 0.18, 4, { y: 1.96, ry: Math.PI / 4, c: 0x26242a, pat: 3 });
      b.box(0.24, 0.04, 0.24, { y: 1.56, c: 0x26242a, pat: 3 });
      return b.geo();
    }
    function geoRamp() {   // unit length along z, flat; tilted per instance
      var b = new Builder();
      b.box(1.8, 0.12, 1, { y: -0.06, c: 0x7c5434, pat: 2 });
      for (var i = 0; i < 7; i++) b.box(1.8, 0.05, 0.035, { y: 0.02, z: -0.45 + i * 0.15, c: 0x4a3220, pat: 2 });
      [-1, 1].forEach(function (s) { b.box(0.09, 0.22, 1, { x: s * 0.94, y: 0.02, c: 0x5a3a24, pat: 2 }); });
      return b.geo();
    }
    function geoPlank() {
      var b = new Builder();
      [-1, 1].forEach(function (s) {
        b.box(0.64, 0.1, 1, { x: s * 0.35, y: -0.05, c: 0x86603c, pat: 2 });
        b.cyl(0.025, 0.025, 1, 5, { x: s * 0.86, y: 0.72, rx: Math.PI / 2, c: 0xcbb98e, pat: 7 });
      });
      for (var i = 0; i < 5; i++) b.box(1.5, 0.07, 0.1, { y: -0.13, z: -0.45 + i * 0.225, c: 0x4a3220, pat: 2 });
      return b.geo();
    }
    function geoPlankPosts() {   // at each end of a plank bridge
      var b = new Builder();
      [-1, 1].forEach(function (s) { b.cyl(0.05, 0.06, 0.85, 6, { x: s * 0.86, y: 0.4, c: 0x4a3220, pat: 2 }); });
      return b.geo();
    }
    function geoChimneyRow() {
      var b = new Builder();
      b.box(1.7, 0.5, 0.78, { y: 0.25, c: 0x8c4231, pat: 1 });
      b.box(1.76, 0.08, 0.8, { y: 0.54, c: 0xcdbf9f, pat: 16 });
      [-0.55, 0, 0.55].forEach(function (x) {
        b.cyl(0.15, 0.19, 0.3, 10, { x: x, y: 0.73, c: 0xb4643e, pat: 0 });
        b.cyl(0.18, 0.18, 0.05, 10, { x: x, y: 0.88, c: 0xc47450, pat: 0 });
        b.cyl(0.12, 0.12, 0.012, 8, { x: x, y: 0.905, c: 0x0e0a0a, pat: 0 });
      });
      return b.geo();
    }
    function geoBrazier() {
      var b = new Builder();
      for (var i = 0; i < 3; i++) {
        var a = i * Math.PI * 2 / 3;
        b.cyl(0.03, 0.04, 0.66, 5, { x: Math.cos(a) * 0.26, y: 0.3, z: Math.sin(a) * 0.26, rx: Math.sin(a) * 0.3, rz: -Math.cos(a) * 0.3, c: 0x232228, pat: 3 });
      }
      b.cyl(0.5, 0.28, 0.32, 14, { y: 0.7, c: 0x38303a, pat: 3 });
      b.torus(0.5, 0.035, { y: 0.86, rx: Math.PI / 2, c: 0xb88a40, pat: 3 });
      b.cyl(0.46, 0.46, 0.05, 14, { y: 0.83, c: 0xff7a30, glow: 2.4 });
      return b.geo();
    }
    function geoCrate() {
      var b = new Builder();
      b.box(1.0, 0.86, 0.96, { x: -0.22, y: 0.43, c: 0x8c6238, pat: 2 });
      [[-0.71, -0.47], [0.27, -0.47], [-0.71, 0.47], [0.27, 0.47]].forEach(function (q) { b.box(0.08, 0.88, 0.08, { x: q[0], y: 0.44, z: q[1], c: 0x4a3220, pat: 2 }); });
      [0.04, 0.84].forEach(function (y) { b.box(1.04, 0.07, 1.0, { x: -0.22, y: y, c: 0x4a3220, pat: 2 }); });
      b.box(0.08, 1.2, 0.02, { x: -0.22, y: 0.43, z: 0.485, rz: 0.82, c: 0x4a3220, pat: 2 });
      b.box(0.5, 0.48, 0.56, { x: 0.5, y: 0.24, ry: 0.25, c: 0x9e744a, pat: 2 });
      b.sphere(0.3, { x: 0.47, y: 0.6, sx: 1, sy: 0.75, sz: 0.9, c: 0xb8a070, pat: 7 });
      return b.geo();
    }
    function geoBarrel() {   // axis along x, centred at the origin
      var b = new Builder(), pts = [];
      for (var i = 0; i <= 8; i++) { var y = -0.62 + i * 0.155, u = y / 0.62; pts.push([0.44 - 0.07 * u * u, y]); }
      b.lathe(pts, 18, { rz: Math.PI / 2, c: 0x7e4e2a, pat: 9 });
      [-0.48, -0.16, 0.16, 0.48].forEach(function (x) { b.torus(0.448 - 0.07 * (x / 0.62) * (x / 0.62) + 0.004, 0.028, { x: x, ry: Math.PI / 2, c: 0x2a2a30, pat: 3, seg: 18 }); });
      [-1, 1].forEach(function (s) { b.cyl(0.37, 0.37, 0.02, 16, { x: s * 0.62, rz: Math.PI / 2, c: 0x5a3820, pat: 2 }); });
      return b.geo();
    }
    function geoLaundryFrame() {
      var b = new Builder();
      [-1, 1].forEach(function (s) {
        b.cyl(0.055, 0.07, 3.5, 7, { x: s * 3.74, y: 1.75, c: 0x5a4030, pat: 2 });
        b.box(0.18, 0.06, 0.06, { x: s * 3.74, y: 3.4, c: 0x5a4030, pat: 2 });
      });
      b.cyl(0.018, 0.018, 7.5, 4, { y: 3.32, rz: Math.PI / 2, c: 0xd8caa6, pat: 0 });
      return b.geo();
    }
    function geoLaundryLane() {   // two long sheets pinned at y = 0, hanging to -2.15
      var b = new Builder();
      var cols = [0xefe8d6, 0xdcd0b4];
      [-0.47, 0.47].forEach(function (x, i) {
        var g = new T.PlaneGeometry(0.9, 2.15, 3, 6);
        g.translate(0, -1.075, 0);
        b.add(g, { x: x, z: i ? 0.03 : -0.03, c: cols[i], pat: 7 });
        b.box(0.05, 0.08, 0.04, { x: x - 0.32, y: -0.02, c: 0x6a5030 });
        b.box(0.05, 0.08, 0.04, { x: x + 0.32, y: -0.02, c: 0x6a5030 });
      });
      return b.geo();
    }
    function geoBeamFrame() {
      var b = new Builder();
      [-1, 1].forEach(function (s) {
        b.box(0.24, 4.5, 0.24, { x: s * 3.74, y: 2.25, c: 0x4a3222, pat: 2 });
        b.box(0.14, 1.1, 0.14, { x: s * 3.35, y: 3.95, rz: s * 0.78, c: 0x4a3222, pat: 2 });
      });
      b.box(7.8, 0.26, 0.3, { y: 4.38, c: 0x4a3222, pat: 2 });   // above the chase camera (deck + 3.4)
      return b.geo();
    }
    function geoBeamLane() {
      var b = new Builder();
      b.box(2.02, 0.42, 0.44, { y: 1.33, c: 0x5e3c22, pat: 2 });
      b.box(2.02, 0.12, 0.3, { y: 2.36, c: 0x5e3c22, pat: 2 });
      var dl = Math.sqrt(1.9 * 1.9 + 0.76 * 0.76), a = Math.atan2(0.76, 1.9);
      b.box(dl, 0.11, 0.1, { y: 1.93, z: 0.06, rz: a, c: 0x4e3220, pat: 2 });
      b.box(dl, 0.11, 0.1, { y: 1.93, z: -0.06, rz: -a, c: 0x4e3220, pat: 2 });
      [-0.86, 0.86].forEach(function (x) {
        b.box(0.06, 1.9, 0.06, { x: x, y: 3.32, c: 0x26242a, pat: 3 });
        b.box(0.14, 0.62, 0.46, { x: x, y: 1.85, c: 0x5e3c22, pat: 2 });
      });
      [-0.6, 0, 0.6].forEach(function (x) { b.cyl(0.04, 0.04, 0.46, 6, { x: x, y: 1.33, rx: Math.PI / 2, c: 0x2a2a30, pat: 3 }); });
      return b.geo();
    }
    function geoSignLane() {
      var b = new Builder();
      b.box(1.56, 1.06, 0.09, { y: 1.76, c: 0x73241f, pat: 2 });
      b.box(1.66, 0.07, 0.12, { y: 2.3, c: 0xc39a48, pat: 3 });
      b.box(1.66, 0.07, 0.12, { y: 1.22, c: 0xc39a48, pat: 3 });
      [-1, 1].forEach(function (s) {
        b.box(0.07, 1.12, 0.12, { x: s * 0.8, y: 1.76, c: 0xc39a48, pat: 3 });
        b.box(0.035, 1.98, 0.035, { x: s * 0.66, y: 3.28, c: 0x26242a, pat: 3 });
      });
      b.box(1.9, 0.06, 0.06, { y: 2.4, c: 0x26242a, pat: 3 });
      [1, -1].forEach(function (s) {
        b.cyl(0.32, 0.32, 0.02, 24, { y: 1.76, z: s * 0.056, rx: Math.PI / 2, c: 0x1a1218 });
        b.cyl(0.3, 0.3, 0.025, 24, { y: 1.76, z: s * 0.062, rx: Math.PI / 2, t0: 0, tl: Math.PI, c: 0xe6b860, glow: 0.35, pat: 3 });
        b.torus(0.34, 0.025, { y: 1.76, z: s * 0.06, c: 0xc39a48, pat: 3 });
      });
      return b.geo();
    }
    function geoStack() {
      var b = new Builder();
      b.box(1.52, 2.76, 1.26, { y: 1.38, c: 0x7e3a2c, pat: 1 });
      b.box(1.66, 0.16, 1.38, { y: 0.9, c: 0xc9bb9b, pat: 16 });
      b.box(1.7, 0.22, 1.4, { y: 2.86, c: 0xc9bb9b, pat: 16 });
      [-0.4, 0.4].forEach(function (x) {
        b.cyl(0.17, 0.21, 0.46, 10, { x: x, y: 3.2, c: 0xb4643e, pat: 0 });
        b.cyl(0.13, 0.13, 0.012, 8, { x: x, y: 3.43, c: 0x0e0a0a });
      });
      return b.geo();
    }
    function geoDormer() {
      var b = new Builder();
      b.box(1.8, 1.92, 2.1, { y: 0.96, c: 0xb3a184, pat: 5 });
      b.box(0.86, 1.06, 0.06, { y: 1.12, z: 1.06, c: 0xffb860, glow: 1.5 });
      b.box(0.06, 1.06, 0.08, { y: 1.12, z: 1.08, c: 0x2e2018 });
      b.box(0.86, 0.06, 0.08, { y: 1.22, z: 1.08, c: 0x2e2018 });
      [-1, 1].forEach(function (s) { b.box(0.1, 1.16, 0.1, { x: s * 0.48, y: 1.12, z: 1.08, c: 0x3a2a20, pat: 2 }); });
      b.box(1.0, 0.1, 0.16, { y: 0.55, z: 1.1, c: 0x3a2a20, pat: 2 });
      b.box(1.0, 0.1, 0.16, { y: 1.68, z: 1.1, c: 0x3a2a20, pat: 2 });
      b.prism([-1.02, 0, 1.02, 0, 0, 1.1], { y: 1.9, sz: 2.24, c: 0x4c5466, pat: 6 });
      b.prism([-0.86, 0, 0.86, 0, 0, 0.92], { y: 1.92, z: 1.06, sz: 0.04, c: 0xa89478, pat: 5 });
      return b.geo();
    }
    function geoTank() {
      var b = new Builder();
      [[-0.62, -0.62], [0.62, -0.62], [-0.62, 0.62], [0.62, 0.62]].forEach(function (q) { b.box(0.1, 0.72, 0.1, { x: q[0], y: 0.36, z: q[1], c: 0x26242a, pat: 3 }); });
      b.box(1.62, 0.1, 1.62, { y: 0.74, c: 0x4a3220, pat: 2 });
      b.cyl(0.9, 0.93, 2.0, 22, { y: 1.78, c: 0x7a5232, pat: 8 });
      [1.0, 1.78, 2.56].forEach(function (y) { b.torus(0.935, 0.035, { y: y, rx: Math.PI / 2, c: 0x2a2a30, pat: 3, seg: 22 }); });
      b.cone(0.98, 0.34, 22, { y: 2.95, c: 0x4e4a52, pat: 6 });
      [-0.18, 0.18].forEach(function (x) { b.box(0.05, 2.3, 0.05, { x: x, y: 1.6, z: 0.96, c: 0x3a2a20, pat: 2 }); });
      for (var i = 0; i < 6; i++) b.box(0.36, 0.04, 0.04, { y: 0.9 + i * 0.36, z: 0.97, c: 0x3a2a20, pat: 2 });
      return b.geo();
    }
    function geoChimney() {   // dressing: a slim chimney with pots (base at y 0)
      var b = new Builder();
      b.box(0.62, 1.7, 0.62, { y: 0.85, c: 0x84402f, pat: 1 });
      b.box(0.74, 0.12, 0.74, { y: 1.72, c: 0xc2b494, pat: 16 });
      b.cyl(0.11, 0.14, 0.34, 8, { x: -0.14, y: 1.94, c: 0xb4643e });
      b.cyl(0.11, 0.14, 0.26, 8, { x: 0.15, y: 1.9, c: 0xa65a38 });
      return b.geo();
    }
    function geoBody() { var b = new Builder(); b.box(1, 1, 1, { y: 0.5, c: 0xffffff, pat: 11 }); return b.geo(); }
    function geoGable() { var b = new Builder(); b.prism([-0.5, 0, 0.5, 0, 0, 1], { c: 0xffffff, pat: 12 }); return b.geo(); }
    function geoDome() {
      var b = new Builder();
      b.cyl(0.52, 0.52, 0.3, 16, { y: 0.15, c: 0xa8987e, pat: 16 });
      b.sphere(0.5, { y: 0.3, half: true, ws: 16, hs: 7, c: 0x4a5a5c, pat: 6 });
      b.cyl(0.05, 0.08, 0.3, 8, { y: 0.92, c: 0xc39a48, pat: 3, glow: 0.3 });
      return b.geo();
    }
    function geoSideDormer() {
      var b = new Builder();
      b.box(1.1, 1.05, 1.1, { y: 0.52, c: 0xa8987c, pat: 5 });
      b.box(0.5, 0.62, 0.05, { y: 0.55, z: 0.56, c: 0xffb056, glow: 1.3 });
      b.prism([-0.66, 0, 0.66, 0, 0, 0.62], { y: 1.04, sz: 1.24, c: 0x4c5466, pat: 6 });
      return b.geo();
    }
    function geoCanopy() {   // market awning 4 m long (z), sloping down toward +x, with a valance
      var b = new Builder(), w = 2.0, drop = 0.7, a = Math.atan2(drop, w), len = Math.sqrt(w * w + drop * drop);
      b.box(len, 0.05, 4.0, { x: w / 2, y: -drop / 2, rz: -a, c: 0xffffff, pat: 4 });
      b.box(0.04, 0.36, 4.0, { x: w, y: -drop - 0.16, c: 0xffffff, pat: 4 });
      [-1.9, 1.9].forEach(function (z) { b.cyl(0.025, 0.025, 2.0, 4, { x: w * 0.55, y: -drop * 0.55, z: z, rz: Math.PI / 2 - a, c: 0x2a2a30, pat: 3 }); });
      return b.geo();
    }
    function geoHangSign() {   // a shop sign on a wall bracket, pointing toward -x from the wall
      var b = new Builder();
      b.box(1.0, 0.05, 0.05, { x: -0.5, y: 0.0, c: 0x26242a, pat: 3 });
      b.box(0.04, 0.5, 0.04, { x: -0.12, y: -0.22, rz: 0.75, c: 0x26242a, pat: 3 });
      b.box(0.7, 0.55, 0.05, { x: -0.6, y: -0.36, c: 0x2c4a5a, pat: 2 });
      b.box(0.74, 0.05, 0.07, { x: -0.6, y: -0.08, c: 0xc39a48, pat: 3 });
      b.box(0.74, 0.05, 0.07, { x: -0.6, y: -0.64, c: 0xc39a48, pat: 3 });
      b.cyl(0.15, 0.15, 0.07, 16, { x: -0.6, y: -0.36, rx: Math.PI / 2, c: 0xd8a850, pat: 3, glow: 0.3 });
      return b.geo();
    }
    function geoClothLine() {   // a washing line 3.6 m along x, garments pinned at y = 0
      var b = new Builder(), r = rng(7);
      b.cyl(0.014, 0.014, 3.7, 4, { rz: Math.PI / 2, c: 0xd0c2a0 });
      var x = -1.65, cols = [0xefe8d6, 0xa83a30, 0x8aa0bc, 0xe0d2a4, 0x6e7a4a, 0xf4f0e6, 0xc8803c];
      while (x < 1.5) {
        var w = 0.35 + r() * 0.45, h = 0.45 + r() * 0.65;
        var g = new T.PlaneGeometry(w, h, 2, 3);
        g.translate(0, -h / 2, 0);
        b.add(g, { x: x + w / 2, c: cols[Math.floor(r() * cols.length)], pat: 7 });
        x += w + 0.08 + r() * 0.15;
      }
      return b.geo();
    }
    function geoBanner() {   // the checkpoint banner, 6.6 m wide, pinned at the top
      var b = new Builder();
      var g = new T.PlaneGeometry(6.6, 0.95, 10, 3);
      g.translate(0, -0.475, 0);
      b.add(g, { c: 0x7a1e22, pat: 7 });
      [-2.4, 0, 2.4].forEach(function (x) {
        var d = new T.CircleGeometry(0.3, 20); d.translate(x, -0.47, 0.012);
        b.add(d, { c: 0x1a1016, pat: 0 });
        var hd = new T.CircleGeometry(0.28, 20, -Math.PI / 2, Math.PI); hd.translate(x, -0.47, 0.016);
        b.add(hd, { c: 0xe0b45c, glow: 0.45, pat: 0 });
      });
      return b.geo();
    }
    function geoArchPillars() {
      var b = new Builder();
      [-1, 1].forEach(function (s) {
        b.box(0.5, 6.8, 0.5, { x: s * 3.86, y: 3.4, c: 0xbcae90, pat: 16 });
        b.box(0.66, 0.2, 0.66, { x: s * 3.86, y: 0.1, c: 0xa89a7c, pat: 16 });
        b.box(0.66, 0.24, 0.66, { x: s * 3.86, y: 6.9, c: 0xa89a7c, pat: 16 });
        b.cone(0.3, 0.6, 4, { x: s * 3.86, y: 7.32, ry: Math.PI / 4, c: 0x4c5466, pat: 6 });
        b.box(0.2, 0.28, 0.2, { x: s * 3.86, y: 2.6, z: 0.36, c: 0xffa850, glow: 0.8 });
      });
      b.box(8.2, 0.16, 0.16, { y: 6.76, c: 0x4a3222, pat: 2 });
      return b.geo();
    }
    function geoBalustrade() {   // 4 m of ledge balustrade along z (for the clock-tower ledge)
      var b = new Builder();
      b.box(0.3, 0.14, 4, { y: 1.0, c: 0xcfc0a0, pat: 16 });
      b.box(0.34, 0.16, 4, { y: 0.08, c: 0xb9aa8c, pat: 16 });
      for (var i = 0; i < 9; i++) b.lathe([[0.02, 0.16], [0.11, 0.24], [0.06, 0.45], [0.12, 0.7], [0.07, 0.86], [0.11, 0.93], [0.02, 0.94]], 8, { z: -1.8 + i * 0.45, c: 0xd6c8a8, pat: 0 });
      return b.geo();
    }
    function geoBellTower() {   // base hidden far below, belfry around y 22–27, roof to ~33
      var b = new Builder();
      b.box(4.2, 42, 4.2, { y: 0, c: 0x9c8c76, pat: 16 });
      b.box(4.6, 0.4, 4.6, { y: 21, c: 0xbcae90, pat: 16 });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { b.box(0.9, 5.2, 0.9, { x: q[0] * 1.65, y: 23.8, z: q[1] * 1.65, c: 0x9c8c76, pat: 16 }); });
      b.box(3.2, 4.4, 3.2, { y: 23.6, c: 0x120a08 });
      b.lathe([[0.02, 0.0], [0.7, 0.0], [0.62, 0.3], [0.42, 1.0], [0.3, 1.25], [0.02, 1.3]], 12, { y: 22.9, c: 0xb8863a, pat: 3, glow: 0.5 });
      b.box(4.7, 0.5, 4.7, { y: 26.6, c: 0xbcae90, pat: 16 });
      b.cone(3.4, 5.6, 4, { y: 29.6, ry: Math.PI / 4, c: 0x8e4632, pat: 6 });
      b.cyl(0.05, 0.05, 1.4, 6, { y: 33.0, c: 0xc39a48, pat: 3, glow: 0.4 });
      return b.geo();
    }
    function geoCoin() {
      var b = new Builder();
      b.cyl(0.3, 0.3, 0.07, 22, { rx: Math.PI / 2, c: 0xd6a443, pat: 3, glow: 0.42 });
      b.torus(0.29, 0.03, { c: 0xf2cc72, pat: 3, glow: 0.6, seg: 22 });
      [1, -1].forEach(function (s) {
        b.cyl(0.19, 0.19, 0.012, 20, { z: s * 0.036, rx: Math.PI / 2, c: 0x2c1a0c, glow: 0.0 });
        b.cyl(0.18, 0.18, 0.016, 20, { z: s * 0.04, rx: Math.PI / 2, t0: 0, tl: Math.PI, c: 0xffe08a, glow: 0.7, pat: 3 });
      });
      return b.geo();
    }

    function geoGatePosts() {   // the leg-finish gate: two tall poles and a line across, above the chase camera
      var b = new Builder();
      [-1, 1].forEach(function (s) {
        b.cyl(0.1, 0.14, 6.2, 8, { x: s * 3.86, y: 3.1, c: 0x3e2c20, pat: 2 });
        b.box(0.42, 0.16, 0.42, { x: s * 3.86, y: 0.08, c: 0x2a2228, pat: 3 });
        b.cone(0.16, 0.42, 6, { x: s * 3.86, y: 6.42, c: 0xc39a48, pat: 3, glow: 0.3 });
        b.box(0.2, 0.26, 0.2, { x: s * 3.86, y: 5.6, z: 0.16, c: 0xffa850, glow: 0.8 });
      });
      b.cyl(0.03, 0.03, 7.8, 5, { y: 5.9, rz: Math.PI / 2, c: 0x2a2228, pat: 3 });
      return b.geo();
    }
    function geoGateRibbons() {   // swallow-tailed streamers pinned at y = 0, hanging down (the cloth shader sways them)
      var b = new Builder(), cols = [0x8e1f24, 0xd8a640, 0xece2cc, 0x2e3f6e];
      for (var i = 0; i < 13; i++) {
        var len = 1.1 + (i % 3) * 0.22 + (i === 6 ? 0.2 : 0);
        var g = new T.PlaneGeometry(0.3, len, 2, 5);
        g.translate(0, -len / 2, 0);
        var pa = g.attributes.position;
        for (var v = 0; v < pa.count; v++) if (Math.abs(pa.getX(v)) < 1e-4 && pa.getY(v) < -len + 1e-3) pa.setY(v, pa.getY(v) + 0.2);
        b.add(g, { x: -3.3 + i * 0.55, c: cols[i % 4], pat: 7 });
      }
      return b.geo();
    }

    // ---------------------------------------------------------------- pools
    var P = {
      roof: new Pool('roof', geoRoofRow(), M.city, { receive: true }),
      rim: new Pool('rim', geoRim(), M.city, {}),
      post: new Pool('post', geoLanternPost(), M.city, { cast: true }),
      ramp: new Pool('ramp', geoRamp(), M.city, { cast: true }),
      plank: new Pool('plank', geoPlank(), M.city, { cast: true }),
      plankPost: new Pool('plankPost', geoPlankPosts(), M.city, {}),
      chimneyRow: new Pool('chimneyRow', geoChimneyRow(), M.city, { cast: true }),
      brazier: new Pool('brazier', geoBrazier(), M.metal, { cast: true }),
      crate: new Pool('crate', geoCrate(), M.city, { cast: true }),
      laundryFrame: new Pool('laundryFrame', geoLaundryFrame(), M.city, { cast: true }),
      laundry: new Pool('laundry', geoLaundryLane(), M.cloth, { cast: true, receive: false, colors: true }),
      beamFrame: new Pool('beamFrame', geoBeamFrame(), M.city, { cast: true }),
      beam: new Pool('beam', geoBeamLane(), M.city, { cast: true }),
      sign: new Pool('sign', geoSignLane(), M.city, { cast: true }),
      stack: new Pool('stack', geoStack(), M.city, { cast: true }),
      dormer: new Pool('dormer', geoDormer(), M.city, { cast: true }),
      tank: new Pool('tank', geoTank(), M.city, { cast: true }),
      chimney: new Pool('chimney', geoChimney(), M.city, {}),
      body: new Pool('body', geoBody(), M.city, { colors: true }),
      gable: new Pool('gable', geoGable(), M.city, { colors: true }),
      dome: new Pool('dome', geoDome(), M.city, {}),
      sideDormer: new Pool('sideDormer', geoSideDormer(), M.city, {}),
      canopy: new Pool('canopy', geoCanopy(), M.city, { colors: true }),
      hangSign: new Pool('hangSign', geoHangSign(), M.city, {}),
      clothLine: new Pool('clothLine', geoClothLine(), M.cloth, { receive: false }),
      banner: new Pool('banner', geoBanner(), M.cloth, { receive: false }),
      arch: new Pool('arch', geoArchPillars(), M.city, { cast: true }),
      balus: new Pool('balus', geoBalustrade(), M.city, { cast: true }),
      bellTower: new Pool('bellTower', geoBellTower(), M.city, {}),
      gatePost: new Pool('gatePost', geoGatePosts(), M.city, { cast: true }),
      gateRibbon: new Pool('gateRibbon', geoGateRibbons(), M.cloth, { receive: false }),
      glow: new Pool('glow', glowGeo, billboardMat(glowTex, 1, 0), { colors: true, display: true, receive: false, renderOrder: 5 }),
      flame: new Pool('flame', flameGeo, billboardMat(flameTex, 1.6, 1), { colors: true, display: true, receive: false, renderOrder: 6 })
    };

    // ---------------------------------------------------------------- the course → roofs, gaps, edges
    var legsOut = [];
    for (var li = 0; li < LEGN; li++) {
      legsOut.push({ index: li, name: C.legs[li].name, D0: C.legStart(li), D1: C.legEnd(li), length: C.legs[li].length, speed: C.legs[li].speed,
        z0: -C.legStart(li), z1: -C.legEnd(li) });
    }
    var roofs = [];
    roofs.push({ D0: -RUNUP - 30, D1: 0, h: C.legs[0].roofs[0].h, leg: 0, kind: 'runup' });
    C.legs.forEach(function (leg, i) {
      var s = C.legStart(i);
      if (i > 0) roofs.push({ D0: C.legEnd(i - 1), D1: s, h: leg.roofs[0].h, leg: i, kind: 'landing' });
      leg.roofs.forEach(function (r) { roofs.push({ D0: s + r.z0, D1: s + r.z1, h: r.h, leg: i, kind: 'roof' }); });
    });
    var lastH = (function () { var lr = C.legs[LEGN - 1].roofs; return lr[lr.length - 1].h; })();
    roofs.push({ D0: TOTAL, D1: TOWER_D + 2, h: lastH, leg: LEGN - 1, kind: 'ledge' });
    roofs.sort(function (a, b) { return a.D0 - b.D0; });
    // merge contiguous decks of the same height (fewer edges)
    var merged = [];
    roofs.forEach(function (r) {
      var p = merged[merged.length - 1];
      if (p && Math.abs(p.D1 - r.D0) < 0.05 && Math.abs(p.h - r.h) < 0.01 && r.kind !== 'ledge' && p.kind !== 'ledge') { p.D1 = Math.max(p.D1, r.D1); }
      else merged.push({ D0: r.D0, D1: r.D1, h: r.h, leg: r.leg, kind: r.kind });
    });
    roofs = merged;
    var gaps = [];
    for (var ri = 0; ri < roofs.length - 1; ri++) {
      var ra = roofs[ri], rb = roofs[ri + 1];
      if (rb.D0 - ra.D1 > 0.05) gaps.push({ D0: ra.D1, D1: rb.D0, nearH: ra.h, farH: rb.h, leg: rb.leg });
    }
    function legOfD(D) { return D < 0 ? 0 : C.legAt(D); }
    function baseH(D) { var h = C.deckH(clamp(D, -RUNUP, TOTAL + END_PAD), 1); return h == null ? 0 : h; }

    var R = rng(2026);
    var smokeEm = [];   // {D, x, y, rate, big}
    var emberEm = [];   // {D, x, y}

    // our row: decks, rims, edge lanterns, slope chimneys
    roofs.forEach(function (r, idx) {
      var len = r.D1 - r.D0, mid = (r.D0 + r.D1) / 2;
      var it = P.roof.add(0, r.h, -mid, 0, 1, 1, len);
      P.roof.addSpan(it, r.D0, r.D1);
      var prev = roofs[idx - 1], next = roofs[idx + 1];
      var nearCovered = prev && Math.abs(prev.D1 - r.D0) < 0.05 && prev.h >= r.h - 0.01;
      var farCovered = next && Math.abs(next.D0 - r.D1) < 0.05 && next.h >= r.h - 0.01;
      if (!nearCovered && r.D0 > -RUNUP - 20) P.rim.add(0, r.h, -r.D0, 0);
      if (!farCovered && r.kind !== 'ledge') {
        P.rim.add(0, r.h, -r.D1, Math.PI);
        [-1, 1].forEach(function (s) {
          P.post.add(s * (DECK + 0.02), r.h + 0.18, -(r.D1 - 0.55), 0);
          P.glow.add(s * (DECK + 0.02), r.h + 0.18 + 1.72, -(r.D1 - 0.55), 0, 1.9, 1.9, 1.9, 0xffb050);
        });
      }
      // slope chimneys & dormers along our own row
      if (r.kind !== 'ledge') {
        for (var d = r.D0 + 4 + R() * 6; d < r.D1 - 3; d += 7 + R() * 9) {
          var s = R() < 0.5 ? -1 : 1, x = s * (DECK + 1.3 + R() * 2.2);
          var yS = r.h - (Math.abs(x) - DECK) * (-EAVE_Y / (EAVE_X - DECK));
          if (R() < 0.72) {
            var hs = 0.8 + R() * 0.6;
            P.chimney.add(x, yS - 0.5, -d, R() * 0.4, hs, hs * (0.9 + R() * 0.5), hs);
            if (R() < 0.45) smokeEm.push({ D: d, x: x, y: yS - 0.5 + 2.1 * hs, rate: 0.7 + R() * 0.7 });
          } else {
            P.sideDormer.add(x, yS - 0.45, -d, s > 0 ? Math.PI / 2 : -Math.PI / 2, 1);
          }
        }
      }
    });
    // alleys under the gaps: warm light far below, washing lines or market awnings across
    gaps.forEach(function (g) {
      var mid = (g.D0 + g.D1) / 2, len = g.D1 - g.D0, top = Math.min(g.nearH, g.farH), lg = legOfD(mid);
      [-1, 1].forEach(function (s) { P.glow.add(s * (2 + R() * 3.5), top - 8.5, -mid - (R() - 0.5) * len * 0.5, 0, 6.5, 6.5, 6.5, 0xd06a2a); });
      P.glow.add(0, top - 13, -mid, 0, 9, 9, 9, 0x8a3a1a);
      if (lg === 1) {
        for (var x = -6; x <= 6; x += 4) P.canopy.add(x, top - 5.2, -(g.D0 + 0.2), Math.PI / 2, 1, 1, 1, [0xa83a30, 0x2e4e7a, 0xc89436, 0x4a6a3a][Math.floor(R() * 4)]);
      } else if (len > 2.5) {
        P.clothLine.add(-3.0 + R() * 2, top - 1.9, -mid, 0, 1);
        if (len > 6) P.clothLine.add(3.0 - R() * 2, top - 3.0, -(mid + len * 0.25), 0, 1);
      }
    });
    // ramps and plank bridges (heights from the course's own surface)
    C.legs.forEach(function (leg, i) {
      var s = C.legStart(i);
      (leg.ramps || []).forEach(function (rp) {
        var len = rp.len || C.RAMP_LEN || 6, D1 = s + rp.z, D0 = D1 - len;
        var a = C.surface(D0 + 0.02, rp.lane).h, b = C.surface(D1 - 0.02, rp.lane).h;
        if (a == null || b == null) return;
        var ang = Math.atan2(b - a, len), sl = Math.sqrt(len * len + (b - a) * (b - a));
        var it = P.ramp.add(LANES[rp.lane], (a + b) / 2, -(D0 + D1) / 2, 0, 1, 1, sl + 0.1, null, ang);
        P.ramp.addSpan(it, D0, D1);
      });
      (leg.planks || []).forEach(function (pk) {
        var D0 = s + pk.z0, D1 = s + pk.z1;
        var a = C.surface(D0 + 0.02, pk.lane).h, b = C.surface(D1 - 0.02, pk.lane).h;
        if (a == null || b == null) return;
        var len = D1 - D0 + 1.2, ang = Math.atan2(b - a, D1 - D0);
        var it = P.plank.add(LANES[pk.lane], (a + b) / 2, -(D0 + D1) / 2, 0, 1, 1, len, null, ang);
        P.plank.addSpan(it, D0, D1);
        P.plankPost.add(LANES[pk.lane], a, -(D0 - 0.45), 0);
        P.plankPost.add(LANES[pk.lane], b, -(D1 + 0.45), 0);
      });
    });

    // side streets and the city beyond
    var TILE_COLS = [0x9a4a32, 0xa45a3a, 0x8a4030, 0x5a5e6a, 0x8e5236];
    var WALL_COLS = [0xa8977a, 0x948878, 0xa08068, 0x868c8c, 0xb09e7e, 0x8c745e];
    var CANOPY_COLS = [0xa83a30, 0x2e4e7a, 0xc89436, 0x4a6a3a, 0x7a2a4a];
    function addBuilding(xc, D, w, depth, top, side, near) {
      var lg = legOfD(D);
      P.body.add(xc, BOT, -D, 0, depth, top - BOT, w, WALL_COLS[Math.floor(R() * WALL_COLS.length)]);
      var flat = R() < (near ? 0.22 : 0.15);
      if (!flat) {
        var rise = (near ? 1.4 : 2) + R() * 1.8;
        P.gable.add(xc, top, -D, 0, depth + 0.5, rise, w + 0.3, TILE_COLS[Math.floor(R() * TILE_COLS.length)]);
        var nc = R() < 0.55 ? 1 : 2;
        for (var c = 0; c < nc; c++) {
          var cx = xc + (R() - 0.5) * depth * 0.4, cz = D + (R() - 0.5) * w * 0.6, hs = 0.9 + R() * 0.7;
          P.chimney.add(cx, top + rise * 0.35, -cz, R(), hs, hs * (0.9 + R() * 0.6), hs);
          if (near && R() < 0.4) smokeEm.push({ D: cz, x: cx, y: top + rise * 0.35 + 2.0 * hs, rate: 0.6 + R() * 0.8 });
        }
        if (near && R() < 0.5) P.sideDormer.add(side * (STREET_X + 0.5), top + 0.05, -(D + (R() - 0.5) * w * 0.4), side > 0 ? -Math.PI / 2 : Math.PI / 2, 1);
      } else if (near) {
        // flat terrace: a water tank (leg 1), a brazier (leg 3) or a washing line
        var tz = D + (R() - 0.5) * w * 0.4, tx = xc + (R() - 0.5) * depth * 0.3;
        P.body.add(xc, top, -D, 0, depth, 0.5, w, 0xb8aa90);
        if (lg === 0 && R() < 0.7) P.tank.add(tx, top + 0.5, -tz, R() * 3, 0.8);
        else if (R() < 0.55) {
          P.brazier.add(tx, top + 0.5, -tz, R() * 3, 1);
          P.flame.add(tx, top + 0.5 + 0.84, -tz, 0, 0.95, 0.95, 0.95, 0xffc070);
          P.glow.add(tx, top + 0.5 + 1.1, -tz, 0, 3.2, 3.2, 3.2, 0xff8a3a);
          emberEm.push({ D: tz, x: tx, y: top + 1.5 });
        } else P.clothLine.add(xc, top + 2.0, -tz, Math.PI / 2 * (R() < 0.5 ? 0 : 1), 1);
      }
      if (lg === 1 && !near && R() < 0.12) P.dome.add(xc, top, -D, 0, Math.min(w, depth) * 0.8);
    }
    [-1, 1].forEach(function (side) {
      // the near row across the side street
      var D = -RUNUP - 40;
      while (D < TOWER_D + 160) {
        var w = 5 + R() * 6.5, mid = D + w / 2, hb = baseH(mid), lg = legOfD(mid);
        if (mid > TOWER_D - 12 && mid < TOWER_D + 14) { D += w; continue; }
        var top = hb + lerp(-3.8, 4.2, R());
        var depth = 7 + R() * 6, xc = side * (STREET_X + depth / 2);
        if (lg === 2 && mid > 0 && R() < 0.16 && mid < TOWER_D - 30) {
          var tb = hb + 2 + R() * 3;
          P.bellTower.add(side * (STREET_X + 2.6), tb, -mid, 0, 1);
          P.glow.add(side * (STREET_X + 2.6), tb + 23.9, -mid, 0, 7, 7, 7, 0xffa040);
          P.body.add(xc + side * 3, BOT, -mid, 0, depth - 4, hb - 5 - BOT, w, WALL_COLS[0]);
          D += w; continue;
        }
        addBuilding(xc, mid, w - 0.2, depth, top, side, true);
        // street life between the rows
        if (R() < 0.32) P.hangSign.add(side * STREET_X, hb - 2.8 - R() * 1.2, -(mid + (R() - 0.5) * w * 0.5), side > 0 ? 0 : Math.PI, 1);
        if (lg === 1 && mid > -10) {
          P.canopy.add(side * (STREET_X - 0.05), hb - 5.0, -mid, side > 0 ? Math.PI : 0, 1, 1, 1, CANOPY_COLS[Math.floor(R() * CANOPY_COLS.length)]);
          if (R() < 0.55) {
            for (var k = 0; k < 4; k++) {
              var u = (k + 0.5) / 4, gx = side * lerp(EAVE_X + 0.2, STREET_X - 0.1, u);
              P.glow.add(gx, hb - 1.6 - Math.sin(u * Math.PI) * 0.45, -mid, 0, 1.0, 1.0, 1.0, k % 2 ? 0xffc060 : 0xff9040);
            }
          }
        }
        if (R() < (lg === 1 ? 0.35 : 0.22)) P.clothLine.add(side * ((EAVE_X + STREET_X) / 2), hb - 1.4 - R() * 1.2, -(mid + (R() - 0.5) * w * 0.4), 0, 1);
        D += w;
      }
      // the second row and beyond (mid distance)
      D = -RUNUP - 80;
      while (D < TOWER_D + 220) {
        var w2 = 7 + R() * 9, mid2 = D + w2 / 2, hb2 = baseH(mid2);
        var depth2 = 8 + R() * 8, x2 = side * (28 + R() * 30);
        if (Math.abs(x2) < 40 || R() < 0.7) addBuilding(x2, mid2, w2, depth2, hb2 + lerp(-6, 12, R()), side, false);
        if (legOfD(mid2) === 2 && R() < 0.1) P.bellTower.add(x2, hb2 + 4 + R() * 6, -mid2, 0, 1.2);
        D += w2 + R() * 4;
      }
    });

    // checkpoint arches at the start of legs 2 and 3, and the ledge balustrade before the clock tower
    for (li = 1; li < LEGN; li++) {
      var Ds = C.legStart(li), hs0 = baseH(Ds + 0.1);
      P.arch.add(0, hs0, -Ds, 0, 1);
      P.banner.add(0, hs0 + 6.68, -Ds, 0, 1);
      [-1, 1].forEach(function (s) { P.glow.add(s * 3.86, hs0 + 4.9, -Ds + 0.4, 0, 2.2, 2.2, 2.2, 0xffb050); });
    }
    for (var bd = TOTAL + 2; bd < TOWER_D - 1; bd += 4) P.balus.add(-(DECK + 0.1), lastH, -(bd + 2), 0, 1);

    // leg-finish gates (ribbons; legGate(i) / burst('gate') showers them)
    var gates = [];
    for (li = 0; li < LEGN; li++) {
      var Dg = C.legEnd(li) - 0.5, hg = baseH(Dg);
      P.gatePost.add(0, hg, -Dg, 0, 1);
      P.gateRibbon.add(0, hg + 5.86, -Dg, 0, 1);
      [-1, 1].forEach(function (s) { P.glow.add(s * 3.86, hg + 5.65, -Dg + 0.3, 0, 2.4, 2.4, 2.4, 0xffb050); });
      gates.push({ leg: li, D: Dg, z: -Dg, y: hg });
    }

    // ---------------------------------------------------------------- obstacles (exact hitboxes from the course)
    var obstacles = [];
    var barrels = [];
    var list = C.obstacleList();
    list.forEach(function (o) {
      var lanes = o.lanes && o.lanes.length ? o.lanes : [o.lane];
      var xa = LANES[lanes[0]] - o.width / 2, xb = LANES[lanes[lanes.length - 1]] + o.width / 2;
      var z1 = -o.D, z0 = -(o.D + o.depth), zc = (z0 + z1) / 2, x = LANES[o.lane], h = o.h;
      var ob = { id: o.id, kind: o.kind, cls: o.cls, lane: o.lane, lanes: lanes, span: o.span || 1, leg: o.leg, D: o.D,
        x0: xa, x1: xb, y0: o.y0, y1: o.y1, z0: z0, z1: z1, moving: !!o.moving, speed: o.speed || (o.moving ? 4 : 0), depth: o.depth,
        update: function () {}, reset: function () {} };
      var r1 = R();
      switch (o.kind) {
        case 'chimneyRow': P.chimneyRow.add(x, h, zc, 0, 1); smokeEm.push({ D: -zc, x: x - 0.55, y: h + 0.95, rate: 0.5 }); smokeEm.push({ D: -zc, x: x + 0.55, y: h + 0.95, rate: 0.45 }); break;
        case 'brazier':
          P.brazier.add(x, h, zc, r1 * 3, 1.15, 1.0, 1.15);
          P.flame.add(x, h + 0.84, zc, 0, 1.15, 1.15, 1.15, 0xffc070);
          P.glow.add(x, h + 1.15, zc, 0, 3.6, 3.6, 3.6, 0xff8a3a);
          emberEm.push({ D: -zc, x: x, y: h + 1.0 });
          break;
        case 'crate': P.crate.add(x, h, zc, (r1 - 0.5) * 0.2, 1); break;
        case 'stack': P.stack.add(x, h, zc, 0, 1.0, 1.0, 1.0); smokeEm.push({ D: -zc, x: x - 0.4, y: h + 3.5, rate: 1.0, big: true }); smokeEm.push({ D: -zc, x: x + 0.4, y: h + 3.5, rate: 0.8, big: true }); break;
        case 'dormer': P.dormer.add(x, h, zc, 0, o.width / 1.9, 1, o.depth / 2.2); break;
        case 'tank': P.tank.add(x, h, zc, r1 * 0.5, o.width / 1.9, 1, o.width / 1.9); break;
        case 'laundry':
          P.laundryFrame.add(0, h, zc, 0, 1);
          lanes.forEach(function (l, k) { P.laundry.add(LANES[l], h + 3.32, zc, (R() - 0.5) * 0.06, 1, 1, 1, [0xffffff, 0xf0e4d0, 0xdfe6f0][(k + Math.floor(r1 * 3)) % 3]); });
          break;
        case 'beam':
          P.beamFrame.add(0, h, zc, 0, 1);
          lanes.forEach(function (l) { P.beam.add(LANES[l], h, zc, 0, 1); });
          P.glow.add(0, h + 3.2, zc + 0.3, 0, 1.4, 1.4, 1.4, 0xffb050);
          break;
        case 'sign':
          P.beamFrame.add(0, h, zc, 0, 1);
          lanes.forEach(function (l) { P.sign.add(LANES[l], h, zc, 0, 1); });
          break;
        case 'barrel': {
          var bz = { z0: z0, z1: z1 };
          var st = { ob: ob, x: x, y: h + 0.45, zc0: zc, rot: 0 };
          ob.update = function (dt) { var dz = ob.speed * dt; ob.z0 += dz; ob.z1 += dz; };
          ob.reset = function () { ob.z0 = bz.z0; ob.z1 = bz.z1; };
          barrels.push(st);
          break;
        }
        default: P.crate.add(x, h, zc, 0, 1);
      }
      obstacles.push(ob);
    });
    obstacles.sort(function (a, b) { return a.D - b.D; });

    // ---------------------------------------------------------------- finalize pools
    pools.forEach(function (p) { p.finalize(); });

    // barrels: a dynamic instanced mesh
    var barrelMesh = new T.InstancedMesh(geoBarrel(), M.city, Math.max(1, barrels.length));
    barrelMesh.frustumCulled = false; barrelMesh.count = 0; barrelMesh.visible = false;
    barrelMesh.castShadow = shadows; barrelMesh.receiveShadow = shadows;
    barrelMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(barrelMesh);

    // ---------------------------------------------------------------- coins and lens sparks
    var coins = C.coinList().map(function (c) {
      var co = { id: c.id, leg: c.leg, lane: c.lane, D: c.D, x: LANES[c.lane], z: -c.D, y: c.y, taken: false, ph: (c.D * 0.37) % 6.283,
        tt: -1, vx: LANES[c.lane], vy: c.y, vz: -c.D, fx: 0, fy: 0, fz: 0 };
      co.take = function () {   // hides it; the coin flies into Hermes for FLY_T s leaving a sparkle trail
        if (co.taken) return;
        co.taken = true; co.tt = state.t; co.fx = co.vx; co.fy = co.vy; co.fz = co.vz;
        flying[flyI] = co; flyI = (flyI + 1) % FLY_N;
      };
      co.reset = function () { co.taken = false; co.tt = -1; };
      return co;
    });
    var coinsByD = coins.slice().sort(function (a, b) { return a.D - b.D; });
    var coinD = new Float32Array(coinsByD.map(function (c) { return c.D; }));
    var coinCap = 4;
    (function () { var j = 0; for (var i = 0; i < coinsByD.length; i++) { while (coinsByD[i].D - coinsByD[j].D > AHEAD + BEHIND) j++; coinCap = Math.max(coinCap, i - j + 2); } })();
    var FLY_N = 12, FLY_T = 0.3, flying = new Array(FLY_N), flyI = 0;
    var PULL_D = 1.2, PULL_MAX = 0.4;   // the visual pull: inside 1.2 m, a coin drifts up to 0.4 m toward Hermes
    for (var fli = 0; fli < FLY_N; fli++) flying[fli] = null;
    var coinMat = uberMat({ metalness: 0.62, roughness: 0.32 });
    var coinMesh = new T.InstancedMesh(geoCoin(), coinMat, coinCap + FLY_N);
    coinMesh.frustumCulled = false; coinMesh.count = 0;
    coinMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(coinMesh);
    var starTex = canvasTex(64, 64, function (g, w) {   // a four-point glint
      var gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,255,255,0.5)'); gr.addColorStop(0.4, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, w);
      [[w, 2.2], [2.2, w]].forEach(function (d) {
        var lg = g.createLinearGradient(d[0] === w ? 0 : w / 2, d[0] === w ? w / 2 : 0, d[0] === w ? w : w / 2, d[0] === w ? w / 2 : w);
        lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(0.5, 'rgba(255,255,255,1)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = lg; g.fillRect((w - d[0]) / 2, (w - d[1]) / 2, d[0], d[1]);
      });
    });
    var glintCap = Math.max(4, Math.min(coinCap, 48));
    var glintMesh = new T.InstancedMesh(glowGeo, billboardMat(starTex, 0, 0), glintCap);
    glintMesh.frustumCulled = false; glintMesh.count = 0; glintMesh.visible = false; glintMesh.renderOrder = 13;
    glintMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    (function () { var wc = new T.Color(1, 1, 1); for (var i = 0; i < glintCap; i++) glintMesh.setColorAt(i, wc); })();
    glintMesh.instanceColor.setUsage(T.DynamicDrawUsage);
    root.add(glintMesh);

    var sparkGeo = (function () {
      var b = new Builder();
      b.torus(0.4, 0.05, { c: 0xd6a443, pat: 3, glow: 0.6, seg: 28 });
      b.torus(0.28, 0.03, { rx: Math.PI / 2, c: 0xd6a443, pat: 3, glow: 0.5, seg: 24 });
      b.cyl(0.33, 0.33, 0.04, 24, { rx: Math.PI / 2, c: 0xfff0c0, glow: 1.6 });
      b.add(new T.OctahedronGeometry(0.16, 0), { c: 0xffffff, glow: 2.4 });
      return b.geo();
    })();
    var sparkSpriteMat = keep(new T.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
    setDisp(sparkSpriteMat.color, 0xffd47a);
    var sparks = C.sparkList().map(function (s) {
      var g = new T.Group();
      var m = new T.Mesh(sparkGeo, M.metal);
      var sp = new T.Sprite(sparkSpriteMat);
      sp.scale.set(2.6, 2.6, 1);
      g.add(m, sp);
      g.position.set(LANES[s.lane], s.y, -s.D);
      g.visible = false;
      root.add(g);
      var bh0 = C.deckH(s.D, s.lane);
      var o = { id: s.id, leg: s.leg, lane: s.lane, D: s.D, x: LANES[s.lane], z: -s.D, y: s.y, taken: false, group: g, mesh: m, sprite: sp,
        base: bh0 == null ? s.y - 2 : bh0, tt: -1 };
      o.take = function () { if (!o.taken) o.tt = state.t; o.taken = true; g.visible = false; };
      o.reset = function () { o.taken = false; o.tt = -1; };
      return o;
    });

    // a column of light over every lens spark, seen from far down the roofs (cylindrical billboards, one draw call)
    var beamGeo = keep(new T.PlaneGeometry(1, 1)); beamGeo.translate(0, 0.5, 0);
    var beamMat = keep(new T.ShaderMaterial({
      uniforms: { uTime: U.uTime },
      vertexShader: [
        'varying vec2 vUv; varying vec3 vC;',
        'void main() {',
        '  vec4 c = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);',
        '  float w = length(instanceMatrix[0].xyz), h = length(instanceMatrix[1].xyz);',
        '  vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);',
        '  vec3 right = normalize(cross(up, normalize(-c.xyz)));',
        '  gl_Position = projectionMatrix * vec4(c.xyz + right * position.x * w + up * position.y * h, 1.0);',
        '  vUv = uv;',
        '#ifdef USE_INSTANCING_COLOR',
        '  vC = instanceColor;',
        '#else',
        '  vC = vec3(1.0);',
        '#endif',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime; varying vec2 vUv; varying vec3 vC;',
        'void main() {',
        '  float x = abs(vUv.x * 2.0 - 1.0), v = vUv.y;',
        '  float a = (pow(1.0 - x, 7.0) + pow(1.0 - x, 2.0) * 0.3) * pow(1.0 - v, 1.3) * smoothstep(0.0, 0.02, v);',
        '  a *= 0.86 + 0.14 * sin(uTime * 3.0 - v * 46.0);',
        '  gl_FragColor = vec4(vC, a);',
        '}'
      ].join('\n'),
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide
    }));
    var beamMesh = new T.InstancedMesh(beamGeo, beamMat, Math.max(1, sparks.length));
    beamMesh.frustumCulled = false; beamMesh.count = 0; beamMesh.visible = false; beamMesh.renderOrder = 11;
    beamMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    (function () { var wc = new T.Color(1, 1, 1); for (var i = 0; i < Math.max(1, sparks.length); i++) beamMesh.setColorAt(i, wc); })();
    beamMesh.instanceColor.setUsage(T.DynamicDrawUsage);
    root.add(beamMesh);

    // chalk distance marks every 100 m: a rough line across the deck and the number on the left lane
    var marks = [];
    var chalkMesh = (function () {
      var CW = 256, CH = 128, COLS = 4, ROWS = 4;
      var want = [];
      for (var m = 100; m < TOTAL && want.length < COLS * ROWS - 1; m += 100) want.push(m);
      if (!want.length) return null;
      var cv = document.createElement('canvas'); cv.width = CW * COLS; cv.height = CH * ROWS;
      // drawn as an opaque white-on-black mask and used as alphaMap: filtering then never darkens the chalk's edges
      var g = cv.getContext('2d'), rr = rng(77);
      g.fillStyle = '#000000'; g.fillRect(0, 0, cv.width, cv.height);
      function rough(x0, y0) {
        for (var i = 0; i < 1100; i++) { g.fillStyle = 'rgba(0,0,0,' + (0.35 + rr() * 0.65).toFixed(2) + ')'; g.fillRect(x0 + rr() * CW, y0 + rr() * CH, 1 + rr() * 3, 1 + rr() * 2); }
      }
      g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineCap = 'round';
      for (var k = 0; k < 12; k++) { g.lineWidth = 5 + rr() * 7; g.beginPath(); var ly = CH / 2 + (rr() - 0.5) * 12; g.moveTo(6 + rr() * 10, ly); g.lineTo(CW - 6 - rr() * 10, ly + (rr() - 0.5) * 8); g.stroke(); }
      rough(0, 0);
      // the number: a light chalk hand, same mask intensity as the line strokes (so the same grey on the slate)
      g.font = 'italic 400 84px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      want.forEach(function (mm, i) { var cell = i + 1, cx = (cell % COLS) * CW, cy = Math.floor(cell / COLS) * CH; g.fillStyle = 'rgba(255,255,255,0.95)'; g.fillText(String(mm), cx + CW / 2, cy + CH / 2 + 4); rough(cx, cy); });
      var tex = keep(new T.CanvasTexture(cv));
      tex.anisotropy = 4;
      function flat(D) {
        var h0 = null;
        for (var l = 0; l < 3; l++) for (var dd = 0; dd <= 1.4; dd += 0.7) {
          var sf = C.surface(D + dd, l);
          if (sf.h == null || (sf.kind !== 'roof' && sf.kind !== 'landing' && sf.kind !== 'runup')) return null;
          if (h0 == null) h0 = sf.h; else if (Math.abs(sf.h - h0) > 1e-3) return null;
        }
        return h0;
      }
      var pos = [], uv = [];
      function quad(x0, x1, zn, zf, y, c) {
        var u0 = (c % COLS) / COLS, u1 = u0 + 1 / COLS, vt = 1 - Math.floor(c / COLS) / ROWS, vb = vt - 1 / ROWS;
        pos.push(x0, y, zn, x1, y, zn, x1, y, zf, x0, y, zn, x1, y, zf, x0, y, zf);
        uv.push(u0, vb, u1, vb, u1, vt, u0, vb, u1, vt, u0, vt);
      }
      want.forEach(function (mm, i) {
        var Dm = mm, hm = null;
        for (var t2 = 0; t2 < 40 && hm == null; t2++) { hm = flat(Dm); if (hm == null) Dm += 0.5; }
        if (hm == null) return;
        quad(-3.5, 3.5, -Dm + 0.14, -Dm - 0.14, hm + 0.01, 0);
        quad(-2.9, -1.5, -(Dm + 0.3), -(Dm + 1.0), hm + 0.01, i + 1);   // left lane only (lane −2.2 ± 1.1), 1.4 × 0.7 m
        marks.push({ m: mm, D: Dm, z: -Dm, y: hm });
      });
      var geo = keep(new T.BufferGeometry());
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      geo.computeBoundingSphere();
      var mat = keep(new T.MeshBasicMaterial({ alphaMap: tex, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      setLin(mat.color, 0xd8cfbd);
      var mesh = new T.Mesh(geo, mat);
      mesh.renderOrder = 2; mesh.frustumCulled = false;
      root.add(mesh);
      return mesh;
    })();

    // ---------------------------------------------------------------- lights
    var hemi = new T.HemisphereLight(0xffffff, 0xffffff, 0.62);
    setLin(hemi.color, 0x5c6890); setLin(hemi.groundColor, 0x3a2620);
    var key = new T.DirectionalLight(0xffffff, 1.3);
    setLin(key.color, 0xffbd84);
    var moon = new T.DirectionalLight(0xffffff, 0.32);
    setLin(moon.color, 0xaab6d8);
    root.add(hemi, key, key.target, moon, moon.target);
    if (shadows) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      var sc = key.shadow.camera;
      sc.left = -11; sc.right = 11; sc.top = 20; sc.bottom = -14; sc.near = 1; sc.far = 70;
      sc.updateProjectionMatrix();
      key.shadow.bias = -0.0008;
      key.shadow.normalBias = 0.04;
      if (renderer && renderer.shadowMap) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; }
    }

    // ---------------------------------------------------------------- sky, stars, moon (all ride with the camera)
    var skyMat = keep(new T.ShaderMaterial({
      uniforms: {
        uTop: { value: new T.Vector3().fromArray(disp(PAL.skyTop)) }, uHigh: { value: new T.Vector3().fromArray(disp(PAL.skyHigh)) },
        uMid: { value: new T.Vector3().fromArray(disp(PAL.skyMid)) }, uBack: { value: new T.Vector3().fromArray(disp(PAL.horizonBack)) },
        uAhead: { value: new T.Vector3().fromArray(disp(PAL.horizonAhead)) }, uFog: { value: new T.Vector3().fromArray(disp(PAL.fog)) },
        uMoon: { value: new T.Vector3(0.28, 0.34, -0.9).normalize() }, uTime: U.uTime
      },
      vertexShader: 'varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform vec3 uTop, uHigh, uMid, uBack, uAhead, uFog, uMoon; uniform float uTime; varying vec3 vDir;',
        'float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
        'float n1(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);',
        '  return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y); }',
        'void main() {',
        '  vec3 d = normalize(vDir); float h = d.y; float ahead = clamp(-d.z, 0.0, 1.0);',
        '  vec3 c = mix(uMid, uHigh, smoothstep(0.08, 0.38, h));',
        '  c = mix(c, uTop, smoothstep(0.38, 0.9, h));',
        '  vec3 hor = mix(uBack, uAhead, pow(ahead, 2.2));',
        '  c = mix(hor, c, smoothstep(0.0, 0.2 + 0.1 * ahead, h));',
        '  float az = atan(d.x, -d.z);',
        '  float cl = n1(vec2(az * 5.0 + uTime * 0.004, h * 26.0)) * 0.65 + n1(vec2(az * 13.0 - uTime * 0.006, h * 60.0)) * 0.35;',
        '  float band = smoothstep(0.52, 0.78, cl) * smoothstep(0.02, 0.09, h) * (1.0 - smoothstep(0.2, 0.42, h));',
        '  vec3 lit = mix(uMid * 0.7, uAhead * 0.9, pow(ahead, 1.6) * (1.0 - smoothstep(0.05, 0.3, h)));',
        '  c = mix(c, lit, band * 0.75);',
        '  float md = max(dot(d, uMoon), 0.0);',
        '  c += vec3(0.42, 0.46, 0.6) * pow(md, 60.0) * 0.5 + vec3(0.2, 0.22, 0.32) * pow(md, 8.0) * 0.18;',
        '  c = mix(c, uFog, smoothstep(0.01, -0.06, h));',
        '  gl_FragColor = vec4(c, 1.0);',
        '}'
      ].join('\n'),
      side: T.BackSide, depthWrite: false, fog: false
    }));
    var sky = new T.Mesh(keep(new T.SphereGeometry(SKY_R, 32, 16)), skyMat);
    sky.renderOrder = -100; sky.frustumCulled = false;
    root.add(sky);

    var dprNow = Math.min(window.devicePixelRatio || 1, 2);
    var starN = lowPower ? 160 : 320, starPos = new Float32Array(starN * 3), starSz = new Float32Array(starN), sr = rng(31);
    for (var si = 0; si < starN; si++) {
      var th = sr() * Math.PI * 2, ph = 0.06 + Math.pow(sr(), 0.7) * 1.3, rad = SKY_R * 0.95;
      starPos[si * 3] = Math.cos(th) * Math.cos(ph) * rad; starPos[si * 3 + 1] = Math.sin(ph) * rad; starPos[si * 3 + 2] = Math.sin(th) * Math.cos(ph) * rad;
      starSz[si] = 0.6 + Math.pow(sr(), 3) * 2.2;
    }
    var starGeo = keep(new T.BufferGeometry());
    starGeo.setAttribute('position', new T.BufferAttribute(starPos, 3));
    starGeo.setAttribute('aSize', new T.BufferAttribute(starSz, 1));
    var starMat = keep(new T.ShaderMaterial({
      uniforms: { uTime: U.uTime, uPx: { value: dprNow } },
      vertexShader: 'attribute float aSize; uniform float uTime; uniform float uPx; varying float vA;\n' +
        'void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;\n' +
        '  float tw = 0.65 + 0.35 * sin(uTime * (1.3 + fract(position.x * 0.13) * 2.0) + position.z);\n' +
        '  gl_PointSize = aSize * uPx * (0.8 + 0.4 * tw); vA = tw * smoothstep(0.02, 0.25, normalize(position).y); }',
      fragmentShader: 'varying float vA; void main() { vec2 p = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(p)); gl_FragColor = vec4(vec3(1.0, 0.93, 0.8), a * vA); }',
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false
    }));
    var stars = new T.Points(starGeo, starMat);
    stars.renderOrder = -95; stars.frustumCulled = false;
    root.add(stars);

    var moonTex = canvasTex(256, 256, function (g, w) {
      var c = w / 2;
      var halo = g.createRadialGradient(c, c, w * 0.12, c, c, c);
      halo.addColorStop(0, 'rgba(255,236,200,0.55)'); halo.addColorStop(0.35, 'rgba(220,210,255,0.16)'); halo.addColorStop(1, 'rgba(200,190,255,0)');
      g.fillStyle = halo; g.fillRect(0, 0, w, w);
      var r = w * 0.15;
      var body = g.createRadialGradient(c - r * 0.3, c - r * 0.3, r * 0.1, c, c, r);
      body.addColorStop(0, '#fff6dc'); body.addColorStop(0.8, '#f0dcae'); body.addColorStop(1, '#d8c090');
      g.fillStyle = body; g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.fill();
      g.save(); g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.clip();
      g.fillStyle = 'rgba(150,130,110,0.28)';
      [[-0.3, -0.2, 0.28], [0.25, 0.1, 0.22], [-0.05, 0.35, 0.18], [0.35, -0.35, 0.12], [-0.4, 0.3, 0.1]].forEach(function (q) { g.beginPath(); g.arc(c + q[0] * r, c + q[1] * r, q[2] * r, 0, Math.PI * 2); g.fill(); });
      g.strokeStyle = 'rgba(90,70,60,0.22)'; g.lineWidth = 1;   // engraved hatching on the shadow side
      for (var k = -r; k < r; k += 3.2) { g.beginPath(); g.moveTo(c + k + r * 0.35, c - r); g.lineTo(c + k + r * 0.35 + r, c + r); g.stroke(); }
      g.restore();
    });
    moonTex.encoding = T.sRGBEncoding;
    var moonSprite = new T.Sprite(keep(new T.SpriteMaterial({ map: moonTex, transparent: true, depthWrite: false, fog: false, toneMapped: false })));
    moonSprite.renderOrder = -90;
    moonSprite.scale.set(SKY_R * 0.26, SKY_R * 0.26, 1);
    root.add(moonSprite);
    var MOON_DIR = new T.Vector3(0.19, 0.31, -0.93).normalize();
    moon.position.copy(MOON_DIR).multiplyScalar(40);

    // ---------------------------------------------------------------- the skyline (two silhouette rings; slow parallax)
    function skyline(radius, count, hMin, hMax, colHex, winHex, winP, seed) {
      var b = new Builder(), r = rng(seed);
      for (var i = 0; i < count; i++) {
        var th = -1.45 + 2.9 * (i + r() * 0.6) / count;
        var w = radius * (0.03 + r() * 0.05), hgt = hMin + Math.pow(r(), 1.4) * (hMax - hMin);
        var x = Math.sin(th) * radius, z = -Math.cos(th) * radius, ry = -th;
        var cc = colHex;
        b.box(w, hgt + 60, 2, { x: x, y: (hgt - 60) / 2, z: z, ry: ry, c: cc });
        var kind = r();
        if (kind < 0.45) b.prism([-w / 2, 0, w / 2, 0, 0, w * (0.3 + r() * 0.35)], { x: x, y: hgt, z: z, ry: ry, sz: 2, c: cc });
        else if (kind < 0.58) { b.sphere(w * 0.42, { x: x, y: hgt, z: z, half: true, c: cc }); b.cone(w * 0.06, w * 0.5, 4, { x: x, y: hgt + w * 0.62, z: z, c: cc }); }
        else if (kind < 0.7) { b.box(w * 0.4, w * 1.2, 2, { x: x, y: hgt + w * 0.6, z: z, ry: ry, c: cc }); b.cone(w * 0.3, w * 1.3, 4, { x: x, y: hgt + w * 1.85, z: z, ry: ry + Math.PI / 4, c: cc }); }
        if (winHex != null) {
          var rows = Math.floor(hgt / (radius * 0.022));
          for (var q = 0; q < rows * 3; q++) {
            if (r() > winP) continue;
            var u = (r() - 0.5) * w * 0.8, v = hgt * (0.1 + r() * 0.85) - 14;
            b.plane(radius * 0.005, radius * 0.008, { x: x + Math.cos(th) * u + Math.sin(th) * 1.2, y: v, z: z + Math.sin(th) * u - Math.cos(th) * -1.2, ry: ry, c: winHex });
          }
        }
      }
      var m = new T.Mesh(b.geo(), keep(new T.MeshBasicMaterial({ vertexColors: true, fog: false, toneMapped: false, depthWrite: false })));
      m.renderOrder = -80; m.frustumCulled = false;
      root.add(m);
      return m;
    }
    var farLine = skyline(SKY_R * 0.92, 70, 6, 34, 0x3a2c40, 0xc07a48, 0.05, 11);
    var midLine = skyline(SKY_R * 0.72, 56, 4, 22, 0x1c1522, 0xffa850, 0.08, 23);
    farLine.renderOrder = -85;

    // ---------------------------------------------------------------- the clock tower (grows as the run nears it)
    var tower = (function () {
      var b = new Builder();
      var stone = 0x9a8c78, light = 0xb8a88a;
      b.box(9, 42, 9, { y: 5, z: -4.5, c: stone, pat: 16 });
      [11, 25.6].forEach(function (y) { b.box(9.6, 0.6, 9.6, { y: y, z: -4.5, c: light, pat: 16 }); });
      b.box(2.0, 3.0, 0.4, { y: 1.5, z: 0.1, c: 0x060405 });
      b.box(2.5, 0.35, 0.5, { y: 3.15, z: 0.12, c: light, pat: 16 });
      [-1, 1].forEach(function (s) { b.box(0.3, 3.2, 0.5, { x: s * 1.15, y: 1.6, z: 0.12, c: light, pat: 16 }); });
      b.box(0.24, 0.36, 0.24, { y: 3.65, z: 0.3, c: 0xffc070, glow: 1.6 });
      b.box(9.6, 8.6, 9.6, { y: 30.2, z: -4.5, c: light, pat: 16 });
      [[0, 0.42, 0], [4.92, -4.5, Math.PI / 2], [-4.92, -4.5, -Math.PI / 2]].forEach(function (f) {
        var x = f[0], z = f[1], ry = f[2], sx = Math.sin(ry), cz = Math.cos(ry);
        b.cyl(3.2, 3.2, 0.2, 40, { x: x, y: 30.2, z: z, rx: Math.PI / 2, ry: ry, order: 'YXZ', c: 0xffe2b0, glow: 0.9 });
        b.torus(3.3, 0.2, { x: x + sx * 0.12, y: 30.2, z: z + cz * 0.12, ry: ry, c: 0xc39a48, pat: 3, glow: 0.25, seg: 40 });
        for (var k = 0; k < 12; k++) {
          var a = k * Math.PI / 6, ux = Math.cos(a) * 2.6, uy = Math.sin(a) * 2.6;
          b.box(0.16, 0.55, 0.05, { x: x + cz * ux + sx * 0.14, y: 30.2 + uy, z: z - sx * ux + cz * 0.14, ry: ry, rz: a + Math.PI / 2, c: 0x2a1a12 });
        }
        b.cyl(0.95, 0.95, 0.06, 28, { x: x + sx * 0.14, y: 30.2, z: z + cz * 0.14, rx: Math.PI / 2, ry: ry, order: 'YXZ', c: 0x1c1216 });
        b.cyl(0.9, 0.9, 0.08, 28, { x: x + sx * 0.17, y: 30.2, z: z + cz * 0.17, rx: Math.PI / 2, ry: ry, order: 'YXZ', t0: 0, tl: Math.PI, c: 0xe8bc60, pat: 3, glow: 0.6 });
      });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { b.box(1.9, 8.4, 1.9, { x: q[0] * 3.6, y: 38.7, z: -4.5 + q[1] * 3.6, c: stone, pat: 16 }); });
      b.box(6.4, 7.6, 6.4, { y: 38.6, z: -4.5, c: 0x0c0806 });
      b.lathe([[0.02, 0], [1.7, 0], [1.5, 0.7], [1.0, 2.4], [0.7, 3.0], [0.02, 3.1]], 16, { y: 35.6, z: -4.5, c: 0xb8863a, pat: 3, glow: 0.7 });
      b.box(10.4, 0.9, 10.4, { y: 43.3, z: -4.5, c: light, pat: 16 });
      b.cone(7.0, 15, 4, { y: 51.2, z: -4.5, ry: Math.PI / 4, c: 0x4e4a5c, pat: 6 });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { b.cone(0.6, 3.6, 4, { x: q[0] * 4.6, y: 45.6, z: -4.5 + q[1] * 4.6, ry: Math.PI / 4, c: 0x4e4a5c, pat: 6 }); });
      b.cyl(0.08, 0.1, 2.2, 6, { y: 59.6, z: -4.5, c: 0xc39a48, pat: 3 });
      b.cyl(0.62, 0.62, 0.08, 24, { y: 61.2, z: -4.5, rx: Math.PI / 2, c: 0x1c1216 });
      b.cyl(0.6, 0.6, 0.1, 24, { y: 61.2, z: -4.45, rx: Math.PI / 2, t0: 0, tl: Math.PI, c: 0xf0c868, pat: 3, glow: 1.0 });
      var g = new T.Group();
      var mesh = new T.Mesh(b.geo(), M.tower);
      mesh.frustumCulled = false;
      g.add(mesh);
      var glowMat = keep(new T.SpriteMaterial({ map: glowTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
      setDisp(glowMat.color, 0xffb860);
      var belfry = new T.Sprite(glowMat); belfry.position.set(0, 38, -4.5); belfry.scale.set(16, 16, 1);
      var dialMat = keep(new T.SpriteMaterial({ map: glowTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.55, toneMapped: false }));
      setDisp(dialMat.color, 0xffd8a0);
      var dial = new T.Sprite(dialMat); dial.position.set(0, 30.2, 1.2); dial.scale.set(14, 14, 1);
      g.add(belfry, dial);
      g.position.set(0, lastH, -TOWER_D);
      root.add(g);
      return { group: g, mesh: mesh, glowMat: glowMat, dialMat: dialMat };
    })();

    // ---------------------------------------------------------------- particles (dust/smoke/chips; sparkles/embers)
    var _dispCache = {};
    function dispC(hex) { var c = _dispCache[hex]; if (!c) c = _dispCache[hex] = disp(hex); return c; }
    function Particles(n, additive) {
      var pos = new Float32Array(n * 3), col = new Float32Array(n * 4), size = new Float32Array(n);
      var vel = new Float32Array(n * 3), life = new Float32Array(n), max = new Float32Array(n), s0 = new Float32Array(n), s1 = new Float32Array(n);
      var a0 = new Float32Array(n), gr = new Float32Array(n), dr = new Float32Array(n), shard = new Uint8Array(n), floorY = new Float32Array(n);
      for (var i = 0; i < n; i++) pos[i * 3 + 1] = -999;
      var geo = keep(new T.BufferGeometry());
      geo.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
      geo.setAttribute('aCol', new T.BufferAttribute(col, 4).setUsage(T.DynamicDrawUsage));
      geo.setAttribute('aSize', new T.BufferAttribute(size, 1).setUsage(T.DynamicDrawUsage));
      var mat = keep(new T.ShaderMaterial({
        uniforms: { uScale: { value: 800 }, uFogNear: { value: FOG_NEAR }, uFogFar: { value: FOG_FAR } },
        vertexShader: 'attribute vec4 aCol; attribute float aSize; uniform float uScale; uniform float uFogNear; uniform float uFogFar;\n' +
          'varying vec4 vCol; varying float vShape;\n' +
          'void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;\n' +
          '  vShape = aSize < 0.0 ? 1.0 : 0.0;\n' +
          '  gl_PointSize = clamp(abs(aSize) * uScale / max(0.2, -mv.z), 0.0, 400.0);\n' +
          '  vCol = vec4(aCol.rgb, aCol.a * (1.0 - smoothstep(uFogNear, uFogFar, -mv.z))); }',
        fragmentShader: 'varying vec4 vCol; varying float vShape;\n' +
          'void main() { vec2 p = gl_PointCoord - 0.5; float a;\n' +
          '  if (vShape > 0.5) a = 1.0 - smoothstep(0.26, 0.34, abs(p.x) * 1.4 + abs(p.y) * 0.8);\n' +
          '  else { a = smoothstep(0.5, 0.0, length(p)); a *= a; }\n' +
          '  gl_FragColor = vec4(vCol.rgb, vCol.a * a); if (gl_FragColor.a < 0.004) discard; }',
        transparent: true, depthWrite: false, blending: additive ? T.AdditiveBlending : T.NormalBlending
      }));
      var pts = new T.Points(geo, mat);
      pts.frustumCulled = false;
      pts.renderOrder = additive ? 12 : 10;
      root.add(pts);
      var cur = 0, alive = 0;
      return {
        points: pts, mat: mat,
        emit: function (x, y, z, vx, vy, vz, lf, sz0, sz1, hex, alpha, grav, drag, isShard, fy) {
          var i = cur; cur = (cur + 1) % n;
          var c = dispC(hex);
          pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
          vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
          life[i] = lf; max[i] = lf; s0[i] = sz0; s1[i] = sz1; a0[i] = alpha; gr[i] = grav || 0; dr[i] = drag || 0; shard[i] = isShard ? 1 : 0;
          floorY[i] = fy == null ? -999 : fy;
          col[i * 4] = c[0]; col[i * 4 + 1] = c[1]; col[i * 4 + 2] = c[2]; col[i * 4 + 3] = 0;
          alive = n;
        },
        update: function (dt) {
          if (!alive) return;
          var any = 0;
          for (var i = 0; i < n; i++) {
            if (life[i] <= 0) continue;
            life[i] -= dt;
            if (life[i] <= 0) { col[i * 4 + 3] = 0; size[i] = 0; pos[i * 3 + 1] = -999; continue; }
            any++;
            var k = Math.max(0, 1 - dr[i] * dt);
            vel[i * 3] *= k; vel[i * 3 + 1] = vel[i * 3 + 1] * k - gr[i] * dt; vel[i * 3 + 2] *= k;
            pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
            if (pos[i * 3 + 1] < floorY[i]) { pos[i * 3 + 1] = floorY[i]; vel[i * 3 + 1] *= -0.3; vel[i * 3] *= 0.6; vel[i * 3 + 2] *= 0.6; }
            var t = 1 - life[i] / max[i];
            var fade = Math.min(1, t * 8) * (1 - t * t);
            col[i * 4 + 3] = a0[i] * fade;
            var s = s0[i] + (s1[i] - s0[i]) * t;
            size[i] = shard[i] ? -s : s;
          }
          geo.attributes.position.needsUpdate = true;
          geo.attributes.aCol.needsUpdate = true;
          geo.attributes.aSize.needsUpdate = true;
          if (!any) alive = 0;
        }
      };
    }
    var soft = Particles(lowPower ? 170 : 340, false);
    var glowP = Particles(lowPower ? 130 : 280, true);

    // short-lived additive shapes (air streaks, rings): one InstancedMesh each, fixed arrays, no per-frame allocation
    function FxPool(geo, n, vc) {
      var mat = keep(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, side: T.DoubleSide, vertexColors: !!vc }));
      var mesh = new T.InstancedMesh(geo, mat, n);
      mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; mesh.renderOrder = 14;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      var wc = new T.Color(1, 1, 1);
      for (var i = 0; i < n; i++) mesh.setColorAt(i, wc);
      mesh.instanceColor.setUsage(T.DynamicDrawUsage);
      root.add(mesh);
      var F = new Float32Array(n * 20), cur = 0, alive = 0;   // age dur delay | p3 | v3 | q4 | s0 3 | s1 3 | (unused)
      var Cc = new Float32Array(n * 3);
      return {
        mesh: mesh,
        add: function (x, y, z, vx, vy, vz, q, s0x, s0y, s0z, s1x, s1y, s1z, dur, delay, hex) {
          var i = cur, b = i * 20; cur = (cur + 1) % n;
          F[b] = 0; F[b + 1] = dur; F[b + 2] = delay || 0;
          F[b + 3] = x; F[b + 4] = y; F[b + 5] = z; F[b + 6] = vx; F[b + 7] = vy; F[b + 8] = vz;
          F[b + 9] = q.x; F[b + 10] = q.y; F[b + 11] = q.z; F[b + 12] = q.w;
          F[b + 13] = s0x; F[b + 14] = s0y; F[b + 15] = s0z; F[b + 16] = s1x; F[b + 17] = s1y; F[b + 18] = s1z;
          var c = dispC(hex); Cc[i * 3] = c[0]; Cc[i * 3 + 1] = c[1]; Cc[i * 3 + 2] = c[2];
          alive = n;
        },
        update: function (dt) {
          if (!alive) { mesh.visible = false; return; }
          var k = 0, col = mesh.instanceColor;
          for (var i = 0; i < n; i++) {
            var b = i * 20;
            if (F[b + 1] <= 0) continue;
            F[b] += dt;
            var age = F[b] - F[b + 2];
            if (age < 0) continue;
            var u = age / F[b + 1];
            if (u >= 1) { F[b + 1] = 0; continue; }
            F[b + 3] += F[b + 6] * dt; F[b + 4] += F[b + 7] * dt; F[b + 5] += F[b + 8] * dt;
            var es = 1 - (1 - u) * (1 - u) * (1 - u), e = Math.min(1, u * 9) * Math.pow(1 - u, 1.6);
            _p.set(F[b + 3], F[b + 4], F[b + 5]); _q.set(F[b + 9], F[b + 10], F[b + 11], F[b + 12]);
            _s.set(F[b + 13] + (F[b + 16] - F[b + 13]) * es, F[b + 14] + (F[b + 17] - F[b + 14]) * es, F[b + 15] + (F[b + 18] - F[b + 15]) * es);
            _mx.compose(_p, _q, _s);
            mesh.setMatrixAt(k, _mx);
            col.setXYZ(k, Cc[i * 3] * e, Cc[i * 3 + 1] * e, Cc[i * 3 + 2] * e);
            k++;
          }
          mesh.count = k; mesh.visible = k > 0;
          if (k) { mesh.instanceMatrix.needsUpdate = true; col.needsUpdate = true; } else alive = 0;
        }
      };
    }
    var streaks = FxPool(keep(new T.BoxGeometry(0.035, 0.035, 1)), lowPower ? 24 : 40);
    var rings = FxPool(keep(new T.RingGeometry(0.86, 1, 48)), lowPower ? 10 : 16);
    // milestone ripple: a thin ring whose edges fade to nothing (vertex colour 0 → 1 → 0; additive, so black = clear)
    var chalkRings = FxPool(keep((function () {
      var R = [0.93, 0.965, 1], S = 64, p = [], c = [], ix = [], j, k;
      for (j = 0; j <= S; j++) {
        var an = j / S * Math.PI * 2, ca = Math.cos(an), sa = Math.sin(an);
        for (k = 0; k < 3; k++) { p.push(ca * R[k], sa * R[k], 0); var v = k === 1 ? 1 : 0; c.push(v, v, v); }
      }
      for (j = 0; j < S; j++) for (k = 0; k < 2; k++) { var a0 = j * 3 + k, b0 = a0 + 3; ix.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1); }
      var gg = new T.BufferGeometry();
      gg.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      gg.setAttribute('color', new T.Float32BufferAttribute(c, 3));
      gg.setIndex(ix);
      return gg;
    })()), lowPower ? 4 : 6, true);
    var _qId = new T.Quaternion(), _qFlat = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2);
    var STRIDE_COL = [0xfff0c0, 0xfff0c0, 0xffd27a, 0xffb347, 0xffe9a8, 0xdff2ff];
    var GATE_COLS = [0x8e1f24, 0xd8a640, 0xece2cc, 0x2e3f6e, 0xffd27a];

    function burst(kind, pos, o) {
      if (!pos || reduced) return;   // reduced motion: no particles at all (sound and text stay with UI/AUDIO)
      o = o || {};
      var x = pos.x || 0, y = pos.y || 0, z = pos.z || 0, i, a, sp, f = lowPower ? 0.6 : 1;
      var fy = (function () { var h = C.deckH(-z, x < -1.1 ? 0 : x > 1.1 ? 2 : 1); return h == null ? -999 : h + 0.02; })();
      if (kind === 'dust' || kind === 'land') {
        for (i = 0; i < 12 * f; i++) {
          a = Math.random() * Math.PI * 2; sp = 1.2 + Math.random() * 1.8;
          soft.emit(x + Math.cos(a) * 0.2, y + 0.08, z + Math.sin(a) * 0.2, Math.cos(a) * sp, 0.4 + Math.random() * 0.7, Math.sin(a) * sp * 0.7 + 1.2,
            0.55 + Math.random() * 0.35, 0.25, 0.9 + Math.random() * 0.4, PAL.dust, 0.42, 0.6, 3.2, false, fy);
        }
        for (i = 0; i < 5 * f; i++) soft.emit(x + (Math.random() - 0.5) * 0.5, y + 0.05, z, (Math.random() - 0.5) * 2.4, 1.2 + Math.random() * 1.4, Math.random() * 1.5,
          0.5, 0.07, 0.05, PAL.chips, 0.95, 12, 0.6, true, fy);
      } else if (kind === 'chips' || kind === 'stumble' || kind === 'crash') {
        var big = kind === 'crash' ? 1.8 : kind === 'stumble' ? 0.8 : 1;
        for (i = 0; i < 16 * f * big; i++) {
          a = Math.random() * Math.PI * 2; sp = 2 + Math.random() * 4 * big;
          soft.emit(x + (Math.random() - 0.5) * 0.4, y + (Math.random() - 0.3) * 0.6, z, Math.cos(a) * sp, 1.5 + Math.random() * 4, Math.sin(a) * sp * 0.5 + 1.5,
            0.8 + Math.random() * 0.5, 0.08 + Math.random() * 0.06, 0.06, Math.random() < 0.6 ? PAL.chips : 0x8c4433, 1.0, 13, 0.4, true, fy);
        }
        for (i = 0; i < 14 * f * big; i++) {
          a = Math.random() * Math.PI * 2; sp = 0.8 + Math.random() * 2.2 * big;
          soft.emit(x + Math.cos(a) * 0.3, y - 0.3 + Math.random() * 0.8, z + Math.sin(a) * 0.3, Math.cos(a) * sp, 0.5 + Math.random() * 1.2, Math.sin(a) * sp * 0.6 + 0.8,
            0.8 + Math.random() * 0.6, 0.35, 1.5 + Math.random() * 0.8 * big, PAL.dust, 0.45, 0.3, 2.4, false, fy);
        }
        if (kind === 'crash') for (i = 0; i < 12 * f; i++) glowP.emit(x, y, z, (Math.random() - 0.5) * 6, 2 + Math.random() * 4, (Math.random() - 0.5) * 4, 0.6 + Math.random() * 0.4, 0.09, 0.03, PAL.ember, 1, 9, 0.5, false, fy);
      } else if (kind === 'coin') {
        for (i = 0; i < 9 * f; i++) {
          a = Math.random() * Math.PI * 2; sp = 1 + Math.random() * 1.8;
          glowP.emit(x, y, z, Math.cos(a) * sp, Math.sin(a) * sp + 0.8, (Math.random() - 0.5) * 1.5 + 2, 0.35 + Math.random() * 0.25, 0.22, 0.04, PAL.gold, 1, 2, 2, false);
        }
        glowP.emit(x, y, z + 0.2, 0, 0, 3, 0.22, 0.6, 1.5, 0xfff0c0, 0.7, 0, 0, false);
      } else if (kind === 'spark' || kind === 'win') {
        var nn = (kind === 'win' ? 60 : 40) * f;
        for (i = 0; i < nn; i++) {
          a = Math.random() * Math.PI * 2; var b2 = Math.random() * Math.PI - Math.PI / 2; sp = 2 + Math.random() * 3.5;
          glowP.emit(x, y, z, Math.cos(a) * Math.cos(b2) * sp, Math.sin(b2) * sp + 1, Math.sin(a) * Math.cos(b2) * sp, 0.7 + Math.random() * 0.7, 0.2, 0.05,
            Math.random() < 0.7 ? PAL.gold : 0xfff4d8, 1, 2.5, 1.6, false);
        }
        glowP.emit(x, y, z, 0, 0, 0, 0.45, 1.2, 5, 0xffe2a0, 0.8, 0, 0, false);
      } else if (kind === 'ember') {
        for (i = 0; i < 8; i++) glowP.emit(x, y, z, (Math.random() - 0.5), 1 + Math.random(), (Math.random() - 0.5), 1.4, 0.07, 0.03, PAL.ember, 1, -0.2, 0.3, false);
      } else if (kind === 'near') {   // air streaks rushing past on the side of the obstacle
        var side = o.side ? (o.side < 0 ? -1 : 1) : 0;
        for (i = 0; i < 8 * f; i++) {
          var sd = side || (i % 2 ? 1 : -1);
          streaks.add(x + sd * (0.45 + Math.random() * 0.35), y + 0.3 + Math.random() * 1.4, z - 0.6 - Math.random() * 1.5, 0, 0, 16 + Math.random() * 6, _qId,
            1, 1, 1.4 + Math.random() * 1.2, 1, 1, 0.4, 0.3, i * 0.012, 0xdfe8ff);
        }
        for (i = 0; i < 6 * f; i++) glowP.emit(x + (side || (Math.random() - 0.5) * 2) * 0.5, y + 0.4 + Math.random() * 1.2, z - 0.4, 0, 0.2, 5, 0.3, 0.12, 0.03, 0xe8f0ff, 0.9, 0, 1, false);
      } else if (kind === 'perfect') {   // a gold ring on the slates under Hermes, a second one facing the camera
        rings.add(x, y + 0.06, z, 0, 0, 0, _qFlat, 0.4, 0.4, 1, 2.6, 2.6, 1, 0.42, 0, 0xfff0c0);
        rings.add(x, y + 1.0, z - 0.2, 0, 0.4, 0, _qId, 0.3, 0.3, 1, 1.7, 1.7, 1, 0.34, 0.04, 0xffd27a);
        for (i = 0; i < 14 * f; i++) {
          a = i / (14 * f) * Math.PI * 2; sp = 3 + Math.random();
          glowP.emit(x, y + 0.12, z, Math.cos(a) * sp, 0.6 + Math.random(), Math.sin(a) * sp, 0.35, 0.16, 0.03, PAL.gold, 1, 2, 3, false);
        }
      } else if (kind === 'line') {   // a golden fountain for a full line of coins
        for (i = 0; i < 46 * f; i++) {
          a = Math.random() * Math.PI * 2; sp = Math.random() * 1.3;
          glowP.emit(x, y, z, Math.cos(a) * sp, 5 + Math.random() * 3.5, Math.sin(a) * sp + 1.5, 0.9 + Math.random() * 0.5, 0.2, 0.05, Math.random() < 0.75 ? PAL.gold : 0xfff4d8, 1, 9, 0.6, false, fy);
        }
        rings.add(x, y + 0.04, z, 0, 0, 0, _qFlat, 0.3, 0.3, 1, 1.8, 1.8, 1, 0.5, 0, 0xffd27a);
      } else if (kind === 'stride') {   // rings rising round Hermes; brighter and cooler with each level
        var lv = clamp(Math.round(o.level || 2), 1, 5), sc2 = STRIDE_COL[lv];
        for (i = 0; i < 2; i++) rings.add(x, y + 0.1, z, 0, 3.2, 0, _qFlat, 0.7, 0.7, 1, 1.25 + lv * 0.08, 1.25 + lv * 0.08, 1, 0.55, i * 0.12, sc2);
        for (i = 0; i < (8 + lv * 4) * f; i++) {
          a = i * 0.9; var rr2 = 0.75;
          glowP.emit(x + Math.cos(a) * rr2, y + 0.2 + i * 0.06, z + Math.sin(a) * rr2, -Math.sin(a) * 1.6, 2.2, Math.cos(a) * 1.6, 0.55, 0.15, 0.03, sc2, 1, 0, 1, false);
        }
      } else if (kind === 'milestone') {   // a thin, soft chalk-dust ripple round Hermes (≤ ~35 % chalk; additive adds after sRGB encoding, hence the dark hex, gone in 0.5 s, radius ≤ 2.2 m = one lane)
        chalkRings.add(x, y + 0.05, z, 0, 0, 0, _qFlat, 0.45, 0.45, 1, 2.2, 2.2, 1, 0.46, 0, 0x11100e);
        chalkRings.add(x, y + 0.05, z, 0, 0, 0, _qFlat, 0.3, 0.3, 1, 1.5, 1.5, 1, 0.38, 0.1, 0x0b0a09);
        for (i = 0; i < 6 * f; i++) {
          a = Math.random() * Math.PI * 2;
          soft.emit(x + Math.cos(a) * 0.5, y + 0.05, z + Math.sin(a) * 0.5, Math.cos(a) * 1.6, 0.3 + Math.random() * 0.3, Math.sin(a) * 1.6,
            0.45, 0.16, 0.45, 0xd8cfbd, 0.22, 0.2, 2, false, fy);
        }
      } else if (kind === 'gate') {   // confetti from the ribbons and embers from the poles
        var gy = o.top != null ? o.top : y;
        for (i = 0; i < 90 * f; i++) {   // spread toward the runner so he runs through it
          soft.emit((Math.random() - 0.5) * 7.2, gy - Math.random() * 1.2, z + 1 + Math.random() * 6, (Math.random() - 0.5) * 2.2, 0.4 + Math.random() * 1.4, (Math.random() - 0.5) * 1.6 + 1.2,
            1.8 + Math.random() * 1.0, 0.24, 0.2, GATE_COLS[i % GATE_COLS.length], 1, 2.0, 1.1, true, fy);
        }
        for (i = 0; i < 26 * f; i++) {
          var sx2 = i % 2 ? 3.86 : -3.86;
          glowP.emit(sx2, gy, z, (Math.random() - 0.5) * 1.5 - sx2 * 0.12, 2 + Math.random() * 3, (Math.random() - 0.5) * 1.2, 1 + Math.random() * 0.8, 0.12, 0.03, Math.random() < 0.6 ? PAL.ember : PAL.gold, 1, 1.5, 0.8, false);
        }
        glowP.emit(0, gy, z, 0, 0, 0, 0.5, 2, 7, 0xffe2a0, 0.6, 0, 0, false);
      }
    }

    // ---------------------------------------------------------------- speed lines (streaks round the camera)
    var SL_N = lowPower ? 18 : 30;
    var slMat = keep(new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
    setDisp(slMat.color, 0xfff0d6);
    var slGeo = keep(new T.BoxGeometry(0.022, 0.022, 1));
    var slMesh = new T.InstancedMesh(slGeo, slMat, SL_N);
    slMesh.frustumCulled = false; slMesh.visible = false; slMesh.renderOrder = 20;
    root.add(slMesh);
    var slRel = [], slr = rng(5);
    function slSpawn(o, first) {
      var a = slr() * Math.PI * 2, r = 1.5 + slr() * 3.6;
      if (Math.sin(a) < -0.55) a = -a;   // keep them off the deck under the camera
      o.x = Math.cos(a) * r * 1.2; o.y = Math.sin(a) * r * 0.8 + 0.6; o.z = first ? -slr() * 34 : -26 - slr() * 10; o.l = 0.7 + slr() * 1.4;
    }
    for (var sli = 0; sli < SL_N; sli++) { var so = {}; slSpawn(so, true); slRel.push(so); }
    var slK = 0;

    // ---------------------------------------------------------------- per-frame
    var state = { D: 0, speed: 0, t: 0, lastRefreshD: -1e9 };
    var _cam = new T.Vector3(), _bq = new T.Quaternion(), _bx = new T.Vector3(1, 0, 0), _one = new T.Vector3(1, 1, 1), _mx = new T.Matrix4(), _ry = new T.Quaternion(), _yax = new T.Vector3(0, 1, 0);
    var smokeAcc = new Float32Array(smokeEm.length), emberAcc = new Float32Array(emberEm.length), ambAcc = 0;
    smokeEm.sort(function (a, b) { return a.D - b.D; });
    emberEm.sort(function (a, b) { return a.D - b.D; });

    function refreshPools(D) {
      for (var i = 0; i < pools.length; i++) pools[i].refresh(D - BEHIND, D + AHEAD);
    }

    function update(dt, ctx) {
      dt = Math.min(0.1, Math.max(0, dt || 0));
      if (typeof ctx === 'number') ctx = { z: ctx };
      ctx = ctx || {};
      var D = ctx.D != null ? ctx.D : (ctx.z != null ? -ctx.z : state.D);
      var spd = ctx.speed != null ? ctx.speed : state.speed;
      var cam = ctx.camera || camera;
      state.D = D; state.speed = spd; state.t += dt;
      U.uTime.value = state.t;
      if (Math.abs(D - state.lastRefreshD) > 0.5) { refreshPools(D); state.lastRefreshD = D; }
      if (cam) _cam.copy(cam.position); else _cam.set(0, baseH(D) + 3.4, -D + 7);
      var h = baseH(D);

      // lights ride with the player
      key.target.position.set(0, h, -D - 12);
      key.position.set(-5.5, h + 15, -D + 0);
      moon.target.position.set(0, h, -D);
      moon.position.set(MOON_DIR.x * 40, h + MOON_DIR.y * 40, -D + MOON_DIR.z * 40);

      // sky & skyline follow the camera (the far rings drift a little closer: parallax)
      sky.position.copy(_cam); stars.position.copy(_cam);
      moonSprite.position.copy(_cam).addScaledVector(MOON_DIR, SKY_R * 0.86);
      farLine.position.set(_cam.x, h - 6, _cam.z * 1.015);
      midLine.position.set(_cam.x, h - 8, _cam.z * 1.035);

      // the clock tower: real when near, pulled closer (and hazed) when far, so it grows all the way
      var camD = -_cam.z, realD = TOWER_D - camD, NEAR = 165, FARMAX = Math.min(SKY_R * 0.97, camFar * 0.92);
      var maxReal = TOWER_D + RUNUP + 12, k = Math.max(0.01, (FARMAX - NEAR) / Math.max(1, maxReal - NEAR));
      var appD = realD <= NEAR ? realD : NEAR + (realD - NEAR) * k;
      tower.group.position.set(0, lastH - 6 * clamp((appD - NEAR) / 40, 0, 1), _cam.z - appD);
      M.tower.userData.rpHazeK.value = clamp((appD - 40) / 260, 0, 0.62);
      var tf = 0.85 + 0.15 * Math.sin(state.t * 2.3);
      tower.glowMat.opacity = 0.55 * tf;

      // barrels follow their hitboxes
      var bn = 0;
      for (var bi = 0; bi < barrels.length; bi++) {
        var b = barrels[bi], ob = b.ob, zc = (ob.z0 + ob.z1) / 2;
        if (-zc < D - BEHIND || -zc > D + AHEAD) continue;
        b.rot = (zc - b.zc0) / 0.45;
        _bq.setFromAxisAngle(_bx, b.rot);
        _mx.compose(_p.set(b.x, b.y, zc), _bq, _one);
        barrelMesh.setMatrixAt(bn++, _mx);
        if (!reduced && zc !== b.zc0 && Math.random() < dt * 14) soft.emit(b.x + (Math.random() - 0.5) * 1.1, b.y - 0.42, zc + 0.3, (Math.random() - 0.5) * 0.6, 0.3, 1.2, 0.6, 0.2, 0.7, PAL.dust, 0.3, 0, 2, false);
      }
      barrelMesh.count = bn; barrelMesh.visible = bn > 0;
      if (bn) barrelMesh.instanceMatrix.needsUpdate = true;

      // coins spin; only the ones near the player are drawn
      var lo = 0, hi = coinD.length, near = D - 6, far = D + AHEAD * 0.75;
      while (lo < hi) { var m = (lo + hi) >> 1; if (coinD[m] < near) lo = m + 1; else hi = m; }
      var cn = 0, gn = 0, gcol = glintMesh.instanceColor;
      var px = ctx.x != null ? ctx.x : LANES[1], py = ctx.y != null ? ctx.y : h, pz = -D;
      for (var ci = lo; ci < coinsByD.length && coinD[ci] < far && cn < coinCap; ci++) {
        var c = coinsByD[ci];
        if (c.taken) continue;
        var ang = state.t * 3.2 + c.ph;
        var cx = c.x, cy = c.y + (reduced ? 0 : Math.sin(state.t * 3 + c.ph) * 0.06), cz = c.z, cdz = c.D - D;
        if (cdz > -0.3 && cdz < PULL_D) {   // the visual pull (CORE still decides the pickup)
          var ddx = px - cx, ddy = py + 1.0 - cy, ddz = pz - cz;
          if (Math.abs(ddx) < 1.3 && Math.abs(ddy) < 1.4) {
            var kk = 1 - Math.max(0, cdz) / PULL_D; kk *= kk;
            var dl = Math.sqrt(ddx * ddx + ddy * ddy + ddz * ddz) + 1e-4, mv = Math.min(PULL_MAX, dl) * kk / dl;
            cx += ddx * mv; cy += ddy * mv; cz += ddz * mv;
          }
        }
        c.vx = cx; c.vy = cy; c.vz = cz;
        _ry.setFromAxisAngle(_yax, ang);
        _mx.compose(_p.set(cx, cy, cz), _ry, _one);
        coinMesh.setMatrixAt(cn++, _mx);
        if (gn < glintCap && cdz < 70) {   // a glint when the face turns to the camera, now and then
          var face = Math.abs(Math.cos(ang)), wnd = Math.sin(state.t * 0.9 + c.ph * 2.3);
          if (wnd > 0.5 && face > 0.85) {
            var gk = ((wnd - 0.5) / 0.5) * ((face - 0.85) / 0.15);
            var gs = 0.35 + 0.85 * gk;
            _mx.compose(_p.set(cx - 0.14, cy + 0.16, cz + 0.08), _qId, _s.set(gs, gs, gs));
            glintMesh.setMatrixAt(gn, _mx); gcol.setXYZ(gn, gk, gk * 0.92, gk * 0.7); gn++;
          }
        }
      }
      // taken coins fly into Hermes with a sparkle trail
      for (var fi = 0; fi < FLY_N; fi++) {
        var fc = flying[fi];
        if (!fc) continue;
        var fage = state.t - fc.tt;
        if (!fc.taken || fc.tt < 0 || fage > FLY_T || fage < 0) { flying[fi] = null; continue; }
        var fu = fage / FLY_T, feu = 1 - (1 - fu) * (1 - fu);
        var fxp = fc.fx + (px - fc.fx) * feu, fyp = fc.fy + (py + 1.15 - fc.fy) * feu + Math.sin(fu * Math.PI) * 0.45, fzp = fc.fz + (pz - fc.fz) * feu;
        var fsc = 1 - 0.75 * fu;
        _ry.setFromAxisAngle(_yax, state.t * 14 + fc.ph);
        _mx.compose(_p.set(fxp, fyp, fzp), _ry, _s.set(fsc, fsc, fsc));
        coinMesh.setMatrixAt(cn++, _mx);
        if (!reduced) {
          glowP.emit(fxp + (Math.random() - 0.5) * 0.15, fyp + (Math.random() - 0.5) * 0.15, fzp, (Math.random() - 0.5) * 0.6, 0.3 + Math.random() * 0.5, 1.5, 0.28, 0.14, 0.02, PAL.gold, 1, 0.5, 1, false);
          glowP.emit(fxp, fyp, fzp + 0.1, 0, 0.2, 1, 0.2, 0.1, 0.02, 0xfff4d8, 1, 0, 1, false);
        }
      }
      coinMesh.count = cn; coinMesh.visible = cn > 0;
      if (cn) coinMesh.instanceMatrix.needsUpdate = true;
      glintMesh.count = gn; glintMesh.visible = gn > 0;
      if (gn) { glintMesh.instanceMatrix.needsUpdate = true; gcol.needsUpdate = true; }

      // the columns of light over the lens sparks (and a flare when one is taken)
      var bmn = 0, bcol = beamMesh.instanceColor;
      for (var bi2 = 0; bi2 < sparks.length; bi2++) {
        var sb = sparks[bi2], rel = sb.D - D, fl = sb.tt >= 0 ? (state.t - sb.tt) / 0.8 : -1;
        if (sb.taken && (fl < 0 || fl > 1)) continue;
        if (rel < -8 || rel > 258) continue;
        var bw = 1.3, br = clamp((rel - 3) / 18, 0.2, 1) * (0.85 + 0.15 * Math.sin(state.t * 4 + sb.D));
        if (sb.taken) { bw = 1.3 + 3.5 * fl; br = (1 - fl) * (1 - fl) * 1.4; }
        _mx.compose(_p.set(sb.x, sb.base, sb.z), _qId, _s.set(bw, 55, 1));
        beamMesh.setMatrixAt(bmn, _mx); bcol.setXYZ(bmn, br, br * 0.8, br * 0.45); bmn++;
      }
      beamMesh.count = bmn; beamMesh.visible = bmn > 0;
      if (bmn) { beamMesh.instanceMatrix.needsUpdate = true; bcol.needsUpdate = true; }

      // lens sparks
      for (var si2 = 0; si2 < sparks.length; si2++) {
        var s = sparks[si2];
        var vis = !s.taken && s.D > D - 8 && s.D < D + AHEAD;
        s.group.visible = vis;
        if (vis) {
          s.mesh.rotation.y = state.t * 2.2; s.mesh.rotation.z = Math.sin(state.t * 1.3) * 0.3;
          s.group.position.y = s.y + Math.sin(state.t * 2.4) * 0.08;
          var pulse = 2.3 + Math.sin(state.t * 5) * 0.4;
          s.sprite.scale.set(pulse, pulse, 1);
          if (!reduced && Math.random() < dt * 6) glowP.emit(s.x + (Math.random() - 0.5) * 0.8, s.y + (Math.random() - 0.5) * 0.8, s.z, 0, 0.4, 0, 0.8, 0.1, 0.02, PAL.gold, 1, -0.2, 0.5, false);
        }
      }

      // chimney smoke and brazier embers ahead of the player; ambient embers in the air
      if (!reduced) {
        var w0 = D + 4, w1 = D + (lowPower ? 70 : 110);
        for (var e = 0; e < smokeEm.length; e++) {
          var em = smokeEm[e];
          if (em.D < w0) continue;
          if (em.D > w1) break;
          smokeAcc[e] += dt * em.rate * (lowPower ? 0.6 : 1);
          while (smokeAcc[e] >= 1) {
            smokeAcc[e] -= 1;
            soft.emit(em.x + (Math.random() - 0.5) * 0.2, em.y, -em.D + (Math.random() - 0.5) * 0.2, 0.35 + Math.random() * 0.3, 0.8 + Math.random() * 0.5, 0.25,
              3.6 + Math.random() * 1.8, em.big ? 0.5 : 0.35, em.big ? 2.6 : 1.8, Math.random() < 0.3 ? 0x7a6460 : PAL.smoke, em.big ? 0.34 : 0.26, -0.05, 0.15, false);
          }
        }
        for (var e2 = 0; e2 < emberEm.length; e2++) {
          var ee = emberEm[e2];
          if (ee.D < D - 2) continue;
          if (ee.D > D + 70) break;
          emberAcc[e2] += dt * 5;
          while (emberAcc[e2] >= 1) {
            emberAcc[e2] -= 1;
            glowP.emit(ee.x + (Math.random() - 0.5) * 0.5, ee.y, -ee.D + (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.6 + 0.3, 1.2 + Math.random() * 1.5, (Math.random() - 0.5) * 0.6,
              1.2 + Math.random() * 1.2, 0.07, 0.02, Math.random() < 0.5 ? PAL.ember : 0xffd080, 1, -0.3, 0.6, false);
          }
        }
        ambAcc += dt * (lowPower ? 5 : 10);
        while (ambAcc >= 1) {
          ambAcc -= 1;
          glowP.emit((Math.random() - 0.5) * 22, h - 1 + Math.random() * 8, -D - 4 - Math.random() * 40, 0.3 + Math.random() * 0.4, 0.25 + Math.random() * 0.5, (Math.random() - 0.5) * 0.5,
            3 + Math.random() * 3, 0.06, 0.03, Math.random() < 0.7 ? PAL.ember : 0xffe0a0, 0.85, -0.05, 0.1, false);
        }
      }

      // speed lines
      if (slK > 0.02 && cam && !reduced) {
        var adv = (spd * 1.7 + 10) * dt, slX = clamp((cam.aspect || 1) * 1.25, 0.55, 1.2);
        for (var li2 = 0; li2 < SL_N; li2++) {
          var q = slRel[li2];
          q.z += adv;
          if (q.z > 1.5) slSpawn(q, false);
          _mx.compose(_p.set(_cam.x + q.x * slX, _cam.y + q.y, _cam.z + q.z), _q.identity(), _s.set(1, 1, q.l * (1 + slK * 2.4)));
          slMesh.setMatrixAt(li2, _mx);
        }
        slMesh.instanceMatrix.needsUpdate = true;
        slMat.opacity = 0.32 * slK;
        slMesh.visible = true;
      } else slMesh.visible = false;

      // particle size scale from the drawing buffer
      var bh = renderer && renderer.domElement ? renderer.domElement.height : (window.innerHeight * dprNow);
      var fov = cam && cam.fov ? cam.fov : 62;
      var scale = bh / (2 * Math.tan(fov * Math.PI / 360));
      soft.mat.uniforms.uScale.value = scale; glowP.mat.uniforms.uScale.value = scale;
      starMat.uniforms.uPx.value = renderer && renderer.getPixelRatio ? renderer.getPixelRatio() : dprNow;
      soft.update(dt); glowP.update(dt); streaks.update(dt); rings.update(dt); chalkRings.update(dt);
    }

    // ---------------------------------------------------------------- public API
    function laneOfX(x) { return x < -1.1 ? 0 : x > 1.1 ? 2 : 1; }
    var world = {
      LANES: LANES, GAP_Y: GAP_Y, course: C, group: root, lowPower: lowPower, shadows: shadows,
      obstacles: obstacles, coins: coins, sparks: sparks, legs: legsOut, roofs: roofs, gaps: gaps,
      finish: { D: TOTAL, z: -TOTAL, y: lastH, towerD: TOWER_D, towerZ: -TOWER_D },
      lights: { key: key, moon: moon, hemi: hemi },
      roofHeightAt: function (z, lane) { var sf = C.surface(-z, lane); return sf.h != null ? sf.h : GAP_Y; },
      heightAt: function (z, x) { var sf = C.surface(-z, laneOfX(x)); return sf.h != null ? sf.h : GAP_Y; },
      gapAt: function (z, lane) { return C.surface(-z, lane).kind === 'gap'; },
      surfaceAt: function (z, lane) { return C.surface(-z, lane); },
      obstaclesNear: function (z, ahead, behind) {
        var D = -z, a = ahead == null ? 40 : ahead, b = behind == null ? 6 : behind, out = [];
        for (var i = 0; i < obstacles.length; i++) { var o = obstacles[i], od = -(o.z0 + o.z1) / 2; if (od > D - b && od < D + a) out.push(o); }
        return out;
      },
      update: update,
      step: function (dt) { obstacles.forEach(function (o) { if (o.moving) o.update(dt); }); },
      speedLines: function (k) { slK = clamp(+k || 0, 0, 1); },
      burst: burst,
      reduced: reduced,
      gates: gates,
      marks: marks,
      legGate: function (i, o) {   // the leg-finish gate shower (confetti from the ribbons, embers from the poles)
        var gt = gates[clamp(i | 0, 0, gates.length - 1)];
        if (gt) burst('gate', { x: 0, y: gt.y + 5.6, z: gt.z }, o);
        return gt || null;
      },
      resetLeg: function (i) {
        var D0 = C.legStart(i) - (C.LANDING || 20) - 1;
        obstacles.forEach(function (o) { if (o.leg >= i || o.D >= D0) o.reset(); });
        coins.forEach(function (c) { if (c.leg >= i) c.reset(); });
        sparks.forEach(function (s) { if (s.leg >= i) s.reset(); });
        state.lastRefreshD = -1e9;
      },
      refresh: function (D) { refreshPools(D == null ? state.D : D); state.lastRefreshD = D == null ? state.D : D; },
      stats: function () {
        var o = { pools: {}, instances: 0, meshes: 0 };
        pools.forEach(function (p) { o.pools[p.name] = { items: p.items.length, cap: p.cap, drawn: p.mesh.count }; o.instances += p.mesh.count; if (p.mesh.visible) o.meshes++; });
        o.coinsDrawn = coinMesh.count; o.glints = glintMesh.count; o.beams = beamMesh.count; o.streaks = streaks.mesh.count; o.rings = rings.mesh.count + chalkRings.mesh.count; o.marks = marks.length; o.barrelsDrawn = barrelMesh.count; o.smokeEmitters = smokeEm.length; o.emberEmitters = emberEm.length;
        return o;
      },
      dispose: function () {
        scene.remove(root);
        disposables.forEach(function (d) { try { d.dispose(); } catch (e) {} });
        pools.forEach(function (p) { try { p.mesh.dispose(); } catch (e) {} });
        if (scene.fog) scene.fog = null;
      }
    };
    refreshPools(0);
    state.lastRefreshD = 0;
    return world;
  }

  // Optional: the renderer settings this world was tuned with (CORE may call it once after creating the renderer)
  function configureRenderer(T, renderer, lowPower) {
    if (!renderer) return;
    renderer.outputEncoding = T.sRGBEncoding;
    if (T.ACESFilmicToneMapping) { renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; }
    if (!lowPower) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap; }
  }

  window.RPWorld = { create: create, configureRenderer: configureRenderer, LANES: LANES, GAP_Y: GAP_Y, placeholderCourse: PLACEHOLDER, version: 2 };
})();
