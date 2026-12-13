/* The Rooftop Pursuit · the two runners (owned by ACTORS).
 *
 *   BCActors.hermes(THREE, opts) and BCActors.scout(THREE, opts) → actor
 *     actor.group              Object3D that CORE places and moves (feet at its origin, facing -z, the run direction).
 *     actor.setState(name, o)  base states and short overlays (see STATES below); o: { onEnd, onGrab, side, height, fade,
 *                              target, restart, blend }
 *     actor.update(dt, ctx)    ctx: { speed (m/s forward; else measured from group motion), groundY (world y of the roof
 *                              under the actor, for the soft shadow), time }
 *     actor.height             metres (Hermes ~1.84, the scout ~1.75)
 *     actor.state, actor.overlay, actor.stateTime, actor.isDone(), actor.durations, actor.setOpacity(a), actor.dispose()
 *     scout only: actor.spyglass, actor.spyglassWorldPosition(out), actor.hideSpyglass(), actor.showSpyglass()
 *     hermes only: actor.spyglass (the one he raises in "victory")
 *   gestures (pass 2), layered over the run; they move only the upper body, so foot contact and the base-state timings
 *   stay as they are; ignored (silently) in states where they make no sense; o.onEnd(name) when done:
 *     hermes.cheer(o)          fist pump, 0.45 s (o.side 'right' default | 'left')      = setState('cheer', o)
 *     hermes.reach(target, o)  an arm reaches toward target (Vector3/{x,y,z} world, or an Object3D followed), 0.25 s;
 *                              no target: forward and to the right                    = setState('reach', {target})
 *     hermes.setGlow(0..1, now) the cloak shimmers (gold thread and stars brighten, a sheen runs); eased ~0.25 s, now:
 *                              at once; reset() puts it back to 0
 *     scout.nervous(o)         a quick double look back, 0.6 s    scout.taunt(o) 1.2 s    scout.lookBack(o) 0.7 s
 *     actor.setReducedMotion(bool)  gestures at 45 %, the sheen does not run (default: prefers-reduced-motion)
 *     actor.gesture            the gesture playing, or null
 *   opts: { lowPower, reducedMotion, castShadow (true), blob (true: a soft shadow under the feet), staff ('back' | 'none', Hermes),
 *           carry ('satchel' | 'hand', scout), onEvent(name, data) → 'step' {side}, 'land', 'grab', 'drop', 'faded' }
 *
 * One skinned mesh per runner (one draw call: a painted atlas, one material), a sculpted head for Hermes (EclipseFigure,
 * merged to 4 draws), the brass spyglass (2 draws), the soft shadow (1). Everything moves procedurally: a run cycle whose
 * feet are placed by IK so that a foot on the roof moves back at the speed of the roof, a cloak (and the scout's scarf)
 * on spring chains that the speed, the fall and the lane changes push about.
 * Nothing here draws a letter, an hour or a hint.
 */
(function () {
  'use strict';

  var PI = Math.PI, TAU = PI * 2;
  function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function sstep(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - (1 - t) * (1 - t); }
  function fract(x) { return x - Math.floor(x); }
  function bump(t, a, b) { return t <= a || t >= b ? 0 : Math.sin(PI * (t - a) / (b - a)); }
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  // ------------------------------------------------------------------------------------------------ pose channels
  var RX = 0, RY = 1, RZ = 2, PITCH = 3, YAW = 4, ROLL = 5, SQ = 6, HIPY = 7, HIPZ = 8,
      SPX = 9, SPY = 10, SPZ = 11, CHX = 12, CHY = 13, CHZ = 14, NKX = 15, HDX = 16, HDY = 17, HDZ = 18,
      AL = 19, AR = 25,           // arm block: +0 upper x, +1 upper y, +2 upper z, +3 fore x, +4 hand x, +5 hand z
      LL = 31, LR = 35,           // leg block: +0 thigh x, +1 thigh z, +2 shin x, +3 foot x
      CLOAK = 39, NCH = 40;
  // x rotations: arms and legs + swing forward (toward -z); pitch, spine, neck, head + lean BACK. z: + tilts toward -x.

  var PIV = 0.94;                 // the pivot of the body (the hips) above the feet, in body units
  var GEO = { piv: PIV, hipJy: 0.92, thigh: 0.43, shin: 0.41, ankle: 0.085 };

  // ------------------------------------------------------------------------------------------------ the painted atlas
  var S = 1024;
  var REG = {
    robe: [0, 0, 512, 512], cloak: [512, 0, 384, 512], mantle: [0, 512, 512, 192], sleeve: [512, 512, 384, 192],
    hood: [0, 704, 512, 192], hoodIn: [512, 704, 384, 192],
    skin: [896, 0, 64, 64], leather: [960, 0, 64, 64], boot: [896, 64, 64, 64], gold: [960, 64, 64, 64],
    brass: [896, 128, 64, 64], wood: [960, 128, 64, 64], trousers: [896, 192, 64, 64], hair: [960, 192, 64, 64],
    dark: [896, 256, 64, 64], glow: [960, 256, 64, 64], parchment: [896, 320, 64, 64], scarf: [960, 320, 64, 64],
    wrap: [896, 384, 64, 64], ember: [960, 384, 64, 64], face: [896, 448, 64, 64], strap: [960, 448, 64, 64]
  };
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function spots(g, x, y, w, h, seed, list, count) {
    var r = rng(seed);
    for (var i = 0; i < count; i++) {
      var s = list[Math.floor(r() * list.length)], px = x + r() * w, py = y + r() * h, rad = s[1] * (0.6 + r() * 1.2);
      var gr = g.createRadialGradient(px, py, 0, px, py, rad);
      gr.addColorStop(0, s[0]); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    }
  }
  function weave(g, x, y, w, h, seed, a) {
    var r = rng(seed);
    for (var yy = 0; yy < h; yy += 2) for (var xx = ((yy >> 1) & 1) * 2; xx < w; xx += 4) {
      g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,' + a + ')' : 'rgba(0,0,0,' + (a * 1.3) + ')';
      g.fillRect(x + xx, y + yy, 2, 2);
    }
  }
  // a plain cell: base colour, mottling, and its metal / roughness / glow
  function cell(L, R, base, list, seed, metal, rough, glow) {
    var x = R[0], y = R[1], w = R[2], h = R[3];
    L.c.fillStyle = base; L.c.fillRect(x, y, w, h);
    if (list) spots(L.c, x, y, w, h, seed, list, 40);
    L.m.fillStyle = 'rgb(' + metal + ',' + metal + ',' + metal + ')'; L.m.fillRect(x, y, w, h);
    L.r.fillStyle = 'rgb(' + rough + ',' + rough + ',' + rough + ')'; L.r.fillRect(x, y, w, h);
    if (glow) { L.e.fillStyle = glow; L.e.fillRect(x, y, w, h); }
  }
  // a star of gold thread: on the colour, the metal mask, a smoother finish and a soft glow
  function star(L, px, py, r, asp) {
    L.c.fillStyle = 'rgba(255,224,150,0.32)'; L.c.beginPath(); L.c.ellipse(px, py, r * 2.2, r * 2.2 * asp, 0, 0, TAU); L.c.fill();
    L.c.fillStyle = '#fff0b8'; L.c.beginPath(); L.c.ellipse(px, py, r, r * asp, 0, 0, TAU); L.c.fill();
    L.m.fillStyle = '#9a9a9a'; L.m.beginPath(); L.m.ellipse(px, py, r, r * asp, 0, 0, TAU); L.m.fill();
    L.r.fillStyle = '#505050'; L.r.beginPath(); L.r.ellipse(px, py, r, r * asp, 0, 0, TAU); L.r.fill();
    L.e.fillStyle = '#ffd88a'; L.e.beginPath(); L.e.ellipse(px, py, r * 0.9, r * 0.9 * asp, 0, 0, TAU); L.e.fill();
  }
  function goldBand(L, x, y, w, h, diamonds) {
    L.c.fillStyle = '#cf9836'; L.c.fillRect(x, y, w, h);
    L.c.fillStyle = '#ffe28e'; L.c.fillRect(x, y + 2, w, 2); L.c.fillRect(x, y + h - 4, w, 2);
    L.m.fillStyle = '#8c8c8c'; L.m.fillRect(x, y, w, h);
    L.r.fillStyle = '#5a5a5a'; L.r.fillRect(x, y, w, h);
    L.e.fillStyle = '#3a2806'; L.e.fillRect(x, y, w, h);
    if (diamonds) {
      L.c.fillStyle = 'rgba(255,232,160,0.95)';
      var cy = y + h / 2, s = Math.min(7, h * 0.32);
      for (var xx = x + 8; xx < x + w; xx += 22) { L.c.beginPath(); L.c.moveTo(xx, cy - s); L.c.lineTo(xx + s, cy); L.c.lineTo(xx, cy + s); L.c.lineTo(xx - s, cy); L.c.closePath(); L.c.fill(); }
    }
  }
  function goldEdgeV(L, x, y, w, h) {
    L.c.fillStyle = '#cf9836'; L.c.fillRect(x, y, w, h);
    L.c.fillStyle = '#ffe28e'; L.c.fillRect(x + w / 2 - 1, y, 2, h);
    L.m.fillStyle = '#8c8c8c'; L.m.fillRect(x, y, w, h);
    L.r.fillStyle = '#5a5a5a'; L.r.fillRect(x, y, w, h);
    L.e.fillStyle = '#3a2806'; L.e.fillRect(x, y, w, h);
  }
  function bearAt(L, cx, cy, sx, sy, asp) {
    var bear = [[0, 0.52], [0.09, 0.40], [0.19, 0.43], [0.27, 0.30], [0.36, 0.20], [0.40, 0.42], [0.30, 0.60]];
    var P = bear.map(function (p) { return [cx + (p[0] - 0.2) * sx, cy + (p[1] - 0.4) * sy]; });
    L.c.strokeStyle = 'rgba(245,205,115,0.95)'; L.c.lineWidth = 3; L.c.beginPath();
    P.forEach(function (p, i) { if (i) L.c.lineTo(p[0], p[1]); else L.c.moveTo(p[0], p[1]); }); L.c.stroke();
    L.m.strokeStyle = '#8c8c8c'; L.m.lineWidth = 3; L.m.beginPath();
    P.forEach(function (p, i) { if (i) L.m.lineTo(p[0], p[1]); else L.m.moveTo(p[0], p[1]); }); L.m.stroke();
    P.forEach(function (p, i) { star(L, p[0], p[1], 5.5 + (i % 3) * 1.3, asp); });
  }

  function buildAtlas(T, low, paint) {
    var cC = canvas(S, S), cM = canvas(S, S), cR = canvas(S, S), cE = canvas(S, S);
    var L = { c: cC.getContext('2d'), m: cM.getContext('2d'), r: cR.getContext('2d'), e: cE.getContext('2d') };
    L.c.fillStyle = '#6a6470'; L.c.fillRect(0, 0, S, S);
    L.m.fillStyle = '#000'; L.m.fillRect(0, 0, S, S);
    L.r.fillStyle = '#d2d2d2'; L.r.fillRect(0, 0, S, S);
    L.e.fillStyle = '#000'; L.e.fillRect(0, 0, S, S);
    Object.keys(paint).forEach(function (k) {
      var R = REG[k];
      [L.c, L.m, L.r, L.e].forEach(function (g) { g.save(); g.beginPath(); g.rect(R[0], R[1], R[2], R[3]); g.clip(); });
      paint[k](L, R[0], R[1], R[2], R[3]);
      [L.c, L.m, L.r, L.e].forEach(function (g) { g.restore(); });
    });
    function tex(c, srgb) {
      var src = c;
      if (low) { src = canvas(S / 2, S / 2); src.getContext('2d').drawImage(c, 0, 0, S / 2, S / 2); }
      var t = new T.CanvasTexture(src);
      t.encoding = srgb ? T.sRGBEncoding : T.LinearEncoding;
      t.anisotropy = 4;
      return t;
    }
    return { map: tex(cC, true), metal: tex(cM, false), rough: tex(cR, false), emis: tex(cE, true) };
  }

  // ---- Hermes: the deep blue of the Cartographer, gold constellations, the Great Bear on his back
  var HERMES_PAINT = {
    robe: function (L, x, y, w, h) {
      var g = L.c, gr = g.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, '#3e6ac6'); gr.addColorStop(0.55, '#254292'); gr.addColorStop(1, '#132558');
      g.fillStyle = gr; g.fillRect(x, y, w, h);
      spots(g, x, y, w, h, 41, [['rgba(130,180,255,0.16)', 22], ['rgba(10,20,60,0.24)', 26]], 220);
      for (var xx = 0; xx < w; xx++) {
        var f = 0.5 + 0.5 * Math.sin((xx / w) * PI * 18);
        g.fillStyle = f > 0.5 ? 'rgba(160,198,255,' + ((f - 0.5) * 0.16).toFixed(3) + ')' : 'rgba(6,12,48,' + ((0.5 - f) * 0.2).toFixed(3) + ')';
        g.fillRect(x + xx, y, 1, h);
      }
      weave(g, x, y, w, h, 101, 0.035);
      var r = rng(43), asp = 1.5;
      for (var k = 0; k < 22; k++) {
        var cx = x + r() * w, cy = y + 40 + r() * (h * 0.68), pts = [];
        for (var q = 0; q < 3 + Math.floor(r() * 3); q++) pts.push([cx + (r() - 0.5) * 70, cy + (r() - 0.5) * 70]);
        g.strokeStyle = 'rgba(240,200,110,0.7)'; g.lineWidth = 1.6; g.beginPath();
        pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.stroke();
        pts.forEach(function (p) { star(L, p[0], p[1], 2.4 + r() * 1.8, asp); });
      }
      // the front panel with its gold edges (the front of the robe is the middle of the region)
      g.fillStyle = '#182b62'; g.fillRect(x + w / 2 - 14, y, 28, h);
      goldEdgeV(L, x + w / 2 - 20, y, 6, h); goldEdgeV(L, x + w / 2 + 14, y, 6, h);
      goldBand(L, x, y + h - 40, w, 26, true);
      g.fillStyle = '#0f1d48'; g.fillRect(x, y + h - 14, w, 14);
    },
    cloak: function (L, x, y, w, h) {
      var g = L.c, gr = g.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, '#2c4c9a'); gr.addColorStop(1, '#142a66');
      g.fillStyle = gr; g.fillRect(x, y, w, h);
      spots(g, x, y, w, h, 17, [['rgba(130,180,255,0.14)', 20], ['rgba(10,20,60,0.24)', 24]], 160);
      for (var xx = 0; xx < w; xx++) {
        var f = 0.5 + 0.5 * Math.sin((xx / w) * PI * 9);
        g.fillStyle = f > 0.5 ? 'rgba(150,190,255,' + ((f - 0.5) * 0.12).toFixed(3) + ')' : 'rgba(4,10,40,' + ((0.5 - f) * 0.22).toFixed(3) + ')';
        g.fillRect(x + xx, y, 1, h);
      }
      weave(g, x, y, w, h, 102, 0.03);
      var r = rng(7);
      for (var k = 0; k < 40; k++) star(L, x + 20 + r() * (w - 40), y + 20 + r() * (h - 70), 1.6 + r() * 1.6, 1);
      bearAt(L, x + w * 0.5, y + h * 0.34, w * 1.25, h * 0.62, 1);
      goldEdgeV(L, x, y, 12, h); goldEdgeV(L, x + w - 12, y, 12, h);
      goldBand(L, x, y + h - 30, w, 22, true);
    },
    mantle: function (L, x, y, w, h) {
      var g = L.c, gr = g.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, '#2a4894'); gr.addColorStop(1, '#162c6e');
      g.fillStyle = gr; g.fillRect(x, y, w, h);
      spots(g, x, y, w, h, 19, [['rgba(130,180,255,0.14)', 16], ['rgba(10,20,60,0.2)', 18]], 90);
      weave(g, x, y, w, h, 103, 0.03);
      var r = rng(9);
      for (var k = 0; k < 14; k++) star(L, x + r() * w, y + 20 + r() * (h - 70), 2 + r() * 1.5, 1.6);
      goldBand(L, x, y + h - 26, w, 18, true);
    },
    sleeve: function (L, x, y, w, h) {
      var g = L.c;
      g.fillStyle = '#284f9e'; g.fillRect(x, y, w, h);
      spots(g, x, y, w, h, 83, [['rgba(130,175,255,0.12)', 16], ['rgba(12,24,66,0.2)', 18]], 90);
      weave(g, x, y, w, h, 104, 0.035);
      goldBand(L, x, y + h - 22, w, 16, false);
    },
    skin: function (L) { cell(L, REG.skin, '#c98460', [['rgba(200,90,70,0.25)', 10], ['rgba(255,220,190,0.2)', 8]], 5, 0, 170); },
    leather: function (L) { cell(L, REG.leather, '#6e4222', [['rgba(42,20,8,0.3)', 9], ['rgba(155,104,64,0.22)', 8]], 51, 6, 140); },
    boot: function (L) { cell(L, REG.boot, '#5a3a24', [['rgba(25,12,6,0.32)', 9], ['rgba(150,104,70,0.2)', 7]], 52, 8, 120); },
    gold: function (L) { cell(L, REG.gold, '#e6b650', [['rgba(255,240,180,0.4)', 8], ['rgba(120,80,20,0.3)', 8]], 53, 150, 80, '#4a3208'); },
    brass: function (L) { cell(L, REG.brass, '#d8aa52', [['rgba(255,236,170,0.4)', 8], ['rgba(110,70,20,0.3)', 8]], 54, 150, 90, '#3a2606'); },
    wood: function (L, x, y, w, h) {
      cell(L, REG.wood, '#7e522a', null, 0, 0, 170);
      var r = rng(63);
      for (var i = 0; i < 30; i++) { var xx = x + r() * w; L.c.strokeStyle = r() < 0.5 ? 'rgba(42,22,8,0.35)' : 'rgba(176,126,72,0.25)'; L.c.lineWidth = 1 + r() * 2; L.c.beginPath(); L.c.moveTo(xx, y); L.c.lineTo(xx + (r() - 0.5) * 6, y + h); L.c.stroke(); }
    },
    trousers: function (L) { cell(L, REG.trousers, '#2a2c40', [['rgba(80,90,130,0.2)', 8], ['rgba(0,0,0,0.3)', 8]], 55, 0, 215); },
    hair: function (L) { cell(L, REG.hair, '#e8e6e2', [['rgba(140,146,160,0.35)', 6], ['rgba(255,255,255,0.5)', 6]], 56, 0, 150); },
    dark: function (L) { cell(L, REG.dark, '#14183a', null, 0, 0, 230); },
    parchment: function (L) { cell(L, REG.parchment, '#d4bd8e', [['rgba(130,90,45,0.2)', 8]], 57, 0, 220); },
    strap: function (L) { cell(L, REG.strap, '#4a2c16', [['rgba(20,10,4,0.3)', 8]], 58, 0, 150); }
  };

  // ---- the scout of the Ashes: ash-grey wool singed at the hem, a pale ash scarf, charcoal under it
  var SCOUT_PAINT = {
    robe: function (L, x, y, w, h) {
      var g = L.c, gr = g.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, '#3a3840'); gr.addColorStop(1, '#24222a');
      g.fillStyle = gr; g.fillRect(x, y, w, h);
      spots(g, x, y, w, h, 61, [['rgba(150,146,150,0.12)', 18], ['rgba(0,0,0,0.25)', 22]], 200);
      weave(g, x, y, w, h, 105, 0.04);
      for (var xx = 0; xx < w; xx += 32) { g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + xx, y); g.lineTo(x + xx + 6, y + h); g.stroke(); }
      g.fillStyle = 'rgba(16,14,18,0.8)'; g.fillRect(x, y + h - 18, w, 18);
      g.setLineDash([5, 5]); g.strokeStyle = 'rgba(160,150,140,0.4)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x, y + h - 22); g.lineTo(x + w, y + h - 22); g.stroke(); g.setLineDash([]);
    },
    cloak: function (L, x, y, w, h) {
      var g = L.c, gr = g.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, '#5a5a60'); gr.addColorStop(0.6, '#45454c'); gr.addColorStop(1, '#2a2a30');
      g.fillStyle = gr; g.fillRect(x, y, w, h);
      spots(g, x, y, w, h, 71, [['rgba(200,196,190,0.12)', 22], ['rgba(10,10,12,0.3)', 26], ['rgba(120,116,112,0.2)', 12]], 260);
      for (var xx = 0; xx < w; xx++) {
        var f = 0.5 + 0.5 * Math.sin((xx / w) * PI * 11);
        g.fillStyle = f > 0.5 ? 'rgba(220,216,210,' + ((f - 0.5) * 0.08).toFixed(3) + ')' : 'rgba(0,0,0,' + ((0.5 - f) * 0.22).toFixed(3) + ')';
        g.fillRect(x + xx, y, 1, h);
      }
      weave(g, x, y, w, h, 106, 0.04);
      // the hem burnt black, with a few embers still in the weave
      var r = rng(72);
      g.fillStyle = 'rgba(12,10,10,0.9)';
      g.beginPath(); g.moveTo(x, y + h);
      for (var k = 0; k <= 24; k++) g.lineTo(x + k * w / 24, y + h - 26 - r() * 34);
      g.lineTo(x + w, y + h); g.closePath(); g.fill();
      for (var e = 0; e < 26; e++) {
        var ex = x + r() * w, ey = y + h - 20 - r() * 48, er = 1.2 + r() * 2;
        g.fillStyle = '#ff9a40'; g.beginPath(); g.arc(ex, ey, er, 0, TAU); g.fill();
        L.e.fillStyle = '#ff7a20'; L.e.beginPath(); L.e.arc(ex, ey, er * 1.4, 0, TAU); L.e.fill();
      }
      g.fillStyle = 'rgba(18,18,22,0.6)'; g.fillRect(x, y, 6, h); g.fillRect(x + w - 6, y, 6, h);
    },
    hood: function (L, x, y, w, h) {
      var g = L.c, gr = g.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, '#55555c'); gr.addColorStop(1, '#3a3a42');
      g.fillStyle = gr; g.fillRect(x, y, w, h);
      spots(g, x, y, w, h, 73, [['rgba(200,196,190,0.12)', 16], ['rgba(0,0,0,0.3)', 18]], 120);
      weave(g, x, y, w, h, 107, 0.04);
    },
    hoodIn: function (L, x, y, w, h) { L.c.fillStyle = '#0b0a0c'; L.c.fillRect(x, y, w, h); L.r.fillStyle = '#f0f0f0'; L.r.fillRect(x, y, w, h); },
    mantle: function (L, x, y, w, h) { SCOUT_PAINT.hood(L, x, y, w, h); },
    sleeve: function (L, x, y, w, h) {
      var g = L.c;
      g.fillStyle = '#323038'; g.fillRect(x, y, w, h);
      spots(g, x, y, w, h, 84, [['rgba(150,146,150,0.12)', 14], ['rgba(0,0,0,0.3)', 16]], 90);
      weave(g, x, y, w, h, 108, 0.04);
      g.fillStyle = '#3e2a1a'; g.fillRect(x, y + h - 60, w, 60);
      spots(g, x, y + h - 60, w, 60, 85, [['rgba(0,0,0,0.3)', 8]], 30);
      g.fillStyle = '#8a6a3a'; g.fillRect(x, y + h - 56, w, 3); g.fillRect(x, y + h - 20, w, 3);
    },
    skin: function (L) { cell(L, REG.skin, '#5a3c2c', [['rgba(0,0,0,0.25)', 8]], 6, 0, 170); },
    face: function (L) { cell(L, REG.face, '#1e1612', null, 0, 0, 200); },
    leather: function (L) { cell(L, REG.leather, '#4a3020', [['rgba(20,10,4,0.3)', 9], ['rgba(120,84,50,0.2)', 8]], 59, 6, 140); },
    boot: function (L) { cell(L, REG.boot, '#2a2018', [['rgba(0,0,0,0.3)', 9], ['rgba(90,70,50,0.2)', 7]], 60, 6, 130); },
    gold: function (L) { cell(L, REG.gold, '#c79a46', [['rgba(255,236,170,0.3)', 8]], 61, 140, 90, '#2a1a04'); },
    brass: function (L) { cell(L, REG.brass, '#d8aa52', [['rgba(255,236,170,0.4)', 8]], 62, 150, 90, '#3a2606'); },
    trousers: function (L) { cell(L, REG.trousers, '#1e1d24', [['rgba(80,80,90,0.15)', 8]], 63, 0, 220); },
    dark: function (L) { cell(L, REG.dark, '#0a090b', null, 0, 0, 240); },
    glow: function (L) { cell(L, REG.glow, '#ffe0a8', null, 0, 0, 100, '#ffd9a0'); },
    scarf: function (L, x, y, w, h) {
      cell(L, REG.scarf, '#a8a29a', [['rgba(255,255,255,0.18)', 8], ['rgba(60,56,52,0.25)', 9]], 64, 0, 225);
      L.c.fillStyle = 'rgba(70,64,60,0.45)'; for (var yy = 6; yy < h; yy += 16) L.c.fillRect(x, y + yy, w, 3);
    },
    wrap: function (L, x, y, w, h) {
      cell(L, REG.wrap, '#8a847c', [['rgba(0,0,0,0.2)', 8]], 65, 0, 225);
      L.c.strokeStyle = 'rgba(40,36,32,0.5)'; L.c.lineWidth = 2; for (var yy = -w; yy < h; yy += 10) { L.c.beginPath(); L.c.moveTo(x, y + yy); L.c.lineTo(x + w, y + yy + w * 0.4); L.c.stroke(); }
    },
    strap: function (L) { cell(L, REG.strap, '#3a2416', [['rgba(0,0,0,0.3)', 8]], 66, 0, 150); },
    ember: function (L) { cell(L, REG.ember, '#ff8a30', null, 0, 0, 120, '#ff7a20'); }
  };

  // ---- The Backstage Chase: Silvia in a forest-green travelling coat with a wine trim and brass buttons, dark-brown hair;
  // the masked runner in black felt and a wine-red cape, a black mask, a plumed hat (the plume in the 'ember' cell)
  function plainCloth(L, x, y, w, h, top, bot, seed, light, dark) {
    var g = L.c, gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, top); gr.addColorStop(1, bot);
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    spots(g, x, y, w, h, seed, [[light, 18], [dark, 22]], 180);
    weave(g, x, y, w, h, seed + 50, 0.035);
  }
  function trim(L, x, y, w, h) {
    L.c.fillStyle = '#6a1a24'; L.c.fillRect(x, y, w, h);
    L.c.fillStyle = 'rgba(230,180,90,0.75)'; L.c.fillRect(x, y + 2, w, 1.5); L.c.fillRect(x, y + h - 3.5, w, 1.5);
  }
  var SILVIA_PAINT = Object.assign({}, HERMES_PAINT, {
    robe: function (L, x, y, w, h) {
      plainCloth(L, x, y, w, h, '#2f5a46', '#173426', 141, 'rgba(150,200,160,0.12)', 'rgba(5,20,12,0.25)');
      var g = L.c;
      for (var xx = 0; xx < w; xx++) {
        var f = 0.5 + 0.5 * Math.sin((xx / w) * PI * 14);
        g.fillStyle = f > 0.5 ? 'rgba(170,220,180,' + ((f - 0.5) * 0.1).toFixed(3) + ')' : 'rgba(2,14,8,' + ((0.5 - f) * 0.2).toFixed(3) + ')';
        g.fillRect(x + xx, y, 1, h);
      }
      // the front: a wine placket with brass buttons
      trim(L, x + w / 2 - 10, y, 20, h);
      for (var by = y + 60; by < y + h * 0.62; by += 34) {
        g.fillStyle = '#e8c060'; g.beginPath(); g.arc(x + w / 2, by, 4.5, 0, TAU); g.fill();
        L.m.fillStyle = '#9a9a9a'; L.m.beginPath(); L.m.arc(x + w / 2, by, 4.5, 0, TAU); L.m.fill();
      }
      trim(L, x, y + h - 30, w, 18);
    },
    cloak: function (L, x, y, w, h) {
      plainCloth(L, x, y, w, h, '#24463a', '#10261c', 142, 'rgba(140,190,150,0.1)', 'rgba(0,10,6,0.3)');
      trim(L, x, y, 10, h); trim(L, x + w - 10, y, 10, h); trim(L, x, y + h - 24, w, 16);
    },
    mantle: function (L, x, y, w, h) { plainCloth(L, x, y, w, h, '#2a5040', '#183428', 143, 'rgba(140,190,150,0.1)', 'rgba(0,10,6,0.25)'); trim(L, x, y + h - 22, w, 14); },
    sleeve: function (L, x, y, w, h) { plainCloth(L, x, y, w, h, '#2c5442', '#1c3a2c', 144, 'rgba(140,190,150,0.1)', 'rgba(0,10,6,0.25)'); trim(L, x, y + h - 20, w, 14); },
    skin: function (L) { cell(L, REG.skin, '#e0a888', [['rgba(220,120,100,0.2)', 10], ['rgba(255,230,210,0.2)', 8]], 5, 0, 170); },
    trousers: function (L) { cell(L, REG.trousers, '#2a2420', [['rgba(90,80,70,0.2)', 8], ['rgba(0,0,0,0.3)', 8]], 55, 0, 215); },
    hair: function (L) { cell(L, REG.hair, '#4a2c1a', [['rgba(140,90,60,0.35)', 6], ['rgba(20,10,4,0.4)', 6]], 56, 0, 150); },
    gold: function (L) { cell(L, REG.gold, '#c9a050', [['rgba(255,240,180,0.3)', 8], ['rgba(100,70,20,0.3)', 8]], 53, 140, 90, '#2a1a04'); }
  });
  var RUNNER_PAINT = Object.assign({}, SCOUT_PAINT, {
    robe: function (L, x, y, w, h) { plainCloth(L, x, y, w, h, '#1c1a1e', '#0e0d10', 151, 'rgba(120,110,120,0.1)', 'rgba(0,0,0,0.3)'); L.c.fillStyle = 'rgba(200,160,80,0.5)'; L.c.fillRect(x, y + h - 20, w, 2); },
    cloak: function (L, x, y, w, h) {
      plainCloth(L, x, y, w, h, '#7a1c26', '#3a0a12', 152, 'rgba(255,140,140,0.1)', 'rgba(20,0,4,0.35)');
      var g = L.c;
      for (var xx = 0; xx < w; xx++) {
        var f = 0.5 + 0.5 * Math.sin((xx / w) * PI * 10);
        g.fillStyle = f > 0.5 ? 'rgba(255,170,170,' + ((f - 0.5) * 0.1).toFixed(3) + ')' : 'rgba(10,0,2,' + ((0.5 - f) * 0.26).toFixed(3) + ')';
        g.fillRect(x + xx, y, 1, h);
      }
      g.fillStyle = 'rgba(210,170,90,0.7)'; g.fillRect(x, y + h - 16, w, 3);
    },
    hood: function (L, x, y, w, h) { plainCloth(L, x, y, w, h, '#1a1618', '#0c0a0c', 153, 'rgba(120,110,110,0.1)', 'rgba(0,0,0,0.3)'); },
    mantle: function (L, x, y, w, h) { RUNNER_PAINT.hood(L, x, y, w, h); },
    face: function (L) { cell(L, REG.face, '#0e0b0c', [['rgba(120,90,60,0.15)', 8]], 0, 40, 90); },
    scarf: function (L, x, y, w, h) {
      cell(L, REG.scarf, '#141012', [['rgba(140,110,80,0.15)', 8]], 64, 50, 80);
      L.c.fillStyle = 'rgba(214,170,82,0.85)'; L.c.fillRect(x, y + 4, w, 2); L.c.fillRect(x, y + h - 6, w, 2);
    },
    ember: function (L, x, y, w, h) {
      cell(L, REG.ember, '#efe6d4', [['rgba(255,255,255,0.4)', 6], ['rgba(150,120,100,0.25)', 6]], 67, 0, 200);
      L.c.strokeStyle = 'rgba(140,40,40,0.55)'; L.c.lineWidth = 1; for (var xx = 2; xx < w; xx += 4) { L.c.beginPath(); L.c.moveTo(x + xx, y); L.c.lineTo(x + xx + 6, y + h); L.c.stroke(); }
    }
  });

  // ------------------------------------------------------------------------------------------------ geometry makers
  // a surface of revolution: prof [[r, y]…] from the bottom up; th = 0 at his back (+z), PI at his front (-z)
  function lathe(T, prof, segs, fold) {
    var pos = [], uv = [], idx = [], n = prof.length;
    for (var i = 0; i < n; i++) {
      var t = i / (n - 1);
      for (var j = 0; j <= segs; j++) {
        var th = j / segs * TAU, f = fold ? fold(th, t, prof[i][1]) : 1, r = prof[i][0] * f;
        pos.push(r * Math.sin(th), prof[i][1], r * Math.cos(th)); uv.push(j / segs, t);
      }
    }
    for (i = 0; i < n - 1; i++) for (j = 0; j < segs; j++) { var a = i * (segs + 1) + j, b = a + segs + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    return geom(T, pos, uv, idx);
  }
  // a tube through sections [[x, y, z, rx, rz]…] (rx across, rz the other way); v runs 1 → 0 from the first section
  function tube(T, secs, radial, steps, o) {
    o = o || {};
    var cc = new T.CatmullRomCurve3(secs.map(function (s) { return new T.Vector3(s[0], s[1], s[2]); }), false, 'centripetal');
    var n = (secs.length - 1) * (steps || 3), pos = [], uv = [], idx = [], c = new T.Vector3(), tn = new T.Vector3(), nr = new T.Vector3(), sd = new T.Vector3(), X = new T.Vector3(1, 0, 0);
    for (var i = 0; i <= n; i++) {
      var u = i / n, f = u * (secs.length - 1), k = Math.min(secs.length - 2, Math.floor(f)), w = ease(f - k);
      var rx = lerp(secs[k][3], secs[k + 1][3], w), rz = lerp(secs[k][4], secs[k + 1][4], w);
      cc.getPoint(u, c); cc.getTangent(u, tn);
      if (Math.abs(tn.x) > 0.95) X.set(0, 0, 1); else X.set(1, 0, 0);
      nr.crossVectors(X, tn).normalize(); sd.crossVectors(tn, nr).normalize();
      for (var j = 0; j <= radial; j++) {
        var a = j / radial * TAU, bm = o.bump ? o.bump(a, u) : 1;
        var ca = Math.cos(a) * rx * bm, sa = Math.sin(a) * rz * bm;
        pos.push(c.x + sd.x * ca + nr.x * sa, c.y + sd.y * ca + nr.y * sa, c.z + sd.z * ca + nr.z * sa);
        uv.push(j / radial, 1 - u);
      }
    }
    for (i = 0; i < n; i++) for (j = 0; j < radial; j++) { var a0 = i * (radial + 1) + j, b0 = a0 + radial + 1; idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1); }
    if (o.caps !== false) {
      [0, n].forEach(function (row) {
        cc.getPoint(row / n, c); var ci = pos.length / 3; pos.push(c.x, c.y, c.z); uv.push(0.5, row ? 0 : 1);
        for (var q = 0; q < radial; q++) { var b = row * (radial + 1) + q; if (row) idx.push(ci, b, b + 1); else idx.push(ci, b + 1, b); }
      });
    }
    return geom(T, pos, uv, idx);
  }
  // a sheet: fn(u, v, out) places a point (u across 0 → 1 from his left to his right, v from the top 0 → 1 the hem)
  function sheet(T, ws, hs, fn) {
    var pos = [], uv = [], idx = [], p = new T.Vector3();
    for (var j = 0; j <= hs; j++) for (var i = 0; i <= ws; i++) { fn(i / ws, j / hs, p); pos.push(p.x, p.y, p.z); uv.push(i / ws, 1 - j / hs); }
    for (j = 0; j < hs; j++) for (i = 0; i < ws; i++) { var a = j * (ws + 1) + i, b = a + ws + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    return geom(T, pos, uv, idx);
  }
  function geom(T, pos, uv, idx) {
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  function placed(T, geo, x, y, z, rx, ry, rz, sx, sy, sz) {
    var m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(sx || 1, sy == null ? (sx || 1) : sy, sz == null ? (sx || 1) : sz));
    geo.applyMatrix4(m);
    return geo;
  }
  // a rod from a to b (radius r0 → r1)
  function rod(T, a, b, r0, r1, radial) {
    var A = new T.Vector3(a[0], a[1], a[2]), B = new T.Vector3(b[0], b[1], b[2]), len = A.distanceTo(B);
    var g = new T.CylinderGeometry(r1, r0, len, radial || 8, 1);
    var q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    g.applyMatrix4(new T.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, new T.Vector3(1, 1, 1)));
    return g;
  }

  // ------------------------------------------------------------------------------------------------ skinned builder
  // bone weights from a chain: names[0] above ys[0], names[k + 1] below ys[k]; soft across each joint
  function chainW(y, names, ys, blend) {
    var n = 0; while (n < ys.length && y < ys[n]) n++;
    var w = {}; w[names[n]] = 1;
    if (n > 0) { var d = y - ys[n - 1]; if (d > -blend) { var a = 0.5 * (1 + d / blend); w[names[n - 1]] = (w[names[n - 1]] || 0) + a; w[names[n]] -= a; } }
    if (n < ys.length) { var d2 = y - ys[n]; if (d2 < blend) { var b = 0.5 * (1 - d2 / blend); w[names[n + 1]] = (w[names[n + 1]] || 0) + b; w[names[n]] -= b; } }
    return w;
  }
  function Builder(T, boneIndex) {
    this.T = T; this.bi = boneIndex;
    this.pos = []; this.nrm = []; this.uv = []; this.si = []; this.sw = []; this.idx = [];
  }
  // geo in rest space; region of the atlas; weights: a bone name, or fn(x, y, z) → { name: w }
  Builder.prototype.add = function (geo, region, weights, uvScale) {
    if (!geo.attributes.normal) geo.computeVertexNormals();
    var P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, base = this.pos.length / 3;
    var R = REG[region], pad = 3, u0 = (R[0] + pad) / S, uw = (R[2] - 2 * pad) / S, v1 = 1 - (R[1] + pad) / S, vh = (R[3] - 2 * pad) / S;
    var us = uvScale ? uvScale[0] : 1, vs = uvScale ? uvScale[1] : 1;
    for (var i = 0; i < P.count; i++) {
      var x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      this.pos.push(x, y, z); this.nrm.push(N.getX(i), N.getY(i), N.getZ(i));
      var u = U ? U.getX(i) : 0.5, v = U ? U.getY(i) : 0.5;
      if (us !== 1) u = fract(u * us); if (vs !== 1) v = fract(v * vs);
      this.uv.push(u0 + clamp(u, 0, 1) * uw, v1 - vh + clamp(v, 0, 1) * vh);
      var w = typeof weights === 'string' ? null : weights(x, y, z), list = [];
      if (!w) list.push([this.bi[weights], 1]);
      else for (var k in w) if (w[k] > 0.001) list.push([this.bi[k], w[k]]);
      list.sort(function (a, b) { return b[1] - a[1]; });
      list.length = Math.min(4, list.length);
      var sum = 0; list.forEach(function (e) { sum += e[1]; });
      for (var q = 0; q < 4; q++) { this.si.push(list[q] ? list[q][0] : 0); this.sw.push(list[q] ? list[q][1] / sum : 0); }
    }
    if (geo.index) { var I = geo.index; for (var j = 0; j < I.count; j++) this.idx.push(I.getX(j) + base); }
    else for (var j2 = 0; j2 < P.count; j2++) this.idx.push(base + j2);
    geo.dispose();
  };
  Builder.prototype.geometry = function () {
    var T = this.T, g = new T.BufferGeometry(), nV = this.pos.length / 3;
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.sw, 4));
    g.setIndex(new (nV > 65535 ? T.Uint32BufferAttribute : T.Uint16BufferAttribute)(this.idx, 1));
    g.computeBoundingSphere();
    return g;
  };

  // ------------------------------------------------------------------------------------------------ the skeleton
  var JOINTS = {
    hips: [0, PIV, 0], spine: [0, 1.08, 0], chest: [0, 1.30, 0], neck: [0, 1.50, 0], head: [0, 1.60, 0],
    uaL: [-0.205, 1.45, 0], faL: [-0.215, 1.17, 0], hdL: [-0.22, 0.93, 0],
    uaR: [0.205, 1.45, 0], faR: [0.215, 1.17, 0], hdR: [0.22, 0.93, 0],
    thL: [-0.1, 0.92, 0], shL: [-0.1, 0.49, 0], ftL: [-0.1, 0.085, 0],
    thR: [0.1, 0.92, 0], shR: [0.1, 0.49, 0], ftR: [0.1, 0.085, 0],
    cl0: [0, 1.44, 0.17], cl1: [0, 1.15, 0.235], cl2: [0, 0.88, 0.265], cl3: [0, 0.62, 0.29],
    sc0: [0.09, 1.47, 0.2], sc1: [0.14, 1.3, 0.27], sc2: [0.19, 1.13, 0.31]
  };
  var PARENT = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', uaL: 'chest', faL: 'uaL', hdL: 'faL', uaR: 'chest', faR: 'uaR', hdR: 'faR',
    thL: 'hips', shL: 'thL', ftL: 'shL', thR: 'hips', shR: 'thR', ftR: 'shR', cl0: 'chest', cl1: 'cl0', cl2: 'cl1', cl3: 'cl2', sc0: 'neck', sc1: 'sc0', sc2: 'sc1' };
  function makeSkeleton(T, names) {
    var bones = {}, list = [], index = {};
    names.forEach(function (n) {
      var b = new T.Bone(); b.name = n;
      var p = JOINTS[n], q = PARENT[n] ? JOINTS[PARENT[n]] : [0, 0, 0];
      b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      bones[n] = b; index[n] = list.length; list.push(b);
    });
    names.forEach(function (n) { if (PARENT[n]) bones[PARENT[n]].add(bones[n]); });
    return { bones: bones, list: list, index: index };
  }

  // ------------------------------------------------------------------------------------------------ shared materials
  var glowTexCache = null, blobTexCache = null;
  function glowTex(T) {
    if (glowTexCache) return glowTexCache;
    var c = canvas(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,240,200,0.6)'); gr.addColorStop(1, 'rgba(255,220,150,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    [[32, 4, 32, 60], [4, 32, 60, 32]].forEach(function (l) { var lg = g.createLinearGradient(l[0], l[1], l[2], l[3]); lg.addColorStop(0, 'rgba(255,250,230,0)'); lg.addColorStop(0.5, 'rgba(255,250,230,0.7)'); lg.addColorStop(1, 'rgba(255,250,230,0)'); g.strokeStyle = lg; g.lineWidth = 1; g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); g.stroke(); });
    glowTexCache = new T.CanvasTexture(c);
    return glowTexCache;
  }
  function blobTex(T) {
    if (blobTexCache) return blobTexCache;
    var c = canvas(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    blobTexCache = new T.CanvasTexture(c);
    return blobTexCache;
  }
  function rimMat(mat, color, k) {
    var P = window.EclipsePaint;
    if (P && P.rim) return P.rim(mat, color, k);
    mat.userData.rim = { value: new mat.color.constructor(color).multiplyScalar(k) };
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.uRim = this.userData.rim;
      sh.fragmentShader = 'uniform vec3 uRim;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n  totalEmissiveRadiance += uRim * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.6);');
    };
    mat.customProgramCacheKey = function () { return 'bc-rim'; };
    return mat;
  }
  function atlasMaterial(T, atlas, rimColor) {
    var m = new T.MeshStandardMaterial({ map: atlas.map, metalnessMap: atlas.metal, roughnessMap: atlas.rough, metalness: 1, roughness: 1,
      emissive: 0xffffff, emissiveMap: atlas.emis, emissiveIntensity: 0.55, side: T.DoubleSide, envMapIntensity: 0.9 });
    return rimMat(m, rimColor, 0.28);
  }

  // the brass spyglass: three draw tubes, leather on the barrel, a glint at the objective. Its axis is +y, centred.
  function makeSpyglass(T, low) {
    var g = new T.Group(), pos = [], col = [], idx = [], base = 0;
    function put(geo, hex) {
      var P = geo.attributes.position, c = new T.Color(hex).convertSRGBToLinear();
      geo = geo.index ? geo : geo;
      for (var i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); col.push(c.r, c.g, c.b); }
      var I = geo.index; for (var j = 0; j < I.count; j++) idx.push(I.getX(j) + base);
      base += P.count;
    }
    // The Backstage Chase: the brass half-mask (a curved brow-and-cheek plate, two eye rims, a ridge down the nose).
    // Its face looks along +y, like the spyglass's lens, so the hand sockets hold it the same way.
    var rs = low ? 12 : 18;
    var plate = new T.SphereGeometry(0.11, rs, 8, PI * 0.15, PI * 0.7, PI * 0.28, PI * 0.36);
    plate.rotateX(-PI / 2); plate.scale(1.15, 0.6, 0.85);
    put(plate, 0xd8aa52);
    [-1, 1].forEach(function (sx) {
      put(placed(T, new T.TorusGeometry(0.022, 0.006, 6, rs), sx * 0.036, 0.07, 0.0, PI / 2, 0, 0, 1.3, 1, 1), 0xffe090);
      put(placed(T, new T.CircleGeometry(0.02, rs), sx * 0.036, 0.074, 0.0, -PI / 2, 0, 0, 1.3, 1, 1), 0x120a06);
    });
    put(placed(T, new T.BoxGeometry(0.012, 0.018, 0.06), 0, 0.085, 0.025), 0xf0c870);
    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    var mat = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.75, roughness: 0.3, emissive: 0x5a3c0c, emissiveIntensity: 0.6 });
    var mesh = new T.Mesh(geo, mat); mesh.castShadow = true; g.add(mesh);
    var glint = new T.Sprite(new T.SpriteMaterial({ map: glowTex(T), color: 0xffe6a0, transparent: true, opacity: 0.8, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
    glint.position.y = 0.16; glint.scale.set(0.24, 0.24, 1); g.add(glint);
    g.userData.glint = glint; g.userData.mesh = mesh;
    return g;
  }

  // every mesh under a group, merged by material into one mesh each, in the group's own space
  function mergeByMaterial(T, root, remap, skip) {
    root.updateMatrixWorld(true);
    var inv = new T.Matrix4().copy(root.matrixWorld).invert(), m4 = new T.Matrix4(), nm = new T.Matrix3(), v = new T.Vector3(), buckets = new Map();
    root.traverse(function (o) {
      if (!o.isMesh) return;
      var vis = true, p = o; while (p && p !== root) { if (!p.visible) vis = false; p = p.parent; }
      if (!vis) return;
      var mat = remap.has(o.material) ? remap.get(o.material) : o.material;
      if (!mat || skip.indexOf(mat) >= 0) return;
      if (!buckets.has(mat)) buckets.set(mat, []);
      buckets.get(mat).push(o);
    });
    var out = [];
    buckets.forEach(function (list, mat) {
      var pos = [], nor = [], uv = [], idx = [], base = 0;
      list.forEach(function (o) {
        var g = o.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
        if (!N) { g.computeVertexNormals(); N = g.attributes.normal; }
        m4.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m4);
        var flip = m4.determinant() < 0;
        for (var i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i).applyMatrix4(m4); pos.push(v.x, v.y, v.z);
          v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
          uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
        }
        if (g.index) for (var j = 0; j < g.index.count; j += 3) {
          var a = g.index.getX(j) + base, b = g.index.getX(j + 1) + base, c = g.index.getX(j + 2) + base;
          if (flip) idx.push(a, c, b); else idx.push(a, b, c);
        } else for (var k = 0; k < P.count; k += 3) { if (flip) idx.push(base + k, base + k + 2, base + k + 1); else idx.push(base + k, base + k + 1, base + k + 2); }
        base += P.count;
      });
      var geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      geo.setIndex(new (base > 65535 ? T.Uint32BufferAttribute : T.Uint16BufferAttribute)(idx, 1));
      var mesh = new T.Mesh(geo, mat); out.push(mesh);
    });
    return out;
  }

  // ------------------------------------------------------------------------------------------------ the bodies
  function sideOf(x) { return x < 0 ? 'L' : 'R'; }
  // the robe from the hem up to the neck: below the waist it goes with the legs
  function robeWeights(hemTop) {
    return function (x, y, z) {
      var w = chainW(y, ['head', 'neck', 'chest', 'spine', 'hips'], [1.6, 1.5, 1.3, 1.08], 0.07);
      var k = sstep(hemTop, hemTop - 0.25, y);
      if (k <= 0) return w;
      var rr = Math.sqrt(x * x + z * z) || 1, s = x / rr;
      var wR = k * 0.92 * sstep(-0.5, 0.6, s), wL = k * 0.92 * sstep(-0.5, 0.6, -s), rest = 1 - wR - wL, out = {};
      for (var n in w) out[n] = w[n] * rest;
      var shin = sstep(0.56, 0.4, y) * 0.55;
      out.thR = (out.thR || 0) + wR * (1 - shin); out.shR = (out.shR || 0) + wR * shin;
      out.thL = (out.thL || 0) + wL * (1 - shin); out.shL = (out.shL || 0) + wL * shin;
      return out;
    };
  }
  function torsoW(x, y) { return chainW(y, ['head', 'neck', 'chest', 'spine', 'hips'], [1.6, 1.5, 1.3, 1.08], 0.06); }
  function armW(side) { return function (x, y) { return chainW(y, ['chest', 'ua' + side, 'fa' + side, 'hd' + side], [1.43, 1.17, 0.93], 0.05); }; }
  function legW(side) { return function (x, y) { return chainW(y, ['hips', 'th' + side, 'sh' + side, 'ft' + side], [0.9, 0.49, 0.11], 0.05); }; }
  function cloakW(x, y) { return chainW(y, ['chest', 'cl0', 'cl1', 'cl2', 'cl3'], [1.42, 1.15, 0.88, 0.62], 0.07); }
  function scarfW(x, y) { return chainW(y, ['neck', 'sc0', 'sc1', 'sc2'], [1.46, 1.29, 1.1], 0.06); }

  function handGeo(T, side, curl, size) {
    var F = window.EclipseFigure;
    if (F && F.hand) {
      var h = F.hand({ mat: null, size: size, curl: curl, side: side });
      var g = h.children[0].geometry;
      g.rotateY(side * PI / 2);          // the palm turned in, toward the body
      return g;
    }
    var gg = new T.SphereGeometry(0.05 * size, 10, 8);
    gg.scale(1, 1.2, 0.7); gg.translate(0, -0.06 * size, 0);
    return gg;
  }

  function buildHermesBody(T, sk, o) {
    var B = new Builder(T, sk.index), low = o.lowPower, seg = low ? 28 : 44;
    // the robe, pleated below the belt, a scalloped hem a hand below the knee
    var prof = [[0.27, 0.47], [0.262, 0.55], [0.25, 0.66], [0.235, 0.8], [0.22, 0.92], [0.212, 0.99], [0.218, 1.1], [0.232, 1.24], [0.235, 1.36], [0.205, 1.45], [0.13, 1.51], [0.08, 1.545]];
    var robe = lathe(T, prof, seg, function (th, t, y) {
      var skirt = sstep(1.0, 0.8, y);
      return 1 + skirt * (0.045 * Math.sin(th * 9 + t * 2.2) + 0.02 * Math.sin(th * 5 + 1)) * (1 - t * 0.5);
    });
    var P = robe.attributes.position;
    for (var i = 0; i < P.count; i++) { var y = P.getY(i), d = lerp(0.82, 0.66, sstep(0.85, 1.05, y)); P.setZ(i, P.getZ(i) * d); if (y < 0.5) P.setY(i, y + 0.02 * Math.sin(Math.atan2(P.getX(i), P.getZ(i)) * 9)); }
    robe.computeVertexNormals();
    B.add(robe, 'robe', robeWeights(0.97));
    // the gold sash and its buckle
    B.add(placed(T, new T.TorusGeometry(0.214, 0.028, 8, seg), 0, 0.99, 0, PI / 2, 0, 0, 1, 0.68, 1), 'gold', torsoW);
    B.add(placed(T, new T.BoxGeometry(0.07, 0.065, 0.03), 0, 0.99, -0.15), 'brass', torsoW);
    B.add(rod(T, [0.06, 0.97, -0.15], [0.07, 0.8, -0.16], 0.008, 0.008, 5), 'gold', 'hips');
    // the shoulder mantle with its gold edge, the hood laid down behind the neck
    var mant = lathe(T, [[0.3, 1.27], [0.298, 1.33], [0.26, 1.42], [0.19, 1.49], [0.11, 1.53], [0.085, 1.545]], seg, function (th, t) { return 1 + 0.03 * Math.sin(th * 7) + (t < 0.1 ? 0.02 * Math.cos(th * 14) : 0); });
    var MP = mant.attributes.position; for (i = 0; i < MP.count; i++) MP.setZ(i, MP.getZ(i) * 0.8);
    mant.computeVertexNormals();
    B.add(mant, 'mantle', function (x, y) { return chainW(y, ['neck', 'chest'], [1.5], 0.05); });
    var cowl = placed(T, new T.TorusGeometry(0.12, 0.05, 8, 20), 0, 1.47, 0.06, PI / 2 - 0.35, 0, 0, 1.05, 1, 0.9);
    B.add(cowl, 'sleeve', 'chest');
    B.add(placed(T, new T.ConeGeometry(0.06, 0.22, 10), 0, 1.33, 0.2, 0.25), 'sleeve', 'chest');
    // the neck
    B.add(tube(T, [[0, 1.63, 0, 0.055, 0.055], [0, 1.5, 0.005, 0.06, 0.06]], 10, 2), 'skin', function (x, y) { return chainW(y, ['head', 'neck', 'chest'], [1.6, 1.5], 0.04); });
    // the cloak behind, the Great Bear on it
    var cloak = sheet(T, low ? 8 : 12, low ? 10 : 14, function (u, v, p) {
      var hw = lerp(0.15, 0.42, Math.pow(v, 0.75)), x = (u - 0.5) * 2 * hw;
      var y = lerp(1.5, 0.4, v) + (v > 0.92 ? 0.02 * Math.cos(u * PI * 12) : 0);
      var z = lerp(0.07, 0.24, sstep(0, 0.22, v)) + 0.05 * sstep(0.3, 1, v) - x * x * lerp(2.2, 0.9, v) + 0.018 * v * Math.cos(u * PI * 9);
      p.set(x, y, z);
    });
    B.add(cloak, 'cloak', cloakW);
    // arms: a shoulder, a sleeve, a bell cuff with its gold band, a gloved hand closed in a fist
    ['L', 'R'].forEach(function (s) {
      var sx = s === 'L' ? -1 : 1, x0 = 0.205 * sx;
      B.add(placed(T, new T.SphereGeometry(0.074, 12, 9), x0, 1.45, 0), 'sleeve', armW(s));
      B.add(tube(T, [[x0, 1.48, 0, 0.066, 0.068], [x0 + 0.004 * sx, 1.32, 0, 0.07, 0.072], [0.215 * sx, 1.16, 0, 0.066, 0.068]], 12, 3), 'sleeve', armW(s));
      B.add(tube(T, [[0.215 * sx, 1.19, 0, 0.064, 0.066], [0.217 * sx, 1.08, 0, 0.075, 0.077], [0.22 * sx, 0.95, 0, 0.105, 0.105]], 12, 3, { caps: false }), 'sleeve', armW(s));
      B.add(tube(T, [[0.22 * sx, 0.99, 0, 0.034, 0.036], [0.22 * sx, 0.91, 0, 0.036, 0.038]], 8, 1), 'leather', armW(s));
      B.add(placed(T, handGeo(T, sx, 0.92, 1.08), 0.22 * sx, 0.925, 0), 'leather', 'hd' + s);
      // legs: trousers under the robe, tall boots with a cuff, a rounded toe, a sole
      var lx = 0.1 * sx;
      B.add(tube(T, [[lx, 0.96, 0, 0.085, 0.09], [lx, 0.72, -0.01, 0.08, 0.085], [lx, 0.5, 0, 0.064, 0.068]], 10, 2), 'trousers', legW(s));
      B.add(tube(T, [[lx, 0.58, 0.005, 0.066, 0.07], [lx, 0.4, 0.01, 0.061, 0.066], [lx, 0.2, 0.008, 0.054, 0.058], [lx, 0.11, 0, 0.056, 0.06]], 12, 2), 'boot', legW(s));
      B.add(placed(T, new T.TorusGeometry(0.068, 0.014, 6, 14), lx, 0.57, 0.005, PI / 2), 'leather', legW(s));
      B.add(tube(T, [[lx, 0.07, 0.07, 0.045, 0.04], [lx, 0.065, 0.0, 0.058, 0.05], [lx, 0.055, -0.1, 0.055, 0.04], [lx, 0.045, -0.18, 0.035, 0.026], [lx, 0.05, -0.205, 0.012, 0.012]], 10, 3), 'boot', 'ft' + s);
      B.add(placed(T, new T.BoxGeometry(0.11, 0.018, 0.28), lx, 0.01, -0.05), 'dark', 'ft' + s);
    });
    // the satchel on his right hip with its flap, the strap across the chest, a pouch on the left
    B.add(placed(T, new T.BoxGeometry(0.1, 0.2, 0.25, 1, 1, 1), 0.3, 0.86, 0.03), 'leather', 'hips');
    B.add(placed(T, new T.BoxGeometry(0.108, 0.09, 0.258), 0.302, 0.93, 0.03), 'strap', 'hips');
    B.add(placed(T, new T.BoxGeometry(0.02, 0.04, 0.04), 0.356, 0.9, 0.03), 'brass', 'hips');
    B.add(tube(T, [[-0.16, 1.47, -0.04, 0.016, 0.008], [-0.1, 1.36, -0.165, 0.016, 0.008], [0.06, 1.2, -0.17, 0.016, 0.008], [0.2, 1.04, -0.15, 0.016, 0.008], [0.3, 0.96, -0.02, 0.016, 0.008]], 5, 4), 'strap', torsoW);
    B.add(placed(T, new T.SphereGeometry(0.065, 10, 8), -0.21, 0.88, -0.12, 0, 0, 0, 1, 1.05, 0.6), 'leather', 'hips');
    // the staff strapped across his back, under the cloak, its brass sphere over the right shoulder
    if (o.staff !== 'none') {
      var a = [-0.17, 1.02, 0.17], b = [0.19, 1.86, 0.2];
      B.add(rod(T, a, b, 0.021, 0.024, 8), 'wood', 'chest');
      B.add(placed(T, new T.SphereGeometry(0.036, 12, 9), 0.2, 1.89, 0.2), 'brass', 'chest');
      B.add(placed(T, new T.TorusGeometry(0.03, 0.009, 6, 12), 0.188, 1.845, 0.2, 0.5, 0, -0.4), 'brass', 'chest');
      B.add(placed(T, new T.TorusGeometry(0.035, 0.008, 6, 12), 0.03, 1.4, 0.19, 0.3, 0, 0.4), 'strap', 'chest');
    }
    return B;
  }

  function buildScoutBody(T, sk, o) {
    var B = new Builder(T, sk.index), low = o.lowPower, seg = low ? 24 : 36;
    // a charcoal tunic to the knee, close at the waist
    var prof = [[0.235, 0.6], [0.222, 0.7], [0.2, 0.84], [0.19, 0.95], [0.198, 1.08], [0.212, 1.24], [0.214, 1.36], [0.18, 1.45], [0.11, 1.51], [0.07, 1.54]];
    var tun = lathe(T, prof, seg, function (th, t, y) { return 1 + sstep(1.0, 0.8, y) * 0.035 * Math.sin(th * 8 + 1) * (1 - t); });
    var P = tun.attributes.position;
    for (var i = 0; i < P.count; i++) { var y = P.getY(i); P.setZ(i, P.getZ(i) * lerp(0.8, 0.64, sstep(0.85, 1.05, y))); }
    tun.computeVertexNormals();
    B.add(tun, 'robe', robeWeights(0.95));
    B.add(placed(T, new T.TorusGeometry(0.195, 0.022, 6, seg), 0, 0.97, 0, PI / 2, 0, 0, 1, 0.66, 1), 'leather', torsoW);
    B.add(placed(T, new T.BoxGeometry(0.05, 0.05, 0.02), 0, 0.97, -0.13), 'brass', torsoW);
    B.add(placed(T, new T.BoxGeometry(0.09, 0.1, 0.05), 0.17, 0.92, -0.1, 0, 0.6), 'leather', 'hips');
    // the satchel on the left hip (the spyglass rides in it) and its strap from the right shoulder
    B.add(placed(T, new T.BoxGeometry(0.09, 0.17, 0.22), -0.27, 0.86, 0.04), 'leather', 'hips');
    B.add(placed(T, new T.BoxGeometry(0.1, 0.07, 0.226), -0.272, 0.92, 0.04), 'strap', 'hips');
    B.add(tube(T, [[0.15, 1.47, -0.03, 0.014, 0.007], [0.09, 1.35, -0.15, 0.014, 0.007], [-0.06, 1.18, -0.155, 0.014, 0.007], [-0.2, 1.02, -0.13, 0.014, 0.007], [-0.27, 0.95, 0.0, 0.014, 0.007]], 5, 4), 'strap', torsoW);
    // the neck, the face in the dark of the hood, two eyes that catch the light, the scarf over the mouth
    B.add(tube(T, [[0, 1.63, 0, 0.05, 0.05], [0, 1.5, 0.005, 0.055, 0.055]], 8, 2), 'face', function (x, y) { return chainW(y, ['head', 'neck', 'chest'], [1.6, 1.5], 0.04); });
    B.add(placed(T, new T.SphereGeometry(0.1, 16, 12), 0, 1.69, -0.005, 0, 0, 0, 0.88, 1.12, 1), 'face', 'head');
    [-1, 1].forEach(function (sx) { B.add(placed(T, new T.SphereGeometry(0.0115, 8, 6), sx * 0.034, 1.705, -0.089), 'glow', 'head'); });
    var mask = placed(T, new T.SphereGeometry(0.108, 16, 8, PI * 1.05, PI * 0.9, PI * 0.5, PI * 0.5), 0, 1.69, -0.004, 0, 0, 0, 0.9, 1.1, 1.05);
    var MP = mask.attributes.position; for (i = 0; i < MP.count; i++) if (MP.getY(i) > 1.66) MP.setY(i, 1.66 + (MP.getY(i) - 1.66) * 0.4);
    mask.computeVertexNormals();
    B.add(mask, 'scarf', 'head');
    B.add(placed(T, new T.TorusGeometry(0.085, 0.04, 8, 18), 0, 1.535, 0.0, PI / 2 + 0.15, 0, 0, 1, 0.92, 1), 'scarf', function (x, y) { return chainW(y, ['head', 'neck', 'chest'], [1.6, 1.5], 0.05); });
    // the scarf's tail that streams from the back of the neck
    var tail = sheet(T, 2, low ? 6 : 8, function (u, v, p) { var w = lerp(0.05, 0.035, v); p.set(lerp(0.09, 0.24, v) + (u - 0.5) * w * 2, lerp(1.5, 1.04, v), lerp(0.19, 0.33, v) + 0.012 * Math.sin(v * 9)); });
    B.add(tail, 'scarf', scarfW, [1, 3]);
    // the hood: deep, pointed at the back, open at the front; the inside is dark
    function hoodShell(r, reg, shrink) {
      var gap = 1.75, g = new T.SphereGeometry(r, low ? 18 : 26, low ? 12 : 16, 1.5 * PI + gap / 2, TAU - gap, 0, 2.55);
      var HP = g.attributes.position;
      for (var k = 0; k < HP.count; k++) {
        var x = HP.getX(k), yy = HP.getY(k), z = HP.getZ(k), back = Math.max(0, z / r), top = Math.max(0, yy / r);
        z += 0.1 * back * back * top; yy += 0.05 * back * back * top; x *= 1 - 0.2 * top * top;
        x *= 0.95; z *= 1.08;
        if (yy < -0.04) { var d = (-0.04 - yy); x *= 1 + d * 3.2; z *= 1 + d * 2.0; }
        HP.setXYZ(k, x, yy, z);
      }
      g.computeVertexNormals();
      placed(T, g, 0, 1.705 - shrink, 0.012, -0.12);
      B.add(g, reg, function (x, y) { return y > 1.6 ? { head: 1 } : chainW(y, ['head', 'neck'], [1.56], 0.05); });
    }
    if (o.look !== 'runner') { hoodShell(0.158, 'hood', 0); hoodShell(0.148, 'hoodIn', 0.004); }
    else {
      // the runner: a black felt hat with a wide brim, a band of brass, an ivory plume that sweeps back
      var headW = function () { return { head: 1 }; };
      B.add(placed(T, new T.SphereGeometry(0.112, 16, 10, 0, TAU, 0, PI * 0.55), 0, 1.7, 0.004, 0, 0, 0, 0.95, 1.05, 1.02), 'hood', headW);
      B.add(placed(T, new T.CylinderGeometry(0.27, 0.27, 0.014, 28, 1), 0, 1.79, 0.01, -0.1, 0, 0.06), 'hood', headW);
      B.add(placed(T, new T.CylinderGeometry(0.105, 0.125, 0.15, 20, 1), 0, 1.86, 0.012, -0.1, 0, 0.06), 'hood', headW);
      B.add(placed(T, new T.CylinderGeometry(0.127, 0.127, 0.03, 20, 1, true), 0, 1.81, 0.01, -0.1, 0, 0.06), 'brass', headW);
      B.add(tube(T, [[0.09, 1.86, -0.02, 0.022, 0.012], [0.13, 1.98, 0.08, 0.04, 0.016], [0.15, 2.02, 0.22, 0.045, 0.016], [0.14, 1.95, 0.36, 0.03, 0.012], [0.12, 1.86, 0.42, 0.008, 0.006]], 8, 4), 'ember', headW);
    }
    // the cowl that falls from the hood over the shoulders
    var cowl = lathe(T, [[0.27, 1.31], [0.255, 1.37], [0.21, 1.44], [0.15, 1.5], [0.11, 1.55]], seg, function (th, t) { return 1 + 0.035 * Math.sin(th * 6) + (t < 0.15 ? 0.03 * Math.cos(th * 11) : 0); });
    var CP = cowl.attributes.position; for (i = 0; i < CP.count; i++) CP.setZ(i, CP.getZ(i) * 0.82);
    cowl.computeVertexNormals();
    B.add(cowl, 'hood', function (x, y) { return chainW(y, ['neck', 'chest'], [1.5], 0.05); });
    // the long cloak, singed and ragged at the hem
    var jag = rng(91), jags = []; for (i = 0; i <= 16; i++) jags.push(jag());
    var cloak = sheet(T, low ? 8 : 12, low ? 10 : 14, function (u, v, p) {
      var hw = lerp(0.17, 0.45, Math.pow(v, 0.7)), x = (u - 0.5) * 2 * hw;
      var jj = jags[Math.round(u * 16)], y = lerp(1.47, 0.36, v) + (v > 0.9 ? (jj - 0.3) * 0.09 * sstep(0.9, 1, v) : 0);
      var z = lerp(0.08, 0.24, sstep(0, 0.2, v)) + 0.06 * sstep(0.3, 1, v) - x * x * lerp(2.4, 1.0, v) + 0.02 * v * Math.cos(u * PI * 10);
      p.set(x, y, z);
    });
    B.add(cloak, 'cloak', cloakW);
    // arms: tight sleeves, leather bracers, dark gloves
    ['L', 'R'].forEach(function (s) {
      var sx = s === 'L' ? -1 : 1, x0 = 0.195 * sx;
      B.add(placed(T, new T.SphereGeometry(0.064, 10, 8), x0, 1.45, 0), 'sleeve', armW(s));
      B.add(tube(T, [[x0, 1.48, 0, 0.058, 0.06], [x0, 1.32, 0, 0.058, 0.06], [0.205 * sx, 1.16, 0, 0.054, 0.056]], 10, 2), 'sleeve', armW(s));
      B.add(tube(T, [[0.205 * sx, 1.19, 0, 0.052, 0.054], [0.21 * sx, 1.08, 0, 0.054, 0.056], [0.215 * sx, 0.95, 0, 0.042, 0.044]], 10, 2), 'sleeve', armW(s), [1, 1]);
      B.add(tube(T, [[0.212 * sx, 1.09, 0, 0.058, 0.06], [0.215 * sx, 0.97, 0, 0.048, 0.05]], 10, 1), 'leather', armW(s));
      B.add(placed(T, handGeo(T, sx, 0.95, 1.0), 0.215 * sx, 0.93, 0), 'boot', 'hd' + s);
      // legs: close trousers, ash wraps from the knee down, soft boots
      var lx = 0.095 * sx;
      B.add(tube(T, [[lx, 0.96, 0, 0.08, 0.085], [lx, 0.72, -0.01, 0.072, 0.077], [lx, 0.5, 0, 0.058, 0.062]], 10, 2), 'trousers', legW(s));
      B.add(tube(T, [[lx, 0.55, 0.005, 0.06, 0.064], [lx, 0.4, 0.01, 0.057, 0.061], [lx, 0.2, 0.008, 0.046, 0.05], [lx, 0.12, 0, 0.048, 0.052]], 10, 2), 'wrap', legW(s), [1, 3]);
      B.add(tube(T, [[lx, 0.07, 0.065, 0.042, 0.038], [lx, 0.065, 0.0, 0.053, 0.046], [lx, 0.05, -0.1, 0.05, 0.036], [lx, 0.045, -0.17, 0.03, 0.022], [lx, 0.05, -0.19, 0.01, 0.01]], 10, 3), 'boot', 'ft' + s);
      B.add(placed(T, new T.BoxGeometry(0.1, 0.016, 0.26), lx, 0.009, -0.05), 'dark', 'ft' + s);
    });
    return B;
  }

  // Hermes's head: the EclipseFigure face of the hub (silver hair, white beard, kind tired eyes), merged to four draws
  function buildHermesHead(T, low) {
    var F = window.EclipseFigure, holder = new T.Group();
    if (!F || !F.head) return null;
    var rig = F.head({ size: 0.15, skin: 0xd08a62, age: 0.85, iris: 0x5f86b4, brow: { color: 0xe8e6e2, thick: 1.25 }, nose: 1.1, jaw: 0.55, seed: 43, detail: low ? 34 : 52, mouth: false });
    holder.add(rig.group);
    var hairMat = F.mat({ map: F.hairTex(0xeceae6, { dark: 0x7c86a0, light: 0xffffff }), side: T.DoubleSide }, 0xffffff, 0.35);
    F.hair(rig, { mat: hairMat, front: 0.74 });
    F.beard(rig, { mat: hairMat, length: 1.75, moustache: 1.1, drape: 0.72, forward: 0.1, drop: 0.14 });
    [[-0.55, 0.1], [0, 0.0], [0.55, 0.1]].forEach(function (q, i) {
      var x = q[0], dz = q[1];
      var lock = new T.Mesh(F.strands(F.tube([[x, 0.1, 0.78 - dz], [x * 1.05, -0.5, 0.86 - dz], [x * 0.95, -1.05, 0.72 - dz], [x * 0.8, -1.5, 0.6 - dz]], function (u) { return 0.3 - 0.2 * u; }, { segments: 10, radial: 10, flat: 0.5 }), { count: 4, depth: 0.03, seed: i }), hairMat);
      rig.group.add(lock);
    });
    // the brows are the same white as the hair; the lashes are too small to see at a runner's distance
    var remap = new Map(), skip = [];
    rig.eyes.forEach(function (e) {
      e.lid.rotation.x = 0.3; e.lower.rotation.x = -0.42;
      e.brow.traverse(function (m) { if (m.isMesh) remap.set(m.material, hairMat); });
      e.lid.traverse(function (m) { if (m.isMesh && m !== e.lid) skip.push(m.material); });
    });
    var meshes = mergeByMaterial(T, holder, remap, skip);
    holder.remove(rig.group);
    meshes.forEach(function (m) { holder.add(m); });
    return { group: holder, meshes: meshes };
  }

  // Silvia's head: a young EclipseFigure face, dark-brown hair drawn back into a ponytail, merged to a few draws
  function buildSilviaHead(T, low) {
    var F = window.EclipseFigure, holder = new T.Group();
    if (!F || !F.head) return null;
    var rig = F.head({ size: 0.145, skin: 0xe2a888, age: 0.22, iris: 0x4a3020, brow: { color: 0x3a2418, thick: 0.85 }, nose: 0.9, jaw: 0.42, cheek: 1.05, seed: 23, detail: low ? 34 : 52, mouth: false });
    holder.add(rig.group);
    var hairMat = F.mat({ map: F.hairTex(0x4a2c1a, { dark: 0x22120a, light: 0x8a5a3a }), side: T.DoubleSide }, 0xffd8b0, 0.3);
    F.hair(rig, { mat: hairMat, front: 0.66, temples: 0.06, side: 0.3, nape: -0.85, thick: 0.13 });
    var tail = new T.Mesh(F.strands(F.tube([[0, 0.45, 0.92], [0, 0.15, 1.22], [0, -0.45, 1.38], [0.05, -1.15, 1.3], [0.08, -1.8, 1.12]], function (u) { return 0.3 - 0.18 * u; }, { segments: 14, radial: 10, flat: 0.35 }), { count: 5, depth: 0.03, seed: 7 }), hairMat);
    rig.group.add(tail);
    var remap = new Map(), skip = [];
    rig.eyes.forEach(function (e) {
      e.lid.rotation.x = 0.18; e.lower.rotation.x = -0.4;
      e.brow.traverse(function (m) { if (m.isMesh) remap.set(m.material, hairMat); });
      e.lid.traverse(function (m) { if (m.isMesh && m !== e.lid) skip.push(m.material); });
    });
    var meshes = mergeByMaterial(T, holder, remap, skip);
    holder.remove(rig.group);
    meshes.forEach(function (m) { holder.add(m); });
    return { group: holder, meshes: meshes };
  }

  // ------------------------------------------------------------------------------------------------ poses
  // hanging from a rope: both hands over the head; o.swing = 1 swings the legs (the rope swing), else a slide
  function hangPose(P, t, A, G, swing) {
    stand(P);
    var w = Math.sin(t * 2.62);
    P[RY] = -0.02; P[PITCH] = swing ? -0.12 * w : 0.08; P[SPX] = -0.05; P[CHX] = -0.08;
    P[AL] = 2.95; P[AR] = 2.95; P[AL + 2] = -0.22; P[AR + 2] = 0.22; P[AL + 3] = 0.12; P[AR + 3] = 0.12; P[AL + 4] = -0.2; P[AR + 4] = -0.2;
    var lf = swing ? 0.35 + 0.3 * w : 0.75;
    P[LL] = lf + 0.05; P[LR] = lf - 0.05; P[LL + 2] = swing ? -0.35 - 0.2 * w : -0.25; P[LR + 2] = swing ? -0.45 - 0.2 * w : -0.7;
    P[LL + 3] = -0.3; P[LR + 3] = -0.3; P[LL + 1] = -0.04; P[LR + 1] = 0.04;
    P[HDX] = -0.15; P[CLOAK] = swing ? 0.3 * w : 0.25;
    P[RY] += 0;
  }
  function stand(P) {
    for (var i = 0; i < NCH; i++) P[i] = 0;
    P[AL + 2] = -0.1; P[AR + 2] = 0.1; P[AL + 3] = 0.18; P[AR + 3] = 0.18; P[AL + 4] = 0.1; P[AR + 4] = 0.1;
  }
  // place a foot by IK: (fz, fy) the ankle in the actor's space (fz < 0 ahead), footPitch the sole's angle (+ toe up)
  function legIK(P, base, fz, fy, footPitch) {
    var ph = P[PITCH], c = Math.cos(ph), s = Math.sin(ph), j0 = GEO.hipJy - PIV;
    var Jy = PIV + P[RY] + j0 * c, Jz = P[RZ] + j0 * s, dy = fy - Jy, dz = fz - Jz;
    var by = dy * c + dz * s, bz = -dy * s + dz * c;
    var A = GEO.thigh, Bl = GEO.shin, D = clamp(Math.sqrt(by * by + bz * bz), 0.14, A + Bl - 1e-4);
    var baseA = Math.atan2(-bz, -by);
    var alpha = Math.acos(clamp((A * A + D * D - Bl * Bl) / (2 * A * D), -1, 1));
    var knee = PI - Math.acos(clamp((A * A + Bl * Bl - D * D) / (2 * A * Bl), -1, 1));
    P[base] = baseA + alpha; P[base + 2] = -knee; P[base + 3] = footPitch - ph - P[base] - P[base + 2];
  }
  function headLevel(P, k) { P[HDX] += -(P[PITCH] + P[SPX] + P[CHX] + P[NKX]) * k; }

  // the run: o.dip (m lower), o.pitch (extra lean), o.arms (0 = no arm swing)
  function runPose(P, A, G, o) {
    stand(P);
    o = o || {};
    var sp = A.bodySpeed, ph = A.phase, st = G.stance;
    var L = Math.min(G.maxStride, sp * st / Math.max(0.6, A.freq));
    var bob = (0.022 + 0.0028 * Math.min(sp, 14)) * G.bob;
    var c4 = Math.cos(TAU * 2 * (ph - st / 2));
    P[RY] = -0.035 - bob * c4 - (o.dip || 0);
    P[PITCH] = -(0.06 + 0.0115 * Math.min(sp, 15)) * G.lean - 0.02 * c4 + (o.pitch || 0);
    P[SPX] = -0.05 * G.lean; P[CHX] = -0.04; P[NKX] = 0.02;
    var H = Math.min(0.62, 0.16 + 0.032 * sp) * G.kick;
    for (var side = 0; side < 2; side++) {
      var f = fract(ph + side * 0.5), base = side ? LR : LL, fz, fy, fp;
      if (f < st) {
        var u = f / st, e = (u - 0.5) * 2;
        fz = G.zc - L / 2 + L * u; fy = GEO.ankle + 0.07 * e * e * Math.min(1, sp / 6); fp = lerp(0.15, -0.45, u * u);
      } else {
        var w = (f - st) / (1 - st), ew = ease(w);
        fz = G.zc + L / 2 + 0.16 * Math.sin(PI * Math.min(1, w * 1.6)) * (1 - w) - (L + 0.06) * ew + 0.06 * sstep(0.8, 1, w);
        fy = GEO.ankle + 0.05 + H * Math.pow(Math.sin(PI * Math.pow(w, 0.75)), 1.3);
        fp = lerp(-0.95, 0.2, ease(w * 1.1));
      }
      legIK(P, base, fz, fy, fp);
      P[base + 1] = (side ? 1 : -1) * 0.03;
    }
    var arm = o.arms == null ? 1 : o.arms, aA = Math.min(1.05, 0.42 + 0.045 * sp) * G.armAmp * arm, ca = Math.cos(TAU * (ph - 0.04));
    P[AR] = 0.12 + aA * ca; P[AL] = 0.12 - aA * ca;
    P[AR + 3] = G.elbow + 0.32 * ca * arm; P[AL + 3] = G.elbow - 0.32 * ca * arm;
    P[AR + 2] = 0.17; P[AL + 2] = -0.17; P[AR + 4] = 0.2; P[AL + 4] = 0.2;
    var cl = Math.cos(TAU * ph);
    P[CHY] = 0.15 * cl * G.twist * arm; P[SPY] = 0.05 * cl * G.twist; P[HIPY] = -0.11 * cl * G.twist;
    P[ROLL] = 0.03 * Math.sin(TAU * ph);
    P[HDY] = -P[CHY] * 0.8 - P[SPY];
    headLevel(P, 0.75);
    P[HDX] += 0.03 * c4;
  }
  function idlePose(P, t) {
    stand(P);
    var br = Math.sin(t * 1.9), sw = Math.sin(t * 0.45);
    P[RY] = -0.012 + 0.006 * br; P[RX] = 0.015 * sw;
    P[CHX] = 0.02 * br; P[SPX] = -0.02;
    P[ROLL] = -0.02 * sw;
    P[HDY] = 0.35 * Math.sin(t * 0.37) * Math.sin(t * 0.21 + 1); P[HDX] = 0.05 * Math.sin(t * 0.3);
    P[AL + 2] = -0.12 - 0.02 * br; P[AR + 2] = 0.12 + 0.02 * br;
    legIK(P, LL, -0.05, GEO.ankle, 0); legIK(P, LR, 0.07, GEO.ankle, 0);
    P[LL + 1] = -0.03; P[LR + 1] = 0.05;
  }
  // keyframes: list of [time, fn(P)] → P between them, eased
  var KA = new Float32Array(NCH), KB = new Float32Array(NCH);
  function keys(P, t, list, A, G) {
    if (t <= list[0][0]) { list[0][1](P, A, G); return; }
    for (var i = 0; i < list.length - 1; i++) {
      if (t < list[i + 1][0]) {
        list[i][1](KA, A, G); list[i + 1][1](KB, A, G);
        var w = ease((t - list[i][0]) / (list[i + 1][0] - list[i][0]));
        for (var k = 0; k < NCH; k++) P[k] = KA[k] + (KB[k] - KA[k]) * w;
        return;
      }
    }
    list[list.length - 1][1](P, A, G);
  }

  // ---- Hermes ------------------------------------------------------------------------------------------------
  function jumpPose(P, t, A, G) {
    stand(P);
    var u = t / 0.65, vy = A.vy;
    // tuck: up to the top of the leap, then the legs reach down for the roof (by the fall speed when it is known)
    var k = u < 0.12 ? sstep(0, 0.12, u) * 0.6 : (vy > -1 ? lerp(0.6, 1, sstep(0.12, 0.45, u)) : clamp(1 - (-vy - 1) / 6, 0.15, 1));
    if (u > 0.6 && Math.abs(vy) < 0.01) k = lerp(1, 0.3, sstep(0.6, 1, u));
    var lead = 1 - sstep(0, 0.3, u);
    P[PITCH] = -0.18 - 0.12 * k; P[SPX] = -0.12 * k; P[CHX] = -0.08;
    P[LR] = lerp(0.2, 1.25, k) + 0.5 * lead; P[LR + 2] = lerp(-0.5, -1.7, k);
    P[LL] = lerp(-0.25, 1.05, k) - 0.4 * lead; P[LL + 2] = lerp(-0.6, -1.85, k) - 0.2 * lead;
    P[LR + 3] = -0.4 * k - 0.2; P[LL + 3] = -0.5 * k - 0.3;
    P[LL + 1] = -0.08; P[LR + 1] = 0.08;
    P[AL] = lerp(0.6, 1.5, k); P[AR] = lerp(-0.2, 1.1, k) + 0.6 * lead; P[AL + 2] = -lerp(0.25, 0.55, k); P[AR + 2] = lerp(0.25, 0.6, k);
    P[AL + 3] = 0.9; P[AR + 3] = 1.1;
    P[SQ] = u < 0.06 ? -0.13 * Math.sin(PI * u / 0.06) : 0.12 * bump(u, 0.06, 0.45);
    P[RY] = 0.04 * k;
    headLevel(P, 0.6);
    P[HDX] -= 0.15 * sstep(0.5, 1, u);
  }
  function fallPose(P, t) {
    stand(P);
    var w = t * 9;
    P[PITCH] = -0.3; P[SPX] = -0.1;
    P[AL] = 1.6 + 1.1 * Math.sin(w); P[AR] = 1.6 + 1.1 * Math.sin(w + PI); P[AL + 2] = -0.9; P[AR + 2] = 0.9;
    P[AL + 3] = 0.5; P[AR + 3] = 0.5;
    P[LL] = 0.45 + 0.55 * Math.sin(w * 0.8); P[LR] = 0.45 + 0.55 * Math.sin(w * 0.8 + PI);
    P[LL + 2] = -0.9 + 0.5 * Math.cos(w * 0.8); P[LR + 2] = -0.9 + 0.5 * Math.cos(w * 0.8 + PI);
    P[LL + 3] = -0.4; P[LR + 3] = -0.4;
    P[HDX] = -0.25; P[SQ] = 0.06;
  }
  var ROLL_T0 = new Float32Array(NCH);
  function rollPose(P, t, A, G) {
    var u = t / 0.6;
    runPose(P, A, G, {});
    var k = sstep(0, 0.18, u) * (1 - sstep(0.8, 1, u));
    var T0 = ROLL_T0;
    for (var i = 0; i < NCH; i++) T0[i] = P[i];
    // the ball: knees to the chest, arms round the shins, chin down
    stand(KA);
    KA[RY] = -0.5; KA[SPX] = -0.55; KA[CHX] = -0.4; KA[NKX] = -0.3; KA[HDX] = -0.35;
    KA[LL] = 1.95; KA[LR] = 1.85; KA[LL + 2] = -2.3; KA[LR + 2] = -2.25; KA[LL + 3] = -0.6; KA[LR + 3] = -0.6;
    KA[LL + 1] = -0.1; KA[LR + 1] = 0.1;
    KA[AL] = 1.0; KA[AR] = 1.0; KA[AL + 3] = 1.7; KA[AR + 3] = 1.7; KA[AL + 2] = -0.3; KA[AR + 2] = 0.3;
    for (i = 0; i < NCH; i++) P[i] = T0[i] + (KA[i] - T0[i]) * k;
    P[PITCH] = lerp(T0[PITCH], 0, k) - TAU * ease((u - 0.1) / 0.72);
    P[RZ] = -0.25 * bump(u, 0.05, 0.9);
    P[SQ] = -0.08 * bump(u, 0.0, 0.2) - 0.06 * bump(u, 0.82, 1);
    P[CLOAK] = -0.3 * k;
  }
  function crashKeys(G) {
    return [
      [0, function (P) { stand(P); P[PITCH] = 0.35; P[RZ] = 0.15; P[RY] = 0.04; P[SPX] = 0.25; P[HDX] = 0.45; P[AL] = 1.5; P[AR] = 1.7; P[AL + 2] = -0.7; P[AR + 2] = 0.7; P[AL + 3] = 0.4; P[AR + 3] = 0.3; legIK(P, LL, -0.25, 0.2, 0); legIK(P, LR, 0.1, 0.12, 0); P[SQ] = -0.1; }],
      [0.32, function (P) { stand(P); P[PITCH] = 0.95; P[RY] = 0.18; P[RZ] = 0.62; P[SPX] = 0.2; P[HDX] = 0.25; P[AL] = 2.3; P[AR] = 2.1; P[AL + 2] = -1.0; P[AR + 2] = 1.0; P[AL + 3] = 0.3; P[AR + 3] = 0.4; P[LL] = 0.9; P[LR] = 0.5; P[LL + 2] = -0.6; P[LR + 2] = -0.4; P[LL + 3] = -0.3; P[LR + 3] = -0.3; }],
      [0.58, function (P) { stand(P); P[PITCH] = 1.55; P[RY] = -0.8; P[RZ] = 1.02; P[SPX] = -0.1; P[HDX] = -0.1; P[AL] = 0.4; P[AR] = 0.3; P[AL + 2] = -1.35; P[AR + 2] = 1.3; P[AL + 3] = 0.2; P[AR + 3] = 0.3; P[LL] = 0.35; P[LR] = 0.2; P[LL + 2] = -0.5; P[LR + 2] = -0.3; P[LL + 3] = -0.6; P[LR + 3] = -0.6; P[SQ] = -0.1; P[CLOAK] = -0.4; }],
      [0.74, function (P) { stand(P); P[PITCH] = 1.47; P[RY] = -0.7; P[RZ] = 1.05; P[SPX] = -0.05; P[HDX] = -0.25; P[AL] = 0.6; P[AR] = 0.5; P[AL + 2] = -1.2; P[AR + 2] = 1.2; P[AL + 3] = 0.3; P[AR + 3] = 0.4; P[LL] = 0.45; P[LR] = 0.3; P[LL + 2] = -0.6; P[LR + 2] = -0.45; P[LL + 3] = -0.5; P[LR + 3] = -0.5; P[CLOAK] = -0.4; }],
      [0.95, LIE]
    ];
  }
  function LIE(P) { stand(P); P[PITCH] = 1.57; P[RY] = -0.79; P[RZ] = 1.05; P[SPX] = -0.06; P[HDX] = -0.32; P[AL] = 0.35; P[AR] = 0.25; P[AL + 2] = -1.25; P[AR + 2] = 1.3; P[AL + 3] = 0.35; P[AR + 3] = 0.25; P[LL] = 0.5; P[LR] = 0.18; P[LL + 2] = -0.85; P[LR + 2] = -0.3; P[LL + 3] = -0.5; P[LR + 3] = -0.6; P[CLOAK] = -0.4; }
  var GETUP_KEYS = [
    [0, LIE],
    [0.32, function (P) { stand(P); P[PITCH] = 0.3; P[RY] = -0.82; P[RZ] = 0.95; P[SPX] = -0.2; P[CHX] = -0.1; P[LL] = 1.75; P[LR] = 1.4; P[LL + 2] = -1.7; P[LR + 2] = -1.0; P[LL + 3] = -0.2; P[LR + 3] = -0.3; P[AL] = -0.7; P[AR] = -0.6; P[AL + 2] = -0.3; P[AR + 2] = 0.3; P[AL + 3] = 0.15; P[AR + 3] = 0.15; P[HDX] = -0.1; }],
    [0.62, function (P) { stand(P); P[PITCH] = -0.55; P[RY] = -0.46; P[RZ] = 0.55; P[SPX] = -0.15; P[HDX] = 0.45; P[AL] = 0.4; P[AR] = 0.9; P[AL + 2] = -0.35; P[AR + 2] = 0.3; P[AL + 3] = 0.6; P[AR + 3] = 0.8; legIK(P, LL, 0.42, GEO.ankle, 0); legIK(P, LR, 0.62, GEO.ankle + 0.05, -0.3); P[CLOAK] = -0.1; }],
    [1.0, function (P) { stand(P); P[PITCH] = -0.12; P[RY] = -0.03; P[AL] = 0.2; P[AR] = 0.3; P[AL + 3] = 0.6; P[AR + 3] = 0.7; P[AL + 2] = -0.15; P[AR + 2] = 0.15; legIK(P, LL, -0.05, GEO.ankle, 0); legIK(P, LR, 0.1, GEO.ankle, 0); headLevel(P, 0.8); }]
  ];
  var VICTORY_KEYS = [
    [0, function (P) { stand(P); P[PITCH] = 0.12; P[RY] = -0.06; P[AL] = 0.3; P[AR] = 0.5; P[AL + 2] = -0.5; P[AR + 2] = 0.4; P[AL + 3] = 0.6; P[AR + 3] = 0.6; legIK(P, LL, -0.3, GEO.ankle, 0.1); legIK(P, LR, 0.25, GEO.ankle, 0); headLevel(P, 1); }],
    [0.3, function (P) { stand(P); P[PITCH] = 0.04; P[RY] = -0.04; P[AL] = 0.2; P[AR] = 0.3; P[AL + 2] = -0.25; P[AR + 2] = 0.2; P[AL + 3] = 0.4; P[AR + 3] = 0.5; legIK(P, LL, -0.18, GEO.ankle, 0); legIK(P, LR, 0.18, GEO.ankle, 0); headLevel(P, 1); P[HDX] -= 0.2; }],
    [0.55, function (P) { stand(P); P[PITCH] = -0.75; P[RY] = -0.32; P[SPX] = -0.2; P[HDX] = 0.2; P[AR] = 1.55; P[AR + 2] = 0.12; P[AR + 3] = 0.15; P[AL] = 0.5; P[AL + 2] = -0.25; P[AL + 3] = 1.2; legIK(P, LL, 0.15, GEO.ankle, 0); legIK(P, LR, -0.32, GEO.ankle, 0); }],
    [1.1, VICTORY_UP],
    [1.6, VICTORY_UP]
  ];
  // the encore's bow (round 2): she straightens, sweeps the right arm up and across the chest, bows low with the left
  // arm out to the side, holds it, and comes up again with a little wave to the dark house
  var BOW_KEYS = [
    [0, function (P) { stand(P); P[PITCH] = 0.08; P[AL] = 0.3; P[AR] = 0.4; P[AL + 2] = -0.3; P[AR + 2] = 0.3; P[AL + 3] = 0.5; P[AR + 3] = 0.5; legIK(P, LL, -0.2, GEO.ankle, 0); legIK(P, LR, 0.2, GEO.ankle, 0); headLevel(P, 1); }],
    [0.45, function (P) { stand(P); P[PITCH] = 0.04; P[AR] = 2.2; P[AR + 2] = 0.5; P[AR + 3] = 0.3; P[AL] = 0.2; P[AL + 2] = -0.45; P[AL + 3] = 0.3; legIK(P, LL, -0.12, GEO.ankle, 0); legIK(P, LR, 0.22, GEO.ankle, 0); headLevel(P, 1); P[HDX] += 0.15; }],
    [1.05, BOW_LOW],
    [1.75, BOW_LOW],
    [2.4, function (P) { stand(P); P[PITCH] = 0.02; P[CHX] = 0.06; P[AR] = 2.6; P[AR + 2] = 0.35; P[AR + 3] = 0.5; P[AR + 5] = 0.2; P[AL] = 0.25; P[AL + 2] = -0.3; P[AL + 3] = 0.4; legIK(P, LL, -0.12, GEO.ankle, 0); legIK(P, LR, 0.16, GEO.ankle, 0); headLevel(P, 1); P[HDX] += 0.1; }]
  ];
  function BOW_LOW(P) { stand(P); P[PITCH] = -0.55; P[SPX] = -0.32; P[CHX] = -0.22; P[NKX] = -0.1; P[HDX] = -0.3; P[AR] = 0.85; P[AR + 2] = -0.55; P[AR + 3] = 1.75; P[AL] = 0.45; P[AL + 2] = -1.05; P[AL + 3] = 0.15; legIK(P, LL, -0.05, GEO.ankle, 0); legIK(P, LR, 0.3, GEO.ankle, 0); P[LR + 1] = 0.05; P[CLOAK] = 0.15; }
  function VICTORY_UP(P) { stand(P); P[PITCH] = 0.04; P[RY] = 0.0; P[CHX] = 0.12; P[SPX] = 0.04; P[HDX] = 0.32; P[HDY] = -0.12; P[AR] = 2.85; P[AR + 1] = 0.2; P[AR + 2] = 0.18; P[AR + 3] = 0.12; P[AR + 5] = 0; P[AL] = 0.55; P[AL + 2] = -0.55; P[AL + 3] = 1.9; P[AL + 4] = 0.2; legIK(P, LL, -0.12, GEO.ankle, 0); legIK(P, LR, 0.16, GEO.ankle, 0); P[LL + 1] = -0.05; P[LR + 1] = 0.06; }

  // ---- the scout ---------------------------------------------------------------------------------------------
  function vaultPose(P, t, A, G, o) {
    var u = t / 0.55, h = o.height == null ? 0.95 : o.height;
    runPose(P, A, G, {});
    var k = sstep(0, 0.2, u) * (1 - sstep(0.78, 1, u));
    stand(KA);
    KA[PITCH] = -0.45; KA[ROLL] = -0.42; KA[YAW] = 0.25; KA[SPX] = -0.2;
    KA[AL] = 1.15; KA[AL + 2] = -0.2; KA[AL + 3] = 0.15; KA[AL + 4] = -0.8;
    KA[AR] = 0.3; KA[AR + 2] = 1.1; KA[AR + 3] = 0.6;
    KA[LL] = 1.35; KA[LR] = 1.45; KA[LL + 1] = 0.35; KA[LR + 1] = 0.45; KA[LL + 2] = -1.4; KA[LR + 2] = -1.2; KA[LL + 3] = -0.4; KA[LR + 3] = -0.4;
    KA[HDX] = 0.35; KA[HDY] = -0.2;
    for (var i = 0; i < NCH; i++) P[i] += (KA[i] - P[i]) * k;
    P[RY] += h * Math.sin(PI * clamp((u - 0.06) / 0.86, 0, 1));
    P[SQ] = -0.1 * bump(u, 0, 0.12) - 0.12 * bump(u, 0.88, 1);
  }
  function caughtKeys() {
    return [
      [0, function (P) { stand(P); P[PITCH] = -0.25; P[AL] = 0.8; P[AR] = -0.3; P[AL + 3] = 1.2; P[AR + 3] = 1.0; legIK(P, LL, -0.3, GEO.ankle, 0); legIK(P, LR, 0.25, 0.2, -0.5); }],
      [0.25, function (P) { stand(P); P[PITCH] = 0.3; P[RY] = -0.12; P[AL] = 0.9; P[AR] = 0.7; P[AL + 2] = -0.6; P[AR + 2] = 0.6; P[AL + 3] = 0.8; P[AR + 3] = 0.7; legIK(P, LL, -0.4, GEO.ankle, 0.2); legIK(P, LR, 0.1, GEO.ankle, 0); P[HDX] = -0.1; }],
      [0.6, function (P) { stand(P); P[YAW] = PI; P[PITCH] = 0.18; P[RY] = -0.18; P[AL] = 1.35; P[AR] = 1.2; P[AL + 2] = -0.55; P[AR + 2] = 0.7; P[AL + 3] = 1.7; P[AR + 3] = 1.5; legIK(P, LL, -0.2, GEO.ankle, 0); legIK(P, LR, 0.25, GEO.ankle, 0); P[HDX] = 0.1; P[HDY] = 0.15; }],
      [1.0, CAUGHT_HOLD]
    ];
  }
  function CAUGHT_HOLD(P) { stand(P); P[YAW] = PI; P[RZ] = 0.0; P[PITCH] = 0.08; P[RY] = -0.2; P[SPX] = -0.12; P[AL] = 1.1; P[AR] = 0.9; P[AL + 2] = -0.55; P[AR + 2] = 0.65; P[AL + 3] = 1.6; P[AR + 3] = 1.4; legIK(P, LL, -0.12, GEO.ankle, 0); legIK(P, LR, 0.32, GEO.ankle, 0); P[LL + 1] = -0.12; P[LR + 1] = 0.12; P[HDX] = 0.05; P[HDY] = 0.2; }

  // ---- the states -------------------------------------------------------------------------------------------
  // loop: plays until told otherwise. dur: its length. next: where it goes when done (or 'hold'). lean: leans into
  // the lane changes on its own. overlay: added on top of the base state (the legs keep running).
  var HERMES_STATES = {
    idle: { loop: true, pose: function (P, t) { idlePose(P, t); } },
    run: { loop: true, lean: true, pose: function (P, t, A, G) { runPose(P, A, G); } },
    jump: { loop: true, dur: 0.65, lean: true, pose: jumpPose },
    fall: { loop: true, lean: true, pose: fallPose },
    land: { dur: 0.24, next: 'run', lean: true, blend: 0.05, pose: function (P, t, A, G) {
      var u = t / 0.24, d = bump(u, 0, 1);
      runPose(P, A, G, { dip: 0.17 * Math.pow(d, 0.7), pitch: -0.12 * d });
      P[SQ] = u < 0.35 ? -0.2 * Math.sin(PI * 0.5 * u / 0.35) : lerp(-0.2, 0, sstep(0.35, 0.75, u)) + 0.05 * bump(u, 0.65, 1);
      P[AL + 2] -= 0.35 * d; P[AR + 2] += 0.35 * d;
    } },
    roll: { dur: 0.6, next: 'run', lean: true, blend: 0.06, pose: rollPose },
    stumble: { dur: 0.7, next: 'run', lean: true, blend: 0.05, pose: function (P, t, A, G, o) {
      var u = t / 0.7, e = sstep(0, 0.14, u) * (1 - sstep(0.4, 1, u)), side = o.side || 0, fl = Math.sin(t * 19);
      runPose(P, A, G, { pitch: -0.42 * e, dip: 0.13 * e, arms: 1 - e });
      P[AL] += e * (0.9 + 0.35 * fl); P[AR] += e * (0.9 - 0.35 * fl); P[AL + 2] -= e * (1.05 + 0.2 * fl); P[AR + 2] += e * (1.05 - 0.2 * fl);
      P[AL + 3] = lerp(P[AL + 3], 0.3, e); P[AR + 3] = lerp(P[AR + 3], 0.3, e);
      P[HDX] += 0.35 * e; P[ROLL] += side * 0.28 * e; P[YAW] += side * 0.22 * e; P[RX] -= side * 0.12 * e;
      P[SQ] = -0.08 * bump(u, 0, 0.2);
    } },
    crash: { dur: 0.95, next: 'hold', blend: 0.06, pose: function (P, t, A, G) { keys(P, t, A.crashK, A, G); if (t > 0.95) { P[CHX] += 0.02 * Math.sin(t * 2.2); } } },
    getUp: { dur: 1.0, next: 'auto', blend: 0.05, pose: function (P, t, A, G) { keys(P, t, GETUP_KEYS, A, G); } },
    swing: { loop: true, blend: 0.1, pose: function (P, t, A, G) { hangPose(P, t, A, G, true); } },
    slide: { loop: true, blend: 0.12, pose: function (P, t, A, G) { hangPose(P, t, A, G, false); } },
    bow: { dur: 2.4, next: 'hold', blend: 0.18, pose: function (P, t, A, G) {
      keys(P, t, BOW_KEYS, A, G);
      if (t > 2.4) { P[CHX] += 0.02 * Math.sin((t - 2.4) * 1.8); P[AR + 2] += 0.08 * Math.sin((t - 2.4) * 2.2); }
    } },
    victory: { dur: 1.1, next: 'hold', blend: 0.15, pose: function (P, t, A, G) {
      keys(P, t, VICTORY_KEYS, A, G);
      if (t > 1.1) { var b = Math.sin((t - 1.1) * 1.8); P[CHX] += 0.02 * b; P[AR] += 0.04 * Math.sin((t - 1.1) * 1.3); P[AR + 2] += 0.05 * Math.sin((t - 1.1) * 0.9); }
    } }
  };
  var SCOUT_STATES = {
    idle: HERMES_STATES.idle,
    run: HERMES_STATES.run,
    jump: HERMES_STATES.jump, fall: HERMES_STATES.fall, land: HERMES_STATES.land, roll: HERMES_STATES.roll, stumble: HERMES_STATES.stumble,
    swing: HERMES_STATES.swing, slide: HERMES_STATES.slide,
    vault: { dur: 0.55, next: 'run', lean: true, blend: 0.06, pose: vaultPose },
    caught: { dur: 1.0, next: 'hold', blend: 0.08, pose: function (P, t, A, G) { keys(P, t, A.caughtK, A, G); if (t > 1) { P[RY] += 0.01 * Math.sin(t * 5); P[HDY] += 0.15 * Math.sin(t * 1.3); } } },
    flee: { loop: true, lean: true, blend: 0.3, pose: function (P, t, A, G) {
      runPose(P, A, G, { pitch: -0.08 });
      P[YAW] = PI * (1 - sstep(0, 0.3, t)) * (A.fromCaught ? 1 : 0);
    } }
  };
  // overlays, added on top of whatever the legs do. The lane leans have their own slot; the gestures (who: the runner
  // that has them) share one slot, cross-fade when one replaces another, and touch only the upper body, so the feet keep
  // their contact and the base states keep their timing. k: how much of the gesture shows (less with reduced motion).
  var OVERLAYS = {
    laneLeft: { dur: 0.22, lane: true, pose: function (P, u, o, A) { lanePose(P, u, -1); } },
    laneRight: { dur: 0.22, lane: true, pose: function (P, u, o, A) { lanePose(P, u, 1); } },
    lookBack: { dur: 0.7, who: 'scout', pose: function (P, u, o, A, k) {
      var e = k * Math.pow(bump(u, 0, 1), 0.6);
      P[HDY] += -1.15 * e; P[CHY] += -0.5 * e; P[SPY] += -0.2 * e; P[HDX] += 0.1 * e; P[ROLL] += 0.06 * e;
    } },
    taunt: { dur: 1.2, who: 'scout', pose: function (P, u, o, A, k) {
      var e = k * sstep(0, 0.15, u) * (1 - sstep(0.82, 1, u)), wv = Math.sin(u * 1.2 * 13);
      P[HDY] += -1.05 * e; P[CHY] += -0.55 * e; P[SPY] += -0.15 * e; P[HDZ] += 0.25 * e;
      P[AR] = lerp(P[AR], 2.5, e); P[AR + 2] = lerp(P[AR + 2], 0.45 + 0.2 * wv, e); P[AR + 3] = lerp(P[AR + 3], 0.5 + 0.35 * wv, e); P[AR + 4] = lerp(P[AR + 4], 0, e);
    } },
    // the gap is small: two quick glances back, one over each shoulder, the shoulders drawn in
    nervous: { dur: 0.6, who: 'scout', pose: function (P, u, o, A, k) {
      var a = k * Math.pow(bump(u, 0, 0.46), 0.7), b = k * Math.pow(bump(u, 0.4, 0.96), 0.7), h = k * sstep(0, 0.12, u) * (1 - sstep(0.82, 1, u));
      P[HDY] += -1.0 * a + 0.9 * b; P[CHY] += -0.36 * a + 0.3 * b; P[SPY] += -0.12 * a + 0.1 * b; P[HDX] += 0.08 * (a + b);
      P[CHX] -= 0.1 * h; P[NKX] -= 0.08 * h; P[AL + 3] += 0.3 * h; P[AR + 3] += 0.3 * h; P[AL + 2] += 0.12 * h; P[AR + 2] -= 0.12 * h;
    } },
    // Hermes: a fist pump (upper arm out in front, forearm up, one punch down and back)
    cheer: { dur: 0.45, who: 'hermes', pose: function (P, u, o, A, k) {
      var e = k * sstep(0, 0.22, u) * (1 - sstep(0.74, 1, u)), pump = bump(u, 0.3, 0.66), s = o.side === 'left' ? -1 : 1, B = s > 0 ? AR : AL;
      P[B] = lerp(P[B], 2.35 - 0.6 * pump, e); P[B + 1] = lerp(P[B + 1], 0, e); P[B + 2] = lerp(P[B + 2], s * 0.42, e);
      P[B + 3] = lerp(P[B + 3], 1.45 + 0.45 * pump, e); P[B + 4] = lerp(P[B + 4], -0.25, e); P[B + 5] = lerp(P[B + 5], 0, e);
      P[CHX] += (0.1 - 0.05 * pump) * e; P[CHY] += s * 0.1 * e; P[HDX] += 0.16 * e; P[HDZ] -= s * 0.08 * e;
    } },
    // Hermes: an arm reaches out toward a coin or a spark (o.aim is worked out each frame from o.target)
    reach: { dur: 0.25, who: 'hermes', pose: function (P, u, o, A, k) {
      var m = o.aim || { side: 1, th: 1.3, ph: 0.3 }, s = m.side, B = s > 0 ? AR : AL, e = k * sstep(0, 0.36, u) * (1 - sstep(0.7, 1, u));
      P[B] = lerp(P[B], m.th, e); P[B + 1] = lerp(P[B + 1], 0, e); P[B + 2] = lerp(P[B + 2], m.ph, e);
      P[B + 3] = lerp(P[B + 3], 0.16, e); P[B + 4] = lerp(P[B + 4], -0.25, e); P[B + 5] = lerp(P[B + 5], 0, e);
      P[CHY] += s * 0.2 * e; P[SPY] += s * 0.06 * e; P[HDY] -= s * 0.12 * e; P[HDX] -= 0.06 * e;
    } }
  };
  var GESTURE_BLOCK = { hermes: { crash: 1, getUp: 1, victory: 1, bow: 1, roll: 1, stumble: 1, swing: 1, slide: 1 }, scout: { caught: 1, flee: 1, swing: 1, slide: 1 } };
  function lanePose(P, u, dir) {
    var e = sstep(0, 0.25, u) * (1 - sstep(0.45, 1, u));
    P[ROLL] += -dir * 0.32 * e; P[YAW] += -dir * 0.22 * e; P[RX] += dir * 0.04 * e;
    P[HDZ] += dir * 0.2 * e;
    if (dir > 0) { P[AL + 2] -= 0.5 * e; P[AL] += 0.3 * e; } else { P[AR + 2] += 0.5 * e; P[AR] += 0.3 * e; }
    P[(dir > 0 ? LR : LL) + 1] += dir * 0.18 * e;
    P[(dir > 0 ? LL : LR) + 1] += dir * 0.1 * e;
  }

  var DURATIONS = {
    hermes: { idle: 'loop', run: 'loop', laneLeft: 0.22, laneRight: 0.22, cheer: 0.45, reach: 0.25, jump: 0.65, fall: 'loop', land: 0.24, roll: 0.6, stumble: 0.7,
      crash: 0.95, getUp: 1.0, victory: { grab: 0.55, raised: 1.1 }, bow: 2.4 },
    scout: { idle: 'loop', run: 'loop', vault: 0.55, lookBack: 0.7, nervous: 0.6, taunt: 1.2, caught: { drop: 0.35, done: 1.0 }, flee: { turn: 0.3, fadeStart: 0.5, fadeEnd: 1.7 },
      laneLeft: 0.22, laneRight: 0.22, jump: 0.65, land: 0.24, stumble: 0.7 }
  };

  // ------------------------------------------------------------------------------------------------ the actor
  function makeActor(T, kind, opts) {
    opts = opts || {};
    var low = opts.lowPower != null ? !!opts.lowPower : ((navigator.hardwareConcurrency || 4) <= 4);
    var o = { lowPower: low, staff: opts.staff || 'none', look: kind === 'hermes' ? 'silvia' : 'runner' };
    var isHermes = kind === 'hermes';
    var G = isHermes
      ? { stance: 0.28, maxStride: 1.0, zc: 0.04, bob: 1, lean: 1, kick: 1, armAmp: 1, elbow: 1.4, twist: 1, cad: 1, scale: 1 }
      : { stance: 0.27, maxStride: 1.02, zc: 0.05, bob: 0.9, lean: 1.2, kick: 1.12, armAmp: 1.05, elbow: 1.5, twist: 1.15, cad: 1.06, scale: 0.955 };
    var STATES = isHermes ? HERMES_STATES : SCOUT_STATES;

    var names = ['hips', 'spine', 'chest', 'neck', 'head', 'uaL', 'faL', 'hdL', 'uaR', 'faR', 'hdR', 'thL', 'shL', 'ftL', 'thR', 'shR', 'ftR', 'cl0', 'cl1', 'cl2', 'cl3'];
    if (!isHermes) names = names.concat(['sc0', 'sc1', 'sc2']);
    var sk = makeSkeleton(T, names), bn = sk.bones;

    var atlas = buildAtlas(T, low, isHermes ? SILVIA_PAINT : RUNNER_PAINT);
    var mat = atlasMaterial(T, atlas, isHermes ? 0xffe0b0 : 0xffc0a0);
    var RM = { on: opts.reducedMotion != null ? !!opts.reducedMotion : !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) };
    // the cloak's shimmer (setGlow): the gold thread and the stars of the cloak brighten and a slow sheen runs over them
    var glowU = { value: 0 }, glowT = { value: 0 }, glowW = { value: 1 };
    if (isHermes) {
      var prevOBC = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey;
      mat.onBeforeCompile = function (sh, r) {
        if (prevOBC) prevOBC.call(this, sh, r);
        sh.uniforms.uGlow = glowU; sh.uniforms.uGlowT = glowT; sh.uniforms.uGlowW = glowW;
        if (sh.fragmentShader.indexOf('#include <emissivemap_fragment>') < 0) return;
        sh.fragmentShader = 'uniform float uGlow;\nuniform float uGlowT;\nuniform float uGlowW;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n#ifdef USE_EMISSIVEMAP\n  if (uGlow > 0.001) {\n' +
          '    float gw = 0.62 + 0.38 * uGlowW * sin(vUv.y * 70.0 + vUv.x * 30.0 - uGlowT * 5.5);\n' +
          '    float fr = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.2);\n' +
          '    float cl = clamp((diffuseColor.b - diffuseColor.r) * 4.0, 0.0, 1.0);\n' +
          '    float band = pow(0.5 + 0.5 * sin(vUv.y * 22.0 + vUv.x * 9.0 - uGlowT * 4.0), 8.0) * uGlowW + 0.25 * (1.0 - uGlowW);\n' +
          '    totalEmissiveRadiance += uGlow * (emissiveColor.rgb * 3.0 * gw + cl * (vec3(0.35, 0.5, 1.0) * 0.75 * fr + diffuseColor.rgb * 0.9 * band + vec3(0.06, 0.08, 0.16)));\n  }\n#endif');
      };
      mat.customProgramCacheKey = function () { return (prevKey ? prevKey.call(this) : '') + '-rpglow'; };
    }
    var builder = isHermes ? buildHermesBody(T, sk, o) : buildScoutBody(T, sk, o);
    var mesh = new T.SkinnedMesh(builder.geometry(), mat);
    mesh.add(bn.hips);
    mesh.updateMatrixWorld(true);
    mesh.bind(new T.Skeleton(sk.list));
    mesh.frustumCulled = false;
    mesh.castShadow = opts.castShadow !== false;
    mesh.name = 'bc-' + kind + '-body';

    var group = new T.Group(); group.name = 'bc-' + kind;
    var squash = new T.Group(), pivot = new T.Group(), body = new T.Group();
    squash.scale.setScalar(G.scale);
    group.add(squash); squash.add(pivot); pivot.add(body); body.add(mesh);
    body.position.y = -PIV;

    var mats = [mat], headParts = null;
    if (isHermes) {
      headParts = buildSilviaHead(T, low);
      if (headParts) {
        headParts.group.position.set(0, 0.08, -0.005);
        bn.head.add(headParts.group);
        headParts.meshes.forEach(function (m) { m.castShadow = opts.castShadow !== false; mats.push(m.material); });
      } else {
        // no EclipseFigure: a plain head and dark-brown hair with a ponytail
        var hm = new T.MeshStandardMaterial({ color: 0xe0a888, roughness: 0.7 }), wm = new T.MeshStandardMaterial({ color: 0x4a2c1a, roughness: 0.8 });
        var hg = new T.Group(); hg.position.set(0, 0.08, 0);
        hg.add(new T.Mesh(new T.SphereGeometry(0.13, 16, 12), hm));
        var hr = new T.Mesh(new T.SphereGeometry(0.137, 16, 10, 0, TAU, 0, 1.7), wm); hr.position.set(0, 0.01, 0.01); hg.add(hr);
        var pt = new T.Mesh(new T.ConeGeometry(0.05, 0.3, 10), wm); pt.rotation.x = -0.5; pt.position.set(0, -0.08, 0.17); hg.add(pt);
        bn.head.add(hg); mats.push(hm, wm);
      }
    }

    // the spyglass (the scout carries it; Hermes holds it up at the end)
    var spy = makeSpyglass(T, low);
    mats.push(spy.userData.mesh.material, spy.userData.glint.material);
    var handSock = new T.Object3D(); handSock.position.set(0, -0.08, 0); handSock.rotation.set(PI - 0.6, 0, 0); bn.hdR.add(handSock);
    var satchelSock = null;
    if (isHermes) { spy.visible = false; handSock.add(spy); }
    else {
      satchelSock = new T.Object3D(); satchelSock.position.set(-0.27, 0.0, 0.06); satchelSock.rotation.set(0.32, 0, 0.12); bn.hips.add(satchelSock);
      if (opts.carry === 'hand') { handSock.add(spy); } else { spy.position.y = 0.04; satchelSock.add(spy); }
    }

    // the soft shadow under the feet
    var blob = null;
    if (opts.blob !== false) {
      blob = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: blobTex(T), color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      blob.rotation.x = -PI / 2; blob.renderOrder = 1; blob.scale.set(0.95, 0.75, 1);
      group.add(blob); mats.push(blob.material);
    }

    // the cloth chains
    var chains = [{ bones: [bn.cl0, bn.cl1, bn.cl2, bn.cl3], share: [0.5, 0.22, 0.16, 0.12], maxIn: [0.04, 0.12, 0.16, 0.2], k: [150, 130, 115, 100], fl: 1, ph: 0, z: true }];
    if (!isHermes) chains.push({ bones: [bn.sc0, bn.sc1, bn.sc2], share: [0.55, 0.25, 0.2], maxIn: [0.1, 0.25, 0.3], k: [120, 100, 90], fl: 1.8, ph: 1.3, z: true });
    chains.forEach(function (c) { c.x = new Float32Array(c.bones.length); c.v = new Float32Array(c.bones.length); c.zx = new Float32Array(c.bones.length); c.zv = new Float32Array(c.bones.length); });

    var A = {
      state: 'run', t: 0, sOpts: {}, phase: 0, freq: 2.5, speed: 0, bodySpeed: 0, time: 0,
      vx: 0, vy: 0, vz: 0, rawVy: 0, prevRawVy: 0, prev: new T.Vector3(), hasPrev: false,
      blendT: 1, blendDur: 0.12, ov: null, gs: null, gsOld: null, glow: 0, glowTo: 0, done: false, grabbed: false, dropped: false, opacity: 1, fromCaught: false,
      crashK: crashKeys(G), caughtK: caughtKeys()
    };
    var SNAP = new Float32Array(NCH), CUR = new Float32Array(NCH), TGT = new Float32Array(NCH);
    var emit = function (name, data) { if (opts.onEvent) { try { opts.onEvent(name, data || {}); } catch (e) { /* the game's business */ } } };
    var drop = null;      // the falling spyglass

    function setState(name, so) {
      so = so || {};
      if (OVERLAYS[name]) {
        var od = OVERLAYS[name];
        if (od.lane) { A.ov = { name: name, t: 0, o: so }; return api; }
        if (od.who !== kind || GESTURE_BLOCK[kind][A.state]) return api;
        // a reach never cuts a cheer short
        if (name === 'reach' && A.gs && A.gs.name === 'cheer' && A.gs.t < 0.36) return api;
        if (A.gs) dropGesture();
        A.gs = { name: name, t: 0, o: Object.assign({}, so) };
        if (name === 'reach') aimReach(A.gs.o, true);
        return api;
      }
      if (!STATES[name]) return api;
      if (name === A.state && !so.restart && (STATES[name].loop || A.t < 0.12)) { A.sOpts = Object.assign(A.sOpts, so); return api; }
      for (var i = 0; i < NCH; i++) SNAP[i] = CUR[i];
      A.fromCaught = A.state === 'caught' || (name === 'flee' && A.dropped);
      A.state = name; A.t = 0; A.sOpts = so; A.done = false;
      A.blendT = 0; A.blendDur = so.blend != null ? so.blend : (STATES[name].blend != null ? STATES[name].blend : 0.12);
      if (name === 'land') emit('land', {});
      if (name === 'victory') A.grabbed = false;
      if (name === 'caught') { A.dropped = false; A.ov = null; if (A.gs) { if (A.gs.name === 'taunt') endTaunt(); A.gs = null; } A.gsOld = null; }
      if (name === 'flee') A.fadeT = 0;
      return api;
    }
    // the gesture that is replaced (or no longer fits the state) fades out over 0.1 s
    function dropGesture() {
      if (A.gs.name === 'taunt') endTaunt();
      A.gsOld = { g: A.gs, f: 1 };
      A.gs = null;
    }
    // where the reaching arm points: the target (a world position, or an Object3D followed every frame) seen from the shoulder
    var aimV = null;
    function aimReach(o, first) {
      var tg = o.target, m = o.aim || (o.aim = { side: 1, th: 1.3, ph: 0.3 });
      if (!tg) return;
      if (!aimV) aimV = new T.Vector3();
      if (tg.isObject3D) tg.getWorldPosition(aimV);
      else if (tg.x != null) { if (first) o.target = { x: tg.x, y: tg.y || 0, z: tg.z || 0 }; aimV.set(o.target.x, o.target.y, o.target.z); }
      else return;
      group.updateWorldMatrix(true, false);
      group.worldToLocal(aimV);
      aimV.divideScalar(G.scale);
      if (first) m.side = aimV.x >= 0 ? 1 : -1;
      aimV.x -= m.side * 0.21; aimV.y -= 1.42;
      var len = aimV.length();
      if (len < 1e-4) return;
      aimV.divideScalar(len);
      var ph = Math.asin(clamp(aimV.x, -1, 1)), th = Math.atan2(-aimV.z, -aimV.y);
      m.th = clamp(th, 0.35, 2.6);
      m.ph = m.side > 0 ? clamp(ph, -0.2, 1.15) : clamp(ph, -1.15, 0.2);
    }
    function endTaunt() { if (!isHermes && spy.parent === handSock && opts.carry !== 'hand') { spy.position.set(0, 0.04, 0); spy.rotation.set(0, 0, 0); satchelSock.add(spy); } }

    var tmpV = new T.Vector3();
    function update(dt, ctx) {
      ctx = ctx || {};
      if (!(dt > 0)) dt = 0;
      dt = Math.min(dt, 0.1);
      A.time += dt;
      // how the group moved: the lean into lane changes, the cloak in the fall, the cadence when no speed is given
      var p = group.position;
      if (A.hasPrev && dt > 0) {
        var vx = (p.x - A.prev.x) / dt, vy = (p.y - A.prev.y) / dt, vz = (p.z - A.prev.z) / dt;
        if (Math.abs(vx) > 40 || Math.abs(vy) > 40 || Math.abs(vz) > 60) { vx = A.vx; vy = 0; vz = A.vz; }
        var k = Math.min(1, dt * 18);
        A.vx += (vx - A.vx) * k; A.vy += (vy - A.vy) * Math.min(1, dt * 30); A.vz += (vz - A.vz) * k;
        A.prevRawVy = A.rawVy; A.rawVy = vy;
      }
      A.prev.copy(p); A.hasPrev = true;
      var speed = ctx.speed != null ? ctx.speed : Math.max(0, -A.vz);
      A.speed = speed; A.bodySpeed = speed / G.scale;
      A.freq = G.cad * clamp(1.15 + 0.16 * A.bodySpeed, 1.0, 3.45);
      var prevPh = A.phase;
      var st = STATES[A.state];
      var runs = A.state === 'run' || A.state === 'land' || A.state === 'stumble' || A.state === 'flee' || A.state === 'roll' || A.state === 'vault';
      if (runs || A.state === 'jump') A.phase = fract(A.phase + dt * A.freq);
      if (runs && A.state !== 'roll' && A.state !== 'vault' && A.bodySpeed > 0.5) {
        if (fract(prevPh) > A.phase) emit('step', { side: 'L', speed: speed });
        if (fract(prevPh + 0.5) > fract(A.phase + 0.5)) emit('step', { side: 'R', speed: speed });
      }
      // auto land: the fall ended on a roof
      if ((A.state === 'jump' || A.state === 'fall') && A.t > 0.12 && opts.autoLand !== false && A.prevRawVy < -1.5 && Math.abs(A.rawVy) < 0.05) setState('land');

      A.t += dt;
      st = STATES[A.state];
      if (!st.loop && st.dur && A.t >= st.dur) {
        if (st.next === 'hold') { if (!A.done) { A.done = true; if (A.sOpts.onEnd) A.sOpts.onEnd(A.state); } }
        else {
          var cb = A.sOpts.onEnd, from = A.state, nx = st.next === 'auto' ? (A.speed > 0.5 ? 'run' : 'idle') : st.next;
          setState(nx); if (cb) cb(from);
        }
        st = STATES[A.state];
      }
      if (A.state === 'crash' && A.done && A.sOpts.getUp) setState('getUp');
      st = STATES[A.state];
      st.pose(TGT, A.t, A, G, A.sOpts);
      A.blendT += dt;
      if (A.blendT < A.blendDur) { var w = ease(A.blendT / A.blendDur); for (var i = 0; i < NCH; i++) CUR[i] = SNAP[i] + (TGT[i] - SNAP[i]) * w; }
      else for (i = 0; i < NCH; i++) CUR[i] = TGT[i];
      // overlays and the lean that the lane changes give
      var P = FIN; for (i = 0; i < NCH; i++) P[i] = CUR[i];
      if (A.ov) {
        var od = OVERLAYS[A.ov.name]; A.ov.t += dt;
        var u = A.ov.t / od.dur;
        if (u >= 1) { var oc = A.ov.o.onEnd; A.ov = null; if (oc) oc(); }
        else od.pose(P, u, A.ov.o, A, 1);
      }
      var gk = RM.on ? 0.45 : 1;
      if (A.gs && GESTURE_BLOCK[kind][A.state]) dropGesture();
      if (A.gsOld) {
        var go = A.gsOld; go.f -= dt / 0.1; go.g.t += dt;
        if (go.f <= 0) A.gsOld = null;
        else OVERLAYS[go.g.name].pose(P, Math.min(0.999, go.g.t / OVERLAYS[go.g.name].dur), go.g.o, A, gk * go.f);
      }
      if (A.gs) {
        var gd = OVERLAYS[A.gs.name]; A.gs.t += dt;
        var gu = A.gs.t / gd.dur;
        if (A.gs.name === 'taunt') {
          if (gu > 0.14 && gu < 0.85 && spy.parent !== handSock && !A.dropped) { spy.position.set(0, 0.0, 0); spy.rotation.set(0, 0, 0); handSock.add(spy); }
          if (gu >= 0.85) endTaunt();
        }
        if (A.gs.name === 'reach') aimReach(A.gs.o, false);
        if (gu >= 1) { if (A.gs.name === 'taunt') endTaunt(); var gc = A.gs.o.onEnd, gn = A.gs.name; A.gs = null; if (gc) gc(gn); }
        else gd.pose(P, gu, A.gs.o, A, gk);
      }
      // the cloak's shimmer follows setGlow smoothly
      if (isHermes) {
        A.glow += (A.glowTo - A.glow) * Math.min(1, dt * 4);
        glowU.value = A.glow < 0.002 ? 0 : A.glow * (RM.on ? 0.65 : 1) * A.opacity;
        glowT.value = A.time; glowW.value = RM.on ? 0 : 1;
      }
      if (st.lean) {
        var lv = clamp(A.vx / 12, -1, 1);
        P[ROLL] += -lv * 0.2; P[YAW] += -lv * 0.12;
      }
      apply(P, dt);
      // Hermes takes the spyglass; the scout lets it fall
      if (A.state === 'victory' && !A.grabbed && A.t >= 0.55) {
        A.grabbed = true; spy.visible = true;
        var tg = A.sOpts.target; if (tg && tg.hideSpyglass) tg.hideSpyglass(); else if (tg && tg.isObject3D) tg.visible = false;
        if (A.sOpts.onGrab) A.sOpts.onGrab();
        emit('grab', {});
      }
      if (!isHermes && A.state === 'caught' && !A.dropped && A.t >= 0.35) dropSpyglass();
      if (drop) stepDrop(dt);
      if (spy.visible && spy.userData.glint) {
        var gl = spy.userData.glint; gl.material.opacity = 0.45 + 0.4 * Math.pow(0.5 + 0.5 * Math.sin(A.time * 3.1), 3) * A.opacity;
        gl.material.rotation = A.time * 0.6;
        var s = 0.22 + 0.06 * Math.sin(A.time * 2.3); gl.scale.set(s, s, 1);
      }
      // the flight into the dark
      if (A.state === 'flee' && A.sOpts.fade !== false) {
        A.fadeT += dt;
        var a = 1 - sstep(0.5, 1.7, A.fadeT);
        if (a !== A.opacity) setOpacity(a);
        if (a <= 0 && !A.done) { A.done = true; group.visible = false; emit('faded', {}); if (A.sOpts.onEnd) A.sOpts.onEnd('flee'); }
      }
      // the shadow stays on the roof
      if (blob) {
        var gy = ctx.groundY != null ? ctx.groundY - p.y : 0, hgt = Math.max(0, -gy);
        blob.position.set(0, gy + 0.02, (A.state === 'crash' || A.state === 'getUp') ? Math.max(0, CUR[RZ]) * 0.6 : 0);
        var bs = 1 / (1 + hgt * 0.6), lying = (A.state === 'crash' || A.state === 'getUp') ? 1 + 0.9 * clamp(CUR[PITCH] / 1.5, 0, 1) : 1;
        blob.scale.set(0.95 * bs, 0.72 * bs * lying, 1);
        blob.material.opacity = 0.5 * bs * A.opacity;
      }
    }
    var FIN = new Float32Array(NCH);

    function apply(P, dt) {
      var sq = P[SQ], sy = 1 + sq, sxz = 1 / Math.sqrt(Math.max(0.3, sy));
      squash.scale.set(G.scale * sxz, G.scale * sy, G.scale * sxz);
      pivot.position.set(P[RX], PIV + P[RY], P[RZ]);
      pivot.rotation.set(P[PITCH], P[YAW], P[ROLL], 'YXZ');
      bn.hips.rotation.set(0, P[HIPY], P[HIPZ]);
      bn.spine.rotation.set(P[SPX], P[SPY], P[SPZ]);
      bn.chest.rotation.set(P[CHX], P[CHY], P[CHZ]);
      bn.neck.rotation.set(P[NKX], P[HDY] * 0.3, 0);
      bn.head.rotation.set(P[HDX], P[HDY] * 0.7, P[HDZ]);
      bn.uaL.rotation.set(P[AL], P[AL + 1], P[AL + 2]); bn.faL.rotation.set(P[AL + 3], 0, 0); bn.hdL.rotation.set(P[AL + 4], 0, P[AL + 5]);
      bn.uaR.rotation.set(P[AR], P[AR + 1], P[AR + 2]); bn.faR.rotation.set(P[AR + 3], 0, 0); bn.hdR.rotation.set(P[AR + 4], 0, P[AR + 5]);
      bn.thL.rotation.set(P[LL], 0, P[LL + 1]); bn.shL.rotation.set(P[LL + 2], 0, 0); bn.ftL.rotation.set(P[LL + 3], 0, 0);
      bn.thR.rotation.set(P[LR], 0, P[LR + 1]); bn.shR.rotation.set(P[LR + 2], 0, 0); bn.ftR.rotation.set(P[LR + 3], 0, 0);
      clothStep(P, dt);
    }

    function clothStep(P, dt) {
      var v = Math.max(0, A.state === 'victory' || A.state === 'caught' || A.state === 'idle' || A.state === 'crash' || A.state === 'getUp' ? -A.vz : A.speed);
      var fallLift = clamp(-A.vy * 0.075, -0.35, 0.8);
      var bodyPitch = P[PITCH] + P[SPX] + P[CHX];
      var n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n;
      chains.forEach(function (c, ci) {
        var drag = clamp(0.058 * v * (ci ? 1.15 : 1), 0, 1.15) + fallLift + P[CLOAK];
        var fa = (0.04 + 0.011 * v) * c.fl, fw = 5 + 0.55 * v;
        for (var i = 0; i < c.bones.length; i++) {
          var tgt = -drag * c.share[i] * (1 + 0.3 * i) + fa * Math.sin(A.time * fw - i * 1.15 + c.ph) * (0.45 + 0.35 * i);
          if (i === 0) tgt -= bodyPitch;
          tgt = clamp(tgt, -1.35, c.maxIn[i]);
          var tz = -clamp(A.vx * 0.045, -0.5, 0.5) * (i ? 0.45 : 1) + 0.6 * P[ROLL] * (i ? 0 : 1) + fa * 0.4 * Math.sin(A.time * fw * 0.7 + i * 1.7 + c.ph);
          var kk = c.k[i], cc = 2 * 0.5 * Math.sqrt(kk);
          for (var s = 0; s < n; s++) {
            c.v[i] += (kk * (tgt - c.x[i]) - cc * c.v[i]) * h; c.x[i] += c.v[i] * h;
            c.zv[i] += (kk * (tz - c.zx[i]) - cc * c.zv[i]) * h; c.zx[i] += c.zv[i] * h;
          }
          c.x[i] = Math.min(c.x[i], c.maxIn[i] + 0.05);
          c.bones[i].rotation.set(c.x[i], 0, c.zx[i]);
        }
      });
    }

    function dropSpyglass() {
      A.dropped = true;
      var dest = group.parent || group;
      spy.updateMatrixWorld(true);
      dest.attach(spy);
      spy.visible = true;
      var q = new T.Vector3(); spy.getWorldPosition(q);
      var gp = new T.Vector3(); group.getWorldPosition(gp);
      drop = { vx: 0.25, vy: 1.6, vz: 0.9, floor: (dest === group ? 0 : gp.y) + 0.03, spin: 7, rest: false };
      if (dest !== group) { var inv = new T.Vector3(0, drop.floor, 0); dest.worldToLocal(inv); drop.floor = inv.y; }
      emit('drop', { position: q });
    }
    function stepDrop(dt) {
      if (drop.rest) return;
      drop.vy -= 9.8 * dt;
      spy.position.x += drop.vx * dt; spy.position.y += drop.vy * dt; spy.position.z += drop.vz * dt;
      spy.rotation.z += drop.spin * dt * 0.5; spy.rotation.x += drop.spin * dt;
      if (spy.position.y < drop.floor) {
        spy.position.y = drop.floor;
        if (Math.abs(drop.vy) > 1.0) { drop.vy = -drop.vy * 0.32; drop.vx *= 0.6; drop.vz *= 0.6; drop.spin *= 0.5; }
        else {
          drop.vy = 0; drop.vx *= 0.9; drop.vz *= 0.9; drop.spin *= 0.9;
          spy.rotation.x += (PI / 2 - spy.rotation.x) * Math.min(1, dt * 10);
          if (Math.abs(drop.vz) < 0.05) drop.rest = true;
        }
      }
    }

    function setOpacity(a) {
      A.opacity = a;
      mats.forEach(function (m) {
        if (m === (blob && blob.material)) return;
        var tr = a < 0.999;
        if (m.blending === T.AdditiveBlending) return;
        if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
        m.opacity = a; m.depthWrite = a > 0.6;
      });
      group.visible = a > 0.001;
    }

    var api = {
      group: group, kind: kind, height: isHermes ? 1.84 : 1.84 * G.scale, spyglass: spy, bones: bn, mesh: mesh,
      durations: DURATIONS[kind],
      setState: setState, update: update, setOpacity: setOpacity,
      isDone: function () { return A.done; },
      get state() { return A.state; },
      get overlay() { return A.gs ? A.gs.name : (A.ov ? A.ov.name : null); },
      get gesture() { return A.gs ? A.gs.name : null; },
      get glow() { return A.glowTo; },
      setGlow: function (v, now) { A.glowTo = isHermes ? clamp(+v || 0, 0, 1) : 0; if (now) A.glow = A.glowTo; return api; },
      setReducedMotion: function (on) { RM.on = !!on; return api; },
      get stateTime() { return A.t; },
      drawCalls: function () { var n = 0; group.traverse(function (m) { if ((m.isMesh || m.isSprite) && m.visible) n++; }); return n; },
      reset: function (name) {
        A.t = 0; A.phase = 0; A.time = 0; A.ov = null; A.gs = null; A.gsOld = null; A.glow = A.glowTo = 0; glowU.value = 0; A.done = false; A.hasPrev = false; A.vx = A.vy = A.vz = 0; A.rawVy = A.prevRawVy = 0; A.grabbed = false; A.dropped = false; A.fadeT = 0;
        chains.forEach(function (c) { c.x.fill(0); c.v.fill(0); c.zx.fill(0); c.zv.fill(0); });
        drop = null; setOpacity(1); group.visible = true;
        if (isHermes) { spy.visible = false; spy.position.set(0, 0, 0); spy.rotation.set(0, 0, 0); handSock.add(spy); }
        else { spy.visible = true; spy.position.set(0, opts.carry === 'hand' ? 0 : 0.04, 0); spy.rotation.set(0, 0, 0); (opts.carry === 'hand' ? handSock : satchelSock).add(spy); }
        A.state = name || 'run'; A.blendT = 1;
        STATES[A.state].pose(CUR, 0, A, G, {});
      },
      dispose: function () {
        group.traverse(function (m) { if (m.geometry) m.geometry.dispose(); });
        if (spy.parent && spy.parent !== handSock && spy.parent !== satchelSock) spy.parent.remove(spy);
        spy.traverse(function (m) { if (m.geometry) m.geometry.dispose(); });
        mats.forEach(function (m) { m.dispose(); });
        [atlas.map, atlas.metal, atlas.rough, atlas.emis].forEach(function (t) { t.dispose(); });
        if (group.parent) group.parent.remove(group);
      }
    };
    if (isHermes) {
      api.cheer = function (o) { return setState('cheer', o); };
      api.reach = function (target, o) { return setState('reach', Object.assign({}, o || {}, { target: target })); };
    } else {
      api.nervous = function (o) { return setState('nervous', o); };
      api.taunt = function (o) { return setState('taunt', o); };
      api.lookBack = function (o) { return setState('lookBack', o); };
    }
    if (!isHermes) {
      api.spyglassWorldPosition = function (out) { return spy.getWorldPosition(out || new T.Vector3()); };
      api.hideSpyglass = function () { spy.visible = false; };
      api.showSpyglass = function () { spy.visible = true; };
    }
    api.reset(isHermes ? 'run' : 'run');
    return api;
  }

  window.BCActors = {
    version: 2,
    hermes: function (THREE, opts) { return makeActor(THREE, 'hermes', opts); },
    scout: function (THREE, opts) { return makeActor(THREE, 'scout', opts); },
    states: { hermes: Object.keys(HERMES_STATES).concat(['laneLeft', 'laneRight', 'cheer', 'reach']), scout: Object.keys(SCOUT_STATES).concat(['laneLeft', 'laneRight', 'lookBack', 'nervous', 'taunt']) },
    gestures: { hermes: ['cheer', 'reach'], scout: ['lookBack', 'nervous', 'taunt'] },
    durations: DURATIONS
  };
})();
