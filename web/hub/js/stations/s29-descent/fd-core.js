/* The Frozen Descent · CORE (window.FDCore), forked from the Rooftop Pursuit's CORE. The sled: lanes, hops, ducking, snow
   ramps that throw it into the air (tricks), sheet ice, gusts of wind, cliff edges, the avalanche of the last leg.
   State machine, fixed-step physics, collisions, courier & gap, camera rig, input,
   legs & checkpoints, completion. Uses FDWorld / FDActors / FDUI / FDAudio when they exist, else small fallbacks of its own.
   Created by the loader (s29-frozen-descent.js): FDCore.create(shared) → { open(opts), close(), isOpen() }.
   Debug hook: window.__descent (see bottom). Plain ES2017, no modules. */
(function () {
  'use strict';

  var LANES = [-2.2, 0, 2.2];
  var DT = 1 / 120;
  // the rider sits on the sled (1.15 m), ducks flat on it (0.62 m); the sled is a little wider and longer than a runner
  var PH = {
    G: 30, JUMP_V: 9.0, DROP_V: -22, LANE_T: 0.19, LANE_T_ICE: 0.34, ICE_BACK: 2.6, ROLL_T: 0.7, BUFFER: 0.15, COYOTE: 0.1,
    STEP_UP: 0.35, HW: 0.4, HD: 0.45, H: 1.15, H_ROLL: 0.62, KICK_V: 11, SPIN_T: 0.42, FLIP_T: 0.5
  };
  // the last leg: the avalanche behind (metres). It creeps closer, a stumble lets it gain, coins and clean tricks win room.
  // (12-12 audit) CLOSE 0.68 → 0.5: at 0.68 a flawless leg ended 6–9 m ahead, so one stumble anywhere in the last leg buried
  // her at the very end and "Outrun the White" (never within 10 m) could not be won; now one stumble costs, two bury
  var AVAL = { START: 26, CLOSE: 0.5, COIN: 0.2, STUMBLE: 9, TRICK: 1.5, MAX: 40, SAFE: 10, REVEAL: 2.2 };
  var EASY = 0.88;   // the gentler pace offered after three failed tries of one leg (speed factor)
  var GAP = { START: 15, MIN: 8, ESCAPE: 32, STUMBLE: 7, COIN: 0.08, CLOSE: 0.1, WINDOW: 4 };
  var CAM = { up: 3.0, back: 6.6, backWide: 1.12, ahead: 12, lookUp: 0.5, fovTall: 62, fovWide: 56, fovKick: 9, ceil: 5.4 };
  var SPEED_MIN = 12, SPEED_MAX = 20.5;
  // pass 2 · game feel (JUICE_SPEC.md). Score = metres + coins × 10 × stride + bonuses.
  var JUICE = {
    STRIDE: [0, 10, 25, 45, 70],          // chain needed for x1…x5
    PTS: { coin: 10, near: 25, perfect: 50, line: 100, spark: 500, cleanLeg: 250, catch: 1000, trick: 150,
      dodge: 40, bump: 250, duel: 750, duelClean: 500, fork: 200 },
    NEAR_SIDE: 0.35, NEAR_LOW: 0.25,      // metres to spare
    NEAR_ROLL_T: 0.2,                     // the rolling box always leaves 0.2 m under a hanging thing, so "by a hair" for a roll
                                          // means the roll had ≤ 0.2 s left as he came out from under it
    PERFECT: 0.22,                        // the jump/roll came within the last 0.22 s before the hit
    LINE_MIN: 5, MILESTONE: 100, TOWER_AT: 0.8, SWIFT: 170,
    REACH: 0.25,                          // gap ≤ 25 % of the escape distance
    HITSTOP: 0.075, SLOWMO_T: 0.25, SLOWMO_K: 0.35, NEAR_CHAIN: 3, NEAR_CHAIN_WINDOW: 6,
    BANNER_AFTER_CLEAR: 2.4
  };
  var FEATS = [
    { id: 'first_bell', title: 'First Bell', desc: 'Find a lost sled-bell.' },
    { id: 'all_bells', title: 'Three Bells', desc: 'Find all three lost sled-bells.' },
    { id: 'clean_leg', title: 'Fresh Snow', desc: 'Clear a leg without a stumble.' },
    { id: 'full_line', title: 'Full Purse', desc: 'Take every coin of a line.' },
    { id: 'airborne', title: 'First Air', desc: 'Land a trick clean.' },
    { id: 'double', title: 'Twice Round', desc: 'Land two tricks in one jump.' },
    { id: 'showman', title: 'Showman', desc: 'Land eight clean tricks in one descent.' },
    { id: 'near_10', title: 'Hair’s Breadth', desc: 'Ten close calls in one descent.' },
    { id: 'x5', title: 'In Full Flow', desc: 'Reach flow ×5.' },
    { id: 'outrun', title: 'Outrun the White', desc: 'Never let the avalanche come within 10 m.' },
    { id: 'flawless', title: 'Untouched', desc: 'Catch the courier on the first try, without a stumble.' },
    { id: 'swift', title: 'Swift as the Wind', desc: 'Win the bell in under 2:50.' },
    { id: 'true_north', title: 'True North', desc: 'Take the branch toward Polaris at every fork in the whiteout.' },
    { id: 'shoulder', title: 'Shoulder to Shoulder', desc: 'Win the duel without being shoved.' }
  ];
  // (15-12) the duel with the courier, side by side (the last stretch of the last leg). Seconds and metres.
  //   approach: he drops back alongside; ride: he keeps to the lane next to hers; tell (0.8 s): he leans in, spray, a scrape;
  //   lunge: he swerves into her lane (a hit if she is still there on the snow); wobble: after a miss, the window for her
  //   bump (a swipe toward him); recover: back to his lane. Three bumps and his bell flies off. A shove costs ground to the
  //   avalanche like a stumble; it never ends the run by itself.
  var DUEL = { APPROACH: 2.0, TELL: 0.8, LUNGE: 0.24, WOBBLE: 1.0, RECOVER: 0.55, WAIT0: 1.1, WAIT: [1.2, 1.9], FOLLOW: 0.4,
    REACH: 1.55, HIT_X: 1.1, HOP_Y: 0.25, BUMPS: 3, SHOVE_AVAL: 6, BUMP_AVAL: 2, CREEP: 0.3, SLOT_AHEAD: 2.0, OFF: 0.35, BELL_T: 0.6 };
  // (15-12) phase 2, Polaris in the blizzard: before each fork the clouds open (LEAD s before it) for GLIMPSE[k] s; a right
  // branch gives room (RIGHT m), a wrong one is rough (ROUGH × speed until the ridges end) and the snow gains (WRONG m, never
  // below FLOOR by it alone). Easy mode and each wrong fork in a row lengthen the next glimpse (the hint ladder).
  // (15-12 review, the Operator: easy and well explained beats hard and vague) longer glimpses, the pointer line always drawn,
  // a paused lesson at the first fork, and a gold star kept over the right way once the clouds close
  var FORK = { LEAD: 3.2, GLIMPSE: [2.4, 2.2, 2.1, 2.0, 1.9, 1.8], EASY: 0.8, LADDER: 0.4, LADDER_MAX: 0.8, RIGHT: 3, WRONG: 5, FLOOR: 6,
    ROUGH: 0.8, GUIDE_AT: 1, LESSON_OPEN: 3.0 };
  // spoken lines (sparse, one line each): [leg, metres into the leg or a named mark of the course, speaker, line, once?]
  // (15-12) four legs; 'once' = only the first time in a descent (not on a retry)
  var LINES = [
    [0, 4, 'Hermes', 'The old sled still runs. Go!', true],
    [0, 'ramp', 'Hermes', 'A ramp! In the air, swipe to spin. Land straight.'],
    [1, 6, 'Aurelia', 'Mind the icicles. Watch their shadows.'],
    [1, 'bridge', 'Aurelia', 'Keep to the middle stones. This bridge is older than all of us.'],
    [1, 'wind', 'Hermes', 'Wind off the chasm. Watch where the snow blows.'],
    [2, 30, 'Hermes', 'Don’t look back. Ride!'],
    [3, 'fork', 'Aurelia', 'Find the Plough. Follow its two pointer stars to Polaris, and ride toward it.', true],
    [3, 'duel', 'Hermes', 'When he leans, slip away. When he wobbles, bump him. Three bumps and that bell comes home.']
  ];

  function reducedMotion() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function damp(k, dt) { return 1 - Math.exp(-k * dt); }
  function laneOf(x) { return x < -1.1 ? 0 : x > 1.1 ? 2 : 1; }
  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  // scratch objects for FDCourse.surface(D, lane, out): the loop asks it thousands of times a second (no garbage)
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
      (leg.ramps || []).forEach(function (rp) {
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
      var xa = o.x != null ? o.x - o.width / 2 : LANES[o.lanes[0]] - o.width / 2, xb = o.x != null ? o.x + o.width / 2 : LANES[o.lanes[o.lanes.length - 1]] + o.width / 2;
      var m = new T.Mesh(new T.BoxGeometry(xb - xa, o.y1 - o.y0, o.depth), o.kind === 'barrel' ? mBarrel : o.cls === 'low' ? mLow : o.cls === 'high' ? mHigh : mFull);
      var ob = { id: o.id, kind: o.kind, lane: o.lane, x0: xa, x1: xb, y0: o.y0, y1: o.y1, z0: -(o.D + o.depth), z1: -o.D,
        moving: o.moving, speed: o.speed, mesh: m, D: o.D, leg: o.leg, duel: o.duel, slot: o.slot, fork: o.fork, hk: o.hk, hidden: !!o.duel || o.fork != null,
        update: function (dt) { ob.z0 += o.speed * dt; ob.z1 += o.speed * dt; m.position.z = (ob.z0 + ob.z1) / 2; m.rotation.x += dt * o.speed * 2; },
        reset: function () { ob.z0 = -(o.D + o.depth); ob.z1 = -o.D; m.position.z = (ob.z0 + ob.z1) / 2; if (ob.duel || ob.fork != null) { ob.hidden = true; m.visible = false; } } };
      m.position.set((xa + xb) / 2, (o.y0 + o.y1) / 2, (ob.z0 + ob.z1) / 2);
      m.visible = !ob.hidden;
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
    el.className = 'fd-ui fd-ui-fallback';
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
      call({ start: 'onStart', howtoDone: 'onHowtoDone', resume: 'onResume', retry: 'onRetry', quit: 'onQuit', finish: 'onFinish', replay: 'onReplay' }[a]);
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
        title: '<h2>The Rooftop Pursuit</h2><p>Catch the hooded scout before the clock tower.</p>' + btn('start', 'Tap to start'),
        howto: '<h2>How to play</h2><p>Swipe left/right: lane. Up: jump. Down: roll.</p>' + btn('howtoDone', 'I’m ready'),
        pause: '<h2>Paused</h2>' + btn('resume', 'Run on') + btn('quit', 'Leave'),
        fail: '<h2>' + ({ crash: 'Hermes goes down', fall: 'A missed jump', escaped: 'The scout got away', lost: 'The scout got away' }[d.kind] || 'Again') + '</h2>' + btn('retry', 'Run this leg again') + btn('quit', 'Leave'),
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
    return { D: D, x: 0, lane: 1, prevLane: 1, xFrom: 0, laneT: PH.LANE_T, laneDur: PH.LANE_T, ice: false, y: h, vy: 0, onGround: true, coyote: 0,
      rollT: 0, rollOnLand: false, bufJump: 0, speed: SPEED_MIN, dead: null, lastSurf: 'roof',
      kicked: false, trickT: 0, trickKind: '', trickDir: 0, trickDur: 0, tricks: 0, tricksDone: 0 };
  }
  function cloneBody(p) {
    return { D: p.D, x: p.x, lane: p.lane, prevLane: p.prevLane, xFrom: p.xFrom, laneT: p.laneT, laneDur: p.laneDur, ice: p.ice, y: p.y, vy: p.vy,
      onGround: p.onGround, coyote: p.coyote, rollT: p.rollT, rollOnLand: p.rollOnLand, bufJump: p.bufJump, speed: p.speed,
      dead: null, lastSurf: p.lastSurf, kicked: p.kicked, trickT: p.trickT, trickKind: p.trickKind, trickDir: p.trickDir,
      trickDur: p.trickDur, tricks: p.tricks, tricksDone: p.tricksDone };
  }
  function doJump(p, ev) {
    p.vy = PH.JUMP_V; p.onGround = false; p.coyote = 0; p.rollT = 0; p.bufJump = 0; p.rollOnLand = false;
    if (ev) ev.push({ type: 'jump' });
  }
  // a = 'left' | 'right' | 'up' | 'down'
  // a lane change: on sheet ice it is slower and slides a little past the lane (C = FDCourse)
  function startLane(p, to, C) {
    p.prevLane = p.lane; p.lane = to; p.xFrom = p.x; p.laneT = 0;
    p.ice = !!(C && C.iceAt && C.iceAt(p.D, to));
    p.laneDur = p.ice ? PH.LANE_T_ICE : PH.LANE_T;
  }
  function applyAction(p, a, ev, C) {
    // in the air off a snow ramp, the swipes are tricks: left/right spin, up flips (one at a time; down still drops)
    if (p.kicked && !p.onGround && (a === 'left' || a === 'right' || a === 'up')) {
      if (p.trickT > 0) return false;
      p.trickKind = a === 'up' ? 'flip' : 'spin';
      p.trickDir = a === 'left' ? -1 : 1;
      p.trickDur = p.trickT = a === 'up' ? PH.FLIP_T : PH.SPIN_T;
      p.tricks += 1;
      if (ev) ev.push({ type: 'trick', kind: p.trickKind, dir: p.trickDir, n: p.tricks });
      return true;
    }
    if (a === 'left' || a === 'right') {
      var to = p.lane + (a === 'left' ? -1 : 1);
      if (to < 0 || to > 2) { if (ev) ev.push({ type: 'edge' }); return false; }
      startLane(p, to, C);
      if (ev) ev.push({ type: 'lane', dir: a, ice: p.ice });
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
    var ld = p.laneDur || PH.LANE_T;
    if (p.laneT < ld) {
      p.laneT = Math.min(ld, p.laneT + dt);
      var u = p.laneT / ld;
      if (p.ice) { var q = u - 1, c1 = PH.ICE_BACK; u = 1 + (c1 + 1) * q * q * q + c1 * q * q; }   // slides past, settles back
      else u = u * u * (3 - 2 * u);
      p.x = p.xFrom + (LANES[p.lane] - p.xFrom) * u;
    }
    if (p.trickT > 0) { p.trickT -= dt; if (p.trickT <= 0) { p.trickT = 0; p.tricksDone += 1; if (ev) ev.push({ type: 'trickDone', kind: p.trickKind, n: p.tricksDone }); } }
    // a gust of wind crossed in this step pushes the sled one lane (nothing happens at the edge it pushes toward)
    var gl = env.gusts;
    if (gl) for (var gi = 0; gi < gl.length; gi++) {
      var gD = gl[gi].D;
      if (gD > p.D && gD <= p.D + p.speed * dt) {
        var gto = p.lane + gl[gi].dir;
        if (gto >= 0 && gto <= 2) { startLane(p, gto, C); p.laneDur = PH.LANE_T * 1.6; if (ev) ev.push({ type: 'gust', dir: gl[gi].dir, id: gl[gi].id }); }
      }
    }
    if (p.rollT > 0) { p.rollT -= dt; if (p.rollT <= 0) { p.rollT = 0; if (ev) ev.push({ type: 'rollEnd' }); } }

    var Dn = p.D + p.speed * dt;
    var li = laneOf(p.x);
    var sf = C.surface(Dn, li, SF_A);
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
    // off the lip of a snow ramp: thrown into the air, tricks allowed until the landing
    if (p.lastSurf === 'kicker' && sf.kind !== 'kicker' && (sf.h == null || sf.h < p.y)) {
      if (p.onGround) { p.onGround = false; p.coyote = 0; p.vy = PH.KICK_V; p.bufJump = 0; if (ev) ev.push({ type: 'kick' }); }
      p.kicked = true; p.tricks = 0; p.tricksDone = 0; p.trickT = 0; p.rollT = 0;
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
          if (p.kicked) {
            p.kicked = false;
            if (p.trickT > 0 && !env.god) {   // came down mid-trick: thrown off balance (a stumble)
              p.trickT = 0; p.tricksDone = 0;
              if (!ev) { p.dead = 'stumble'; return; }
              ev.push({ type: 'stumble', kind: 'trick', ob: null });
            } else if (p.tricksDone > 0 && ev) ev.push({ type: 'clean', n: p.tricksDone });
            p.trickT = 0;
          }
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

    if (env.god) return;
    var hgt = p.rollT > 0 ? PH.H_ROLL : PH.H;
    var xa = p.x - PH.HW, xb = p.x + PH.HW, ya = p.y, yb = p.y + hgt, Da = p.D - PH.HD, Db = p.D + PH.HD;
    var boxes = env.boxes(p);
    for (var i = 0; i < boxes.length; i++) {
      var o = boxes[i], hk = o.hk || o.id, hv = env.hit[hk], again = false;
      if (hv === true) continue;
      if (hv) {   // a side bump: no second hit while he bounces back out, armed again once clear of it or steered back into it
        if (((xa < o.xb && xb > o.xa) || hv.lane != null && o.hk && p.laneT < (p.laneDur || PH.LANE_T)) && p.lane === hv.lane) continue;
        delete env.hit[hk]; again = true;
      }
      if (!(xa < o.xb && xb > o.xa && ya < o.yb && yb > o.ya && Da < o.Db && Db > o.Da)) continue;
      // coming down onto the top of a low box (feet above it a step ago): a hop off it, not a stumble
      if (o.cls === 'low' && py >= o.yb - 0.05 && p.vy <= 0) {
        env.hit[hk] = true;
        p.y = o.yb; p.vy = 4.5; p.onGround = false; p.coyote = 0;
        if (ev) ev.push({ type: 'hop', ob: o });
        continue;
      }
      env.hit[hk] = true;
      var prevD = (pD - PH.HD) < o.Db + (o.vD || 0) && (pD + PH.HD) > o.Da + (o.vD || 0);
      var prevX = (px - PH.HW) < o.xb && (px + PH.HW) > o.xa;
      var kind;
      if (!prevD) {
        kind = (o.cls === 'low' && (p.y > o.yb - 0.3 || (o.ref && o.ref.fork != null))) ? 'clip' : 'front';   // (15-12) a drift on a fork's long way: a stumble, never a crash
        if (kind === 'front' && o.kind === 'ridge') kind = 'side';   // (15-12) the nose of a fork's ridge: a side bump, not a crash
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
        env.hit[hk] = { lane: back };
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
  function create(shared) {
    var T = window.THREE;
    var C = window.FDCourse;
    var NL = C.legs.length, NB = C.sparkList().length;   // (15-12) four legs, three bells: every per-leg / per-bell list is sized here
    function fill(n, v) { var a = []; for (var i = 0; i < n; i++) a.push(v); return a; }
    var FK = C.forks || [];
    var G = {
      open: false, phase: 'closed', fromQR: false, onDone: null, gl: false,
      p: null, leg: 0, t: 0, runTime: 0, gap: GAP.START, stumbleTimes: [], slowT: 0, shake: 0,
      coins: 0, coinsAt: fill(NL, 0), sparks: fill(NB, false), sparksAt: [], taken: {}, hit: {}, awake: {},
      aval: null, avalMin: 99, avalAt: [], easy: false, legFails: fill(NL, 0), revealT: 0, said: {}, saidOnce: {}, gustWarned: {}, tricksClean: 0,
      duel: null, duelWon: false, cp: null, fk: { res: {}, wrongRow: 0, g: null, rough: 0 }, bellFly: null,
      tries: 1, totals: { stumbles: 0, crashes: 0 }, combo: 0, comboT: 0, lastFail: null, failT: 0, winT: 0,
      god: false, auto: false, muted: false, pushed: false, stats: null, howtoSeen: false, paused: false,
      inputQ: [], events: [], counts: {}, fps: 0, dprCap: 2, lowPower: false, hermesState: '', scoutState: '', stepT: 0, footT: 0
    };
    var overlay, canvas, renderer, scene, camera, world, hermes, scout, ui, audio, sparkMeshes = [];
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
    // core event names → FDAudio names
    var SFX = { lane: 'laneWhoosh', taunt: 'scoutTaunt', legUp: 'legClear', win: 'winFanfare', fall: 'crash', barrel: 'barrelRoll', bell: 'spark' };
    function sfx(name, opts) { try { return audio.play(SFX[name] || name, opts || {}); } catch (e) { return null; } }
    var barrelSnd = {};
    function stopBarrels(only) { Object.keys(barrelSnd).forEach(function (id) { if (only && id !== only) return; try { if (barrelSnd[id] && barrelSnd[id].stop) barrelSnd[id].stop(); } catch (e) {} delete barrelSnd[id]; }); }
    function quiet() { stopBarrels(); try { audio.music('stop'); audio.wind(0); audio.footstep(0); if (has(audio, 'cancel')) audio.cancel('avalanche'); } catch (e) {} G.footV = 0; G.windV = 0; G.rumble = 0; }

    // ---------------------------------------------------------------- build (once)
    function build() {
      if (overlay) return;
      var forced = null;   // testers: ?fdlow=1 / ?fdlow=0, or window.FD_LOWPOWER = true/false before the first open
      try { var qm = /[?&]fdlow=([01])/.exec(location.search); if (qm) forced = qm[1] === '1'; } catch (e) {}
      if (typeof window.FD_LOWPOWER === 'boolean') forced = window.FD_LOWPOWER;
      G.lowPower = forced != null ? forced : (navigator.hardwareConcurrency || 4) <= 4 || ((navigator.deviceMemory || 8) <= 3);
      G.dprCap = G.lowPower ? 1.5 : 2;
      overlay = document.createElement('div');
      overlay.id = 's29-descent-overlay';
      overlay.className = 'fd-root';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', 'The Frozen Descent');
      overlay.hidden = true;
      overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#03070f;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;';
      canvas = document.createElement('canvas');
      canvas.className = 'fd-canvas';
      canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;';
      overlay.appendChild(canvas);
      document.body.appendChild(overlay);

      // ask for WebGL first: without it three.js would log an error before throwing (the title card explains instead)
      var hasGL = false;
      try { var tc = document.createElement('canvas'); hasGL = !!(tc.getContext('webgl2') || tc.getContext('webgl')); } catch (e) { hasGL = false; }
      if (T && hasGL) {
        try {
          renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !G.lowPower, powerPreference: 'high-performance', alpha: false });
          if (window.FDWorld && window.FDWorld.configureRenderer) window.FDWorld.configureRenderer(T, renderer, G.lowPower);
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
        try { world = window.FDWorld ? window.FDWorld.create(T, scene, wopts) : null; mods.world = world ? 'real' : 'fallback'; }
        catch (e) { console.warn('[FDCore] FDWorld failed, fallback', e); world = null; mods.world = 'fallback(error)'; }
        if (!world) world = fallbackWorld(T, scene, wopts);
        var onHermesEvent = function (name) {
          if (name === 'step' && G.phase === 'run') sfx('step');
          else if (name === 'grab') { try { ui.flash('catch'); world.burst('win', { x: G.p.x, y: G.p.y + 1.6, z: -G.p.D - 0.5 }); } catch (e) {} }
        };
        var shadows = !G.lowPower && !!(renderer.shadowMap && renderer.shadowMap.enabled);
        try { hermes = window.FDActors ? window.FDActors.hermes(T, { lowPower: G.lowPower, castShadow: shadows, onEvent: onHermesEvent }) : null; scout = window.FDActors ? window.FDActors.scout(T, { lowPower: G.lowPower, castShadow: shadows, carry: 'hand' }) : null; mods.actors = hermes ? 'real' : 'fallback'; }
        catch (e) { console.warn('[FDCore] FDActors failed, fallback', e); hermes = scout = null; mods.actors = 'fallback(error)'; }
        if (!hermes) hermes = fallbackActor(T, 'hermes');
        if (!scout) scout = fallbackActor(T, 'scout');
        scene.add(hermes.group);
        scene.add(scout.group);
        // the world turns shadows on when not lowPower: every opaque actor mesh casts (the soft blob under the feet does not)
        if (shadows) [hermes.group, scout.group].forEach(function (g) {
          g.traverse(function (m) { if (m.isMesh && m.material && !m.material.transparent) m.castShadow = true; });
        });
        if (!world.sparks) buildSparks();
        // compile every program now so the first run frame does not hitch
        try { renderer.compile(scene, camera); } catch (e) { console.warn('[FDCore] compile', e); }
      }
      var handlers = {
        onStart: onStart, onHowto: function () { if (G.phase !== 'paused') G.howtoSeen = true; ui.show('howto', { back: G.phase === 'paused' ? 'pause' : 'title' }); },
        onRetrySync: function () { if (G.phase === 'end' && G.fromQR && !G.pushed) pushCloud(); },
        onHowtoDone: onHowtoDone, onLessonDone: onLessonDone, onGo: onGo, onPause: pause, onResume: resume, onRetry: retry, onQuit: close,
        onFinish: finish, onReplay: replay, onMute: function (m) { G.muted = !!m; }, onInput: function (d) { input(d); },
        onEasy: function () { G.easy = true; log('easy'); },
        sound: function (n, o) { sfx(n, o); }
      };
      try { ui = window.FDUI ? window.FDUI.create(overlay, handlers) : null; mods.ui = ui ? 'real' : 'fallback'; }
      catch (e) { console.warn('[FDCore] FDUI failed, fallback', e); ui = null; mods.ui = 'fallback(error)'; }
      if (!ui) ui = fallbackUI(overlay, handlers);
      try { audio = window.FDAudio ? window.FDAudio.create({ isMuted: isMuted, samples: false }) : null; mods.audio = audio ? 'real' : 'silent'; }
      catch (e) { console.warn('[FDCore] FDAudio failed, silent', e); audio = null; mods.audio = 'silent(error)'; }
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
      try { if (window.FDUI && typeof window.FDUI.loadMuted === 'function') { var mm = window.FDUI.loadMuted(); if (mm != null) G.muted = !!mm; } } catch (e) {}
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
      // the run swallows drags (no page scroll / pull-to-refresh), but a scrollable card (.fd-scroll, UI) keeps its own
      overlay.addEventListener('touchmove', function (e) {
        if (!G.open) return;
        var t = e.target;
        if (t && t.closest && (t.closest('.fd-scroll') || t.closest('.fd-ui-fallback .fb-card'))) return;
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
    function boxOf(o, out) {
      var za = Math.min(o.z0, o.z1), zb = Math.max(o.z0, o.z1);
      var K = C.KINDS[o.kind] || {}, b = out || {};
      b.id = o.id; b.Da = -zb; b.Db = -za; b.xa = Math.min(o.x0, o.x1); b.xb = Math.max(o.x0, o.x1); b.ya = o.y0; b.yb = o.y1;
      b.cls = K.cls || 'full'; b.kind = o.kind; b.moving = !!o.moving; b.speed = o.speed || (o.moving ? 4 : 0); b.ref = o;
      b.hk = o.hk || o.id;   // (15-12) the pieces of one ridge share one bump
      b.vD = (b.moving && G.awake[o.id]) ? b.speed * DT : 0;
      return b;
    }
    var boxPool = {}, liveList = [];
    function liveBoxes(p) {
      var obs = world.obstacles || [];
      liveList.length = 0;
      for (var i = 0; i < obs.length; i++) {
        var o = obs[i];
        if (o.hidden) continue;   // (15-12) a duel or fork drift not slid in yet
        var oa = -Math.max(o.z0, o.z1), ob2 = -Math.min(o.z0, o.z1);
        if (ob2 < p.D - 6 || oa > p.D + 8) continue;
        liveList.push(boxOf(o, boxPool[o.id] || (boxPool[o.id] = {})));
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
          if (near - G.p.D < C.BARREL_WAKE && near > G.p.D) { G.awake[o.id] = true; log('barrelWake', o.id); barrelSnd[o.id] = sfx('barrel', { dur: clamp((near - G.p.D) / Math.max(1, G.p.speed + (o.speed || 4)), 0.3, 3) }); }
          else continue;
        }
        if (near < G.p.D - 8 && barrelSnd[o.id]) stopBarrels(o.id);
        if (near < G.p.D - 30) continue;
        if (typeof o.update === 'function') o.update(dt);
      }
    }

    // ---------------------------------------------------------------- speed, legs, gap
    function legSpeed(D) {
      var i = C.legAt(D), leg = C.legs[i], s = C.legStart(i);
      return lerp(leg.speed[0], leg.speed[1], clamp((D - s) / leg.length, 0, 1));
    }
    function restartD(i) { return i === 0 ? 0 : C.legStart(i) - 12; }
    function gapFrac() { return clamp((G.gap - GAP.MIN) / (GAP.ESCAPE - GAP.MIN), 0, 1); }
    function endD() { return C.total + 6; }

    function hud(extra) {
      var p = G.p, i = G.leg, s = C.legStart(i);
      var recent = G.stumbleTimes.length ? clamp(1 - (G.t - G.stumbleTimes[G.stumbleTimes.length - 1]) / GAP.WINDOW, 0, 1) : 0;
      var d = { gap: gapFrac(), stumble: recent, leg: i + 1, legs: C.legs.length, legProgress: clamp((p.D - s) / C.legs[i].length, 0, 1),
        sparks: G.sparks.slice(), coins: G.coins, muted: isMuted(), aval: G.aval == null ? null : clamp(1 - G.aval / AVAL.START, 0, 1) };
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
      try { var b = ui && ui.el && ui.el.querySelector('.fd-banner'); if (b) b.classList.remove('is-on'); } catch (e) {}
    }
    function legBanner(i) {
      clearBanner();
      try { ui.show('legIntro', { leg: i + 1, legName: C.legs[i].name, legs: C.legs.length }); } catch (e) {}
    }

    // ================================================================ game feel (pass 2): score, stride, feats, pops
    var coinInfo = {}, legCoinTotal = fill(NL, 0), runLeg = {};
    C.coinList().forEach(function (c) { coinInfo[c.id] = c; legCoinTotal[c.leg] = (legCoinTotal[c.leg] || 0) + 1; runLeg[c.run] = c.leg; });
    var J = null;   // per-session juice state (resetJuice)
    function resetJuice() {
      J = {
        pts: 0, ptsAt: fill(NL, 0), metres: 0, chain: 0, stride: 1, strideMax: 1, tricks: 0, airMax: 0,
        near: 0, perfect: 0, lines: 0, milestones: 0, mileNext: JUICE.MILESTONE, towerNear: false,
        reachLeg: {}, heart: false, legSt: fill(NL, 0), legCoins: fill(NL, 0), legSparks: fill(NL, false), stars: fill(NL, null),
        runTaken: {}, track: {}, nearTimes: [], perfPend: null, featsNew: [], feats: loadFeats(), musK: -1,
        bannerAt: 0, bannerLeg: -1, newBest: false, best: loadBest(), markDone: {}, gateDone: {}
      };
    }
    function loadFeats() {
      try { if (shared.loadFeats) return shared.loadFeats(); var v = JSON.parse(localStorage.getItem('order_s29_descent_feats') || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
    }
    function loadBest() {
      try { if (shared.loadBest) return shared.loadBest(); return JSON.parse(localStorage.getItem('order_s29_descent_best') || 'null'); } catch (e) { return null; }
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
        popAt('Flow ×' + s, 'stride', headPos());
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
      try { if (shared.saveFeats) shared.saveFeats(J.feats); else localStorage.setItem('order_s29_descent_feats', JSON.stringify(J.feats)); } catch (e) {}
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
      log('perfect');
    }
    // near-misses: watch each obstacle while Hermes overlaps it in depth; judge it once he is past it
    function nearScan(p) {
      var boxes = liveBoxes(p), hgt = p.rollT > 0 ? PH.H_ROLL : PH.H;
      var xa = p.x - PH.HW, xb = p.x + PH.HW, Da = p.D - PH.HD, Db = p.D + PH.HD;
      for (var i = 0; i < boxes.length; i++) {
        var o = boxes[i], tr = J.track[o.id];
        if (o.kind === 'ridge' || (tr && tr.done)) continue;   // (15-12) riding beside a fork's ridge is no close call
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
          if (G.hit[o.hk || o.id]) continue;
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
      if (!J.towerNear && G.leg === last && !G.duel && !(C.duel && p.D >= C.duel.D0) && (p.D - C.legStart(last)) / C.legs[last].length >= JUICE.TOWER_AT) {
        J.towerNear = true; jcount('tower');
        sfx('milestone');
        popAt('The hut is in sight', 'milestone', null, { edge: 'top', big: true });
      }
      var reachAt = GAP.ESCAPE * JUICE.REACH + 0.05;
      if (G.gap <= reachAt) {
        if (!J.reachLeg[G.leg]) {
          J.reachLeg[G.leg] = true; jcount('reach');
          sfx('reach');
          popAt('Within reach!', 'reach', { x: sc.x, y: sc.y + 2.1, z: -sc.D });
          scoutGesture('nervous'); sc.stT = 0.8; sc.lookT = 4;
        }
        if (!J.heart) { J.heart = true; try { audio.music('heartbeat', true); } catch (e) {} }
      } else if (J.heart && G.gap > reachAt + 1.5) { J.heart = false; try { audio.music('heartbeat', false); } catch (e) {} }
      var k = clamp(0.15 + 0.55 * (p.D / C.total) + 0.3 * (G.aval != null ? clamp(1 - G.aval / AVAL.START, 0, 1) : 1 - gapFrac()), 0, 1);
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
      var cp = G.cp && G.cp.leg === i ? G.cp : null;   // (15-12) the duel has its own checkpoint (the forks are not run again)
      var D = cp ? cp.D : restartD(i);
      clearBanner();
      G.leg = i;
      G.p = newBody(D, C);
      G.p.speed = legSpeed(D);
      stopBarrels();
      G.gap = GAP.START; G.stumbleTimes = []; G.slowT = 0; G.shake = 0; G.combo = 0; G.inputQ = [];
      G.coins = cp ? cp.coins : G.coinsAt[i] || 0;
      G.sparks = cp ? cp.sparks.slice() : G.sparksAt[i] ? G.sparksAt[i].slice() : fill(NB, false);
      G.aval = cp ? Math.max(cp.aval, 16) : C.legs[i].aval ? AVAL.START : null;
      duelReset();
      if (!cp) { G.fk.res = {}; G.fk.shown = {}; G.fk.rough = 0; }
      skyOff();
      G.avalMin = G.avalAt[i] != null ? G.avalAt[i] : 99;
      G.revealT = 0; G.said = {}; G.gustWarned = {}; G.tricksClean = J ? J.tricks : 0;
      // coins, sparks, barrels of this leg and after come back (by leg, like world.resetLeg: the last coins of the leg
      // before stay taken, they are already counted in the checkpoint)
      Object.keys(G.taken).forEach(function (id) { var ci = coinInfo[id]; if (ci ? ci.leg >= i : G.taken[id] >= D - 0.5) delete G.taken[id]; });
      if (!J) resetJuice();
      J.pts = cp ? cp.pts : J.ptsAt[i] || 0;
      J.metres = cp ? Math.floor(cp.D) : i === 0 ? 0 : C.legStart(i);
      breakChain();
      for (var li = i; li < C.legs.length; li++) { J.legSt[li] = 0; J.legCoins[li] = 0; J.legSparks[li] = !!G.sparks[li]; J.stars[li] = null; }
      Object.keys(J.runTaken).forEach(function (r) { if (runLeg[r] >= i) delete J.runTaken[r]; });
      J.track = {}; J.nearTimes = []; J.perfPend = null; J.bannerAt = 0; J.reached = {};
      // marks and gates behind the restart point count as passed (a jump to a later leg does not shower them all)
      (world && world.marks || []).forEach(function (m, q) { if (m.D < D) J.markDone[q] = true; });
      (world && world.gates || []).forEach(function (g, q) { if (g.D < D) J.gateDone[q] = true; });
      if (J.heart) { J.heart = false; try { audio.music('heartbeat', false); } catch (e) {} }
      J.musK = -1;
      G.hitstop = 0; G.slowmo = 0; G.punch = 0; G.fovPulse = 0;
      G.hit = {};
      Object.keys(G.awake).forEach(function (id) { delete G.awake[id]; });
      try {
        if (world.resetLeg) world.resetLeg(i);
        else {
          (world.obstacles || []).forEach(function (o) { if (o.reset && -o.z1 >= D) o.reset(); });
          (world.coins || []).forEach(function (c) { if (c.reset && -c.z >= D) c.reset(); });
        }
      } catch (e) { console.warn('[FDCore] resetLeg', e); }
      sparkMeshes.forEach(function (m, k) { m.visible = !G.sparks[k]; });
      sc.D = D + G.gap; sc.lane = 1; sc.x = 0; sc.y = C.deckH(sc.D, 1); sc.vy = 0; sc.onGround = true; sc.flee = 0; sc.lookT = 3;
      cam.x = 0; cam.y = G.p.y + CAM.up; cam.z = -D + CAM.back; cam.orbit = 0;
      try { if (scout && scout.reset) scout.reset('run'); } catch (e) {}
      G.scoutState = 'run';
      if (scout && scout.group) scout.group.rotation.set(0, 0, 0);
      if (getUp && hermes && !hermes.fallback) { G.hermesState = ''; setH('getUp'); }
      else { try { if (hermes && hermes.reset) hermes.reset('idle'); } catch (e) {} G.hermesState = 'idle'; setH('idle'); }
      log('placeAtLeg', i);
    }

    function startCountdown(from) {
      G.phase = 'countdown';
      hud({ visible: true });
      try { ui.show('countdown', { from: from || 3, leg: G.leg + 1, legName: C.legs[G.leg].name, legs: C.legs.length }); } catch (e) { onGo(); }
    }
    function onStart() {
      try { if (audio.unlock) audio.unlock(); } catch (e) {}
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
      try { audio.music('start'); } catch (e) {}
      J.musK = -1;   // juiceStep sets the intensity from progress and gap
      if (G.fk.g) skyOn();   // a glimpse cut by the pause comes back
      if (J.heart) { J.heart = false; }
      log('go', G.leg);
    }
    function pause() {
      if (G.phase !== 'run' && G.phase !== 'countdown') return;
      G.phase = 'paused';
      G.slowmo = 0; G.hitstop = 0;
      try { if (has(audio, 'cancel')) audio.cancel('slowmo'); } catch (e) {}
      quiet();
      skyOff(true);
      ui.show('pause', { leg: G.leg + 1, legName: C.legs[G.leg].name });
    }
    function resume() {
      if (G.phase !== 'paused') return;
      startCountdown(3);
    }
    function retry() {
      if (G.phase !== 'fail') return;
      G.tries += 1;
      placeAtLeg(G.leg, G.lastFail === 'crash' || G.lastFail === 'wall' || G.lastFail === 'fall' || G.lastFail === 'buried');
      startCountdown(3);
    }
    function replay() {
      resetSession();
      placeAtLeg(0);
      startCountdown(3);
    }
    function resetSession() {
      G.leg = 0; G.coins = 0; G.coinsAt = fill(NL, 0); G.sparksAt = []; G.sparks = fill(NB, false); G.taken = {};
      G.legFails = fill(NL, 0); G.easy = false; G.saidOnce = {}; G.cp = null;
      G.fk = { res: {}, shown: {}, wrongRow: 0, g: null, rough: 0, glimpses: 0 }; G.avalAt = []; G.avalMin = 99; G.aval = null;
      G.tries = 1; G.totals = { stumbles: 0, crashes: 0 }; G.runTime = 0; G.pushed = false; G.stats = null; G.lastFail = null;
      if (J && J.heart) { try { audio.music('heartbeat', false); } catch (e) {} }
      resetJuice();
    }

    function fail(kind) {
      if (G.phase !== 'run' && G.phase !== 'crash') return;
      G.lastFail = kind;
      G.legFails[G.leg] = (G.legFails[G.leg] || 0) + 1;
      log('fail', kind);
      skyOff(); northOff(); duelUI(null);
      if (kind === 'buried') {   // the white wall rolls over the track (no crash tumble: the snow covers the screen)
        breakChain(); J.perfPend = null;
        G.phase = 'crash'; G.failT = 0.2; G.failKind = 'buried';
        setH('crash');
        sfx('crash');
        try { ui.flash('catch'); } catch (e) {}
        try { world.burst('crash', { x: G.p.x, y: G.p.y + 0.9, z: -G.p.D }); } catch (e) {}
        vibrate([80, 40, 120]);
        quiet();
        return;
      }
      if (kind === 'crash' || kind === 'wall' || kind === 'fall') {
        G.totals.crashes += 1;
        G.phase = 'crash';
        G.failT = 0;
        breakChain(); hitstop(); J.perfPend = null;
        G.failKind = kind === 'wall' ? 'crash' : kind;
        setH(kind === 'fall' ? 'fall' : 'crash');
        scoutGesture('taunt');
        G.lastFail = kind;
        G.shake = kind === 'fall' ? 0.3 : 0.75;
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
      if (G.aval != null) {
        // (15-12) a shove costs ground like a stumble, but never buries her by itself
        // (and a drift on the long way of a wrong fork neither: a wrong branch never ends the run by itself)
        var soft = ev.kind === 'shove' || !!(ev.ob && ev.ob.ref && ev.ob.ref.fork != null);
        // (15-12 review) on the long way of a wrong fork the snow never comes closer than the fork floor: she rejoins with room
        var onLong = !!(ev.ob && ev.ob.ref && ev.ob.ref.fork != null);
        if (soft) G.aval = Math.max(Math.min(G.aval, onLong ? FORK.FLOOR : 3), G.aval - (ev.cost != null ? ev.cost : AVAL.STUMBLE));
        else G.aval -= AVAL.STUMBLE;
        G.stumbleTimes = [];
      }
      else G.gap += GAP.STUMBLE;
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
      if (G.aval != null) {
        if (G.aval <= 0) { fail('buried'); return; }
        try { ui.toast(ev.kind === 'trick' ? 'A crooked landing! The snow gains…' : ev.kind === 'shove' ? 'Shoved! The snow gains…' : 'Stumble! The snow gains…', 1200); } catch (e) {}
        return;
      }
      if (G.stumbleTimes.length >= 2) { fail('escaped'); return; }
      if (G.gap >= GAP.ESCAPE) { fail('lost'); return; }
      try { ui.toast(ev.kind === 'trick' ? 'A crooked landing! Steady now…' : G.stumbleTimes.length === 1 ? 'Stumble! Steady now…' : '', 1200); } catch (e) {}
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
      if (G.sparks.every(Boolean)) unlockFeat('all_bells');
      // (15-12) the forks and the duel
      var fr = FK.filter(function (f) { return G.fk.res[f.id] === true; }).length;
      if (FK.length && fr === FK.length) unlockFeat('true_north');
      var dl = G.duel;
      if (G.duelWon && dl) {
        J.pts += JUICE.PTS.duel;
        if (!dl.landed) { J.pts += JUICE.PTS.duelClean; unlockFeat('shoulder'); }
      }
      if (G.tries === 1 && G.totals.stumbles === 0) unlockFeat('flawless');
      if (G.runTime < JUICE.SWIFT) unlockFeat('swift');
      if (G.avalMin >= AVAL.SAFE) unlockFeat('outrun');
      var sc0 = score(), prev = J.best;
      J.newBest = !prev || sc0 > (prev.score || 0);
      if (J.newBest) {
        J.best = { score: sc0, time: +G.runTime.toFixed(1), coins: G.coins };
        try { if (shared.saveBest) shared.saveBest(J.best); else localStorage.setItem('order_s29_descent_best', JSON.stringify(J.best)); } catch (e) {}
        jcount('newBest');
      }
      G.stats = {
        timeSec: +G.runTime.toFixed(1), coins: G.coins, sparks: G.sparks.filter(Boolean).length,
        hits: G.totals.stumbles + G.totals.crashes, stumbles: G.totals.stumbles, crashes: G.totals.crashes, tries: G.tries,
        // pass 2 (extra fields only)
        score: sc0, best: J.best ? J.best.score : sc0, newBest: J.newBest, strideMax: J.strideMax, nearMisses: J.near,
        perfects: J.perfect, fullLines: J.lines, stars: J.stars.map(function (s) { return s ? s.slice() : [false, false, false]; }),
        feats: J.feats.slice(), featsNew: J.featsNew.slice(), tricks: J.tricks, airMax: J.airMax,
        avalMin: G.avalMin >= 99 ? null : +G.avalMin.toFixed(1), easy: G.easy,
        forks: { right: fr, total: FK.length }, duel: dl ? { bumps: dl.bumps, shoved: dl.landed, dodged: dl.dodged } : null
      };
      shared.saveLocalCompletion(G.stats);
      G.winD = G.p.D; G.winV = G.p.speed;
      if (G.bellFly) sfx('win');   // the duel: the bell is still in the air (bellFlyStep plays the catch)
      else { setH('victory', { target: scout }); setS('caught'); sfx('catch'); sfx('win'); }
      duelUI(null); skyOff(); northOff();
      try { ui.flash('catch'); } catch (e) {}
      try { world.burst('win', { x: G.p.x, y: G.p.y + 1.4, z: -G.p.D - 1.2 }); } catch (e) {}
      quiet();
      vibrate([30, 50, 30, 50, 80]);
      hud({ visible: false, gap: 0 });
      log('win', G.stats);
      if (G.fromQR) pushCloud();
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
      var st = G.stats;
      ui.show('win', {
        time: st.timeSec, coins: st.coins, stumbles: st.stumbles, tries: st.tries, sparks: st.sparks,
        relic: shared.relic, sync: G.syncState || (G.fromQR ? { state: 'busy', text: 'Sending the news to your laptop…' } : null),
        finishLabel: G.fromQR ? 'Back to the Hub' : 'Claim the relic',
        score: st.score, best: st.best, newBest: st.newBest, stars: st.stars, feats: featList(), featsTotal: FEATS.length,
        retrySync: !!(G.fromQR && !G.pushed && G.syncState && G.syncState.state === 'warn')
      });
    }
    function finish() {
      if (G.phase !== 'end') return;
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
        var a = G.inputQ.shift(), pre = ((a === 'up' && !p.kicked) || a === 'down') ? cloneBody(p) : null;
        if (duelInput(a)) continue;
        applyAction(p, a, stepEvents, C);
        if (pre && !J.perfPend) perfectCheck(pre, a);
      }
      var base = legSpeed(p.D);
      if (G.slowT > 0) G.slowT = Math.max(0, G.slowT - dt);
      p.speed = base * (G.slowT > 0 ? lerp(1, 0.62, G.slowT / 0.7) : 1) * (G.easy ? EASY : 1) * (p.D < G.fk.rough ? FORK.ROUGH : 1);
      wakeBarrels(dt);
      warnGusts(p);
      env.C = C; env.god = G.god; env.hit = G.hit; env.gusts = gustList;
      stepBody(p, dt, env, stepEvents);
      handleEvents();
      if (G.phase !== 'run') return;
      if (p.dead) return;
      pickups();
      nearScan(p);
      // gap & courier (the last leg: the courier is caught by the hut, and the avalanche comes on behind)
      if (G.aval != null) {
        // (15-12) the avalanche runs over the last two legs; in the whiteout the courier is lost ahead in the snow, and he
        // drops back for the duel; the snow comes on slower in the whiteout and the duel (CREEP)
        var white = inWhiteout(p.D), duelOn = G.duel && G.duel.phase !== 'won';
        var lk = clamp((p.D - avalD0) / Math.max(1, (C.duel ? C.duel.D0 : C.total) - avalD0), 0, 1);
        var gt = white ? 44 : lerp(GAP.START, GAP.MIN - 1.5, lk);
        G.gap += (gt - G.gap) * damp(white ? 0.8 : 1.5, dt);
        var longWay = G.fk.rough && p.D < G.fk.rough && G.aval <= FORK.FLOOR;   // (15-12 review) no creep below the floor on the long way
        if (!G.god && !longWay) G.aval -= (white || duelOn ? DUEL.CREEP : AVAL.CLOSE) * dt * (G.easy ? 0.6 : 1);
        G.aval = Math.min(AVAL.MAX, G.aval);
        if (G.revealT <= 0) G.avalMin = Math.min(G.avalMin, G.aval);
        if (G.aval <= 0 && !G.god) { fail('buried'); return; }
        var rk = clamp(1 - G.aval / AVAL.START, 0, 1);
        if (Math.abs(rk - (G.rumble || 0)) > 0.08) { G.rumble = rk; }
      } else G.gap = Math.max(GAP.MIN, G.gap - GAP.CLOSE * dt);
      forkStep(p, dt);
      duelStep(p, dt);
      if (G.phase !== 'run') return;
      speak(p);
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
        if (C.legs[li].aval && G.aval == null) startAvalanche();
        G.avalAt[li] = G.aval != null ? G.avalMin : null;
        if (shown) { J.bannerAt = G.t + JUICE.BANNER_AFTER_CLEAR; J.bannerLeg = li; } else legBanner(li);
        sfx('legUp');
        log('leg', li);
      }
      juiceStep();
      if (!C.duel && p.D >= endD() - 1.6) win();
    }
    var avalD0 = (function () { for (var i = 0; i < C.legs.length; i++) if (C.legs[i].aval) return C.legStart(i); return C.total; })();
    function inWhiteout(D) {   // from the top of the whiteout to 25 m before the duel
      if (!FK.length) return false;
      var w0 = C.legStart(FK[0].leg), w1 = C.duel ? C.duel.D0 - 25 : FK[FK.length - 1].D + 40;
      return D >= w0 && D < w1;
    }
    var gustList = C.gustList();
    function warnGusts(p) {
      for (var i = 0; i < gustList.length; i++) {
        var g = gustList[i], ahead = g.D - p.D;
        if (G.gustWarned[g.id] || ahead <= 0 || ahead > p.speed * 1.35) continue;
        G.gustWarned[g.id] = true;
        jcount('gustWarn');
        sfx('gust', { dir: g.dir });
        try { if (has(ui, 'gust')) ui.gust(g.dir, 1500); } catch (e) {}
        try { if (has(world, 'gust')) world.gust(g.dir, g.D); } catch (e) {}
        log('gustWarn', g.id);
      }
    }
    function speak(p) {
      for (var i = 0; i < LINES.length; i++) {
        var L = LINES[i];
        if (L[0] !== G.leg || G.said[i]) continue;
        var at = typeof L[1] === 'string' ? C.legs[L[0]].marks && C.legs[L[0]].marks[L[1]] : L[1];
        if (at == null || p.D - C.legStart(L[0]) < at) continue;
        G.said[i] = true;
        if (L[4] && G.saidOnce[i]) continue;   // a teaching line: once a descent
        if (L[4]) G.saidOnce[i] = true;
        try { if (has(ui, 'say')) ui.say(L[3], L[2], 3400); else ui.toast(L[3], 2600); } catch (e) {}
        jcount('say');
      }
    }
    function startAvalanche() {
      G.aval = AVAL.START;
      G.revealT = AVAL.REVEAL;
      jcount('avalanche');
      sfx('avalanche', { dur: 6 });
      if (!reducedMotion()) { G.slowmo = Math.max(G.slowmo || 0, 0.9); jcount('slowmo'); }
      try { ui.toast('The mountain is coming down!', 2200); } catch (e) {}
      try { if (has(world, 'avalanche')) world.avalanche(true); } catch (e) {}
      log('avalanche');
    }
    var stepEvents = [];
    function handleEvents() {
      var p = G.p;
      for (var i = 0; i < stepEvents.length; i++) {
        var e = stepEvents[i];
        G.counts[e.type] = (G.counts[e.type] || 0) + 1;
        switch (e.type) {
          case 'jump': setH('jump'); sfx('jump'); break;
          case 'kick':
            setH('jump'); sfx('kick'); jcount('kick');
            J.airT0 = G.t;
            try { world.burst('land', { x: p.x, y: p.y, z: -p.D }); } catch (er) {}
            break;
          case 'trick':
            sfx('trick', { dir: e.dir, flip: e.kind === 'flip' }); jcount('trick');
            setH(e.kind === 'flip' ? 'flip' : 'spin', { dir: e.dir, dur: e.kind === 'flip' ? PH.FLIP_T : PH.SPIN_T });
            break;
          case 'trickDone': break;
          case 'clean': cleanLanding(e.n); break;
          case 'gust':
            jcount('gust');
            setH(e.dir < 0 ? 'laneLeft' : 'laneRight');
            try { world.burst('dust', { x: p.x, y: p.y + 0.5, z: -p.D }); } catch (er) {}
            break;
          case 'land':
            setH(p.rollT > 0 ? 'roll' : 'land'); G.hStateT = 0.12; sfx('land', { heavy: e.vy < -11 });
            try { world.burst('dust', { x: p.x, y: p.y, z: -p.D }); } catch (er) {}
            break;
          case 'roll': setH('roll'); sfx('roll'); break;
          case 'drop': setH('fall'); break;
          case 'rollEnd': if (p.onGround) setH('run'); break;
          case 'lane': setH(e.dir === 'left' ? 'laneLeft' : 'laneRight'); sfx('lane', { dir: e.dir === 'left' ? -1 : 1 }); if (e.ice) jcount('iceLane'); break;
          case 'edge': G.shake = Math.max(G.shake, 0.1); break;
          case 'hop': setH('jump'); sfx('land', { heavy: false }); try { world.burst('dust', { x: p.x, y: p.y, z: -p.D }); } catch (er) {} break;
          case 'stumble': stumble(e); break;
          case 'crash':
            if (G.god) break;
            log('hit', e.ob ? { kind: e.ob.kind, lane: e.ob.lane, D: e.ob.D } : e.kind);
            try { world.burst('chips', { x: p.x, y: p.y + 1, z: -p.D - 0.4 }); } catch (er) {}
            fail(e.kind);
            break;
        }
        if (G.phase !== 'run') break;
      }
      stepEvents.length = 0;
    }
    // a clean landing after one or more tricks: points × flow, the chain, room from the avalanche, the trick feats
    function cleanLanding(n) {
      var gain = JUICE.PTS.trick * n * J.stride;
      J.pts += gain; J.tricks += n; jcount('clean');
      if (J.airT0 && G.t - J.airT0 < 4) J.airMax = Math.max(J.airMax, +(G.t - J.airT0).toFixed(2));
      J.airT0 = 0;
      addChain(2 * n);
      if (G.aval != null) G.aval = Math.min(AVAL.MAX, G.aval + AVAL.TRICK * n);
      sfx('cleanLand', { n: n });
      popAt((n > 1 ? 'Clean ×' + n + '! ' : 'Clean landing! ') + '+' + gain, 'perfect', headPos());
      burst('perfect', { x: G.p.x, y: G.p.y + 0.4, z: -G.p.D });
      if (!reducedMotion()) { G.fovPulse = 1; jcount('fovPulse'); }
      gesture('cheer');
      unlockFeat('airborne');
      if (n >= 2) unlockFeat('double');
      if (J.tricks >= 8) unlockFeat('showman');
      log('clean', n);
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
        if (G.aval != null) G.aval = Math.min(AVAL.MAX, G.aval + AVAL.COIN);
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
        if (s.y < p.y - 1.0 || s.y > p.y + hgt + 0.7) continue;
        G.sparks[i] = true;
        if (sparkMeshes[i]) sparkMeshes[i].visible = false;
        if (world.sparks && world.sparks[i] && world.sparks[i].take) { try { world.sparks[i].take(); } catch (e) {} }
        sfx('spark');
        try { ui.flash('spark'); } catch (e) {}
        var nS = G.sparks.filter(Boolean).length;
        if (has(ui, 'pop')) popAt('A lost sled-bell! ' + nS + ' of ' + sl.length, 'spark', { x: LANES[s.lane], y: s.y + 0.4, z: -s.D }, { n: nS });
        else { try { ui.toast('A lost sled-bell! ' + nS + ' of ' + sl.length, 1500); } catch (e) {} }
        try { world.burst('spark', { x: LANES[s.lane], y: s.y, z: -s.D }); } catch (e) {}
        J.pts += JUICE.PTS.spark; J.legSparks[s.leg != null ? s.leg : i] = true; jcount('spark');
        gesture('cheer');
        slowmo();
        unlockFeat('first_bell');
        if (nS >= sl.length) unlockFeat('all_bells');
        log('spark', i);
      }
    }

    // ================================================================ (15-12) phase 2: Polaris in the blizzard
    // Before each fork the clouds open on the night sky for a moment: Polaris, the Plough whose two pointer stars lead to it,
    // and a few bright stars that are not Polaris. The branch under Polaris is the true way.
    function forkIndexAhead(D) { for (var k = 0; k < FK.length; k++) if (G.fk.res[FK[k].id] == null && FK[k].D > D - 0.5) return k; return -1; }
    function glimpseFor(k) {
      var g = FORK.GLIMPSE[Math.min(k, FORK.GLIMPSE.length - 1)];
      if (G.easy) g += FORK.EASY;
      return g + Math.min(FORK.LADDER_MAX, G.fk.wrongRow * FORK.LADDER);
    }
    function hash01(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
    // the sky of fork k, in a 1000 × 400 box (x = where it stands over the track, left to right; y down)
    function skyOf(k) {
      var f = FK[k], cx = function (br) { var s = 0; br.forEach(function (l) { s += LANES[l]; }); return 500 + (s / br.length) / 2.2 * 300; };
      var P = { x: cx(f.branches[f.right]), y: 92 + hash01(k + 1) * 40 };
      // the Plough: its two pointer stars (Dubhe nearer, Merak further) on a line through Polaris; bowl and handle beyond
      var ang = (P.x < 450 ? 35 : P.x > 550 ? 145 : (k % 2 ? 60 : 120)) + (hash01(k + 7) - 0.5) * 24, a = ang * Math.PI / 180;
      var u = { x: Math.cos(a), y: Math.sin(a) }, v = { x: -u.y, y: u.x };
      if (P.x + v.x * 120 < 60 || P.x + v.x * 120 > 940) v = { x: -v.x, y: -v.y };
      var R = 150, S = 1.05;   // (15-12 review) a bigger Plough: the shape to find first must stand out in the sky
      var local = [[0, 0], [50, 0], [56, 58], [6, 52], [2, 104], [8, 150], [30, 196]];   // Dubhe, Merak, Phecda, Megrez, Alioth, Mizar, Alkaid
      var plough = local.map(function (q) { var A = R + q[0] * S * 1.2, B = q[1] * S; return { x: P.x + u.x * A + v.x * B, y: P.y + u.y * A + v.y * B }; });
      if (plough.some(function (q) { return q.y > 380 || q.y < 16; })) {   // keep it in the sky: mirror the handle the other way
        v = { x: -v.x, y: -v.y };
        plough = local.map(function (q) { var A = R + q[0] * S * 1.2, B = q[1] * S; return { x: P.x + u.x * A + v.x * B, y: P.y + u.y * A + v.y * B }; });
      }
      var decoys = [];
      f.branches.forEach(function (br, bi) {
        if (bi === f.right) return;
        decoys.push({ x: cx(br) + (hash01(k * 3 + bi) - 0.5) * 60, y: 70 + hash01(k * 5 + bi) * 90 });
      });
      if (decoys.length < 2) decoys.push({ x: P.x < 500 ? 880 - hash01(k + 3) * 60 : 120 + hash01(k + 3) * 60, y: 60 + hash01(k + 9) * 60 });
      // decoys keep clear of the Plough
      decoys.forEach(function (d) { plough.forEach(function (q) { if (Math.abs(d.x - q.x) < 40 && Math.abs(d.y - q.y) < 40) d.y = Math.max(40, q.y - 60); }); });
      var names = f.branches.length === 3 ? ['left', 'middle', 'right'] : ['left', 'right'];
      var ways = f.branches.map(function (br, bi) { return { x: cx(br), name: names[bi] }; });
      return { k: k, polaris: P, plough: plough, decoys: decoys, guide: (G.easy || G.fk.wrongRow >= FORK.GUIDE_AT) ? 'strong' : 'faint', ways: ways, right: f.right,
        branches: f.branches.length, seed: k };
    }
    function skyOn() {
      var g = G.fk.g;
      if (!g) return;
      if (has(ui, 'sky')) { try { ui.sky(Object.assign({ ms: Math.round(g.left * 1000), reduced: reducedMotion() }, g.sky)); } catch (e) {} }
      else { try { ui.toast('The clouds open: Polaris shines ' + (g.sky.polaris.x < 430 ? 'to the left' : g.sky.polaris.x > 570 ? 'to the right' : 'straight ahead'), Math.round(g.left * 1000)); } catch (e) {} }
    }
    function skyOff(keep) {
      if (!keep) G.fk.g = null;
      try { if (has(ui, 'sky')) ui.sky(null); } catch (e) {}
    }
    function northOn(sky) { try { if (has(ui, 'north') && sky) ui.north({ x: sky.polaris.x }); } catch (e) {} }
    function northOff() { try { if (has(ui, 'north')) ui.north(null); } catch (e) {} }
    // (15-12 review) the first fork: the game waits on a card that explains the sky step by step, on this fork's own sky
    function lessonOpen() {
      var g = G.fk.g;
      G.northTaught = true;   // once per opening of the game (a retry does not teach again)
      G.phase = 'lesson';
      G.slowmo = 0; G.hitstop = 0;
      quiet();
      skyOff(true);
      try { ui.show('lesson', Object.assign({}, g.sky)); } catch (e) { onLessonDone(); }
      sfx('glimpse');
      log('lesson', g.k);
    }
    function onLessonDone() {
      if (G.phase !== 'lesson') return;
      if (G.fk.g) G.fk.g.left = Math.max(G.fk.g.left, FORK.LESSON_OPEN);   // after the countdown the sky stays open a while
      startCountdown(3);
    }
    function forkStep(p, dt) {
      if (!FK.length) return;
      var g = G.fk.g;
      if (g) { g.left -= dt; if (g.left <= 0) { var gs = g.sky, ahead = G.fk.res[FK[g.k].id] == null; skyOff(); if (ahead) northOn(gs); log('glimpseEnd', g.k); } }   // the star only while that fork is still ahead
      for (var k = 0; k < FK.length; k++) {
        var f = FK[k];
        if (G.fk.res[f.id] != null) continue;
        if (p.D > f.D + 3) { G.fk.res[f.id] = 'skip'; continue; }   // a debug jump past it
        var ahead = f.D - p.D;
        G.fk.shown = G.fk.shown || {};
        if (!G.fk.shown[f.id] && ahead > 0 && ahead <= Math.max(8, p.speed) * FORK.LEAD) {
          G.fk.shown[f.id] = true;
          var dur = glimpseFor(k);
          G.fk.g = { k: k, id: f.id, dur: dur, left: dur, sky: skyOf(k) };
          G.fk.glimpses = (G.fk.glimpses || 0) + 1;
          northOff();
          if (k === 0 && !G.northTaught && !G.autoForks && !G.auto) {   // the bot never stops for a lesson
            lessonOpen(); break; }
          skyOn();
          sfx('glimpse');
          jcount('glimpse');
          log('glimpse', { k: k, dur: +dur.toFixed(2) });
        }
        if (p.D >= f.D) forkResolve(f, k, p);
        break;   // one fork at a time
      }
    }
    function forkResolve(f, k, p) {
      var lane = laneOf(p.x), bi = -1;
      f.branches.forEach(function (br, i) { if (br.indexOf(lane) >= 0) bi = i; });
      var right = bi === f.right;
      G.fk.res[f.id] = right;
      if (G.fk.g && G.fk.g.k === k) skyOff();
      northOff();
      if (right) {
        G.fk.wrongRow = 0;
        if (G.aval != null) G.aval = Math.min(AVAL.MAX, G.aval + FORK.RIGHT);
        var gain = JUICE.PTS.fork * J.stride;
        J.pts += gain; addChain(2);
        sfx('forkRight');
        popAt('True north! +' + gain, 'perfect', headPos());
        burst('perfect', { x: p.x, y: p.y + 0.5, z: -p.D });
        jcount('forkRight');
      } else {
        G.fk.wrongRow += 1;
        if (G.aval != null && G.aval > FORK.FLOOR) G.aval = Math.max(FORK.FLOOR, G.aval - FORK.WRONG);   // never ends the run by itself
        G.fk.rough = f.D + f.len;
        // the long way: drifts slide in along this branch
        var lanes = bi >= 0 ? f.branches[bi] : [lane];
        (world.obstacles || []).forEach(function (o) {
          if (o.fork !== f.k || o.leg !== f.leg) return;
          if (lanes.indexOf(laneOf((o.x0 + o.x1) / 2)) >= 0) revealOb(o);
        });
        sfx('forkWrong');
        popAt('The long way! The snow gains…', 'near', headPos());
        try { world.burst('dust', { x: p.x, y: p.y + 0.4, z: -p.D - 2 }); } catch (e) {}
        jcount('forkWrong');
      }
      log('fork', { k: k, lane: lane, branch: bi, right: right, aval: G.aval == null ? null : +G.aval.toFixed(1) });
    }
    function revealOb(o) {
      if (!o.hidden) return;
      o.hidden = false;
      if (world.fallback) { if (o.mesh) o.mesh.visible = true; }
      else o.rise = reducedMotion() ? 1 : 0;
      try { world.burst('dust', { x: (o.x0 + o.x1) / 2, y: o.y0 + 0.2, z: o.z1 }); } catch (e) {}
    }

    // ================================================================ (15-12) phase 3: the duel with the courier
    function duelUI(d) { try { if (has(ui, 'duel')) ui.duel(d); } catch (e) {} }
    function duelReset() {
      G.duel = null; G.duelWon = false; G.bellFly = null;
      if (flyBell) flyBell.visible = false;
      duelUI(null);
    }
    function duelSide(d) { return LANES[d.lane] < G.p.x ? -1 : 1; }   // where he is, seen from her: -1 left, 1 right
    function duelBegin() {
      var p = G.p, her = laneOf(p.x);
      var his = her === 1 ? (sc.x < 0 ? 0 : 2) : 1;
      G.duel = { phase: 'approach', t: 0, T: 0, lane: his, aim: -1, side: 0, bumps: 0, landed: 0, dodged: 0, shoves: 0, blocked: 0,
        wait: DUEL.WAIT0, gap0: Math.max(2, sc.D - p.D), x0: sc.x, kick: 0, how: '', slots: {} };
      // a checkpoint here: a lost duel starts again at the duel, not at the top of the whiteout
      G.cp = { leg: G.leg, D: Math.max(C.legStart(G.leg), p.D - 14), coins: G.coins, sparks: G.sparks.slice(), pts: J.pts, aval: G.aval == null ? AVAL.START : G.aval };
      duelUI({ on: true, bumps: 0, of: DUEL.BUMPS, side: 0, phase: 'approach' });
      popAt('Side by side!', 'milestone', null, { edge: 'top', big: true });
      sfx('duelStart');
      jcount('duel');
      log('duelStart', { her: her, his: his });
      // (15-12 review) the first duel of this opening: the game waits on a card that shows the three moves
      if (!G.duelTaught && !G.autoDuel && !G.auto) {
        G.duelTaught = true;
        G.phase = 'lesson'; G.slowmo = 0; G.hitstop = 0;
        quiet();
        try { ui.show('duelLesson', { touch: ('ontouchstart' in window) || navigator.maxTouchPoints > 0 }); } catch (e) { onLessonDone(); }
        log('lesson', 'duel');
      }
    }
    function duelSlotStep(p) {
      // a drift slides in a moment ahead, in the lane neither of them is in (only one of each row)
      var d = G.duel, obs = world.obstacles || [];
      for (var i = 0; i < obs.length; i++) {
        var o = obs[i];
        if (!o.duel || !o.hidden || d.slots[o.slot] != null) continue;
        var ahead = (-o.z1) - p.D;
        if (ahead <= 0 || ahead > Math.max(8, p.speed) * DUEL.SLOT_AHEAD) continue;
        var her = laneOf(p.x), free = 3 - her - d.lane;
        if (free < 0 || free > 2 || free === her || free === d.lane) free = her === 0 ? 2 : 0;
        d.slots[o.slot] = free;
        obs.forEach(function (q) { if (q.duel && q.slot === o.slot && laneOf((q.x0 + q.x1) / 2) === free) revealOb(q); });
        log('duelSlot', { slot: o.slot, lane: free });
      }
    }
    function duelDriftSoon(p) {
      var obs = world.obstacles || [];
      for (var i = 0; i < obs.length; i++) {
        var o = obs[i];
        if (!o.duel || o.hidden) continue;
        var tt = ((-o.z1) - p.D) / Math.max(6, p.speed);
        if (tt > 0.25 && tt < 1.7) return true;
      }
      return false;
    }
    function duelBlocks(a) {   // a swipe toward him outside the wobble: his sled is there
      var d = G.duel;
      if (!d || d.phase === 'won' || G.phase !== 'run') return false;
      if (a !== 'left' && a !== 'right') return false;
      var dir = a === 'left' ? -1 : 1, to = G.p.lane + dir;
      return to === d.lane || (d.phase === 'lunge' && to === d.aim);
    }
    function duelInput(a) {   // returns true when the duel takes the swipe
      var d = G.duel;
      if (!d || d.phase === 'won' || G.phase !== 'run' || (a !== 'left' && a !== 'right')) return false;
      var dir = a === 'left' ? -1 : 1;
      if (d.phase === 'wobble' && G.p.lane + dir === d.lane) { duelBump(); return true; }
      if (duelBlocks(a)) {
        d.blocked += 1; jcount('duelBlocked');
        if (d.blocked === 1 || d.blocked % 4 === 0) popAt(d.phase === 'tell' || d.phase === 'lunge' ? 'Away from him!' : 'Wait for his wobble', 'near', headPos());
        setH(dir < 0 ? 'laneLeft' : 'laneRight');
        sfx('shoveTell', { dir: dir, soft: true });
        return true;
      }
      return false;
    }
    function duelStep(p, dt) {
      if (!C.duel || G.leg !== C.duel.leg) return;
      if (!G.duel) { if (!G.duelWon && p.D >= C.duel.D0) duelBegin(); else return; }
      var d = G.duel;
      if (d.phase === 'won') return;
      d.t += dt; d.T += dt;
      if (d.kick > 0) d.kick = Math.max(0, d.kick - dt * 2.5);
      duelSlotStep(p);
      var her = laneOf(p.x);
      switch (d.phase) {
        case 'approach':
          if (d.t >= DUEL.APPROACH) { d.phase = 'ride'; d.t = 0; d.wait = DUEL.WAIT0; duelUI({ on: true, bumps: d.bumps, of: DUEL.BUMPS, side: 0, phase: 'ride' }); }
          break;
        case 'ride':
          // he keeps to the lane next to hers (after a moment, if she slips a lane further away)
          if (Math.abs(her - d.lane) !== 1) {
            d.follow = (d.follow || 0) + dt;
            if (d.follow >= DUEL.FOLLOW) { d.lane = her === 1 ? (d.lane < 1 ? 0 : 2) : 1; d.follow = 0; setS(LANES[d.lane] < sc.x ? 'laneLeft' : 'laneRight'); }
            break;
          }
          d.follow = 0;
          if (d.t >= d.wait && p.onGround && !duelDriftSoon(p)) duelTell();
          break;
        case 'tell':
          if (d.t - (d.tellFx || 0) > 0.3) { d.tellFx = d.t; setS(d.side > 0 ? 'laneRight' : 'laneLeft'); burst('dust', { x: sc.x + d.side * 0.6, y: sc.y + 0.2, z: -sc.D }); }
          if (d.t >= DUEL.TELL) { d.phase = 'lunge'; d.t = 0; sfx('shove', { dir: d.side }); }
          break;
        case 'lunge':
          if (d.t >= DUEL.LUNGE) duelResolve(p);
          break;
        case 'wobble':
          if (d.t >= DUEL.WOBBLE * (G.easy ? 1.3 : 1)) { d.phase = 'recover'; d.t = 0; duelUI({ on: true, bumps: d.bumps, of: DUEL.BUMPS, side: 0, phase: 'recover' }); setS('run'); }
          break;
        case 'recover':
          if (d.t >= DUEL.RECOVER) { d.phase = 'ride'; d.t = 0; d.wait = DUEL.WAIT[0] + Math.random() * (DUEL.WAIT[1] - DUEL.WAIT[0]); }
          break;
      }
      if (p.D >= C.duel.D1 && G.duel && G.duel.phase !== 'won') fail('outrode');
    }
    function duelTell(side) {
      var d = G.duel, her = laneOf(G.p.x);
      d.phase = 'tell'; d.t = 0; d.tellFx = -1;
      d.aim = her; d.side = side || (her > d.lane ? 1 : -1); d.shoves += 1;
      duelUI({ on: true, bumps: d.bumps, of: DUEL.BUMPS, side: d.side, phase: 'tell' });
      sfx('shoveTell', { dir: d.side });
      jcount('duelTell');
      log('duelTell', { his: d.lane, aim: d.aim });
    }
    function duelResolve(p) {
      var d = G.duel, hop = (p.y - C.deckH(p.D, laneOf(p.x))) > DUEL.HOP_Y || !p.onGround && p.vy > 0;
      var there = Math.abs(p.x - LANES[d.aim]) < DUEL.HIT_X;
      if (there && !hop && !G.god) {
        d.landed += 1; d.how = 'landed';
        d.phase = 'recover'; d.t = 0;
        stumble({ kind: 'shove', cost: DUEL.SHOVE_AVAL, ob: { xa: sc.x - 0.4, xb: sc.x + 0.4 } });
        popAt('Shoved!', 'near', headPos());
        sfx('shoveHit', { dir: d.side });
        duelUI({ on: true, bumps: d.bumps, of: DUEL.BUMPS, side: 0, phase: 'recover', hit: true });
        jcount('duelLanded');
        log('duelShove', 'landed');
        return;
      }
      d.dodged += 1; d.how = hop ? 'hop' : 'lane';
      if (!hop && Math.abs(laneOf(p.x) - d.aim) === 1) d.lane = d.aim;   // he ends in the lane she just left
      d.phase = 'wobble'; d.t = 0;
      var gain = JUICE.PTS.dodge * J.stride;
      J.pts += gain; addChain(1);
      setS('stumble', { side: d.side, restart: true });
      sfx('nearMiss');
      popAt('Dodged! Now bump him!', 'perfect', headPos());
      duelUI({ on: true, bumps: d.bumps, of: DUEL.BUMPS, side: duelSide(d), phase: 'wobble' });
      jcount('duelDodged');
      log('duelShove', d.how);
    }
    function duelBump() {
      var d = G.duel, p = G.p, side = duelSide(d);
      d.bumps += 1; d.kick = 1; d.kickSide = side;
      if (G.aval != null) G.aval = Math.min(AVAL.MAX, G.aval + DUEL.BUMP_AVAL);
      var gain = JUICE.PTS.bump * J.stride;
      J.pts += gain; addChain(3);
      setH(side < 0 ? 'laneLeft' : 'laneRight');
      sfx('bump', { n: d.bumps });
      burst('chips', { x: (p.x + sc.x) / 2, y: p.y + 0.6, z: -p.D - 0.3 });
      burst('dust', { x: sc.x, y: sc.y + 0.2, z: -sc.D });
      G.shake = Math.max(G.shake, 0.18);
      vibrate(35);
      popAt('Bump! ' + d.bumps + ' of ' + DUEL.BUMPS, 'perfect', { x: sc.x, y: sc.y + 2, z: -sc.D });
      jcount('duelBump');
      log('duelBump', d.bumps);
      if (d.bumps >= DUEL.BUMPS) { duelWin(); return; }
      d.phase = 'recover'; d.t = 0;
      duelUI({ on: true, bumps: d.bumps, of: DUEL.BUMPS, side: 0, phase: 'recover' });
      setS('run');
    }
    // the third bump: the silver sled-bell flies off his sled and she catches it in the air
    var flyBell = null;
    function makeFlyBell() {
      if (flyBell || !T || !scene) return flyBell;
      var g = new T.Group(), m = new T.MeshStandardMaterial({ color: 0xe8eef8, metalness: 0.85, roughness: 0.25, emissive: 0x3a4660, emissiveIntensity: 0.5 });
      var body = new T.Mesh(new T.CylinderGeometry(0.07, 0.17, 0.24, 16, 1, true), m); body.position.y = -0.04; g.add(body);
      var top = new T.Mesh(new T.SphereGeometry(0.07, 12, 8), m); top.position.y = 0.09; g.add(top);
      var clap = new T.Mesh(new T.SphereGeometry(0.04, 8, 6), m); clap.position.y = -0.17; g.add(clap);
      g.visible = false; scene.add(g);
      flyBell = g;
      return g;
    }
    function duelWin() {
      var d = G.duel, p = G.p;
      d.phase = 'won';
      G.duelWon = true;
      duelUI({ on: true, bumps: d.bumps, of: DUEL.BUMPS, side: 0, phase: 'won' });
      setS('caught');
      var fb = makeFlyBell(), T0 = reducedMotion() ? DUEL.BELL_T * 0.5 : DUEL.BELL_T;
      G.bellFly = { t: 0, T: T0, from: { x: sc.x, y: sc.y + 1.1, z: -sc.D }, done: false };
      if (fb) { fb.visible = true; fb.position.set(sc.x, sc.y + 1.1, -sc.D); }
      sfx('bellFly');
      log('duelWon', { bumps: d.bumps, landed: d.landed, dodged: d.dodged, t: +d.T.toFixed(1) });
      win();
    }
    function bellFlyStep(dt) {
      var b = G.bellFly, p = G.p;
      if (!b || b.done) return;
      b.t += dt;
      var k = clamp(b.t / b.T, 0, 1), e = k * k * (3 - 2 * k);
      var to = { x: p.x + 0.25, y: p.y + 1.75, z: -p.D - 0.35 };
      if (flyBell) {
        flyBell.position.set(lerp(b.from.x, to.x, e), lerp(b.from.y, to.y, e) + Math.sin(k * Math.PI) * 1.4, lerp(b.from.z, to.z, e));
        flyBell.rotation.z = reducedMotion() ? 0 : k * Math.PI * 3;
      }
      if (k >= 1) {
        b.done = true;
        if (flyBell) flyBell.visible = false;
        setH('victory', { target: null });   // the bell in her hand; 'grab' flashes it
        sfx('catch');
        jcount('bellCaught');
        log('bellCaught');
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
    // (15-12) the duel: he rides at her shoulder in the next lane (the duel steps decide; this only places him)
    function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
    function duelScout(dt) {
      var d = G.duel, p = G.p;
      var off = d.phase === 'approach' ? lerp(d.gap0, 0.45, ease(d.t / DUEL.APPROACH)) : 0.45;
      var tx = LANES[d.lane];
      if (d.phase === 'approach') tx = lerp(d.x0, LANES[d.lane], ease(d.t / (DUEL.APPROACH * 0.7)));
      else if (d.phase === 'tell') tx = LANES[d.lane] + d.side * 0.22 * ease(d.t / DUEL.TELL);
      else if (d.phase === 'lunge') tx = lerp(LANES[d.lane] + d.side * 0.22, LANES[d.aim] - d.side * 0.5, ease(d.t / DUEL.LUNGE));
      else if (d.phase === 'wobble') tx = LANES[d.lane] + Math.sin(d.t * 20) * 0.18 * (1 - clamp(d.t / DUEL.WOBBLE, 0, 1));
      if (d.kick > 0) tx += (d.kickSide || 1) * 0.6 * d.kick;
      if (G.phase === 'run') sc.x += (tx - sc.x) * damp(d.phase === 'lunge' ? 30 : 10, dt);
      sc.D = p.D + off - 0.6 * (d.kick || 0);
      sc.lane = d.lane;
      sc.y = C.deckH(sc.D, laneOf(sc.x)); sc.vy = 0; sc.onGround = true;
      if (sc.stT > 0) sc.stT -= dt;
      if ((d.phase === 'ride' || d.phase === 'recover' || d.phase === 'approach') && sc.stT <= 0) setS('run');
    }
    function wonScout(dt) {   // bumped off his line, the bell gone: he drifts away down the far side and is lost in the snow
      var v = (G.winV || 12) * Math.exp(-G.winT * 0.45);
      sc.D += v * dt;
      sc.x += (sc.x < G.p.x ? -1 : 1) * 0.9 * dt;
      sc.y = C.deckH(sc.D, laneOf(clamp(sc.x, -2.4, 2.4)));
      if (G.winT > 1.7 || G.phase === 'end') { sc.flee += dt; setS('flee'); }
    }
    function updateScout(dt) {
      var p = G.p;
      if (G.duel && G.duel.phase !== 'won' && G.phase !== 'win' && G.phase !== 'end') { duelScout(dt); return; }
      if (G.duelWon && (G.phase === 'win' || G.phase === 'end')) { wonScout(dt); return; }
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
      if (sc.D > C.total - 22) sc.lane = 1;   // the run-out to the hut: the middle of the track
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
      if (sc.onGround && G.phase !== 'end') {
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
        if (sf.kind === 'kicker' && ah.kind !== 'kicker') { leap = true; }
        if (need || leap) { sc.vy = sf.kind === 'kicker' ? PH.KICK_V : 9.0; sc.onGround = false; setS(leap ? 'jump' : 'vault', { restart: true, height: 0 }); sc.stT = 0.6; need = true; }
        else if (floor != null) sc.y = floor;
        if (floor == null && !need) { sc.onGround = false; }
      }
      if (!sc.onGround) {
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
        else if (sc.onGround) setS('run');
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
      var list = (world.obstacles || []).filter(function (o) { return !o.hidden; }).map(function (o) { return boxOf(o); }).filter(function (b) { return b.Db > p0.D - 3 && b.Da < p0.D + 40; });
      list.forEach(function (b) {
        if (!b.moving) return;
        b.awakeAt = G.awake[b.id] ? 0 : Math.max(0, (b.Da - C.BARREL_WAKE - p0.D) / Math.max(1, p0.speed));
        b.Da0 = b.Da; b.Db0 = b.Db;
      });
      return list;
    }
    function simulate(p0, plan, horizon, boxes) {
      var p = cloneBody(p0), sdt = 1 / 60, t = 0, k = 0, hit = {}, coins = 0, bell = false, nb = nextBell(p0.D);
      var senv = { C: C, god: false, hit: hit, boxes: function () { return boxes; }, gusts: gustList };
      var hasMoving = boxes.some(function (b) { return b.moving; });
      while (t < horizon) {
        while (k < plan.length && plan[k].t <= t + 1e-6) { applyAction(p, plan[k].a, null, C); k++; }
        if (hasMoving) boxes.forEach(function (b) {
          if (!b.moving) return;
          var m = b.speed * Math.max(0, t - b.awakeAt);
          b.Da = b.Da0 - m; b.Db = b.Db0 - m; b.vD = t >= b.awakeAt ? b.speed * sdt : 0;
        });
        p.speed = legSpeed(p.D) * (G.easy ? EASY : 1);
        stepBody(p, sdt, senv, null);
        if (p.dead) return { ok: false, surv: t, coins: coins, bell: bell };
        if (nb && !bell && Math.abs(p.D - nb.D) < 0.7 && Math.abs(LANES[nb.lane] - p.x) < 0.9 && nb.y >= p.y - 0.9 && nb.y <= p.y + (p.rollT > 0 ? PH.H_ROLL : PH.H) + 0.6) bell = true;
        t += sdt;
      }
      return { ok: true, surv: horizon, coins: coins, lane: p.lane, bell: bell };
    }
    function nextBell(D) {
      var bl = C.sparkList();
      for (var i = 0; i < bl.length; i++) if (!G.sparks[i] && bl[i].D > D + 0.5) return bl[i].D < D + 70 ? bl[i] : null;
      return null;
    }
    // (15-12) the pilot at a fork (rides for the branch under Polaris once the sky has shown; 'wrong' takes another one)
    // and in the duel (slips away from a tell, hops when there is no lane, bumps in the wobble); react = a reaction time
    function forkPilot(react) {
      var p = G.p, mode = G.autoForks || 'right';
      if (mode === 'off') return false;
      var k = forkIndexAhead(p.D);
      if (k < 0) return false;
      var f = FK[k], g = G.fk.g;
      if (!G.fk.shown || !G.fk.shown[f.id] || f.D < p.D) return false;
      if (g && g.k === k && g.dur - g.left < (react || 0)) return false;
      var want = mode === 'wrong' ? [0, 1, 2].filter(function (l) { return f.lanes.indexOf(l) < 0; }) : f.lanes;
      if (want.indexOf(p.lane) >= 0) return false;
      if (p.laneT < (p.laneDur || PH.LANE_T)) return true;
      var to = want.slice().sort(function (a, b) { return Math.abs(a - p.lane) - Math.abs(b - p.lane); })[0];
      G.inputQ.push(to < p.lane ? 'left' : 'right');
      log('auto', 'fork-' + mode + ' ' + k);
      return true;
    }
    function pilotAvoids(a) {   // the pilot never steers into his sled, nor back into the lane he is about to swerve into
      var d = G.duel;
      if (duelBlocks(a)) return true;
      if (!d || (d.phase !== 'tell' && d.phase !== 'lunge') || (a !== 'left' && a !== 'right')) return false;
      return G.p.lane + (a === 'left' ? -1 : 1) === d.aim;
    }
    function duelPilot(react) {
      var d = G.duel, p = G.p, mode = G.autoDuel || 'on';
      if (!d || d.phase === 'won' || mode === 'off') return false;
      if (d.phase === 'tell' && mode !== 'stay' && Math.abs(p.x - LANES[d.aim]) < 0.5 && !d.piloted) {
        var away = d.aim + d.side, tLane = Math.max(react || 0, DUEL.TELL - 0.42);
        var hopOnly = mode === 'hop' || away < 0 || away > 2;
        if (!hopOnly && d.t >= tLane) {
          var dir = d.side < 0 ? 'left' : 'right', r = simulate(p, [{ t: 0, a: dir }], 1.2, simBoxes(p));
          if (r.ok) { d.piloted = true; G.inputQ.push(dir); log('auto', 'duel-away'); return true; }
          hopOnly = true;
        }
        if (hopOnly && d.t >= DUEL.TELL - 0.08 && p.onGround) { d.piloted = true; G.inputQ.push('up'); log('auto', 'duel-hop'); return true; }
        return true;
      }
      if (d.phase !== 'tell') d.piloted = false;
      if (d.phase === 'wobble' && mode !== 'nobump' && Math.abs(p.lane - d.lane) === 1 && d.t >= Math.max(0.08, react || 0) && p.laneT >= (p.laneDur || PH.LANE_T)) {
        G.inputQ.push(d.lane < p.lane ? 'left' : 'right'); log('auto', 'duel-bump'); return true;
      }
      return false;
    }
    // a human-like rider for the play audit (auto(true, 'human')): it sees what is coming like the pilot, but its hand
    // moves a reaction time later (0.22–0.38 s, seeded), so it only lives where a pattern leaves time to react
    function humanPilot() {
      var p = G.p, now = G.t, hq = G.humanQ || (G.humanQ = []);
      while (hq.length && hq[0].at <= now) G.inputQ.push(hq.shift().a);
      G.autoT = (G.autoT || 0) - DT;
      if (G.autoT > 0 || G.inputQ.length || hq.length) return;
      G.autoT = 0.05;
      var r0 = G.humanR || (0.22 + 0.16 * (((G.humanSeed || 7) * 9301 + 49297) % 233280) / 233280);
      if (duelPilot(r0) || forkPilot(r0)) return;
      var H = 1.6, boxes = simBoxes(p);
      var r = G.humanR || (G.humanR = 0.22 + 0.16 * (((G.humanSeed || 7) * 9301 + 49297) % 233280) / 233280);   // one reaction time per rider
      if (p.kicked && !p.onGround && p.trickT <= 0 && G.autoTricks !== false && p.tricks < 1) {
        var tr = 'left', tp = simulate(p, [{ t: r, a: tr }], H, boxes);
        if (tp.ok) { hq.push({ at: now + r, a: tr }); return; }
      }
      var base = simulate(p, [], H, boxes);
      if (base.ok) return;
      var best = null, bestScore = -1e9, opts = [null].concat(ACTS);
      for (var a = 0; a < opts.length; a++) {
        for (var kk = 1; kk <= 7; kk++) {
          for (var b = 0; b < opts.length; b++) {
            if (!opts[a] && !opts[b]) continue;
            if (!opts[b] && kk > 1) continue;
            var plan = [];
            if (opts[a]) plan.push({ t: r, a: opts[a] });
            // the second move needs its own look and its own reaction time
            if (opts[b]) plan.push({ t: opts[a] ? 2 * r + 0.05 + (kk - 1) * 0.18 : r + kk * 0.18, a: opts[b] });
            var res = simulate(p, plan, H, boxes);
            var sc2 = res.surv * 100 - (opts[a] ? 0.3 : 0) - (opts[b] ? 0.5 : 0);   // a person waits until a move is needed
            if (sc2 > bestScore) { bestScore = sc2; best = opts[a]; }
          }
        }
      }
      if (best && pilotAvoids(best)) best = 'up';
      if (best) { hq.push({ at: now + r, a: best }); log('auto', 'human-' + best + ' ' + bestScore.toFixed(1) + ' r' + r.toFixed(2) + ' base' + base.surv.toFixed(2)); }
    }
    function autopilot() {
      var p = G.p;
      if (G.autoStyle === 'human') { humanPilot(); return; }
      G.autoT = (G.autoT || 0) - DT;
      if (G.autoT > 0 || G.inputQ.length) return;
      G.autoT = 0.05;
      if (duelPilot(0) || forkPilot(0)) return;
      var H = 1.5, boxes = simBoxes(p);
      var base = simulate(p, [], H, boxes);
      // in the air off a ramp: a trick whenever one still lands clean (and the rest of the plan survives)
      if (p.kicked && !p.onGround && p.trickT <= 0 && G.autoTricks !== false) {
        var tr = (p.tricks % 2) ? 'right' : 'left', tp = simulate(p, [{ t: 0, a: tr }], H, boxes);
        if (tp.ok || (!base.ok && tp.surv >= base.surv)) { G.inputQ.push(tr); log('auto', 'trick'); return; }
      }
      if (base.ok && !base.bell && nextBell(p.D)) {
        // a plan that still lives and rings the next bell beats riding on
        var bo = [null].concat(ACTS);
        for (var a1 = 1; a1 < bo.length; a1++) {
          for (var k2 = 0; k2 <= 7; k2++) {
            for (var b1 = 0; b1 < bo.length; b1++) {
              if (k2 === 0 && b1 > 0) continue;
              var pl = [{ t: 0, a: bo[a1] }];
              if (k2 > 0 && bo[b1]) pl.push({ t: k2 * 0.18, a: bo[b1] });
              var rb = simulate(p, pl, H, boxes);
              if (rb.ok && rb.bell) { G.inputQ.push(bo[a1]); log('auto', 'bell-plan'); return; }
            }
          }
        }
      }
      if (base.ok) {
        if (base.bell) return;
        // the auto-pilot also rides for the lost bells: drift to the bell's lane, hop up to one that hangs in the air
        var bl = C.sparkList(), nb = null;
        for (var bi = 0; bi < bl.length; bi++) if (!G.sparks[bi] && bl[bi].D > p.D + 1 && bl[bi].D < p.D + 70) { nb = bl[bi]; break; }
        if (nb && p.onGround) {
          if (nb.lane !== p.lane) {
            var dir = nb.lane < p.lane ? 'left' : 'right', rl = simulate(p, [{ t: 0, a: dir }], H, boxes);
            if (rl.ok) { G.inputQ.push(dir); log('auto', 'bell-' + dir); }
          } else if (nb.y - C.deckH(nb.D, nb.lane) > 1.3 && !C.kickerList().some(function (k) { return k.D > p.D && k.D < nb.D; })) {
            var tUp = PH.JUMP_V / PH.G, dd = nb.D - p.D;
            if (dd < p.speed * (tUp + 0.06) && dd > p.speed * (tUp - 0.12)) {
              var rj = simulate(p, [{ t: 0, a: 'up' }], H, boxes);
              if (rj.ok) { G.inputQ.push('up'); log('auto', 'bell-up'); }
            }
          }
        }
        return;
      }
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
            var score = r.surv * 100 + (opts[a] ? 0.3 : 0) - (opts[b] ? 0.5 : 0) + (r.ok && r.bell ? 60 : 0);
            if (score > bestScore) { bestScore = score; best = opts[a]; }
          }
        }
      }
      if (best && G.autoStyle === 'late' && (best === 'up' || best === 'down') && base.surv > 0.2) {
        var late = simulate(p, [{ t: base.surv - 0.13, a: best }], H, boxes);
        if (late.ok || late.surv >= H - 0.01) return;   // still safe to wait: decide again next poll
      }
      if (best && pilotAvoids(best)) best = 'up';
      if (best) { G.inputQ.push(best); log('auto', best); }
    }

    // ---------------------------------------------------------------- per-frame (visuals, camera)
    function frame(dt) {
      var p = G.p;
      if (!p) return;
      if (G.comboT > 0) G.comboT -= dt;
      if (G.hStateT > 0) {
        G.hStateT -= dt;
        if (G.hStateT <= 0 && G.phase === 'run' && p.onGround) setH(p.rollT > 0 ? 'roll' : 'run');
      }
      if (G.phase === 'run') {
        if (!p.onGround && p.vy < -2 && G.hermesState === 'jump') setH('fall');
        if (p.onGround && (G.hermesState === 'fall' || G.hermesState === 'jump')) setH('run');
        if (p.rollT <= 0 && G.hermesState === 'roll' && p.onGround) setH('run');
        // footsteps (FDAudio paces them itself; tell it the speed, 0 = silent)
        var fv = (hermes && hermes.fallback && p.onGround && p.rollT <= 0) ? Math.round(p.speed * 2) / 2 : 0;
        if (fv !== G.footV) { G.footV = fv; try { audio.footstep(fv); } catch (e) {} }
      }
      if (G.revealT > 0) G.revealT = Math.max(0, G.revealT - (G.realDt || dt));
      if (G.phase === 'crash') {
        G.failT += dt;
        if (G.failKind === 'buried' && G.aval != null) G.aval = Math.max(-6, G.aval - dt * 8);
        if (G.failKind === 'fall') { p.y -= dt * 6 * Math.min(1, G.failT * 2); p.D += dt * 3 * Math.max(0, 1 - G.failT); }
        else if (G.failKind === 'crash') p.D -= dt * 1.2 * Math.max(0, 1 - G.failT * 2);
        if (G.failT > 1.4) {
          G.phase = 'fail';
          // what is kept: the coins and the score of the checkpoint this leg restarts from
          ui.show('fail', { kind: G.failKind, leg: G.leg + 1, legName: C.legs[G.leg].name, tries: G.tries,
            offerEasy: (G.legFails[G.leg] || 0) >= 3 || G.easy, easy: G.easy, checkpoint: !!(G.cp && G.cp.leg === G.leg),
            kept: G.cp && G.cp.leg === G.leg ? { coins: G.cp.coins, score: G.cp.pts + Math.floor(G.cp.D) }
              : { coins: G.coinsAt[G.leg] || 0, score: (J.ptsAt[G.leg] || 0) + (G.leg === 0 ? 0 : C.legStart(G.leg)) } });
        }
      }
      if (G.phase === 'win' && G.duelWon) {
        // (15-12) the duel: she rides on, slowing, the bell flying to her hand; the snow behind dies down on the flat
        G.winT += dt;
        bellFlyStep(dt);
        p.D += (G.winV || 12) * Math.exp(-G.winT * 0.8) * dt;
        p.y = C.deckH(p.D, laneOf(p.x));
        if (G.winT > 4.2) showEnd();
      } else if (G.phase === 'win') {
        G.winT += dt;
        var stopAt = Math.min(endD() - 1.4, sc.D - 1.1);   // a hand's reach behind the cornered scout, never inside him
        if (p.D < stopAt) p.D = Math.min(stopAt, p.D + Math.max(1.5, p.speed * (1 - G.winT * 1.6)) * dt);
        p.x += (sc.x - p.x) * damp(5, dt);   // close in behind the scout
        if (G.winT > 4.2) showEnd();
      }
      var speedK = clamp((p.speed - SPEED_MIN) / (SPEED_MAX - SPEED_MIN), 0, 1);
      if (G.phase === 'run') {
        if (Math.abs((G.windV || 0) - p.speed) > 0.25) { G.windV = p.speed; try { audio.wind(p.speed); } catch (e) {} }
        hud();
      }
      updateScout(dt);
      // actors
      var rolling = p.rollT > 0;
      if (hermes) {
        hermes.group.position.set(p.x, p.y, -p.D);
        // a trick turns the whole sled: a spin round the vertical, a flip head over heels (eased, full turn on time)
        var tk = p.trickT > 0 && p.trickDur > 0 ? 1 - p.trickT / p.trickDur : 0;
        tk = tk * tk * (3 - 2 * tk);
        hermes.group.rotation.y = p.trickKind === 'spin' && p.trickT > 0 ? -p.trickDir * tk * Math.PI * 2 : 0;
        hermes.group.rotation.x = p.trickKind === 'flip' && p.trickT > 0 ? -tk * Math.PI * 2 : 0;
        // nose follows the slope and the air
        if (p.trickT <= 0) hermes.group.rotation.x = p.onGround ? 0 : clamp(p.vy * 0.03, -0.35, 0.3);
        try { hermes.update(dt, { speed: G.phase === 'run' ? p.speed : (G.phase === 'win' ? Math.max(0, p.speed * (1 - G.winT * 1.6)) : 0), groundY: C.deckH(p.D, laneOf(p.x)), time: G.t, speedK: speedK, onGround: p.onGround, vy: p.vy, rolling: rolling, lane: p.lane, x: p.x, phase: G.phase }); } catch (e) {}
      }
      if (scout) {
        scout.group.position.set(sc.x, sc.y, -sc.D);
        if (scout.fallback) scout.group.visible = !(sc.flee > 2.5);
        var sSpeed = G.phase === 'run' ? p.speed : (G.phase === 'countdown' || G.phase === 'win' || G.phase === 'end' || G.phase === 'title' || G.phase === 'howto' || G.phase === 'paused' || G.phase === 'lesson') ? 0 : 6;
        if (sc.flee > 0.3) sSpeed = 4;
        // (15-12) the duel: he leans in on a tell, throws his weight on a lunge, wobbles after a miss
        var dd = G.duel, rz = 0;
        if (dd && dd.phase !== 'won' && G.phase === 'run') {
          if (dd.phase === 'tell') rz = -dd.side * 0.2 * ease(dd.t / DUEL.TELL);
          else if (dd.phase === 'lunge') rz = -dd.side * 0.32;
          else if (dd.phase === 'wobble') rz = Math.sin(dd.t * 22) * 0.16 * (1 - clamp(dd.t / DUEL.WOBBLE, 0, 1));
        }
        scout.group.rotation.z += (rz - scout.group.rotation.z) * damp(reducedMotion() ? 30 : 14, dt);
        try { scout.update(dt, { speed: sSpeed, groundY: C.deckH(sc.D, laneOf(sc.x)), time: G.t, speedK: speedK, onGround: sc.onGround, vy: sc.vy, lane: sc.lane, x: sc.x, phase: G.phase }); } catch (e) {}
      }
      sparkMeshes.forEach(function (m) { m.rotation.y += dt * 2.5; });
      updateCamera(dt, speedK);
      wctx.D = p.D; wctx.z = -p.D; wctx.x = p.x; wctx.y = p.y; wctx.speed = p.speed; wctx.speedK = speedK; wctx.leg = G.leg; wctx.t = G.t;
      wctx.camera = camera; wctx.phase = G.phase; wctx.aval = G.aval; wctx.reveal = G.revealT; wctx.onGround = p.onGround; wctx.ducking = p.rollT > 0;
      wctx.glimpse = G.fk.g ? clamp(Math.min(G.fk.g.dur - G.fk.g.left, G.fk.g.left) / 0.25, 0, 1) : 0;
      wctx.avalSettle = !!G.duelWon;
      wctx.lane = p.lane; wctx.winT = G.winT; wctx.courierD = sc.D; wctx.courierX = sc.x; wctx.realDt = G.realDt || dt;
      try { world.update(dt, wctx); } catch (e) {}
      try { world.speedLines(G.phase === 'run' ? speedK : 0); } catch (e) {}
    }

    var wctx = {};
    function updateCamera(dt, speedK) {
      var p = G.p;
      var ground = G.p.onGround ? p.y : Math.max(C.deckH(p.D, laneOf(p.x)), Math.min(p.y, C.deckH(p.D, laneOf(p.x)) + 0.35 * (p.y - C.deckH(p.D, laneOf(p.x)))));
      if (G.phase === 'crash' && G.failKind === 'fall') ground = C.deckH(p.D - 3, 1);
      var aspect = camera.aspect || 0.5;
      var tall = aspect < 1;
      var back = CAM.back * (tall ? 1 : lerp(1, CAM.backWide, clamp((aspect - 1) / 0.6, 0, 1))), up = CAM.up;
      var tx = p.x * 0.7, ty = ground + up, tz = -p.D + back;
      if (G.phase === 'win' || G.phase === 'end') {
        // a slow orbit from behind to a three-quarter front view, round a point just ahead of Hermes
        cam.orbit = Math.min(2.25, cam.orbit + dt * 0.7);
        var pz = -p.D - 0.5, r = tall ? 5.4 : 4.6, ang = cam.orbit;
        tx = p.x + Math.sin(ang) * r; tz = pz + Math.cos(ang) * r; ty = p.y + 1.9;
        cam.lx += (p.x - cam.lx) * damp(4, dt); cam.ly += (p.y + 1.15 - cam.ly) * damp(4, dt); cam.lz += (pz - cam.lz) * damp(4, dt);
      } else if (G.phase === 'title' || G.phase === 'howto') {
        // the establishing shot: in front of the sled, looking back up the slope at Silvia and the dome
        tx = 2.6; ty = ground + 2.2; tz = -p.D - 7.5;
        cam.lx = p.x; cam.ly = ground + 1.4; cam.lz = -p.D + 6;
        cam.x = tx; cam.y = ty; cam.z = tz;
      } else if (G.revealT > 0 && !reducedMotion() && G.aval != null) {
        // the avalanche reveal: the camera swings round to the white wall behind, then back to the run
        var rv = G.revealT / AVAL.REVEAL, sw = Math.sin(Math.min(1, (1 - rv) * 1.25) * Math.PI);
        tx = p.x + 3.2 * sw; ty = ground + up + 0.8 * sw; tz = -p.D + back - 12 * sw;
        cam.lx += (p.x - cam.lx) * damp(6, dt);
        cam.ly += (ground + CAM.lookUp + 2.5 * sw - cam.ly) * damp(6, dt);
        cam.lz = -p.D - CAM.ahead + (CAM.ahead + G.aval + 14) * sw;
        jcount('revealFrame');
      } else {
        var gAhead = C.deckH(p.D + CAM.ahead, p.lane);
        cam.lx += (p.x * 0.45 - cam.lx) * damp(9, dt);
        cam.ly += (Math.min(ground, gAhead + 1.2) + CAM.lookUp - cam.ly) * damp(6, dt);
        cam.lz = -p.D - CAM.ahead;
      }
      cam.x += (tx - cam.x) * damp(G.phase === 'win' ? 3 : 10, dt);
      cam.y += (ty - cam.y) * damp(6, dt);
      cam.z = (G.phase === 'win' || G.phase === 'end' || G.revealT > 0) ? cam.z + (tz - cam.z) * damp(G.revealT > 0 ? 8 : 3, dt) : tz;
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
      var fov = base + CAM.fovKick * (G.phase === 'run' ? speedK : 0) + (G.slowT > 0 ? -2 : 0);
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
        // the governor: a slow run steps the pixel ratio down. On a big canvas (a laptop, over 2.5 Mpx; never a phone) it
        // already steps under ~51 fps, where a lower ratio is hardly seen; elsewhere only under ~38 fps (13-12, round 2)
        var bigCanvas = canvas && canvas.width * canvas.height > 2.5e6;
        if (avg > (bigCanvas ? 0.0195 : 0.026) && G.dprCap > 1 && G.phase === 'run') { G.dprCap = Math.max(1, G.dprCap - 0.25); lastSize = ''; frameTimes = []; log('dpr', G.dprCap); }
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
      if (G.phase !== 'paused' && G.phase !== 'title' && G.phase !== 'howto' && G.phase !== 'lesson') {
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
      // (13-12) html.fd-open stops the Hub behind from being drawn (s29-frozen-descent.css); its page keeps its scroll
      try { if (!document.documentElement.classList.contains('fd-open')) G.scrollAt = [window.scrollX || 0, window.scrollY || 0]; document.documentElement.classList.add('fd-open'); } catch (e) {}
      resetSession();
      G.syncState = null;
      placeAtLeg(0);
      G.phase = 'title';
      lastSize = '';
      resize();
      hud({ visible: false });
      try { ui.controls(!('ontouchstart' in window) && !(navigator.maxTouchPoints > 0) && !(window.matchMedia && window.matchMedia('(pointer: fine)').matches)); } catch (e) {}
      ui.show('title', { done: shared.isDone(), noGL: !G.gl, touch: ('ontouchstart' in window) || navigator.maxTouchPoints > 0 });
      // (13-12) the title music: the quiet first layers of the chase theme. Opened without a tap (the QR deep link at load)
      // the sound engine waits for the first tap or key and starts it then (fd-audio), so no console warning
      try { audio.music('start', 0.12); } catch (e) {}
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
      skyOff(); northOff(); duelUI(null);
      if (overlay) overlay.hidden = true;
      try {
        document.documentElement.classList.remove('fd-open');
        if (G.scrollAt && (window.scrollX !== G.scrollAt[0] || window.scrollY !== G.scrollAt[1])) window.scrollTo(G.scrollAt[0], G.scrollAt[1]);
      } catch (e) {}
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
          hermes: G.hermesState, god: G.god, auto: G.auto, fps: G.fps, dprCap: G.dprCap, lowPower: G.lowPower,
          canvas: canvas ? [canvas.width, canvas.height, canvas.clientWidth, canvas.clientHeight] : null,
          camera: camera ? { fov: +camera.fov.toFixed(1), aspect: +camera.aspect.toFixed(3), pos: [+camera.position.x.toFixed(2), +camera.position.y.toFixed(2), +camera.position.z.toFixed(2)] } : null,
          hermesScreen: hs, counts: Object.assign({}, G.counts), modules: mods, ui: ui && ui.screen ? ui.screen() : null, lastFail: G.lastFail, failKind: G.failKind,
          stats: G.stats, pushed: G.pushed, done: shared.isDone(), total: C.total,
          aval: G.aval == null ? null : +G.aval.toFixed(2), avalMin: G.avalMin >= 99 ? null : +G.avalMin.toFixed(2), easy: G.easy,
          legFails: G.legFails.slice(), kicked: !!p.kicked, trickT: +(p.trickT || 0).toFixed(2), tricks: J ? J.tricks : 0, ice: !!p.ice,
          banner: (function () { try { var b = ui.el.querySelector('.fd-banner'); return b && b.classList.contains('is-on') ? b.textContent : ''; } catch (e) { return ''; } })(),
          shadows: !!(renderer && renderer.shadowMap && renderer.shadowMap.enabled),
          camClear: G.camClear == null ? null : +G.camClear.toFixed(3), ownSparks: sparkMeshes.length,
          worldSparks: world && world.sparks ? world.sparks.length : 0,
          juice: J ? { score: score(), pts: J.pts, metres: J.metres, stride: J.stride, chain: J.chain, strideMax: J.strideMax, near: J.near,
            perfect: J.perfect, lines: J.lines, milestones: J.milestones, towerNear: J.towerNear, heart: J.heart, stars: J.stars.slice(),
            feats: J.feats.slice(), featsNew: J.featsNew.slice(), best: J.best, newBest: J.newBest, legCoins: J.legCoins.slice(),
            hitstop: +(G.hitstop || 0).toFixed(3), slowmo: +(G.slowmo || 0).toFixed(3), punch: +(G.punch || 0).toFixed(3),
            fovPulse: +(G.fovPulse || 0).toFixed(3), timeScale: G.timeScale == null ? 1 : G.timeScale, reduced: reducedMotion() } : null,
          // (15-12) the forks and the duel
          forks: { res: Object.assign({}, G.fk.res), wrongRow: G.fk.wrongRow, rough: +(G.fk.rough || 0).toFixed(1), glimpses: G.fk.glimpses || 0,
            glimpse: G.fk.g ? { k: G.fk.g.k, dur: +G.fk.g.dur.toFixed(2), left: +G.fk.g.left.toFixed(2), polaris: G.fk.g.sky.polaris, guide: G.fk.g.sky.guide } : null },
          duel: G.duel ? { phase: G.duel.phase, t: +G.duel.t.toFixed(2), lane: G.duel.lane, aim: G.duel.aim, side: G.duel.side, bumps: G.duel.bumps,
            landed: G.duel.landed, dodged: G.duel.dodged, shoves: G.duel.shoves, how: G.duel.how, blocked: G.duel.blocked } : null,
          duelWon: G.duelWon, bellFly: G.bellFly ? { t: +G.bellFly.t.toFixed(2), done: G.bellFly.done } : null, checkpoint: G.cp ? +G.cp.D.toFixed(1) : null,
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
        p.kicked = false; p.trickT = 0;
        var li = C.legAt(D);
        if (li !== G.leg) {
          G.leg = li; G.coinsAt[li] = G.coins; G.sparksAt[li] = G.sparks.slice(); legBanner(li);
          if (C.legs[li].aval && G.aval == null) { G.aval = AVAL.START; } else if (!C.legs[li].aval) G.aval = null;
        }
        sc.D = D + G.gap; sc.y = C.deckH(sc.D, sc.lane);
        // (15-12) the forks ahead of the new spot are fresh again (their sky not seen, their branch not taken)
        FK.forEach(function (f) { if (f.D > D) { delete G.fk.res[f.id]; if (G.fk.shown) delete G.fk.shown[f.id]; } });
        if (G.fk.g && FK[G.fk.g.k].D > D + 60) skyOff();
        G.fk.rough = 0;
      },
      setLane: function (l) { var p = G.p; p.lane = p.prevLane = clamp(l | 0, 0, 2); p.x = p.xFrom = LANES[p.lane]; p.laneT = p.laneDur = PH.LANE_T; p.ice = false; },
      autoTricks: function (on) { G.autoTricks = on !== false; return G.autoTricks; },
      easy: function (on) { G.easy = on !== false; return G.easy; },
      setAval: function (v) { G.aval = v; return G.aval; },
      god: function (on) { G.god = on !== false; return G.god; },
      auto: function (on, style, seed) { G.auto = on !== false; G.autoStyle = style || ''; G.humanQ = []; G.humanR = 0; if (seed != null) G.humanSeed = seed; return G.auto; },
      input: input,
      left: function () { input('left'); }, right: function () { input('right'); }, jump: function () { input('up'); }, roll: function () { input('down'); }, duck: function () { input('down'); },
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
      simPlan: function (plan, H) { return simulate(G.p, plan || [], H || 1.6, simBoxes(G.p)); },   // the pilot's look-ahead, from now
      crash: function (k) { fail(k || 'crash'); }, stumble: function () { stumble({ kind: 'debug' }); },
      lines: LINES, feats: FEATS, aval: AVAL,
      // (15-12) the win is the duel's third bump: jump to the duel and take the bell
      winNow: function () {
        if (!C.duel) { dbg.teleport(endD() - 2); return; }
        dbg.teleport(C.duel.D0 + 1);
        if (!G.duel) duelBegin();
        G.duel.bumps = DUEL.BUMPS - 1; G.duel.phase = 'wobble'; G.duel.t = 0.2;
        duelBump();
      },
      forks: FK, duelZone: C.duel, duelRules: DUEL, forkRules: FORK,
      // stand before fork k (a little before the sky opens), or at the start of the duel
      forkGo: function (k) { var f = FK[k | 0]; dbg.teleport(f.D - Math.max(8, legSpeed(f.D)) * FORK.LEAD - 6); return f; },
      duelGo: function () { dbg.teleport(C.duel.D0 - 3); return C.duel; },
      // a tell now (side -1/1 = he leans toward her from that side); 'stay' / 'hop' / 'nobump' / 'off' steer the pilot in the duel
      duelShove: function () { if (G.duel && G.duel.phase !== 'won') { G.duel.phase = 'ride'; duelTell(); } return G.duel && G.duel.phase; },
      duelBump: function () { if (G.duel && G.duel.phase === 'wobble') { duelBump(); return true; } return false; },
      autoDuel: function (m) { G.autoDuel = m || 'on'; return G.autoDuel; },
      autoForks: function (m) { G.autoForks = m || 'right'; return G.autoForks; },
      skyOf: function (k) { return skyOf(k | 0); },
      retry: retry, finish: finish, replay: replay, pause: pause, resume: resume, go: onGo,
      bridgeOpen: function () { return !!(window.EclipseS29Descent && window.EclipseS29Descent.bridgeOpen()); },
      ui: function () { return ui; }, world: function () { return world; }, audio: function () { return audio; }, render: function () { if (renderer) renderer.render(scene, camera); },
      gl: function () { return renderer ? { tris: renderer.info.render.triangles, calls: renderer.info.render.calls, geos: renderer.info.memory.geometries } : null; }
    };
    // frame logic without the renderer (used by sim): actor states, crash/win timers, scout
    function frameLogic(dt) { frame(dt); }
    window.__descent = dbg;

    return { open: open, close: close, isOpen: function () { return G.open; }, debug: dbg };
  }

  window.FDCore = { create: create, LANES: LANES, PHYSICS: PH, GAP: GAP, CAM: CAM, AVAL: AVAL, FEATS: FEATS, stepBody: stepBody, newBody: newBody, applyAction: applyAction };
})();
