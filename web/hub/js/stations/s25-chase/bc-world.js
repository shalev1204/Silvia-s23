/* The Backstage Chase · WORLD (window.BCWorld). The old theatre of the Stage Tower, run through in five rooms: under the stage
   (trapdoors, joists, lanterns), the wings (painted flats, curtain legs, the pin rail), the fly gallery (counterweight arbors, a
   rope slide over the fly space), the grid (an iron grating, rope swings, pigeons) and the stage (velvet legs, the three Venetian
   lamps on their rail of seven hooks, giant shadows on painted canvases, the arch, the footlights, the house, the main curtain).
   Forked from the Rooftop Pursuit's world: obstacles with exact hitboxes, brass tokens, gilt stars, steps.

   BCWorld.create(THREE, scene, opts) → world
     opts: { course (window.BCCourse, with its helpers), camera, renderer, lowPower, shadows (default !lowPower) }
   world:
     obstacles[]  { id, kind, cls, lane, lanes, span, leg, D, x0, x1, y0, y1, z0, z1, moving, speed, update(dt), reset() }
                  z0 < z1 (z1 = -D, the near face); barrels move toward +z in update(dt) (CORE wakes them and steps them).
     coins[]      { id, leg, lane, D, x, z, y, taken, take(), reset() }        (take(): the coin flies into Hermes in 0.3 s with a
                  sparkle trail, then is gone; CORE still plays burst('coin')). Idle spin + glint; inside 1.2 m a coin drifts up to
                  0.4 m toward Hermes (visual only; needs ctx.x/ctx.y in update).
     sparks[]     { id, leg, lane, D, x, z, y, base, taken, take(), reset() } (same order as BCCourse.sparkList()); each carries a
                  column of light seen from ~250 m; take() flares it out.
     gates[]      { leg, D, z, y }   leg-finish gates with ribbons at legEnd(i) − 0.5     marks[] { m, D, z, y } chalk marks every 100 m
     legGate(i, o) the gate shower of leg i (same as burst('gate', {x:0, y:gate.y+5.6, z:gate.z}))
     legs[]       { index, name, look, D0, D1, length, speed }     finish { D, z, y, towerD, towerZ, footlightsD, prosceniumD }
     onCue         CORE sets it: called with a sound name as she passes (trapCreak, flatSlide, popup, pigeons, shadowSwell)
     swingGrab(id, lane, on) / swingGrab(null)   dropCurtain() / raiseCurtain()
     roofHeightAt(z, lane) → deck height (number; GAP_Y in a gap)   gapAt(z, lane) → bool   surfaceAt(z, lane) → BCCourse.surface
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

  // A small course so the world always has something to draw (same format as bc-course.js)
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
    '  if (pat == 10.0) {',   // the stage floor: long boards along the run, butt joints staggered, a grain
    '    if (top < 0.5) return c * (0.62 + 0.25 * rpN(uv * vec2(0.6, 3.0)));',
    '    float bx = p.x / 0.2; float bi = floor(bx);',
    '    float bz = p.z / 2.4 + rpH(vec2(bi, 7.0));',
    '    float j = max(rpGrid(bx, 0.05), rpGrid(bz, 0.01));',
    '    c *= 0.74 + 0.38 * rpH(vec2(bi, floor(bz)));',
    '    c *= 0.85 + 0.25 * rpN(vec2(p.x * 14.0, p.z * 0.9));',
    '    return mix(c, c * 0.35, j); }',
    '  if (pat == 17.0) {',   // the grid: an iron grating, the dark below showing through
    '    vec2 g = p.xz / 0.14; float m = max(rpGrid(g.x, 0.17), rpGrid(g.y, 0.17));',
    '    c *= 0.8 + 0.3 * rpN(p.xz * 3.0);',
    '    return mix(c * 0.12, c, m); }',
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
  // BCWorld.create
  // =================================================================================================================
  function create(T, scene, opts) {
    opts = opts || {};
    var lowPower = opts.lowPower != null ? !!opts.lowPower : ((navigator.hardwareConcurrency || 4) <= 4);
    var shadows = opts.shadows != null ? !!opts.shadows : !lowPower;
    var camera = opts.camera || null;
    var renderer = opts.renderer || null;
    var C = withHelpers(opts.course || window.BCCourse || PLACEHOLDER);
    var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var AHEAD = lowPower ? 150 : 195, BEHIND = 16;
    var FOG_NEAR = 26, FOG_FAR = Math.min(AHEAD - 2, 140);
    var camFar = camera && camera.far ? camera.far : 260;
        var RUNUP = C.RUNUP || 40, END_PAD = C.END_PAD || 14, TOTAL = C.total;
    var TOWER_D = TOTAL + END_PAD;
    var LEGN = C.legs.length;

    var root = new T.Group();
    root.name = 'bc-world';   // The Backstage Chase: the theatre
    scene.add(root);
    var disposables = [];
    function keep(x) { disposables.push(x); return x; }

    // ---------------------------------------------------------------- palette (display-space for fog/sky/particles)
    var PAL = {
      fog: 0x1c1418,
      ember: 0xffa04a, gold: 0xffd682, smoke: 0x6c6070, dust: 0x8a7a6c, chips: 0x3a2a20, mote: 0xffe2a8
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
    setLin(U.uRimC.value, 0xd8a070).multiplyScalar(0.14);

    function uberMat(o) {
      o = o || {};
      var m = new T.MeshStandardMaterial({ vertexColors: true, roughness: o.roughness != null ? o.roughness : 0.84, metalness: o.metalness || 0,
        side: o.side || T.FrontSide, fog: o.fog !== false });
      m.defines = Object.assign({}, m.defines || {});
      var key = 'bc-uber';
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
      cloth: uberMat({ sway: !reduced, side: T.DoubleSide, roughness: 0.92, spec: 0.2 })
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
      mesh.name = 'bc-' + this.name;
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
    // The Backstage Chase: the old theatre of the Stage Tower. Under the stage, the wings, the fly gallery, the grid, the stage.
    var WOOD = 0x6a4a30, WOOD_D = 0x3e2a1c, IRON = 0x2c2a2e, BRASS = 0xc9a050, VELVET = 0x7a1420, CANVAS = 0xcbb48a, ROPE = 0x9a7a50;
    function geoStrip(pat) {   // one lane of floor, 2.2 m wide, top at y 0, unit thick (scaled down per instance), unit long
      var b = new Builder();
      b.box(2.2, 1, 1, { y: -0.5, c: 0xffffff, pat: pat });
      return b.geo();
    }
    function geoCurb() {   // the edge trim beside the outer lanes (both sides), unit long
      var b = new Builder();
      [-1, 1].forEach(function (s) {
        b.box(0.3, 0.32, 1, { x: s * 3.45, y: -0.12, c: 0x2a1c14, pat: 13 });
        b.box(0.06, 0.04, 1, { x: s * 3.32, y: 0.04, c: BRASS, pat: 3, glow: 0.1 });
      });
      return b.geo();
    }
    function geoRail() {   // a catwalk handrail, 4 m long, both sides
      var b = new Builder();
      [-1, 1].forEach(function (s) {
        [-1.5, 0.5].forEach(function (z) { b.box(0.06, 1.1, 0.06, { x: s * 3.55, y: 0.55, z: z, c: IRON, pat: 3 }); });
        b.box(0.07, 0.07, 4, { x: s * 3.55, y: 1.1, c: IRON, pat: 3 });
        b.box(0.04, 0.04, 4, { x: s * 3.55, y: 0.55, c: IRON, pat: 3 });
      });
      return b.geo();
    }
    function geoRamp() {   // steps: unit length along z, tilted per instance
      var b = new Builder();
      b.box(2.15, 0.12, 1, { y: -0.06, c: 0x6a4a30, pat: 2 });
      for (var i = 0; i < 7; i++) b.box(2.15, 0.05, 0.05, { y: 0.02, z: -0.45 + i * 0.15, c: 0xb08a50, pat: 3 });
      return b.geo();
    }
    function geoBox() { var b = new Builder(); b.box(1, 1, 1, { y: 0.5, c: 0xffffff, pat: 14 }); return b.geo(); }
    function geoPlainBox() { var b = new Builder(); b.box(1, 1, 1, { y: 0.5, c: 0xffffff, pat: 10 }); return b.geo(); }
    function geoJoistCeil() {   // a ceiling joist across the trap room (the stage floor's underside)
      var b = new Builder();
      b.box(15, 0.36, 0.26, { y: -0.18, c: WOOD_D, pat: 2 });
      return b.geo();
    }
    function geoPost() {   // a wooden post, floor to ceiling (unit tall, scaled), with a brace
      var b = new Builder();
      b.box(0.3, 1, 0.3, { y: 0.5, c: WOOD_D, pat: 2 });
      b.box(0.36, 0.06, 0.36, { y: 0.97, c: IRON, pat: 3 });
      return b.geo();
    }
    function geoLantern() {   // a hanging work lantern (origin at the ceiling)
      var b = new Builder();
      b.cyl(0.012, 0.012, 1.2, 4, { y: -0.6, c: IRON, pat: 3 });
      b.cone(0.2, 0.16, 8, { y: -1.25, c: IRON, pat: 3 });
      b.cyl(0.11, 0.13, 0.28, 8, { y: -1.47, c: 0xffd08a, glow: 1.8 });
      b.torus(0.13, 0.015, { y: -1.62, rx: Math.PI / 2, c: BRASS, pat: 3, seg: 12 });
      return b.geo();
    }
    function geoWheel() {   // the old stage machinery: a big wooden wheel on an axle, on the wall (faces ±x)
      var b = new Builder();
      b.torus(1.4, 0.1, { ry: Math.PI / 2, c: WOOD, pat: 2, seg: 28 });
      for (var k = 0; k < 6; k++) b.box(0.08, 2.8, 0.1, { rx: k * Math.PI / 6, c: WOOD_D, pat: 2 });
      b.cyl(0.18, 0.18, 0.5, 10, { rz: Math.PI / 2, c: IRON, pat: 3 });
      b.cyl(0.32, 0.32, 0.6, 12, { x: 0.2, rz: Math.PI / 2, c: 0x4a3a2a, pat: 9 });
      return b.geo();
    }
    function geoFlatSide() {   // a painted flat leaning in the wings: 3 m wide, 5 m tall, a timber frame behind
      var b = new Builder();
      b.box(3, 5, 0.06, { y: 2.5, c: 0xffffff, pat: 5 });
      b.box(3.06, 0.1, 0.1, { y: 0.05, z: -0.06, c: WOOD_D, pat: 2 });
      b.box(3.06, 0.1, 0.1, { y: 4.95, z: -0.06, c: WOOD_D, pat: 2 });
      b.box(0.1, 1.8, 0.1, { x: 0.9, y: 0.9, z: -0.7, rx: 0.5, c: WOOD_D, pat: 2 });
      return b.geo();
    }
    function geoRopes() {   // six purchase lines hanging from far above (unit tall, scaled), 0.4 m apart along z
      var b = new Builder();
      for (var i = 0; i < 6; i++) b.cyl(0.02, 0.02, 1, 4, { y: 0.5, z: -1 + i * 0.4, c: ROPE, pat: 7 });
      return b.geo();
    }
    function geoLeg() {   // a curtain leg: 2.4 m wide, 8 m tall, pinned at y = 0 (the cloth shader sways it)
      var b = new Builder();
      b.add(new T.PlaneGeometry(2.4, 8, 6, 8).translate(0, -4, 0), { c: 0xffffff, pat: 7 });
      return b.geo();
    }
    function geoBorder() {   // a border (valance) across the top of the stage: 13 m wide, 1.6 m deep, pinned at y = 0
      var b = new Builder();
      b.add(new T.PlaneGeometry(13, 1.6, 12, 3).translate(0, -0.8, 0), { c: 0xffffff, pat: 7 });
      b.box(13.2, 0.08, 0.08, { c: IRON, pat: 3 });
      return b.geo();
    }
    function geoArbor() {   // a counterweight arbor on the fly rail: two rails, a stack of iron bricks, its rope going up
      var b = new Builder();
      [-0.25, 0.25].forEach(function (z) { b.box(0.06, 12, 0.06, { y: 0, z: z, c: IRON, pat: 3 }); });
      for (var i = 0; i < 9; i++) b.box(0.32, 0.12, 0.44, { y: -1.2 + i * 0.14, c: i % 2 ? 0x34302e : 0x403a36, pat: 3 });
      b.cyl(0.015, 0.015, 6, 4, { y: 2.8, c: ROPE, pat: 7 });
      b.box(0.5, 0.08, 0.6, { y: 5.6, c: IRON, pat: 3 });
      return b.geo();
    }
    function geoDrop() {   // a scenery drop seen across the fly space: a painted cloth 10 m wide on its pipe
      var b = new Builder();
      b.add(new T.PlaneGeometry(10, 6, 8, 4).translate(0, -3, 0), { ry: Math.PI / 2, c: 0xffffff, pat: 5 });
      b.cyl(0.05, 0.05, 10.4, 6, { rx: Math.PI / 2, c: IRON, pat: 3 });
      return b.geo();
    }
    function geoTruss() {   // a roof truss above the grid, 18 m across
      var b = new Builder();
      b.box(18, 0.22, 0.22, { c: IRON, pat: 3 });
      [-1, 1].forEach(function (s) { b.box(9.4, 0.18, 0.18, { x: s * 4.5, y: 1.5, rz: -s * 0.33, c: IRON, pat: 3 }); });
      for (var k = -3; k <= 3; k++) b.box(0.1, 3 - Math.abs(k) * 0.95, 0.1, { x: k * 2.2, y: (3 - Math.abs(k) * 0.95) / 2, c: IRON, pat: 3 });
      return b.geo();
    }
    function geoHeadBlock() {   // a pulley on the grid's edge, its lines running down (faces ±x)
      var b = new Builder();
      b.torus(0.42, 0.07, { ry: Math.PI / 2, y: 0.5, c: 0x5a5048, pat: 3, seg: 18 });
      b.box(0.2, 0.9, 0.12, { y: 0.45, z: 0.3, c: IRON, pat: 3 });
      b.box(0.2, 0.9, 0.12, { y: 0.45, z: -0.3, c: IRON, pat: 3 });
      b.cyl(0.015, 0.015, 12, 4, { y: -5.5, z: 0.3, c: ROPE, pat: 7 });
      b.cyl(0.015, 0.015, 12, 4, { y: -5.5, z: -0.3, c: ROPE, pat: 7 });
      return b.geo();
    }
    function geoProscenium() {   // the gilded arch at the front of the stage (13 m wide)
      var b = new Builder(), G0 = 0xc9a050;
      [-1, 1].forEach(function (s) {
        b.box(1.2, 10.5, 1.0, { x: s * 6.6, y: 4.0, c: 0x5a1018, pat: 5 });
        b.cyl(0.34, 0.4, 9.6, 14, { x: s * 6.0, y: 3.8, c: G0, pat: 3, glow: 0.12 });
        b.box(1.0, 0.5, 1.0, { x: s * 6.0, y: -0.75, c: G0, pat: 3 });
        b.box(1.0, 0.4, 1.0, { x: s * 6.0, y: 8.8, c: G0, pat: 3 });
      });
      b.box(14.4, 1.6, 1.0, { y: 9.8, c: 0x5a1018, pat: 5 });
      b.box(13.0, 0.3, 1.1, { y: 9.0, c: G0, pat: 3, glow: 0.15 });
      b.box(13.0, 0.3, 1.1, { y: 10.6, c: G0, pat: 3, glow: 0.15 });
      b.cyl(0.9, 0.9, 0.2, 24, { y: 9.8, z: 0.55, rx: Math.PI / 2, c: G0, pat: 3, glow: 0.3 });
      b.cyl(0.55, 0.55, 0.06, 24, { y: 9.8, z: 0.67, rx: Math.PI / 2, c: 0x1a0c0a });
      b.cyl(0.55, 0.55, 0.08, 24, { y: 9.8, z: 0.69, rx: Math.PI / 2, t0: 0, tl: Math.PI, c: 0xf0d080, pat: 3, glow: 0.5 });   // ◐ on the keystone
      return b.geo();
    }
    function geoFootlight() {   // one hooded footlight (faces -z, toward the stage)
      var b = new Builder();
      b.box(0.5, 0.22, 0.3, { y: 0.11, c: BRASS, pat: 3 });
      b.box(0.42, 0.12, 0.04, { y: 0.14, z: -0.16, c: 0xffe0a0, glow: 2.2 });
      return b.geo();
    }
    function geoSeats() {   // a row of seats in the house, 12 m wide
      var b = new Builder();
      b.box(12, 0.5, 0.6, { y: 0.25, c: 0x6a1420, pat: 7 });
      b.box(12, 0.9, 0.14, { y: 0.75, z: 0.3, c: 0x5a1018, pat: 7 });
      b.box(12, 0.06, 0.16, { y: 1.22, z: 0.3, c: BRASS, pat: 3 });
      return b.geo();
    }
    function geoBalcony() {   // a balcony front in the house, 6 m long (along z), faces ±x
      var b = new Builder();
      b.box(0.5, 1.2, 6, { y: 0.6, c: 0x5a1018, pat: 5 });
      b.box(0.56, 0.12, 6.1, { y: 1.24, c: BRASS, pat: 3, glow: 0.12 });
      b.box(0.56, 0.12, 6.1, { y: 0.06, c: BRASS, pat: 3 });
      return b.geo();
    }
    function geoVenetian() {   // a Venetian lamp: a brass cage of coloured glass (white here: the instance colour tints it)
      var b = new Builder();
      b.cyl(0.012, 0.012, 1.2, 4, { y: -0.6, c: BRASS, pat: 3 });
      b.cone(0.34, 0.3, 6, { y: -1.35, c: BRASS, pat: 3 });
      b.cyl(0.26, 0.2, 0.55, 6, { y: -1.75, c: 0xffffff, glow: 1.6 });
      for (var k = 0; k < 6; k++) { var a = k * Math.PI / 3; b.box(0.025, 0.6, 0.025, { x: Math.cos(a) * 0.25, y: -1.75, z: Math.sin(a) * 0.25, c: BRASS, pat: 3 }); }
      b.cone(0.2, 0.22, 6, { y: -2.12, rx: Math.PI, c: BRASS, pat: 3 });
      return b.geo();
    }
    function geoHookRail() {   // the rail of seven hooks across the stage (13 m), hooks every 1.5 m
      var b = new Builder();
      b.cyl(0.06, 0.06, 13, 8, { rz: Math.PI / 2, c: IRON, pat: 3 });
      for (var k = 0; k < 7; k++) b.torus(0.08, 0.018, { x: -4.5 + k * 1.5, y: -0.12, c: BRASS, pat: 3, seg: 10 });
      [-1, 1].forEach(function (s) { b.cyl(0.03, 0.03, 4, 4, { x: s * 6.4, y: 2, c: IRON, pat: 3 }); });
      return b.geo();
    }
    function geoCrate() {
      var b = new Builder();
      b.box(1.0, 0.86, 0.96, { x: -0.22, y: 0.43, c: 0x8c6238, pat: 2 });
      [[-0.71, -0.47], [0.27, -0.47], [-0.71, 0.47], [0.27, 0.47]].forEach(function (q) { b.box(0.08, 0.88, 0.08, { x: q[0], y: 0.44, z: q[1], c: 0x4a3220, pat: 2 }); });
      [0.04, 0.84].forEach(function (y) { b.box(1.04, 0.07, 1.0, { x: -0.22, y: y, c: 0x4a3220, pat: 2 }); });
      b.box(0.08, 1.2, 0.02, { x: -0.22, y: 0.43, z: 0.485, rz: 0.82, c: 0x4a3220, pat: 2 });
      b.box(0.5, 0.48, 0.56, { x: 0.5, y: 0.24, ry: 0.25, c: 0x9e744a, pat: 2 });
      return b.geo();
    }
    function geoBarrel() {   // a stage drum rolling at her: axis along x, centred at the origin
      var b = new Builder(), pts = [];
      for (var i = 0; i <= 8; i++) { var y = -0.62 + i * 0.155, u = y / 0.62; pts.push([0.44 - 0.04 * u * u, y]); }
      b.lathe(pts, 18, { rz: Math.PI / 2, c: 0x8a1c24, pat: 0 });
      [-0.56, 0.56].forEach(function (x) { b.torus(0.45, 0.04, { x: x, ry: Math.PI / 2, c: BRASS, pat: 3, seg: 18 }); });
      for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4; b.box(1.1, 0.03, 0.03, { y: Math.cos(a) * 0.43, z: Math.sin(a) * 0.43, rx: a, rz: 0.5, c: 0xe8d8b0, pat: 0 }); }
      [-1, 1].forEach(function (s) { b.cyl(0.42, 0.42, 0.02, 16, { x: s * 0.62, rz: Math.PI / 2, c: 0xe8dcc0, pat: 0 }); });
      return b.geo();
    }
    // obstacles (unit sized to their course boxes; local origin on the deck at the lane centre)
    function geoWeight() {   // a counterweight stack on its arbor: 1.7 wide, 3 tall
      var b = new Builder();
      for (var i = 0; i < 14; i++) b.box(1.4, 0.19, 0.9, { y: 0.1 + i * 0.205, c: i % 2 ? 0x3a3634 : 0x46403c, pat: 3 });
      [-1, 1].forEach(function (s) { b.box(0.1, 3.4, 0.1, { x: s * 0.78, y: 1.7, c: IRON, pat: 3 }); b.cyl(0.02, 0.02, 5, 4, { x: s * 0.5, y: 5.5, c: ROPE, pat: 7 }); });
      b.box(1.7, 0.14, 1.0, { y: 3.0, c: IRON, pat: 3 });
      return b.geo();
    }
    function geoSandbags() {   // a pile of sandbags: 1.6 wide, 0.8 tall
      var b = new Builder();
      [[-0.45, 0.17, 0.1], [0.05, 0.17, -0.12], [0.5, 0.17, 0.08], [-0.2, 0.44, 0.0], [0.3, 0.44, -0.02], [0.05, 0.62, 0.0]].forEach(function (q, i) {
        b.sphere(0.32, { x: q[0], y: q[1], z: q[2], sx: 1.15, sy: 0.55, sz: 0.85, c: i % 2 ? 0xa89068 : 0x9a8058, pat: 7 });
      });
      return b.geo();
    }
    function geoJoist() {   // a low joist across the lane (bottom at 1.1, top 2.4) on two iron hangers
      var b = new Builder();
      b.box(1.95, 1.3, 0.45, { y: 1.75, c: WOOD_D, pat: 2 });
      b.box(2.0, 0.08, 0.5, { y: 1.12, c: IRON, pat: 3 });
      [-1, 1].forEach(function (s) { b.box(0.06, 2.2, 0.06, { x: s * 0.8, y: 3.5, c: IRON, pat: 3 }); });
      return b.geo();
    }
    function geoRack() {   // a costume rack: 1.9 wide, 3 tall, coats and gowns on it
      var b = new Builder(), cols = [0x7a1c26, 0x2e4e7a, 0xc89436, 0x3a5a3a, 0xe8dcc0, 0x5a2a5a];
      [-1, 1].forEach(function (s) { b.box(0.08, 3, 0.08, { x: s * 0.9, y: 1.5, c: IRON, pat: 3 }); b.box(0.2, 0.06, 0.9, { x: s * 0.84, y: 0.05, c: IRON, pat: 3 }); });   // feet inside the 1.9 m hitbox
      b.cyl(0.03, 0.03, 1.9, 6, { y: 2.85, rz: Math.PI / 2, c: BRASS, pat: 3 });
      for (var i = 0; i < 6; i++) b.box(0.26, 2.3, 0.7, { x: -0.68 + i * 0.27, y: 1.65, ry: (i % 2 ? 0.2 : -0.15), c: cols[i], pat: 7 });
      return b.geo();
    }
    function geoCoil() {   // coils of heavy rope: 1.5 wide, 0.7 tall
      var b = new Builder();
      for (var i = 0; i < 5; i++) b.torus(0.55 - (i % 2) * 0.04, 0.09, { y: 0.09 + i * 0.13, rx: Math.PI / 2, c: i % 2 ? 0xa88a5a : ROPE, pat: 7, seg: 22 });
      b.torus(0.3, 0.08, { x: 0.45, y: 0.42, rx: 1.0, c: ROPE, pat: 7, seg: 16 });   // the loose loop stays under the 0.7 m top
      return b.geo();
    }
    function geoDrape() {   // a hanging drape across the lane: bottom 1.1 above the deck, top 2.6, on a pipe
      var b = new Builder();
      b.add(new T.PlaneGeometry(1.95, 1.5, 4, 3).translate(0, -0.75, 0), { y: 2.6, c: 0xffffff, pat: 7 });
      b.cyl(0.04, 0.04, 2.1, 6, { y: 2.62, rz: Math.PI / 2, c: IRON, pat: 3 });
      [-1, 1].forEach(function (s) { b.cyl(0.012, 0.012, 3, 4, { x: s * 0.9, y: 4.1, c: ROPE, pat: 7 }); });
      return b.geo();
    }
    function geoSwingBag() {   // a sandbag on a 4.5 m rope; origin at the pivot, the bag hangs down (centre at -4.5)
      var b = new Builder();
      b.cyl(0.02, 0.02, 4.2, 4, { y: -2.1, c: ROPE, pat: 7 });
      b.sphere(0.5, { y: -4.5, sx: 0.95, sy: 1.25, sz: 0.65, c: 0xa08860, pat: 7 });
      b.torus(0.18, 0.04, { y: -3.92, rx: Math.PI / 2, c: ROPE, pat: 7, seg: 10 });
      return b.geo();
    }
    function geoHangBag() {   // a cluster of sandbags hanging on a line: 1.2 wide, rel 0.3 to 2.1
      var b = new Builder();
      b.cyl(0.02, 0.02, 3, 4, { y: 3.6, c: ROPE, pat: 7 });
      [[0, 1.75], [-0.28, 1.15], [0.28, 1.15], [0, 0.6]].forEach(function (q) { b.sphere(0.42, { x: q[0], y: q[1], sx: 0.8, sy: 1.0, sz: 0.6, c: 0xa08860, pat: 7 }); });
      return b.geo();
    }
    function geoBatten() {   // a pipe batten with three lamps hanging under it: rel 1.1 to 2.4
      var b = new Builder();
      b.cyl(0.06, 0.06, 2.0, 8, { y: 2.35, rz: Math.PI / 2, c: IRON, pat: 3 });
      [-0.6, 0, 0.6].forEach(function (x) {
        b.cyl(0.18, 0.16, 0.5, 10, { x: x, y: 1.42, rx: 0.4, c: 0x2a2626, pat: 3 });   // the lamps hang down to the 1.1 m hitbox bottom
        b.cyl(0.15, 0.15, 0.04, 10, { x: x, y: 1.19, z: 0.1, rx: 0.4, c: 0xfff0c0, glow: 1.6 });
        b.box(0.04, 0.72, 0.04, { x: x, y: 1.95, c: IRON, pat: 3 });
      });
      [-1, 1].forEach(function (s) { b.cyl(0.012, 0.012, 4, 4, { x: s * 0.95, y: 4.3, c: ROPE, pat: 7 }); });
      return b.geo();
    }
    function geoGirder() {   // a loose steel girder lying across the grid: 0.8 tall
      var b = new Builder();
      b.box(1.95, 0.1, 0.5, { y: 0.05, c: 0x4a4648, pat: 3 });
      b.box(1.95, 0.6, 0.08, { y: 0.4, c: 0x4a4648, pat: 3 });
      b.box(1.95, 0.1, 0.5, { y: 0.75, c: 0x4a4648, pat: 3 });
      for (var k = -2; k <= 2; k++) b.cyl(0.035, 0.035, 0.1, 6, { x: k * 0.4, y: 0.82, c: 0x6a6260, pat: 3 });
      return b.geo();
    }
    function geoPulley() {   // a loft block in its frame: 1.6 wide, 3 tall
      var b = new Builder();
      b.torus(0.9, 0.16, { y: 1.6, c: 0x5a5048, pat: 3, seg: 26 });
      for (var k = 0; k < 4; k++) b.box(0.08, 1.7, 0.06, { y: 1.6, rz: k * Math.PI / 4, c: IRON, pat: 3 });
      [-1, 1].forEach(function (s) { b.box(0.12, 3.0, 0.5, { x: s * 0.72, y: 1.5, c: IRON, pat: 3 }); });
      b.box(1.6, 0.18, 0.6, { y: 0.09, c: IRON, pat: 3 });
      b.cyl(0.02, 0.02, 6, 4, { x: 0.85, y: 4.0, c: ROPE, pat: 7 });
      return b.geo();
    }
    function geoCables() {   // a bundle of cables hanging down to 1.1 above the deck
      var b = new Builder();
      for (var i = 0; i < 9; i++) b.cyl(0.025, 0.025, 4.6 - (i % 3) * 0.3, 4, { x: -0.85 + i * 0.21, y: 3.4 + (i % 3) * 0.15, c: i % 2 ? 0x1a1818 : ROPE, pat: 7 });
      b.box(1.95, 0.2, 0.2, { y: 2.45, c: IRON, pat: 3 });
      return b.geo();
    }
    function geoLampstand() {   // a tall stage lamp on a tripod: 1.4 wide, 3 tall
      var b = new Builder();
      for (var k = 0; k < 3; k++) { var a = k * Math.PI * 2 / 3; b.box(0.05, 1.5, 0.05, { x: Math.cos(a) * 0.4, y: 0.7, z: Math.sin(a) * 0.4, rx: Math.sin(a) * 0.5, rz: -Math.cos(a) * 0.5, c: IRON, pat: 3 }); }
      b.cyl(0.04, 0.04, 2.0, 6, { y: 2.0, c: IRON, pat: 3 });
      b.cyl(0.36, 0.3, 0.7, 12, { y: 2.8, rx: -0.3, c: 0x2a2626, pat: 3 });
      b.cyl(0.3, 0.3, 0.04, 12, { y: 2.68, z: 0.36, rx: Math.PI / 2 - 0.3, c: 0xfff0c0, glow: 2.0 });
      return b.geo();
    }
    function geoTrunk() {   // a costume trunk with brass corners: 1.6 wide, 0.9 tall
      var b = new Builder();
      b.box(1.5, 0.62, 0.95, { y: 0.31, c: 0x5a2a1a, pat: 2 });
      b.cyl(0.475, 0.475, 1.5, 12, { y: 0.62, rz: Math.PI / 2, sx: 0.58, t0: 0, tl: Math.PI, c: 0x6a3420, pat: 2 });   // a low lid: 0.9 m in all, like its hitbox
      [-0.55, 0.55].forEach(function (x) { b.box(0.08, 0.84, 1.0, { x: x, y: 0.42, c: BRASS, pat: 3 }); });
      b.box(0.2, 0.2, 0.06, { y: 0.5, z: 0.5, c: BRASS, pat: 3, glow: 0.2 });
      return b.geo();
    }
    function geoBorderLow() {   // a short velvet border hanging into the lane: bottom 1.1, top 2.6
      var b = new Builder();
      b.add(new T.PlaneGeometry(1.95, 1.5, 4, 3).translate(0, -0.75, 0), { y: 2.6, c: VELVET, pat: 7 });
      b.box(1.95, 0.08, 0.04, { y: 1.13, z: 0.01, c: BRASS, pat: 3, glow: 0.2 });
      b.cyl(0.04, 0.04, 2.1, 6, { y: 2.62, rz: Math.PI / 2, c: IRON, pat: 3 });
      return b.geo();
    }
    function geoPopup() {   // a stage lift: a square platform that rises out of the floor (unit high, scaled)
      var b = new Builder();
      b.box(1.8, 1, 1.2, { y: 0.5, c: 0x7a5a38, pat: 10 });
      b.box(1.86, 0.06, 1.26, { y: 0.99, c: BRASS, pat: 3, glow: 0.15 });
      return b.geo();
    }
    function geoFlat() {   // a flat on castors, sliding across: 2 wide, 3.2 tall, painted with a tower and a moon
      var b = new Builder();
      b.box(2.0, 3.2, 0.14, { y: 1.7, c: 0xd8c49a, pat: 5 });
      b.box(0.5, 2.0, 0.02, { x: -0.3, y: 1.6, z: 0.08, c: 0x5a4a6a });
      b.prism([-0.32, 0, 0.32, 0, 0, 0.5], { x: -0.3, y: 2.6, z: 0.08, sz: 0.02, c: 0x4a3a5a });
      b.cyl(0.28, 0.28, 0.02, 18, { x: 0.45, y: 2.6, z: 0.09, rx: Math.PI / 2, c: 0xf0e0b0, glow: 0.3 });
      b.box(2.1, 0.12, 0.3, { y: 0.15, c: WOOD_D, pat: 2 });
      [-0.8, 0.8].forEach(function (x) { b.cyl(0.08, 0.08, 0.1, 8, { x: x, y: 0.08, rz: Math.PI / 2, c: IRON, pat: 3 }); });
      return b.geo();
    }
    function geoFlap() {   // one trapdoor leaf: 1.1 wide (hinged at x = 0, opening toward +x), unit long along z
      var b = new Builder();
      b.box(1.08, 0.08, 1, { x: 0.54, y: -0.04, c: 0x5a3e28, pat: 2 });
      b.box(0.9, 0.02, 0.05, { x: 0.54, y: 0.005, c: IRON, pat: 3 });
      return b.geo();
    }
    function geoPigeon() {   // a grey pigeon, about 0.3 m
      var b = new Builder();
      b.sphere(0.12, { sx: 0.9, sy: 0.85, sz: 1.5, c: 0x8a8a92 });
      b.sphere(0.07, { y: 0.1, z: -0.16, c: 0x7a7a88 });
      b.cone(0.02, 0.06, 4, { y: 0.09, z: -0.24, rx: -Math.PI / 2, c: 0x3a2a1a });
      [-1, 1].forEach(function (s) { b.box(0.22, 0.02, 0.14, { x: s * 0.15, y: 0.04, rz: s * 0.25, c: 0x9a9aa6 }); });
      b.box(0.08, 0.02, 0.14, { y: 0.02, z: 0.2, c: 0x6a6a74 });
      return b.geo();
    }
    function geoCoin() {   // a brass token stamped with the Order's half-lit disc
      var b = new Builder();
      b.cyl(0.3, 0.3, 0.07, 22, { rx: Math.PI / 2, c: 0xd6a443, pat: 3, glow: 0.42 });
      b.torus(0.29, 0.03, { c: 0xf2cc72, pat: 3, glow: 0.6, seg: 22 });
      [1, -1].forEach(function (s) {
        b.cyl(0.19, 0.19, 0.012, 20, { z: s * 0.036, rx: Math.PI / 2, c: 0x2c1a0c, glow: 0.0 });
        b.cyl(0.18, 0.18, 0.016, 20, { z: s * 0.04, rx: Math.PI / 2, t0: 0, tl: Math.PI, c: 0xffe08a, glow: 0.7, pat: 3 });
      });
      return b.geo();
    }
    function geoGatePosts() {   // the leg-finish line: two ladders and a line of bunting across, above the chase camera
      var b = new Builder();
      [-1, 1].forEach(function (s) {
        [-0.25, 0.25].forEach(function (z) { b.box(0.08, 6.2, 0.08, { x: s * 3.86, y: 3.1, z: z, c: WOOD_D, pat: 2 }); });
        for (var k = 0; k < 12; k++) b.box(0.06, 0.06, 0.5, { x: s * 3.86, y: 0.4 + k * 0.5, c: WOOD, pat: 2 });
        b.box(0.2, 0.26, 0.2, { x: s * 3.86, y: 5.6, z: 0.36, c: 0xffa850, glow: 0.8 });
      });
      b.cyl(0.03, 0.03, 7.8, 5, { y: 5.9, rz: Math.PI / 2, c: IRON, pat: 3 });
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
      deck: new Pool('deck', geoStrip(10), M.city, { receive: true, colors: true }),
      grate: new Pool('grate', geoStrip(17), M.metal, { receive: true }),
      curb: new Pool('curb', geoCurb(), M.city, {}),
      rail: new Pool('rail', geoRail(), M.metal, {}),
      ramp: new Pool('ramp', geoRamp(), M.city, { cast: true }),
      wall: new Pool('wall', geoBox(), M.city, { colors: true }),
      slab: new Pool('slab', geoPlainBox(), M.city, { colors: true }),
      joistCeil: new Pool('joistCeil', geoJoistCeil(), M.city, {}),
      post: new Pool('post', geoPost(), M.city, { cast: true }),
      lantern: new Pool('lantern', geoLantern(), M.metal, {}),
      wheel: new Pool('wheel', geoWheel(), M.city, {}),
      flatSide: new Pool('flatSide', geoFlatSide(), M.city, { colors: true }),
      ropes: new Pool('ropes', geoRopes(), M.city, {}),
      leg: new Pool('leg', geoLeg(), M.cloth, { receive: false, colors: true }),
      border: new Pool('border', geoBorder(), M.cloth, { receive: false, colors: true }),
      arbor: new Pool('arbor', geoArbor(), M.metal, {}),
      drop: new Pool('drop', geoDrop(), M.cloth, { receive: false, colors: true }),
      truss: new Pool('truss', geoTruss(), M.metal, {}),
      headBlock: new Pool('headBlock', geoHeadBlock(), M.metal, {}),
      seats: new Pool('seats', geoSeats(), M.cloth, { receive: false }),
      balcony: new Pool('balcony', geoBalcony(), M.city, {}),
      proscenium: new Pool('proscenium', geoProscenium(), M.metal, {}),
      footlight: new Pool('footlight', geoFootlight(), M.metal, {}),
      venetian: new Pool('venetian', geoVenetian(), M.metal, { colors: true }),
      hookRail: new Pool('hookRail', geoHookRail(), M.metal, {}),
      crate: new Pool('crate', geoCrate(), M.city, { cast: true }),
      weight: new Pool('weight', geoWeight(), M.metal, { cast: true }),
      sandbags: new Pool('sandbags', geoSandbags(), M.city, { cast: true }),
      joist: new Pool('joist', geoJoist(), M.city, { cast: true }),
      rack: new Pool('rack', geoRack(), M.city, { cast: true }),
      coil: new Pool('coil', geoCoil(), M.city, { cast: true }),
      drape: new Pool('drape', geoDrape(), M.cloth, { cast: true, receive: false, colors: true }),
      hangbag: new Pool('hangbag', geoHangBag(), M.city, { cast: true }),
      batten: new Pool('batten', geoBatten(), M.metal, { cast: true }),
      girder: new Pool('girder', geoGirder(), M.metal, { cast: true }),
      pulley: new Pool('pulley', geoPulley(), M.metal, { cast: true }),
      cables: new Pool('cables', geoCables(), M.city, { cast: true }),
      lampstand: new Pool('lampstand', geoLampstand(), M.metal, { cast: true }),
      trunk: new Pool('trunk', geoTrunk(), M.city, { cast: true }),
      borderLow: new Pool('borderLow', geoBorderLow(), M.cloth, { cast: true, receive: false }),
      gatePost: new Pool('gatePost', geoGatePosts(), M.city, { cast: true }),
      gateRibbon: new Pool('gateRibbon', geoGateRibbons(), M.cloth, { receive: false }),
      glow: new Pool('glow', glowGeo, billboardMat(glowTex, 1, 0), { colors: true, display: true, receive: false, renderOrder: 5 }),
      flame: new Pool('flame', flameGeo, billboardMat(flameTex, 1.6, 1), { colors: true, display: true, receive: false, renderOrder: 6 })
    };

    // ---------------------------------------------------------------- the course → floors, gaps, edges
    var legsOut = [];
    for (var li = 0; li < LEGN; li++) {
      legsOut.push({ index: li, name: C.legs[li].name, look: C.legs[li].look, D0: C.legStart(li), D1: C.legEnd(li), length: C.legs[li].length, speed: C.legs[li].speed,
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
    var APRON_D = TOTAL + END_PAD + 1.5;   // the front edge of the stage (the footlights stand just inside it)
    roofs.push({ D0: TOTAL, D1: APRON_D, h: lastH, leg: LEGN - 1, kind: 'ledge' });
    roofs.sort(function (a, b) { return a.D0 - b.D0; });
    var merged = [];
    roofs.forEach(function (r) {
      var p = merged[merged.length - 1];
      if (p && Math.abs(p.D1 - r.D0) < 0.05 && Math.abs(p.h - r.h) < 0.01 && p.leg === r.leg) { p.D1 = Math.max(p.D1, r.D1); }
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
    function lookOf(i) { return (C.legs[i] && C.legs[i].look) || 'stage'; }

    var R = rng(2026);
    var smokeEm = [];   // dust motes in the light: {D, x, y, rate, big}
    var emberEm = [];   // lantern sparks: {D, x, y}
    var cues = [];      // {D, name, done}: sounds the world asks CORE to play as she passes (trapdoors, flats, lifts, pigeons)

    // the floors: one strip per lane, cut where a trapdoor or a missing catwalk board leaves a hole
    var voids = C.voidList ? C.voidList() : [];
    var DECK_COL = { trap: 0x6a4c34, wings: 0x7a5636, gallery: 0x5a4430, grid: 0x6a6870, stage: 0x80583a };
    var FLOOR_Y = { trap: null, wings: 0, gallery: null, grid: null, stage: 0 };
    roofs.forEach(function (r) {
      var look = lookOf(r.leg), grid = look === 'grid';
      for (var l = 0; l < 3; l++) {
        var cuts = voids.filter(function (v) { return v.lanes.indexOf(l) >= 0 && v.D1 > r.D0 && v.D0 < r.D1; }).sort(function (a, b) { return a.D0 - b.D0; });
        var a = r.D0;
        cuts.concat([{ D0: r.D1, D1: r.D1 }]).forEach(function (v) {
          var b0 = Math.min(v.D0, r.D1);
          if (b0 - a > 0.05) {
            var th = FLOOR_Y[look] != null ? Math.max(0.3, r.h - FLOOR_Y[look] + 0.3) : (look === 'trap' ? 0.6 : 0.3);
            var it = grid ? P.grate.add(LANES[l], r.h, -(a + b0) / 2, 0, 1, 0.3, b0 - a) : P.deck.add(LANES[l], r.h, -(a + b0) / 2, 0, 1, th, b0 - a, DECK_COL[look]);
            (grid ? P.grate : P.deck).addSpan(it, a, b0);
          }
          a = Math.max(a, v.D1);
        });
      }
      var itc = P.curb.add(0, r.h, -(r.D0 + r.D1) / 2, 0, 1, 1, r.D1 - r.D0);
      P.curb.addSpan(itc, r.D0, r.D1);
      if (look === 'gallery' || look === 'grid') for (var d = r.D0 + 2; d < r.D1 - 2; d += 4) P.rail.add(0, r.h, -d, 0, 1);
    });
    // under every hole: a dark pit with a faint lamp at the bottom (trap room, wings, stage); the fly space shows the stage far below
    voids.forEach(function (v) {
      var look = lookOf(v.leg);
      if (look === 'gallery' || look === 'grid') return;
      v.lanes.forEach(function (l) {
        P.slab.add(LANES[l], v.h - 2.8, -(v.D0 + v.D1) / 2, 0, 2.2, 0.1, v.D1 - v.D0, 0x0a0706);
        P.glow.add(LANES[l], v.h - 2.2, -(v.D0 + v.D1) / 2, 0, 2.2, 2.2, 2.2, 0x6a2a10);
      });
      if (v.trap) cues.push({ D: v.D0 - 26, name: 'trapCreak', done: false });
    });
    // steps between floor heights (from the course's own surface)
    C.legs.forEach(function (leg, i) {
      var s = C.legStart(i);
      (leg.ramps || []).forEach(function (rp) {
        var len = rp.len || C.RAMP_LEN || 6, D1 = s + rp.z, D0 = D1 - len;
        var a = C.surface(D0 + 0.02, rp.lane).h, b = C.surface(D1 - 0.02, rp.lane).h;
        if (a == null || b == null) return;
        var ang = Math.atan2(b - a, len), sl = Math.sqrt(len * len + (b - a) * (b - a));
        var it = P.ramp.add(LANES[rp.lane], (a + b) / 2, -(D0 + D1) / 2, 0, 1, 1, sl + 0.1, null, ang);
        P.ramp.addSpan(it, D0, D1);
        if (lookOf(i) === 'wings' || lookOf(i) === 'trap') { var its = P.slab.add(LANES[rp.lane], 0, -(D0 + D1) / 2, 0, 2.2, Math.max(0.05, Math.min(a, b)), len, 0x3a2818); P.slab.addSpan(its, D0, D1); }
      });
    });

    // ---------------------------------------------------------------- the rooms of the theatre, leg by leg
    var BRICK = [0x6a4434, 0x5e3c30, 0x704a38, 0x584038];
    var FLAT_COLS = [0x6a8aa8, 0x4a6a4a, 0xc89a50, 0x8a3a3a, 0xb8a888, 0x5a4a7a];
    var DROP_COLS = [0x4a6a8a, 0x8a6a4a, 0x3a5a4a, 0x7a5a7a];
    function wallRun(D0, D1, x, y0, hgt, step) {
      for (var d = D0; d < D1; d += step) {
        var w = Math.min(step, D1 - d), it = P.wall.add(x, y0, -(d + w / 2), 0, 1.2, hgt, w + 0.05, BRICK[Math.floor(R() * BRICK.length)]);
        P.wall.addSpan(it, d, d + w);
      }
    }
    for (li = 0; li < LEGN; li++) {
      var look = lookOf(li), L0 = li === 0 ? -RUNUP - 30 : C.legStart(li) - (C.LANDING || 20), L1 = li === LEGN - 1 ? APRON_D : C.legEnd(li);
      var hL = baseH(Math.max(0, L0 + 25)), d;
      if (look === 'trap') {
        // under the stage: brick walls, a plank ceiling on joists (the stage floor), posts, hanging lanterns, old machinery
        var ceil = hL + 4.4;
        wallRun(L0, L1, -7.4, hL - 3, 8, 12); wallRun(L0, L1, 7.4, hL - 3, 8, 12);
        for (d = L0; d < L1; d += 12) { var ic = P.slab.add(0, ceil, -(d + 6), 0, 15, 0.3, 12.05, 0x4a3424); P.slab.addSpan(ic, d, d + 12); }
        for (d = L0 + 1; d < L1; d += 2.6) P.joistCeil.add(0, ceil, -d, 0, 1);
        for (d = L0 + 4; d < L1; d += 9) [-1, 1].forEach(function (s) { P.post.add(s * 4.5, hL - 0.6, -d, 0, 1, 5.0, 1); });
        for (d = L0 + 8; d < L1; d += 14) {
          var lx = (Math.floor(d / 14) % 2 ? -1 : 1) * 4.0;
          P.lantern.add(lx, ceil, -d, 0, 1);
          P.glow.add(lx, ceil - 1.47, -d, 0, 3.4, 3.4, 3.4, 0xffa040);
          emberEm.push({ D: d, x: lx, y: ceil - 1.3 });
        }
        for (d = L0 + 30; d < L1; d += 38) P.wheel.add((R() < 0.5 ? -1 : 1) * 6.6, hL + 2.0, -d, 0, 1);
      } else if (look === 'wings') {
        // the wings: painted flats leaning in rows, curtain legs, the pin rail's ropes, work lights
        wallRun(L0, L1, -11, -2, 18, 14); wallRun(L0, L1, 11, -2, 18, 14);
        for (d = L0 + 3; d < L1; d += 7) {
          var sd = Math.floor(d / 7) % 2 ? -1 : 1, hb = baseH(d);
          P.flatSide.add(sd * (5.6 + R() * 1.6), 0, -d, sd * (0.15 + R() * 0.25), 1, 1, 1, FLAT_COLS[Math.floor(R() * FLAT_COLS.length)]);
        }
        for (d = L0 + 6; d < L1; d += 15) [-1, 1].forEach(function (s) { P.leg.add(s * 4.3, baseH(d) + 8.3, -d, 0, 1, 1, 1, 0x141014); });
        for (d = L0 + 2; d < L1; d += 6) [-1, 1].forEach(function (s) { P.ropes.add(s * 4.9, baseH(d), -d, 0, 1, 16, 1); });
        for (d = L0 + 10; d < L1; d += 20) [-1, 1].forEach(function (s) { P.glow.add(s * 6.5, baseH(d) + 5.5, -d, 0, 5, 5, 5, 0x6a7ab8); });
      } else if (look === 'gallery') {
        // the fly gallery: the fly rail's arbors on the left, the fly space and its hanging drops on the right, the stage far below
        wallRun(L0, L1, -8.5, hL - 14, 26, 14);
        for (d = L0 + 1; d < L1; d += 4) P.arbor.add(-5.4, baseH(d) + 2.2, -d, 0, 1);
        for (d = L0 + 2; d < L1; d += 3) P.ropes.add(-4.5, baseH(d) - 2, -d, 0, 1, 14, 1);
        for (d = L0 + 8; d < L1; d += 13) P.drop.add(10 + R() * 4, hL + 3 + R() * 3, -d, 0, 1, 1, 1, DROP_COLS[Math.floor(R() * DROP_COLS.length)]);
        for (d = L0; d < L1; d += 20) { var iu = P.slab.add(4, hL - 11, -(d + 10), 0, 34, 0.4, 20.05, 0x5a3e2a); P.slab.addSpan(iu, d, d + 20); }
        for (d = L0 + 6; d < L1; d += 16) P.glow.add(2 + R() * 10, hL - 10.4, -d, 0, 10, 10, 10, R() < 0.5 ? 0xffa050 : 0xd07038);
      } else if (look === 'grid') {
        // the grid: trusses under the roof, head blocks on the edge, skylights, pigeons on the beams
        wallRun(L0, L1, -9.5, hL - 12, 22, 14); wallRun(L0, L1, 9.5, hL - 12, 22, 14);
        for (d = L0 + 2; d < L1; d += 6) P.truss.add(0, hL + 6.2, -d, 0, 1);
        for (d = L0 + 3; d < L1; d += 6) [-1, 1].forEach(function (s) { P.headBlock.add(s * 4.1, hL, -d, s > 0 ? 0 : Math.PI, 1); });
        for (d = L0 + 20; d < L1; d += 44) P.glow.add((R() - 0.5) * 6, hL + 8.5, -d, 0, 12, 12, 12, 0x8aa0c8);
        for (d = L0; d < L1; d += 20) { var ig = P.slab.add(0, hL - 13, -(d + 10), 0, 26, 0.4, 20.05, 0x4a3424); P.slab.addSpan(ig, d, d + 20); }
        for (d = L0 + 10; d < L1; d += 18) P.glow.add((R() - 0.5) * 8, hL - 12.4, -d, 0, 9, 9, 9, 0xd07038);
      } else {
        // the stage: velvet legs and borders, the painted canvases where the shadows grow, the three Venetian lamps, the arch
        wallRun(L0, L1 + 4, -10.5, -2, 16, 14); wallRun(L0, L1 + 4, 10.5, -2, 16, 14);
        for (d = L0 + 5; d < TOTAL - 4; d += 10) {
          [-1, 1].forEach(function (s) { P.leg.add(s * 4.6, hL + 8.4, -d, 0, 1, 1, 1, 0x7a1420); });
          P.border.add(0, hL + 6.4, -(d + 2), 0, 1, 1, 1, 0x6a1018);
        }
        for (d = L0 + 12; d < TOTAL - 20; d += 30) [-1, 1].forEach(function (s) { P.glow.add(s * 5.4, hL + 6, -d, 0, 6, 6, 6, 0xffb060); });
      }
    }
    // the lamps that light the painted canvases at the sides of the stage (the canvases themselves come after the pools)
    (function () { var s4 = C.legStart(LEGN - 1), len4 = C.legs[LEGN - 1].length, k = 0; for (var d = s4 + 30; d < s4 + len4 - 20; d += 55, k++) P.glow.add((k % 2 ? 1 : -1) * 6.5, lastH + 6.8, -d, 0, 7, 7, 7, 0xffb060); })();
    // the three Venetian lamps on their rail of seven hooks (hooks 2, 4 and 6), over the last stretch of the stage
    var LAMP_D = TOTAL - 34, LAMP_COLS = [0xff6a4a, 0x7ad08a, 0xffc860];
    P.hookRail.add(0, lastH + 5.6, -LAMP_D, 0, 1);
    [-3, 0, 3].forEach(function (x, k) {
      P.venetian.add(x, lastH + 5.48, -LAMP_D, 0, 1, 1, 1, LAMP_COLS[k]);
      P.glow.add(x, lastH + 3.75, -LAMP_D, 0, 4.2, 4.2, 4.2, LAMP_COLS[k]);
    });
    cues.push({ D: LAMP_D - 30, name: 'shadowSwell', done: false });
    // the proscenium arch, the footlights at the edge of the apron, the house beyond (seats, balconies, a chandelier)
    var PROS_D = TOTAL + 1.2, FOOT_D = TOTAL + END_PAD - 1.5;
    P.proscenium.add(0, lastH, -PROS_D, 0, 1);
    for (var fx = -5.25; fx <= 5.26; fx += 0.75) { P.footlight.add(fx, lastH, -FOOT_D, 0, 1); }
    for (fx = -5; fx <= 5.1; fx += 2.5) P.glow.add(fx, lastH + 0.4, -FOOT_D + 0.3, 0, 2.6, 2.6, 2.6, 0xffd080);
    (function () {
      var it = P.slab.add(0, lastH - 3.2, -(APRON_D + 3), 0, 16, 0.3, 6, 0x0c0808); P.slab.addSpan(it, APRON_D, APRON_D + 6);   // the orchestra pit
      for (var r = 0; r < 16; r++) {
        var Dr = APRON_D + 7 + r * 1.3, yr = lastH - 2.4 + r * 0.45;
        P.seats.add(0, yr, -Dr, 0, 1);
        var isl = P.slab.add(0, yr - 2, -Dr, 0, 13, 2, 1.32, 0x3a1a14); P.slab.addSpan(isl, Dr - 1, Dr + 1);
      }
      [0, 1, 2].forEach(function (tier) {
        [-1, 1].forEach(function (s) {
          for (var k = 0; k < 4; k++) {
            var Db = APRON_D + 6 + k * 6, yb = lastH + 2.5 + tier * 3.2;
            P.balcony.add(s * (8.5 + tier * 0.3), yb, -(Db + 3), s > 0 ? 0 : Math.PI, 1);
            P.glow.add(s * 8.2, yb + 1.6, -(Db + 3), 0, 1.6, 1.6, 1.6, 0xffc070);
          }
        });
      });
      P.glow.add(0, lastH + 11, -(APRON_D + 18), 0, 9, 9, 9, 0xffd890);   // the chandelier
      P.glow.add(0, lastH + 11, -(APRON_D + 18), 0, 3.5, 3.5, 3.5, 0xffffff);
    })();

    // leg-finish lines (bunting on two ladders; legGate(i) / burst('gate') showers them)
    var gates = [];
    for (li = 0; li < LEGN; li++) {
      var Dg = C.legEnd(li) - 0.5, hg = baseH(Dg);
      P.gatePost.add(0, hg, -Dg, 0, 1);
      P.gateRibbon.add(0, hg + 5.86, -Dg, 0, 1);
      [-1, 1].forEach(function (s) { P.glow.add(s * 3.86, hg + 5.65, -Dg + 0.3, 0, 2.4, 2.4, 2.4, 0xffb050); });
      gates.push({ leg: li, D: Dg, z: -Dg, y: hg });
    }

    // rope slides: the cable she hangs from, 2.05 m above where her feet ride, one per lane, with posts at both ends
    var rigB = new Builder();
    function rod(ax, ay, az, bx, by, bz, r, col) {
      var dx = bx - ax, dy = by - ay, dz = bz - az, len = Math.sqrt(dx * dx + dy * dy + dz * dz);
      var g = new T.CylinderGeometry(r, r, len, 5, 1);
      var q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(dx / len, dy / len, dz / len));
      var e = new T.Euler().setFromQuaternion(q);
      rigB.add(g, { x: (ax + bx) / 2, y: (ay + by) / 2, z: (az + bz) / 2, rx: e.x, ry: e.y, rz: e.z, c: col, pat: 3 });
    }
    C.legs.forEach(function (leg, i) {
      var s = C.legStart(i);
      (leg.ropes || []).forEach(function (rp) {
        var D0 = s + rp.z0 - 1.5, D1 = s + rp.z1 + 1.5;
        for (var l = 0; l < 3; l++) {
          var prev = null;
          for (var D = D0; D <= D1 + 1e-6; D += 2) {
            var sf = C.surface(Math.min(Math.max(D, s + rp.z0 + 0.01), s + rp.z1 - 0.01), l), y = (sf.h != null ? sf.h : sf.nearH) + 2.05;
            if (prev) rod(LANES[l], prev[1], -prev[0], LANES[l], y, -D, 0.03, 0x8a8a90);
            prev = [D, y];
          }
          var ya = C.deckH(s + rp.z0 - 0.5, l), yb = C.deckH(s + rp.z1 + 0.5, l);
          if (ya != null) rod(LANES[l], ya, -D0, LANES[l], ya + 2.6, -D0, 0.06, IRON);
          if (yb != null) rod(LANES[l], yb, -D1, LANES[l], yb + 2.6, -D1, 0.06, IRON);
        }
      });
    });
    // rope swings: a beam overhead at the pivot, and one rope per lane, tied back to the near edge until she takes it
    var swings = C.swingList ? C.swingList() : [];
    var swingRopes = [];
    swings.forEach(function (sw) {
      rod(-4.2, sw.Py + 0.15, -sw.Dp, 4.2, sw.Py + 0.15, -sw.Dp, 0.14, WOOD_D);
      var ft = { D: 0, y: 0 };
      for (var l = 0; l < 3; l++) {
        if (C.swingFeet) C.swingFeet(sw, -sw.A, ft); else { ft.D = sw.D0; ft.y = sw.h; }
        swingRopes.push({ id: sw.id, lane: l, ax: LANES[l], ay: sw.Py, az: -sw.Dp, bx: LANES[l], by: ft.y + 2.0, bz: -ft.D, hidden: false });
      }
    });
    var rigMesh = null;
    if (rigB.P.length) {
      // the cable runs from behind the camera to her hands: within a few metres of the lens it would be a thick bar across
      // the bottom of the screen, so the rig's own twin of the metal fades out what lies that close to the camera
      var rigMat = M.metal.clone(), baseOBC = M.metal.onBeforeCompile, baseKey = M.metal.customProgramCacheKey();
      rigMat.onBeforeCompile = function (sh, r) {
        if (typeof baseOBC === 'function') baseOBC.call(M.metal, sh, r);
        sh.vertexShader = 'varying float vBcCam;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vBcCam = -mvPosition.z;');
        sh.fragmentShader = 'varying float vBcCam;\n' + sh.fragmentShader.replace(/void main\(\) \{/, 'void main() {\n  if (vBcCam < 5.2) discard;');
      };
      rigMat.customProgramCacheKey = function () { return baseKey + '-rig'; };
      keep(rigMat);
      rigMesh = new T.Mesh(rigB.geo(), rigMat); rigMesh.frustumCulled = true; rigMesh.castShadow = false; root.add(rigMesh);
    }
    var swingRopeGeo = keep(new T.CylinderGeometry(0.03, 0.03, 1, 5, 1)); swingRopeGeo.translate(0, 0.5, 0);
    var swingRopeMat = keep(new T.MeshStandardMaterial({ color: 0x9a7a50, roughness: 0.9 }));
    var swingRopeMesh = new T.InstancedMesh(swingRopeGeo, swingRopeMat, Math.max(1, swingRopes.length));
    swingRopeMesh.frustumCulled = false; swingRopeMesh.count = 0;
    root.add(swingRopeMesh);
    function layoutSwingRopes() {
      var n = 0, up = new T.Vector3(0, 1, 0), dir = new T.Vector3();
      swingRopes.forEach(function (r) {
        if (r.hidden) return;
        dir.set(r.bx - r.ax, r.by - r.ay, r.bz - r.az);
        var len = dir.length(); dir.multiplyScalar(1 / len);
        _q.setFromUnitVectors(up, dir);
        _mm.compose(_p.set(r.ax, r.ay, r.az), _q, _s.set(1, len, 1));
        swingRopeMesh.setMatrixAt(n++, _mm);
      });
      swingRopeMesh.count = n; swingRopeMesh.visible = n > 0;
      swingRopeMesh.instanceMatrix.needsUpdate = true;
    }
    layoutSwingRopes();

    // pigeons on the grid: they burst up and away when she comes near
    var pigeons = [];
    C.legs.forEach(function (leg, i) {
      (leg.pigeons || []).forEach(function (pd, k) {
        var D = C.legStart(i) + pd, s = k % 2 ? 1 : -1, h = C.deckH(D, 1);
        for (var j = 0; j < 4; j++) pigeons.push({ D: D, x: s * (3.7 + R() * 0.6), y: (h == null ? 4.8 : h) + 0.02, z: -D - j * 0.5 - R() * 0.3, ry: R() * 6.28,
          vx: s * (1.2 + R() * 2), vy: 3 + R() * 2.5, vz: -1 - R() * 3, t0: -1, ph: R() * 6.28 });
        cues.push({ D: D - 12, name: 'pigeons', done: false });
      });
    });
    var pigeonMesh = new T.InstancedMesh(geoPigeon(), M.city, Math.max(1, pigeons.length));
    pigeonMesh.frustumCulled = false; pigeonMesh.count = 0; pigeonMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(pigeonMesh);

    // ---------------------------------------------------------------- obstacles (exact hitboxes from the course)
    var obstacles = [];
    var barrels = [];
    var dyns = [];   // things that move as a function of where she is or of the time: {kind, src, x, y, z, ...}
    var list = C.obstacleList();
    var DRAPE_COLS = [0x2a2440, 0x5a1a24, 0x3a4a3a, 0x1c1a20];
    list.forEach(function (o) {
      var lanes = o.lanes && o.lanes.length ? o.lanes : [o.lane];
      var xa = LANES[lanes[0]] - o.width / 2, xb = LANES[lanes[lanes.length - 1]] + o.width / 2;
      var z1 = -o.D, z0 = -(o.D + o.depth), zc = (z0 + z1) / 2, x = LANES[o.lane], h = o.h;
      var ob = { id: o.id, kind: o.kind, cls: o.cls, lane: o.lane, lanes: lanes, span: o.span || 1, leg: o.leg, D: o.D, src: o,
        x0: xa, x1: xb, y0: o.y0, y1: o.y1, z0: z0, z1: z1, moving: !!o.moving, speed: o.speed || (o.moving ? 4 : 0), depth: o.depth,
        update: function () {}, reset: function () {} };
      var r1 = R(), sxw = o.width / 1.9;
      switch (o.kind) {
        case 'weight': P.weight.add(x, h, zc, 0, o.width / 1.7, 1, 1); break;
        case 'sandbags': P.sandbags.add(x, h, zc, (r1 - 0.5) * 0.4, o.width / 1.6, 1, 1); break;
        case 'joist': P.joist.add(x, h, zc, 0, sxw, 1, 1); break;
        case 'crate': P.crate.add(x, h, zc, (r1 - 0.5) * 0.2, 1); break;
        case 'rack': P.rack.add(x, h, zc, (r1 - 0.5) * 0.1, sxw, 1, 1); break;
        case 'coil': P.coil.add(x, h, zc, r1 * 3, 1); break;
        case 'drape': lanes.forEach(function (l) { P.drape.add(LANES[l], h, zc, 0, 1, 1, 1, DRAPE_COLS[Math.floor(r1 * DRAPE_COLS.length)]); }); break;
        case 'hangbag': P.hangbag.add(x, h, zc, r1, 1); break;
        case 'batten': lanes.forEach(function (l) { P.batten.add(LANES[l], h, zc, 0, 1); }); break;
        case 'girder': P.girder.add(x, h, zc, 0, sxw, 1, 1); break;
        case 'pulley': P.pulley.add(x, h, zc, 0, 1); break;
        case 'cables': lanes.forEach(function (l) { P.cables.add(LANES[l], h, zc, 0, 1); }); break;
        case 'lampstand':
          P.lampstand.add(x, h, zc, 0, 1);
          P.glow.add(x, h + 2.75, zc + 0.5, 0, 3.4, 3.4, 3.4, 0xfff0c0);
          break;
        case 'trunk': P.trunk.add(x, h, zc, (r1 - 0.5) * 0.15, 1); break;
        case 'border': lanes.forEach(function (l) { P.borderLow.add(LANES[l], h, zc, 0, 1); }); break;
        case 'popup': dyns.push({ kind: 'popup', src: o, x: x, y: h, z: zc }); cues.push({ D: o.D - 24, name: 'popup', done: false }); break;
        case 'flat': dyns.push({ kind: 'flat', src: o, x: x, y: h, z: zc }); cues.push({ D: o.D - 28, name: 'flatSlide', done: false }); break;
        case 'swingbag': {
          var cy = (o.y0 + o.y1) / 2;
          dyns.push({ kind: 'swingbag', src: o, x: x, y: cy + 4.5, z: zc, px: o.osc ? LANES[o.lane] * 0.5 : x });
          break;
        }
        case 'drum': case 'barrel': {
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
    // trapdoor leaves: two per lane of every trapdoor, they swing open as she comes
    voids.forEach(function (v) {
      if (!v.trap) return;
      v.lanes.forEach(function (l) { dyns.push({ kind: 'flap', src: v, x: LANES[l], y: v.h, z: -(v.D0 + v.D1) / 2, len: v.D1 - v.D0 }); });
    });
    cues.sort(function (a, b) { return a.D - b.D; });

    // ---------------------------------------------------------------- finalize pools
    pools.forEach(function (p) { p.finalize(); });

    // drums: a dynamic instanced mesh
    var barrelMesh = new T.InstancedMesh(geoBarrel(), M.city, Math.max(1, barrels.length));
    barrelMesh.frustumCulled = false; barrelMesh.count = 0; barrelMesh.visible = false;
    barrelMesh.castShadow = shadows; barrelMesh.receiveShadow = shadows;
    barrelMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    root.add(barrelMesh);
    // the moving scenery: one instanced mesh per kind, filled each frame with the ones near her
    function dynMesh(geo, mat, n) {
      var m = new T.InstancedMesh(geo, mat, Math.max(1, n));
      m.frustumCulled = false; m.count = 0; m.visible = false; m.castShadow = shadows; m.receiveShadow = shadows;
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      root.add(m);
      return m;
    }
    var DYN = {
      popup: dynMesh(geoPopup(), M.city, 12),
      flat: dynMesh(geoFlat(), M.city, 12),
      swingbag: dynMesh(geoSwingBag(), M.city, 12),
      flap: dynMesh(geoFlap(), M.city, 24)
    };
    dyns.sort(function (a, b) { return -a.z - -b.z; });
    var _zax = new T.Vector3(0, 0, 1), _dq = new T.Quaternion(), _dsc = new T.Vector3();
    function updateDyns(D, t, pD) {
      var n = { popup: 0, flat: 0, swingbag: 0, flap: 0 };
      for (var i = 0; i < dyns.length; i++) {
        var q = dyns[i], dd = -q.z - D;
        if (dd < -BEHIND || dd > 110) continue;
        var m = DYN[q.kind], k = n[q.kind];
        if (q.kind === 'flap') {
          if (k + 2 > 24) continue;
          var u = clamp((40 - (q.src.D0 - pD)) / 12, 0, 1); u = u * u * (3 - 2 * u);
          var ang = u * 1.45;
          _dq.setFromAxisAngle(_zax, -ang);
          _mm.compose(_p.set(q.x - 1.1, q.y, q.z), _dq, _dsc.set(1, 1, q.len));
          m.setMatrixAt(k++, _mm);
          _dq.setFromAxisAngle(_zax, Math.PI + ang);
          _mm.compose(_p.set(q.x + 1.1, q.y - 0.08 * Math.cos(ang), q.z), _dq, _dsc.set(1, 1, q.len));
          m.setMatrixAt(k++, _mm);
        } else if (q.kind === 'popup') {
          if (k >= 12) continue;
          var pu = C.popU ? C.popU(q.src, pD) : 1, ph = Math.max(0.02, (q.src.y1 - q.src.h) * pu);
          _mm.compose(_p.set(q.x, q.y + (ph < 0.05 ? -0.03 : 0), q.z), _qId, _dsc.set(1, ph, 1));
          m.setMatrixAt(k++, _mm);
        } else if (q.kind === 'flat') {
          if (k >= 12) continue;
          var fxp = C.flatX ? C.flatX(q.src, pD) : q.x;
          _mm.compose(_p.set(fxp, q.y, q.z), _qId, _one);
          m.setMatrixAt(k++, _mm);
        } else {
          if (k >= 12) continue;
          var bx = C.bagX ? C.bagX(q.src, t) : q.x, sa = clamp((bx - q.px) / 4.5, -0.95, 0.95);
          _dq.setFromAxisAngle(_zax, Math.asin(sa));
          _mm.compose(_p.set(q.px, q.y, q.z), _dq, _one);
          m.setMatrixAt(k++, _mm);
        }
        n[q.kind] = k;
      }
      for (var kk in DYN) { var mm = DYN[kk]; mm.count = n[kk]; mm.visible = n[kk] > 0; if (n[kk]) mm.instanceMatrix.needsUpdate = true; }
    }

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

    // ---------------------------------------------------------------- lights (warm work light from above, a cool fill)
    var hemi = new T.HemisphereLight(0xffffff, 0xffffff, 0.55);
    setLin(hemi.color, 0x6a5a68); setLin(hemi.groundColor, 0x2a1a14);
    var key = new T.DirectionalLight(0xffffff, 1.35);
    setLin(key.color, 0xffc88a);
    var moon = new T.DirectionalLight(0xffffff, 0.3);   // the fill (a cool light from the far side)
    setLin(moon.color, 0x9aa6d0);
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
    var MOON_DIR = new T.Vector3(0.4, 0.5, -0.75).normalize();
    var dprNow = Math.min(window.devicePixelRatio || 1, 2);

    // ---------------------------------------------------------------- the giant shadows on the stage's painted canvases
    // Lamp-lit canvases at the sides of the stage; on them the shadows of the play: the moon over a tower, a masked runner
    // with a plume and a cape, a girl running after.
    function shadowTex(kind) {
      return canvasTex(512, 300, function (g, w, h) {
        var gr = g.createRadialGradient(w * 0.5, h * 0.55, 20, w * 0.5, h * 0.55, w * 0.62);
        gr.addColorStop(0, '#f4d9a0'); gr.addColorStop(0.6, '#c89a5a'); gr.addColorStop(1, '#4a2a18');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(90,50,20,0.18)'; g.lineWidth = 1;
        for (var k = -h; k < w; k += 6) { g.beginPath(); g.moveTo(k, h); g.lineTo(k + h, 0); g.stroke(); }
        g.fillStyle = 'rgba(16,8,6,0.92)';
        if (kind === 0) {   // the moon and the tower
          g.beginPath(); g.arc(w * 0.68, h * 0.3, 44, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#f4d9a0'; g.beginPath(); g.arc(w * 0.68 + 20, h * 0.3 - 6, 40, 0, Math.PI * 2); g.fill();
          g.fillStyle = 'rgba(16,8,6,0.92)';
          g.fillRect(w * 0.3, h * 0.32, 60, h * 0.68); g.fillRect(w * 0.3 - 10, h * 0.32, 80, 16);
          for (var c = 0; c < 4; c++) g.fillRect(w * 0.3 - 10 + c * 22, h * 0.26, 12, 18);
          g.beginPath(); g.moveTo(w * 0.3 - 14, h * 0.26); g.lineTo(w * 0.3 + 30, h * 0.08); g.lineTo(w * 0.3 + 74, h * 0.26); g.fill();
          g.fillStyle = '#e8b860'; g.fillRect(w * 0.3 + 22, h * 0.45, 14, 22);
        } else if (kind === 1) {   // the masked runner: a plumed hat, a cape flying back
          g.save(); g.translate(w * 0.5, h * 0.95); g.scale(1.15, 1.15);
          g.beginPath(); g.arc(0, -200, 20, 0, Math.PI * 2); g.fill();                                  // the head
          g.beginPath(); g.ellipse(0, -214, 44, 7, -0.08, 0, Math.PI * 2); g.fill();                   // the brim
          g.fillRect(-18, -244, 36, 30);                                                             // the crown
          g.beginPath(); g.moveTo(10, -240); g.quadraticCurveTo(70, -290, 110, -250); g.quadraticCurveTo(60, -262, 14, -226); g.fill();   // the plume
          g.beginPath(); g.moveTo(-16, -180); g.lineTo(18, -180); g.lineTo(26, -100); g.lineTo(-20, -100); g.fill();   // the body
          g.beginPath(); g.moveTo(-14, -182); g.quadraticCurveTo(-120, -150, -190, -90); g.quadraticCurveTo(-110, -110, -20, -100); g.fill();   // the cape
          g.lineWidth = 16; g.strokeStyle = 'rgba(16,8,6,0.92)'; g.lineCap = 'round';
          g.beginPath(); g.moveTo(10, -170); g.lineTo(60, -150); g.lineTo(84, -180); g.stroke();      // an arm
          g.beginPath(); g.moveTo(-6, -104); g.lineTo(40, -60); g.lineTo(30, 0); g.stroke();          // legs
          g.beginPath(); g.moveTo(10, -104); g.lineTo(-30, -56); g.lineTo(-70, -40); g.stroke();
          g.restore();
        } else {   // the girl running after, her hair flying
          g.save(); g.translate(w * 0.45, h * 0.95); g.scale(1.1, 1.1);
          g.beginPath(); g.arc(0, -205, 19, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.moveTo(-14, -210); g.quadraticCurveTo(-60, -214, -88, -190); g.quadraticCurveTo(-50, -200, -12, -196); g.fill();   // the ponytail
          g.beginPath(); g.moveTo(-15, -184); g.lineTo(17, -184); g.lineTo(30, -96); g.lineTo(-30, -96); g.fill();   // the coat
          g.lineWidth = 14; g.strokeStyle = 'rgba(16,8,6,0.92)'; g.lineCap = 'round';
          g.beginPath(); g.moveTo(12, -176); g.lineTo(70, -186); g.lineTo(120, -200); g.stroke();     // reaching
          g.beginPath(); g.moveTo(-10, -176); g.lineTo(-46, -140); g.lineTo(-40, -118); g.stroke();
          g.beginPath(); g.moveTo(8, -100); g.lineTo(54, -60); g.lineTo(58, 0); g.stroke();
          g.beginPath(); g.moveTo(-6, -100); g.lineTo(-40, -52); g.lineTo(-84, -48); g.stroke();
          g.restore();
        }
      });
    }
    var shadowGeo = keep(new T.PlaneGeometry(12, 7));
    var shadowMats = [0, 1, 2].map(function (k) { var tx = shadowTex(k); tx.encoding = T.sRGBEncoding; return keep(new T.MeshBasicMaterial({ map: tx, fog: true, toneMapped: false })); });
    var shadowCanvases = [];
    (function () {
      var s4 = C.legStart(LEGN - 1), len4 = C.legs[LEGN - 1].length, k = 0;
      for (var d = s4 + 30; d < s4 + len4 - 20; d += 55, k++) {
        var side = k % 2 ? 1 : -1, m = new T.Mesh(shadowGeo, shadowMats[k % 3]);
        m.position.set(side * 8.6, lastH + 4.2, -d);
        m.rotation.y = -side * Math.PI / 2;
        m.matrixAutoUpdate = false; m.updateMatrix();
        root.add(m);
        shadowCanvases.push(m);
      }
    })();

    // ---------------------------------------------------------------- the main curtain (raised; it falls when she makes the catch)
    var curtain = (function () {
      var b = new Builder();
      b.add(new T.PlaneGeometry(13.6, 10.2, 16, 10).translate(0, -5.1, 0), { c: 0x8a1622, pat: 7 });
      b.box(13.6, 0.22, 0.06, { y: -10.1, z: 0.03, c: 0xd8a640, pat: 3, glow: 0.25 });
      var m = new T.Mesh(b.geo(), M.cloth);
      m.position.set(0, lastH + 9.9, -(TOTAL + 0.5));
      m.scale.y = 0.04;
      m.frustumCulled = false;
      root.add(m);
      return { mesh: m, t0: -1 };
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
    var cueI = 0;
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
      if (!reduced && !lowPower && D > LAMP_D - 60 && D < LAMP_D + 10) { key.intensity = 1.35 + 0.08 * Math.sin(state.t * 7.3) * Math.sin(state.t * 3.1); }

      // the moving scenery, the pigeons, the cues for CORE's sounds, the main curtain
      updateDyns(D, state.t, D);
      for (var ci0 = cueI; ci0 < cues.length; ci0++) {
        var cu = cues[ci0];
        if (cu.D > D) break;
        if (!cu.done) { cu.done = true; if (cu.D > D - 30 && typeof world.onCue === 'function') { try { world.onCue(cu.name); } catch (e) {} } }
        cueI = ci0 + 1;
      }
      var pn = 0;
      for (var pi = 0; pi < pigeons.length; pi++) {
        var pg = pigeons[pi], pdd = pg.D - D;
        if (pdd < -20 || pdd > 90) continue;
        if (pg.t0 < 0 && pdd < 12) pg.t0 = state.t;
        var age = pg.t0 < 0 ? 0 : state.t - pg.t0;
        if (age > 4) continue;
        var flap = pg.t0 < 0 ? 1 : 1 + 0.6 * Math.sin(state.t * 34 + pg.ph);
        var py0 = pg.y + (pg.t0 < 0 ? Math.max(0, Math.sin(state.t * 3 + pg.ph)) * 0.04 : pg.vy * age);
        _ry.setFromAxisAngle(_yax, pg.t0 < 0 ? pg.ry + Math.sin(state.t * 1.3 + pg.ph) * 0.6 : Math.atan2(-pg.vx, -pg.vz));
        _mx.compose(_p.set(pg.x + pg.vx * age, py0, pg.z + pg.vz * age), _ry, _s.set(flap, 1, 1));
        pigeonMesh.setMatrixAt(pn++, _mx);
      }
      pigeonMesh.count = pn; pigeonMesh.visible = pn > 0;
      if (pn) pigeonMesh.instanceMatrix.needsUpdate = true;
      if (curtain.t0 >= 0) {
        var cu2 = clamp((state.t - curtain.t0 - 1.4) / 2.4, 0, 1);
        curtain.mesh.scale.y = 0.04 + 0.96 * (1 - (1 - cu2) * (1 - cu2) * (1 - cu2));
      }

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

      // dust in the light and the sparks of the lanterns ahead of the player; motes drifting in the air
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
          glowP.emit((Math.random() - 0.5) * 14, h + Math.random() * 5, -D - 4 - Math.random() * 36, (Math.random() - 0.5) * 0.2, 0.05 + Math.random() * 0.12, (Math.random() - 0.5) * 0.2,
            4 + Math.random() * 3, 0.04, 0.03, PAL.mote, 0.6, -0.02, 0.1, false);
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
      soft.update(dt); glowP.update(dt); streaks.update(dt); rings.update(dt); chalkRings.update(dt);
    }

    // ---------------------------------------------------------------- public API
    function laneOfX(x) { return x < -1.1 ? 0 : x > 1.1 ? 2 : 1; }
    var world = {
      LANES: LANES, GAP_Y: GAP_Y, course: C, group: root, lowPower: lowPower, shadows: shadows,
      obstacles: obstacles, coins: coins, sparks: sparks, legs: legsOut, roofs: roofs, gaps: gaps,
      finish: { D: TOTAL, z: -TOTAL, y: lastH, towerD: TOWER_D, towerZ: -TOWER_D, footlightsD: FOOT_D, prosceniumD: PROS_D },
      onCue: null,   // CORE sets it: called with a sound name (trapCreak, flatSlide, popup, pigeons, shadowSwell) as she passes
      swingGrab: function (id, lane, on) {   // she takes a swing's rope (hide the tied-back one: CORE draws hers); null shows them all again
        swingRopes.forEach(function (r) { if (id == null) r.hidden = false; else if (r.id === id && r.lane === lane) r.hidden = !!on; });
        layoutSwingRopes();
      },
      dropCurtain: function () { if (curtain.t0 < 0) curtain.t0 = state.t; },
      raiseCurtain: function () { curtain.t0 = -1; curtain.mesh.scale.y = 0.04; },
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
        cues.forEach(function (q) { if (q.D >= D0) q.done = false; });
        cueI = 0; while (cueI < cues.length && cues[cueI].D < D0) cueI++;
        pigeons.forEach(function (q) { if (q.D >= D0) q.t0 = -1; });
        curtain.t0 = -1; curtain.mesh.scale.y = 0.04;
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

  window.BCWorld = { create: create, configureRenderer: configureRenderer, LANES: LANES, GAP_Y: GAP_Y, placeholderCourse: PLACEHOLDER, version: 3 };
})();
