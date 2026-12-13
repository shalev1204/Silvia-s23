/* The Backstage Chase · course description (owned by CORE; read by WORLD and CORE).
 *
 * Units: metres. +x right, +y up, the run goes toward -z: a point at global distance D lies at z = -D.
 * Lanes: index 0 / 1 / 2 at x = -2.2 / 0 / +2.2.
 *
 * Five legs through the old theatre of the Stage Tower: under the stage, the wings, the fly gallery, the grid, the stage.
 * Each leg:
 *   name, length (m), speed: [start, end] (m/s, linear along the leg), look (WORLD's dressing key), cheer (a one-line subtitle)
 *   roofs:  [{ z0, z1, h }]       floors along the leg (distances from the leg start); anything not covered is a GAP
 *   ramps:  [{ z, lane, len? }]   a flight of steps in ONE lane whose top is at d = z (see the pursuit's course notes)
 *   planks: [{ z0, z1, lane }]    a plank over a gap: only that lane is safe
 *   voids:  [{ z0, z1, lanes }]   a hole in the floor of those lanes only (an open trapdoor, a missing catwalk board)
 *   ropes:  [{ z0, z1, sag? }]    a rope slide over a gap, every lane: she hangs from it (feet at the surface height), from the
 *                                 floor before it down to the floor after it; up/down do nothing on it, left/right still do
 *   swings: [{ z0, z1 }]          a gap crossed on a swinging rope (CORE: grab at z0, let go at the top of the swing)
 *   rows:   [[d, 'abc'], …]       obstacles, one letter per lane (see LETTERS); coins are laid automatically between rows
 *   sparks: [{ d, lane, y }]      the gilt star of the leg (y above the floor)
 *
 * Leg n+1 starts LANDING metres after leg n ends (a landing at the height of the next leg's first floor).
 */
(function () {
  'use strict';

  var LANES = [-2.2, 0, 2.2];
  var LANDING = 20;
  var RUNUP = 40;
  var END_PAD = 9;
  var RAMP_LEN = 6;
  var BARREL_WAKE = 40;
  var FLAT_WAKE = 30;
  var COIN_STEP = 2.5;
  var COIN_Y = 0.9;
  var ARC_PEAK = 1.5;
  var TRAP_LEN = 2.6;            // an open trapdoor (one jump)
  var VOID_S = 12, VOID_L = 24;  // a missing run of catwalk
  // the rope swing (CORE's physics uses the same numbers): rope length L, amplitude A (rad), half period HALF (s)
  var SWING = { L: 7, A: 0.8, HALF: 1.2, HANG: 2.0 };

  var KINDS = {
    // under the stage
    crate:    { cls: 'low', y0: 0, y1: 0.9, depth: 1.0, width: 1.5 },
    sandbags: { cls: 'low', y0: 0, y1: 0.8, depth: 0.9, width: 1.6 },
    popup:    { cls: 'low', y0: 0, y1: 0.9, depth: 1.2, width: 1.8, pop: true },
    joist:    { cls: 'high', y0: 1.1, y1: 2.4, depth: 0.5, width: 1.9 },
    weight:   { cls: 'full', y0: 0, y1: 3, depth: 1.0, width: 1.7 },   // depths and widths = the drawn props (play audit 12-12)
    // the wings
    flat:     { cls: 'full', y0: 0, y1: 3.2, depth: 0.4, width: 2.0, slide: true },
    coil:     { cls: 'low', y0: 0, y1: 0.7, depth: 1.0, width: 1.5 },
    rack:     { cls: 'full', y0: 0, y1: 3, depth: 1.0, width: 1.9 },
    drape:    { cls: 'high', y0: 1.1, y1: 2.6, depth: 0.3, width: 1.9 },
    // the fly gallery
    swingbag: { cls: 'high', y0: 1.0, y1: 2.3, depth: 0.7, width: 1.0, osc: true },
    hangbag:  { cls: 'full', y0: 0.3, y1: 2.1, depth: 0.7, width: 1.2 },
    batten:   { cls: 'high', y0: 1.1, y1: 2.4, depth: 0.4, width: 1.9 },
    // the grid
    girder:   { cls: 'low', y0: 0, y1: 0.8, depth: 0.5, width: 1.9 },
    pulley:   { cls: 'full', y0: 0, y1: 3, depth: 0.7, width: 2.1 },   // the wheel is 2.1 m across
    cables:   { cls: 'high', y0: 1.1, y1: 2.5, depth: 0.3, width: 1.9 },
    // the stage
    drum:     { cls: 'low', y0: 0, y1: 0.9, depth: 0.9, width: 1.3, moving: true },
    trunk:    { cls: 'low', y0: 0, y1: 0.9, depth: 1.1, width: 1.6 },
    border:   { cls: 'high', y0: 1.1, y1: 2.6, depth: 0.3, width: 1.9 },
    lampstand:{ cls: 'full', y0: 0, y1: 3, depth: 1.0, width: 1.4 }
  };
  // one letter per lane in a row. 't' = an open trapdoor (a void), 'v'/'V' = a missing run of catwalk;
  // '<' / '>' = a scenery flat that slides into this lane (from the lane on its right / on its left, or from offstage);
  // 'b' = a sandbag swinging across the lanes, hung over this lane; leg-specific letters below
  var LETTERS = {
    c: 'crate', s: 'sandbags', p: 'popup', j: 'joist', w: 'weight',
    o: 'coil', r: 'rack', d: 'drape',
    b: 'swingbag', h: 'hangbag', a: 'batten',
    g: 'girder', u: 'pulley', k: 'cables',
    m: 'drum', x: 'trunk', q: 'border', l: 'lampstand'
  };

  // ---------------------------------------------------------------------------------------------------------------
  // Leg 1 · The Trap Room: under the stage. Crates and sandbags, low joists, counterweights; trapdoors that drop open,
  // stage lifts that pop up. Ends with a flight of steps up to the stage floor. 9 → 10.5 m/s.
  var leg1 = {
    name: 'The Trap Room', look: 'trap', length: 460, speed: [9, 10.5],
    cheer: { who: 'Aurelia', line: 'Under the stage, little bird. Mind the trapdoors.' },
    roofs: [{ z0: 0, z1: 440, h: 0 }, { z0: 440, z1: 460, h: 1.2 }],
    ramps: [{ z: 440, lane: 0 }, { z: 440, lane: 1 }, { z: 440, lane: 2 }],
    rows: [
      [24, '.w.'], [40, 'sss'], [56, 'jjj'], [74, 'w.c'], [92, '.t.'], [112, 'ttt'], [128, 'ww.'], [144, 'j.w'],
      [160, '.p.'], [176, 'ppp'], [192, 'c.w'], [206, '.tw'], [222, 'jjj'], [238, 'wt.'], [254, 'p.p'], [268, 'w.w'],
      [284, 'tpt'], [300, 'jjj'], [314, 'tw.'], [330, 'c.c'], [344, 'wwt'], [360, 'sjj'], [376, 'p.w'], [392, 'tt.'],
      [408, 'jjj'], [422, '.c.']
    ],
    sparks: [{ d: 113.3, lane: 2, y: 2.4 }]
  };

  // ---------------------------------------------------------------------------------------------------------------
  // Leg 2 · The Wings: painted flats that slide across the lanes, rope coils, prop racks, hanging drapes. Two flights of
  // steps up to the fly gallery at the end. 10 → 11.5 m/s.
  var leg2 = {
    name: 'The Wings', look: 'wings', length: 480, speed: [10, 11.5],
    cheer: { who: 'Hermes', line: 'The flats are moving, Silvia. Watch where they stop.' },
    roofs: [{ z0: 0, z1: 440, h: 1.2 }, { z0: 440, z1: 458, h: 2.4 }, { z0: 458, z1: 480, h: 3.6 }],
    ramps: [{ z: 440, lane: 0 }, { z: 440, lane: 1 }, { z: 440, lane: 2 }, { z: 458, lane: 0 }, { z: 458, lane: 1 }, { z: 458, lane: 2 }],
    rows: [
      [20, '.r.'], [36, 'ooo'], [52, 'ddd'], [70, '>..'], [88, '..<'], [106, '.<.'], [122, 'oro'], [138, 'd.r'],
      [154, '<..'], [170, 'ddd'], [186, 'r.>'], [202, 'oto'], [218, '.>.'], [234, 'rd.'], [250, 'ooo'], [266, '..<'],
      [282, 'd.d'], [298, '>r.'], [314, 'cdo'], [330, '.<.'], [346, 'r.r'], [362, 'ddd'], [378, '<.>'], [394, 'oro'],
      [410, '.>.']
    ],
    sparks: [{ d: 250.5, lane: 0, y: 2.4 }]
  };

  // ---------------------------------------------------------------------------------------------------------------
  // Leg 3 · The Fly Gallery: narrow catwalks high over the stage, sandbags swinging across them, low battens; the first
  // rope slide down to the lower gallery, then steps back up and up again to the grid. 10.5 → 12 m/s.
  var leg3 = {
    name: 'The Fly Gallery', look: 'gallery', length: 500, speed: [10.5, 12],
    cheer: { who: 'Aurelia', line: 'Grab the rope and let it carry you. Keep your feet together.' },
    roofs: [{ z0: 0, z1: 206, h: 3.6 }, { z0: 250, z1: 400, h: 2.4 }, { z0: 400, z1: 492, h: 3.6 }, { z0: 492, z1: 500, h: 4.8 }],
    ramps: [{ z: 400, lane: 0 }, { z: 400, lane: 1 }, { z: 400, lane: 2 }, { z: 492, lane: 0 }, { z: 492, lane: 1 }, { z: 492, lane: 2 }],
    ropes: [{ z0: 206, z1: 250, sag: 0.5 }],
    rows: [
      [20, 'v.v'], [46, '.b.'], [62, 'V.V'], [94, 'c.c'], [110, 'b..'], [126, '.vv'], [144, '..b'], [158, 'aaa'],
      [174, 'vv.'], [190, '.b.'],
      [216, 'h..'], [228, '.h.'], [240, '..h'],
      [266, 'v.v'], [284, '.b.'], [300, 'ccc'], [316, 'Vv.'], [346, '..v'], [362, 'aa.'], [378, '.b.'],
      [412, 'v.v'], [436, 'b..'], [452, 'aaa'], [468, '..b']
    ],
    sparks: [{ d: 234, lane: 0, y: 1.0 }]
  };

  // ---------------------------------------------------------------------------------------------------------------
  // Leg 4 · The Grid: the iron grid under the roof. Girders, pulleys, cables; pigeons burst up; two wide gaps crossed on a
  // swinging rope (let go at the top of the swing); a long rope slide down to the stage at the end. 11 → 12.5 m/s.
  var leg4 = {
    name: 'The Grid', look: 'grid', length: 480, speed: [11, 12.5],
    cheer: { who: 'Hermes', line: 'Let go at the top of the swing. Not before.' },
    roofs: [{ z0: 0, z1: 112, h: 4.8 }, { z0: 124, z1: 292, h: 4.8 }, { z0: 304, z1: 410, h: 4.8 }, { z0: 470, z1: 480, h: 1.2 }],
    swings: [{ z0: 112, z1: 124 }, { z0: 292, z1: 304 }],
    ropes: [{ z0: 410, z1: 470, sag: 0.7 }],
    rows: [
      [20, 'g.g'], [36, '.u.'], [52, 'kkk'], [70, 'v.v'], [94, 'ggg'],
      [140, '.u.'], [156, '.b.'], [172, 'kk.'], [188, 'V.V'], [218, 'g.u'], [234, '.b.'], [250, 'uk.'], [266, 'ggg'],
      [322, 'v.v'], [346, '.b.'], [362, 'kkk'], [378, 'u.g'], [394, '.vv'],
      [424, '.h.'], [438, 'h..'], [452, '..h']
    ],
    sparks: [{ d: 297, lane: 1, y: -1.1 }],
    pigeons: [10, 46, 84, 132, 164, 208, 244, 276, 316, 352, 388]
  };

  // ---------------------------------------------------------------------------------------------------------------
  // Leg 5 · The Stage: under the three Venetian lamps. The runner cuts props loose and sends them rolling; travelling
  // trunks, hanging borders, lamp stands, a flat or two, the trapdoors again; giant shadows sweep the boards. The catch
  // is at the footlights. 11.5 → 13 m/s.
  var leg5 = {
    name: 'The Stage', look: 'stage', length: 440, speed: [11.5, 13],
    cheer: { who: 'Aurelia', line: 'The footlights, Silvia. There is nowhere left for them to run.' },
    roofs: [{ z0: 0, z1: 440, h: 1.2 }],
    rows: [
      [24, '.l.'], [44, '.m.'], [60, 'xxx'], [76, 'qqq'], [94, 'l.m'], [112, '.t.'], [128, '>..'], [146, '.m.'],
      [162, 'q.l'], [178, 'xtx'], [194, '..<'], [212, 'm.m'], [228, '.b.'], [244, 'lq.'], [260, 'xxx'], [276, '.<.'],
      [294, 'm..'], [310, 'qqq'], [326, 'l.l'], [344, '.m.'], [360, '<.>'], [376, 'xtx'], [392, 'qq.'], [410, 'm.m']
    ],
    sparks: [{ d: 377.3, lane: 1, y: 2.4 }]
  };

  var MAIN_LEGS = [leg1, leg2, leg3, leg4, leg5];

  // ---------------------------------------------------------------------------------------------------------------
  // The Encore (round 2, 13-12): one more run over the stage, in the dark, lit only by her lantern. It is its own course
  // (BCCourse.encore, built like the chase's), opened after the chase when every leg has been run with three stars. It mixes
  // the five rooms' props (no catwalk holes, no ropes: the stage floor only); rows ~18 m apart, as the darkness shows each
  // one ~25 m ahead (two seconds at its speed). Ends at the footlights: a bow, and the curtain. 11 → 12.5 m/s, ~48 s.
  var encoreLeg = {
    name: 'The Encore', look: 'stage', length: 560, speed: [11, 12.5],
    cheer: { who: 'Hermes', line: 'One more time, for the joy of it. Keep the lantern high.' },
    roofs: [{ z0: 0, z1: 560, h: 1.2 }],
    rows: [
      [24, '.c.'], [42, 'sss'], [60, 'jjj'], [78, 'w.r'], [96, '.t.'], [114, 'ddd'], [132, '>..'], [150, 'o.o'],
      [168, '.b.'], [186, 'aaa'], [204, 'g.u'], [222, 'kkk'], [240, '.m.'], [258, 'xtx'], [276, 'u.l'], [294, 'qqq'],
      [312, 'p.p'], [330, '.<.'], [348, 'ccc'], [366, 'l.w'], [384, 'jtj'], [402, 'm.m'], [420, 'ddd'], [438, '.r.'],
      [456, 'sts'], [474, 'b..'], [492, 'xxx'], [510, '<.>'], [528, '.q.'], [544, 'ooo']
    ]
  };

  // ---------------------------------------------------------------------------------------------------------------
  // Rows → obstacles, voids, and the coins laid between them
  function rowsToLeg(leg) {
    leg.obstacles = leg.obstacles || [];
    leg.voids = leg.voids || [];
    leg.planks = leg.planks || [];
    leg.ramps = leg.ramps || [];
    leg.ropes = leg.ropes || [];
    leg.swings = leg.swings || [];
    (leg.rows || []).forEach(function (r) {
      var d = r[0], s = r[1];
      for (var l = 0; l < 3; l++) {
        var ch = s.charAt(l);
        if (ch === '.' || !ch) continue;
        if (ch === 't') { leg.voids.push({ z0: d, z1: d + TRAP_LEN, lanes: [l], trap: true }); continue; }
        if (ch === 'v' || ch === 'V') { leg.voids.push({ z0: d, z1: d + (ch === 'V' ? VOID_L : VOID_S), lanes: [l] }); continue; }
        if (ch === '<' || ch === '>') {
          // from the neighbour on the right (<) or on the left (>); off the floor at the edges
          var from = ch === '<' ? l + 1 : l - 1;
          leg.obstacles.push({ d: d, lane: l, kind: 'flat', from: from });
          continue;
        }
        var kind = LETTERS[ch];
        if (!kind) continue;
        var o = { d: d, lane: l, kind: kind };
        if (kind === 'drum') o.speed = 5;
        if (kind === 'swingbag') o.osc = { amp: l === 1 ? 2.2 : 1.6, w: Math.PI * 2 / 2.6, ph: (d * 0.37) % (Math.PI * 2) };
        leg.obstacles.push(o);
      }
    });
  }
  // a course from its legs (the chase's five, or the encore's one): the helpers below all read this course only
  function build(legs) {
  legs.forEach(rowsToLeg);

  // ---------------------------------------------------------------------------------------------------------------
  // Helpers (pure; no THREE)
  function legStart(i) {
    var s = 0;
    for (var k = 0; k < i && k < legs.length; k++) s += legs[k].length + LANDING;
    return s;
  }
  function legEnd(i) { return legStart(i) + legs[i].length; }
  var TOTAL = legEnd(legs.length - 1);
  function legAt(D) {
    for (var i = 0; i < legs.length; i++) if (D < legEnd(i)) return i;
    return legs.length - 1;
  }
  function roofAtLocal(leg, d) {
    for (var k = 0; k < leg.roofs.length; k++) { var r = leg.roofs[k]; if (d >= r.z0 && d < r.z1) return r; }
    return null;
  }
  function roofBefore(leg, d) {
    var best = null;
    for (var k = 0; k < leg.roofs.length; k++) if (leg.roofs[k].z1 <= d + 1e-6 && (!best || leg.roofs[k].z1 > best.z1)) best = leg.roofs[k];
    return best || leg.roofs[0];
  }
  function roofAfter(leg, d) {
    var best = null;
    for (var k = 0; k < leg.roofs.length; k++) if (leg.roofs[k].z0 >= d - 1e-6 && (!best || leg.roofs[k].z0 < best.z0)) best = leg.roofs[k];
    return best || leg.roofs[leg.roofs.length - 1];
  }
  function heightAtLocal(leg, d) { var r = roofAtLocal(leg, d); return r ? r.h : null; }

  /* surface(D, lane, out?) → { h, kind, D0, D1, nearH, farH, slope, sw }
   *   kind: 'roof' | 'ramp' | 'plank' | 'rope' | 'landing' | 'runup' | 'ledge' | 'gap'
   *   gap: h = null, nearH/farH = heights before/after, D0/D1 its extent (global); sw = the swing over it (or null);
   *   void: a gap in that lane only (trap: true for an open trapdoor). */
  function S(out, h, kind, D0, D1, nearH, farH, slope, sw, trap) {
    var o = out || {};
    o.h = h; o.kind = kind; o.D0 = D0; o.D1 = D1; o.nearH = nearH; o.farH = farH; o.slope = slope; o.sw = sw || null; o.trap = !!trap;
    return o;
  }
  function ropeH(leg, rp, d) {
    var a = roofBefore(leg, rp.z0).h, b = roofAfter(leg, rp.z1).h, u = (d - rp.z0) / (rp.z1 - rp.z0);
    return a + (b - a) * u - (rp.sag || 0) * Math.sin(Math.PI * u);
  }
  function surface(D, lane, out) {
    if (D < 0) return S(out, legs[0].roofs[0].h, 'runup');
    if (D >= TOTAL) { var lr = legs[legs.length - 1].roofs; return S(out, lr[lr.length - 1].h, 'ledge'); }
    for (var i = 0; i < legs.length; i++) {
      var s = legStart(i), leg = legs[i];
      if (D < s) return S(out, leg.roofs[0].h, 'landing');
      if (D >= s + leg.length) continue;
      var d = D - s, k;
      for (k = 0; k < leg.ramps.length; k++) {
        var rp = leg.ramps[k], len = rp.len || RAMP_LEN;
        if (rp.lane === lane && d >= rp.z - len && d < rp.z) {
          var lo = heightAtLocal(leg, rp.z - len - 0.01); if (lo == null) lo = roofBefore(leg, rp.z - len).h;
          var hi = heightAtLocal(leg, rp.z + 0.01); if (hi == null) hi = roofAfter(leg, rp.z).h;
          return S(out, lo + (hi - lo) * (d - (rp.z - len)) / len, 'ramp', s + rp.z - len, s + rp.z, undefined, undefined, (hi - lo) / len);
        }
      }
      for (k = 0; k < leg.planks.length; k++) {
        var pk = leg.planks[k];
        if (pk.lane === lane && d >= pk.z0 && d < pk.z1) {
          var a = roofBefore(leg, pk.z0).h, b = roofAfter(leg, pk.z1).h;
          return S(out, a + (b - a) * (d - pk.z0) / (pk.z1 - pk.z0), 'plank', s + pk.z0, s + pk.z1);
        }
      }
      for (k = 0; k < leg.ropes.length; k++) {
        var ro = leg.ropes[k];
        if (d >= ro.z0 && d < ro.z1) return S(out, ropeH(leg, ro, d), 'rope', s + ro.z0, s + ro.z1);
      }
      var r = roofAtLocal(leg, d);
      if (r) {
        for (k = 0; k < leg.voids.length; k++) {
          var v = leg.voids[k];
          if (d >= v.z0 && d < v.z1 && v.lanes.indexOf(lane) >= 0) return S(out, null, 'gap', s + v.z0, s + v.z1, r.h, r.h, undefined, null, v.trap);
        }
        return S(out, r.h, 'roof', s + r.z0, s + r.z1);
      }
      var rb = roofBefore(leg, d), ra = roofAfter(leg, d), sw = null;
      for (k = 0; k < leg.swings.length; k++) if (d >= leg.swings[k].z0 && d < leg.swings[k].z1) { sw = leg.swings[k]; break; }
      return S(out, null, 'gap', s + rb.z1, s + ra.z0, rb.h, ra.h, undefined, sw);
    }
    var last = legs[legs.length - 1].roofs;
    return S(out, last[last.length - 1].h, 'ledge');
  }
  var _deck = {};
  function deckH(D, lane) {
    var sf = surface(D, lane, _deck);
    return sf.h != null ? sf.h : sf.nearH;
  }

  // the swing over a gap: global numbers and the feet position at angle th (CORE and WORLD share them)
  var _swings = null;
  function swingList() {
    if (_swings) return _swings;
    _swings = [];
    legs.forEach(function (leg, li) {
      var s = legStart(li);
      leg.swings.forEach(function (sw) {
        var h = roofBefore(leg, sw.z0).h, farH = roofAfter(leg, sw.z1).h;
        var D0 = s + sw.z0, D1 = s + sw.z1;
        var o = { id: 'w' + _swings.length, leg: li, D0: D0, D1: D1, h: h, farH: farH,
          L: SWING.L, A: SWING.A, HALF: SWING.HALF, HANG: SWING.HANG,
          Dp: D0 + SWING.L * Math.sin(SWING.A), Py: h + SWING.HANG + SWING.L * Math.cos(SWING.A) };
        sw.ref = o;
        _swings.push(o);
      });
    });
    return _swings;
  }
  function swingFeet(sw, th, out) {
    var o = out || {};
    o.D = sw.Dp + sw.L * Math.sin(th);
    o.y = sw.Py - sw.L * Math.cos(th) - sw.HANG;
    return o;
  }

  var _obs = null, _coins = null, _sparks = null, _voids = null;
  /* obstacleList() → [{ id, leg, D, lane, lanes, kind, cls, span, speed, h, y0, y1, depth, width, moving, from, osc, pop, slide }] */
  function obstacleList() {
    if (_obs) return _obs;
    _obs = [];
    legs.forEach(function (leg, li) {
      var s = legStart(li);
      leg.obstacles.forEach(function (o) {
        var K = KINDS[o.kind] || KINDS.crate, span = o.span || 1, lanes = [];
        for (var q = o.lane; q < o.lane + span && q < 3; q++) lanes.push(q);
        var h = deckH(s + o.d + 0.01, o.lane);
        _obs.push({ id: 'o' + _obs.length, leg: li, D: s + o.d, lane: o.lane, lanes: lanes, kind: o.kind, cls: K.cls, span: span,
          speed: o.speed || 0, h: h, y0: h + K.y0, y1: h + K.y1, depth: K.depth, width: K.width, moving: !!K.moving,
          from: o.from, osc: o.osc || null, pop: !!K.pop, slide: !!K.slide });
      });
    });
    return _obs;
  }
  /* voidList() → [{ id, leg, D0, D1, lanes, h, trap }] (global) */
  function voidList() {
    if (_voids) return _voids;
    _voids = [];
    legs.forEach(function (leg, li) {
      var s = legStart(li);
      leg.voids.forEach(function (v) {
        var r = roofAtLocal(leg, v.z0 + 0.01);
        _voids.push({ id: 'v' + _voids.length, leg: li, D0: s + v.z0, D1: s + v.z1, lanes: v.lanes.slice(), h: r ? r.h : 0, trap: !!v.trap });
      });
    });
    return _voids;
  }
  // a lane is clear at a row if nothing stands in it (a jumpable thing counts as "over")
  function laneCode(row, l) { return row ? row[1].charAt(l) : '.'; }
  function jumpable(ch) { return ch === 's' || ch === 'c' || ch === 'p' || ch === 't' || ch === 'o' || ch === 'g' || ch === 'x'; }
  function blocked(ch) { return ch !== '.' && !jumpable(ch); }
  function surfaceOk(D, lane) { var sf = surface(D, lane, _deck); return sf.h != null; }

  /* coinList() → [{ id, leg, D, lane, y, run, runPos, runSize }] */
  function coinList() {
    if (_coins) return _coins;
    _coins = [];
    var run = 0;
    function push(li, D, lane, y, list) { list.push({ id: 'c' + (_coins.length + list.length), leg: li, D: D, lane: lane, y: y }); }
    function flush(list) {
      if (list.length < 2) return;
      list.forEach(function (c, q) { c.id = 'c' + _coins.length; c.run = run; c.runPos = q; c.runSize = list.length; _coins.push(c); });
      run++;
    }
    legs.forEach(function (leg, li) {
      var s = legStart(li), rows = leg.rows || [], lane = 1;
      for (var k = 0; k <= rows.length; k++) {
        var a = k === 0 ? 4 : rows[k - 1][0] + 2.5, b = k < rows.length ? rows[k][0] : leg.length - 4, next = rows[k];
        // the lane: stay if the next row lets you through, else the nearest free lane
        if (blocked(laneCode(next, lane))) {
          var best = null;
          [lane - 1, lane + 1, lane - 2, lane + 2].forEach(function (l) { if (best == null && l >= 0 && l <= 2 && !blocked(laneCode(next, l))) best = l; });
          if (best != null) lane = best;
        }
        if (k > 0 && blocked(laneCode(rows[k - 1], lane))) a += 1.5;
        var list = [], end = b - 3.5;
        if (next && jumpable(laneCode(next, lane))) end = b - 4.2;
        for (var d = a; d <= end; d += COIN_STEP) {
          if (!surfaceOk(s + d, lane)) { flush(list); list = []; continue; }
          push(li, s + d, lane, deckH(s + d, lane) + COIN_Y, list);
        }
        // an arc over the jumpable thing ahead
        if (next && jumpable(laneCode(next, lane))) {
          var d0 = b - 3, d1 = b + 4.2, n = 4;
          for (var q = 0; q <= n; q++) {
            var u = q / n, dd = d0 + (d1 - d0) * u, base = Math.max(deckH(s + d0, lane), deckH(s + d1, lane));
            push(li, s + dd, lane, base + COIN_Y + ARC_PEAK * 4 * u * (1 - u), list);
          }
        }
        flush(list);
      }
      // the swings: a line along each swing's forward arc, every lane
      leg.swings.forEach(function (sw) {
        var ref = sw.ref || swingList().filter(function (x) { return x.D0 === s + sw.z0; })[0];
        for (var l = 0; l < 3; l++) {
          var lst = [];
          for (var q2 = 0; q2 < 5; q2++) {
            var th = -0.55 * ref.A + q2 * 0.3 * ref.A, f = swingFeet(ref, th);
            lst.push({ leg: li, D: f.D, lane: l, y: f.y + 1.0 });
          }
          flush(lst);
        }
      });
    });
    _coins.sort(function (x, y) { return x.D - y.D; });
    return _coins;
  }
  /* sparkList() → [{ id, leg, D, lane, y }] */
  function sparkList() {
    if (_sparks) return _sparks;
    _sparks = [];
    legs.forEach(function (leg, li) {
      var s = legStart(li);
      (leg.sparks || []).forEach(function (k) {
        _sparks.push({ id: 's' + _sparks.length, leg: li, D: s + k.d, lane: k.lane, y: deckH(s + k.d, k.lane) + k.y });
      });
    });
    return _sparks;
  }
  swingList();

  // the moving things, as pure functions (CORE's boxes, the auto-pilot's look-ahead and WORLD's meshes agree on them):
  //   a flat slides in while she is 30 → 18 m short of it; a stage lift rises while she is 26 → 18 m short of it;
  //   a swinging sandbag sweeps across the lanes with time t (s).
  function sstep(u) { u = u < 0 ? 0 : u > 1 ? 1 : u; return u * u * (3 - 2 * u); }
  function flatU(o, pD) { return sstep((FLAT_WAKE - (o.D - pD)) / 12); }
  function flatX(o, pD) {
    var to = LANES[o.lane], from = (o.from < 0 || o.from > 2) ? to + (o.from < 0 ? -4.4 : 4.4) : LANES[o.from];
    return from + (to - from) * flatU(o, pD);
  }
  function popU(o, pD) { return sstep((26 - (o.D - pD)) / 8); }
  function bagX(o, t) { var q = o.osc; return LANES[o.lane] * 0.5 + q.amp * Math.sin(q.w * t + q.ph); }
  // the bag hangs on a 4.5 m rope from a fixed pivot: out at the side of its swing it rides higher (WORLD draws it so)
  var BAG_ROPE = 4.5;
  function bagLift(o, t) { var s = clamp((bagX(o, t) - LANES[o.lane] * 0.5) / BAG_ROPE, -0.95, 0.95); return BAG_ROPE * (1 - Math.sqrt(1 - s * s)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  return {
    version: 3,
    legs: legs,
    LANES: LANES, LANDING: LANDING, RUNUP: RUNUP, END_PAD: END_PAD, RAMP_LEN: RAMP_LEN, BARREL_WAKE: BARREL_WAKE, FLAT_WAKE: FLAT_WAKE,
    COIN_STEP: COIN_STEP, COIN_Y: COIN_Y, ARC_PEAK: ARC_PEAK, KINDS: KINDS, SWING: SWING,
    total: TOTAL,
    legStart: legStart, legEnd: legEnd, legAt: legAt,
    surface: surface, deckH: deckH,
    obstacleList: obstacleList, coinList: coinList, sparkList: sparkList, voidList: voidList, swingList: swingList, swingFeet: swingFeet,
    flatU: flatU, flatX: flatX, popU: popU, bagX: bagX, bagLift: bagLift, BAG_ROPE: BAG_ROPE
  };
  }

  window.BCCourse = build(MAIN_LEGS);
  window.BCCourse.encore = build([encoreLeg]);
})();
