/* The Frozen Descent · course description (window.FDCourse; read by fd-world.js and fd-core.js).
 *
 * Units: metres. +x right, +y up, the run goes toward -z: a point at global distance D lies at z = -D (the world module
 * tilts the whole slope downhill when it draws it; the physics stay flat). Lanes 0 / 1 / 2 at x = -2.2 / 0 / +2.2.
 *
 * Each leg: name, length, speed [start, end] (m/s), and lists built by the little builder below:
 *   roofs     [{ z0, z1, h }]           snow ground (distances from the leg start); not covered = a crevasse (GAP)
 *   kickers   [{ d, lanes, len, h }]    a snow ramp whose lip is at d: rises h over len, then the ground drops back:
 *                                       the sled is thrown into the air (KICK_V). Tricks are only possible off a kicker.
 *   planks    [{ z0, z1, lane, kind }]  a bridge over a gap, safe in that lane only ('wood' footbridge or 'stone' bridge)
 *   voids     [{ d0, d1, lane }]        a lane that falls away (a cliff edge): the ground stops there
 *   ice       [{ d0, d1, lanes }]       sheet ice: a lane change there is slower and slides past the lane a little
 *   gusts     [{ d, dir }]              a gust of wind at d pushes the sled one lane (dir -1 left, +1 right); the core
 *                                       warns ~1.3 s ahead with blowing snow
 *   obstacles [{ d, lane, kind, span?, speed?, len? }]
 *   coins     [{ d0, d1, lane, arc? }]
 *   sparks    [{ d, lane, y }]          one lost sled-bell per leg (the "sparks" of the pursuit)
 *
 * Obstacle kinds (hitbox heights above the deck; WORLD draws them, CORE decides the outcome):
 *   low  (jump):       drift, log, iceBlock               y 0 – 0.6/0.7
 *   high (duck):       branch, curtain, arch              y 0.78 – 2.8+
 *   full (lane):       rock, pine, boulder, icicle, iceWall (len = its depth)
 *   moving low:        tumbler (a rolling snowball, comes up the slope at `speed` once woken)
 * Seated rider: 1.15 m tall; ducked flat on the sled: 0.62 m.
 */
(function () {
  'use strict';

  var LANES = [-2.2, 0, 2.2];
  var LANDING = 20;
  var RUNUP = 40;
  var END_PAD = 26;          // the run-out to the shepherds' hut
  var RAMP_LEN = 6;
  var KICK_LEN = 5.5, KICK_H = 1.0;
  var BARREL_WAKE = 46;      // a tumbler starts rolling when the sled is this far from it
  var COIN_STEP = 2.6;
  var COIN_Y = 0.75;
  var ARC_PEAK = 1.4;

  var KINDS = {
    drift:    { cls: 'low', y0: 0, y1: 0.7, depth: 1.4, width: 1.9 },
    log:      { cls: 'low', y0: 0, y1: 0.6, depth: 0.7, width: 2.0 },
    iceBlock: { cls: 'low', y0: 0, y1: 0.7, depth: 1.0, width: 1.7 },
    tumbler:  { cls: 'low', y0: 0, y1: 0.95, depth: 1.0, width: 1.5, moving: true },   // (12-12) as drawn: a 1 m snowball
    branch:   { cls: 'high', y0: 0.78, y1: 2.8, depth: 0.5, width: 2.1 },
    curtain:  { cls: 'high', y0: 0.78, y1: 4.0, depth: 0.6, width: 2.1 },
    arch:     { cls: 'high', y0: 0.78, y1: 4.0, depth: 1.2, width: 2.1 },
    rock:     { cls: 'full', y0: 0, y1: 3, depth: 1.6, width: 1.9 },
    pine:     { cls: 'full', y0: 0, y1: 6, depth: 1.2, width: 1.5 },
    boulder:  { cls: 'full', y0: 0, y1: 3, depth: 2.0, width: 2.0 },
    icicle:   { cls: 'full', y0: 0, y1: 3, depth: 0.9, width: 1.4, falls: true },
    iceWall:  { cls: 'full', y0: 0, y1: 4, depth: 8, width: 2.0 }
  };

  // ---------------------------------------------------------------------------------------------------------------
  // A tiny builder: a cursor `d` moves along the leg in seconds of riding (converted with the leg's speed there), so a
  // pattern always gives the same reading time whatever the speed.
  function Leg(name, length, speed) {
    this.leg = { name: name, length: length, speed: speed, roofs: [{ z0: 0, z1: length, h: 0 }], kickers: [], planks: [],
      voids: [], ice: [], gusts: [], obstacles: [], coins: [], sparks: [] };
    this.d = 0;
  }
  Leg.prototype.v = function (d) { var L = this.leg; return L.speed[0] + (L.speed[1] - L.speed[0]) * Math.max(0, Math.min(1, d / L.length)); };
  Leg.prototype.wait = function (sec) { this.d += this.v(this.d) * sec; this.d = Math.round(this.d * 10) / 10; return this; };
  Leg.prototype.go = function (d) { this.d = d; return this; };
  Leg.prototype.ob = function (kind, lane, o) {
    var e = { d: this.d + ((o && o.dd) || 0), lane: lane, kind: kind };
    if (o) { if (o.span) e.span = o.span; if (o.speed) e.speed = o.speed; if (o.len) e.len = o.len; }
    this.leg.obstacles.push(e);
    return this;
  };
  Leg.prototype.row = function (kind, lanes, o) { var s = this; lanes.forEach(function (l) { s.ob(kind, l, o); }); return this; };
  Leg.prototype.coin = function (dd0, dd1, lane, arc) { this.leg.coins.push({ d0: this.d + dd0, d1: this.d + dd1, lane: lane, arc: !!arc }); return this; };
  Leg.prototype.bell = function (dd, lane, y) { this.leg.sparks.push({ d: this.d + dd, lane: lane, y: y }); return this; };
  Leg.prototype.iceAt = function (dd0, len, lanes) { this.leg.ice.push({ d0: this.d + dd0, d1: this.d + dd0 + len, lanes: lanes || [0, 1, 2] }); return this; };
  Leg.prototype.kick = function (lanes, o) { this.leg.kickers.push({ d: this.d, lanes: lanes, len: (o && o.len) || KICK_LEN, h: (o && o.h) || KICK_H }); return this; };
  Leg.prototype.gust = function (dir) { this.leg.gusts.push({ d: this.d, dir: dir }); return this; };
  Leg.prototype.voidLane = function (lane, dd0, len) { this.leg.voids.push({ d0: this.d + dd0, d1: this.d + dd0 + len, lane: lane }); return this; };
  // a crevasse (all lanes) w metres wide at the cursor; drop = how much lower the far side is
  Leg.prototype.gap = function (w, drop, plank) {
    var R = this.leg.roofs, last = R[R.length - 1], h = last.h, z0 = this.d, z1 = this.d + w;
    last.z1 = z0;
    R.push({ z0: z1, z1: this.leg.length, h: h - (drop || 0) });
    if (plank) this.leg.planks.push({ z0: z0, z1: z1, lane: plank.lane, kind: plank.kind || 'wood' });
    return this;
  };
  // the leg ends a short run-out after the last pattern
  Leg.prototype.done = function () {
    var L = this.leg, R = L.roofs;
    L.length = Math.ceil(this.d + 22);
    R[R.length - 1].z1 = L.length;
    return L;
  };
  // a step down (a terrace edge): ground after d is `drop` lower
  Leg.prototype.step = function (drop) {
    var R = this.leg.roofs, last = R[R.length - 1];
    last.z1 = this.d;
    R.push({ z0: this.d, z1: this.leg.length, h: last.h - drop });
    return this;
  };

  // ---------------------------------------------------------------------------------------------------------------
  // Leg 1 · The Observatory Slope — open snow under the dome. Rocks (change lane), drifts (jump), then sheet ice.
  var b = new Leg('The Observatory Slope', 560, [12, 14]);
  b.go(18).coin(0, 14, 1);
  b.wait(1.6).ob('rock', 1).coin(4, 14, 0);
  b.wait(1.9).ob('rock', 0).coin(4, 12, 1);
  b.wait(1.9).row('drift', [0, 1, 2]).coin(-3, 3, 1, true);
  b.wait(1.8).row('rock', [0, 2]).coin(-10, 6, 1);
  b.wait(1.6).ob('drift', 1).ob('rock', 2).coin(4, 14, 0);
  b.wait(1.6).row('drift', [0, 1, 2]).bell(0.7, 2, 2.0).coin(-3, 3, 0, true);
  b.wait(1.5).ob('rock', 1).ob('rock', 2);
  b.wait(1.4).ob('rock', 0).ob('drift', 1).coin(-8, 4, 2);
  // the ice: first an open sheet to feel it (coins zig-zag), then rocks on the ice
  b.wait(1.8).iceAt(0, 70).coin(4, 14, 1).coin(20, 30, 0).coin(36, 46, 2);
  b.wait(4.2).ob('rock', 2).ob('rock', 1).coin(4, 14, 0);
  b.wait(1.8).ob('rock', 0).coin(-6, 6, 1);
  b.wait(1.6).row('drift', [0, 1, 2]).coin(-3, 3, 1, true);
  b.wait(1.6).ob('rock', 1).iceAt(-4, 46, [0, 1, 2]).coin(4, 16, 2);
  b.wait(1.5).ob('rock', 2).ob('drift', 0).coin(-6, 4, 1);
  b.wait(1.4).ob('rock', 0).ob('rock', 1);
  b.wait(1.5).row('drift', [0, 1, 2]);
  b.wait(1.4).ob('rock', 1).ob('drift', 2).coin(3, 14, 0);
  b.wait(1.4).ob('rock', 0).ob('rock', 2).coin(-8, 6, 1);
  b.wait(1.3).ob('drift', 0).ob('drift', 1).ob('rock', 2);
  b.wait(1.5).coin(0, 16, 1);
  var leg1 = b.done();

  // ---------------------------------------------------------------------------------------------------------------
  // Leg 2 · The Pine Forest — pines, fallen logs (jump), low branches (duck: new), snow ramps with tricks (new).
  b = new Leg('The Pine Forest', 640, [14, 16]);
  b.go(20).coin(0, 12, 1);
  b.wait(1.4).row('pine', [0, 2]).coin(-8, 4, 1);
  b.wait(1.7).row('log', [0], { span: 3 }).coin(-3, 3, 1, true);
  // duck, taught alone
  b.wait(2.0).row('branch', [0], { span: 3 }).coin(-6, 2, 1);
  b.wait(1.9).ob('pine', 1).ob('branch', 0).coin(-6, 6, 2);
  b.wait(1.7).ob('branch', 1, { span: 2 }).ob('pine', 0).coin(-4, 4, 2);
  // the first ramp: all three lanes, a long clear landing, coins in the air
  b.wait(2.0).kick([0, 1, 2]).coin(1, 15, 1, true).wait(2.6);
  b.wait(0.2).row('pine', [0, 2]);
  b.wait(1.5).row('log', [0], { span: 3 });
  b.wait(1.6).row('branch', [0], { span: 3 }).coin(4, 14, 0);
  b.wait(1.6).ob('pine', 1).ob('pine', 2);
  // a ramp in one lane, a lost bell high above it
  b.wait(1.6).kick([0]).bell(7, 0, 3.0).coin(1, 13, 0, true).row('pine', [1, 2], { dd: 3 }).wait(2.4);
  b.wait(0.4).ob('log', 1, { span: 2 }).ob('pine', 0);
  b.wait(1.5).ob('branch', 0, { span: 2 }).ob('pine', 2).coin(-5, 4, 1);
  b.wait(1.5).ob('pine', 1).ob('log', 2).coin(3, 12, 0);
  b.wait(1.4).ob('pine', 0).ob('branch', 1).ob('pine', 2);
  b.wait(1.7).kick([0, 1, 2]).coin(1, 15, 2, true).wait(2.6);
  b.wait(0.2).ob('pine', 1).ob('log', 0);
  b.wait(1.4).row('branch', [0], { span: 3 });
  b.wait(1.4).ob('pine', 0).ob('pine', 1).coin(-6, 6, 2);
  b.wait(1.4).ob('log', 2).ob('branch', 1).ob('pine', 0);
  b.wait(1.4).ob('pine', 2).ob('log', 0, { span: 2 });
  b.wait(1.3).ob('branch', 0).ob('pine', 1).coin(3, 12, 2);
  b.wait(1.5).kick([1]).row('pine', [0, 2], { dd: -2 }).coin(1, 13, 1, true).wait(2.5);
  b.wait(0.3).row('log', [0], { span: 3 });
  b.wait(1.5).coin(0, 12, 1);
  var leg2 = b.done();

  // ---------------------------------------------------------------------------------------------------------------
  // Leg 3 · The Ice Cave — blue ice; icicles that fall where their shadow grows (new), narrow passages, ice curtains,
  // and the frozen waterfall.
  b = new Leg('The Ice Cave', 640, [15, 17]);
  b.go(22).coin(0, 12, 1);
  b.wait(1.4).ob('iceBlock', 1).coin(3, 12, 0);
  // icicles, one at a time
  b.wait(2.0).ob('icicle', 0).coin(-8, 6, 1);
  b.wait(1.9).ob('icicle', 1).coin(-8, 6, 2);
  b.wait(1.8).ob('icicle', 2).ob('icicle', 1, { dd: 6 }).coin(-6, 10, 0);
  // the first narrow passage: walls left and right, the middle only
  b.wait(2.0).ob('iceWall', 0, { len: 26 }).ob('iceWall', 2, { len: 26 }).coin(0, 24, 1);
  b.wait(0.6).ob('iceBlock', 1);
  b.wait(1.0).iceAt(10, 40);
  b.wait(1.3).ob('curtain', 0, { span: 3 }).coin(4, 14, 2);
  b.wait(1.7).ob('icicle', 2).ob('iceBlock', 0).coin(-4, 6, 1);
  b.wait(1.5).ob('icicle', 0).ob('icicle', 1);
  b.wait(1.6).ob('curtain', 1, { span: 2 }).ob('iceWall', 0, { len: 10 }).coin(-2, 8, 2);
  // the frozen waterfall: a wall of ice with one way through, a bell behind the curtain
  b.wait(2.0).ob('iceWall', 0, { len: 18 }).ob('iceWall', 2, { len: 18 }).ob('curtain', 1, { dd: 9 }).bell(14, 1, 0.5).coin(0, 6, 1);
  b.wait(2.0).iceAt(0, 50).ob('icicle', 1, { dd: 8 }).coin(0, 6, 1).coin(14, 24, 0);
  b.wait(1.9).ob('iceBlock', 0).ob('iceBlock', 1).ob('icicle', 2);
  b.wait(1.5).ob('icicle', 0).ob('curtain', 1).coin(3, 12, 2);
  b.wait(1.5).ob('iceWall', 2, { len: 22 }).ob('icicle', 0, { dd: 4 }).ob('iceBlock', 1, { dd: 14 }).coin(16, 26, 0);
  b.wait(2.0).ob('curtain', 0, { span: 3 });
  b.wait(1.4).ob('icicle', 1).ob('icicle', 2).coin(-6, 6, 0);
  b.wait(1.4).ob('iceWall', 0, { len: 12 }).ob('iceBlock', 1).coin(2, 10, 2);
  b.wait(1.7).ob('icicle', 0).ob('icicle', 2).coin(-4, 10, 1);
  b.wait(1.3).ob('curtain', 1).ob('iceBlock', 2).ob('icicle', 0, { dd: 2 });
  b.wait(1.6).coin(0, 14, 1);
  var leg3 = b.done();

  // ---------------------------------------------------------------------------------------------------------------
  // Leg 4 · The Stone Bridge — out of the cave onto the Chasm Pass: a cliff edge on the right, gusts of wind (new) that
  // push the sled a lane, the narrow old stone bridge, and the gap jump over the chasm.
  b = new Leg('The Stone Bridge', 700, [16, 18]);
  b.go(20).coin(0, 12, 1);
  b.wait(1.2).ob('boulder', 1).coin(4, 12, 0);
  // the cliff: lane 2 falls away; a first gust pushes left, harmless, to teach it
  b.wait(1.6).voidLane(2, 0, 120).gust(-1).coin(4, 16, 0);
  b.wait(2.2).ob('boulder', 0).coin(-6, 6, 1);
  b.wait(1.9).gust(1).coin(-14, -2, 0);
  b.wait(1.5).ob('drift', 0).ob('drift', 1);
  b.wait(1.6).ob('arch', 0, { span: 2 }).coin(-4, 6, 0);
  b.wait(1.4).ob('boulder', 1).coin(-6, 6, 0);
  // the stone bridge: the middle lane only, 52 m long, a drift of snow on its old stones half way across
  b.wait(2.4).gap(52, 0, { lane: 1, kind: 'stone' }).coin(2, 22, 1).wait(1.5).ob('drift', 1).coin(8, 24, 1).wait(1.5);
  b.wait(0.7).ob('drift', 1).coin(-3, 3, 1, true);
  b.wait(1.4).row('boulder', [0, 2]).coin(-4, 6, 1);
  b.wait(1.5).voidLane(0, 0, 90).gust(-1).coin(4, 14, 2);
  b.wait(1.7).ob('boulder', 2).coin(-6, 4, 1);
  b.wait(1.5).ob('arch', 1, { span: 2 });
  b.wait(1.4).gust(-1).ob('drift', 2, { dd: 8 }).coin(0, 12, 2);
  b.wait(1.4).ob('boulder', 1);
  // the chasm: a ramp across the road and a gap that cannot be crossed without it; the bell above the gap
  b.wait(2.0).kick([0, 1, 2], { h: 1.2, len: 6 }).bell(8, 1, 3.4).gap(9, 2.5).coin(1, 15, 0, true).wait(2.8);
  b.wait(0.4).ob('boulder', 0).ob('drift', 1).coin(-4, 6, 2);
  b.wait(1.4).ob('arch', 0, { span: 3 });
  b.wait(1.4).ob('boulder', 1).ob('boulder', 2).coin(-6, 6, 0);
  b.wait(1.3).coin(0, 12, 1);
  var leg4 = b.done();

  // ---------------------------------------------------------------------------------------------------------------
  // Leg 5 · The Avalanche — the courier's crossing wakes the mountain. Rolling snowballs (new), everything mixed, fast,
  // down to the shepherds' hut.
  b = new Leg('The Avalanche', 800, [17, 20.5]);
  b.go(26).coin(0, 14, 1);
  b.wait(1.4).ob('rock', 1).coin(4, 12, 0);
  b.wait(1.6).ob('tumbler', 1, { speed: 5 }).coin(-8, 4, 0);
  b.wait(1.7).row('pine', [0, 2]).coin(-6, 6, 1);
  b.wait(1.5).row('log', [0], { span: 3 });
  b.wait(1.5).ob('tumbler', 0, { speed: 6 }).ob('rock', 2);
  b.wait(1.5).row('branch', [0], { span: 3 }).coin(4, 14, 2);
  b.wait(1.6).kick([0, 1, 2]).gap(7, 1.5).coin(1, 14, 1, true).bell(9, 1, 3.1).wait(2.6);
  b.wait(0.3).ob('pine', 1).ob('drift', 2);
  b.wait(1.4).ob('tumbler', 2, { speed: 6 }).ob('pine', 0).coin(-6, 4, 1);
  b.wait(1.4).ob('branch', 1, { span: 2 }).ob('rock', 0).coin(-4, 6, 2);
  b.wait(1.4).iceAt(0, 40).ob('rock', 1).coin(4, 14, 0);
  b.wait(1.5).ob('rock', 0).ob('drift', 2).coin(-4, 8, 1);
  b.wait(1.4).ob('tumbler', 1, { speed: 6 });
  b.wait(1.3).row('log', [0], { span: 3 }).coin(-3, 3, 1, true);
  b.wait(1.4).ob('pine', 2).ob('branch', 0, { span: 2 });
  // (12-12 audit) a snowball rolls up the slope toward the sled: placed 20 m on, it meets her about 10 m after the boulder
  // (at dd 10 it arrived beside the boulder, a wall across two lanes right after the duck)
  b.wait(1.4).ob('boulder', 1).ob('tumbler', 0, { speed: 5, dd: 20 }).coin(4, 12, 2);
  b.wait(1.5).kick([1]).row('rock', [0, 2], { dd: -1 }).coin(1, 13, 1, true).wait(2.4);
  b.wait(0.3).row('drift', [0, 1, 2]);
  b.wait(1.3).ob('pine', 0).ob('pine', 1).coin(-6, 6, 2);
  b.wait(1.3).ob('tumbler', 2, { speed: 6 }).ob('log', 0, { span: 2 });
  b.wait(1.4).row('branch', [0], { span: 3 }).coin(3, 12, 1);
  b.wait(1.3).ob('rock', 1).ob('drift', 0).coin(-4, 6, 2);
  b.wait(1.3).ob('pine', 2).ob('tumbler', 1, { speed: 5 });
  b.wait(1.4).row('log', [0], { span: 3 });
  b.wait(1.4).coin(0, 20, 1);
  var leg5 = b.done();

  var legs = [leg1, leg2, leg3, leg4, leg5];

  // ---------------------------------------------------------------------------------------------------------------
  // Helpers (pure; no THREE)
  var STARTS = [];
  (function () { var s = 0; for (var k = 0; k < legs.length; k++) { STARTS.push(s); s += legs[k].length + LANDING; } })();
  function legStart(i) { return STARTS[Math.max(0, Math.min(legs.length - 1, i))]; }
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

  function S(out, h, kind, D0, D1, nearH, farH, slope) {
    var o = out || {};
    o.h = h; o.kind = kind; o.D0 = D0; o.D1 = D1; o.nearH = nearH; o.farH = farH; o.slope = slope;
    return o;
  }
  function lastH() { var lr = legs[legs.length - 1].roofs; return lr[lr.length - 1].h; }
  /* surface(D, lane, out) → { h, kind, D0, D1, nearH, farH, slope }
   *   kind: 'roof' | 'kicker' | 'plank' | 'landing' | 'runup' | 'ledge' | 'gap' (h = null) */
  // the whole run goes downhill: every height drops SLOPE metres per metre of distance (the physics see it too, so the air
  // off a ramp is longer and the camera looks down the fall line)
  var SLOPE = 0.1;
  // each leg carries on from the height where the one before ended (a leg that dropped down a step stays down)
  var BASE = [0];
  for (var bi = 1; bi < legs.length; bi++) { var pr = legs[bi - 1].roofs; BASE.push(BASE[bi - 1] + pr[pr.length - 1].h - legs[bi].roofs[0].h); }
  function slopeAt(D) { return -SLOPE * D + BASE[legAt(D)]; }
  function surface(D, lane, out) {
    var o = surface0(D, lane, out), off = slopeAt(D);
    if (o.h != null) o.h += off;
    if (o.nearH != null) o.nearH += off;
    if (o.farH != null) o.farH += off;
    return o;
  }
  function surface0(D, lane, out) {
    if (D < 0) return S(out, legs[0].roofs[0].h, 'runup');
    if (D >= TOTAL) return S(out, lastH(), 'ledge');
    for (var i = 0; i < legs.length; i++) {
      var s = STARTS[i], leg = legs[i];
      if (D < s) return S(out, leg.roofs[0].h, 'landing');
      if (D >= s + leg.length) continue;
      var d = D - s, k;
      for (k = 0; k < leg.voids.length; k++) {
        var v = leg.voids[k];
        if (v.lane === lane && d >= v.d0 && d < v.d1) { var vh = heightAtLocal(leg, d); if (vh == null) vh = roofBefore(leg, d).h; return S(out, null, 'gap', s + v.d0, s + v.d1, vh, vh); }
      }
      for (k = 0; k < leg.kickers.length; k++) {
        var kk = leg.kickers[k];
        if (d >= kk.d - kk.len && d < kk.d && kk.lanes.indexOf(lane) >= 0) {
          var base = heightAtLocal(leg, kk.d - 0.01); if (base == null) base = roofBefore(leg, kk.d).h;
          return S(out, base + kk.h * (d - (kk.d - kk.len)) / kk.len, 'kicker', s + kk.d - kk.len, s + kk.d, undefined, undefined, kk.h / kk.len);
        }
      }
      for (k = 0; k < leg.planks.length; k++) {
        var pk = leg.planks[k];
        if (pk.lane === lane && d >= pk.z0 && d < pk.z1) {
          var a = roofBefore(leg, pk.z0).h, bb = roofAfter(leg, pk.z1).h;
          return S(out, a + (bb - a) * (d - pk.z0) / (pk.z1 - pk.z0), 'plank', s + pk.z0, s + pk.z1);
        }
      }
      var r = roofAtLocal(leg, d);
      if (r) return S(out, r.h, 'roof', s + r.z0, s + r.z1);
      var rb = roofBefore(leg, d), ra = roofAfter(leg, d);
      return S(out, null, 'gap', s + rb.z1, s + ra.z0, rb.h, ra.h);
    }
    return S(out, lastH(), 'ledge');
  }
  var _deck = {};
  function deckH(D, lane) {
    var sf = surface(D, lane, _deck);
    return sf.h != null ? sf.h : sf.nearH;
  }
  // ground height ignoring kickers and voids (for placing scenery)
  function groundH(D) { return groundH0(D) + slopeAt(D); }
  function groundH0(D) {
    if (D < 0) return legs[0].roofs[0].h;
    if (D >= TOTAL) return lastH();
    var i = legAt(D), leg = legs[i], d = D - STARTS[i];
    if (d < 0) return leg.roofs[0].h;
    var h = heightAtLocal(leg, d);
    return h != null ? h : roofBefore(leg, d).h;
  }
  function iceAt(D, lane) {
    if (D < 0 || D >= TOTAL) return false;
    var i = legAt(D), leg = legs[i], d = D - STARTS[i];
    for (var k = 0; k < leg.ice.length; k++) { var q = leg.ice[k]; if (d >= q.d0 && d < q.d1 && q.lanes.indexOf(lane) >= 0) return true; }
    return false;
  }

  var _obs = null, _coins = null, _sparks = null, _gusts = null, _ice = null, _kick = null;
  function obstacleList() {
    if (_obs) return _obs;
    _obs = [];
    legs.forEach(function (leg, li) {
      var s = STARTS[li];
      leg.obstacles.forEach(function (o) {
        var K = KINDS[o.kind] || KINDS.rock, span = o.span || 1, lanes = [];
        for (var q = o.lane; q < o.lane + span && q < 3; q++) lanes.push(q);
        var h = deckH(s + o.d + 0.01, o.lane);
        _obs.push({ id: 'o' + _obs.length, leg: li, D: s + o.d, lane: o.lane, lanes: lanes, kind: o.kind, cls: K.cls, span: span,
          speed: o.speed || 0, h: h, y0: h + K.y0, y1: h + K.y1, depth: o.len || K.depth, width: K.width, moving: !!K.moving, falls: !!K.falls });
      });
    });
    _obs.sort(function (a, b2) { return a.D - b2.D; });
    _obs.forEach(function (o, i) { o.id = 'o' + i; });
    return _obs;
  }
  function coinList() {
    if (_coins) return _coins;
    _coins = [];
    var run = 0;
    legs.forEach(function (leg, li) {
      var s = STARTS[li];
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
  function sparkList() {
    if (_sparks) return _sparks;
    _sparks = [];
    legs.forEach(function (leg, li) {
      var s = STARTS[li];
      (leg.sparks || []).forEach(function (k) {
        _sparks.push({ id: 's' + _sparks.length, leg: li, D: s + k.d, lane: k.lane, y: groundH(s + k.d) + k.y });
      });
    });
    return _sparks;
  }
  function gustList() {
    if (_gusts) return _gusts;
    _gusts = [];
    legs.forEach(function (leg, li) { leg.gusts.forEach(function (g) { _gusts.push({ id: 'g' + _gusts.length, leg: li, D: STARTS[li] + g.d, dir: g.dir }); }); });
    return _gusts;
  }
  function iceList() {
    if (_ice) return _ice;
    _ice = [];
    legs.forEach(function (leg, li) { leg.ice.forEach(function (q) { _ice.push({ leg: li, D0: STARTS[li] + q.d0, D1: STARTS[li] + q.d1, lanes: q.lanes }); }); });
    return _ice;
  }
  function kickerList() {
    if (_kick) return _kick;
    _kick = [];
    legs.forEach(function (leg, li) {
      leg.kickers.forEach(function (k) {
        var base = groundH(STARTS[li] + k.d - 0.01);
        _kick.push({ leg: li, D: STARTS[li] + k.d, D0: STARTS[li] + k.d - k.len, lanes: k.lanes, len: k.len, h: k.h, base: base });
      });
    });
    return _kick;
  }

  window.FDCourse = {
    version: 1,
    legs: legs,
    LANES: LANES, LANDING: LANDING, RUNUP: RUNUP, END_PAD: END_PAD, RAMP_LEN: RAMP_LEN, BARREL_WAKE: BARREL_WAKE,
    KICK_LEN: KICK_LEN, KICK_H: KICK_H, SLOPE: SLOPE, slopeAt: slopeAt,
    COIN_STEP: COIN_STEP, COIN_Y: COIN_Y, ARC_PEAK: ARC_PEAK, KINDS: KINDS,
    total: TOTAL,
    legStart: legStart, legEnd: legEnd, legAt: legAt,
    surface: surface, deckH: deckH, groundH: groundH, iceAt: iceAt,
    obstacleList: obstacleList, coinList: coinList, sparkList: sparkList, gustList: gustList, iceList: iceList, kickerList: kickerList
  };
})();
