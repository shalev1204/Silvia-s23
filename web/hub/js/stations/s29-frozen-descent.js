/* The Frozen Descent · entry (QR 3: the Station 29 bonus sled run, opened by the QR on the page “The Cold Dome”).
   Forked from the Rooftop Pursuit entry (s21-rooftop-pursuit.js): same API, keys pattern, cloud push and bridge.
   Small and synchronous: the public API window.EclipseS29Descent, the completion keys, the cloud push and the laptop bridge
   live here, so the Hub can ask isDone()/showBridge() without loading the game. open() loads the game modules in order
   (three if missing → s29-descent/fd-course, fd-world, fd-actors, fd-audio, fd-ui, fd-core; a missing file is skipped and
   FDCore uses its own fallback) and then hands over to FDCore. */
(function () {
  'use strict';

  var DESCENT_DONE = 'order_s29_descent_completed';
  var DESCENT_STATS = 'order_s29_descent_stats';
  var DESCENT_FEATS = 'order_s29_descent_feats';   // JSON list of feat ids, kept for good
  var DESCENT_BEST = 'order_s29_descent_best';     // { score, time, coins }
  var BONUS_RELIC = {
    id: 'courier_sled_bell',
    name: 'The Courier’s Silver Sled-Bell',
    category: 'Bonus Relic',
    image: './assets/items/item_courier_sled_bell.svg',
    origin: 'The Frozen Descent · Tower I · Station 29',
    summary: 'A small silver bell torn from the courier’s sled at the shepherds’ hut, at the foot of the mountain.',
    lore: 'Torn from the courier’s sled at the shepherds’ hut. Shake it and it rings with the same note as the bells of the observatory door.'
  };

  // where this script lives → where the modules, the CSS and three are (same ?query for cache busting)
  var SELF = (document.currentScript && document.currentScript.src) || '';
  var QUERY = SELF.indexOf('?') >= 0 ? SELF.slice(SELF.indexOf('?')) : '';
  var STATIONS = SELF ? SELF.replace(/[?#].*$/, '').replace(/[^/]*$/, '') : './hub/js/stations/';
  var ROOT = /hub\/js\/stations\/$/.test(STATIONS) ? STATIONS.replace(/hub\/js\/stations\/$/, '') : './';
  var CSS_HREF = ROOT + 'hub/css/stations/s29-frozen-descent.css' + QUERY;
  var MODULES = ['fd-course', 'fd-world', 'fd-actors', 'fd-audio', 'fd-ui', 'fd-core'];

  function ensureCss() {
    if (!document.head) return;
    var links = document.head.querySelectorAll('link[rel="stylesheet"]');
    for (var i = 0; i < links.length; i++) {
      if ((links[i].getAttribute('href') || '').indexOf('s29-frozen-descent.css') >= 0) return;
    }
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = CSS_HREF;
    document.head.appendChild(link);
  }

  function wrapItemModal() {
    if (typeof window.openItemAcquiredModal !== 'function' || window.openItemAcquiredModal.__descentWrapped) return;
    var orig = window.openItemAcquiredModal;
    var wrapped = function (item, onCollect) {
      if (item && item.id === BONUS_RELIC.id) {
        return orig(Object.assign({}, BONUS_RELIC, item), onCollect);
      }
      return orig(item, onCollect);
    };
    wrapped.__descentWrapped = true;
    window.openItemAcquiredModal = wrapped;
  }

  // ---- completion keys and the cloud push (unchanged behaviour since the first build) ----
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

  // The saved stats are the best run, not the last one (a worse replay never overwrites a better win).
  function runRank(st) {
    if (!st || typeof st !== 'object') return -1;
    return typeof st.score === 'number' ? st.score : (st.coins || 0) * 10;   // runs saved before scores existed: by coins
  }
  function betterStats(a, b) {
    if (!a) return b || null;
    if (!b) return a;
    var ra = runRank(a), rb = runRank(b);
    if (ra !== rb) return ra > rb ? a : b;
    return (a.timeSec || 1e9) <= (b.timeSec || 1e9) ? a : b;
  }
  function parse(v) { try { return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function mergeFeats(a, b) {
    var out = [];
    [a, b].forEach(function (l) { (Array.isArray(l) ? l : []).forEach(function (x) { if (typeof x === 'string' && out.indexOf(x) < 0) out.push(x); }); });
    return out;
  }
  function betterBest(a, b) {
    if (!a || typeof a.score !== 'number') return (b && typeof b.score === 'number') ? b : null;
    if (!b || typeof b.score !== 'number') return a;
    return b.score > a.score ? b : a;
  }
  function saveLocalCompletion(statsObj) {
    try {
      localStorage.setItem(DESCENT_DONE, 'true');
      var keep = betterStats(parse(localStorage.getItem(DESCENT_STATS)), statsObj);
      if (keep) localStorage.setItem(DESCENT_STATS, JSON.stringify(keep));
    } catch (e) {}
  }
  // cloud progress → this device: the best stats, every feat, the best score (laptop bridge and phone alike)
  function mergeFromCloud(p) {
    if (!p) return;
    try {
      if (p[DESCENT_DONE] === 'true') localStorage.setItem(DESCENT_DONE, 'true');
      var st = betterStats(parse(localStorage.getItem(DESCENT_STATS)), parse(p[DESCENT_STATS]));
      if (st) localStorage.setItem(DESCENT_STATS, JSON.stringify(st));
      var f = mergeFeats(parse(localStorage.getItem(DESCENT_FEATS)), parse(p[DESCENT_FEATS]));
      if (f.length) localStorage.setItem(DESCENT_FEATS, JSON.stringify(f));
      var b = betterBest(parse(localStorage.getItem(DESCENT_BEST)), parse(p[DESCENT_BEST]));
      if (b) localStorage.setItem(DESCENT_BEST, JSON.stringify(b));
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
        mergeFromCloud(base);   // what another device already sent is kept (best stats, every feat, best score)
        base[DESCENT_DONE] = 'true';
        try {
          var ls = localStorage.getItem(DESCENT_STATS), lf = localStorage.getItem(DESCENT_FEATS), lb = localStorage.getItem(DESCENT_BEST);
          base[DESCENT_STATS] = ls || JSON.stringify(statsObj);
          if (lf) base[DESCENT_FEATS] = lf;
          if (lb) base[DESCENT_BEST] = lb;
        } catch (e) { base[DESCENT_STATS] = JSON.stringify(statsObj); }
        base.order_last_seen_at = String(Date.now());
        var nowIso = new Date().toISOString();
        var save = { seeker: s, client_at: nowIso, hub_version: '2026-10-20', progress: base };
        return cloudPost(cfg, 'eclipse_saves', save, { 'Prefer': 'return=minimal' })
          .then(function () {
            return cloudPost(cfg, 'eclipse_events', [{
              seeker: s, client_at: nowIso, kind: 'key', key: DESCENT_DONE, value: 'true', removed: false
            }], { 'Prefer': 'return=minimal' });
          })
          .then(function () { return { synced: true }; });
      })
      .catch(function (err) {
        if (window.EclipseCloud && typeof window.EclipseCloud.flush === 'function') window.EclipseCloud.flush();
        return { synced: false, error: String(err && err.message || err) };
      });
  }

  function isDone() { try { return localStorage.getItem(DESCENT_DONE) === 'true'; } catch (e) { return false; } }
  function getStats() { try { return JSON.parse(localStorage.getItem(DESCENT_STATS) || 'null'); } catch (e) { return null; } }

  function loadFeats() {
    try { var v = JSON.parse(localStorage.getItem(DESCENT_FEATS) || '[]'); return Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string'; }) : []; }
    catch (e) { return []; }
  }
  function saveFeats(list) { try { localStorage.setItem(DESCENT_FEATS, JSON.stringify(list || [])); } catch (e) {} }
  function loadBest() {
    try { var v = JSON.parse(localStorage.getItem(DESCENT_BEST) || 'null'); return v && typeof v.score === 'number' ? v : null; }
    catch (e) { return null; }
  }
  function saveBest(b) { try { localStorage.setItem(DESCENT_BEST, JSON.stringify(b)); } catch (e) {} }

  var shared = {
    relic: BONUS_RELIC, keys: { done: DESCENT_DONE, stats: DESCENT_STATS, feats: DESCENT_FEATS, best: DESCENT_BEST },
    saveLocalCompletion: saveLocalCompletion, pushCompletionToCloud: pushCompletionToCloud, isDone: isDone, getStats: getStats,
    loadFeats: loadFeats, saveFeats: saveFeats, loadBest: loadBest, saveBest: saveBest
  };

  // ---- module loader ----
  var loadState = 'idle', waiting = [], core = null, veil = null;
  function loadScript(src, cb) {
    var sc = document.createElement('script');
    sc.src = src;
    sc.async = false;
    sc.onload = function () { cb(true); };
    sc.onerror = function () { if (window.console) console.warn('[Descent] could not load ' + src); cb(false); };
    (document.body || document.head).appendChild(sc);
  }
  function loadAll(done) {
    if (loadState === 'ready') { done(); return; }
    waiting.push(done);
    if (loadState === 'loading') return;
    loadState = 'loading';
    var queue = [];
    if (!window.THREE) queue.push(ROOT + 'assets/vendor/three.min.js' + QUERY);
    MODULES.forEach(function (m) { queue.push(STATIONS + 's29-descent/' + m + '.js' + QUERY); });
    (function next() {
      if (!queue.length) {
        loadState = 'ready';
        var w = waiting; waiting = [];
        w.forEach(function (fn) { try { fn(); } catch (e) { if (window.console) console.error('[Descent]', e); } });
        return;
      }
      loadScript(queue.shift(), next);
    })();
  }
  function showVeil(on) {
    if (on && !veil) {
      veil = document.createElement('div');
      veil.className = 'fd-veil';
      veil.setAttribute('role', 'status');
      veil.style.cssText = 'position:fixed;inset:0;z-index:2147483001;display:flex;align-items:center;justify-content:center;'
        + 'background:#03070f;color:#e6eef8;font:italic 18px/1.4 Georgia,serif;letter-spacing:.04em;';
      veil.textContent = 'The snow is settling…';
      document.body.appendChild(veil);
    } else if (!on && veil) {
      if (veil.parentNode) veil.parentNode.removeChild(veil);
      veil = null;
    }
  }

  var pendingOpts = null;
  function open(opts) {
    ensureCss();
    wrapItemModal();
    pendingOpts = opts || {};
    if (core) { core.open(pendingOpts); return; }
    showVeil(true);
    loadAll(function () {
      showVeil(false);
      if (!pendingOpts) return;   // closed while the modules were loading
      if (!window.FDCore) { if (window.console) console.error('[Descent] FDCore missing'); return; }
      if (!core) core = window.FDCore.create(shared);
      core.open(pendingOpts);
    });
  }
  function close() {
    try { sessionStorage.removeItem('eclipse_pending_bonus_seal'); } catch (e) {}
    pendingOpts = null;
    showVeil(false);
    if (core) core.close();
  }

  // ---- Laptop bridge inside the station's modal (.chasm3d-body), like the pursuit's ----
  var bridgeEl = null, bridgeTimer = 0;
  function hideBridge() {
    clearInterval(bridgeTimer);
    bridgeTimer = 0;
    if (bridgeEl) bridgeEl.hidden = true;
  }

  // a phone (or a small touch screen) in the hand: the bridge offers the game here, not a seal to scan
  function onPhone() {
    try {
      return window.matchMedia('(max-width: 760px)').matches
        || window.matchMedia('(pointer: coarse) and (max-height: 500px)').matches;
    } catch (e) { return false; }
  }

  function showBridge(opts) {
    opts = opts || {};
    ensureCss();
    wrapItemModal();
    var body = opts.modal && opts.modal.querySelector('.chasm3d-body');
    if (!body) { if (typeof opts.onSkip === 'function') opts.onSkip(); return; }
    if (isDone()) {
      if (typeof opts.onDone === 'function') opts.onDone();
      return;
    }
    if (!bridgeEl) {
      bridgeEl = document.createElement('div');
      bridgeEl.id = 's29-descent-bridge';
      bridgeEl.setAttribute('role', 'dialog');
      bridgeEl.setAttribute('aria-label', 'Bonus Descent');
      bridgeEl.innerHTML = ''
        + '<div class="fd-bridge-card">'
        +   '<div class="fd-kicker">Station 29 · Bonus Descent</div>'
        +   '<h3 class="fd-title">A Courier Races Down the Mountain</h3>'
        +   '<p class="fd-desc">Someone on the ridge saw the shelf open. Scan the <b>QR seal printed on your page “The Cold Dome”</b> with your phone, take the old sled, catch the courier and win a <b>Bonus Relic</b>.</p>'
        +   '<div class="fd-bridge-badge"><span class="fd-bridge-dot"></span><span class="fd-bridge-msg">Waiting for your phone…</span></div>'
        +   '<div class="fd-bridge-actions">'
        +     '<button type="button" class="fd-btn-primary fd-br-play">▶ Play here on this screen</button>'
        +     '<button type="button" class="fd-btn-secondary fd-br-skip">' + esc(opts.skipLabel || 'Skip & go on →') + '</button>'
        +   '</div>'
        + '</div>';
      body.appendChild(bridgeEl);
    }
    var sk = bridgeEl.querySelector('.fd-br-skip');
    if (sk) sk.textContent = opts.skipLabel || 'Skip & go on →';
    bridgeEl.hidden = false;
    var badge = bridgeEl.querySelector('.fd-bridge-badge');
    var msg = bridgeEl.querySelector('.fd-bridge-msg');
    if (badge) badge.classList.remove('is-done');
    if (msg) msg.textContent = 'Waiting for your phone…';
    // (12-12) already on a phone: no seal to scan and no phone to wait for, the sled is right here
    var phone = onPhone();
    var desc = bridgeEl.querySelector('.fd-desc');
    if (desc) desc.innerHTML = phone
      ? 'Someone on the ridge saw the shelf open. You are on your phone already, so there is no need for the seal on your page “The Cold Dome”: take the old sled right here, catch the courier and win a <b>Bonus Relic</b>.'
      : 'Someone on the ridge saw the shelf open. Scan the <b>QR seal printed on your page “The Cold Dome”</b> with your phone, take the old sled, catch the courier and win a <b>Bonus Relic</b>.';
    if (badge) badge.hidden = phone;
    var pb = bridgeEl.querySelector('.fd-br-play');
    if (pb) pb.textContent = phone ? '▶ Play here' : '▶ Play here on this screen';

    var playBtn = bridgeEl.querySelector('.fd-br-play');
    var skipBtn = bridgeEl.querySelector('.fd-br-skip');
    // the reward is delivered once, whichever path gets there first (played here, or the phone's news)
    var delivered = false;
    function deliver() {
      if (delivered) return;
      delivered = true;
      hideBridge();
      if (typeof opts.onDone === 'function') opts.onDone();
    }
    function gameOpen() { return !!(core && core.isOpen && core.isOpen()) || !!pendingOpts && !core; }
    playBtn.onclick = function () {
      open({ fromQR: false, onDone: deliver });
    };
    skipBtn.onclick = function () {
      hideBridge();
      if (typeof opts.onSkip === 'function') opts.onSkip();
    };

    clearInterval(bridgeTimer);
    bridgeTimer = setInterval(function () {
      if (!bridgeEl || bridgeEl.hidden) { hideBridge(); return; }
      if (delivered || gameOpen()) return;   // played here: the end card's "Claim the relic" delivers
      if (isDone()) {
        if (badge) { badge.hidden = false; badge.classList.add('is-done'); }
        if (msg) msg.textContent = '✦ Descent complete! Unlocking rewards…';
        deliver();
        return;
      }
      var cfg = cloudConfig();
      if (!cfg) return;
      cloudPost(cfg, 'rpc/eclipse_latest_save', { p_seeker: getSeeker() })
        .then(function (res) {
          var p = res && res.progress;
          if (!p || p[DESCENT_DONE] !== 'true' || delivered || gameOpen()) return;
          mergeFromCloud(p);   // stats (best), feats and best score from the phone
          if (badge) { badge.hidden = false; badge.classList.add('is-done'); }
          if (msg) msg.textContent = '✦ Descent complete! Unlocking rewards…';
          setTimeout(deliver, 550);
        })
        .catch(function () {});
    }, 2500);
  }

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  wrapItemModal();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wrapItemModal);
  }

  window.EclipseS29Descent = {
    open: open,
    close: close,
    showBridge: showBridge,
    hideBridge: hideBridge,
    bridgeOpen: function () { return !!(bridgeEl && !bridgeEl.hidden); },
    isDone: isDone,
    getStats: getStats,
    relic: BONUS_RELIC,
    load: loadAll
  };

  // until FDCore replaces it with the full debug hook
  if (!window.__descent) {
    window.__descent = { open: open, close: close, bridgeOpen: function () { return !!(bridgeEl && !bridgeEl.hidden); },
      state: function () { return { open: false, phase: core ? 'closed' : (pendingOpts ? 'loading' : 'closed') }; } };
  }
})();
