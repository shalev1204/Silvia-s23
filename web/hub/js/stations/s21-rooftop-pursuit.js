(function () {
  'use strict';

  var CSS_HREF = './hub/css/stations/s21-rooftop-pursuit.css';
  var PURSUIT_DONE = 'order_s21_pursuit_completed';
  var PURSUIT_STATS = 'order_s21_pursuit_stats';
  var BONUS_RELIC = {
    id: 'scout_spyglass',
    name: 'The Scout’s Brass Spyglass',
    category: 'Bonus Relic',
    image: './assets/items/item_scout_spyglass.svg',
    origin: 'The Rooftop Pursuit · Tower III · Station 21',
    summary: 'A notched brass pocket spyglass snatched from the hooded scout atop the smoking roofs.',
    lore: 'Snatched from the hooded scout fleeing the skylight of the narrow house. Its brass focus ring still smells of pine smoke and wet slate.'
  };

  function ensureCss() {
    if (!document.head) return;
    var links = document.head.querySelectorAll('link[rel="stylesheet"]');
    for (var i = 0; i < links.length; i++) {
      if ((links[i].getAttribute('href') || '').indexOf('s21-rooftop-pursuit.css') >= 0) return;
    }
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = CSS_HREF;
    document.head.appendChild(link);
  }

  function wrapItemModal() {
    if (typeof window.openItemAcquiredModal !== 'function' || window.openItemAcquiredModal.__pursuitWrapped) return;
    var orig = window.openItemAcquiredModal;
    var wrapped = function (item, onCollect) {
      if (item && item.id === BONUS_RELIC.id) {
        return orig(Object.assign({}, BONUS_RELIC, item), onCollect);
      }
      return orig(item, onCollect);
    };
    wrapped.__pursuitWrapped = true;
    window.openItemAcquiredModal = wrapped;
  }

  function getSeeker() {
    try {
      var s = String(localStorage.getItem('the_eclipse_active_seeker') || '').toLowerCase();
      return s === 'carles' ? 'carles' : 'silvia';
    } catch (e) {
      return 'silvia';
    }
  }

  function cloudConfig() {
    var cfg = window.ECLIPSE_CLOUD || {};
    if (!cfg.url || !cfg.key) return null;
    var params = new URLSearchParams(window.location.search || '');
    var forced = params.get('cloud');
    var tester = ['admin', 'tester', 'carles', 'dev'].some(function (p) { return params.has(p); });
    if (forced === '0') return null;
    if (forced === '1' || (window.location.protocol === 'https:' && !tester)) return cfg;
    return null;
  }

  function cloudPost(cfg, path, body, extraHeaders) {
    var headers = Object.assign({ 'apikey': cfg.key, 'Content-Type': 'application/json' }, extraHeaders || {});
    return fetch(cfg.url.replace(/\/+$/, '') + '/rest/v1/' + path, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(body)
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.status === 204 ? null : r.text().then(function (t) { return t ? JSON.parse(t) : null; });
    });
  }

  function saveLocalCompletion(statsObj) {
    try {
      localStorage.setItem(PURSUIT_DONE, 'true');
      localStorage.setItem(PURSUIT_STATS, JSON.stringify(statsObj));
    } catch (e) {}
  }

  function pushCompletionToCloud(statsObj) {
    saveLocalCompletion(statsObj);
    var cfg = cloudConfig();
    if (!cfg) return Promise.resolve({ synced: false, reason: 'local-only' });
    var s = getSeeker();
    return cloudPost(cfg, 'rpc/eclipse_latest_save', { p_seeker: s })
      .then(function (res) {
        var base = (res && res.progress && typeof res.progress === 'object') ? Object.assign({}, res.progress) : {};
        base[PURSUIT_DONE] = 'true';
        base[PURSUIT_STATS] = JSON.stringify(statsObj);
        base.order_last_seen_at = String(Date.now());
        var nowIso = new Date().toISOString();
        var save = { seeker: s, client_at: nowIso, hub_version: '2026-10-20', progress: base };
        return cloudPost(cfg, 'eclipse_saves', save, { 'Prefer': 'return=minimal' })
          .then(function () {
            return cloudPost(cfg, 'eclipse_events', [{
              seeker: s, client_at: nowIso, kind: 'key', key: PURSUIT_DONE, value: 'true', removed: false
            }], { 'Prefer': 'return=minimal' });
          })
          .then(function () { return { synced: true }; });
      })
      .catch(function (err) {
        if (window.EclipseCloud && typeof window.EclipseCloud.flush === 'function') window.EclipseCloud.flush();
        return { synced: false, error: String(err && err.message || err) };
      });
  }

  // ---- Audio (procedural subtle WebAudio) ----
  var audioCtx = null;
  var muted = false;
  var coinCombo = 0;
  function isMuted() {
    if (muted) return true;
    try {
      if (window.EclipseAmbience && typeof window.EclipseAmbience.isMuted === 'function' && window.EclipseAmbience.isMuted()) return true;
    } catch (e) {}
    return false;
  }
  function tone(kind) {
    if (isMuted()) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var now = audioCtx.currentTime;
      var o = audioCtx.createOscillator();
      var g = audioCtx.createGain();
      o.connect(g);
      g.connect(audioCtx.destination);
      if (kind === 'lane') {
        o.type = 'sine'; o.frequency.setValueAtTime(210, now); o.frequency.exponentialRampToValueAtTime(320, now + 0.06);
        g.gain.setValueAtTime(0.035, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        o.start(now); o.stop(now + 0.08);
      } else if (kind === 'jump') {
        o.type = 'triangle'; o.frequency.setValueAtTime(280, now); o.frequency.exponentialRampToValueAtTime(520, now + 0.11);
        g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        o.start(now); o.stop(now + 0.13);
      } else if (kind === 'djump') {
        o.type = 'sine'; o.frequency.setValueAtTime(480, now); o.frequency.exponentialRampToValueAtTime(840, now + 0.14);
        g.gain.setValueAtTime(0.09, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        o.start(now); o.stop(now + 0.16);
      } else if (kind === 'slide') {
        o.type = 'sawtooth'; o.frequency.setValueAtTime(160, now); o.frequency.exponentialRampToValueAtTime(86, now + 0.12);
        g.gain.setValueAtTime(0.04, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        o.start(now); o.stop(now + 0.14);
      } else if (kind === 'coin') {
        var f0 = 740 + (coinCombo % 6) * 58;
        coinCombo++;
        o.type = 'sine'; o.frequency.setValueAtTime(f0, now); o.frequency.setValueAtTime(f0 * 1.25, now + 0.045);
        g.gain.setValueAtTime(0.055, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        o.start(now); o.stop(now + 0.14);
      } else if (kind === 'spark') {
        o.type = 'sine'; o.frequency.setValueAtTime(660, now); o.frequency.setValueAtTime(880, now + 0.06); o.frequency.setValueAtTime(1174, now + 0.12);
        g.gain.setValueAtTime(0.09, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        o.start(now); o.stop(now + 0.29);
      } else if (kind === 'flip') {
        o.type = 'sine'; o.frequency.setValueAtTime(392, now); o.frequency.exponentialRampToValueAtTime(784, now + 0.22);
        g.gain.setValueAtTime(0.07, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
        o.start(now); o.stop(now + 0.26);
      } else if (kind === 'hit') {
        o.type = 'square'; o.frequency.setValueAtTime(140, now); o.frequency.exponentialRampToValueAtTime(55, now + 0.18);
        g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
        o.start(now); o.stop(now + 0.21);
      } else if (kind === 'win') {
        [523.25, 659.25, 783.99, 1046.5].forEach(function (freq, idx) {
          var oo = audioCtx.createOscillator(), gg = audioCtx.createGain();
          oo.type = 'triangle'; oo.frequency.setValueAtTime(freq, now + idx * 0.08);
          oo.connect(gg); gg.connect(audioCtx.destination);
          gg.gain.setValueAtTime(0.09, now + idx * 0.08);
          gg.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.35);
          oo.start(now + idx * 0.08); oo.stop(now + idx * 0.08 + 0.36);
        });
      }
    } catch (e) {}
  }

  function vibe(ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
  }

  // ---- 3-Lane Course Layout (distances d in metres along -Z; y up) ----
  var COURSE_LEN = 360;
  var LANES = [-2.15, 0, 2.15];
  var CHECKPOINTS = [0, 118, 240];
  var FLIPS = [
    { warnAt: 156, start: 164, end: 214 },
    { warnAt: 246, start: 254, end: 294 }
  ];

  // [dStart, dEnd, heightY]
  var ROOFS = [
    [-14, 70, 0],
    [75.2, 148, 0.45],
    [153.2, 226, 0],
    [231.2, 304, 0.45],
    [309.2, 392, 0]
  ];

  // Kind: 'chimney' (jump/dodge) | 'brazier' (jump/dodge) | 'beam' (slide under/dodge) | 'dormer' (tall skylight, switch lane)
  // span: number of lanes covered starting at `lane` (default 1)
  var HAZARDS = [
    { d: 24, lane: 1, kind: 'chimney' },
    { d: 39, lane: 0, kind: 'chimney' },
    { d: 39, lane: 2, kind: 'brazier' },
    { d: 53, lane: 0, kind: 'beam', span: 2 },
    { d: 63, lane: 1, kind: 'dormer' },

    // After Gap 1 (70..75.2)
    { d: 84, lane: 0, kind: 'brazier' },
    { d: 84, lane: 2, kind: 'chimney' },
    { d: 98, lane: 0, kind: 'dormer' },
    { d: 109, lane: 1, kind: 'beam', span: 2 },
    { d: 125, lane: 2, kind: 'dormer' },
    { d: 138, lane: 1, kind: 'chimney' },
    { d: 138, lane: 2, kind: 'brazier' },

    // After Gap 2 (148..153.2) & inside Flip 1 (164..214)
    { d: 160, lane: 0, kind: 'brazier' },
    { d: 175, lane: 1, kind: 'chimney' },
    { d: 186, lane: 0, kind: 'beam', span: 2 },
    { d: 198, lane: 0, kind: 'dormer' },
    { d: 209, lane: 2, kind: 'brazier' },

    // After Gap 3 (226..231.2) & Checkpoint 240 & Flip 2 (254..294)
    { d: 238, lane: 1, kind: 'chimney' },
    { d: 249, lane: 2, kind: 'dormer' },
    { d: 263, lane: 0, kind: 'brazier' },
    { d: 263, lane: 1, kind: 'chimney' },
    { d: 276, lane: 0, kind: 'beam', span: 3 }, // dramatic 3-lane overhead beam -> slide under!
    { d: 288, lane: 1, kind: 'dormer' },

    // After Gap 4 (304..309.2) final sprint to Clock Tower at 360
    { d: 318, lane: 1, kind: 'chimney' },
    { d: 329, lane: 0, kind: 'dormer' },
    { d: 329, lane: 2, kind: 'brazier' },
    { d: 340, lane: 1, kind: 'beam', span: 2 },
    { d: 350, lane: 0, kind: 'brazier' },
    { d: 350, lane: 2, kind: 'chimney' }
  ];

  var SPARKS_COURSE = [
    { id: 0, d: 96, lane: 1, yOff: 1.35 },
    { id: 1, d: 192, lane: 2, yOff: 1.25 },
    { id: 2, d: 324, lane: 0, yOff: 1.35 }
  ];

  function roofAt(d) {
    for (var i = 0; i < ROOFS.length; i++) {
      if (d >= ROOFS[i][0] && d <= ROOFS[i][1]) return { d0: ROOFS[i][0], d1: ROOFS[i][1], y: ROOFS[i][2] };
    }
    return null;
  }

  function nextRoofFrom(d) {
    for (var i = 0; i < ROOFS.length; i++) {
      if (ROOFS[i][1] > d) return { d0: Math.max(ROOFS[i][0], d), d1: ROOFS[i][1], y: ROOFS[i][2] };
    }
    var last = ROOFS[ROOFS.length - 1];
    return { d0: last[0], d1: last[1], y: last[2] };
  }

  // Build deterministic trails of 3D Eclipse Brass Coins
  var COINS_COURSE = (function buildCoins() {
    var list = [];
    function trail(d0, step, count, lane, arcY) {
      for (var i = 0; i < count; i++) {
        var d = d0 + i * step;
        var r = roofAt(d);
        var base = r ? r.y : 0.25;
        var lift = arcY ? Math.sin((i + 0.5) / count * Math.PI) * arcY : 0;
        list.push({ id: list.length, d: d, lane: lane, y: base + 0.85 + lift });
      }
    }
    trail(10, 2.2, 4, 1, 0);
    trail(22, 1.8, 3, 1, 1.45); // arc over first chimney
    trail(34, 2.2, 4, 1, 0);
    trail(49, 2.2, 4, 2, 0);
    trail(69.5, 1.8, 4, 1, 1.35); // arc across Gap 1!
    trail(81, 2.2, 4, 1, 0);
    trail(105, 2.2, 4, 0, 0);
    trail(121, 2.2, 4, 1, 0);
    trail(147.5, 1.8, 4, 1, 1.35); // arc across Gap 2!
    trail(168, 2.2, 4, 2, 0);
    trail(183, 2.0, 3, 1, 0); // low coins inviting a slide under beam!
    trail(204, 2.2, 4, 1, 0);
    trail(225.5, 1.8, 4, 1, 1.35); // arc across Gap 3!
    trail(244, 2.2, 4, 0, 0);
    trail(272, 2.0, 4, 1, 0); // under 3-lane beam
    trail(292, 2.2, 3, 2, 0);
    trail(303.5, 1.8, 4, 1, 1.35); // arc across Gap 4!
    trail(335, 2.2, 4, 1, 0);
    trail(347, 2.2, 4, 1, 0);
    return list;
  })();

  // ---- Runtime state & DOM handles ----
  var overlay = null, canvas = null, bridgeEl = null, bridgeTimer = 0;
  var W3 = null; // Three.js world context

  var run = {
    open: false,
    gl: false,
    fromQR: false,
    onDone: null,
    phase: 'start', // 'start' | 'playing' | 'checkpoint' | 'won'
    raf: 0,
    lastT: 0,
    elapsed: 0,
    dist: 0,
    lane: 1,
    x: 0,
    y: 0,
    vy: 0,
    onGround: true,
    jumpsUsed: 0,
    holding: false,
    coyote: 0,
    jumpBuf: 0,
    slideT: 0,
    boostT: 0,
    invulnT: 0,
    shakeT: 0,
    flipAnimT: 0,
    hearts: 3,
    hits: 0,
    score: 0,
    checkpoint: 0,
    sparks: [false, false, false],
    coinsGot: {},
    flipK: 0,
    flipWas: false,
    lastStats: null,
    pushed: false,
    hintDimmed: false,
    scoutDist: 14,
    scoutX: 0,
    scoutY: 0,
    camX: 0,
    camY: 3.6,
    camFov: 60
  };

  var ui = {};

  function inFlipZone(d) {
    for (var i = 0; i < FLIPS.length; i++) {
      if (d >= FLIPS[i].start && d <= FLIPS[i].end) return true;
    }
    return false;
  }

  function nearFlipWarn(d) {
    for (var i = 0; i < FLIPS.length; i++) {
      if (d >= FLIPS[i].warnAt && d < FLIPS[i].start) return true;
    }
    return false;
  }

  // ---- Procedural Textures & 3D World Construction ----
  function makeCanvasTex(w, h, drawFn, repX, repY, linear) {
    var T = window.THREE;
    var cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    drawFn(cv.getContext('2d'), w, h);
    var tex = new T.CanvasTexture(cv);
    tex.encoding = linear ? T.LinearEncoding : T.sRGBEncoding;
    tex.anisotropy = 4;
    if (repX != null && repY != null) {
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
      tex.repeat.set(repX, repY);
    }
    return tex;
  }

  function buildWorld3D(targetCanvas) {
    var T = window.THREE;
    if (!T || !targetCanvas) return null;
    var renderer;
    try {
      renderer = new T.WebGLRenderer({ canvas: targetCanvas, antialias: true, powerPreference: 'high-performance', alpha: false });
    } catch (e) {
      return null;
    }

    var P = window.EclipsePaint || null;
    var SC = window.EclipseScenery || null;
    var lowPower = (navigator.hardwareConcurrency || 4) <= 4;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.75));
    renderer.outputEncoding = T.sRGBEncoding;
    if (T.ReinhardToneMapping) {
      renderer.toneMapping = T.ReinhardToneMapping;
      renderer.toneMappingExposure = 1.24;
    }
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;

    var scene = new T.Scene();
    scene.background = new T.Color(0x0c0512);
    scene.fog = new T.FogExp2(0x160714, 0.0135);
    if (SC && SC.env) {
      try { SC.env(renderer, scene, { mode: 'stage' }); } catch (e) {}
    }

    var camera = new T.PerspectiveCamera(60, 1, 0.1, 165);
    var paint = (SC && SC.paint) ? SC.paint() : function (o) { return new T.MeshStandardMaterial(o || {}); };

    var glowTex = makeCanvasTex(64, 64, function (g, w) {
      var gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.32, 'rgba(255,235,190,0.65)');
      gr.addColorStop(1, 'rgba(255,200,120,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, w);
    }, null, null, false);

    // ---- Sky Dome + Twinkling Stars + Crescent Moon ----
    var skyTex = makeCanvasTex(64, 256, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#05020b');
      gr.addColorStop(0.45, '#19081b');
      gr.addColorStop(0.75, '#3b1222');
      gr.addColorStop(1, '#581d22');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }, 1, 1, false);
    var skyDome = new T.Mesh(
      new T.SphereGeometry(145, 24, 16),
      new T.MeshBasicMaterial({ map: skyTex, side: T.BackSide, fog: false, depthWrite: false, toneMapped: false })
    );
    scene.add(skyDome);

    var starCount = 240;
    var starPos = new Float32Array(starCount * 3);
    for (var si = 0; si < starCount; si++) {
      var theta = ((si * 137.5) % 360) * Math.PI / 180;
      var phi = 0.18 + ((si * 29) % 100) / 100 * 1.15;
      var rad = 118;
      starPos[si * 3] = Math.cos(theta) * Math.cos(phi) * rad;
      starPos[si * 3 + 1] = Math.sin(phi) * rad + 8;
      starPos[si * 3 + 2] = Math.sin(theta) * Math.cos(phi) * rad;
    }
    var starGeo = new T.BufferGeometry();
    starGeo.setAttribute('position', new T.BufferAttribute(starPos, 3));
    var starMat = new T.PointsMaterial({ color: 0xffeec8, size: 1.45, map: glowTex, transparent: true, opacity: 0.92, blending: T.AdditiveBlending, fog: false, depthWrite: false, sizeAttenuation: true });
    var starsPts = new T.Points(starGeo, starMat);
    scene.add(starsPts);

    var moonGroup = new T.Group();
    var moonOrb = new T.Mesh(new T.SphereGeometry(3.8, 22, 18), new T.MeshBasicMaterial({ color: 0xffebb8, fog: false, toneMapped: false }));
    var moonHalo = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffd286, transparent: true, opacity: 0.58, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    moonHalo.scale.set(22, 22, 1);
    moonGroup.add(moonOrb, moonHalo);
    moonGroup.position.set(16, 26, -92);
    scene.add(moonGroup);

    // ---- Lighting Rig ----
    var hemi = new T.HemisphereLight(0x7c74b0, 0x36161c, 0.9);
    scene.add(hemi);

    var moonLight = new T.DirectionalLight(0xcddcff, 1.25);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.set(512, 512);
    moonLight.shadow.bias = -0.0007;
    moonLight.shadow.camera.near = 2;
    moonLight.shadow.camera.far = 65;
    moonLight.shadow.camera.left = -14;
    moonLight.shadow.camera.right = 14;
    moonLight.shadow.camera.top = 24;
    moonLight.shadow.camera.bottom = -16;
    scene.add(moonLight);
    scene.add(moonLight.target);

    var hermesLight = new T.PointLight(0xffcf78, 2.6, 15, 1.35);
    scene.add(hermesLight);

    var fireBackLight = new T.PointLight(0xff7232, 3.0, 28, 1.4);
    fireBackLight.position.set(0, 4.5, 10);
    scene.add(fireBackLight);

    // ---- Textures & Shared Materials ----
    var slateTex = makeCanvasTex(512, 512, function (g, w, h) {
      g.fillStyle = '#201828';
      g.fillRect(0, 0, w, h);
      var rows = 10, cols = 6;
      var rh = h / rows, cw = w / cols;
      for (var r = 0; r < rows; r++) {
        var off = (r % 2) * (cw * 0.5);
        for (var c = -1; c <= cols; c++) {
          var v = 26 + ((r * 17 + c * 31) & 15);
          g.fillStyle = 'rgb(' + (v + 6) + ',' + v + ',' + (v + 16) + ')';
          g.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
          g.fillStyle = 'rgba(210,190,235,0.06)';
          g.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, 3);
        }
      }
      // Subtle inlaid brass lane guide rails at u ~ 0.21, 0.5, 0.79 (for width 7.4m -> ±2.15m)
      [0.21, 0.5, 0.79].forEach(function (u) {
        var lx = u * w;
        g.fillStyle = 'rgba(225, 182, 94, 0.24)';
        g.fillRect(lx - 4, 0, 8, h);
        g.fillStyle = 'rgba(255, 224, 150, 0.42)';
        g.fillRect(lx - 1.5, 0, 3, h);
      });
    }, 1, 1, false);

    var wallWinTex = makeCanvasTex(256, 256, function (g, w, h) {
      g.fillStyle = '#1b111c';
      g.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 32) {
        g.strokeStyle = 'rgba(255,220,200,0.06)';
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
      }
      // Warm lit attic windows
      [[34, 36], [108, 36], [182, 36], [34, 134], [182, 134]].forEach(function (pt, idx) {
        var x = pt[0], y = pt[1];
        g.fillStyle = idx % 2 === 0 ? '#ffbd58' : '#e8963e';
        g.fillRect(x, y, 40, 56);
        g.strokeStyle = '#331c24'; g.lineWidth = 4;
        g.strokeRect(x, y, 40, 56);
        g.beginPath(); g.moveTo(x + 20, y); g.lineTo(x + 20, y + 56); g.moveTo(x, y + 28); g.lineTo(x + 40, y + 28); g.stroke();
      });
    }, 1, 1, false);

    var ashTex = makeCanvasTex(256, 256, function (g, w, h) {
      g.fillStyle = '#5e526e';
      g.fillRect(0, 0, w, h);
      var rows = 8, cols = 4, rh = h / rows, cw = w / cols;
      for (var r = 0; r < rows; r++) {
        var off = (r % 2) * (cw * 0.5);
        for (var c = -1; c <= cols; c++) {
          var v = 78 + ((r * 23 + c * 41) & 31);
          g.fillStyle = 'rgb(' + v + ',' + Math.round(v * 0.88) + ',' + (v + 16) + ')';
          g.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
          g.fillStyle = 'rgba(255,245,255,0.08)';
          g.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, 2);
        }
      }
    }, 2, 2, false);
    var stoneMat = paint({ map: ashTex, color: 0x867896, roughness: 0.84, metalness: 0.05 }, 0xb8b0e0, 0.14);
    var roofDeckMatBase = paint({ roughness: 0.72, metalness: 0.14 }, 0xc8c0f0, 0.16);
    var brassMat = paint({ color: 0xdfb256, metalness: 0.88, roughness: 0.25, emissive: 0x261804 }, 0xffe8a0, 0.42);
    var goldEmissiveMat = new T.MeshBasicMaterial({ color: 0xffde88, toneMapped: false });
    var woodMat = paint({ color: 0x5a3420, roughness: 0.68, metalness: 0.04 }, 0xffc88a, 0.14);
    var clothBannerMat = paint({ color: 0x7c1d28, roughness: 0.78, side: T.DoubleSide }, 0xffa890, 0.22);
    var brickMat = paint({ map: ashTex || null, color: 0x6b3a3e, roughness: 0.84 }, 0xffb89a, 0.15);

    // ---- 3D Rooftop Segments ----
    var ROOF_W = 7.4;
    var ROOF_H = 14.0;
    var lipLanternGeo = new T.CylinderGeometry(0.11, 0.13, 0.26, 8);
    var roofDeckGeos = [];
    ROOFS.forEach(function (rf) {
      var d0 = rf[0], d1 = rf[1], topY = rf[2];
      var len = d1 - d0;
      var zCenter = -(d0 + d1) * 0.5;

      // Body below roof
      var body = new T.Mesh(new T.BoxGeometry(ROOF_W - 0.18, ROOF_H, len - 0.04), new T.MeshStandardMaterial({
        map: wallWinTex, roughness: 0.86, metalness: 0.05, emissive: 0x42200c, emissiveMap: wallWinTex, emissiveIntensity: 0.55
      }));
      body.position.set(0, topY - ROOF_H * 0.5 - 0.18, zCenter);
      body.receiveShadow = true;
      scene.add(body);

      // Textured slate runway deck
      var rTex = slateTex.clone();
      rTex.needsUpdate = true;
      rTex.wrapS = rTex.wrapT = T.RepeatWrapping;
      rTex.repeat.set(1, Math.max(1, len / 6));
      var deckMat = roofDeckMatBase.clone();
      deckMat.map = rTex;
      deckMat.needsUpdate = true;
      var deck = new T.Mesh(new T.BoxGeometry(ROOF_W, 0.36, len), deckMat);
      deck.position.set(0, topY - 0.18, zCenter);
      deck.receiveShadow = true;
      scene.add(deck);
      roofDeckGeos.push(deck);

      // Side stone parapets + brass cornice strips
      [-1, 1].forEach(function (sd) {
        var wall = new T.Mesh(new T.BoxGeometry(0.28, 0.42, len), stoneMat);
        wall.position.set(sd * (ROOF_W * 0.5 - 0.1), topY + 0.12, zCenter);
        wall.castShadow = true; wall.receiveShadow = true;
        scene.add(wall);
        var cap = new T.Mesh(new T.BoxGeometry(0.34, 0.08, len), brassMat);
        cap.position.set(sd * (ROOF_W * 0.5 - 0.1), topY + 0.36, zCenter);
        scene.add(cap);
      });

      // Jump-edge brass lips & warm telegraph lanterns
      if (d0 > 0) {
        var lipIn = new T.Mesh(new T.BoxGeometry(ROOF_W - 0.2, 0.12, 0.24), brassMat);
        lipIn.position.set(0, topY + 0.04, -d0 - 0.12);
        scene.add(lipIn);
      }
      if (d1 < COURSE_LEN) {
        var lipOut = new T.Mesh(new T.BoxGeometry(ROOF_W - 0.2, 0.14, 0.28), brassMat);
        lipOut.position.set(0, topY + 0.05, -d1 + 0.14);
        scene.add(lipOut);
        [-3.25, 3.25].forEach(function (lx) {
          var post = new T.Mesh(new T.CylinderGeometry(0.06, 0.08, 0.9, 6), stoneMat);
          post.position.set(lx, topY + 0.45, -d1 + 0.35);
          scene.add(post);
          var bulb = new T.Mesh(lipLanternGeo, goldEmissiveMat);
          bulb.position.set(lx, topY + 0.95, -d1 + 0.35);
          scene.add(bulb);
          var sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffba5c, transparent: true, opacity: 0.72, blending: T.AdditiveBlending, depthWrite: false }));
          sp.scale.set(1.8, 1.8, 1);
          sp.position.set(lx, topY + 0.95, -d1 + 0.35);
          scene.add(sp);
        });
        // Warm glow rising from alley gap below
        var gapSp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xff7733, transparent: true, opacity: 0.42, blending: T.AdditiveBlending, depthWrite: false }));
        gapSp.scale.set(9.5, 4.5, 1);
        gapSp.position.set(0, topY - 1.5, -d1 - 2.6);
        scene.add(gapSp);
      }
    });

    // ---- Checkpoint Lantern Pylons ----
    var cpGlows = [];
    for (var ci = 1; ci < CHECKPOINTS.length; ci++) {
      var cpd = CHECKPOINTS[ci];
      var cpr = roofAt(cpd);
      var cpy = cpr ? cpr.y : 0;
      [-3.25, 3.25].forEach(function (px) {
        var pole = new T.Mesh(new T.CylinderGeometry(0.055, 0.075, 2.7, 8), brassMat);
        pole.position.set(px, cpy + 1.35, -cpd);
        scene.add(pole);
        var orb = new T.Mesh(new T.OctahedronGeometry(0.22, 0), new T.MeshBasicMaterial({ color: 0xffe48a, toneMapped: false }));
        orb.position.set(px, cpy + 2.85, -cpd);
        scene.add(orb);
        var halo = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffd278, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false }));
        halo.scale.set(2.2, 2.2, 1);
        halo.position.copy(orb.position);
        scene.add(halo);
        cpGlows.push({ cp: cpd, orb: orb, halo: halo });
      });
    }

    // ---- Flanking Renaissance Night Cityscape (InstancedMesh: 2 draw calls for 78 buildings!) ----
    var gableGeo = new T.ConeGeometry(1, 1, 4);
    var bldgPlacements = [];
    for (var zStep = 14; zStep >= -390; zStep -= 10.5) {
      [-1, 1].forEach(function (side, sIdx) {
        var idx = Math.round((14 - zStep) / 10.5) * 2 + sIdx;
        var bw = 4.6 + (idx % 3) * 1.4;
        var bh = 12 + ((idx * 7) % 6) * 2.2;
        var bd = 7.4 + (idx % 2) * 2.2;
        var bx = side * (6.8 + bw * 0.5 + (idx % 3) * 1.25);
        var by = -10 + bh * 0.5;
        bldgPlacements.push({ bw: bw, bh: bh, bd: bd, bx: bx, by: by, z: zStep });
      });
    }
    var bldgInstMat = new T.MeshStandardMaterial({
      map: wallWinTex, color: 0x8c7b96, roughness: 0.85, emissive: 0x5c2d12, emissiveMap: wallWinTex, emissiveIntensity: 0.65
    });
    var bldgInst = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), bldgInstMat, bldgPlacements.length);
    var roofInst = new T.InstancedMesh(gableGeo, stoneMat, bldgPlacements.length);
    var dummy = new T.Object3D();
    for (var bpi = 0; bpi < bldgPlacements.length; bpi++) {
      var bp = bldgPlacements[bpi];
      dummy.position.set(bp.bx, bp.by, bp.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(bp.bw, bp.bh, bp.bd);
      dummy.updateMatrix();
      bldgInst.setMatrixAt(bpi, dummy.matrix);

      dummy.position.set(bp.bx, bp.by + bp.bh * 0.5 + 1.2, bp.z);
      dummy.rotation.set(0, Math.PI * 0.25, 0);
      dummy.scale.set(bp.bw * 0.66, 2.6 + (bpi % 3) * 0.6, bp.bd * 0.66);
      dummy.updateMatrix();
      roofInst.setMatrixAt(bpi, dummy.matrix);
    }
    bldgInst.instanceMatrix.needsUpdate = true;
    roofInst.instanceMatrix.needsUpdate = true;
    scene.add(bldgInst, roofInst);

    // Distant Narrow Smoking House behind start (z = +11)
    var fireCones = [];
    (function addStartNarrowHouse() {
      var grp = new T.Group();
      grp.position.set(-2.6, 0, 11.5);
      var house = new T.Mesh(new T.BoxGeometry(3.4, 8, 3.6), brickMat);
      house.position.y = -2.2;
      grp.add(house);
      var ch = new T.Mesh(new T.BoxGeometry(0.95, 2.2, 0.95), stoneMat);
      ch.position.set(0.4, 2.6, 0);
      grp.add(ch);
      for (var fi = 0; fi < 3; fi++) {
        var fc = new T.Mesh(new T.ConeGeometry(0.45 - fi * 0.1, 1.4, 7), new T.MeshBasicMaterial({ color: fi === 2 ? 0xffe488 : 0xff7b29, toneMapped: false }));
        fc.position.set(0.4 + (fi - 1) * 0.12, 4.1 + fi * 0.25, 0);
        grp.add(fc);
        fireCones.push(fc);
      }
      scene.add(grp);
    })();

    // Domed Hall Landmark (z = -145, left)
    (function addDomedHall() {
      var grp = new T.Group();
      grp.position.set(-15.5, 0, -145);
      var drum = new T.Mesh(new T.CylinderGeometry(5.6, 6.2, 16, 16), stoneMat);
      grp.add(drum);
      var dome = new T.Mesh(new T.SphereGeometry(5.5, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), paint({ color: 0x3a2e46, roughness: 0.72 }, 0xd8c8ff, 0.18));
      dome.position.y = 8;
      grp.add(dome);
      var cup = new T.Mesh(new T.CylinderGeometry(0.9, 1.1, 2.6, 10), brassMat);
      cup.position.y = 14.2;
      grp.add(cup);
      var halo = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffcc70, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false }));
      halo.scale.set(5, 5, 1);
      halo.position.y = 15.6;
      grp.add(halo);
      scene.add(grp);
    })();

    // Windmill Landmark (z = -238, right)
    var windmillBlades = new T.Group();
    (function addWindmill() {
      var grp = new T.Group();
      grp.position.set(14.5, 0, -238);
      var tower = new T.Mesh(new T.CylinderGeometry(2.6, 3.8, 17, 14), stoneMat);
      grp.add(tower);
      var cap = new T.Mesh(new T.ConeGeometry(3.1, 3.2, 14), woodMat);
      cap.position.y = 10.1;
      grp.add(cap);
      windmillBlades.position.set(-2.5, 8.2, 1.8);
      windmillBlades.rotation.y = -0.35;
      for (var bi = 0; bi < 4; bi++) {
        var arm = new T.Mesh(new T.BoxGeometry(0.32, 6.4, 0.08), woodMat);
        arm.position.y = 3.2;
        var sail = new T.Mesh(new T.PlaneGeometry(1.15, 4.9), paint({ color: 0xd8c6a2, roughness: 0.85, side: T.DoubleSide }, 0xffe4b8, 0.15));
        sail.position.set(0.6, 3.6, 0.06);
        var pivot = new T.Group();
        pivot.rotation.z = bi * Math.PI * 0.5;
        pivot.add(arm, sail);
        windmillBlades.add(pivot);
      }
      grp.add(windmillBlades);
      scene.add(grp);
    })();

    // High Vaulted Sky Arches (tall enough to frame skyline without cutting center sightline!)
    [-82, -168, -252, -322].forEach(function (az) {
      var archGrp = new T.Group();
      archGrp.position.set(0, 0, az);
      [-5.3, 5.3].forEach(function (px) {
        var col = new T.Mesh(new T.BoxGeometry(0.95, 18, 1.3), stoneMat);
        col.position.set(px, 3.2, 0);
        archGrp.add(col);
      });
      var lintel = new T.Mesh(new T.BoxGeometry(11.6, 0.95, 1.3), stoneMat);
      lintel.position.set(0, 11.4, 0);
      archGrp.add(lintel);
      var lantern = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.34, 8), goldEmissiveMat);
      lantern.position.set(0, 10.5, 0);
      archGrp.add(lantern);
      var glowSp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffbd5c, transparent: true, opacity: 0.65, blending: T.AdditiveBlending, depthWrite: false }));
      glowSp.scale.set(3.2, 3.2, 1);
      glowSp.position.set(0, 10.5, 0);
      archGrp.add(glowSp);
      scene.add(archGrp);
    });

    // ---- Grand Clock Tower Finish Arch at d = COURSE_LEN (z = -360) ----
    (function addClockTowerFinish() {
      var fz = -COURSE_LEN - 2.5;
      var grp = new T.Group();
      grp.position.set(0, 0, fz);

      [-4.1, 4.1].forEach(function (px) {
        var pier = new T.Mesh(new T.BoxGeometry(1.5, 16, 2.2), stoneMat);
        pier.position.set(px, 2.5, 0);
        pier.castShadow = true; pier.receiveShadow = true;
        grp.add(pier);
        var ban = new T.Mesh(new T.PlaneGeometry(0.9, 3.6), clothBannerMat);
        ban.position.set(px, 4.4, 1.15);
        grp.add(ban);
      });

      var belfry = new T.Mesh(new T.BoxGeometry(10.2, 6.2, 2.6), stoneMat);
      belfry.position.set(0, 9.6, 0);
      grp.add(belfry);

      var spire = new T.Mesh(new T.ConeGeometry(4.4, 7.6, 4), paint({ color: 0x261d34, roughness: 0.65 }, 0xd8c8ff, 0.22));
      spire.rotation.y = Math.PI * 0.25;
      spire.position.set(0, 16.5, 0);
      grp.add(spire);

      var dialTex = makeCanvasTex(256, 256, function (g, w, h) {
        g.fillStyle = '#1b0d14'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#ffd984'; g.lineWidth = 10;
        g.beginPath(); g.arc(128, 128, 114, 0, Math.PI * 2); g.stroke();
        g.fillStyle = '#fff0c8';
        g.beginPath(); g.arc(128, 128, 96, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#241016'; g.lineWidth = 6;
        for (var k = 0; k < 12; k++) {
          var a = k * Math.PI / 6;
          g.beginPath();
          g.moveTo(128 + Math.cos(a) * 76, 128 + Math.sin(a) * 76);
          g.lineTo(128 + Math.cos(a) * 90, 128 + Math.sin(a) * 90);
          g.stroke();
        }
        // 22:22 sacred Order hour
        g.lineCap = 'round'; g.lineWidth = 7;
        g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 44, 128 - 26); g.stroke();
        g.lineWidth = 5;
        g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 56, 128 + 38); g.stroke();
      }, 1, 1, false);
      var dial = new T.Mesh(new T.CircleGeometry(2.15, 32), new T.MeshBasicMaterial({ map: dialTex, toneMapped: false }));
      dial.position.set(0, 9.6, 1.35);
      grp.add(dial);

      var finishStrip = new T.Mesh(new T.BoxGeometry(7.0, 0.14, 0.55), goldEmissiveMat);
      finishStrip.position.set(0, 0.06, 2.5);
      grp.add(finishStrip);
      var goalLight = new T.PointLight(0xffcf78, 3.0, 22, 1.2);
      goalLight.position.set(0, 6.2, 2.0);
      grp.add(goalLight);
      scene.add(grp);
    })();

    // ---- Obstacles in 3D ----
    var flameMeshes = [];
    HAZARDS.forEach(function (hz) {
      var r = roofAt(hz.d);
      var baseY = r ? r.y : 0;
      var z = -hz.d;
      var span = hz.span || 1;

      if (hz.kind === 'chimney') {
        var x = LANES[hz.lane];
        var chGrp = new T.Group();
        chGrp.position.set(x, baseY, z);
        var stk = new T.Mesh(new T.BoxGeometry(1.18, 0.92, 0.92), brickMat);
        stk.position.y = 0.46; stk.castShadow = true; stk.receiveShadow = true;
        chGrp.add(stk);
        var rim = new T.Mesh(new T.BoxGeometry(1.36, 0.14, 1.1), brassMat);
        rim.position.y = 0.96; rim.castShadow = true;
        chGrp.add(rim);
        scene.add(chGrp);
      } else if (hz.kind === 'brazier') {
        var bx = LANES[hz.lane];
        var brGrp = new T.Group();
        brGrp.position.set(bx, baseY, z);
        if (SC && SC.props && SC.props.brazier) {
          try {
            var br = SC.props.brazier(paint, { scale: 0.95 });
            brGrp.add(br);
          } catch (e) {
            var bowl = new T.Mesh(new T.CylinderGeometry(0.58, 0.34, 0.65, 10), brassMat);
            bowl.position.y = 0.35; brGrp.add(bowl);
          }
        } else {
          var bowlFallback = new T.Mesh(new T.CylinderGeometry(0.58, 0.34, 0.65, 10), brassMat);
          bowlFallback.position.y = 0.35; brGrp.add(bowlFallback);
        }
        var fl = new T.Mesh(new T.ConeGeometry(0.36, 0.72, 7), new T.MeshBasicMaterial({ color: 0xff8c2b, toneMapped: false }));
        fl.position.y = 0.85;
        brGrp.add(fl);
        var sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xff7b29, transparent: true, opacity: 0.72, blending: T.AdditiveBlending, depthWrite: false }));
        sp.scale.set(2.0, 2.0, 1); sp.position.y = 0.95;
        brGrp.add(sp);
        flameMeshes.push(fl);
        scene.add(brGrp);
      } else if (hz.kind === 'beam') {
        var xStart = LANES[hz.lane];
        var xEnd = LANES[Math.min(2, hz.lane + span - 1)];
        var xMid = (xStart + xEnd) * 0.5;
        var bw = (xEnd - xStart) + 1.85;
        var bmGrp = new T.Group();
        bmGrp.position.set(xMid, baseY, z);
        [-bw * 0.48, bw * 0.48].forEach(function (px) {
          var post = new T.Mesh(new T.CylinderGeometry(0.08, 0.1, 2.55, 8), woodMat);
          post.position.set(px, 1.27, 0); post.castShadow = true;
          bmGrp.add(post);
          var lan = new T.Mesh(new T.CylinderGeometry(0.1, 0.08, 0.22, 8), goldEmissiveMat);
          lan.position.set(px, 2.58, 0);
          bmGrp.add(lan);
        });
        var bar = new T.Mesh(new T.BoxGeometry(bw, 0.28, 0.38), woodMat);
        bar.position.y = 2.38; bar.castShadow = true;
        bmGrp.add(bar);
        var drape = new T.Mesh(new T.BoxGeometry(bw - 0.28, 0.92, 0.12), paint({ color: 0x5c141d, roughness: 0.72 }, 0xffa890, 0.14));
        drape.position.y = 1.78; drape.castShadow = true;
        bmGrp.add(drape);
        var upperTrim = new T.Mesh(new T.BoxGeometry(bw - 0.24, 0.07, 0.15), brassMat);
        upperTrim.position.y = 2.2;
        var lowerTrim = new T.Mesh(new T.BoxGeometry(bw - 0.24, 0.11, 0.16), brassMat);
        lowerTrim.position.y = 1.28;
        bmGrp.add(upperTrim, lowerTrim);
        scene.add(bmGrp);
      } else if (hz.kind === 'dormer') {
        var dx = LANES[hz.lane];
        var dmGrp = new T.Group();
        dmGrp.position.set(dx, baseY, z);
        var box = new T.Mesh(new T.BoxGeometry(1.55, 2.05, 1.4), stoneMat);
        box.position.y = 1.02; box.castShadow = true; box.receiveShadow = true;
        dmGrp.add(box);
        var roofCap = new T.Mesh(new T.ConeGeometry(1.18, 1.05, 4), brickMat);
        roofCap.rotation.y = Math.PI * 0.25;
        roofCap.position.y = 2.55; roofCap.castShadow = true;
        dmGrp.add(roofCap);
        var winPane = new T.Mesh(new T.PlaneGeometry(0.75, 1.0), new T.MeshBasicMaterial({ color: 0xffc66e, toneMapped: false }));
        winPane.position.set(0, 1.15, 0.72);
        dmGrp.add(winPane);
        scene.add(dmGrp);
      }
    });

    // ---- 3D Golden Lens Sparks & Brass Eclipse Coins ----
    var sparkMeshes = [];
    SPARKS_COURSE.forEach(function (sk, idx) {
      var r = roofAt(sk.d);
      var baseY = r ? r.y : 0;
      var grp = new T.Group();
      grp.position.set(LANES[sk.lane], baseY + sk.yOff, -sk.d);
      var ring1 = new T.Mesh(new T.TorusGeometry(0.46, 0.065, 10, 28), brassMat);
      var ring2 = new T.Mesh(new T.TorusGeometry(0.32, 0.045, 8, 22), brassMat);
      ring2.rotation.x = Math.PI * 0.35;
      var core = new T.Mesh(new T.OctahedronGeometry(0.22, 0), goldEmissiveMat);
      var sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffe488, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false }));
      sp.scale.set(2.2, 2.2, 1);
      grp.add(ring1, ring2, core, sp);
      scene.add(grp);
      sparkMeshes.push({ grp: grp, baseY: baseY + sk.yOff, ring1: ring1, ring2: ring2, id: idx });
    });

    var coinTex = makeCanvasTex(128, 128, function (g, w, h) {
      g.fillStyle = '#c89228'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffdf86';
      g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#2d160e';
      g.beginPath(); g.arc(64, 64, 44, 0, Math.PI * 2); g.fill();
      // Eclipse crescent ◐ on coin face!
      g.fillStyle = '#ffdf86';
      g.beginPath(); g.arc(64, 64, 34, Math.PI * 0.5, Math.PI * 1.5); g.closePath(); g.fill();
      g.strokeStyle = '#ffebb2'; g.lineWidth = 5;
      g.beginPath(); g.arc(64, 64, 48, 0, Math.PI * 2); g.stroke();
    }, 1, 1, false);
    var coinGeo = new T.CylinderGeometry(0.24, 0.24, 0.065, 18);
    coinGeo.rotateX(Math.PI * 0.5);
    var coinMat = new T.MeshStandardMaterial({ map: coinTex, color: 0xffd97e, metalness: 0.85, roughness: 0.24, emissive: 0x3b2204, envMapIntensity: 1.4 });
    var coinInst = new T.InstancedMesh(coinGeo, coinMat, COINS_COURSE.length);
    coinInst.frustumCulled = false;
    var coinDummy = new T.Object3D();
    for (var cni = 0; cni < COINS_COURSE.length; cni++) {
      var cn = COINS_COURSE[cni];
      coinDummy.position.set(LANES[cn.lane], cn.y, -cn.d);
      coinDummy.updateMatrix();
      coinInst.setMatrixAt(cni, coinDummy.matrix);
    }
    coinInst.instanceMatrix.needsUpdate = true;
    scene.add(coinInst);

    // ---- 3D Characters: Hermes (Player) + Hooded Raider (Scout clutching Spyglass) ----
    var playerRig = new T.Group();
    var hermesPivot = new T.Group();
    playerRig.add(hermesPivot);
    scene.add(playerRig);

    var HM = null;
    if (P && typeof P.buildHermes === 'function') {
      try {
        HM = P.buildHermes(T, glowTex);
        HM.hermes.traverse(function (o) {
          if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
        });
        hermesPivot.add(HM.hermes);
      } catch (e) { HM = null; }
    }
    if (!HM) {
      // Sculpted fallback cloak figure if buildHermes unavailable
      var fallbackCloak = new T.Mesh(new T.ConeGeometry(0.38, 1.35, 12), paint({ color: 0x264498 }));
      fallbackCloak.position.y = 0.72; fallbackCloak.castShadow = true;
      var fallbackHead = new T.Mesh(new T.SphereGeometry(0.18, 12, 10), paint({ color: 0xe8d8c4 }));
      fallbackHead.position.y = 1.52;
      hermesPivot.add(fallbackCloak, fallbackHead);
      HM = { hermes: hermesPivot, legL: null, legR: null, armL: null, armR: null, foreL: null, foreR: null };
    }

    // Store base arm rotations for crisp sprint cycling
    var baseArmLx = HM.armL ? HM.armL.rotation.x : 0.3;
    var baseArmRx = HM.armR ? HM.armR.rotation.x : 0.5;
    var baseForeLx = HM.foreL ? HM.foreL.rotation.x : 0.2;
    var baseForeRx = HM.foreR ? HM.foreR.rotation.x : 0.22;

    // Double-jump golden aura ring under Hermes's boots
    var jumpHalo = new T.Mesh(
      new T.TorusGeometry(0.55, 0.045, 8, 28),
      new T.MeshBasicMaterial({ color: 0xffe488, transparent: true, opacity: 0, toneMapped: false })
    );
    jumpHalo.rotation.x = Math.PI * 0.5;
    playerRig.add(jumpHalo);
    var jumpHaloT = 0;

    // Target Character: Hooded Raider clutching The Scout's Brass Spyglass
    var scoutRig = new T.Group();
    scene.add(scoutRig);
    var raider = null;
    if (SC && SC.chars && typeof SC.chars.raider === 'function') {
      try {
        raider = SC.chars.raider(paint, { robe: 0x383444, wrap: 0x16141e, sash: 0x982a20, seed: 21, scale: 1.08 });
        raider.traverse(function (o) {
          if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
        });
        scoutRig.add(raider);
        // Attach gleaming 3D Brass Spyglass in the Raider's right fist!
        if (raider.userData && raider.userData.hold) {
          var spy = new T.Group();
          var t1 = new T.Mesh(new T.CylinderGeometry(0.032, 0.038, 0.34, 12), brassMat);
          var t2 = new T.Mesh(new T.CylinderGeometry(0.024, 0.028, 0.22, 10), brassMat);
          t2.position.y = 0.24;
          var lensGlass = new T.Mesh(new T.SphereGeometry(0.028, 8, 8), goldEmissiveMat);
          lensGlass.position.y = 0.36;
          var spyGlint = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xffe488, transparent: true, opacity: 0.78, blending: T.AdditiveBlending, depthWrite: false }));
          spyGlint.scale.set(0.65, 0.65, 1); spyGlint.position.y = 0.36;
          spy.add(t1, t2, lensGlass, spyGlint);
          spy.rotation.set(0.35, 0, -0.2);
          raider.userData.hold.add(spy);
          if (raider.userData.arm) raider.userData.arm.rotation.x = 0.95;
        }
      } catch (e) { raider = null; }
    }
    if (!raider) {
      var rFallback = new T.Mesh(new T.ConeGeometry(0.4, 1.4, 10), paint({ color: 0x2f2b3a }));
      rFallback.position.y = 0.75; rFallback.castShadow = true;
      scoutRig.add(rFallback);
    }

    // ---- Lightweight Pooled 3D Spark/Dust Particles ----
    var PMAX = 160;
    var ptPos = new Float32Array(PMAX * 3);
    var ptCol = new Float32Array(PMAX * 3);
    var ptPool = [];
    for (var pi = 0; pi < PMAX; pi++) {
      ptPool.push({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, r: 1, g: 0.85, b: 0.45 });
      ptPos[pi * 3 + 1] = -99;
    }
    var ptGeo = new T.BufferGeometry();
    ptGeo.setAttribute('position', new T.BufferAttribute(ptPos, 3));
    ptGeo.setAttribute('color', new T.BufferAttribute(ptCol, 3));
    var ptMat = new T.PointsMaterial({
      size: 0.24, map: glowTex, vertexColors: true, transparent: true, opacity: 0.9,
      blending: T.AdditiveBlending, depthWrite: false
    });
    var ptPoints = new T.Points(ptGeo, ptMat);
    ptPoints.frustumCulled = false;
    scene.add(ptPoints);
    var ptCursor = 0;

    function spawnBurst(x, y, z, hexColor, count, speed) {
      var c = new T.Color(hexColor);
      for (var k = 0; k < count; k++) {
        var slot = ptPool[ptCursor];
        ptCursor = (ptCursor + 1) % PMAX;
        var ang = (Math.PI * 2 * k) / Math.max(1, count) + Math.random() * 0.7;
        var sp = speed * (0.45 + Math.random() * 0.8);
        slot.x = x; slot.y = y; slot.z = z;
        slot.vx = Math.cos(ang) * sp;
        slot.vy = Math.abs(Math.sin(ang)) * sp * 0.8 + speed * 0.35;
        slot.vz = (Math.random() - 0.5) * sp;
        slot.max = 0.42 + Math.random() * 0.34;
        slot.life = slot.max;
        slot.r = c.r; slot.g = c.g; slot.b = c.b;
      }
    }

    function updateParticles(dt) {
      for (var i = 0; i < PMAX; i++) {
        var p = ptPool[i];
        if (p.life > 0) {
          p.life -= dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          p.vy -= 5.8 * dt;
          var f = Math.max(0, p.life / p.max);
          ptPos[i * 3] = p.x; ptPos[i * 3 + 1] = p.y; ptPos[i * 3 + 2] = p.z;
          ptCol[i * 3] = p.r * f; ptCol[i * 3 + 1] = p.g * f; ptCol[i * 3 + 2] = p.b * f;
        } else {
          ptPos[i * 3 + 1] = -99;
        }
      }
      ptGeo.attributes.position.needsUpdate = true;
      ptGeo.attributes.color.needsUpdate = true;
    }

    return {
      T: T,
      renderer: renderer,
      scene: scene,
      camera: camera,
      skyDome: skyDome,
      starsPts: starsPts,
      moonGroup: moonGroup,
      moonLight: moonLight,
      hermesLight: hermesLight,
      fireBackLight: fireBackLight,
      fireCones: fireCones,
      flameMeshes: flameMeshes,
      windmillBlades: windmillBlades,
      cpGlows: cpGlows,
      sparkMeshes: sparkMeshes,
      coinInst: coinInst,
      coinDummy: coinDummy,
      playerRig: playerRig,
      hermesPivot: hermesPivot,
      HM: HM,
      baseArmLx: baseArmLx,
      baseArmRx: baseArmRx,
      baseForeLx: baseForeLx,
      baseForeRx: baseForeRx,
      jumpHalo: jumpHalo,
      triggerHalo: function () { jumpHaloT = 0.45; },
      getHaloT: function () { return jumpHaloT; },
      stepHalo: function (dt) { if (jumpHaloT > 0) jumpHaloT = Math.max(0, jumpHaloT - dt); },
      scoutRig: scoutRig,
      raider: raider,
      spawnBurst: spawnBurst,
      updateParticles: updateParticles,
      resize: function (w, h) {
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
    };
  }

  // ---- UI Overlay Construction ----
  function buildOverlay() {
    if (overlay) return overlay;
    ensureCss();
    wrapItemModal();
    overlay = document.createElement('div');
    overlay.id = 's21-pursuit-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'The Rooftop Pursuit');
    overlay.hidden = true;
    overlay.innerHTML = ''
      + '<canvas class="rp-canvas"></canvas>'
      + '<div class="rp-flip-vignette" aria-hidden="true"></div>'
      + '<header class="rp-hud">'
      +   '<div class="rp-hearts" aria-label="Lives"></div>'
      +   '<div class="rp-track-wrap">'
      +     '<div class="rp-track-labels"><span>Pursuit</span><span class="rp-dist">300 m</span></div>'
      +     '<div class="rp-track"><div class="rp-track-fill"></div></div>'
      +   '</div>'
      +   '<div class="rp-hud-right">'
      +     '<div class="rp-coins" aria-label="Brass Coins"><span class="rp-coin-dot"></span><span class="rp-coin-num">0</span></div>'
      +     '<div class="rp-sparks" aria-label="Lens sparks"></div>'
      +     '<button type="button" class="rp-icon-btn rp-mute" aria-label="Toggle sound"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg></button>'
      +     '<button type="button" class="rp-icon-btn rp-close" aria-label="Close">✕</button>'
      +   '</div>'
      + '</header>'
      + '<div class="rp-flip-banner" aria-live="polite">◐ LENS FLIP · 180°</div>'
      + '<div class="rp-controls" hidden>'
      +   '<div class="rp-ctrl-group">'
      +     '<button type="button" class="rp-pad-btn rp-pad-left" aria-label="Move left">◀</button>'
      +     '<button type="button" class="rp-pad-btn rp-pad-right" aria-label="Move right">▶</button>'
      +   '</div>'
      +   '<div class="rp-jump-hint">Swipe ◀ ▶ ▲ ▼ · Hold Glide</div>'
      +   '<div class="rp-ctrl-group">'
      +     '<button type="button" class="rp-pad-btn rp-pad-slide" aria-label="Slide or drop">↓</button>'
      +     '<button type="button" class="rp-pad-btn rp-pad-jump" aria-label="Jump or double jump">↑</button>'
      +   '</div>'
      + '</div>'
      + '<div class="rp-card-wrap"><div class="rp-card"></div></div>';
    document.body.appendChild(overlay);

    canvas = overlay.querySelector('.rp-canvas');
    ui.hearts = overlay.querySelector('.rp-hearts');
    ui.dist = overlay.querySelector('.rp-dist');
    ui.fill = overlay.querySelector('.rp-track-fill');
    ui.coinNum = overlay.querySelector('.rp-coin-num');
    ui.sparks = overlay.querySelector('.rp-sparks');
    ui.mute = overlay.querySelector('.rp-mute');
    ui.close = overlay.querySelector('.rp-close');
    ui.flip = overlay.querySelector('.rp-flip-banner');
    ui.flipVignette = overlay.querySelector('.rp-flip-vignette');
    ui.controls = overlay.querySelector('.rp-controls');
    ui.padLeft = overlay.querySelector('.rp-pad-left');
    ui.padRight = overlay.querySelector('.rp-pad-right');
    ui.padSlide = overlay.querySelector('.rp-pad-slide');
    ui.padJump = overlay.querySelector('.rp-pad-jump');
    ui.jumpHint = overlay.querySelector('.rp-jump-hint');
    ui.cardWrap = overlay.querySelector('.rp-card-wrap');
    ui.card = overlay.querySelector('.rp-card');

    W3 = buildWorld3D(canvas);
    run.gl = !!W3;

    ui.mute.addEventListener('click', function (e) {
      e.stopPropagation();
      muted = !muted;
      renderHud();
    });
    ui.close.addEventListener('click', function (e) {
      e.stopPropagation();
      close();
    });

    function bindPad(btn, fnDown, fnUp) {
      if (!btn) return;
      btn.addEventListener('pointerdown', function (e) {
        e.stopPropagation();
        e.preventDefault();
        btn.classList.add('is-active');
        fnDown();
      });
      var up = function () {
        btn.classList.remove('is-active');
        if (fnUp) fnUp();
      };
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('pointerleave', up);
    }
    bindPad(ui.padLeft, function () { steerScreen(-1); });
    bindPad(ui.padRight, function () { steerScreen(1); });
    bindPad(ui.padSlide, function () { run.holding = false; triggerSlide(); });
    bindPad(ui.padJump, function () { run.holding = true; triggerJump(); }, function () { run.holding = false; });

    // Subway Surfers 4-way swipe + tap-to-jump / hold-to-glide on 3D canvas
    var ptr = { id: null, x0: 0, y0: 0, swiped: false, holdTimer: 0 };
    canvas.addEventListener('pointerdown', function (e) {
      if (run.phase !== 'playing') return;
      e.preventDefault();
      ptr.id = e.pointerId;
      ptr.x0 = e.clientX;
      ptr.y0 = e.clientY;
      ptr.swiped = false;
      run.holding = true;
    });
    canvas.addEventListener('pointermove', function (e) {
      if (ptr.id !== e.pointerId || ptr.swiped || run.phase !== 'playing') return;
      var dx = e.clientX - ptr.x0;
      var dy = e.clientY - ptr.y0;
      if (Math.abs(dx) < 26 && Math.abs(dy) < 26) return;
      ptr.swiped = true;
      if (Math.abs(dx) > Math.abs(dy)) {
        run.holding = false;
        steerScreen(dx > 0 ? 1 : -1);
      } else if (dy < 0) {
        triggerJump();
      } else {
        run.holding = false;
        triggerSlide();
      }
    });
    var endPtr = function (e) {
      if (ptr.id !== e.pointerId) return;
      if (!ptr.swiped && run.phase === 'playing') {
        triggerJump();
      }
      ptr.id = null;
      run.holding = false;
    };
    canvas.addEventListener('pointerup', endPtr);
    canvas.addEventListener('pointercancel', endPtr);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', resizeCanvas);
    return overlay;
  }

  function onKeyDown(e) {
    if (!run.open) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (run.phase === 'start' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); startRun(0); return; }
    if (run.phase === 'checkpoint' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); startRun(run.checkpoint); return; }
    if (run.phase !== 'playing') return;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      if (!e.repeat) steerScreen(-1);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      if (!e.repeat) steerScreen(1);
    } else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      if (!e.repeat) triggerJump();
      run.holding = true;
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      if (!e.repeat) { run.holding = false; triggerSlide(); }
    }
  }
  function onKeyUp(e) {
    if (!run.open) return;
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') run.holding = false;
  }

  function resizeCanvas() {
    if (!canvas || !overlay || overlay.hidden) return;
    var r = overlay.getBoundingClientRect();
    var w = Math.max(320, Math.round(r.width));
    var h = Math.max(320, Math.round(r.height));
    if (W3) W3.resize(w, h);
  }

  function renderHud() {
    if (!ui.hearts) return;
    var hHtml = '';
    for (var i = 0; i < 3; i++) {
      hHtml += '<span class="rp-heart' + (i >= run.hearts ? ' is-lost' : '') + '">♥</span>';
    }
    ui.hearts.innerHTML = hHtml;

    var sHtml = '';
    for (var j = 0; j < 3; j++) {
      sHtml += '<span class="rp-spark-pip' + (run.sparks[j] ? ' is-on' : '') + '"></span>';
    }
    ui.sparks.innerHTML = sHtml;

    if (ui.coinNum) ui.coinNum.textContent = String(run.score);

    var pct = Math.max(0, Math.min(1, run.dist / COURSE_LEN));
    ui.fill.style.width = (pct * 100).toFixed(1) + '%';
    var meters = Math.max(0, Math.round((1 - pct) * 300));
    ui.dist.textContent = meters + ' m';
    ui.mute.innerHTML = isMuted()
      ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>'
      : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
  }

  function renderCard() {
    if (!ui.cardWrap || !ui.card) return;
    if (run.phase === 'playing') {
      ui.cardWrap.hidden = true;
      ui.controls.hidden = false;
      return;
    }
    ui.controls.hidden = true;
    ui.cardWrap.hidden = false;

    if (run.phase === 'start') {
      ui.card.innerHTML = ''
        + '<div class="rp-kicker">Station 21 · 3D Rooftop Chase</div>'
        + '<h2 class="rp-title">The Rooftop Pursuit</h2>'
        + '<p class="rp-desc">Sparks erupt from the narrow house! Weave across three rooftop lanes and catch the hooded scout before the clock tower.</p>'
        + '<div class="rp-gestures">'
        +   '<div class="rp-g-chip"><b>Swipe ◀ ▶</b><span>Switch Lane</span></div>'
        +   '<div class="rp-g-chip"><b>Swipe ↑ / Tap</b><span>Jump · Flip ×2</span></div>'
        +   '<div class="rp-g-chip"><b>Hold ↑</b><span>Cloak Glide</span></div>'
        +   '<div class="rp-g-chip"><b>Swipe ↓</b><span>Slide / Drop</span></div>'
        + '</div>'
        + (run.gl ? '' : '<p class="rp-desc" style="color:#f5b89a;font-size:0.86rem;">WebGL unavailable on this screen — switch to another browser or enable hardware graphics.</p>')
        + '<button type="button" class="rp-btn-primary rp-act-start">✦ Start Chase</button>';
      ui.card.querySelector('.rp-act-start').addEventListener('click', function () { startRun(0); });
    } else if (run.phase === 'checkpoint') {
      ui.card.innerHTML = ''
        + '<div class="rp-kicker">Caught in the Smoke</div>'
        + '<h2 class="rp-title">Hold the Trail</h2>'
        + '<p class="rp-desc">The scout slipped out of sight through the soot. Catch your breath and dash from the last roof checkpoint.</p>'
        + '<button type="button" class="rp-btn-primary rp-act-retry">↺ Retry from Checkpoint</button>';
      ui.card.querySelector('.rp-act-retry').addEventListener('click', function () { startRun(run.checkpoint); });
    } else if (run.phase === 'won') {
      var st = run.lastStats || { timeSec: 25, sparks: 3, coins: run.score, hits: 0 };
      var timeStr = st.timeSec.toFixed(1) + 's';
      var btnHtml = run.fromQR
        ? (run.pushed
            ? '<div class="rp-sync-status">✦ Signal sent! Look back at your laptop ✦</div>'
              + '<button type="button" class="rp-btn-secondary rp-act-again">↺ Play Again</button>'
            : '<button type="button" class="rp-btn-primary rp-act-finish">✓ Finish &amp; Return to Laptop</button>'
              + '<button type="button" class="rp-btn-secondary rp-act-again">↺ Play Again</button>')
        : '<button type="button" class="rp-btn-primary rp-act-finish">✓ Claim Main Reward</button>'
          + '<button type="button" class="rp-btn-secondary rp-act-again">↺ Play Again</button>';
      ui.card.innerHTML = ''
        + '<div class="rp-kicker">Bonus Relic Won</div>'
        + '<h2 class="rp-title">Scout Caught!</h2>'
        + '<img class="rp-relic-art" src="' + BONUS_RELIC.image + '" alt="' + BONUS_RELIC.name + '">'
        + '<div class="rp-relic-name">' + BONUS_RELIC.name + '</div>'
        + '<p class="rp-desc">' + (st.hits === 0 ? 'Flawless chase across the burning roofs!' : 'Cornered at the clock tower parapet!') + '</p>'
        + '<div class="rp-stats">'
        +   '<div class="rp-stat"><b>' + timeStr + '</b><span>Chase Time</span></div>'
        +   '<div class="rp-stat"><b>' + st.sparks + ' / 3</b><span>Sparks</span></div>'
        +   '<div class="rp-stat"><b>✦ ' + (st.coins != null ? st.coins : run.score) + '</b><span>Coins</span></div>'
        + '</div>'
        + btnHtml;

      var fin = ui.card.querySelector('.rp-act-finish');
      if (fin) {
        fin.addEventListener('click', function () { finishVictory(); });
      }
      var ag = ui.card.querySelector('.rp-act-again');
      if (ag) {
        ag.addEventListener('click', function () { startRun(0); });
      }
    }
  }

  function finishVictory() {
    var stats = run.lastStats || {
      timeSec: +(run.elapsed || 0).toFixed(1),
      sparks: run.sparks.filter(Boolean).length,
      coins: run.score,
      hits: run.hits
    };
    if (run.fromQR) {
      run.pushed = true;
      var finBtn = ui.card && ui.card.querySelector('.rp-act-finish');
      if (finBtn) { finBtn.disabled = true; finBtn.textContent = 'Sending signal to your laptop…'; }
      pushCompletionToCloud(stats).then(function () {
        renderCard();
      });
    } else {
      saveLocalCompletion(stats);
      var cb = run.onDone;
      close();
      if (typeof cb === 'function') cb(stats);
    }
  }

  function steerScreen(dir) {
    if (run.phase !== 'playing') return;
    // Flip horizontal sense automatically when 180-deg Lens Flip is inverted so swipe left always goes visual left!
    var worldDelta = run.flipK > 0.5 ? -dir : dir;
    var nextLane = Math.max(0, Math.min(2, run.lane + worldDelta));
    if (nextLane !== run.lane) {
      run.lane = nextLane;
      tone('lane');
      if (W3) W3.spawnBurst(run.x, run.y + 0.25, -run.dist, 0xf6d58c, 6, 2.2);
      if (!run.hintDimmed && ui.jumpHint) { run.hintDimmed = true; ui.jumpHint.classList.add('is-dim'); }
    }
  }

  function doJump() {
    run.vy = 9.2;
    run.onGround = false;
    run.coyote = 0;
    run.slideT = 0;
    run.jumpsUsed = 1;
    tone('jump');
    if (W3) W3.spawnBurst(run.x, run.y + 0.15, -run.dist, 0xf6d58c, 8, 2.6);
    if (!run.hintDimmed && ui.jumpHint) { run.hintDimmed = true; ui.jumpHint.classList.add('is-dim'); }
  }

  function triggerJump() {
    if (run.phase !== 'playing') return;
    if (run.onGround || run.coyote > 0) {
      doJump();
      return;
    }
    if (run.jumpsUsed < 2) {
      run.vy = 8.4;
      run.jumpsUsed = 2;
      run.slideT = 0;
      run.flipAnimT = 0.44;
      tone('djump');
      if (W3) {
        W3.triggerHalo();
        W3.spawnBurst(run.x, run.y + 0.25, -run.dist, 0xffe8a8, 12, 3.4);
      }
      return;
    }
    run.jumpBuf = 0.14;
  }

  function triggerSlide() {
    if (run.phase !== 'playing') return;
    run.slideT = 0.62;
    if (!run.onGround && run.vy > -14.5) run.vy = -14.5; // Subway Surfers fast-drop!
    tone('slide');
    if (W3) W3.spawnBurst(run.x, run.y + 0.2, -run.dist, 0xd9b578, 6, 2.0);
  }

  function startRun(startD) {
    try { sessionStorage.removeItem('eclipse_pending_bonus_seal'); } catch (e) {}
    run.phase = 'playing';
    run.dist = Math.max(0, startD || 0);
    run.lane = 1;
    run.x = LANES[1];
    if (startD === 0) {
      run.elapsed = 0;
      run.hits = 0;
      run.score = 0;
      coinCombo = 0;
      run.sparks = [false, false, false];
      run.coinsGot = {};
      run.checkpoint = 0;
    } else {
      for (var k = 0; k < SPARKS_COURSE.length; k++) {
        if (SPARKS_COURSE[k].d < run.dist) run.sparks[k] = true;
      }
    }
    var r = nextRoofFrom(run.dist);
    run.y = r.y;
    run.vy = 0;
    run.onGround = true;
    run.jumpsUsed = 0;
    run.holding = false;
    run.coyote = 0.11;
    run.jumpBuf = 0;
    run.slideT = 0;
    run.boostT = 0;
    run.invulnT = 0;
    run.hitBlinkT = 0;
    run.shakeT = 0;
    run.flipAnimT = 0;
    run.hearts = 3;
    run.flipK = inFlipZone(run.dist) ? 1 : 0;
    run.flipWas = !!run.flipK;
    run.pushed = false;
    run.camX = run.x * 0.5;
    run.camY = run.y + 3.6;
    if (ui.flip) ui.flip.classList.remove('is-on');
    if (ui.flipVignette) ui.flipVignette.style.opacity = '0';
    renderHud();
    renderCard();
    updateScene(0.016);
  }

  function takeHit(fallGap) {
    if (run.invulnT > 0 || run.phase !== 'playing') return;
    run.hearts = Math.max(0, run.hearts - 1);
    run.hits += 1;
    run.invulnT = 1.45;
    run.hitBlinkT = 1.45;
    run.shakeT = 0.35;
    tone('hit');
    vibe(42);
    if (W3) W3.spawnBurst(run.x, run.y + 0.9, -run.dist, 0xff7b54, 18, 4.4);
    if (run.hearts <= 0) {
      run.phase = 'checkpoint';
      renderHud();
      renderCard();
      return;
    }
    if (fallGap) {
      var nr = nextRoofFrom(run.dist + 2.5);
      run.dist = Math.max(run.dist, nr.d0 + 2.0);
      run.y = nr.y;
      run.vy = 0;
      run.onGround = true;
      run.jumpsUsed = 0;
    }
    renderHud();
  }

  function winRun() {
    if (run.phase === 'won') return;
    run.phase = 'won';
    run.flipK = 0;
    if (ui.flip) ui.flip.classList.remove('is-on');
    if (ui.flipVignette) ui.flipVignette.style.opacity = '0';
    run.lastStats = {
      timeSec: +Math.max(1, run.elapsed).toFixed(1),
      sparks: run.sparks.filter(Boolean).length,
      coins: run.score,
      hits: run.hits
    };
    saveLocalCompletion(run.lastStats);
    tone('win');
    vibe([25, 45, 45]);
    if (W3) {
      W3.spawnBurst(run.x, run.y + 1.4, -run.dist - 2.0, 0xffe292, 32, 6.2);
      W3.spawnBurst(run.x - 1.5, run.y + 2.1, -run.dist - 2.4, 0xffa64d, 22, 5.2);
    }
    renderHud();
    renderCard();
  }

  function safeScoutLane(atD, fallback) {
    for (var off = 0; off <= 2; off++) {
      var lTry = (fallback + off) % 3;
      var bad = false;
      for (var hi = 0; hi < HAZARDS.length; hi++) {
        var hz = HAZARDS[hi];
        var sp = hz.span || 1;
        if (Math.abs(hz.d - atD) < 3.6 && lTry >= hz.lane && lTry < hz.lane + sp) {
          bad = true; break;
        }
      }
      if (!bad) return lTry;
    }
    return fallback;
  }

  function step(dt) {
    if (run.phase !== 'playing') {
      run.elapsed += dt;
      return;
    }
    run.elapsed += dt;

    for (var cp = CHECKPOINTS.length - 1; cp >= 0; cp--) {
      if (run.dist >= CHECKPOINTS[cp] && CHECKPOINTS[cp] > run.checkpoint) {
        run.checkpoint = CHECKPOINTS[cp];
        break;
      }
    }

    if (run.boostT > 0) run.boostT = Math.max(0, run.boostT - dt);
    if (run.invulnT > 0) run.invulnT = Math.max(0, run.invulnT - dt);
    if (run.hitBlinkT > 0) run.hitBlinkT = Math.max(0, run.hitBlinkT - dt);
    if (run.slideT > 0) run.slideT = Math.max(0, run.slideT - dt);
    if (run.jumpBuf > 0) run.jumpBuf = Math.max(0, run.jumpBuf - dt);
    if (run.shakeT > 0) run.shakeT = Math.max(0, run.shakeT - dt);
    if (run.flipAnimT > 0) run.flipAnimT = Math.max(0, run.flipAnimT - dt);

    // Smooth lateral lane interpolation
    var targetX = LANES[run.lane];
    run.x += (targetX - run.x) * Math.min(1, dt * 15.5);

    // Forward speed progression
    var speed = 13.8 + Math.min(4.4, run.dist * 0.012) + (run.boostT > 0 ? 5.2 : 0);
    var prevDist = run.dist;
    run.dist += speed * dt;

    // Vertical physics (y is UP)
    var rNow = roofAt(run.dist);
    var surfY = rNow ? rNow.y : -99;
    var grav = 24.5;
    if (!run.onGround && run.holding && run.vy < 0) {
      grav = 7.2; // Cloak glide
    }
    var prevY = run.y;
    run.vy -= grav * dt;
    if (!run.onGround && run.holding && run.vy < -2.3) run.vy = -2.3;
    run.y += run.vy * dt;

    if (rNow && prevY >= surfY - 0.35 && run.y <= surfY && run.vy <= 0) {
      if (!run.onGround && W3) W3.spawnBurst(run.x, surfY + 0.08, -run.dist, 0xd8c49c, 6, 1.8);
      run.y = surfY;
      run.vy = 0;
      run.onGround = true;
      run.coyote = 0.12;
      run.jumpsUsed = 0;
      if (run.jumpBuf > 0) { run.jumpBuf = 0; doJump(); }
    } else if (rNow && run.onGround && Math.abs(run.y - surfY) <= 0.25) {
      run.y = surfY;
      run.coyote = 0.12;
    } else {
      if (run.onGround) run.onGround = false;
      if (run.coyote > 0) run.coyote = Math.max(0, run.coyote - dt);
    }

    // Gap fall rescue
    if (run.y < -3.6) {
      takeHit(true);
      return;
    }

    // Spark pickups
    for (var sp = 0; sp < SPARKS_COURSE.length; sp++) {
      var sk = SPARKS_COURSE[sp];
      if (!run.sparks[sp] && Math.abs(run.dist - sk.d) < 1.35 && Math.abs(run.x - LANES[sk.lane]) < 1.05 && Math.abs((run.y + 0.9) - ((roofAt(sk.d) ? roofAt(sk.d).y : 0) + sk.yOff)) < 1.35) {
        run.sparks[sp] = true;
        run.boostT = 2.3;
        tone('spark');
        vibe(18);
        if (W3) W3.spawnBurst(LANES[sk.lane], run.y + 1.1, -sk.d, 0xffe896, 20, 4.6);
      }
    }

    // Brass coin pickups
    for (var ci = 0; ci < COINS_COURSE.length; ci++) {
      var cn = COINS_COURSE[ci];
      if (!run.coinsGot[cn.id] && Math.abs(run.dist - cn.d) < 1.15 && Math.abs(run.x - LANES[cn.lane]) < 0.98 && Math.abs((run.y + 0.85) - cn.y) < 1.25) {
        run.coinsGot[cn.id] = true;
        run.score += 1;
        tone('coin');
        if (W3) W3.spawnBurst(LANES[cn.lane], cn.y, -cn.d, 0xffd97a, 8, 2.5);
      }
    }

    // 3-Lane Hazard collisions
    var pBot = run.y + 0.08;
    var pTop = run.y + (run.slideT > 0 ? 0.78 : 1.62);
    for (var hi = 0; hi < HAZARDS.length; hi++) {
      var hz = HAZARDS[hi];
      if (Math.abs(hz.d - run.dist) > 0.78) continue;
      var span = hz.span || 1;
      var hitLane = false;
      for (var sl = 0; sl < span; sl++) {
        var lx = LANES[Math.min(2, hz.lane + sl)];
        if (Math.abs(run.x - lx) < 0.86) { hitLane = true; break; }
      }
      if (!hitLane) continue;

      var rH = roofAt(hz.d);
      var base = rH ? rH.y : 0;
      var hBot, hTop;
      if (hz.kind === 'beam') {
        hBot = base + 1.08; // open below 1.08 -> clean slide clears!
        hTop = base + 2.45;
      } else if (hz.kind === 'dormer') {
        hBot = base;
        hTop = base + 2.9;
      } else {
        hBot = base;
        hTop = base + (hz.kind === 'chimney' ? 1.02 : 0.96);
      }
      if (pTop > hBot + 0.04 && pBot < hTop - 0.04) {
        takeHit(false);
        break;
      }
    }

    // 180-degree Lens Flip camera roll transition
    var wantFlip = inFlipZone(run.dist) ? 1 : 0;
    if (wantFlip && !run.flipWas) { tone('flip'); }
    run.flipWas = !!wantFlip;
    run.flipK += (wantFlip - run.flipK) * Math.min(1, dt * 5.8);
    var showWarn = nearFlipWarn(run.dist) || wantFlip;
    if (ui.flip) {
      var bTxt = nearFlipWarn(run.dist) ? '◐ LENS FLIP INCOMING · 180°' : '◐ INVERTED PROJECTION · 180°';
      if (ui.flip.textContent !== bTxt) ui.flip.textContent = bTxt;
      ui.flip.classList.toggle('is-on', showWarn);
    }
    if (ui.flipVignette) {
      ui.flipVignette.style.opacity = run.flipK > 0.03 ? (run.flipK * 0.88).toFixed(2) : '0';
    }

    if (prevDist < COURSE_LEN && run.dist >= COURSE_LEN) {
      winRun();
      return;
    }
    renderHud();
  }

  // ---- Animate 3D Characters, Collectibles, Lighting & Chase Camera ----
  function updateScene(dt) {
    if (!W3) return;
    var T = W3.T;
    var t = run.elapsed;
    var playing = run.phase === 'playing';
    var playerZ = -run.dist;

    // 1. Animate Hermes (3D sprinting, lane bank, jump tuck, double-jump somersault, cloak glide, slide duck)
    W3.playerRig.position.set(run.x, run.y, playerZ);
    var blinkHide = playing && run.hitBlinkT > 0 && Math.floor(run.hitBlinkT * 14) % 2 === 0;
    W3.hermesPivot.visible = !blinkHide;

    var bankTilt = (LANES[run.lane] - run.x) * -0.19;
    if (playing && run.slideT > 0) {
      // Dramatic low slide/roll pose
      W3.hermesPivot.position.set(0, -0.34, 0);
      W3.hermesPivot.rotation.set(0.72, 0, bankTilt);
      W3.hermesPivot.scale.set(1.06, 0.72, 1.06);
    } else if (playing && run.flipAnimT > 0) {
      // 360-deg front flip during double-jump!
      var fu = 1 - run.flipAnimT / 0.44;
      W3.hermesPivot.position.set(0, 0.25 * Math.sin(fu * Math.PI), 0);
      W3.hermesPivot.rotation.set(-fu * Math.PI * 2, 0, bankTilt);
      W3.hermesPivot.scale.set(1, 1, 1);
    } else if (playing && !run.onGround) {
      var glideSpread = (run.holding && run.vy < 0) ? 1 : 0;
      W3.hermesPivot.position.set(0, 0, 0);
      W3.hermesPivot.rotation.set(glideSpread ? -0.18 : 0.14, 0, bankTilt);
      W3.hermesPivot.scale.set(1, 1, 1);
    } else {
      var bobY = playing ? Math.abs(Math.sin(t * 15)) * 0.085 : Math.sin(t * 2.2) * 0.025;
      W3.hermesPivot.position.set(0, bobY, 0);
      W3.hermesPivot.rotation.set(playing ? -0.15 : 0, 0, bankTilt);
      W3.hermesPivot.scale.set(1, 1, 1);
    }

    var HM = W3.HM;
    if (HM) {
      var stride = playing ? (run.onGround ? Math.sin(t * 15) : 0.65) : Math.sin(t * 2) * 0.08;
      if (HM.legL) {
        HM.legL.position.z = stride * 0.24;
        HM.legL.position.y = Math.max(0, stride) * 0.16;
        HM.legL.rotation.x = stride * 0.7;
      }
      if (HM.legR) {
        HM.legR.position.z = -stride * 0.24;
        HM.legR.position.y = Math.max(0, -stride) * 0.16;
        HM.legR.rotation.x = -stride * 0.7;
      }
      if (HM.armL) {
        HM.armL.rotation.x = W3.baseArmLx - stride * 0.55;
      }
      if (HM.armR) {
        HM.armR.rotation.x = W3.baseArmRx + stride * 0.55;
      }
      if (HM.staff) {
        HM.staff.rotation.x = -stride * 0.22;
      }
      if (HM.cloak) {
        HM.cloak.rotation.x = playing ? (0.14 + Math.abs(stride) * 0.06) : 0.02;
      }
    }

    // Jump halo decay
    W3.stepHalo(dt);
    var ht = W3.getHaloT();
    if (ht > 0) {
      var p = 1 - ht / 0.45;
      W3.jumpHalo.scale.setScalar(0.8 + p * 1.4);
      W3.jumpHalo.material.opacity = (1 - p) * 0.85;
    } else {
      W3.jumpHalo.material.opacity = 0;
    }

    // 2. Animate fleeing Hooded Scout (visibly ahead, weaving safe lanes, clutching Spyglass!)
    var pct = Math.max(0, Math.min(1, run.dist / COURSE_LEN));
    var desiredGap = run.phase === 'start'
      ? 6.2
      : (run.phase === 'won' ? 1.45 : (14.5 * (1 - pct * 0.84) - run.sparks.filter(Boolean).length * 1.1));
    desiredGap = Math.max(1.4, desiredGap);
    var scoutD = Math.min(COURSE_LEN + 0.5, run.dist + desiredGap);
    var scRoof = nextRoofFrom(scoutD);
    var targetScoutLane = safeScoutLane(scoutD + 4.5, Math.floor((scoutD / 18) + 1) % 3);
    var targetScoutX = LANES[targetScoutLane];
    run.scoutX += (targetScoutX - run.scoutX) * Math.min(1, dt * 4.5);
    var onScoutRoof = roofAt(scoutD);
    var targetScoutY = onScoutRoof ? onScoutRoof.y : (scRoof.y + Math.sin(((scoutD - (scRoof.d0 - 5.2)) / 5.2) * Math.PI) * 1.35);
    run.scoutY += (targetScoutY - run.scoutY) * Math.min(1, dt * 12);
    W3.scoutRig.position.set(run.scoutX, run.scoutY, -scoutD);
    if (W3.raider) {
      W3.raider.rotation.z = (targetScoutX - run.scoutX) * -0.15;
      if (run.phase === 'won') {
        W3.raider.rotation.y += (Math.PI - W3.raider.rotation.y) * Math.min(1, dt * 6);
      } else {
        W3.raider.rotation.y = 0;
      }
      if (W3.raider.userData && W3.raider.userData.update) {
        try { W3.raider.userData.update(t); } catch (e) {}
      }
    }
    if (playing && Math.random() < 0.35) {
      W3.spawnBurst(run.scoutX, run.scoutY + 0.4, -scoutD + 0.3, 0xff8a40, 1, 0.9);
    }

    // 3. Spin coins (single InstancedMesh), Sparks, Windmill sails, Braziers, Checkpoints
    var cd = W3.coinDummy;
    for (var ci = 0; ci < COINS_COURSE.length; ci++) {
      var cn = COINS_COURSE[ci];
      if (run.coinsGot[cn.id]) {
        cd.position.set(0, -99, 0);
        cd.scale.setScalar(0.001);
      } else {
        cd.position.set(LANES[cn.lane], cn.y + Math.sin(t * 4.2 + ci * 0.6) * 0.12, -cn.d);
        cd.rotation.set(0, t * 3.4 + ci * 0.4, 0);
        cd.scale.setScalar(1);
      }
      cd.updateMatrix();
      W3.coinInst.setMatrixAt(ci, cd.matrix);
    }
    W3.coinInst.instanceMatrix.needsUpdate = true;
    for (var si = 0; si < W3.sparkMeshes.length; si++) {
      var sm = W3.sparkMeshes[si];
      if (run.sparks[sm.id]) {
        sm.grp.visible = false;
      } else {
        sm.grp.visible = true;
        sm.grp.position.y = sm.baseY + Math.sin(t * 3.6 + si) * 0.16;
        sm.ring1.rotation.y = t * 2.6;
        sm.ring2.rotation.x = t * 3.2;
      }
    }
    for (var fi = 0; fi < W3.fireCones.length; fi++) {
      W3.fireCones[fi].scale.y = 0.85 + 0.3 * Math.sin(t * 14 + fi * 1.9);
    }
    for (var bi = 0; bi < W3.flameMeshes.length; bi++) {
      var flm = W3.flameMeshes[bi];
      flm.scale.set(1, 0.85 + 0.32 * Math.sin(t * 16 + bi), 1);
    }
    for (var cpi = 0; cpi < W3.cpGlows.length; cpi++) {
      var cg = W3.cpGlows[cpi];
      var lit = run.checkpoint >= cg.cp;
      cg.orb.rotation.y = t * 2.2;
      cg.halo.material.opacity = lit ? 0.9 : 0.45;
    }
    W3.windmillBlades.rotation.z = t * 0.42;

    // 4. Keep lights, sky, moon & stars anchored around player progress
    W3.skyDome.position.set(0, 0, playerZ);
    W3.starsPts.position.set(0, 0, playerZ);
    W3.moonGroup.position.set(W3.camera.aspect < 0.78 ? 6.5 : 16, W3.camera.aspect < 0.78 ? 20 : 25, playerZ - 95);
    W3.moonLight.position.set(run.x + 12, run.y + 24, playerZ + 10);
    W3.moonLight.target.position.set(run.x, run.y, playerZ - 14);
    W3.moonLight.target.updateMatrixWorld();
    W3.hermesLight.position.set(run.x, run.y + 1.85, playerZ - 0.5);

    W3.updateParticles(dt);

    // 5. Dynamic Over-the-Shoulder Chase Camera + 180° Lens Flip Roll
    var aspect = W3.camera.aspect || 1;
    var baseFov = aspect < 0.78 ? 64 : 54;
    var targetFov = baseFov + (run.boostT > 0 ? 7.5 : 0);
    run.camFov += (targetFov - run.camFov) * Math.min(1, dt * 6);
    if (Math.abs(W3.camera.fov - run.camFov) > 0.05) {
      W3.camera.fov = run.camFov;
      W3.camera.updateProjectionMatrix();
    }

    var trackBaseY = roofAt(run.dist) ? roofAt(run.dist).y : nextRoofFrom(run.dist).y;
    var airLift = Math.max(0, run.y - trackBaseY);
    var desiredCamX = run.x * 0.54;
    var desiredCamY = (aspect < 0.78 ? 4.15 : 3.5) + trackBaseY * 0.65 + airLift * 0.42;
    run.camX += (desiredCamX - run.camX) * Math.min(1, dt * 7.5);
    run.camY += (desiredCamY - run.camY) * Math.min(1, dt * 7.0);

    var shakeX = run.shakeT > 0 ? Math.sin(t * 62) * run.shakeT * 0.42 : 0;
    var shakeY = run.shakeT > 0 ? Math.cos(t * 54) * run.shakeT * 0.32 : 0;
    var camBack = aspect < 0.78 ? 8.6 : 6.7;
    if (run.phase === 'start') camBack += 1.0;

    W3.camera.position.set(run.camX + shakeX, run.camY + shakeY, playerZ + camBack);
    var flipAng = run.flipK * Math.PI;
    W3.camera.up.set(Math.sin(flipAng), Math.cos(flipAng), 0);
    W3.camera.lookAt(run.x * 0.34, trackBaseY + (aspect < 0.78 ? 1.25 : 1.55) + airLift * 0.2, playerZ - 15.5);

    W3.renderer.render(W3.scene, W3.camera);
  }

  function loop(now) {
    if (!run.open) return;
    run.raf = requestAnimationFrame(loop);
    var dt = run.lastT ? Math.min(0.05, Math.max(0.001, (now - run.lastT) / 1000)) : 0.016;
    run.lastT = now;
    step(dt);
    updateScene(dt);
  }

  function open(opts) {
    opts = opts || {};
    buildOverlay();
    run.fromQR = !!opts.fromQR;
    run.onDone = typeof opts.onDone === 'function' ? opts.onDone : null;
    run.open = true;
    run.phase = 'start';
    run.lastT = 0;
    run.dist = 0;
    run.lane = 1;
    run.x = LANES[1];
    run.y = 0;
    run.score = 0;
    run.hearts = 3;
    run.sparks = [false, false, false];
    run.coinsGot = {};
    run.flipK = 0;
    run.flipWas = false;
    run.pushed = false;
    run.scoutX = LANES[1];
    run.scoutY = 0;
    run.camX = 0;
    run.camY = 3.8;
    overlay.hidden = false;
    resizeCanvas();
    renderHud();
    renderCard();
    updateScene(0.016);
    cancelAnimationFrame(run.raf);
    run.raf = requestAnimationFrame(loop);
    var stBtn = ui.card && ui.card.querySelector('.rp-act-start');
    if (stBtn) setTimeout(function () { stBtn.focus({ preventScroll: true }); }, 40);
  }

  function close() {
    try { sessionStorage.removeItem('eclipse_pending_bonus_seal'); } catch (e) {}
    if (!run.open) return;
    run.open = false;
    cancelAnimationFrame(run.raf);
    run.raf = 0;
    run.holding = false;
    if (overlay) overlay.hidden = true;
  }

  // ---- Laptop Bridge inside #modal-camera-obscura ----
  function hideBridge() {
    clearInterval(bridgeTimer);
    bridgeTimer = 0;
    if (bridgeEl) bridgeEl.hidden = true;
  }

  function showBridge(opts) {
    opts = opts || {};
    ensureCss();
    wrapItemModal();
    var body = opts.modal && opts.modal.querySelector('.chasm3d-body');
    if (!body) { if (typeof opts.onSkip === 'function') opts.onSkip(); return; }
    if (localStorage.getItem(PURSUIT_DONE) === 'true') {
      if (typeof opts.onDone === 'function') opts.onDone();
      return;
    }
    if (!bridgeEl) {
      bridgeEl = document.createElement('div');
      bridgeEl.id = 's21-pursuit-bridge';
      bridgeEl.setAttribute('role', 'dialog');
      bridgeEl.setAttribute('aria-label', 'Bonus Chase');
      bridgeEl.innerHTML = ''
        + '<div class="rp-bridge-card">'
        +   '<div class="rp-kicker">Station 21 · Bonus Chase</div>'
        +   '<h3 class="rp-title">The Scout Bolts Across the Roofs</h3>'
        +   '<p class="rp-desc">Before claiming Fragment II, scan the <b>QR seal printed on your page “The Camera Obscura”</b> with your phone to chase the scout and win a <b>Bonus Relic</b>.</p>'
        +   '<div class="rp-bridge-badge"><span class="rp-bridge-dot"></span><span class="rp-bridge-msg">Waiting for your phone…</span></div>'
        +   '<div class="rp-bridge-actions">'
        +     '<button type="button" class="rp-btn-primary rp-br-play">▶ Play here on this screen</button>'
        +     '<button type="button" class="rp-btn-secondary rp-br-skip">Skip &amp; claim Fragment II →</button>'
        +   '</div>'
        + '</div>';
      body.appendChild(bridgeEl);
    }
    bridgeEl.hidden = false;
    var badge = bridgeEl.querySelector('.rp-bridge-badge');
    var msg = bridgeEl.querySelector('.rp-bridge-msg');
    if (badge) badge.classList.remove('is-done');
    if (msg) msg.textContent = 'Waiting for your phone…';

    var playBtn = bridgeEl.querySelector('.rp-br-play');
    var skipBtn = bridgeEl.querySelector('.rp-br-skip');
    playBtn.onclick = function () {
      open({
        fromQR: false,
        onDone: function () {
          hideBridge();
          if (typeof opts.onDone === 'function') opts.onDone();
        }
      });
    };
    skipBtn.onclick = function () {
      hideBridge();
      if (typeof opts.onSkip === 'function') opts.onSkip();
    };

    clearInterval(bridgeTimer);
    bridgeTimer = setInterval(function () {
      if (!bridgeEl || bridgeEl.hidden) { hideBridge(); return; }
      if (localStorage.getItem(PURSUIT_DONE) === 'true') {
        if (badge) badge.classList.add('is-done');
        if (msg) msg.textContent = '✦ Chase complete! Unlocking rewards…';
        hideBridge();
        if (typeof opts.onDone === 'function') opts.onDone();
        return;
      }
      var cfg = cloudConfig();
      if (!cfg) return;
      cloudPost(cfg, 'rpc/eclipse_latest_save', { p_seeker: getSeeker() })
        .then(function (res) {
          var p = res && res.progress;
          if (!p || p[PURSUIT_DONE] !== 'true') return;
          try {
            localStorage.setItem(PURSUIT_DONE, 'true');
            if (p[PURSUIT_STATS]) localStorage.setItem(PURSUIT_STATS, p[PURSUIT_STATS]);
          } catch (e) {}
          if (badge) badge.classList.add('is-done');
          if (msg) msg.textContent = '✦ Chase complete! Unlocking rewards…';
          setTimeout(function () {
            hideBridge();
            if (typeof opts.onDone === 'function') opts.onDone();
          }, 550);
        })
        .catch(function () {});
    }, 2500);
  }

  wrapItemModal();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wrapItemModal);
  }

  window.EclipseS21Pursuit = {
    open: open,
    close: close,
    showBridge: showBridge,
    hideBridge: hideBridge,
    bridgeOpen: function () { return !!(bridgeEl && !bridgeEl.hidden); },
    isDone: function () { return localStorage.getItem(PURSUIT_DONE) === 'true'; },
    getStats: function () { try { return JSON.parse(localStorage.getItem(PURSUIT_STATS) || 'null'); } catch (e) { return null; } },
    relic: BONUS_RELIC
  };

  window.__pursuit = {
    open: open,
    close: close,
    state: function () {
      return {
        open: run.open, gl: run.gl, phase: run.phase, fromQR: run.fromQR,
        lane: run.lane, dist: +run.dist.toFixed(1), x: +run.x.toFixed(2), y: +run.y.toFixed(2),
        vy: +run.vy.toFixed(2), onGround: run.onGround, jumpsUsed: run.jumpsUsed,
        slideT: +run.slideT.toFixed(2), hearts: run.hearts, hits: run.hits, score: run.score,
        checkpoint: run.checkpoint, sparks: run.sparks.slice(), flipK: +run.flipK.toFixed(2),
        pushed: run.pushed, done: localStorage.getItem(PURSUIT_DONE) === 'true'
      };
    },
    start: function () { startRun(0); },
    left: function () { steerScreen(-1); },
    right: function () { steerScreen(1); },
    setLane: function (idx) { run.lane = Math.max(0, Math.min(2, idx | 0)); run.x = LANES[run.lane]; },
    jump: triggerJump,
    slide: triggerSlide,
    setProgress: function (d) {
      run.dist = Math.max(0, Math.min(COURSE_LEN - 2, d));
      var r = nextRoofFrom(run.dist);
      run.y = r.y; run.vy = 0; run.onGround = true;
      run.flipK = inFlipZone(run.dist) ? 1 : 0;
      run.flipWas = !!run.flipK;
      if (ui.flip) ui.flip.classList.toggle('is-on', !!run.flipK);
      if (ui.flipVignette) ui.flipVignette.style.opacity = run.flipK > 0.03 ? (run.flipK * 0.88).toFixed(2) : '0';
      renderHud();
      updateScene(0.016);
    },
    triggerHit: function () { takeHit(false); },
    winNow: function () { run.sparks = [true, true, true]; winRun(); },
    finish: finishVictory,
    bridgeOpen: function () { return !!(bridgeEl && !bridgeEl.hidden); }
  };
})();
