/* The Rooftop Pursuit · course description (owned by CORE; read by WORLD and CORE).
 *
 * Units: metres. +x right, +y up, the run goes toward -z: a point at global distance D lies at z = -D.
 * Lanes: index 0 / 1 / 2 at x = -2.2 / 0 / +2.2.
 *
 * Each leg:
 *   name, length (m), speed: [start, end] (m/s, linear along the leg)
 *   roofs:     [{ z0, z1, h }]          roof decks along the leg (distances from the leg start); anything not covered is a GAP
 *   ramps:     [{ z, lane, len? }]       a slanted plank in ONE lane whose TOP end is at d = z, where the higher roof begins,
 *                                         and whose foot is at d = z - len (len defaults to RAMP_LEN). It rises linearly from
 *                                         the roof before it to the roof after it and bridges any gap under it.
 *                                         In the other lanes the higher roof is a wall: jump up (or hit it = crash).
 *   planks:    [{ z0, z1, lane }]        a plank bridge over a gap (too wide to jump): only that lane is safe.
 *   obstacles: [{ d, lane, kind, span?, speed? }]   d = distance from the leg start (the obstacle's near face);
 *                                         span = lanes covered, starting at `lane` and going right (lane 0 span 3 = all lanes);
 *                                         barrel: `speed` m/s toward the player; it sits still at d and starts rolling when the
 *                                         player is BARREL_WAKE metres short of it (CORE wakes it; see NOTES).
 *   coins:     [{ d0, d1, lane, arc? }]  a trail, one coin every COIN_STEP m, COIN_Y above the deck; arc = a jump arc over
 *                                         something (peak ARC_PEAK above the deck at the middle of the trail).
 *   sparks:    [{ d, lane, y }]          the 3 lens sparks (one per leg); y above the deck (over a gap: above the roof before it).
 *
 * Leg n+1 starts LANDING metres after leg n ends: a flat landing roof at the height of the next leg's first roof.
 * Before D = 0 the first roof runs back RUNUP metres (the skylight of the narrow house); after the end the clock-tower
 * ledge runs END_PAD metres at the height of the last roof, then the tower wall.
 *
 * Obstacle kinds (hitbox heights in metres above the deck; depth along the run; WORLD draws them and reports world-space
 * hitboxes, CORE decides the outcome):
 *   low  (jump, or change lane):   chimneyRow, brazier, crate   y 0 - 0.9
 *   high (roll, or change lane):   laundry, beam, sign          y 1.1 - 2.4
 *   full (change lane):            stack, dormer, tank          y 0 - 3
 *   moving low:                    barrel                       y 0 - 0.9, rolls toward the player
 *
 * The helpers below (legStart, surface, obstacleList, coinList, sparkList) are the single source of truth for heights and
 * positions; WORLD may use them directly so that what is drawn is what CORE collides with.
 */
(function () {
  'use strict';

  var LANES = [-2.2, 0, 2.2];
  var LANDING = 20;
  var RUNUP = 40;
  var END_PAD = 14;
  var RAMP_LEN = 6;
  var BARREL_WAKE = 40;
  var COIN_STEP = 2.5;
  var COIN_Y = 0.9;
  var ARC_PEAK = 1.5;

  var KINDS = {
    chimneyRow: { cls: 'low', y0: 0, y1: 0.9, depth: 0.8, width: 1.7 },
    brazier:    { cls: 'low', y0: 0, y1: 0.9, depth: 0.8, width: 1.2 },
    crate:      { cls: 'low', y0: 0, y1: 0.9, depth: 1.0, width: 1.5 },
    barrel:     { cls: 'low', y0: 0, y1: 0.9, depth: 0.9, width: 1.3, moving: true },
    laundry:    { cls: 'high', y0: 1.1, y1: 2.4, depth: 0.3, width: 1.9 },
    beam:       { cls: 'high', y0: 1.1, y1: 2.4, depth: 0.5, width: 1.9 },
    sign:       { cls: 'high', y0: 1.1, y1: 2.4, depth: 0.4, width: 1.7 },
    stack:      { cls: 'full', y0: 0, y1: 3, depth: 1.4, width: 1.7 },
    dormer:     { cls: 'full', y0: 0, y1: 3, depth: 2.2, width: 1.9 },
    tank:       { cls: 'full', y0: 0, y1: 3, depth: 2.0, width: 1.9 }
  };

  // ---------------------------------------------------------------------------------------------------------------
  // Leg 1 · The slate roofs — teaches one move at a time: change lane, jump, roll, a gap, a ramp, a plank. 9 → 11 m/s.
  var leg1 = {
    name: 'The slate roofs', length: 340, speed: [9, 11],
    roofs: [
      { z0: 0, z1: 96, h: 0 },
      { z0: 99.5, z1: 170, h: 0 },        // gap 96–99.5: jump (all lanes)
      { z0: 170, z1: 236, h: 1.2 },       // wall up at 170 (ramp in the middle lane)
      { z0: 246, z1: 300, h: 1.2 },       // gap 236–246: too wide, plank in the left lane
      { z0: 300, z1: 340, h: 0 }          // drop down at 300
    ],
    ramps: [{ z: 170, lane: 1 }],
    planks: [{ z0: 236, z1: 246, lane: 0 }],
    obstacles: [
      { d: 30, lane: 1, kind: 'stack' },                                                       // change lane
      { d: 48, lane: 0, kind: 'chimneyRow' }, { d: 48, lane: 1, kind: 'chimneyRow' }, { d: 48, lane: 2, kind: 'chimneyRow' }, // jump
      { d: 66, lane: 0, kind: 'laundry', span: 3 },                                            // roll
      { d: 84, lane: 0, kind: 'stack' }, { d: 84, lane: 2, kind: 'crate' },                     // middle free (or jump right)
      { d: 115, lane: 1, kind: 'dormer' }, { d: 115, lane: 2, kind: 'dormer' },                 // go left
      { d: 130, lane: 0, kind: 'laundry', span: 2 },                                           // roll left/middle, or go right
      { d: 145, lane: 2, kind: 'stack' }, { d: 145, lane: 1, kind: 'chimneyRow' },              // left free, or jump middle
      { d: 186, lane: 1, kind: 'sign' }, { d: 186, lane: 0, kind: 'crate' },                    // right free
      { d: 205, lane: 1, kind: 'tank' }, { d: 205, lane: 2, kind: 'tank' },                     // go left, toward the plank
      { d: 262, lane: 0, kind: 'chimneyRow' }, { d: 262, lane: 1, kind: 'beam' },               // right free
      { d: 280, lane: 0, kind: 'stack' }, { d: 280, lane: 1, kind: 'brazier' },                 // right free, or jump middle
      { d: 318, lane: 0, kind: 'laundry', span: 3 }                                            // roll
    ],
    coins: [
      { d0: 10, d1: 24, lane: 1 },
      { d0: 34, d1: 44, lane: 0 },
      { d0: 45, d1: 51, lane: 0, arc: true },
      { d0: 72, d1: 80, lane: 1 },
      { d0: 93, d1: 101, lane: 1, arc: true },
      { d0: 106, d1: 122, lane: 0 },
      { d0: 150, d1: 162, lane: 1 },
      { d0: 164, d1: 170, lane: 1 },
      { d0: 178, d1: 194, lane: 2 },
      { d0: 212, d1: 246, lane: 0 },
      { d0: 255, d1: 270, lane: 2 },
      { d0: 286, d1: 296, lane: 2 },
      { d0: 324, d1: 338, lane: 1 }
    ],
    sparks: [{ d: 97.5, lane: 2, y: 2.2 }]
  };

  // ---------------------------------------------------------------------------------------------------------------
  // Leg 2 · The market canopies — rolling barrels, laundry over the stalls, a second plank. 11 → 12.5 m/s.
  var leg2 = {
    name: 'The market canopies', length: 360, speed: [11, 12.5],
    roofs: [
      { z0: 0, z1: 70, h: 0 },
      { z0: 74, z1: 150, h: 0 },          // gap 70–74
      { z0: 150, z1: 210, h: 1.2 },       // wall up at 150 (ramp on the right)
      { z0: 221, z1: 280, h: 1.2 },       // gap 210–221: plank in the middle lane
      { z0: 284, z1: 360, h: 0 }          // gap 280–284 and a drop
    ],
    ramps: [{ z: 150, lane: 2 }],
    planks: [{ z0: 210, z1: 221, lane: 1 }],
    obstacles: [
      { d: 22, lane: 0, kind: 'laundry', span: 2 }, { d: 22, lane: 2, kind: 'stack' },          // roll left/middle
      { d: 60, lane: 1, kind: 'barrel', speed: 4 },                                            // meets you near d 49
      { d: 62, lane: 0, kind: 'crate' }, { d: 62, lane: 2, kind: 'crate' },
      { d: 90, lane: 1, kind: 'sign' }, { d: 90, lane: 0, kind: 'dormer' },                     // roll middle, or go right
      { d: 108, lane: 1, kind: 'chimneyRow' }, { d: 108, lane: 2, kind: 'chimneyRow' },         // jump, or go left
      { d: 125, lane: 0, kind: 'barrel', speed: 5 },                                           // meets you near d 113
      { d: 132, lane: 0, kind: 'laundry', span: 3 },                                           // roll
      { d: 165, lane: 1, kind: 'tank' }, { d: 165, lane: 2, kind: 'beam' },                     // left free, or roll right
      { d: 180, lane: 0, kind: 'chimneyRow' }, { d: 180, lane: 2, kind: 'stack' },              // middle free
      { d: 195, lane: 0, kind: 'dormer' }, { d: 195, lane: 2, kind: 'dormer' },                 // middle, toward the plank
      { d: 236, lane: 1, kind: 'laundry', span: 2 },                                           // roll, or go left
      { d: 256, lane: 1, kind: 'barrel', speed: 4 },                                           // meets you near d 246
      { d: 262, lane: 0, kind: 'crate' }, { d: 262, lane: 2, kind: 'sign' },
      { d: 300, lane: 1, kind: 'stack' }, { d: 300, lane: 0, kind: 'chimneyRow' },              // right free
      { d: 318, lane: 0, kind: 'beam', span: 3 },                                              // roll
      { d: 340, lane: 2, kind: 'crate' },
      { d: 350, lane: 0, kind: 'barrel', speed: 5 }                                            // meets you near d 338
    ],
    coins: [
      { d0: 6, d1: 18, lane: 1 },
      { d0: 30, d1: 44, lane: 0 },
      { d0: 68, d1: 76, lane: 1, arc: true },
      { d0: 96, d1: 104, lane: 2 },
      { d0: 105, d1: 111, lane: 1, arc: true },
      { d0: 140, d1: 150, lane: 2 },
      { d0: 170, d1: 190, lane: 1 },
      { d0: 205, d1: 221, lane: 1 },
      { d0: 240, d1: 254, lane: 0 },
      { d0: 266, d1: 278, lane: 1 },
      { d0: 290, d1: 312, lane: 2 },
      { d0: 344, d1: 358, lane: 1 }
    ],
    sparks: [{ d: 282, lane: 0, y: 1.9 }]
  };

  // ---------------------------------------------------------------------------------------------------------------
  // Leg 3 · The bell-tower approach — two climbs, a long plank, barrels at speed, the clock-tower ledge. 12.5 → 14 m/s.
  var leg3 = {
    name: 'The bell-tower approach', length: 380, speed: [12.5, 14],
    roofs: [
      { z0: 0, z1: 60, h: 0 },
      { z0: 60, z1: 130, h: 1.2 },        // wall up at 60 (ramp on the left)
      { z0: 130, z1: 190, h: 2.4 },       // wall up at 130 (ramp on the right)
      { z0: 194, z1: 250, h: 2.4 },       // gap 190–194
      { z0: 262, z1: 320, h: 2.4 },       // gap 250–262: plank on the right
      { z0: 320, z1: 380, h: 1.2 }        // drop to the clock-tower ledge
    ],
    ramps: [{ z: 60, lane: 0 }, { z: 130, lane: 2 }],
    planks: [{ z0: 250, z1: 262, lane: 2 }],
    obstacles: [
      { d: 20, lane: 1, kind: 'chimneyRow' }, { d: 20, lane: 2, kind: 'tank' },                 // left free, or jump middle
      { d: 40, lane: 0, kind: 'sign' },                                                        // roll left
      { d: 46, lane: 1, kind: 'barrel', speed: 4 },                                            // meets you near d 36
      { d: 78, lane: 0, kind: 'laundry', span: 3 },                                            // roll
      { d: 92, lane: 0, kind: 'stack' }, { d: 92, lane: 1, kind: 'stack' },                     // go right
      { d: 110, lane: 2, kind: 'crate' }, { d: 110, lane: 1, kind: 'beam' },                    // left free
      { d: 125, lane: 1, kind: 'barrel', speed: 5 },                                           // meets you near d 114
      { d: 145, lane: 1, kind: 'dormer' }, { d: 145, lane: 0, kind: 'chimneyRow' },             // right free
      { d: 160, lane: 1, kind: 'laundry', span: 2 },                                           // roll, or go left
      { d: 184, lane: 2, kind: 'barrel', speed: 5 },                                           // meets you near d 173
      { d: 210, lane: 0, kind: 'tank' }, { d: 210, lane: 2, kind: 'tank' },                     // middle
      { d: 222, lane: 1, kind: 'sign' }, { d: 222, lane: 0, kind: 'crate' },                    // roll middle, or go right
      { d: 236, lane: 0, kind: 'stack' }, { d: 236, lane: 1, kind: 'stack' },                   // go right, toward the plank
      { d: 276, lane: 0, kind: 'chimneyRow' },
      { d: 290, lane: 2, kind: 'barrel', speed: 4 },                                           // meets you near d 281
      { d: 296, lane: 0, kind: 'laundry', span: 3 },                                           // roll
      { d: 310, lane: 1, kind: 'dormer' }, { d: 310, lane: 2, kind: 'crate' },                  // left free, or jump right
      { d: 336, lane: 0, kind: 'chimneyRow' }, { d: 336, lane: 1, kind: 'chimneyRow' }, { d: 336, lane: 2, kind: 'chimneyRow' }, // jump
      { d: 350, lane: 0, kind: 'beam', span: 2 }, { d: 350, lane: 2, kind: 'stack' }            // roll left/middle
    ],
    coins: [
      { d0: 4, d1: 16, lane: 0 },
      { d0: 26, d1: 36, lane: 0 },
      { d0: 54, d1: 60, lane: 0 },
      { d0: 64, d1: 74, lane: 1 },
      { d0: 98, d1: 106, lane: 2 },
      { d0: 116, d1: 130, lane: 2 },
      { d0: 150, d1: 158, lane: 2 },
      { d0: 188, d1: 196, lane: 1, arc: true },
      { d0: 214, d1: 220, lane: 1 },
      { d0: 240, d1: 262, lane: 2 },
      { d0: 300, d1: 308, lane: 0 },
      { d0: 356, d1: 378, lane: 1 }
    ],
    sparks: [{ d: 192, lane: 1, y: 2.2 }]
  };

  var legs = [leg1, leg2, leg3];

  // ---------------------------------------------------------------------------------------------------------------
  // Helpers (pure; no THREE)
  function legStart(i) {
    var s = 0;
    for (var k = 0; k < i && k < legs.length; k++) s += legs[k].length + LANDING;
    return s;
  }
  function legEnd(i) { return legStart(i) + legs[i].length; }
  var TOTAL = legEnd(legs.length - 1);

  // The leg a distance belongs to (the landing roof before leg n+1 counts as leg n+1)
  function legAt(D) {
    for (var i = 0; i < legs.length; i++) if (D < legEnd(i)) return i;
    return legs.length - 1;
  }

  function roofAtLocal(leg, d) {
    for (var k = 0; k < leg.roofs.length; k++) {
      var r = leg.roofs[k];
      if (d >= r.z0 && d < r.z1) return r;
    }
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
  function heightAtLocal(leg, d) {   // deck height, ignoring ramps/planks (gap: null)
    var r = roofAtLocal(leg, d);
    return r ? r.h : null;
  }

  /* surface(D, lane) → { h, kind, D0, D1, nearH, farH }
   *   kind: 'roof' | 'ramp' | 'plank' | 'landing' | 'runup' | 'ledge' | 'gap'
   *   gap: h = null, nearH/farH = heights of the roofs before/after, D0/D1 = gap extent (global). */
  // out (optional): an object to fill instead of a new one (the game loop calls this thousands of times a second)
  function S(out, h, kind, D0, D1, nearH, farH, slope) {
    var o = out || {};
    o.h = h; o.kind = kind; o.D0 = D0; o.D1 = D1; o.nearH = nearH; o.farH = farH; o.slope = slope;
    return o;
  }
  function surface(D, lane, out) {
    if (D < 0) return S(out, legs[0].roofs[0].h, 'runup');
    if (D >= TOTAL) {
      var lr = legs[legs.length - 1].roofs;
      return S(out, lr[lr.length - 1].h, 'ledge');
    }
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
      var r = roofAtLocal(leg, d);
      if (r) return S(out, r.h, 'roof', s + r.z0, s + r.z1);
      var rb = roofBefore(leg, d), ra = roofAfter(leg, d);
      return S(out, null, 'gap', s + rb.z1, s + ra.z0, rb.h, ra.h);
    }
    var last = legs[legs.length - 1].roofs;
    return S(out, last[last.length - 1].h, 'ledge');
  }

  // Deck height used to place things (gap → the roof before it); no allocation
  var _deck = {};
  function deckH(D, lane) {
    var sf = surface(D, lane, _deck);
    return sf.h != null ? sf.h : sf.nearH;
  }

  var _obs = null, _coins = null, _sparks = null;
  /* obstacleList() → [{ id, leg, D, lane, lanes:[...], kind, cls, span, speed, h, y0, y1, depth, width }]
   *   D = global distance of the near face; h = deck height there; y0/y1 = world heights (h + kind y). */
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
          speed: o.speed || 0, h: h, y0: h + K.y0, y1: h + K.y1, depth: K.depth, width: K.width, moving: !!K.moving });
      });
    });
    return _obs;
  }
  /* coinList() → [{ id, leg, D, lane, y, run, runPos, runSize }]   y = world height of the coin centre;
   *   run = index of the coin run (one entry of a leg's coins[]), runPos = 0… along it, runSize = coins in the run. */
  function coinList() {
    if (_coins) return _coins;
    _coins = [];
    var run = 0;
    legs.forEach(function (leg, li) {
      var s = legStart(li);
      leg.coins.forEach(function (c) {
        var n = Math.max(1, Math.round((c.d1 - c.d0) / COIN_STEP));
        for (var q = 0; q <= n; q++) {
          var d = c.d0 + (c.d1 - c.d0) * q / n, u = q / n;
          var base = c.arc ? Math.max(deckH(s + c.d0, c.lane), deckH(s + c.d1, c.lane)) : deckH(s + d, c.lane);
          var y = base + COIN_Y + (c.arc ? ARC_PEAK * 4 * u * (1 - u) : 0);
          _coins.push({ id: 'c' + _coins.length, leg: li, D: s + d, lane: c.lane, y: y, run: run, runPos: q, runSize: n + 1 });
        }
        run++;
      });
    });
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

  window.RPCourse = {
    version: 1,
    legs: legs,
    LANES: LANES, LANDING: LANDING, RUNUP: RUNUP, END_PAD: END_PAD, RAMP_LEN: RAMP_LEN, BARREL_WAKE: BARREL_WAKE,
    COIN_STEP: COIN_STEP, COIN_Y: COIN_Y, ARC_PEAK: ARC_PEAK, KINDS: KINDS,
    total: TOTAL,
    legStart: legStart, legEnd: legEnd, legAt: legAt,
    surface: surface, deckH: deckH,
    obstacleList: obstacleList, coinList: coinList, sparkList: sparkList
  };
})();
