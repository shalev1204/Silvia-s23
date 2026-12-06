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
      if (kind === 'jump') {
        o.type = 'triangle'; o.frequency.setValueAtTime(280, now); o.frequency.exponentialRampToValueAtTime(520, now + 0.11);
        g.gain.setValueAtTime(0.08, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        o.start(now); o.stop(now + 0.13);
      } else if (kind === 'djump') {
        o.type = 'sine'; o.frequency.setValueAtTime(480, now); o.frequency.exponentialRampToValueAtTime(840, now + 0.14);
        g.gain.setValueAtTime(0.09, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        o.start(now); o.stop(now + 0.16);
      } else if (kind === 'slide') {
        o.type = 'sawtooth'; o.frequency.setValueAtTime(160, now); o.frequency.exponentialRampToValueAtTime(90, now + 0.12);
        g.gain.setValueAtTime(0.04, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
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

  // ---- Course layout (deterministic, fair & readable) ----
  var COURSE_LEN = 4200;
  var CHECKPOINTS = [0, 1360, 2780];
  var FLIPS = [
    { start: 1520, end: 2060, warnAt: 1410 },
    { start: 2940, end: 3460, warnAt: 2840 }
  ];

  var ROOFS = [
    [0, 560, 0],
    [655, 1140, -24],
    [1235, 2240, 0],
    [2335, 2720, -20],
    [2815, 3660, 0],
    [3760, 4420, -18]
  ];

  // Kind: 'chimney' | 'embers' | 'line' (high beam/washline: slide under or double-jump over)
  var HAZARDS = [
    { x: 350, kind: 'chimney' },
    { x: 790, kind: 'line' },
    { x: 990, kind: 'embers' },
    { x: 1320, kind: 'chimney' },
    // 1410..1580 clean transition for Lens Flip 1
    { x: 1690, kind: 'chimney' },
    { x: 1870, kind: 'line' },
    // 2000..2130 clean transition out of Lens Flip 1
    { x: 2155, kind: 'embers' },
    { x: 2490, kind: 'line' },
    { x: 2635, kind: 'chimney' },
    // 2780 checkpoint, 2840..3010 clean transition for Lens Flip 2
    { x: 3110, kind: 'embers' },
    { x: 3290, kind: 'line' },
    // 3400..3530 clean transition out of Lens Flip 2
    { x: 3570, kind: 'chimney' },
    { x: 3920, kind: 'line' },
    { x: 4070, kind: 'embers' }
  ];

  var SPARKS_COURSE = [
    { id: 0, x: 900, dy: -82 },
    { id: 1, x: 2300, dy: -96 },
    { id: 2, x: 3420, dy: -84 }
  ];

  function roofAt(x) {
    for (var i = 0; i < ROOFS.length; i++) {
      if (x >= ROOFS[i][0] && x <= ROOFS[i][1]) return { x0: ROOFS[i][0], x1: ROOFS[i][1], dy: ROOFS[i][2] };
    }
    return null;
  }

  function nextRoofFrom(x) {
    for (var i = 0; i < ROOFS.length; i++) {
      if (ROOFS[i][1] > x) return { x0: Math.max(ROOFS[i][0], x), x1: ROOFS[i][1], dy: ROOFS[i][2] };
    }
    return { x0: ROOFS[ROOFS.length - 1][0], x1: ROOFS[ROOFS.length - 1][1], dy: ROOFS[ROOFS.length - 1][2] };
  }

  // ---- Runtime overlay & bridge ----
  var overlay = null, canvas = null, ctx = null;
  var bridgeEl = null, bridgeTimer = 0;
  var run = {
    open: false,
    fromQR: false,
    onDone: null,
    phase: 'start', // 'start' | 'playing' | 'checkpoint' | 'won'
    raf: 0,
    lastT: 0,
    elapsed: 0,
    x: 90,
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
    hearts: 3,
    hits: 0,
    checkpoint: 0,
    sparks: [false, false, false],
    flipK: 0,
    flipWas: false,
    lastBanner: '',
    particles: [],
    bgStars: [],
    lastStats: null,
    pushed: false,
    hintDimmed: false
  };

  for (var s = 0; s < 48; s++) {
    run.bgStars.push({ rx: ((s * 73) % 100) / 100, ry: ((s * 37) % 52) / 100, r: 0.7 + (s % 3) * 0.55, ph: s * 0.7 });
  }

  var ui = {};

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
      + '<header class="rp-hud">'
      +   '<div class="rp-hearts" aria-label="Lives"></div>'
      +   '<div class="rp-track-wrap">'
      +     '<div class="rp-track-labels"><span>Pursuit</span><span class="rp-dist">240 m</span></div>'
      +     '<div class="rp-track"><div class="rp-track-fill"></div></div>'
      +   '</div>'
      +   '<div class="rp-hud-right">'
      +     '<div class="rp-sparks" aria-label="Lens sparks"></div>'
      +     '<button type="button" class="rp-icon-btn rp-mute" aria-label="Toggle sound">🔊</button>'
      +     '<button type="button" class="rp-icon-btn rp-close" aria-label="Close">✕</button>'
      +   '</div>'
      + '</header>'
      + '<div class="rp-flip-banner" aria-live="polite">◐ LENS FLIP · 180°</div>'
      + '<div class="rp-controls" hidden>'
      +   '<button type="button" class="rp-slide-btn">↓ Slide</button>'
      +   '<div class="rp-jump-hint">↑ Tap Jump · Hold Glide</div>'
      + '</div>'
      + '<div class="rp-card-wrap"><div class="rp-card"></div></div>';
    document.body.appendChild(overlay);

    canvas = overlay.querySelector('.rp-canvas');
    ctx = canvas.getContext('2d');
    ui.hearts = overlay.querySelector('.rp-hearts');
    ui.dist = overlay.querySelector('.rp-dist');
    ui.fill = overlay.querySelector('.rp-track-fill');
    ui.sparks = overlay.querySelector('.rp-sparks');
    ui.mute = overlay.querySelector('.rp-mute');
    ui.close = overlay.querySelector('.rp-close');
    ui.flip = overlay.querySelector('.rp-flip-banner');
    ui.controls = overlay.querySelector('.rp-controls');
    ui.slideBtn = overlay.querySelector('.rp-slide-btn');
    ui.jumpHint = overlay.querySelector('.rp-jump-hint');
    ui.cardWrap = overlay.querySelector('.rp-card-wrap');
    ui.card = overlay.querySelector('.rp-card');

    ui.mute.addEventListener('click', function (e) {
      e.stopPropagation();
      muted = !muted;
      ui.mute.textContent = muted ? '🔇' : '🔊';
    });
    ui.close.addEventListener('click', function (e) {
      e.stopPropagation();
      close();
    });

    // Slide button
    ui.slideBtn.addEventListener('pointerdown', function (e) {
      e.stopPropagation();
      e.preventDefault();
      triggerSlide();
      ui.slideBtn.classList.add('is-active');
    });
    var releaseSlideBtn = function () { ui.slideBtn.classList.remove('is-active'); };
    ui.slideBtn.addEventListener('pointerup', releaseSlideBtn);
    ui.slideBtn.addEventListener('pointercancel', releaseSlideBtn);

    // Canvas gesture listeners: tap/hold = jump + double jump + glide; swipe down = slide
    var ptr = { id: null, y0: 0, swiped: false };
    canvas.addEventListener('pointerdown', function (e) {
      if (run.phase !== 'playing') return;
      e.preventDefault();
      ptr.id = e.pointerId;
      ptr.y0 = e.clientY;
      ptr.swiped = false;
      run.holding = true;
      triggerJump();
    });
    canvas.addEventListener('pointermove', function (e) {
      if (ptr.id !== e.pointerId || ptr.swiped || run.phase !== 'playing') return;
      if (e.clientY - ptr.y0 > 32) {
        ptr.swiped = true;
        run.holding = false;
        triggerSlide();
      }
    });
    var endPtr = function (e) {
      if (ptr.id === e.pointerId) { ptr.id = null; run.holding = false; }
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
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      if (!e.repeat) triggerJump();
      run.holding = true;
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      if (!e.repeat) triggerSlide();
    }
  }
  function onKeyUp(e) {
    if (!run.open) return;
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') run.holding = false;
  }

  function resizeCanvas() {
    if (!canvas || !overlay || overlay.hidden) return;
    var r = overlay.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(320, Math.round(r.width * dpr));
    canvas.height = Math.max(320, Math.round(r.height * dpr));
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

    var pct = Math.max(0, Math.min(1, run.x / COURSE_LEN));
    ui.fill.style.width = (pct * 100).toFixed(1) + '%';
    var meters = Math.max(0, Math.round((1 - pct) * 240));
    ui.dist.textContent = meters + ' m';
    ui.mute.textContent = isMuted() ? '🔇' : '🔊';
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
        + '<div class="rp-kicker">Station 21 · Rooftop Chase</div>'
        + '<h2 class="rp-title">The Rooftop Pursuit</h2>'
        + '<p class="rp-desc">Sparks erupt from the narrow house! The hooded scout bolts over the rooftops — catch them before the clock tower.</p>'
        + '<div class="rp-gestures">'
        +   '<div class="rp-g-chip"><b>Tap</b><span>Jump / ×2</span></div>'
        +   '<div class="rp-g-chip"><b>Hold</b><span>Cloak glide</span></div>'
        +   '<div class="rp-g-chip"><b>Swipe ↓</b><span>Slide low</span></div>'
        + '</div>'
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
      var st = run.lastStats || { timeSec: 60, sparks: 3, hits: 0 };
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
        +   '<div class="rp-stat"><b>' + st.hits + '</b><span>Hits Taken</span></div>'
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
    var stats = run.lastStats || { timeSec: +(run.elapsed || 0).toFixed(1), sparks: run.sparks.filter(Boolean).length, hits: run.hits };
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

  function startRun(startX) {
    try { sessionStorage.removeItem('eclipse_pending_bonus_seal'); } catch (e) {}
    run.phase = 'playing';
    run.x = Math.max(90, startX || 0);
    if (startX === 0) {
      run.elapsed = 0;
      run.hits = 0;
      run.sparks = [false, false, false];
      run.checkpoint = 0;
    } else {
      for (var k = 0; k < SPARKS_COURSE.length; k++) {
        if (SPARKS_COURSE[k].x < run.x) run.sparks[k] = true;
      }
    }
    var r = nextRoofFrom(run.x);
    run.y = r.dy;
    run.vy = 0;
    run.onGround = true;
    run.jumpsUsed = 0;
    run.holding = false;
    run.coyote = 0.1;
    run.jumpBuf = 0;
    run.slideT = 0;
    run.boostT = 0;
    run.invulnT = 1.0;
    run.hearts = 3;
    run.flipK = inFlipZone(run.x) ? 1 : 0;
    run.flipWas = false;
    run.particles = [];
    run.pushed = false;
    if (ui.flip) ui.flip.classList.remove('is-on');
    renderHud();
    renderCard();
  }

  function inFlipZone(x) {
    for (var i = 0; i < FLIPS.length; i++) {
      if (x >= FLIPS[i].start && x <= FLIPS[i].end) return true;
    }
    return false;
  }

  function nearFlipWarn(x) {
    for (var i = 0; i < FLIPS.length; i++) {
      if (x >= FLIPS[i].warnAt && x < FLIPS[i].start) return true;
    }
    return false;
  }

  function emit(x, y, color, count, speed) {
    for (var i = 0; i < count; i++) {
      var a = (Math.PI * 2 * i) / count + Math.random() * 0.6;
      var sp = speed * (0.45 + Math.random() * 0.75);
      run.particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: 0.45 + Math.random() * 0.3, max: 0.75, c: color });
    }
  }

  function doJump() {
    run.vy = -560;
    run.onGround = false;
    run.coyote = 0;
    run.slideT = 0;
    run.jumpsUsed = 1;
    tone('jump');
    emit(run.x, run.y - 6, '#f6d58c', 7, 90);
    if (!run.hintDimmed && ui.jumpHint) { run.hintDimmed = true; ui.jumpHint.classList.add('is-dim'); }
  }

  function triggerJump() {
    if (run.phase !== 'playing') return;
    if (run.onGround || run.coyote > 0) {
      doJump();
      return;
    }
    if (run.jumpsUsed < 2) {
      run.vy = -510;
      run.jumpsUsed = 2;
      run.slideT = 0;
      tone('djump');
      emit(run.x, run.y - 12, '#ffe8a8', 11, 130);
      return;
    }
    run.jumpBuf = 0.13;
  }

  function triggerSlide() {
    if (run.phase !== 'playing') return;
    run.slideT = 0.56;
    if (!run.onGround && run.vy < 180) run.vy = 260;
    tone('slide');
    emit(run.x - 10, run.y - 4, '#d9b578', 5, 70);
  }

  function takeHit(fallGap) {
    if (run.invulnT > 0 || run.phase !== 'playing') return;
    run.hearts = Math.max(0, run.hearts - 1);
    run.hits += 1;
    run.invulnT = 1.45;
    tone('hit');
    vibe(40);
    emit(run.x, run.y - 24, '#ff7b54', 14, 150);
    if (run.hearts <= 0) {
      run.phase = 'checkpoint';
      renderHud();
      renderCard();
      return;
    }
    if (fallGap) {
      var nr = nextRoofFrom(run.x + 24);
      run.x = Math.max(run.x, nr.x0 + 28);
      run.y = nr.dy;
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
    run.lastStats = {
      timeSec: +Math.max(1, run.elapsed).toFixed(1),
      sparks: run.sparks.filter(Boolean).length,
      hits: run.hits
    };
    saveLocalCompletion(run.lastStats);
    tone('win');
    vibe([25, 45, 45]);
    emit(run.x + 40, run.y - 36, '#ffe292', 24, 210);
    renderHud();
    renderCard();
  }

  function step(dt) {
    if (run.phase !== 'playing') return;
    run.elapsed += dt;

    // Update checkpoints
    for (var cp = CHECKPOINTS.length - 1; cp >= 0; cp--) {
      if (run.x >= CHECKPOINTS[cp] && CHECKPOINTS[cp] > run.checkpoint) {
        run.checkpoint = CHECKPOINTS[cp];
        break;
      }
    }

    if (run.boostT > 0) run.boostT = Math.max(0, run.boostT - dt);
    if (run.invulnT > 0) run.invulnT = Math.max(0, run.invulnT - dt);
    if (run.slideT > 0) run.slideT = Math.max(0, run.slideT - dt);
    if (run.jumpBuf > 0) run.jumpBuf = Math.max(0, run.jumpBuf - dt);

    var speed = 152 + Math.min(28, run.x * 0.0065) + (run.boostT > 0 ? 78 : 0);
    var prevX = run.x;
    run.x += speed * dt;

    // Vertical physics
    var rNow = roofAt(run.x);
    var surfY = rNow ? rNow.dy : 9999;
    var grav = 1480;
    if (!run.onGround && run.holding && run.vy > 0) {
      grav = 390; // Cloak glide
    }
    var prevY = run.y;
    run.vy += grav * dt;
    if (!run.onGround && run.holding && run.vy > 135) run.vy = 135;
    run.y += run.vy * dt;

    if (rNow && prevY <= surfY + 14 && run.y >= surfY && run.vy >= 0) {
      run.y = surfY;
      run.vy = 0;
      run.onGround = true;
      run.coyote = 0.11;
      run.jumpsUsed = 0;
      if (run.jumpBuf > 0) { run.jumpBuf = 0; doJump(); }
    } else if (rNow && run.onGround && Math.abs(run.y - surfY) <= 10) {
      run.y = surfY;
      run.coyote = 0.11;
    } else {
      if (run.onGround) run.onGround = false;
      if (run.coyote > 0) run.coyote = Math.max(0, run.coyote - dt);
    }

    // Gap fall safety
    if (run.y > 210) {
      takeHit(true);
      return;
    }

    // Spark collection
    for (var sp = 0; sp < SPARKS_COURSE.length; sp++) {
      var sk = SPARKS_COURSE[sp];
      if (!run.sparks[sp] && Math.abs(run.x - sk.x) < 26 && Math.abs((run.y - 24) - sk.dy) < 42) {
        run.sparks[sp] = true;
        run.boostT = 2.3;
        tone('spark');
        vibe(18);
        emit(sk.x, sk.dy, '#ffe896', 16, 160);
      }
    }

    // Hazard collisions
    var pH = run.slideT > 0 ? 22 : 46;
    var pTop = run.y - pH;
    var pBot = run.y - 2;
    for (var hi = 0; hi < HAZARDS.length; hi++) {
      var hz = HAZARDS[hi];
      if (Math.abs(hz.x - run.x) > 45) continue;
      var rH = roofAt(hz.x);
      var base = rH ? rH.dy : 0;
      var hLeft, hRight, hTop, hBot;
      if (hz.kind === 'line') {
        hLeft = hz.x - 24; hRight = hz.x + 24;
        hTop = base - 64; hBot = base - 28; // safe to slide under (player top at base - 22 > base - 28)!
      } else {
        hLeft = hz.x - 13; hRight = hz.x + 13;
        hTop = base - (hz.kind === 'chimney' ? 40 : 34); hBot = base;
      }
      if (run.x + 11 > hLeft && run.x - 11 < hRight && pBot > hTop + 3 && pTop < hBot - 2) {
        takeHit(false);
        break;
      }
    }

    // Lens Flip transition
    var wantFlip = inFlipZone(run.x) ? 1 : 0;
    if (wantFlip && !run.flipWas) { tone('flip'); }
    run.flipWas = !!wantFlip;
    run.flipK += (wantFlip - run.flipK) * Math.min(1, dt * 6.5);
    var showWarn = nearFlipWarn(run.x) || wantFlip;
    if (ui.flip) {
      var bTxt = nearFlipWarn(run.x) ? '◐ LENS FLIP INCOMING · 180°' : '◐ INVERTED PROJECTION · 180°';
      if (ui.flip.textContent !== bTxt) ui.flip.textContent = bTxt;
      ui.flip.classList.toggle('is-on', showWarn);
    }

    // Update particles
    for (var pi = run.particles.length - 1; pi >= 0; pi--) {
      var pt = run.particles[pi];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 120 * dt; pt.life -= dt;
      if (pt.life <= 0) run.particles.splice(pi, 1);
    }

    if (prevX < COURSE_LEN && run.x >= COURSE_LEN) {
      winRun();
      return;
    }
    renderHud();
  }

  function draw() {
    if (!ctx || !canvas) return;
    var W = canvas.width, H = canvas.height;
    ctx.save();
    ctx.clearRect(0, 0, W, H);

    // Sky backdrop (unflipped for stable horizon feel, then flip world layer around center)
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#090308');
    sky.addColorStop(0.55, '#220a14');
    sky.addColorStop(1, '#36121b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Apply Camera Obscura 180-deg Lens Flip rotation around viewport center
    ctx.translate(W / 2, H / 2);
    ctx.rotate(run.flipK * Math.PI);
    ctx.translate(-W / 2, -H / 2);

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var scale = Math.max(0.85, Math.min(1.3, W / (420 * dpr))) * dpr;
    var camX = run.x - W / (4.2 * scale);
    var baseY = H * 0.68;

    // Stars + crescent moon
    for (var i = 0; i < run.bgStars.length; i++) {
      var st = run.bgStars[i];
      var tw = 0.45 + 0.45 * Math.sin(run.elapsed * 2 + st.ph);
      ctx.fillStyle = 'rgba(255, 240, 200, ' + tw.toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(st.rx * W, st.ry * H, st.r * dpr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#f8df9c';
    ctx.beginPath();
    ctx.arc(W * 0.82, H * 0.2, 22 * dpr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#15060d';
    ctx.beginPath();
    ctx.arc(W * 0.82 + 8 * dpr, H * 0.2 - 4 * dpr, 20 * dpr, 0, Math.PI * 2);
    ctx.fill();

    // Far burning narrow house glow on left horizon + Renaissance skyline silhouette
    var farShift = (camX * 0.16) % (W + 240);
    ctx.fillStyle = 'rgba(18, 5, 11, 0.82)';
    for (var s = -1; s < 3; s++) {
      var sx = s * 460 * dpr - farShift;
      ctx.fillRect(sx + 20 * dpr, H * 0.56, 65 * dpr, H * 0.44);
      ctx.beginPath();
      ctx.arc(sx + 145 * dpr, H * 0.54, 42 * dpr, Math.PI, 0);
      ctx.lineTo(sx + 187 * dpr, H); ctx.lineTo(sx + 103 * dpr, H); ctx.fill();
      ctx.fillRect(sx + 230 * dpr, H * 0.48, 38 * dpr, H * 0.52);
      ctx.beginPath();
      ctx.moveTo(sx + 225 * dpr, H * 0.48); ctx.lineTo(sx + 249 * dpr, H * 0.39); ctx.lineTo(sx + 273 * dpr, H * 0.48);
      ctx.fill();
    }

    // World space transform
    ctx.save();
    ctx.translate(-camX * scale, baseY);
    ctx.scale(scale, scale);

    // Draw roofs
    for (var ri = 0; ri < ROOFS.length; ri++) {
      var rf = ROOFS[ri], x0 = rf[0], x1 = rf[1], dy = rf[2];
      // Building body
      var bGrad = ctx.createLinearGradient(0, dy, 0, dy + 320);
      bGrad.addColorStop(0, '#2a121b');
      bGrad.addColorStop(1, '#100409');
      ctx.fillStyle = bGrad;
      ctx.fillRect(x0, dy, x1 - x0, 340);

      // Slate roof ridge & golden edge trim
      ctx.fillStyle = '#3f1c26';
      ctx.fillRect(x0 - 4, dy - 7, x1 - x0 + 8, 9);
      ctx.fillStyle = '#d8b46a';
      ctx.fillRect(x0 - 4, dy - 7, x1 - x0 + 8, 2);

      // Warm lit attic windows every 120 units
      for (var wx = x0 + 36; wx < x1 - 40; wx += 118) {
        ctx.fillStyle = 'rgba(255, 198, 108, 0.25)';
        ctx.fillRect(wx, dy + 24, 18, 26);
        ctx.strokeStyle = 'rgba(216, 180, 106, 0.4)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(wx, dy + 24, 18, 26);
      }
    }

    // Checkpoint lanterns
    for (var ci = 1; ci < CHECKPOINTS.length; ci++) {
      var cx = CHECKPOINTS[ci], cr = roofAt(cx), cy = cr ? cr.dy : 0;
      ctx.strokeStyle = '#d8b46a';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - 52); ctx.stroke();
      ctx.fillStyle = run.checkpoint >= cx ? '#ffe498' : 'rgba(255, 224, 152, 0.45)';
      ctx.beginPath(); ctx.arc(cx, cy - 56, 6, 0, Math.PI * 2); ctx.fill();
    }

    // Clock Tower finish arch at COURSE_LEN
    var endR = roofAt(COURSE_LEN);
    var endY = endR ? endR.dy : -18;
    ctx.fillStyle = '#2d121a';
    ctx.fillRect(COURSE_LEN + 24, endY - 120, 68, 120);
    ctx.strokeStyle = '#f2cb78';
    ctx.lineWidth = 2;
    ctx.strokeRect(COURSE_LEN + 24, endY - 120, 68, 120);
    ctx.fillStyle = '#ffe9b2';
    ctx.beginPath(); ctx.arc(COURSE_LEN + 58, endY - 82, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#230b12'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(COURSE_LEN + 58, endY - 82); ctx.lineTo(COURSE_LEN + 58, endY - 93);
    ctx.moveTo(COURSE_LEN + 58, endY - 82); ctx.lineTo(COURSE_LEN + 67, endY - 82); ctx.stroke();

    // Hazards
    for (var hi = 0; hi < HAZARDS.length; hi++) {
      var hz = HAZARDS[hi], hr = roofAt(hz.x), hy = hr ? hr.dy : 0;
      if (hz.kind === 'chimney') {
        ctx.fillStyle = '#47212b';
        ctx.fillRect(hz.x - 13, hy - 40, 26, 40);
        ctx.fillStyle = '#d8b46a';
        ctx.fillRect(hz.x - 16, hy - 43, 32, 5);
      } else if (hz.kind === 'embers') {
        ctx.fillStyle = '#3c1821';
        ctx.fillRect(hz.x - 13, hy - 26, 26, 26);
        var fl = 1 + 0.18 * Math.sin(run.elapsed * 14 + hz.x);
        ctx.fillStyle = '#ff9248';
        ctx.beginPath();
        ctx.moveTo(hz.x - 10, hy - 26);
        ctx.quadraticCurveTo(hz.x, hy - 26 - 20 * fl, hz.x + 10, hy - 26);
        ctx.fill();
        ctx.fillStyle = '#ffe58f';
        ctx.beginPath();
        ctx.arc(hz.x, hy - 30, 5 * fl, 0, Math.PI * 2);
        ctx.fill();
      } else if (hz.kind === 'line') {
        // High beam + lantern rope so sliding clears underneath cleanly
        ctx.strokeStyle = '#9f7b4c';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(hz.x - 24, hy); ctx.lineTo(hz.x - 24, hy - 64);
        ctx.moveTo(hz.x + 24, hy); ctx.lineTo(hz.x + 24, hy - 64); ctx.stroke();
        ctx.fillStyle = '#602330';
        ctx.fillRect(hz.x - 26, hy - 64, 52, 34);
        ctx.strokeStyle = '#e7bd6f';
        ctx.strokeRect(hz.x - 26, hy - 64, 52, 34);
      }
    }

    // Sparks collectibles
    for (var sp = 0; sp < SPARKS_COURSE.length; sp++) {
      var sk = SPARKS_COURSE[sp];
      if (run.sparks[sp]) continue;
      var bob = Math.sin(run.elapsed * 5 + sp) * 5;
      ctx.fillStyle = 'rgba(255, 224, 130, 0.25)';
      ctx.beginPath(); ctx.arc(sk.x, sk.dy + bob, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe9a3';
      ctx.beginPath(); ctx.arc(sk.x, sk.dy + bob, 8, 0, Math.PI * 2); ctx.fill();
    }

    // Hooded Scout running ahead (gap visibly closes as progress nears 100%)
    var pct = Math.max(0, Math.min(1, run.x / COURSE_LEN));
    var scoutGap = 190 * (1 - pct * 0.85) - run.sparks.filter(Boolean).length * 16;
    var sx = Math.min(COURSE_LEN + 18, run.x + Math.max(26, scoutGap));
    var sr = nextRoofFrom(sx);
    var sy = sr.dy - Math.abs(Math.sin(run.elapsed * 11)) * 5;
    drawRunner(sx, sy, '#8f96a6', '#e4ecf7', false, true);

    // Silvia runner
    var blink = run.invulnT > 0 && Math.floor(run.invulnT * 14) % 2 === 0;
    if (!blink) {
      drawRunner(run.x, run.y, '#d49d42', '#fff2d2', run.slideT > 0, false);
    }

    // Particles
    for (var pi = 0; pi < run.particles.length; pi++) {
      var pt = run.particles[pi];
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.c;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.restore();
    ctx.restore();

    // Subtle brass lens vignette while flipped
    if (run.flipK > 0.05) {
      ctx.save();
      ctx.strokeStyle = 'rgba(246, 206, 118, ' + (run.flipK * 0.42).toFixed(2) + ')';
      ctx.lineWidth = 6 * dpr;
      ctx.strokeRect(3 * dpr, 3 * dpr, W - 6 * dpr, H - 6 * dpr);
      ctx.restore();
    }
  }

  function drawRunner(x, y, fillC, hiC, sliding, hooded) {
    ctx.save();
    ctx.translate(x, y);
    if (sliding) {
      ctx.fillStyle = fillC;
      ctx.beginPath();
      ctx.ellipse(-2, -10, 18, 9, -0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hiC; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.restore();
      return;
    }
    var stride = Math.sin(run.elapsed * 14) * 5;
    // Flowing cloak
    ctx.fillStyle = fillC;
    ctx.beginPath();
    ctx.moveTo(4, -36);
    ctx.lineTo(-18 - Math.abs(stride) * 0.4, -8);
    ctx.lineTo(6, -6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = hiC; ctx.lineWidth = 1.5; ctx.stroke();
    // Legs
    ctx.strokeStyle = hiC; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-2, -10); ctx.lineTo(-4 - stride, 0);
    ctx.moveTo(2, -10); ctx.lineTo(4 + stride, 0);
    ctx.stroke();
    // Hood/head
    ctx.fillStyle = hooded ? '#2b303d' : hiC;
    ctx.beginPath(); ctx.arc(4, -40, 6.2, 0, Math.PI * 2); ctx.fill();
    if (hooded) {
      ctx.strokeStyle = hiC; ctx.lineWidth = 1.4; ctx.stroke();
    }
    ctx.restore();
  }

  function loop(now) {
    if (!run.open) return;
    run.raf = requestAnimationFrame(loop);
    var dt = run.lastT ? Math.min(0.05, Math.max(0.001, (now - run.lastT) / 1000)) : 0.016;
    run.lastT = now;
    step(dt);
    draw();
  }

  function open(opts) {
    opts = opts || {};
    buildOverlay();
    run.fromQR = !!opts.fromQR;
    run.onDone = typeof opts.onDone === 'function' ? opts.onDone : null;
    run.open = true;
    run.phase = 'start';
    run.lastT = 0;
    run.x = 90;
    run.y = 0;
    run.hearts = 3;
    run.sparks = [false, false, false];
    run.flipK = 0;
    run.pushed = false;
    overlay.hidden = false;
    resizeCanvas();
    renderHud();
    renderCard();
    draw();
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
        open: run.open, phase: run.phase, fromQR: run.fromQR,
        x: +run.x.toFixed(1), y: +run.y.toFixed(1), vy: +run.vy.toFixed(1),
        onGround: run.onGround, jumpsUsed: run.jumpsUsed, slideT: +run.slideT.toFixed(2),
        hearts: run.hearts, hits: run.hits, checkpoint: run.checkpoint,
        sparks: run.sparks.slice(), flipK: +run.flipK.toFixed(2),
        pushed: run.pushed, done: localStorage.getItem(PURSUIT_DONE) === 'true'
      };
    },
    start: function () { startRun(0); },
    jump: triggerJump,
    slide: triggerSlide,
    setProgress: function (x) {
      run.x = Math.max(0, Math.min(COURSE_LEN - 10, x));
      var r = nextRoofFrom(run.x);
      run.y = r.dy; run.vy = 0; run.onGround = true;
      run.flipK = inFlipZone(run.x) ? 1 : 0;
      renderHud();
      draw();
    },
    triggerHit: function () { takeHit(false); },
    winNow: function () { run.sparks = [true, true, true]; winRun(); },
    finish: finishVictory,
    bridgeOpen: function () { return !!(bridgeEl && !bridgeEl.hidden); }
  };
})();
