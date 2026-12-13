/* The Backstage Chase · CORE (window.BCCore). State machine, fixed-step physics, collisions, the masked runner & the gap,
   camera rig, input, five legs & checkpoints, completion. Forked from the Rooftop Pursuit; new here: open trapdoors and
   missing catwalk boards (per-lane voids), sliding flats, swinging sandbags, rope slides and rope swings (let go at the top),
   thrown props, an easier pace after three falls on one leg. Uses BCWorld / BCActors / BCUI / BCAudio when they exist, else small fallbacks of its own.
   Created by the loader (s25-backstage-chase.js): BCCore.create(shared) → { open(opts), close(), isOpen() }.
   Debug hook: window.__chase (see bottom). Plain ES2017, no modules. */
(function () {
  'use strict';

  var LANES = [-2.2, 0, 2.2];
  var DT = 1 / 120;
  var PH = {
    G: 30, JUMP_V: 9.75, DROP_V: -22, LANE_T: 0.18, ROLL_T: 0.6, BUFFER: 0.15, COYOTE: 0.1, STEP_UP: 0.35,
    HW: 0.35, HD: 0.3, H: 1.75, H_ROLL: 0.9
  };
  var GAP = { START: 15, MIN: 8, ESCAPE: 32, STUMBLE: 7, COIN: 0.08, CLOSE: 0.1, WINDOW: 4 };
  var CAM = { up: 3.4, back: 7.2, backWide: 1.12, ahead: 12, lookUp: 0.8, fovTall: 62, fovWide: 56, fovKick: 8, ceil: 4.1 };
  var SPEED_MIN = 9, SPEED_MAX = 13;
  var ROPE_K = 1.25;                      // a rope slide is faster than running
  var EASY_K = 0.88;                      // the easier pace (offered after three falls on one leg)
  var SWING_WIN = 0.35, SWING_WIN_EASY = 0.5, SWING_PERFECT = 0.12;   // let go this close to the top of the swing (s)
  // round 2 (13-12): she takes the rope in stride. The arc is the same circle, but its amplitude is the one whose speed at the
  // edge matches her run (capped so her head stays under the grid's beams at the top); the release flings her on and the
  // extra speed (BOOST) melts back into the run. An 'up' carried in from the run (a jump at the edge) is not a release.
  var SWING_AMAX = 1.2, SWING_GRACE = 0.15, FLING_K = 1.15, BOOST_TAU = 0.45;
  // pass 2 · game feel (JUICE_SPEC.md). Score = metres + coins × 10 × stride + bonuses.
  var JUICE = {
    STRIDE: [0, 10, 25, 45, 70],          // chain needed for x1…x5
    PTS: { coin: 10, near: 25, perfect: 50, line: 100, spark: 500, cleanLeg: 250, catch: 1000 },
    NEAR_SIDE: 0.35, NEAR_LOW: 0.25,      // metres to spare
    NEAR_ROLL_T: 0.2,                     // the rolling box always leaves 0.2 m under a hanging thing, so "by a hair" for a roll
                                          // means the roll had ≤ 0.2 s left as he came out from under it
    PERFECT: 0.22,                        // the jump/roll came within the last 0.22 s before the hit
    LINE_MIN: 5, MILESTONE: 100, TOWER_AT: 0.8,
    REACH: 0.25,                          // gap ≤ 25 % of the escape distance
    HITSTOP: 0.075, SLOWMO_T: 0.25, SLOWMO_K: 0.35, NEAR_CHAIN: 3, NEAR_CHAIN_WINDOW: 6,
    BANNER_AFTER_CLEAR: 2.4
  };
  var FEATS = [
    { id: 'first_spark', title: 'First Gilt Star', desc: 'Catch a gilt star.' },
    { id: 'clean_leg', title: 'Clean Boards', desc: 'Clear a leg without a stumble.' },
    { id: 'full_line', title: 'Full Purse', desc: 'Take every token of a line.' },
    { id: 'near_10', title: 'Feather-Footed', desc: 'Ten close calls in one chase.' },
    { id: 'perfect_5', title: 'Sure Feet', desc: 'Five perfect moves in one chase.' },
    { id: 'x5', title: 'In Full Stride', desc: 'Reach stride ×5.' },
    { id: 'traps_10', title: 'Light on the Trapdoors', desc: 'Leap eight open trapdoors in one chase.' },
    { id: 'rope_rider', title: 'Rope Rider', desc: 'Ride both rope slides without a bump.' },
    { id: 'trapeze', title: 'Trapeze Artist', desc: 'Let go perfectly on both rope swings.' },
    { id: 'all_sparks', title: 'Five Gilt Stars', desc: 'Catch all five gilt stars in one chase.' },
    { id: 'flawless', title: 'Untouched', desc: 'Catch the runner on the first try, without a stumble.' },
    { id: 'swift', title: 'Quick as a Cue', desc: 'Catch the runner in under 3:50.' },
    { id: 'curtain_call', title: 'Curtain Call', desc: 'Run the encore in the dark and take a bow.' }
  ];
  // the encore's medal from its stars (finished · no stumble · 80 % of the tokens), and the catch / bow moment
  var MEDALS = ['bronze', 'silver', 'gold'];
  // (the push is gentler on a tall phone screen, where the two figures stand side by side in a narrow frame; the frame centres
  // on the pair while he is held, then drifts back to her as he twists free)
  var MOMENT = { PUSH_T: 1.1, PUSH_K: 0.36, PUSH_K_TALL: 0.16, FOV_IN: 8, FOV_IN_TALL: 3, PAIR_END: 1.6, DIM: 0.24, DIM_T: 0.35, SPOT: 2.6, SPOT_UP: 5.2, SPOT_DIST: 11 };
  // the encore's darkness: world lights almost out, a black fog that lets each prop show ~25 m ahead, her lantern's pool
  // (the stage's own materials keep much of their colour without light, so the dark is mostly the black fog and a screen
  // vignette round her lantern: a = how dark, r = the pool's radius in vmin)
  var DARK = { light: 0.06, fogNear: 5, fogFar: 30, lantern: 2.3, lanternDist: 30, lanternAhead: 3.5, lanternUp: 2.4, bowLight: 0.55,
    a: 0.94, r: 0.62, bowA: 0.4, bowR: 0.9 };
  var SWIFT_T = 230;
  function reducedMotion() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function damp(k, dt) { return 1 - Math.exp(-k * dt); }
  function laneOf(x) { return x < -1.1 ? 0 : x > 1.1 ? 2 : 1; }
  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  // scratch objects for BCCourse.surface(D, lane, out): the loop asks it thousands of times a second (no garbage)
  var SF_A = {}, SF_B = {}, SF_C = {}, SF_D = {}, SF_E = {};

  // =================================================================================================================
  // Fallbacks (used only while the real modules are missing)
  // =================================================================================================================
  function fallbackWorld(T, scene, opts) {
    var C = opts.course;
    var grp = new T.Group();
    scene.add(grp);
    scene.background = new T.Color(0x1a0d1f);
    scene.fog = new T.Fog(0x1a0d1f, 30, 110);
    grp.add(new T.HemisphereLight(0xffd6a8, 0x24112a, 0.9));
    var sun = new T.DirectionalLight(0xffc890, 0.9);
    sun.position.set(-4, 10, 6);
    grp.add(sun);
    function mat(c) { return new T.MeshLambertMaterial({ color: c }); }
    var mSlate = mat(0x4b4258), mWall = mat(0x2d2433), mWood = mat(0x8a5a32), mLow = mat(0xb5603a), mHigh = mat(0xe2d6b8),
      mFull = mat(0x6e5a4a), mBarrel = mat(0x7a4a22), mCoin = new T.MeshBasicMaterial({ color: 0xffcf4a });
    function slab(d0, d1, h, x, w) {
      var len = Math.max(0.1, d1 - d0);
      var m = new T.Mesh(new T.BoxGeometry(w || 7.4, 8, len), mSlate);
      m.position.set(x || 0, h - 4, -(d0 + len / 2));
      grp.add(m);
    }
    slab(-C.RUNUP, 0, C.legs[0].roofs[0].h);
    C.legs.forEach(function (leg, i) {
      var s = C.legStart(i);
      if (i > 0) slab(C.legEnd(i - 1), s, leg.roofs[0].h);
      leg.roofs.forEach(function (r) { slab(s + r.z0, s + r.z1, r.h); });
      leg.planks.forEach(function (p) {
        var m = new T.Mesh(new T.BoxGeometry(1.3, 0.12, p.z1 - p.z0), mWood);
        var h = C.surface(s + (p.z0 + p.z1) / 2, p.lane).h;
        m.position.set(LANES[p.lane], h - 0.06, -(s + (p.z0 + p.z1) / 2));
        grp.add(m);
      });
      leg.ramps.forEach(function (rp) {
        var len = rp.len || C.RAMP_LEN, a = C.surface(s + rp.z - len + 0.01, rp.lane).h, b = C.surface(s + rp.z - 0.01, rp.lane).h;
        var m = new T.Mesh(new T.BoxGeometry(1.5, 0.12, Math.sqrt(len * len + (b - a) * (b - a))), mWood);
        m.position.set(LANES[rp.lane], (a + b) / 2 - 0.06, -(s + rp.z - len / 2));
        m.rotation.x = Math.atan2(b - a, len);
        grp.add(m);
      });
    });
    var last = C.legs[C.legs.length - 1].roofs;
    slab(C.total, C.total + C.END_PAD, last[last.length - 1].h);
    var tower = new T.Mesh(new T.BoxGeometry(9, 40, 6), mWall);
    tower.position.set(0, 18, -(C.total + C.END_PAD + 3));
    grp.add(tower);
    for (var z = -C.RUNUP; z < C.total + 20; z += 9) {
      [-1, 1].forEach(function (sd) {
        var hh = 6 + ((z * 7.3) % 9 + 9) % 9;
        var b = new T.Mesh(new T.BoxGeometry(6, hh, 8), mWall);
        b.position.set(sd * (9 + ((z * 3.1) % 4 + 4) % 4), hh / 2 - 6, -z);
        grp.add(b);
      });
    }
    var obstacles = C.obstacleList().map(function (o) {
      var xa = LANES[o.lanes[0]] - o.width / 2, xb = LANES[o.lanes[o.lanes.length - 1]] + o.width / 2;
      var m = new T.Mesh(new T.BoxGeometry(xb - xa, o.y1 - o.y0, o.depth), o.kind === 'barrel' ? mBarrel : o.cls === 'low' ? mLow : o.cls === 'high' ? mHigh : mFull);
      var ob = { id: o.id, kind: o.kind, lane: o.lane, x0: xa, x1: xb, y0: o.y0, y1: o.y1, z0: -(o.D + o.depth), z1: -o.D,
        moving: o.moving, speed: o.speed, mesh: m,
        update: function (dt) { ob.z0 += o.speed * dt; ob.z1 += o.speed * dt; m.position.z = (ob.z0 + ob.z1) / 2; m.rotation.x += dt * o.speed * 2; },
        reset: function () { ob.z0 = -(o.D + o.depth); ob.z1 = -o.D; m.position.z = (ob.z0 + ob.z1) / 2; } };
      m.position.set((xa + xb) / 2, (o.y0 + o.y1) / 2, (ob.z0 + ob.z1) / 2);
      grp.add(m);
      return ob;
    });
    var coinGeo = new T.CylinderGeometry(0.28, 0.28, 0.06, 14);
    coinGeo.rotateX(Math.PI / 2);
    var coins = C.coinList().map(function (c) {
      var m = new T.Mesh(coinGeo, mCoin);
      m.position.set(LANES[c.lane], c.y, -c.D);
      grp.add(m);
      return { id: c.id, lane: c.lane, z: -c.D, y: c.y, leg: c.leg, mesh: m,
        take: function () { m.visible = false; }, reset: function () { m.visible = true; } };
    });
    return {
      fallback: true, obstacles: obstacles, coins: coins,
      roofHeightAt: function (z, lane) { return C.deckH(-z, lane); },
      gapAt: function (z, lane) { return C.surface(-z, lane).kind === 'gap'; },
      update: function (dt, ctx) { coins.forEach(function (c) { c.mesh.rotation.y += dt * 3; }); },
      speedLines: function () {}, burst: function () {},
      resetLeg: function (i) {
        obstacles.forEach(function (o) { if (C.legAt(-o.z1) >= i) o.reset(); });
        coins.forEach(function (c) { if (c.leg >= i) c.reset(); });
      }
    };
  }

  function fallbackActor(T, who) {
    var g = new T.Group();
    var col = who === 'hermes' ? 0x3a5a9a : 0x2a0b12;
    var body = new T.Mesh(new T.CylinderGeometry(0.28, 0.32, 1.1, 10), new T.MeshLambertMaterial({ color: col }));
    body.position.y = 0.95;
    var head = new T.Mesh(new T.SphereGeometry(0.22, 12, 10), new T.MeshLambertMaterial({ color: who === 'hermes' ? 0xe8c8a0 : 0x1a0508 }));
    head.position.y = 1.62;
    var legL = new T.Mesh(new T.BoxGeometry(0.16, 0.5, 0.16), new T.MeshLambertMaterial({ color: 0x222222 }));
    var legR = legL.clone();
    legL.position.set(-0.13, 0.25, 0); legR.position.set(0.13, 0.25, 0);
    g.add(body, head, legL, legR);
    var st = 'idle', ph = 0;
    return {
      group: g, fallback: true,
      setState: function (s) { st = s; },
      update: function (dt, ctx) {
        ph += dt * (ctx && ctx.speed ? ctx.speed * 1.1 : 2);
        var running = st === 'run' || st === 'laneLeft' || st === 'laneRight' || st === 'flee';
        legL.rotation.x = running ? Math.sin(ph) * 0.8 : 0;
        legR.rotation.x = running ? -Math.sin(ph) * 0.8 : 0;
        var sy = (st === 'roll' || st === 'duck') ? 0.5 : st === 'crash' ? 0.3 : 1;
        g.scale.y += (sy - g.scale.y) * Math.min(1, dt * 14);
        g.rotation.z = st === 'stumble' ? Math.sin(ph * 2) * 0.2 : 0;
      }
    };
  }

  function fallbackUI(root, h) {
    var el = document.createElement('div');
    el.className = 'bc-ui bc-ui-fallback';
    el.style.cssText = 'position:absolute;inset:0;pointer-events:none;font:16px/1.4 Georgia,serif;color:#f3e3c0;';
    el.innerHTML = '<div class="fb-hud" style="position:absolute;top:calc(8px + env(safe-area-inset-top));left:10px;right:10px;display:flex;gap:10px;pointer-events:auto">'
      + '<span class="fb-txt" style="flex:1"></span><button type="button" class="fb-pause">II</button></div>'
      + '<div class="fb-count" style="position:absolute;top:30%;width:100%;text-align:center;font-size:64px"></div>'
      + '<div class="fb-toast" style="position:absolute;top:18%;width:100%;text-align:center"></div>'
      + '<div class="fb-card" hidden style="position:absolute;left:8%;right:8%;top:20%;padding:18px;background:rgba(20,8,20,.92);border:1px solid #c9a35a;pointer-events:auto;text-align:center"></div>';
    root.appendChild(el);
    var card = el.querySelector('.fb-card'), txt = el.querySelector('.fb-txt'), cnt = el.querySelector('.fb-count'), tst = el.querySelector('.fb-toast');
    var screen = 'none', timers = [];
    function call(n, a) { if (typeof h[n] === 'function') h[n](a); }
    el.querySelector('.fb-pause').addEventListener('click', function (e) { e.stopPropagation(); call('onPause'); });
    card.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-act]');
      if (!b) return;
      e.stopPropagation();
      var a = b.getAttribute('data-act');
      call({ start: 'onStart', howtoDone: 'onHowtoDone', resume: 'onResume', retry: 'onRetry', quit: 'onQuit', finish: 'onFinish', replay: 'onReplay', easy: 'onEasy' }[a]);
    });
    card.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    function btn(a, t) { return '<button type="button" data-act="' + a + '" style="margin:6px;padding:8px 14px">' + t + '</button>'; }
    function show(s, d) {
      d = d || {};
      timers.forEach(clearTimeout); timers = [];
      cnt.textContent = '';
      if (s === 'legIntro') { toast('Leg ' + d.leg + ' · ' + (d.legName || ''), 1800); return; }
      screen = s;
      card.hidden = true;
      if (s === 'countdown') {
        var n = d.from || 3;
        for (var i = 0; i <= n; i++) (function (k) {
          timers.push(setTimeout(function () {
            cnt.textContent = k < n ? String(n - k) : 'Run!';
            if (k < n) call('sound', 'countdownTick'); else { call('onGo'); screen = 'none'; timers.push(setTimeout(function () { cnt.textContent = ''; }, 500)); }
          }, k * 700));
        })(i);
        return;
      }
      var html = {
        title: '<h2>The Backstage Chase</h2><p>Catch the masked runner before the footlights.</p>' + btn('start', 'Tap to start'),
        howto: '<h2>How to play</h2><p>Swipe left/right: lane. Up: jump. Down: roll.</p>' + btn('howtoDone', 'I’m ready'),
        pause: '<h2>Paused</h2>' + btn('resume', 'Run on') + btn('quit', 'Leave'),
        fail: '<h2>' + ({ crash: 'Silvia goes down', fall: 'A fall into the dark', escaped: 'The runner got away', lost: 'The runner got away' }[d.kind] || 'Again') + '</h2>' + btn('retry', 'Run this leg again') + (d.easy ? btn('easy', 'Try an easier pace') : '') + btn('quit', 'Leave'),
        win: '<h2>Caught at the ledge</h2><p class="fb-sync"></p>' + btn('finish', d.finishLabel || 'Back to the Hub') + btn('replay', 'Run it again')
      }[s];
      if (html) { card.innerHTML = html; card.hidden = false; }
    }
    function toast(t, ms) { tst.textContent = t || ''; timers.push(setTimeout(function () { tst.textContent = ''; }, ms || 1600)); }
    return {
      el: el, fallback: true, show: show, hide: function () { show('none'); },
      hud: function (d) { if (d.visible != null) txt.style.visibility = d.visible ? 'visible' : 'hidden'; if (d.coins != null || d.gap != null) txt.textContent = 'Leg ' + (d.leg || '') + ' · gap ' + (d.gap != null ? Math.round(d.gap * 100) : '') + '% · coins ' + (d.coins != null ? d.coins : ''); },
      toast: toast, flash: function () {}, controls: function () {}, setMuted: function () {},
      setSync: function (s, t) { var n = card.querySelector('.fb-sync'); if (n) n.textContent = t || ''; },
      screen: function () { return screen; }, isModal: function () { return /^(title|howto|pause|fail|win)$/.test(screen); },
      destroy: function () { if (el.parentNode) el.parentNode.removeChild(el); }
    };
  }

  var silentAudio = { fallback: true, play: function () {}, music: function () {}, wind: function () {}, footstep: function () {}, unlock: function () {} };

  // =================================================================================================================
  // Physics (pure functions on a body state, shared by the game and the auto-pilot's look-ahead)
  // =================================================================================================================
  function newBody(D, C) {
    var h = C.deckH(D, 1);
    return { D: D, x: 0, lane: 1, prevLane: 1, xFrom: 0, laneT: PH.LANE_T, y: h, vy: 0, onGround: true, coyote: 0,
      rollT: 0, rollOnLand: false, bufJump: 0, speed: SPEED_MIN, dead: null, lastSurf: 'roof',
      sw: null, launch: null, swUsed: '', rope: false, win: SWING_WIN, boost: 0 };
  }
  function cloneBody(p) {
    return { D: p.D, x: p.x, lane: p.lane, prevLane: p.prevLane, xFrom: p.xFrom, laneT: p.laneT, y: p.y, vy: p.vy,
      onGround: p.onGround, coyote: p.coyote, rollT: p.rollT, rollOnLand: p.rollOnLand, bufJump: p.bufJump, speed: p.speed,
      dead: null, lastSurf: p.lastSurf,
      sw: p.sw ? { ref: p.sw.ref, t: p.sw.t, missed: p.sw.missed, A: p.sw.A, t0: p.sw.t0 } : null,
      launch: p.launch ? Object.assign({}, p.launch) : null, swUsed: p.swUsed, rope: p.rope, win: p.win, boost: p.boost || 0 };
  }
  // ---- the rope swing: theta(t) = -A cos(w t); the forward top of the swing at t = HALF (+ 2 HALF k)
  function swingPhase(p) { var h = p.sw.ref.HALF, tm = p.sw.t % (2 * h); return tm - h; }   // 0 = at the forward top
  // the swing's amplitude for a run speed v at the edge (th = -A there): L cos A · w · sqrt(amp² − A²) = v
  function swingAmp(ref, v) {
    var w = Math.PI / ref.HALF, k = Math.max(0, v) / (ref.L * Math.cos(ref.A) * w);
    return Math.min(SWING_AMAX, Math.sqrt(ref.A * ref.A + k * k));
  }
  function swingVel(p) {   // her speed along D on the rope (m/s)
    var ref = p.sw.ref, w = Math.PI / ref.HALF, A = p.sw.A || ref.A, th = -A * Math.cos(w * p.sw.t);
    return ref.L * Math.cos(th) * A * w * Math.sin(w * p.sw.t);
  }
  function release(p, ev) {
    var ref = p.sw.ref, off = Math.abs(swingPhase(p)), vs = swingVel(p);
    p.sw = null;
    if (off <= p.win) {
      // a flight whose speed starts at the rope's and ends a little above the run's (cubic Hermite in D)
      var D1 = ref.D1 + 2.5, T = 0.55, dist = Math.max(0.5, D1 - p.D), vEnd = Math.max(1, p.speed) * FLING_K;
      p.launch = { D0: p.D, y0: p.y, D1: D1, y1: ref.farH, T: T, t: 0,
        m0: Math.min(2.9 * dist, Math.max(0, vs) * T), m1: Math.min(2.9 * dist, vEnd * T), vEnd: vEnd };
      if (ev) ev.push({ type: 'release', ok: true, perfect: off <= SWING_PERFECT, off: off });
    } else {
      p.vy = -1; p.onGround = false; p.coyote = 0;
      if (ev) ev.push({ type: 'release', ok: false, off: off });
    }
  }
  function doJump(p, ev) {
    p.vy = PH.JUMP_V; p.onGround = false; p.coyote = 0; p.rollT = 0; p.bufJump = 0; p.rollOnLand = false;
    if (ev) ev.push({ type: 'jump' });
  }
  // a = 'left' | 'right' | 'up' | 'down'
  function applyAction(p, a, ev) {
    if (p.sw) { if (a === 'up' && p.sw.t - (p.sw.t0 || 0) >= SWING_GRACE) { release(p, ev); return true; } return false; }
    if (p.launch) return false;
    if (p.rope && (a === 'up' || a === 'down')) return false;   // hanging from a rope: only left and right
    if (a === 'left' || a === 'right') {
      var to = p.lane + (a === 'left' ? -1 : 1);
      if (to < 0 || to > 2) { if (ev) ev.push({ type: 'edge' }); return false; }
      p.prevLane = p.lane; p.lane = to; p.xFrom = p.x; p.laneT = 0;
      if (ev) ev.push({ type: 'lane', dir: a });
      return true;
    }
    if (a === 'up') {
      if (p.onGround || p.coyote > 0) doJump(p, ev);
      else p.bufJump = PH.BUFFER;
      return true;
    }
    if (a === 'down') {
      if (p.onGround) { p.rollT = PH.ROLL_T; if (ev) ev.push({ type: 'roll' }); }
      else { p.vy = Math.min(p.vy, PH.DROP_V); p.rollOnLand = true; p.bufJump = 0; if (ev) ev.push({ type: 'drop' }); }
      return true;
    }
    return false;
  }

  /* One step. env: { C, god, boxes(p) → [{id, Da, Db, xa, xb, ya, yb, cls, kind}], hit: {id:true} }.
     Pushes events into ev (may be null). Sets p.dead = 'crash'|'fall'|'wall' on a fatal hit; stumbles go to ev. */
  function stepBody(p, dt, env, ev) {
    var C = env.C;
    var px = p.x, py = p.y, pD = p.D, pH = p.rollT > 0 ? PH.H_ROLL : PH.H;
    if (p.bufJump > 0) p.bufJump -= dt;
    // the flight after a good release: a scripted arc to the far side
    if (p.launch) {
      var L = p.launch; L.t += dt;
      var lu = Math.min(1, L.t / L.T);
      if (L.m1 != null) {   // Hermite: D(0) = D0, D(1) = D1, D'(0) = m0, D'(1) = m1 (per unit of lu)
        var u2 = lu * lu, u3 = u2 * lu;
        p.D = (2 * u3 - 3 * u2 + 1) * L.D0 + (u3 - 2 * u2 + lu) * L.m0 + (-2 * u3 + 3 * u2) * L.D1 + (u3 - u2) * L.m1;
      } else p.D = L.D0 + (L.D1 - L.D0) * lu;
      p.y = L.y0 + (L.y1 - L.y0) * lu + 1.3 * 4 * lu * (1 - lu);
      p.vy = lu < 0.5 ? 4 : -6; p.onGround = false;
      if (lu >= 1) {
        p.launch = null; p.y = L.y1; p.vy = 0; p.onGround = true; p.lastSurf = 'roof';
        p.boost = L.vEnd ? Math.max(0, L.vEnd - p.speed) : 0;   // the fling's extra speed, melting back into the run
        if (ev) ev.push({ type: 'land', vy: -9 });
      }
      return;
    }
    // hanging from the swing: the rope carries her; she lets go with up (applyAction → release)
    if (p.sw) {
      var ref = p.sw.ref, w = Math.PI / ref.HALF;
      p.sw.t += dt;
      var th = -(p.sw.A || ref.A) * Math.cos(w * p.sw.t), f = C.swingFeet(ref, th, SW_F);
      p.D = f.D; p.y = f.y; p.vy = 0; p.onGround = false; p.rollT = 0;
      var missed = p.sw.t > ref.HALF + p.win ? Math.floor((p.sw.t - ref.HALF - p.win) / (2 * ref.HALF)) + 1 : 0;
      if (missed > p.sw.missed) {
        p.sw.missed = missed;
        if (ev) ev.push({ type: 'swingMiss', n: missed });
        if (missed >= 3) { p.sw = null; p.vy = -1; if (ev) ev.push({ type: 'release', ok: false, off: 9 }); }
      }
      return;
    }
    if (p.laneT < PH.LANE_T) {
      p.laneT = Math.min(PH.LANE_T, p.laneT + dt);
      var u = p.laneT / PH.LANE_T; u = u * u * (3 - 2 * u);
      p.x = p.xFrom + (LANES[p.lane] - p.xFrom) * u;
    }
    if (p.rollT > 0) { p.rollT -= dt; if (p.rollT <= 0) { p.rollT = 0; if (ev) ev.push({ type: 'rollEnd' }); } }

    if (p.boost > 0) { p.boost *= Math.exp(-dt / BOOST_TAU); if (p.boost < 0.02) p.boost = 0; }
    var Dn = p.D + (p.speed + (p.boost || 0)) * dt;
    var li = laneOf(p.x);
    var sf = C.surface(Dn, li, SF_A);
    // the edge of a gap with a swing over it: she takes the rope (on the ground or in the air, once per swing)
    if (sf.kind === 'gap' && sf.sw && sf.sw.ref && p.swUsed !== sf.sw.ref.id && !env.god) {
      // in stride: the clock starts where the arc through the edge moves at her run speed (th = -A at t0)
      var amp = swingAmp(sf.sw.ref, p.speed + (p.boost || 0)), t0 = Math.acos(clamp(sf.sw.ref.A / amp, -1, 1)) / (Math.PI / sf.sw.ref.HALF);
      p.swUsed = sf.sw.ref.id; p.sw = { ref: sf.sw.ref, t: t0, missed: 0, A: amp, t0: t0 }; p.win = env.easy ? SWING_WIN_EASY : SWING_WIN;
      p.boost = 0;
      p.rollT = 0; p.bufJump = 0; p.rollOnLand = false; p.laneT = PH.LANE_T; p.x = LANES[p.lane];
      if (ev) ev.push({ type: 'grab', ref: sf.sw.ref });
      return;
    }
    if (env.god && sf.h == null) { sf.h = Math.max(sf.nearH, sf.farH); sf.kind = 'roof'; }
    // a lane change into the flank of a higher deck (a ramp's side): a side bump back to the lane he came from, not a wall
    if (!env.god && sf.h != null && sf.h > p.y + PH.STEP_UP) {
      var lo = laneOf(px);
      if (lo !== li) {
        var so = C.surface(Dn, lo, SF_B);
        if (so.h == null || so.h <= p.y + PH.STEP_UP) {
          var edge = (LANES[li] + LANES[lo]) / 2;
          var flank = { id: 'flank@' + li + ':' + Math.round(Dn), kind: sf.kind === 'ramp' ? 'ramp' : 'deck', cls: 'full',
            xa: li > lo ? edge : LANES[li] - 1, xb: li > lo ? LANES[li] + 1 : edge, ya: p.y, yb: sf.h, Da: Dn - 1, Db: Dn + 1 };
          p.prevLane = p.lane; p.lane = lo; p.x = px; p.xFrom = px; p.laneT = 0;
          if (!ev) { p.dead = 'stumble'; return; }
          ev.push({ type: 'stumble', kind: 'side', ob: flank });
          li = lo; sf = so;
        }
      }
    }
    if (p.onGround) {
      if (sf.h == null) { p.onGround = false; p.coyote = PH.COYOTE; }
      else if (sf.h > p.y + PH.STEP_UP) {
        if (env.god) { p.y = sf.h; }
        else { p.D = Math.max(pD, (sf.D0 != null ? sf.D0 : Dn) - PH.HD - 0.05); p.dead = 'wall'; if (ev) ev.push({ type: 'crash', kind: 'wall' }); return; }
      }
      else if (sf.h < p.y - 0.3) { p.onGround = false; p.coyote = PH.COYOTE; }
      else p.y = sf.h;
    }
    if (!p.onGround) {
      if (p.coyote > 0) p.coyote -= dt;
      p.vy -= PH.G * dt;
      var yn = p.y + p.vy * dt;
      if (sf.h != null && yn <= sf.h) {
        if (p.y >= sf.h - PH.STEP_UP || env.god) {
          p.landVy = p.vy;
          p.y = sf.h; p.vy = 0; p.onGround = true; p.coyote = 0;
          if (ev) ev.push({ type: 'land', vy: p.landVy });
          if (p.bufJump > 0) doJump(p, ev);
          else if (p.rollOnLand) { p.rollOnLand = false; p.rollT = PH.ROLL_T; if (ev) ev.push({ type: 'roll' }); }
        } else {
          p.D = Math.max(pD, (sf.D0 != null ? sf.D0 : Dn) - PH.HD - 0.05);
          p.y = yn;
          p.dead = p.lastSurf === 'gap' ? 'fall' : 'wall';
          if (ev) ev.push({ type: 'crash', kind: p.dead });
          return;
        }
      } else {
        p.y = yn;
        if (sf.h == null && p.y < Math.min(sf.nearH, sf.farH) - 0.8) {
          p.D = Dn; p.dead = 'fall';
          if (ev) ev.push({ type: 'crash', kind: 'fall' });
          return;
        }
      }
    }
    p.D = Dn;
    p.lastSurf = sf.kind;
    var onRope = sf.kind === 'rope' && p.onGround;
    if (onRope !== p.rope) { p.rope = onRope; if (onRope) { p.rollT = 0; p.bufJump = 0; } if (ev) ev.push({ type: 'rope', on: onRope }); }

    if (env.god) return;
    var hgt = p.rollT > 0 ? PH.H_ROLL : PH.H;
    var xa = p.x - PH.HW, xb = p.x + PH.HW, ya = p.y, yb = p.y + hgt, Da = p.D - PH.HD, Db = p.D + PH.HD;
    var boxes = env.boxes(p);
    for (var i = 0; i < boxes.length; i++) {
      var o = boxes[i], hv = env.hit[o.id], again = false;
      if (hv === true) continue;
      if (hv) {   // a side bump: no second hit while he bounces back out, armed again once clear of it or steered back into it
        if ((xa < o.xb && xb > o.xa) && p.lane === hv.lane) continue;
        delete env.hit[o.id]; again = true;
      }
      if (!(xa < o.xb && xb > o.xa && ya < o.yb && yb > o.ya && Da < o.Db && Db > o.Da)) continue;
      // coming down onto the top of a low box (feet above it a step ago): a hop off it, not a stumble
      if (o.cls === 'low' && py >= o.yb - 0.05 && p.vy <= 0) {
        env.hit[o.id] = true;
        p.y = o.yb; p.vy = 4.5; p.onGround = false; p.coyote = 0;
        if (ev) ev.push({ type: 'hop', ob: o });
        continue;
      }
      env.hit[o.id] = true;
      var prevD = (pD - PH.HD) < o.Db + (o.vD || 0) && (pD + PH.HD) > o.Da + (o.vD || 0);
      var prevX = (px - PH.HW) < o.xb && (px + PH.HW) > o.xa;
      var kind;
      if (!prevD) {
        kind = (o.cls === 'low' && p.y > o.yb - 0.3) ? 'clip' : 'front';
      } else if (!prevX || again) kind = 'side';
      else kind = 'clip';
      if (kind === 'front') {
        p.dead = 'crash';
        p.D = Math.min(p.D, o.Da - PH.HD - 0.02);
        if (ev) ev.push({ type: 'crash', kind: 'crash', ob: o });
        return;
      }
      if (kind === 'side') {
        var back = p.prevLane === p.lane ? laneOf(px) : p.prevLane;
        env.hit[o.id] = { lane: back };
        p.prevLane = p.lane; p.lane = back; p.xFrom = p.x; p.laneT = 0;
      } else if (o.cls === 'low') {
        p.vy = Math.max(p.vy, 3.5); p.onGround = false;
      }
      if (ev) ev.push({ type: 'stumble', kind: kind, ob: o });
      else p.dead = 'stumble';
    }
  }

  // =================================================================================================================
  // The game
  // =================================================================================================================
  var SW_F = {};
  function zeros(n) { var a = []; for (var i = 0; i < n; i++) a.push(0); return a; }
  function falses(n) { var a = []; for (var i = 0; i < n; i++) a.push(false); return a; }
  function nulls(n) { var a = []; for (var i = 0; i < n; i++) a.push(null); return a; }
  function create(shared) {
    var T = window.THREE;
    var C = window.BCCourse;
    var CM = C, CE = C.encore || null;   // the chase's course, the encore's (round 2)
    var NL = C.legs.length;
    var G = {
      open: false, phase: 'closed', fromQR: false, onDone: null, gl: false,
      p: null, leg: 0, t: 0, runTime: 0, gap: GAP.START, stumbleTimes: [], slowT: 0, shake: 0,
      coins: 0, coinsAt: zeros(NL), sparks: falses(NL), sparksAt: [], taken: {}, hit: {}, awake: {}, easy: false, legFails: 0,
      tries: 1, totals: { stumbles: 0, crashes: 0 }, combo: 0, comboT: 0, lastFail: null, failT: 0, winT: 0,
      god: false, auto: false, muted: false, pushed: false, stats: null, howtoSeen: false, paused: false,
      inputQ: [], events: [], counts: {}, fps: 0, dprCap: 2, lowPower: false, hermesState: '', scoutState: '', stepT: 0, footT: 0
    };
    var overlay, canvas, renderer, scene, camera, world, hermes, scout, ui, audio, sparkMeshes = [], ropeH = null, ropeS = null;
    // round 2: the two worlds (the encore's is built the first time it is asked for), the catch light, her lantern
    var worldM = null, worldE = null, sceneM = null, sceneE = null, spot = null, cone = null, lantern = null, lanternGlow = null, baseLights = null;
    var RV = null, RU = null, RQ = null;
    function placeRope(m, x, y0, z0, y1, z1) {
      if (!m) return;
      if (!RV) { RV = new T.Vector3(); RU = new T.Vector3(0, 1, 0); RQ = new T.Quaternion(); }
      RV.set(0, y0 - y1, z0 - z1);
      var len = RV.length(); if (len < 0.01) { m.visible = false; return; }
      RV.divideScalar(len);
      m.quaternion.setFromUnitVectors(RU, RV);
      m.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2);
      m.scale.set(1, len, 1);
      m.visible = true;
    }
    var mods = {};
    var cam = { x: 0, y: 3, z: 6, lx: 0, ly: 1, lz: -8, fov: 62, roll: 0, orbit: 0 };
    var sc = { D: 0, x: 0, lane: 1, y: 0, vy: 0, onGround: true, state: '', stT: 0, lookT: 4, rollT: 0, flee: 0 };
    var rafId = 0, lastFrame = 0, acc = 0, frameTimes = [], lastSize = '';

    function log(type, data) {
      G.events.push({ t: +G.t.toFixed(2), type: type, D: G.p ? +G.p.D.toFixed(1) : 0, data: data || null });
      if (G.events.length > 80) G.events.shift();
    }
    function vibrate(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
    function isMuted() {
      if (G.muted) return true;
      try { if (window.EclipseAmbience && typeof window.EclipseAmbience.isMuted === 'function' && window.EclipseAmbience.isMuted()) return true; } catch (e) {}
      return false;
    }
    // core event names → BCAudio names
    var SFX = { lane: 'laneWhoosh', taunt: 'scoutTaunt', legUp: 'legClear', win: 'winFanfare', fall: 'crash', barrel: 'barrelRoll' };
    function sfx(name, opts) { try { return audio.play(SFX[name] || name, opts || {}); } catch (e) { return null; } }
    var barrelSnd = {};
    function stopBarrels(only) { Object.keys(barrelSnd).forEach(function (id) { if (only && id !== only) return; try { if (barrelSnd[id] && barrelSnd[id].stop) barrelSnd[id].stop(); } catch (e) {} delete barrelSnd[id]; }); }
    function quiet() { stopBarrels(); try { audio.music('stop'); audio.wind(0); audio.footstep(0); } catch (e) {} G.footV = 0; G.windV = 0; }

    // ---------------------------------------------------------------- build (once)
    function build() {
      if (overlay) return;
      var forced = null;   // testers: ?bclow=1 / ?bclow=0, or window.BC_LOWPOWER = true/false before the first open
      try { var qm = /[?&]bclow=([01])/.exec(location.search); if (qm) forced = qm[1] === '1'; } catch (e) {}
      if (typeof window.BC_LOWPOWER === 'boolean') forced = window.BC_LOWPOWER;
      G.lowPower = forced != null ? forced : (navigator.hardwareConcurrency || 4) <= 4 || ((navigator.deviceMemory || 8) <= 3);
      G.dprCap = G.lowPower ? 1.5 : 2;
      overlay = document.createElement('div');
      overlay.id = 's25-chase-overlay';
      overlay.className = 'bc-root';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', 'The Backstage Chase');
      overlay.hidden = true;
      overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#120814;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;';
      canvas = document.createElement('canvas');
      canvas.className = 'bc-canvas';
      canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;';
      overlay.appendChild(canvas);
      document.body.appendChild(overlay);

      // ask for WebGL first: without it three.js would log an error before throwing (the title card explains instead)
      var hasGL = false;
      try { var tc = document.createElement('canvas'); hasGL = !!(tc.getContext('webgl2') || tc.getContext('webgl')); } catch (e) { hasGL = false; }
      if (T && hasGL) {
        try {
          renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !G.lowPower, powerPreference: 'high-performance', alpha: false });
          if (window.BCWorld && window.BCWorld.configureRenderer) window.BCWorld.configureRenderer(T, renderer, G.lowPower);
          else {
            renderer.outputEncoding = T.sRGBEncoding;
            if (T.ACESFilmicToneMapping) { renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; }
          }
          G.gl = true;
        } catch (e) { renderer = null; G.gl = false; }
      }
      if (G.gl) {
        scene = new T.Scene();
        camera = new T.PerspectiveCamera(62, 1, 0.1, 260);
        scene.add(camera);
        var wopts = { course: C, lowPower: G.lowPower, renderer: renderer, camera: camera };
        try { world = window.BCWorld ? window.BCWorld.create(T, scene, wopts) : null; mods.world = world ? 'real' : 'fallback'; }
        catch (e) { console.warn('[BCCore] BCWorld failed, fallback', e); world = null; mods.world = 'fallback(error)'; }
        if (!world) world = fallbackWorld(T, scene, wopts);
        try { world.onCue = function (name) { if (G.phase === 'run') sfx(name); }; } catch (e) {}
        var onHermesEvent = function (name) {
          if (name === 'step' && G.phase === 'run') sfx('step');
          else if (name === 'grab') { try { ui.flash('catch'); world.burst('win', { x: G.p.x, y: G.p.y + 1.6, z: -G.p.D - 0.5 }); } catch (e) {} }
        };
        var shadows = !G.lowPower && !!(renderer.shadowMap && renderer.shadowMap.enabled);
        try { hermes = window.BCActors ? window.BCActors.hermes(T, { lowPower: G.lowPower, castShadow: shadows, onEvent: onHermesEvent }) : null; scout = window.BCActors ? window.BCActors.scout(T, { lowPower: G.lowPower, castShadow: shadows, carry: 'hand' }) : null; mods.actors = hermes ? 'real' : 'fallback'; }
        catch (e) { console.warn('[BCCore] BCActors failed, fallback', e); hermes = scout = null; mods.actors = 'fallback(error)'; }
        if (!hermes) hermes = fallbackActor(T, 'hermes');
        if (!scout) scout = fallbackActor(T, 'scout');
        scene.add(hermes.group);
        scene.add(scout.group);
        // the swing ropes she and the runner hold (WORLD draws the ones tied back at the edge)
        var ropeMat = new T.MeshStandardMaterial({ color: 0x9a7a50, roughness: 0.92, metalness: 0 });
        ropeH = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 1, 6, 1), ropeMat); ropeH.visible = false; ropeH.frustumCulled = false; scene.add(ropeH);
        ropeS = new T.Mesh(ropeH.geometry, ropeMat); ropeS.visible = false; ropeS.frustumCulled = false; scene.add(ropeS);
        // the world turns shadows on when not lowPower: every opaque actor mesh casts (the soft blob under the feet does not)
        if (shadows) [hermes.group, scout.group].forEach(function (g) {
          g.traverse(function (m) { if (m.isMesh && m.material && !m.material.transparent) m.castShadow = true; });
        });
        if (!world.sparks) buildSparks();
        buildMoment();
        worldM = world;
        sceneM = { fog: scene.fog, bg: scene.background };
        // compile every program now so the first run frame does not hitch
        // (the catch's cone and the encore's lantern are shown for it: compile only sees what is visible)
        if (cone) cone.visible = true;
        if (lantern) lantern.visible = true;
        try { renderer.compile(scene, camera); } catch (e) { console.warn('[BCCore] compile', e); }
        if (cone) cone.visible = false;
        if (lantern) lantern.visible = false;
      }
      var handlers = {
        onStart: onStart, onHowto: function () { if (G.phase !== 'paused') G.howtoSeen = true; ui.show('howto', { back: G.phase === 'paused' ? 'pause' : 'title' }); },
        onRetrySync: function () { if (G.phase === 'end' && G.fromQR && !G.pushed) pushCloud(); },
        onHowtoDone: onHowtoDone, onGo: onGo, onPause: pause, onResume: resume, onRetry: retry, onQuit: close,
        onFinish: finish, onReplay: replay, onEasy: easyPace, onMute: function (m) { G.muted = !!m; }, onInput: function (d) { input(d); },
        onEncore: onEncore, onEncoreGo: startEncore, onEncoreBack: onEncoreBack,
        sound: function (n, o) { sfx(n, o); }
      };
      try { ui = window.BCUI ? window.BCUI.create(overlay, handlers) : null; mods.ui = ui ? 'real' : 'fallback'; }
      catch (e) { console.warn('[BCCore] BCUI failed, fallback', e); ui = null; mods.ui = 'fallback(error)'; }
      if (!ui) ui = fallbackUI(overlay, handlers);
      try { audio = window.BCAudio ? window.BCAudio.create({ isMuted: isMuted, samples: false }) : null; mods.audio = audio ? 'real' : 'silent'; }
      catch (e) { console.warn('[BCCore] BCAudio failed, silent', e); audio = null; mods.audio = 'silent(error)'; }
      if (!audio) audio = silentAudio;
      bindInput();
      window.addEventListener('resize', resize);
      window.addEventListener('orientationchange', function () { setTimeout(resize, 120); setTimeout(resize, 500); });
      if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
      document.addEventListener('visibilitychange', function () { if (document.hidden && (G.phase === 'run' || G.phase === 'countdown')) pause(); });
      // WebGL context lost (GPU reset, memory pressure): pause and stop drawing until three.js restores it
      canvas.addEventListener('webglcontextlost', function (e) {
        e.preventDefault(); G.ctxLost = true; log('ctxLost');
        if (G.phase === 'run' || G.phase === 'countdown') pause();
      });
      canvas.addEventListener('webglcontextrestored', function () { G.ctxLost = false; lastSize = ''; log('ctxRestored'); });
      try { if (window.BCUI && typeof window.BCUI.loadMuted === 'function') { var mm = window.BCUI.loadMuted(); if (mm != null) G.muted = !!mm; } } catch (e) {}
    }

    // ---- round 2: one warm point light serves both moments. At the catch it hangs over the two figures (the visible cone
    // is a soft additive mesh, so it reads as a stage spot); in the encore it is her lantern. It is in the scene from the
    // start at intensity 0, so the light count never changes (no shader recompile, no hitch, when it comes on).
    function buildMoment() {
      spot = new T.PointLight(0xffd9a0, 0, MOMENT.SPOT_DIST, 1);
      spot.position.set(0, -50, 0);
      scene.add(spot);
      var cg = new T.CylinderGeometry(0.12, 2.3, 1, 40, 1, true);
      cg.translate(0, -0.5, 0);   // apex at y = 0, base at y = -1 (scaled to the height)
      var cm = new T.ShaderMaterial({
        uniforms: { uK: { value: 0 }, uCol: { value: new T.Color(0xffe0a8) } },
        vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV;\n'
          + 'void main() { vY = -position.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);\n'
          + '  gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform float uK; uniform vec3 uCol; varying float vY; varying vec3 vN; varying vec3 vV;\n'
          + 'void main() { float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);\n'
          + '  float a = uK * edge * (0.6 * (1.0 - vY) + 0.14) * smoothstep(0.0, 0.08, vY) * (1.0 - smoothstep(0.86, 1.0, vY));\n'
          + '  gl_FragColor = vec4(uCol * a, a); }',
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false
      });
      cone = new T.Mesh(cg, cm);
      cone.visible = false; cone.frustumCulled = false; cone.renderOrder = 8;
      scene.add(cone);
      // the lantern she carries in the encore: a small brass-and-glass lamp at her right hand, and its glow
      var lg = new T.Group();
      var lmat = new T.MeshBasicMaterial({ color: 0xffd27a });
      var glass = new T.Mesh(new T.CylinderGeometry(0.07, 0.08, 0.16, 10), lmat);
      var cap = new T.Mesh(new T.ConeGeometry(0.1, 0.08, 10), new T.MeshStandardMaterial({ color: 0x8a6a30, roughness: 0.5, metalness: 0.6 }));
      cap.position.y = 0.12;
      lg.add(glass, cap);
      var gc = document.createElement('canvas'); gc.width = gc.height = 64;
      var gx = gc.getContext('2d'), gr = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,226,160,1)'); gr.addColorStop(0.35, 'rgba(255,180,90,0.45)'); gr.addColorStop(1, 'rgba(255,150,60,0)');
      gx.fillStyle = gr; gx.fillRect(0, 0, 64, 64);
      var gt = new T.CanvasTexture(gc);
      lanternGlow = new T.Sprite(new T.SpriteMaterial({ map: gt, color: 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
      lanternGlow.scale.set(1.1, 1.1, 1);
      lg.add(lanternGlow);
      lg.position.set(0.36, 1.02, -0.22);
      lg.visible = false;
      lantern = lg;
      hermes.group.add(lg);
      snapLights(world);
    }
    function snapLights(w) {
      var L = w && w.lights;
      if (L && !w.__base) w.__base = { hemi: L.hemi ? L.hemi.intensity : 0, key: L.key ? L.key.intensity : 0, moon: L.moon ? L.moon.intensity : 0 };
    }
    // the world's lights × k (1 = as built); applied after world.update each frame while a moment or the encore wants it
    function setWorldLights(k) {
      var L = world && world.lights, b = world && world.__base;
      G.lightsK = k;
      if (!L || !b) return;
      if (L.hemi) L.hemi.intensity = b.hemi * k;
      if (L.key) L.key.intensity = b.key * k;
      if (L.moon) L.moon.intensity = b.moon * k;
    }
    // ---- the catch (and the encore's bow): the stage light snaps on over them, the rest dims, the camera pushes in
    function startMoment(kind) {
      G.moment = { t: 0, kind: kind };
      sfx('spotOn');
      jcount('spotOn');
      log('moment', kind);
    }
    function updateMoment(dt) {
      if (!spot) return;
      var p = G.p, m = G.moment;
      if (G.encore && !m) {   // the encore's run: the dark, and her lantern's pool a little ahead of her
        setWorldLights(DARK.light);
        darkAt(p, DARK.a, DARK.r);
        spot.intensity = DARK.lantern; spot.distance = DARK.lanternDist;
        spot.position.set(p.x * 0.6, p.y + DARK.lanternUp, -p.D - DARK.lanternAhead);
        cone.visible = false;
        if (lanternGlow) { var fl = reducedMotion() ? 1 : 1 + 0.06 * Math.sin(G.t * 11.3) * Math.sin(G.t * 4.7); lanternGlow.scale.set(1.1 * fl, 1.1 * fl, 1); }
        return;
      }
      if (!m) {
        if (spot.intensity) spot.intensity = 0;
        if (cone.visible) cone.visible = false;
        if (G.lightsK !== 1) setWorldLights(1);
        return;
      }
      m.t += dt;
      var k = clamp(m.t / MOMENT.DIM_T, 0, 1); k = k * k * (3 - 2 * k);
      var from = G.encore ? DARK.light : 1, to = G.encore ? DARK.light + (DARK.bowLight - DARK.light) * 0.4 : MOMENT.DIM;
      setWorldLights(from + (to - from) * k);
      if (G.encore) darkAt(p, DARK.a + (DARK.bowA - DARK.a) * k, DARK.r + (DARK.bowR - DARK.r) * k);
      var cx = G.encore ? p.x : (p.x + sc.x) / 2, cD = G.encore ? p.D : (p.D + sc.D) / 2;
      var settle = 1 + 0.25 * Math.exp(-m.t / 0.08);   // it clicks on a touch bright and settles (no flicker)
      spot.distance = MOMENT.SPOT_DIST;
      spot.intensity = MOMENT.SPOT * settle;
      spot.position.set(cx, p.y + MOMENT.SPOT_UP * 0.75, -cD);
      cone.visible = true;
      cone.position.set(cx, p.y + MOMENT.SPOT_UP, -cD);
      cone.scale.set(1, MOMENT.SPOT_UP, 1);
      cone.material.uniforms.uK.value = settle;
    }
    var _dv = null;
    function darkAt(p, a, r) {
      if (!has(ui, 'dark') || !camera) return;
      _dv = _dv || new T.Vector3();
      _dv.set(p.x, p.y + 1.1, -p.D).project(camera);
      var fl = reducedMotion() ? 0 : 0.015 * Math.sin(G.t * 9.1) * Math.sin(G.t * 3.3);   // the flame breathes a little
      ui.dark(clamp((_dv.x + 1) / 2, 0, 1), clamp((1 - _dv.y) / 2, 0, 1), a, r + fl);
    }
    function glowPools(on) {   // the encore hides the hanging work lamps' glow billboards until the bow
      try { world.group.children.forEach(function (c) { if (c.name === 'bc-glow' || c.name === 'bc-flame') c.visible = on; }); } catch (e) {}
    }

    function buildSparks() {
      var geo = new T.TorusGeometry(0.32, 0.06, 8, 24);
      var mat = new T.MeshBasicMaterial({ color: 0xffe08a });
      C.sparkList().forEach(function (s) {
        var m = new T.Mesh(geo, mat);
        m.position.set(LANES[s.lane], s.y, -s.D);
        scene.add(m);
        sparkMeshes.push(m);
      });
    }

    // ---------------------------------------------------------------- renderer size (the root cause of the old "2D" look)
    function resize() {
      if (!renderer || !canvas || overlay.hidden) return;
      var cw = canvas.clientWidth, ch = canvas.clientHeight;
      if (!cw || !ch) return;
      var dpr = Math.min(window.devicePixelRatio || 1, G.dprCap);
      var key = cw + 'x' + ch + '@' + dpr;
      if (key === lastSize) return;
      lastSize = key;
      renderer.setPixelRatio(dpr);
      renderer.setSize(cw, ch, false);
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
    }

    // ---------------------------------------------------------------- input
    function input(dir) {
      if (G.phase !== 'run' && G.phase !== 'countdown') return;
      if (G.phase === 'countdown' && G.inputQ.length >= 2) return;   // kept for the first step of the run (at most two)
      G.inputQ.push(dir);
      try { if (audio.unlock) audio.unlock(); } catch (e) {}
    }
    function bindInput() {
      var ptr = { id: null, x0: 0, y0: 0, done: false };
      var TH = function () { return Math.max(18, Math.min(window.innerWidth, window.innerHeight) * 0.045); };
      overlay.addEventListener('pointerdown', function (e) {
        try { if (audio.unlock) audio.unlock(); } catch (er) {}
        if (G.phase !== 'run' && G.phase !== 'countdown') return;
        ptr.id = e.pointerId; ptr.x0 = e.clientX; ptr.y0 = e.clientY; ptr.done = false;
      });
      overlay.addEventListener('pointermove', function (e) {
        if (ptr.id !== e.pointerId || ptr.done) return;
        var dx = e.clientX - ptr.x0, dy = e.clientY - ptr.y0, th = TH();
        if (Math.abs(dx) < th && Math.abs(dy) < th) return;
        ptr.done = true;
        if (Math.abs(dx) > Math.abs(dy)) input(dx > 0 ? 'right' : 'left');
        else input(dy < 0 ? 'up' : 'down');
      });
      var end = function (e) { if (ptr.id === e.pointerId) ptr.id = null; };
      overlay.addEventListener('pointerup', end);
      overlay.addEventListener('pointercancel', end);
      // the run swallows drags (no page scroll / pull-to-refresh), but a scrollable card (.bc-scroll, UI) keeps its own
      overlay.addEventListener('touchmove', function (e) {
        if (!G.open) return;
        var t = e.target;
        if (t && t.closest && (t.closest('.bc-scroll') || t.closest('.bc-ui-fallback .fb-card'))) return;
        e.preventDefault();
      }, { passive: false });
      window.addEventListener('keydown', function (e) {
        if (!G.open) return;
        var k = e.key, map = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
          ArrowUp: 'up', w: 'up', W: 'up', ' ': 'up', Spacebar: 'up', ArrowDown: 'down', s: 'down', S: 'down' };
        try { if (audio.unlock) audio.unlock(); } catch (er) {}
        if (k === 'Escape') {   // never reaches the room underneath while the game is open
          e.preventDefault(); e.stopImmediatePropagation();
          if (G.phase === 'run' || G.phase === 'countdown') pause();
          return;
        }
        if (G.phase === 'run' || G.phase === 'countdown') {
          if (map[k]) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) input(map[k]); return; }
          if (k === 'p' || k === 'P') { e.preventDefault(); e.stopImmediatePropagation(); pause(); return; }
        } else if (map[k]) {
          if (G.phase === 'crash' || G.phase === 'win') e.preventDefault();
          e.stopPropagation();
        }
      }, true);
    }

    // ---------------------------------------------------------------- obstacle boxes in D-space
    // vD: how far a rolling barrel moved toward Hermes in the last step (so a head-on hit is judged on where it was)
    // flats, swinging sandbags and stage lifts move: their box is a function of where she is (pD) and of the time (t)
    function boxOf(o, out, pD, t) {
      var za = Math.min(o.z0, o.z1), zb = Math.max(o.z0, o.z1);
      var K = C.KINDS[o.kind] || {}, b = out || {};
      b.id = o.id; b.Da = -zb; b.Db = -za; b.xa = Math.min(o.x0, o.x1); b.xb = Math.max(o.x0, o.x1); b.ya = o.y0; b.yb = o.y1;
      var src = o.src;
      b.dyn = false;
      if (src && (src.slide || src.osc || src.pop)) {
        if (pD == null) pD = G.p ? G.p.D : 0;
        if (t == null) t = G.t;
        var hw = (src.width || 1.5) / 2, cx;
        if (src.slide) { cx = C.flatX(src, pD); b.xa = cx - hw; b.xb = cx + hw; }
        else if (src.osc) { cx = C.bagX(src, t); b.xa = cx - hw; b.xb = cx + hw; if (C.bagLift) { var lift = C.bagLift(src, t); b.ya = o.y0 + lift; b.yb = o.y1 + lift; } }
        else if (src.pop) { b.yb = src.h + (src.y1 - src.h) * C.popU(src, pD); if (b.yb < src.h + 0.05) b.xb = b.xa; }
        b.dyn = true;
      }
      b.cls = K.cls || 'full'; b.kind = o.kind; b.moving = !!o.moving; b.speed = o.speed || (o.moving ? 4 : 0); b.ref = o;
      b.vD = (b.moving && G.awake[o.id]) ? b.speed * DT : 0;
      return b;
    }
    var boxPool = {}, liveList = [];
    function liveBoxes(p) {
      var obs = world.obstacles || [];
      liveList.length = 0;
      for (var i = 0; i < obs.length; i++) {
        var o = obs[i];
        var zc = -(o.z0 + o.z1) / 2;
        if (zc < p.D - 6 || zc > p.D + 8) continue;
        liveList.push(boxOf(o, boxPool[o.id] || (boxPool[o.id] = {}), p.D, G.t));
      }
      return liveList;
    }
    function wakeBarrels(dt) {
      var obs = world.obstacles || [];
      for (var i = 0; i < obs.length; i++) {
        var o = obs[i];
        if (!o.moving) continue;
        var near = -Math.max(o.z0, o.z1);
        if (!G.awake[o.id]) {
          if (near - G.p.D < C.BARREL_WAKE && near > G.p.D) { G.awake[o.id] = true; log('barrelWake', o.id); if (o.kind === 'drum') sfx('throw'); barrelSnd[o.id] = sfx('barrel', { dur: clamp((near - G.p.D) / Math.max(1, G.p.speed + (o.speed || 4)), 0.3, 3) }); }
          else continue;
        }
        if (near < G.p.D - 8 && barrelSnd[o.id]) stopBarrels(o.id);
        if (near < G.p.D - 30) continue;
        if (typeof o.update === 'function') o.update(dt);
      }
    }

    // ---------------------------------------------------------------- speed, legs, gap
    function paceK(p) { return (p.rope ? ROPE_K : 1) * (G.easy ? EASY_K : 1); }
    function escapeAt() { return GAP.ESCAPE + (G.easy ? 8 : 0); }
    function legSpeed(D) {
      var i = C.legAt(D), leg = C.legs[i], s = C.legStart(i);
      return lerp(leg.speed[0], leg.speed[1], clamp((D - s) / leg.length, 0, 1));
    }
    function restartD(i) { return i === 0 ? 0 : C.legStart(i) - 12; }
    function gapFrac() { return clamp((G.gap - GAP.MIN) / (escapeAt() - GAP.MIN), 0, 1); }
    function endD() { return C.total + 6; }

    function hud(extra) {
      var p = G.p, i = G.leg, s = C.legStart(i);
      var recent = G.stumbleTimes.length ? clamp(1 - (G.t - G.stumbleTimes[G.stumbleTimes.length - 1]) / GAP.WINDOW, 0, 1) : 0;
      var d = { gap: gapFrac(), stumble: recent, leg: i + 1, legProgress: clamp((p.D - s) / C.legs[i].length, 0, 1),
        sparks: G.sparks.slice(), coins: G.coins, muted: isMuted() };
      if (J) { var jh = juiceHud(); for (var jk in jh) d[jk] = jh[jk]; }
      if (extra) for (var k in extra) d[k] = extra[k];
      try { ui.hud(d); } catch (e) {}
    }

    // ---------------------------------------------------------------- states
    // base states are tracked; overlays (lane lean, look back, taunt) play on top and are not
    var OVERLAY = { laneLeft: 1, laneRight: 1, lookBack: 1, taunt: 1, nervous: 1 };
    function setH(s, o) {
      if (!OVERLAY[s] && G.hermesState === s && !o) return;
      if (!OVERLAY[s]) G.hermesState = s;
      try { if (hermes) hermes.setState(s, o || {}); } catch (e) {}
    }
    function setS(s, o) {
      if (!OVERLAY[s] && G.scoutState === s && !o) return;
      if (!OVERLAY[s]) G.scoutState = s;
      try { if (scout) scout.setState(s, o || {}); } catch (e) {}
    }

    // The leg banner always names G.leg: a banner still up from another leg (a countdown or leg change a moment ago) is cleared.
    function clearBanner() {
      try { var b = ui && ui.el && ui.el.querySelector('.bc-banner'); if (b) b.classList.remove('is-on'); } catch (e) {}
    }
    function legBanner(i) {
      clearBanner();
      try { ui.show('legIntro', { leg: i + 1, legName: C.legs[i].name, legs: C.legs.length, kick: G.encore ? 'Encore' : null }); } catch (e) {}
    }

    // ================================================================ game feel (pass 2): score, stride, feats, pops
    var coinInfo = {}, legCoinTotal = zeros(NL), runLeg = {};
    function indexCourse() {
      coinInfo = {}; legCoinTotal = zeros(NL); runLeg = {};
      C.coinList().forEach(function (c) { coinInfo[c.id] = c; legCoinTotal[c.leg] = (legCoinTotal[c.leg] || 0) + 1; runLeg[c.run] = c.leg; });
      TRAPS = C.voidList().filter(function (v) { return v.trap; });
    }
    indexCourse();
    var J = null;   // per-session juice state (resetJuice)
    function resetJuice() {
      J = {
        pts: 0, ptsAt: zeros(NL), metres: 0, chain: 0, stride: 1, strideMax: 1,
        near: 0, perfect: 0, lines: 0, milestones: 0, mileNext: JUICE.MILESTONE, towerNear: false,
        reachLeg: {}, heart: false, legSt: zeros(NL), legCoins: zeros(NL), legSparks: falses(NL), stars: nulls(NL),
        traps: 0, ropes: 0, ropeOk: false, swingPerfect: 0, swingTip: false,
        trapSet: {}, ropeSet: {}, swingSet: {},   // each trapdoor, rope slide and swing counts once a chase (a leg run again does not count it twice)
        runTaken: {}, track: {}, nearTimes: [], perfPend: null, featsNew: [], feats: loadFeats(), musK: -1,
        bannerAt: 0, bannerLeg: -1, newBest: false, best: loadBest(), markDone: {}, gateDone: {}
      };
    }
    function loadFeats() {
      try { if (shared.loadFeats) return shared.loadFeats(); var v = JSON.parse(localStorage.getItem('order_s25_chase_feats') || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
    }
    function loadBest() {
      try { if (shared.loadBest) return shared.loadBest(); return JSON.parse(localStorage.getItem('order_s25_chase_best') || 'null'); } catch (e) { return null; }
    }
    function jcount(name) { G.counts['j_' + name] = (G.counts['j_' + name] || 0) + 1; }
    function score() { return J.pts + J.metres; }
    function strideFor(chain) { var s = 1; for (var k = 1; k < JUICE.STRIDE.length; k++) if (chain >= JUICE.STRIDE[k]) s = k + 1; return s; }
    function has(obj, fn) { return obj && typeof obj[fn] === 'function'; }
    // a short label near a world point (CSS px from the camera's projection) or at an edge
    function popAt(text, kind, pos, extra) {
      if (!has(ui, 'pop')) return;
      var o = extra ? Object.assign({}, extra) : {};
      if (pos && camera && T && canvas) {
        try {
          var v = new T.Vector3(pos.x, pos.y, pos.z).project(camera);
          if (v.z < 1) { o.x = Math.round((v.x + 1) / 2 * canvas.clientWidth); o.y = Math.round((1 - v.y) / 2 * canvas.clientHeight); }
        } catch (e) {}
      }
      try { ui.pop(text, kind, o); } catch (e) {}
    }
    function headPos() { var p = G.p; return { x: p.x, y: p.y + (p.rollT > 0 ? PH.H_ROLL : PH.H) + 0.35, z: -p.D }; }
    function burst(kind, pos, o) { try { world.burst(kind, pos, o); } catch (e) {} }
    // gestures are the actors' own methods (layered on top of the base state; they ignore them during crash, roll, etc.)
    function gesture(name, arg) { try { if (has(hermes, name)) hermes[name](arg || {}); } catch (e) {} }
    function scoutGesture(name) { try { if (has(scout, name)) scout[name]({}); else setS(name === 'nervous' ? 'lookBack' : name); } catch (e) {} }
    function setGlow(k) { try { if (has(hermes, 'setGlow')) hermes.setGlow(k); } catch (e) {} }
    function slowmo() { jcount('slowmoAsk'); if (reducedMotion()) return; G.slowmo = JUICE.SLOWMO_T; jcount('slowmo'); sfx('slowmo'); log('slowmo'); }
    function hitstop() { G.hitstop = JUICE.HITSTOP; jcount('hitstop'); }
    function addChain(n) {
      J.chain += n;
      var s = strideFor(J.chain);
      if (s > J.stride) {
        J.stride = s; J.strideMax = Math.max(J.strideMax, s);
        jcount('strideUp');
        sfx('strideUp', { level: s });
        popAt('Stride ×' + s, 'stride', headPos());
        burst('stride', { x: G.p.x, y: G.p.y + 1, z: -G.p.D }, { level: s });
        if (!reducedMotion()) { G.punch = 1; jcount('punch'); }
        setGlow(s >= 3 ? 1 : 0);
        log('stride', s);
        if (s >= 5) unlockFeat('x5');
      }
    }
    function breakChain() {
      if (J.chain > 0 && J.stride > 1) sfx('strideLost');
      J.chain = 0; J.stride = 1;
      setGlow(0);
    }
    function unlockFeat(id) {
      if (J.feats.indexOf(id) >= 0) return;
      var f = FEATS.filter(function (x) { return x.id === id; })[0];
      if (!f) return;
      J.feats.push(id); J.featsNew.push(id);
      try { if (shared.saveFeats) shared.saveFeats(J.feats); else localStorage.setItem('order_s25_chase_feats', JSON.stringify(J.feats)); } catch (e) {}
      jcount('feat');
      sfx('feat');
      if (has(ui, 'feat')) { try { ui.feat({ id: f.id, title: f.title, desc: f.desc }); } catch (e) {} }
      else { try { ui.toast('Feat · ' + f.title, 1600); } catch (e) {} }
      log('feat', id);
    }
    function nearMiss(o, how) {
      J.near += 1; J.pts += JUICE.PTS.near; jcount('near');
      addChain(1);
      sfx('nearMiss');
      popAt('Close!', 'near', headPos());
      burst('near', { x: (o.xa + o.xb) / 2, y: (o.ya + o.yb) / 2, z: -(o.Da + o.Db) / 2 }, { side: (o.xa + o.xb) / 2 > G.p.x ? 1 : -1 });
      J.nearTimes.push(G.t);
      J.nearTimes = J.nearTimes.filter(function (t) { return G.t - t <= JUICE.NEAR_CHAIN_WINDOW; });
      if (J.nearTimes.length >= JUICE.NEAR_CHAIN) { J.nearTimes = []; slowmo(); }
      if (J.near >= 10) unlockFeat('near_10');
      log('near', how + ':' + o.kind);
    }
    function perfect() {
      J.perfect += 1; J.pts += JUICE.PTS.perfect; jcount('perfect');
      addChain(1);
      sfx('perfect');
      popAt('Perfect!', 'perfect', headPos());
      burst('perfect', { x: G.p.x, y: G.p.y + 0.6, z: -G.p.D });
      if (!reducedMotion()) { G.fovPulse = 1; jcount('fovPulse'); }
      if (J.perfect >= 5) unlockFeat('perfect_5');
      log('perfect');
    }
    // near-misses: watch each obstacle while Hermes overlaps it in depth; judge it once he is past it
    function nearScan(p) {
      var boxes = liveBoxes(p), hgt = p.rollT > 0 ? PH.H_ROLL : PH.H;
      var xa = p.x - PH.HW, xb = p.x + PH.HW, Da = p.D - PH.HD, Db = p.D + PH.HD;
      for (var i = 0; i < boxes.length; i++) {
        var o = boxes[i], tr = J.track[o.id];
        if (tr && tr.done) continue;
        if (Da < o.Db && Db > o.Da) {
          if (!tr) tr = J.track[o.id] = { side: 99, low: 99, roll: 99, xov: false, sliding: false };
          var xov = xa < o.xb && xb > o.xa;
          if (xov) {
            tr.xov = true;
            if (o.cls === 'low') tr.low = Math.min(tr.low, p.y - o.yb);
            if (o.cls === 'high' && p.rollT > 0) tr.roll = Math.min(tr.roll, p.rollT);
          } else {
            tr.side = Math.min(tr.side, Math.max(o.xa - xb, xa - o.xb));
            if (p.laneT < PH.LANE_T) tr.sliding = true;
          }
        } else if (tr && Da >= o.Db) {
          tr.done = true;
          if (G.hit[o.id]) continue;
          if (!tr.xov && tr.sliding && tr.side >= 0 && tr.side <= JUICE.NEAR_SIDE) nearMiss(o, 'side');
          else if (tr.xov && o.cls === 'low' && tr.low >= 0 && tr.low <= JUICE.NEAR_LOW) nearMiss(o, 'over');
          else if (tr.xov && o.cls === 'high' && tr.roll <= JUICE.NEAR_ROLL_T) nearMiss(o, 'under');
        }
      }
    }
    // perfect: at the moment of a jump/roll, would doing nothing have hit something within 0.22 s?
    function perfectCheck(pre, a) {
      if (a === 'up' && !(pre.onGround || pre.coyote > 0)) return;
      if (a === 'down' && !pre.onGround) return;
      var r = simulate(pre, [], JUICE.PERFECT + 0.05, simBoxes(pre));
      if (!r.ok && r.surv <= JUICE.PERFECT) J.perfPend = { at: G.t + r.surv + 0.12, st: G.totals.stumbles + G.totals.crashes };
    }
    function legStars(i) {
      var coinsOk = legCoinTotal[i] ? J.legCoins[i] / legCoinTotal[i] >= 0.8 : false;
      return [true, J.legSt[i] === 0, coinsOk || !!J.legSparks[i]];
    }
    function legClear(i, quiet) {
      var stars = legStars(i);
      J.stars[i] = stars;
      if (stars[1]) { J.pts += JUICE.PTS.cleanLeg; unlockFeat('clean_leg'); }
      jcount('legClear');
      var info = { leg: i + 1, legName: C.legs[i].name, stars: stars, time: +G.runTime.toFixed(1), coins: J.legCoins[i], coinsTotal: legCoinTotal[i], ms: 2200 };   // gone before the next leg's banner
      if (quiet) return false;
      if (!(world && world.gates)) burst('gate', { x: 0, y: G.p.y + 1.5, z: -C.legEnd(i) });   // WORLD's gates shower in juiceStep
      gesture('cheer');
      if (has(ui, 'legClear')) { try { ui.legClear(info); } catch (e) {} return true; }
      return false;
    }
    function music(k) {
      try { audio.music('intensity', k); } catch (e) {}
    }
    // progress, the gap, milestones, the tower, the heartbeat (each physics step while running)
    function juiceStep() {
      var p = G.p;
      J.metres = Math.max(J.metres, Math.floor(clamp(p.D, 0, C.total)));
      while (p.D >= J.mileNext && J.mileNext <= C.total) {
        J.milestones += 1; jcount('milestone');
        sfx('milestone');
        popAt(J.mileNext + ' m', 'milestone', null, { edge: 'bottom', metres: J.mileNext });
        if (!(world && world.marks)) burst('milestone', { x: p.x, y: p.y + 0.05, z: -p.D });
        J.mileNext += JUICE.MILESTONE;
      }
      // WORLD's chalk marks (moved off gaps) and leg-finish gates: a burst / a shower as Hermes crosses each, once a session
      var wm = world && world.marks, wg = world && world.gates, q;
      if (wm) for (q = 0; q < wm.length; q++) if (!J.markDone[q] && p.D >= wm[q].D) { J.markDone[q] = true; burst('milestone', { x: p.x, y: wm[q].y + 0.05, z: wm[q].z }); }
      if (wg) for (q = 0; q < wg.length; q++) if (!J.gateDone[q] && p.D >= wg[q].D) { J.gateDone[q] = true; jcount('gate'); if (has(world, 'legGate')) { try { world.legGate(q); } catch (e) {} } }
      var last = C.legs.length - 1;
      if (!J.towerNear && G.leg === last && (p.D - C.legStart(last)) / C.legs[last].length >= JUICE.TOWER_AT) {
        J.towerNear = true; jcount('tower');
        sfx('milestone');
        popAt('The footlights draw near', 'milestone', null, { edge: 'top', big: true });
      }
      var reachAt = GAP.ESCAPE * JUICE.REACH + 0.05;
      if (!G.encore && G.gap <= reachAt) {
        if (!J.reachLeg[G.leg]) {
          J.reachLeg[G.leg] = true; jcount('reach');
          sfx('reach');
          popAt('Within reach!', 'reach', { x: sc.x, y: sc.y + 2.1, z: -sc.D });
          scoutGesture('nervous'); sc.stT = 0.8; sc.lookT = 4;
        }
        if (!J.heart) { J.heart = true; try { audio.music('heartbeat', true); } catch (e) {} }
      } else if (J.heart && G.gap > reachAt + 1.5) { J.heart = false; try { audio.music('heartbeat', false); } catch (e) {} }
      var k = clamp(0.15 + 0.55 * (p.D / C.total) + 0.3 * (1 - gapFrac()), 0, 1);
      if (Math.abs(k - J.musK) > 0.04) { J.musK = k; music(k); }
      if (J.perfPend && G.t >= J.perfPend.at) {
        if (G.totals.stumbles + G.totals.crashes === J.perfPend.st) perfect();
        J.perfPend = null;
      }
      if (J.bannerAt && G.t >= J.bannerAt) { J.bannerAt = 0; legBanner(J.bannerLeg); }
      // an arm reaches out toward a lens spark just before it is taken
      var sl = C.sparkList();
      for (var si = 0; si < sl.length; si++) {
        var sp = sl[si];
        if (G.sparks[si] || (J.reached && J.reached[si])) continue;
        var ahead = sp.D - p.D;
        if (ahead > 0 && ahead < p.speed * 0.3 && Math.abs(LANES[sp.lane] - p.x) < 1) { (J.reached = J.reached || {})[si] = true; gesture('reach', { x: LANES[sp.lane], y: sp.y, z: -sp.D }); }
      }
    }
    function juiceHud() {
      var s = J.stride, from = JUICE.STRIDE[s - 1], to = s < JUICE.STRIDE.length ? JUICE.STRIDE[s] : JUICE.STRIDE[s - 1];
      return { score: score(), stride: s, chain: J.chain, chainMax: to, chainFrom: from };
    }
    function featList() {
      return FEATS.map(function (f) { return { id: f.id, title: f.title, desc: f.desc, got: J.feats.indexOf(f.id) >= 0, new: J.featsNew.indexOf(f.id) >= 0 }; });
    }

    function placeAtLeg(i, getUp) {
      var D = restartD(i);
      clearBanner();
      G.leg = i;
      G.p = newBody(D, C);
      G.p.speed = legSpeed(D);
      stopBarrels();
      G.gap = GAP.START; G.stumbleTimes = []; G.slowT = 0; G.shake = 0; G.combo = 0; G.inputQ = [];
      G.coins = G.coinsAt[i] || 0;
      G.sparks = G.sparksAt[i] ? G.sparksAt[i].slice() : falses(NL);
      G.swingRef = null;
      try { if (G.ropeZip && G.ropeZip.stop) G.ropeZip.stop(); } catch (e) {} G.ropeZip = null;
      try { if (has(world, 'swingGrab')) world.swingGrab(null); } catch (e) {}
      // coins, sparks, barrels of this leg and after come back (by leg, like world.resetLeg: the last coins of the leg
      // before stay taken, they are already counted in the checkpoint)
      Object.keys(G.taken).forEach(function (id) { var ci = coinInfo[id]; if (ci ? ci.leg >= i : G.taken[id] >= D - 0.5) delete G.taken[id]; });
      if (!J) resetJuice();
      J.pts = J.ptsAt[i] || 0;
      J.metres = i === 0 ? 0 : C.legStart(i);
      breakChain();
      for (var li = i; li < NL; li++) { J.legSt[li] = 0; J.legCoins[li] = 0; J.legSparks[li] = !!G.sparks[li]; J.stars[li] = null; }
      Object.keys(J.runTaken).forEach(function (r) { if (runLeg[r] >= i) delete J.runTaken[r]; });
      J.track = {}; J.nearTimes = []; J.perfPend = null; J.bannerAt = 0; J.reached = {};
      // marks and gates behind the restart point count as passed (a jump to a later leg does not shower them all)
      (world && world.marks || []).forEach(function (m, q) { if (m.D < D) J.markDone[q] = true; });
      (world && world.gates || []).forEach(function (g, q) { if (g.D < D) J.gateDone[q] = true; });
      if (J.heart) { J.heart = false; try { audio.music('heartbeat', false); } catch (e) {} }
      J.musK = -1;
      G.hitstop = 0; G.slowmo = 0; G.punch = 0; G.fovPulse = 0;
      G.moment = null; G.encWin = false; G.prebuilt = false;
      G.hit = {};
      Object.keys(G.awake).forEach(function (id) { delete G.awake[id]; });
      try {
        if (world.resetLeg) world.resetLeg(i);
        else {
          (world.obstacles || []).forEach(function (o) { if (o.reset && -o.z1 >= D) o.reset(); });
          (world.coins || []).forEach(function (c) { if (c.reset && -c.z >= D) c.reset(); });
        }
      } catch (e) { console.warn('[BCCore] resetLeg', e); }
      sparkMeshes.forEach(function (m, k) { m.visible = !G.sparks[k]; });
      sc.D = D + G.gap; sc.lane = 1; sc.x = 0; sc.y = C.deckH(sc.D, 1); sc.vy = 0; sc.onGround = true; sc.flee = 0; sc.lookT = 3;
      cam.x = 0; cam.y = G.p.y + CAM.up; cam.z = -D + CAM.back; cam.orbit = 0;
      try { if (scout && scout.reset) scout.reset('run'); } catch (e) {}
      G.scoutState = 'run';
      if (getUp && hermes && !hermes.fallback) { G.hermesState = ''; setH('getUp'); }
      else { try { if (hermes && hermes.reset) hermes.reset('idle'); } catch (e) {} G.hermesState = 'idle'; setH('idle'); }
      if (G.encore && scout && scout.group) scout.group.visible = false;   // no runner in the encore (setState shows him)
      log('placeAtLeg', i);
    }

    function startCountdown(from) {
      G.phase = 'countdown';
      hud({ visible: true });
      try { ui.show('countdown', { from: from || 3, leg: G.leg + 1, legName: C.legs[G.leg].name, legs: C.legs.length, kick: G.encore ? 'Encore' : null }); } catch (e) { onGo(); }
    }
    function onStart() {
      try { if (audio.unlock) audio.unlock(); } catch (e) {}
      if (G.encore) { useCourse(false); resetSession(); }
      if (!G.howtoSeen) { G.howtoSeen = true; G.phase = 'howto'; ui.show('howto', { back: 'start' }); return; }   // back:'start' → 'I'm ready' calls onHowtoDone
      onHowtoDone();
    }
    function onHowtoDone() {
      if (G.phase === 'paused') { ui.show('pause', { leg: G.leg + 1 }); return; }
      if (!G.gl) { G.phase = 'title'; ui.show('title', { done: shared.isDone(), noGL: true, touch: ('ontouchstart' in window) || navigator.maxTouchPoints > 0 }); return; }
      placeAtLeg(G.leg);
      startCountdown(3);
    }
    function onGo() {
      if (G.phase !== 'countdown') return;
      G.phase = 'run';
      setH('run'); setS('run');
      cheerSoon(G.leg, 2.6);
      try { audio.music('start'); } catch (e) {}
      J.musK = -1;   // juiceStep sets the intensity from progress and gap
      if (J.heart) { J.heart = false; }
      log('go', G.leg);
    }
    function pause() {
      if (G.phase !== 'run' && G.phase !== 'countdown') return;
      G.phase = 'paused';
      G.slowmo = 0; G.hitstop = 0;
      try { if (has(audio, 'cancel')) audio.cancel('slowmo'); } catch (e) {}
      quiet();
      ui.show('pause', { leg: G.leg + 1, legName: C.legs[G.leg].name, kicker: G.encore ? 'Encore · the stage in the dark' : null,
        text: G.encore ? 'The stage waits in the dark. Nothing moves until you do.' : null });
    }
    function resume() {
      if (G.phase !== 'paused') return;
      startCountdown(3);
    }
    function retry() {
      if (G.phase !== 'fail') return;
      G.tries += 1;
      placeAtLeg(G.leg, G.lastFail === 'crash' || G.lastFail === 'wall' || G.lastFail === 'fall');
      startCountdown(3);
    }
    function easyPace() {
      if (G.phase !== 'fail') return;
      G.easy = true; G.easyUsed = true; log('easy', G.leg);
      retry();
    }
    function replay() {
      if (G.encore) useCourse(false);
      resetSession();
      placeAtLeg(0);
      startCountdown(3);
    }
    function resetSession(keepWin) {
      if (!keepWin) { G.stats = null; G.pushed = false; G.syncState = null; G.prevBest = null; }
      G.leg = 0; G.coins = 0; G.coinsAt = zeros(NL); G.sparksAt = []; G.sparks = falses(NL); G.taken = {}; G.easy = false; G.legFails = 0;
      G.cheered = {}; G.cheerDue = 0;
      G.tries = 1; G.totals = { stumbles: 0, crashes: 0 }; G.runTime = 0; G.lastFail = null;
      if (J && J.heart) { try { audio.music('heartbeat', false); } catch (e) {} }
      resetJuice();
    }

    function fail(kind) {
      if (G.phase !== 'run' && G.phase !== 'crash') return;
      if (G.phase === 'run') G.legFails = (G.legFails || 0) + 1;
      G.swingRef = null;
      try { if (G.ropeZip && G.ropeZip.stop) G.ropeZip.stop(); } catch (e) {} G.ropeZip = null;
      G.lastFail = kind;
      log('fail', kind);
      if (kind === 'crash' || kind === 'wall' || kind === 'fall') {
        G.totals.crashes += 1;
        G.phase = 'crash';
        G.failT = 0;
        breakChain(); hitstop(); J.perfPend = null;
        G.failKind = kind === 'wall' ? 'crash' : kind;
        setH(kind === 'fall' ? 'fall' : 'crash');
        scoutGesture('taunt');
        G.lastFail = kind;
        G.shake = kind === 'fall' ? 0 : 0.3;   // one short kick, never a tremble
        sfx(kind === 'fall' ? 'fall' : 'crash');
        try { ui.flash('hit'); } catch (e) {}
        try { world.burst('crash', { x: G.p.x, y: G.p.y + 0.9, z: -G.p.D - 0.4 }); } catch (e) {}
        vibrate([60, 40, 90]);
        quiet();
        return;
      }
      // escaped / lost: the scout slips away (no crash animation)
      breakChain(); J.perfPend = null;
      G.phase = 'crash';
      G.failT = 0.6;
      G.failKind = kind;
      setS('flee');
      setH('idle');
      quiet();
      sfx('taunt');
    }

    function stumble(ev) {
      G.totals.stumbles += 1;
      G.stumbleTimes.push(G.t);
      G.stumbleTimes = G.stumbleTimes.filter(function (t) { return G.t - t <= GAP.WINDOW; });
      G.gap += GAP.STUMBLE;
      G.slowT = 0.7;
      G.shake = Math.max(G.shake, 0.35);
      G.combo = 0;
      J.legSt[G.leg] += 1; J.perfPend = null;
      breakChain(); hitstop();
      var side = ev.ob ? (((ev.ob.xa + ev.ob.xb) / 2 > G.p.x) ? 1 : -1) : 0;
      setH('stumble', { side: side, restart: true }); G.hStateT = 0.6;
      scoutGesture('taunt'); sc.stT = 1.0;
      sfx('stumble');
      try { ui.flash('stumble'); } catch (e) {}
      try { world.burst('stumble', { x: G.p.x, y: G.p.y + 0.6, z: -G.p.D - 0.3 }); } catch (e) {}
      vibrate(45);
      log('stumble', ev.kind + ':' + (ev.ob && ev.ob.kind));
      if (!G.encore && G.stumbleTimes.length >= 2) { fail('escaped'); return; }
      if (!G.encore && G.gap >= escapeAt()) { fail('lost'); return; }
      try { ui.toast(G.stumbleTimes.length === 1 ? 'Stumble! Steady now…' : '', 1200); } catch (e) {}
    }

    function win() {
      G.phase = 'win';
      G.winT = 0;
      clearBanner();   // the catch is shown clean
      J.bannerAt = 0;
      if (J.heart) { J.heart = false; try { audio.music('heartbeat', false); } catch (e) {} }
      // the last leg's stars (no banner: the catch is the moment), the catch bonus, the feats of a whole chase
      legClear(C.legs.length - 1, true);
      J.metres = C.total;
      J.pts += JUICE.PTS.catch;
      if (G.sparks.every(Boolean)) unlockFeat('all_sparks');
      if (G.tries === 1 && G.totals.stumbles === 0) unlockFeat('flawless');
      if (G.runTime < SWIFT_T) unlockFeat('swift');
      var sc0 = score(), prev = J.best;
      J.newBest = !prev || sc0 > (prev.score || 0);
      G.prevBest = J.newBest && prev ? prev.score : null;   // the end card shows the score it beat
      if (J.newBest) {
        J.best = { score: sc0, time: +G.runTime.toFixed(1), coins: G.coins };
        try { if (shared.saveBest) shared.saveBest(J.best); else localStorage.setItem('order_s25_chase_best', JSON.stringify(J.best)); } catch (e) {}
        jcount('newBest');
      }
      G.stats = {
        timeSec: +G.runTime.toFixed(1), coins: G.coins, sparks: G.sparks.filter(Boolean).length,
        hits: G.totals.stumbles + G.totals.crashes, stumbles: G.totals.stumbles, crashes: G.totals.crashes, tries: G.tries,
        // pass 2 (extra fields only)
        score: sc0, best: J.best ? J.best.score : sc0, newBest: J.newBest, strideMax: J.strideMax, nearMisses: J.near,
        perfects: J.perfect, fullLines: J.lines, stars: J.stars.map(function (s) { return s ? s.slice() : [false, false, false]; }),
        trapdoors: J.traps, perfectSwings: J.swingPerfect, easy: !!G.easyUsed,
        feats: J.feats.slice(), featsNew: J.featsNew.slice()
      };
      shared.saveLocalCompletion(G.stats);
      setH('victory', { target: scout }); setS('caught');
      startMoment('catch');
      sfx('catch'); sfx('win');
      try { ui.flash('catch'); } catch (e) {}
      try { world.burst('win', { x: G.p.x, y: G.p.y + 1.4, z: -G.p.D - 1.2 }); } catch (e) {}
      try { if (has(world, 'dropCurtain')) world.dropCurtain(); } catch (e) {}
      quiet();
      vibrate([30, 50, 30, 50, 80]);
      hud({ visible: false, gap: 0 });
      log('win', G.stats);
      if (G.fromQR) pushCloud();
      prebuildEnd();
    }
    // the end card is built now, on the catch's still beat (before the push-in moves), and only revealed at the end
    function prebuildEnd() {
      if (!has(ui, 'reveal')) return;
      var t0 = now();
      try { ui.show(G.encWin ? 'encoreEnd' : 'win', G.encWin ? encoreEndData() : endData(), { pre: true }); G.prebuilt = true; } catch (e) { G.prebuilt = false; }
      G.prebuildMs = +(now() - t0).toFixed(1);
    }
    function encoreInfo() {
      try { return (CE && G.gl && window.BCWorld && shared.encoreInfo) ? shared.encoreInfo() : { open: false, missing: [] }; } catch (e) { return { open: false, missing: [] }; }
    }
    function endData() {
      var st = G.stats;
      return {
        time: st.timeSec, coins: st.coins, stumbles: st.stumbles, tries: st.tries, sparks: st.sparks,
        relic: shared.relic, sync: G.syncState || (G.fromQR ? { state: 'busy', text: 'Sending the news to your laptop…' } : null),
        finishLabel: G.fromQR ? 'Back to the Hub' : 'Claim the relic',
        score: st.score, best: st.best, newBest: st.newBest, prevBest: G.prevBest, stars: st.stars, feats: featList(), featsTotal: FEATS.length,
        retrySync: !!(G.fromQR && !G.pushed && G.syncState && G.syncState.state === 'warn'),
        encore: encoreInfo()
      };
    }

    // ---------------------------------------------------------------- the encore (round 2): the dark stage, her lantern, a bow
    function ensureEncoreWorld() {
      if (worldE || !CE || !G.gl || !window.BCWorld) return !!worldE;
      var t0 = now(), keep = { fog: scene.fog, bg: scene.background };
      worldE = window.BCWorld.create(T, scene, { course: CE, lowPower: G.lowPower, renderer: renderer, camera: camera });
      // the dark: a black fog that lets each prop out of the night ~25 m ahead, and a black sky
      var fog = scene.fog || new T.Fog(0x000000, DARK.fogNear, DARK.fogFar);
      fog.color.setRGB(0.012, 0.008, 0.01); fog.near = DARK.fogNear; fog.far = DARK.fogFar;
      sceneE = { fog: fog, bg: fog.color.clone() };
      scene.fog = keep.fog; scene.background = keep.bg;
      worldE.onCue = function (name) { if (G.phase === 'run') sfx(name); };
      snapLights(worldE);
      // compile its programs now, behind the card (compile only sees what is visible)
      var mv = worldM && worldM.group ? worldM.group.visible : true;
      try {
        if (worldM && worldM.group) worldM.group.visible = false;
        if (lantern) lantern.visible = true;
        scene.fog = sceneE.fog; scene.background = sceneE.bg;
        renderer.compile(scene, camera);
      } catch (e) { console.warn('[BCCore] compile encore', e); }
      if (worldM && worldM.group) worldM.group.visible = mv;
      if (lantern) lantern.visible = !!G.encore;
      scene.fog = keep.fog; scene.background = keep.bg;
      if (worldE.group) worldE.group.visible = false;
      G.encBuildMs = +(now() - t0).toFixed(1);
      log('encoreBuilt', G.encBuildMs);
      return true;
    }
    function useCourse(enc) {
      enc = !!enc && !!CE;
      if (enc && !ensureEncoreWorld()) return false;
      G.encore = enc;
      C = enc ? CE : CM;
      world = enc ? worldE : worldM;
      if (worldM && worldM.group) worldM.group.visible = !enc;
      if (worldE && worldE.group) worldE.group.visible = enc;
      var sv = enc ? sceneE : sceneM;
      if (sv && scene) { scene.fog = sv.fog; scene.background = sv.bg; }
      indexCourse();
      sc.swRef = null;
      if (scout && scout.group) scout.group.visible = !enc;
      if (lantern) lantern.visible = enc;
      if (enc) glowPools(false);
      setWorldLights(enc ? DARK.light : 1);
      try { if (has(ui, 'mode')) ui.mode(enc ? 'encore' : 'chase'); } catch (e) {}
      log('course', enc ? 'encore' : 'chase');
      return true;
    }
    function titleData() {
      return { done: shared.isDone(), noGL: !G.gl, touch: ('ontouchstart' in window) || navigator.maxTouchPoints > 0, encore: encoreInfo().open };
    }
    function encoreBest() { try { var b = shared.loadBest ? shared.loadBest() : null; return b && b.encore ? b.encore : null; } catch (e) { return null; } }
    // the end card's (or the title's) "Encore": its card first; the dark stage is built behind it
    function onEncore() {
      if (G.phase !== 'end' && G.phase !== 'title') return;
      if (!encoreInfo().open) return;
      G.encFrom = G.phase;
      G.phase = 'encIntro';
      ui.show('encore', { best: encoreBest(), touch: ('ontouchstart' in window) || navigator.maxTouchPoints > 0 });
      setTimeout(function () { try { if (G.phase === 'encIntro') ensureEncoreWorld(); } catch (e) { console.warn('[BCCore] encore world', e); } }, 80);
    }
    function onEncoreBack() {
      if (G.phase !== 'encIntro') return;
      if (G.encFrom === 'end' && G.stats) { G.phase = 'end'; ui.show('win', endData()); }
      else { G.phase = 'title'; ui.show('title', titleData()); }
    }
    function startEncore() {
      if (G.phase !== 'encIntro' && G.phase !== 'end' && !G.dbgEncore) return;
      if (!useCourse(true)) return;
      resetSession(true);
      G.howtoSeen = true;
      placeAtLeg(0);
      startCountdown(3);
      log('encoreStart');
    }
    function encoreDone() {
      G.phase = 'win';
      G.winT = 0;
      G.encWin = true;
      clearBanner();
      J.bannerAt = 0;
      legClear(0, true);
      J.metres = C.total;
      J.pts += JUICE.PTS.catch;
      var st = J.stars[0] || [true, false, false], n = st.filter(Boolean).length;
      var run = { score: score(), timeSec: +G.runTime.toFixed(1), coins: G.coins, coinsTotal: legCoinTotal[0], stumbles: G.totals.stumbles,
        crashes: G.totals.crashes, tries: G.tries, stars: n, medal: MEDALS[clamp(n, 1, 3) - 1] };
      unlockFeat('curtain_call');
      var res = null;
      try { res = shared.saveEncore ? shared.saveEncore(run) : null; } catch (e) { res = null; }
      res = res || { best: run, newBest: true, prevBest: null };
      G.encRes = { run: run, best: res.best, newBest: res.newBest, prevBest: res.prevBest, stars: st.slice() };
      setH('bow', { restart: true });
      startMoment('bow');
      glowPools(true);   // the footlights come up for the bow
      sfx('win');
      try { ui.flash('catch'); } catch (e) {}
      try { if (has(world, 'dropCurtain')) world.dropCurtain(); } catch (e) {}
      quiet();
      vibrate([30, 50, 80]);
      hud({ visible: false });
      log('encoreWin', run);
      if (G.fromQR && shared.pushEncore) { try { shared.pushEncore(); } catch (e) {} }
      prebuildEnd();
    }
    function encoreEndData() {
      var r = G.encRes || { run: {}, best: null };
      return {
        run: r.run, best: r.best, newBest: r.newBest, prevBest: r.prevBest, stars: r.stars, medal: r.run.medal,
        feats: featList(), featsTotal: FEATS.length,
        finishLabel: G.stats ? (G.fromQR ? 'Back to the Hub' : 'Claim the relic') : 'Leave the theatre'
      };
    }
    function pushCloud() {
      if (G.pushing) return;
      G.pushing = true;
      try { ui.setSync('busy', 'Sending the news to your laptop…'); } catch (e) {}
      shared.pushCompletionToCloud(G.stats).then(function (r) {
        G.pushing = false;
        G.pushed = !!(r && r.synced);
        G.syncState = r && r.synced ? { state: 'ok', text: 'Sent. Look back at your laptop.' }
          : (r && r.reason === 'local-only') ? { state: 'info', text: 'Saved on this device.' }
          : { state: 'warn', text: 'Could not reach your laptop. Your run is saved here.' };
        try { ui.setSync(G.syncState.state, G.syncState.text, { retry: G.syncState.state === 'warn' }); } catch (e) {}
      });
    }
    function showEnd() {
      G.phase = 'end';
      var t0 = now();
      if (G.prebuilt && has(ui, 'reveal') && ui.reveal()) { G.prebuilt = false; G.revealMs = +(now() - t0).toFixed(1); return; }
      G.prebuilt = false;
      if (G.encWin) ui.show('encoreEnd', encoreEndData());
      else ui.show('win', endData());
      G.revealMs = +(now() - t0).toFixed(1);
    }
    function finish() {
      if (G.phase !== 'end') return;
      if (!G.stats) { close(); return; }   // the encore opened from the title: nothing to claim
      if (G.fromQR) { close(); return; }   // always leaves (offline too); "Try saving again" is onRetrySync
      shared.saveLocalCompletion(G.stats);
      var cb = G.onDone, st = G.stats;
      close();
      if (typeof cb === 'function') cb(st);
    }

    // ---------------------------------------------------------------- the fixed step
    var env = { C: null, god: false, boxes: liveBoxes, hit: null };
    function physicsStep(dt) {
      var p = G.p;
      G.t += dt;
      if (G.phase !== 'run') return;
      G.runTime += dt;
      if (G.auto) autopilot();
      while (G.inputQ.length) {
        var a = G.inputQ.shift(), pre = (a === 'up' || a === 'down') ? cloneBody(p) : null;
        applyAction(p, a, stepEvents);
        if (pre && !J.perfPend) perfectCheck(pre, a);
      }
      var base = legSpeed(p.D);
      if (G.slowT > 0) G.slowT = Math.max(0, G.slowT - dt);
      p.speed = base * paceK(p) * (G.slowT > 0 ? lerp(1, 0.62, G.slowT / 0.7) : 1);
      wakeBarrels(dt);
      env.C = C; env.god = G.god; env.hit = G.hit; env.easy = G.easy;
      var preD = p.D;
      stepBody(p, dt, env, stepEvents);
      handleEvents();
      if (G.phase !== 'run') return;
      if (p.dead) return;
      pickups();
      nearScan(p);
      trapScan(preD, p);
      // gap & scout
      G.gap = Math.max(GAP.MIN, G.gap - GAP.CLOSE * dt);
      while (G.stumbleTimes.length && G.t - G.stumbleTimes[0] > GAP.WINDOW) G.stumbleTimes.shift();
      // legs & checkpoints
      var li = C.legAt(p.D);
      if (li > G.leg) {
        // the leg just run is cleared: stars and bonus first, then the checkpoint takes the new score
        var shown = legClear(G.leg);
        G.leg = li;
        G.coinsAt[li] = G.coins;
        G.sparksAt[li] = G.sparks.slice();
        J.ptsAt[li] = J.pts;
        G.gap = Math.min(G.gap, GAP.START);
        G.easy = false; G.legFails = 0;
        if (shown) { J.bannerAt = G.t + JUICE.BANNER_AFTER_CLEAR; J.bannerLeg = li; } else legBanner(li);
        cheerSoon(li, 4.2);
        sfx('legUp');
        log('leg', li);
      }
      juiceStep();
      if (G.cheerDue && G.t >= G.cheerDue) {
        // a single line from Hermes or Aurelia as a room begins (once per room per chase)
        var ch = C.legs[G.cheerLeg] && C.legs[G.cheerLeg].cheer;
        G.cheerDue = 0;
        if (ch && G.cheerLeg === G.leg) { try { ui.toast(ch.who + ' · \u201c' + ch.line + '\u201d', 3400); } catch (e) {} }
      }
      if (p.D >= endD() - 1.6) { if (G.encore) encoreDone(); else win(); }
    }
    function cheerSoon(li, after) {
      if (!G.cheered) G.cheered = {};
      if (G.cheered[li]) return;
      G.cheered[li] = true; G.cheerLeg = li; G.cheerDue = G.t + after;
    }
    var stepEvents = [];
    function handleEvents() {
      var p = G.p;
      for (var i = 0; i < stepEvents.length; i++) {
        var e = stepEvents[i];
        G.counts[e.type] = (G.counts[e.type] || 0) + 1;
        switch (e.type) {
          case 'jump': setH('jump'); sfx('jump'); break;
          case 'land':
            setH(p.rollT > 0 ? 'roll' : 'land'); G.hStateT = 0.12; sfx('land', { heavy: e.vy < -11 });
            try { world.burst('dust', { x: p.x, y: p.y, z: -p.D }); } catch (er) {}
            break;
          case 'roll': setH('roll'); sfx('roll'); break;
          case 'drop': setH('fall'); break;
          case 'rollEnd': if (p.onGround) setH('run'); break;
          case 'lane': setH(e.dir === 'left' ? 'laneLeft' : 'laneRight'); sfx('lane', { dir: e.dir === 'left' ? -1 : 1 }); break;
          case 'edge': G.shake = Math.max(G.shake, 0.1); break;
          case 'hop': setH('jump'); sfx('land', { heavy: false }); try { world.burst('dust', { x: p.x, y: p.y, z: -p.D }); } catch (er) {} break;
          case 'stumble': if (p.rope) J.ropeOk = false; stumble(e); break;
          case 'grab':
            setH('swing', { restart: true }); sfx('ropeGrab'); jcount('grab');
            try { if (has(world, 'swingGrab')) world.swingGrab(e.ref.id, p.lane, true); } catch (er) {}
            G.swingRef = e.ref;
            if (!J.swingTip) { J.swingTip = true; try { ui.toast('Tap or swipe up at the top of the swing', 1800); } catch (er) {} }
            break;
          case 'release':
            var relRef = G.swingRef;
            G.swingRef = null;
            if (e.ok) {
              setH('jump', { restart: true }); sfx('release', { perfect: !!e.perfect }); jcount('release');
              if (e.perfect) {
                if (relRef) J.swingSet[relRef.id] = true;
                J.swingPerfect = Object.keys(J.swingSet).length; perfect();
                if (J.swingPerfect >= 2) unlockFeat('trapeze');
              }
              else popAt('Let go!', 'near', headPos());
            } else { setH('fall'); sfx('swingWhoosh'); }
            log('release', (e.ok ? (e.perfect ? 'perfect' : 'ok') : 'miss') + ':' + e.off.toFixed(3));
            break;
          case 'swingMiss':
            G.gap += 3; jcount('swingMiss'); sfx('swingWhoosh');
            try { ui.toast('Let go at the top!', 1200); } catch (er) {}
            if (G.gap >= escapeAt()) { fail('lost'); }
            break;
          case 'rope':
            if (e.on) { setH('slide', { restart: true }); sfx('ropeGrab'); J.ropeOk = true; G.ropeAt = Math.round(C.surface(p.D, laneOf(p.x), SF_C).D0 || 0); G.ropeZip = sfx('ropeZip', { dur: 4 }); }
            else {
              setH('land'); G.hStateT = 0.12; sfx('land', { heavy: false });
              try { if (G.ropeZip && G.ropeZip.stop) G.ropeZip.stop(); } catch (er) {} G.ropeZip = null;
              if (J.ropeOk) { J.ropeSet[G.ropeAt] = true; J.ropes = Object.keys(J.ropeSet).length; if (J.ropes >= 2) unlockFeat('rope_rider'); }
              J.ropeOk = false;
            }
            break;
          case 'crash':
            if (G.god) break;
            try { world.burst('chips', { x: p.x, y: p.y + 1, z: -p.D - 0.4 }); } catch (er) {}
            fail(e.kind);
            break;
        }
        if (G.phase !== 'run') break;
      }
      stepEvents.length = 0;
    }
    // the open trapdoors she leaps (a feat counts them)
    var TRAPS = C.voidList().filter(function (v) { return v.trap; });
    function trapScan(D0, p) {
      for (var i = 0; i < TRAPS.length; i++) {
        var v = TRAPS[i];
        if (v.D1 > D0 && v.D1 <= p.D && v.lanes.indexOf(laneOf(p.x)) >= 0 && !p.dead) {
          jcount('trap');
          if (!J.trapSet[v.id]) { J.trapSet[v.id] = true; J.traps = (J.traps || 0) + 1; }
          if (J.traps >= 8) unlockFeat('traps_10');
        }
      }
    }
    function pickups() {
      var p = G.p, hgt = p.rollT > 0 ? PH.H_ROLL : PH.H, coins = world.coins || [], i;
      for (i = 0; i < coins.length; i++) {
        var c = coins[i];
        if (G.taken[c.id] != null) continue;
        var cD = -c.z;
        if (cD < p.D - 0.7 || cD > p.D + 0.7) continue;
        if (Math.abs(LANES[c.lane] - p.x) > 0.95) continue;
        if (c.y < p.y - 0.4 || c.y > p.y + hgt + 0.4) continue;
        G.taken[c.id] = cD;
        try { c.take(); } catch (e) {}
        G.coins += 1;
        G.gap = Math.max(GAP.MIN, G.gap - GAP.COIN);
        G.combo = G.comboT > 0 ? G.combo + 1 : 0;
        G.comboT = 0.45;
        // pass 2: points × stride, the chain, the run of coins (pitch climbs along a run, resets per run)
        var ci = coinInfo[c.id] || { run: -1, runSize: 0, leg: G.leg };
        var inRun = (J.runTaken[ci.run] = (J.runTaken[ci.run] || 0) + 1);
        J.legCoins[ci.leg] = (J.legCoins[ci.leg] || 0) + 1;
        var gain = JUICE.PTS.coin * J.stride;
        J.pts += gain;
        jcount('coin');
        sfx('coin', { index: inRun - 1, run: ci.run, stride: J.stride });
        burst('coin', { x: LANES[c.lane], y: c.y, z: c.z });
        popAt('+' + gain, 'coin', { x: LANES[c.lane], y: c.y + 0.3, z: c.z }, { stride: J.stride });
        addChain(1);
        if (ci.runSize >= JUICE.LINE_MIN && inRun === ci.runSize) {
          J.lines += 1; J.pts += JUICE.PTS.line; jcount('line');
          sfx('lineComplete');
          popAt('Full line!', 'line', headPos());
          burst('line', { x: LANES[c.lane], y: c.y, z: c.z });
          gesture('cheer');
          unlockFeat('full_line');
          log('line', ci.run);
        }
      }
      var sl = C.sparkList();
      for (i = 0; i < sl.length; i++) {
        var s = sl[i];
        if (G.sparks[i]) continue;
        if (s.D < p.D - 0.8 || s.D > p.D + 0.8 || Math.abs(LANES[s.lane] - p.x) > 0.95) continue;
        if (s.y < p.y - 0.3 || s.y > p.y + hgt + 0.3) continue;
        G.sparks[i] = true;
        if (sparkMeshes[i]) sparkMeshes[i].visible = false;
        if (world.sparks && world.sparks[i] && world.sparks[i].take) { try { world.sparks[i].take(); } catch (e) {} }
        sfx('spark');
        try { ui.flash('spark'); } catch (e) {}
        var nS = G.sparks.filter(Boolean).length;
        if (has(ui, 'pop')) popAt('Gilt star! ' + nS + ' of ' + NL, 'spark', { x: LANES[s.lane], y: s.y + 0.4, z: -s.D }, { n: nS });
        else { try { ui.toast('A gilt star! ' + nS + ' of ' + NL, 1500); } catch (e) {} }
        try { world.burst('spark', { x: LANES[s.lane], y: s.y, z: -s.D }); } catch (e) {}
        J.pts += JUICE.PTS.spark; J.legSparks[s.leg != null ? s.leg : i] = true; jcount('spark');
        gesture('cheer');
        slowmo();
        unlockFeat('first_spark');
        if (nS >= NL) unlockFeat('all_sparks');
        log('spark', i);
      }
    }

    // ---------------------------------------------------------------- the scout (visual AI; the gap is the rule)
    function laneBlockedFor(l, D0, D1) {
      var list = C.obstacleList();
      for (var i = 0; i < list.length; i++) {
        var o = list[i];
        if (o.D < D0 || o.D > D1 || o.lanes.indexOf(l) < 0) continue;
        if (o.cls === 'full') return 2;
        if (o.cls === 'high') return 1;
      }
      for (var d = D0; d < D1; d += 1.5) {
        var sf = C.surface(d, l, SF_C);
        if (sf.kind === 'gap' && sf.D1 - sf.D0 > 6) return 2;
      }
      return 0;
    }
    function updateScout(dt) {
      var p = G.p;
      var target = Math.min(p.D + G.gap, endD());
      if (G.phase === 'win' || G.phase === 'end') target = endD();
      if (G.phase === 'crash' && (G.failKind === 'escaped' || G.failKind === 'lost')) target = sc.D + 14 * dt * 60;
      var vMax = (G.phase === 'run' ? p.speed : 0) * 1.6 + 6;
      // runs at Hermes' speed plus a correction toward the gap (no lag), never closer than the gap floor (8 m) while running;
      // at the ledge he is cornered at endD()
      var ff = G.phase === 'run' ? p.speed * dt : 0;
      sc.D += ff + clamp((target - sc.D - ff) * damp(2.5, dt), -vMax * dt, vMax * dt);
      if (G.phase === 'run') sc.D = Math.min(endD(), Math.max(sc.D, p.D + GAP.MIN));
      if (G.phase === 'crash' && (G.failKind === 'escaped' || G.failKind === 'lost')) sc.D += 13 * dt;
      // lane choice
      sc.laneT = (sc.laneT || 0) - dt;
      if (sc.D > C.total - 22) sc.lane = 1;   // the ledge: the middle of the roof
      else if (sc.laneT <= 0) {
        sc.laneT = 0.2;
        var cur = laneBlockedFor(sc.lane, sc.D, sc.D + 11);
        if (cur) {
          var best = sc.lane, bestV = cur;
          [sc.lane - 1, sc.lane + 1, sc.lane - 2, sc.lane + 2].forEach(function (l) {
            if (l < 0 || l > 2) return;
            var v = laneBlockedFor(l, sc.D, sc.D + 11);
            if (v < bestV) { best = l; bestV = v; }
          });
          sc.lane = best;
        }
      }
      sc.x += clamp(LANES[sc.lane] - sc.x, -9 * dt, 9 * dt);
      // vertical
      var li = laneOf(sc.x), sf = C.surface(sc.D, li, SF_D);
      var floor = sf.h != null ? sf.h : null;
      // over a swing gap the runner rides a rope across (no rule here: the gap is the rule)
      var swingNow = sf.kind === 'gap' && sf.sw && sf.sw.ref && G.phase !== 'end';
      if (swingNow) {
        var rf = sf.sw.ref, su = clamp((sc.D - rf.D0) / (rf.D1 - rf.D0), 0, 1);
        sc.y = lerp(rf.h, rf.farH, su) - 2.1 * Math.sin(Math.PI * su); sc.vy = 0; sc.onGround = true; sc.swRef = rf;
        setS('swing'); sc.stT = 0.25;
      } else sc.swRef = null;
      if (!swingNow && sc.onGround && G.phase !== 'end') {
        var need = false, list = C.obstacleList();
        for (var i = 0; i < list.length && !need; i++) {
          var o = list[i];
          if (o.moving) continue;   // rolling barrels: judged on where they are now (below)
          if (o.cls === 'low' && o.lanes.indexOf(li) >= 0 && o.D - sc.D > 0.4 && o.D - sc.D < 2.2) need = true;
        }
        var wob = (world && world.obstacles) || [], vS = G.phase === 'run' ? p.speed : 6;
        for (var bi = 0; bi < wob.length && !need; bi++) {
          var bo = wob[bi];
          if (!bo.moving) continue;
          var bDa = -Math.max(bo.z0, bo.z1), bx0 = Math.min(bo.x0, bo.x1), bx1 = Math.max(bo.x0, bo.x1);
          if (sc.x + 0.3 <= bx0 || sc.x - 0.3 >= bx1) continue;
          var tt = (bDa - sc.D) / (vS + (G.awake[bo.id] ? (bo.speed || 4) : 0));
          if (tt > 0.1 && tt < 0.26) need = true;
        }
        var ah = C.surface(sc.D + 1.4, li, SF_E), leap = ah.h == null || ah.h > sc.y + 0.3;
        if (need || leap) { sc.vy = 9.2; sc.onGround = false; setS(leap ? 'jump' : 'vault', { restart: true, height: 0 }); sc.stT = 0.6; need = true; }
        else if (floor != null) sc.y = floor;
        if (floor == null && !need) { sc.onGround = false; }
      }
      if (!swingNow && !sc.onGround) {
        sc.vy -= PH.G * dt;
        sc.y += sc.vy * dt;
        var fl = floor != null ? floor : Math.max(sf.nearH, sf.farH) - 0.1;
        if (sc.y <= fl && sc.vy <= 0) { sc.y = fl; sc.vy = 0; sc.onGround = true; }
        if (floor != null && sc.y < floor) { sc.y = floor; }
      }
      // states
      if (sc.stT > 0) sc.stT -= dt;
      if (G.phase === 'run' && sc.stT <= 0) {
        var duck = false, ol = C.obstacleList();
        for (var j = 0; j < ol.length; j++) { var q = ol[j]; if (q.cls === 'high' && q.lanes.indexOf(li) >= 0 && q.D - sc.D > -0.5 && q.D - sc.D < 1.2) duck = true; }
        sc.lookT -= dt;
        if (duck) setS('roll');
        else if (sc.lookT <= 0) { scoutGesture('lookBack'); sc.stT = 0.8; sc.lookT = 6 + Math.random() * 4; }
        else if (sc.onGround) setS(sf.kind === 'rope' ? 'slide' : 'run');
      }
      if (G.phase === 'end' || (G.phase === 'win' && G.winT > 1.7)) {
        // twists free and slips along the ledge into the dark (the actor fades it out)
        sc.flee += dt;
        setS('flee');
        if (sc.flee > 0.3) { sc.D += 4 * dt; sc.x += 1.6 * dt; }
      }
    }

    // ---------------------------------------------------------------- auto-pilot (plays perfectly; tests only)
    var ACTS = ['left', 'right', 'up', 'down'];
    function simBoxes(p0) {
      var list = (world.obstacles || []).map(function (o) { return boxOf(o, null, p0.D, G.t); }).filter(function (b) { return b.Db > p0.D - 3 && b.Da < p0.D + 40; });
      list.forEach(function (b) {
        if (!b.moving) return;
        b.awakeAt = G.awake[b.id] ? 0 : Math.max(0, (b.Da - C.BARREL_WAKE - p0.D) / Math.max(1, p0.speed));
        b.Da0 = b.Da; b.Db0 = b.Db;
      });
      return list;
    }
    function simulate(p0, plan, horizon, boxes) {
      var p = cloneBody(p0), sdt = 1 / 60, t = 0, k = 0, hit = {}, coins = 0;
      var senv = { C: C, god: false, hit: hit, boxes: function () { return boxes; } };
      var hasMoving = boxes.some(function (b) { return b.moving; }), hasDyn = boxes.some(function (b) { return b.dyn; });
      senv.easy = G.easy;
      while (t < horizon) {
        while (k < plan.length && plan[k].t <= t + 1e-6) { applyAction(p, plan[k].a, null); k++; }
        if (hasDyn) for (var bi = 0; bi < boxes.length; bi++) if (boxes[bi].dyn) boxOf(boxes[bi].ref, boxes[bi], p.D, G.t + t);
        if (hasMoving) boxes.forEach(function (b) {
          if (!b.moving) return;
          var m = b.speed * Math.max(0, t - b.awakeAt);
          b.Da = b.Da0 - m; b.Db = b.Db0 - m; b.vD = t >= b.awakeAt ? b.speed * sdt : 0;
        });
        p.speed = legSpeed(p.D) * paceK(p);
        stepBody(p, sdt, senv, null);
        if (p.dead) return { ok: false, surv: t, coins: coins };
        t += sdt;
      }
      return { ok: true, surv: horizon, coins: coins, lane: p.lane };
    }
    function autopilot() {
      var p = G.p;
      if (p.launch) return;
      if (p.sw) { if (!G.inputQ.length && Math.abs(swingPhase(p)) < 0.03) { G.inputQ.push('up'); log('auto', 'release'); } return; }
      G.autoT = (G.autoT || 0) - DT;
      if (G.autoT > 0 || G.inputQ.length) return;
      G.autoT = 0.05;
      var H = 1.5, boxes = simBoxes(p);
      var base = simulate(p, [], H, boxes);
      if (base.ok) return;
      // two-move plans: a first move now (or nothing), a second move later; keep the first move of the plan that lives
      // longest. Doing nothing already fails, so a move now that saves the run beats waiting for the last moment.
      var best = null, bestScore = -1e9, opts = [null].concat(ACTS);
      for (var a = 0; a < opts.length; a++) {
        for (var kk = 1; kk <= 7; kk++) {
          for (var b = 0; b < opts.length; b++) {
            if (!opts[a] && !opts[b]) continue;
            if (!opts[b] && kk > 1) continue;
            var plan = [];
            if (opts[a]) plan.push({ t: 0, a: opts[a] });
            if (opts[b]) plan.push({ t: kk * 0.18, a: opts[b] });
            var r = simulate(p, plan, H, boxes);
            var score = r.surv * 100 + (opts[a] ? 0.3 : 0) - (opts[b] ? 0.5 : 0);
            if (score > bestScore) { bestScore = score; best = opts[a]; }
          }
        }
      }
      if (best && G.autoStyle === 'late' && (best === 'up' || best === 'down') && base.surv > 0.2) {
        var late = simulate(p, [{ t: base.surv - 0.13, a: best }], H, boxes);
        if (late.ok || late.surv >= H - 0.01) return;   // still safe to wait: decide again next poll
      }
      if (best) { G.inputQ.push(best); log('auto', best); }
    }

    // ---------------------------------------------------------------- per-frame (visuals, camera)
    function frame(dt) {
      var p = G.p;
      if (!p) return;
      if (G.comboT > 0) G.comboT -= dt;
      if (G.hStateT > 0) {
        G.hStateT -= dt;
        if (G.hStateT <= 0 && G.phase === 'run' && p.onGround) setH(p.rope ? 'slide' : p.rollT > 0 ? 'roll' : 'run');
      }
      if (G.phase === 'run') {
        if (!p.onGround && p.vy < -2 && G.hermesState === 'jump') setH('fall');
        if (p.onGround && (G.hermesState === 'fall' || G.hermesState === 'jump')) setH(p.rope ? 'slide' : 'run');
        if (p.sw && G.hermesState !== 'swing') setH('swing');
        if (p.rollT <= 0 && G.hermesState === 'roll' && p.onGround) setH('run');
        // footsteps (BCAudio paces them itself; tell it the speed, 0 = silent)
        var fv = (hermes && hermes.fallback && p.onGround && p.rollT <= 0) ? Math.round(p.speed * 2) / 2 : 0;
        if (fv !== G.footV) { G.footV = fv; try { audio.footstep(fv); } catch (e) {} }
      }
      if (G.phase === 'crash') {
        G.failT += dt;
        if (G.failKind === 'fall') { p.y -= dt * 6 * Math.min(1, G.failT * 2); p.D += dt * 3 * Math.max(0, 1 - G.failT); }
        else if (G.failKind === 'crash') p.D -= dt * 1.2 * Math.max(0, 1 - G.failT * 2);
        if (G.failT > 1.4) {
          G.phase = 'fail';
          // what is kept: the coins and the score of the checkpoint this leg restarts from
          var encT = G.encore ? { kicker: 'Encore · the stage in the dark',
            text: G.failKind === 'fall' ? 'The boards gave way to nothing. Silvia climbs back up, lantern first.' : 'She hit it hard in the dark. Up again, the lantern still lit.' } : {};
          ui.show('fail', { kind: G.failKind, leg: G.leg + 1, legName: C.legs[G.leg].name, tries: G.tries, legs: NL, kicker: encT.kicker, text: encT.text,
            easy: G.legFails >= 3 && !G.easy, easyOn: !!G.easy,
            kept: { coins: G.coinsAt[G.leg] || 0, score: (J.ptsAt[G.leg] || 0) + (G.leg === 0 ? 0 : C.legStart(G.leg)) } });
        }
      }
      if (G.phase === 'win') {
        G.winT += dt;
        var stopAt = G.encore ? endD() - 1.4 : Math.min(endD() - 1.4, sc.D - 1.1);   // a hand's reach behind the cornered scout, never inside him
        if (p.D < stopAt) p.D = Math.min(stopAt, p.D + Math.max(1.5, p.speed * (1 - G.winT * 1.6)) * dt);
        p.x += (sc.x - p.x) * damp(5, dt);   // close in behind the scout
        if (G.winT > 4.2) showEnd();
      }
      var speedK = clamp((p.speed - SPEED_MIN) / (SPEED_MAX - SPEED_MIN), 0, 1);
      if (G.phase === 'run') {
        if (Math.abs((G.windV || 0) - p.speed) > 0.25) { G.windV = p.speed; try { audio.wind(p.speed); } catch (e) {} }
        hud();
      }
      if (!G.encore) updateScout(dt);
      // actors
      var rolling = p.rollT > 0;
      if (hermes) {
        hermes.group.position.set(p.x, p.y, -p.D);
        hermes.group.rotation.y = 0;
        try { hermes.update(dt, { speed: G.phase === 'run' ? p.speed : (G.phase === 'win' ? Math.max(0, p.speed * (1 - G.winT * 1.6)) : 0), groundY: C.deckH(p.D, laneOf(p.x)), time: G.t, speedK: speedK, onGround: p.onGround, vy: p.vy, rolling: rolling, lane: p.lane, x: p.x, phase: G.phase }); } catch (e) {}
      }
      if (scout && !G.encore) {
        scout.group.position.set(sc.x, sc.y, -sc.D);
        if (scout.fallback) scout.group.visible = !(sc.flee > 2.5);
        var sSpeed = G.phase === 'run' ? p.speed : (G.phase === 'countdown' || G.phase === 'win' || G.phase === 'end' || G.phase === 'title' || G.phase === 'howto' || G.phase === 'paused') ? 0 : 6;
        if (sc.flee > 0.3) sSpeed = 4;
        try { scout.update(dt, { speed: sSpeed, groundY: C.deckH(sc.D, laneOf(sc.x)), time: G.t, speedK: speedK, onGround: sc.onGround, vy: sc.vy, lane: sc.lane, x: sc.x, phase: G.phase }); } catch (e) {}
      } else if (scout && scout.group.visible) scout.group.visible = false;   // the encore has no runner (setState would show him)
      // the swing ropes in their hands
      if (p.sw && ropeH) { var rr = p.sw.ref; placeRope(ropeH, p.x, rr.Py, -rr.Dp, p.y + 2.0, -p.D); } else if (ropeH) ropeH.visible = false;
      if (sc.swRef && ropeS) { var rs = sc.swRef, sx0 = rs.Dp + (sc.D - (rs.D0 + rs.D1) / 2) * 0.4; placeRope(ropeS, sc.x, rs.Py, -sx0, sc.y + 1.9, -sc.D); } else if (ropeS) ropeS.visible = false;
      sparkMeshes.forEach(function (m) { m.rotation.y += dt * 2.5; });
      updateCamera(dt, speedK);
      try { world.update(dt, { D: p.D, z: -p.D, x: p.x, y: p.y, speed: p.speed, speedK: speedK, leg: G.leg, t: G.t, camera: camera, phase: G.phase }); } catch (e) {}
      updateMoment(G.realDt || dt);
      try { world.speedLines(G.phase === 'run' ? speedK : 0); } catch (e) {}
    }

    function updateCamera(dt, speedK) {
      var p = G.p;
      var ground = G.p.onGround ? p.y : Math.max(C.deckH(p.D, laneOf(p.x)), Math.min(p.y, C.deckH(p.D, laneOf(p.x)) + 0.35 * (p.y - C.deckH(p.D, laneOf(p.x)))));
      if (G.phase === 'crash' && G.failKind === 'fall') ground = C.deckH(p.D - 3, 1);
      var aspect = camera.aspect || 0.5;
      var tall = aspect < 1;
      var back = CAM.back * (tall ? 1 : lerp(1, CAM.backWide, clamp((aspect - 1) / 0.6, 0, 1))), up = CAM.up;
      var tx = p.x * 0.7, ty = ground + up, tz = -p.D + back;
      var push = 0;
      if (G.phase === 'win' || G.phase === 'end') {
        // a slow orbit from behind to a three-quarter front view, round a point just ahead of Hermes; round 2: a smooth
        // push-in on the two figures (on her alone in the encore's bow) as the light snaps on. Reduced motion: no push.
        cam.orbit = Math.min(2.25, cam.orbit + dt * 0.7);
        if (!reducedMotion()) { var pu = clamp(G.winT / MOMENT.PUSH_T, 0, 1); push = pu * pu * (3 - 2 * pu); }
        var pair = G.encore ? 0 : push * clamp(1 - (G.winT - MOMENT.PAIR_END) / 0.9, 0, 1);
        var mx = (p.x + sc.x) / 2, mz = -(p.D + sc.D) / 2;
        var pz = lerp(-p.D - 0.5, mz, pair), r = (tall ? 5.4 : 4.6) * (1 - (tall ? MOMENT.PUSH_K_TALL : MOMENT.PUSH_K) * push), ang = cam.orbit, ox = lerp(p.x, mx, pair);
        tx = ox + Math.sin(ang) * r; tz = pz + Math.cos(ang) * r; ty = p.y + 1.9 - 0.35 * push;
        cam.lx += (ox - cam.lx) * damp(4, dt); cam.ly += (p.y + 1.15 - cam.ly) * damp(4, dt); cam.lz += (pz - cam.lz) * damp(4, dt);
      } else {
        cam.lx += (p.x * 0.45 - cam.lx) * damp(9, dt);
        cam.ly += (ground + CAM.lookUp - cam.ly) * damp(6, dt);
        cam.lz = -p.D - CAM.ahead;
      }
      cam.x += (tx - cam.x) * damp(G.phase === 'win' ? 3 : 10, dt);
      cam.y += (ty - cam.y) * damp(6, dt);
      cam.z = (G.phase === 'win' || G.phase === 'end') ? cam.z + (tz - cam.z) * damp(3, dt) : tz;
      // gantry beams sit at deck + 4.38 m: the chase camera stays below deck + 4.2 m of the roof under it (also while shaking)
      var camCap = Infinity;
      if (G.phase !== 'win' && G.phase !== 'end') {
        var camD = Math.max(0, -cam.z);
        camCap = Math.min(C.deckH(camD, 0), C.deckH(camD, 1), C.deckH(camD, 2)) + CAM.ceil;   // a gantry spans the three lanes
        if (cam.y > camCap) cam.y = camCap;
      }
      var vx = (LANES[p.lane] - p.x);
      cam.roll += ((G.phase === 'run' ? -vx * 0.035 : 0) - cam.roll) * damp(8, dt);
      var base = tall ? CAM.fovTall : lerp(CAM.fovTall, CAM.fovWide, clamp((aspect - 1) / 0.8, 0, 1));
      var fov = base + CAM.fovKick * (G.phase === 'run' ? speedK : 0) + (G.slowT > 0 ? -2 : 0) - (tall ? MOMENT.FOV_IN_TALL : MOMENT.FOV_IN) * push;
      G.push = push;
      cam.fov += (fov - cam.fov) * damp(3, dt);
      var rd = reducedMotion(), rdt = G.realDt || dt;   // punch and pulse run in real time (they also show in slow motion)
      var sx = 0, sy = 0;
      G.shakeOn = false;
      if (G.shake > 0) {
        G.shake = Math.max(0, G.shake - dt);
        if (!rd) {
          var a = G.shake * G.shake * 0.9;
          sx = (Math.random() - 0.5) * a; sy = (Math.random() - 0.5) * a;
          G.shakeOn = a > 0.002;
          if (G.shakeOn) jcount('shakeFrame');
        }
      }
      // camera punch on a stride up (a quick push toward Hermes), FOV pulse on a perfect
      var pz = 0, py = 0, fp = 0;
      if (G.punch > 0) { G.punch = rd ? 0 : Math.max(0, G.punch - rdt / 0.32); var e = Math.sin(G.punch * Math.PI); pz = -0.55 * e; py = 0.12 * e; }
      if (G.fovPulse > 0) { G.fovPulse = rd ? 0 : Math.max(0, G.fovPulse - rdt / 0.35); fp = 5 * Math.sin(G.fovPulse * Math.PI); }
      if (fp && Math.abs(camera.fov - (cam.fov + fp)) > 0.01) { camera.fov = cam.fov + fp; camera.updateProjectionMatrix(); }
      camera.position.set(cam.x + sx, Math.min(cam.y + sy + py, camCap), cam.z + pz);
      camera.lookAt(cam.lx, cam.ly, cam.lz);
      camera.rotateZ(cam.roll);
      if (!fp && Math.abs(camera.fov - cam.fov) > 0.01) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
    }

    function loop(t) {
      if (!G.open) return;
      rafId = requestAnimationFrame(loop);
      if (!G.gl) return;   // no WebGL: only the cards (the title says why)
      var dt = lastFrame ? Math.min(0.1, Math.max(0, (t - lastFrame) / 1000)) : 1 / 60;
      lastFrame = t;
      frameTimes.push(dt); if (frameTimes.length > 90) frameTimes.shift();
      if (frameTimes.length === 90) {
        var avg = frameTimes.reduce(function (s, v) { return s + v; }, 0) / 90;
        G.fps = Math.round(1 / avg);
        if (avg > 0.026 && G.dprCap > 1 && G.phase === 'run') { G.dprCap = Math.max(1, G.dprCap - 0.25); lastSize = ''; frameTimes = []; log('dpr', G.dprCap); }
      }
      // hitstop (a still beat on a hit) and slow motion (a spark, a chain of close calls) scale game time, not real time
      var scale = 1;
      if (G.hitstop > 0) { G.hitstop = Math.max(0, G.hitstop - dt); scale = 0; }
      else if (G.slowmo > 0) {
        G.slowmo = Math.max(0, G.slowmo - dt);
        scale = G.slowmo > 0.06 ? JUICE.SLOWMO_K : lerp(1, JUICE.SLOWMO_K, G.slowmo / 0.06);
        if (G.slowmo === 0 && G.phase === 'run') sfx('slowmo', { up: true });
      }
      G.timeScale = scale;
      var rdt = dt;
      dt *= scale;
      if (G.phase !== 'paused' && G.phase !== 'title' && G.phase !== 'howto') {
        acc += dt;
        var n = 0;
        while (acc >= DT && n < 14) { physicsStep(DT); acc -= DT; n++; }
        if (n >= 14) acc = 0;
      } else acc = 0;
      resize();
      G.realDt = rdt;
      frame(dt);
      if (renderer && !G.ctxLost) renderer.render(scene, camera);
    }

    // ---------------------------------------------------------------- open / close
    function open(opts) {
      opts = opts || {};
      build();
      G.fromQR = !!opts.fromQR;
      G.onDone = typeof opts.onDone === 'function' ? opts.onDone : null;
      G.open = true;
      try { if (has(audio, 'resume')) audio.resume(); } catch (e) {}
      overlay.hidden = false;
      try { document.documentElement.classList.add('bc-open'); } catch (e) {}
      if (G.encore) useCourse(false);
      resetSession();
      G.syncState = null;
      placeAtLeg(0);
      G.phase = 'title';
      lastSize = '';
      resize();
      hud({ visible: false });
      try { ui.controls(!('ontouchstart' in window) && !(navigator.maxTouchPoints > 0) && !(window.matchMedia && window.matchMedia('(pointer: fine)').matches)); } catch (e) {}
      ui.show('title', titleData());
      cancelAnimationFrame(rafId);
      lastFrame = 0; acc = 0;
      rafId = requestAnimationFrame(loop);
      log('open', { fromQR: G.fromQR, mods: mods });
    }
    function close() {
      try { sessionStorage.removeItem('eclipse_pending_bonus_seal'); } catch (e) {}
      if (!G.open) return;
      G.open = false;
      G.phase = 'closed';
      cancelAnimationFrame(rafId);
      rafId = 0;
      quiet();
      G.slowmo = 0; G.hitstop = 0;
      try { if (has(audio, 'cancel')) audio.cancel('slowmo'); if (has(audio, 'suspend')) audio.suspend(); } catch (e) {}
      try { ui.hide(); } catch (e) {}
      if (overlay) overlay.hidden = true;
      try { document.documentElement.classList.remove('bc-open'); } catch (e) {}
    }

    // ---------------------------------------------------------------- debug hook
    function project(x, y, z) {
      var v = new T.Vector3(x, y, z).project(camera);
      return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 };
    }
    var dbg = {
      open: open, close: close, course: C, physics: PH, gapRules: GAP, camRig: CAM,
      state: function () {
        var p = G.p || {};
        var hs = null;
        if (camera && G.p) {
          var a = project(p.x, p.y, -p.D), b = project(p.x, p.y + PH.H, -p.D), s1 = project(sc.x, sc.y, -sc.D);
          hs = { feetY: +a.y.toFixed(3), headY: +b.y.toFixed(3), frac: +(a.y - b.y).toFixed(3), x: +a.x.toFixed(3), scoutY: +s1.y.toFixed(3), scoutX: +s1.x.toFixed(3) };
        }
        return {
          open: G.open, phase: G.phase, gl: G.gl, fromQR: G.fromQR, leg: G.leg, D: +(p.D || 0).toFixed(2), x: +(p.x || 0).toFixed(2),
          y: +(p.y || 0).toFixed(2), vy: +(p.vy || 0).toFixed(2), lane: p.lane, onGround: p.onGround, rolling: p.rollT > 0,
          speed: +(p.speed || 0).toFixed(2), gap: +G.gap.toFixed(2), gapFrac: +gapFrac().toFixed(3), stumblesRecent: G.stumbleTimes.length,
          totals: { stumbles: G.totals.stumbles, crashes: G.totals.crashes, tries: G.tries, coins: G.coins, sparks: G.sparks.filter(Boolean).length },
          runTime: +G.runTime.toFixed(2), scout: { D: +sc.D.toFixed(1), lane: sc.lane, y: +sc.y.toFixed(2), state: G.scoutState },
          swing: p.sw ? { phase: +swingPhase(p).toFixed(3), win: p.win, t: +p.sw.t.toFixed(3), A: +(p.sw.A || 0).toFixed(3) } : null, launch: !!p.launch, boost: +(p.boost || 0).toFixed(2),
          encore: !!G.encore, encWin: !!G.encWin, encRes: G.encRes || null, encBuildMs: G.encBuildMs || null, prebuildMs: G.prebuildMs || null, revealMs: G.revealMs || null,
          moment: G.moment ? { kind: G.moment.kind, t: +G.moment.t.toFixed(2) } : null, push: +(G.push || 0).toFixed(3),
          light: spot ? { spot: +spot.intensity.toFixed(2), cone: !!(cone && cone.visible), worldK: G.lightsK == null ? 1 : +G.lightsK.toFixed(3),
            key: world && world.lights && world.lights.key ? +world.lights.key.intensity.toFixed(3) : null, lantern: !!(lantern && lantern.visible),
            fogFar: scene && scene.fog ? scene.fog.far : null } : null,
          camToPair: camera && G.p ? +Math.hypot(camera.position.x - (G.encore ? p.x : (p.x + sc.x) / 2), camera.position.z + (G.encore ? p.D : (p.D + sc.D) / 2)).toFixed(2) : null,
          scoutVisible: !!(scout && scout.group && scout.group.visible), course: C === CE ? 'encore' : 'chase',
          hermes: G.hermesState, god: G.god, auto: G.auto, fps: G.fps, dprCap: G.dprCap, lowPower: G.lowPower,
          canvas: canvas ? [canvas.width, canvas.height, canvas.clientWidth, canvas.clientHeight] : null,
          camera: camera ? { fov: +camera.fov.toFixed(1), aspect: +camera.aspect.toFixed(3), pos: [+camera.position.x.toFixed(2), +camera.position.y.toFixed(2), +camera.position.z.toFixed(2)] } : null,
          hermesScreen: hs, counts: Object.assign({}, G.counts), modules: mods, ui: ui && ui.screen ? ui.screen() : null, lastFail: G.lastFail, failKind: G.failKind,
          stats: G.stats, pushed: G.pushed, done: shared.isDone(), total: C.total,
          banner: (function () { try { var b = ui.el.querySelector('.bc-banner'); return b && b.classList.contains('is-on') ? b.textContent : ''; } catch (e) { return ''; } })(),
          shadows: !!(renderer && renderer.shadowMap && renderer.shadowMap.enabled),
          camClear: G.camClear == null ? null : +G.camClear.toFixed(3), ownSparks: sparkMeshes.length,
          worldSparks: world && world.sparks ? world.sparks.length : 0,
          juice: J ? { score: score(), pts: J.pts, metres: J.metres, stride: J.stride, chain: J.chain, strideMax: J.strideMax, near: J.near,
            traps: J.traps, ropes: J.ropes, swings: J.swingPerfect,
            perfect: J.perfect, lines: J.lines, milestones: J.milestones, towerNear: J.towerNear, heart: J.heart, stars: J.stars.slice(),
            feats: J.feats.slice(), featsNew: J.featsNew.slice(), best: J.best, newBest: J.newBest, legCoins: J.legCoins.slice(),
            hitstop: +(G.hitstop || 0).toFixed(3), slowmo: +(G.slowmo || 0).toFixed(3), punch: +(G.punch || 0).toFixed(3),
            fovPulse: +(G.fovPulse || 0).toFixed(3), timeScale: G.timeScale == null ? 1 : G.timeScale, reduced: reducedMotion() } : null,
          actorShadowMeshes: (function () { var n = 0, all = 0; [hermes, scout].forEach(function (a) { if (a && a.group) a.group.traverse(function (m) { if (m.isMesh) { all++; if (m.castShadow) n++; } }); }); return [n, all]; })()
        };
      },
      events: function () { return G.events.slice(); },
      start: function (leg) {   // skip title/how-to/countdown
        if (!G.open) open({});
        G.howtoSeen = true;
        try { ui.hide(); } catch (e) {}
        placeAtLeg(leg || 0);
        G.phase = 'countdown';
        hud({ visible: true });
        legBanner(G.leg);
        onGo();
      },
      setLeg: function (i) { dbg.start(clamp(i | 0, 0, C.legs.length - 1)); },
      teleport: function (D) {
        var p = G.p;
        p.D = D; p.y = C.deckH(D, p.lane); p.vy = 0; p.onGround = true; p.dead = null; p.lastSurf = 'roof';
        p.sw = null; p.launch = null; p.swUsed = ''; p.boost = 0; G.swingRef = null;   // a jump off a rope swing lands where asked (not back on the rope)
        var li = C.legAt(D);
        if (li !== G.leg) { G.leg = li; G.coinsAt[li] = G.coins; G.sparksAt[li] = G.sparks.slice(); legBanner(li); }
        sc.D = D + G.gap; sc.y = C.deckH(sc.D, sc.lane);
      },
      setLane: function (l) { var p = G.p; p.lane = p.prevLane = clamp(l | 0, 0, 2); p.x = p.xFrom = LANES[p.lane]; p.laneT = PH.LANE_T; },
      god: function (on) { G.god = on !== false; return G.god; },
      auto: function (on, style) { G.auto = on !== false; G.autoStyle = style || ''; return G.auto; },
      input: input,
      left: function () { input('left'); }, right: function () { input('right'); }, jump: function () { input('up'); }, roll: function () { input('down'); },
      // run the physics synchronously (no rendering) for `sec` seconds of game time; returns the state
      sim: function (sec, stopOnPhaseChange) {
        var n = Math.round(sec / DT), ph0 = G.phase;
        for (var i = 0; i < n; i++) {
          // sim keeps game time at scale 1, but the time effects still run out (and are counted) as they would on screen
          if (G.hitstop > 0) G.hitstop = Math.max(0, G.hitstop - DT);
          else if (G.slowmo > 0) G.slowmo = Math.max(0, G.slowmo - DT);
          physicsStep(DT);
          if (i % 2 === 0) {
            G.realDt = DT * 2;
            frameLogic(DT * 2);
            if (G.phase === 'run' && camera) {   // probe: clearance under the gantry beams (bottom at deck + 4.25)
              var cz = -camera.position.z, dk = Math.min(C.deckH(cz, 0), C.deckH(cz, 1), C.deckH(cz, 2));
              G.camClear = Math.min(G.camClear == null ? 99 : G.camClear, dk + 4.25 - camera.position.y);
            }
          }
          if (stopOnPhaseChange && G.phase !== ph0) break;
        }
        return dbg.state();
      },
      crash: function (k) { fail(k || 'crash'); }, stumble: function () { stumble({ kind: 'debug' }); },
      encore: function () { if (!G.open) open({}); G.dbgEncore = true; try { ui.hide(); startEncore(); } finally { G.dbgEncore = false; } return dbg.state(); },
      encoreIntro: onEncore, encoreGo: startEncore, encoreInfo: encoreInfo,
      winNow: function () { dbg.teleport(endD() - 2); },
      retry: retry, finish: finish, replay: replay, pause: pause, resume: resume, go: onGo,
      bridgeOpen: function () { return !!(window.EclipseS25Chase && window.EclipseS25Chase.bridgeOpen()); },
      ui: function () { return ui; }, world: function () { return world; }, render: function () { if (renderer) renderer.render(scene, camera); }
    };
    // frame logic without the renderer (used by sim): actor states, crash/win timers, scout
    function frameLogic(dt) { frame(dt); }
    window.__chase = dbg;

    return { open: open, close: close, isOpen: function () { return G.open; }, debug: dbg };
  }

  window.BCCore = { create: create, LANES: LANES, PHYSICS: PH, GAP: GAP, CAM: CAM, stepBody: stepBody, newBody: newBody };
})();
