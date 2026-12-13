/* The Backstage Chase · entry (QR 2: Station 25 bonus chase, opened by the QR on the page “The Shadow Theatre”).
   Small and synchronous: the public API window.EclipseS25Chase, the completion keys, the cloud push and the laptop bridge
   live here, so the Hub can ask isDone()/showBridge() without loading the game. open() loads the game modules in order
   (three if missing → s25-chase/bc-course, bc-world, bc-actors, bc-audio, bc-ui, bc-core; a missing file is skipped and
   BCCore uses its own fallback) and then hands over to BCCore. */
(function () {
  'use strict';

  var CHASE_DONE = 'order_s25_chase_completed';
  var CHASE_STATS = 'order_s25_chase_stats';
  var CHASE_FEATS = 'order_s25_chase_feats';   // JSON list of feat ids, kept for good
  var CHASE_BEST = 'order_s25_chase_best';     // { score, time, coins }
  var BONUS_RELIC = {
    id: 'runaway_half_mask',
    name: 'The Runaway’s Brass Half-Mask',
    category: 'Bonus Relic',
    image: './assets/items/item_runaway_half_mask.svg',
    origin: 'The Backstage Chase · Tower III · Station 25',
    summary: 'A brass half-mask dropped by the masked runner at the footlights of the old stage.',
    lore: 'Dropped by the masked runner at the footlights, under the three Venetian lamps. Its brass lining smells of the same pine smoke as the scout’s spyglass.'
  };

  // where this script lives → where the modules, the CSS and three are (same ?query for cache busting)
  var SELF = (document.currentScript && document.currentScript.src) || '';
  var QUERY = SELF.indexOf('?') >= 0 ? SELF.slice(SELF.indexOf('?')) : '';
  var STATIONS = SELF ? SELF.replace(/[?#].*$/, '').replace(/[^/]*$/, '') : './hub/js/stations/';
  var ROOT = /hub\/js\/stations\/$/.test(STATIONS) ? STATIONS.replace(/hub\/js\/stations\/$/, '') : './';
  var CSS_HREF = ROOT + 'hub/css/stations/s25-backstage-chase.css' + QUERY;
  var MODULES = ['bc-course', 'bc-world', 'bc-actors', 'bc-audio', 'bc-ui', 'bc-core'];

  function ensureCss() {
    if (!document.head) return;
    var links = document.head.querySelectorAll('link[rel="stylesheet"]');
    for (var i = 0; i < links.length; i++) {
      if ((links[i].getAttribute('href') || '').indexOf('s25-backstage-chase.css') >= 0) return;
    }
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = CSS_HREF;
    document.head.appendChild(link);
  }

  function wrapItemModal() {
    if (typeof window.openItemAcquiredModal !== 'function' || window.openItemAcquiredModal.__chaseWrapped) return;
    var orig = window.openItemAcquiredModal;
    var wrapped = function (item, onCollect) {
      if (item && item.id === BONUS_RELIC.id) {
        return orig(Object.assign({}, BONUS_RELIC, item), onCollect);
      }
      return orig(item, onCollect);
    };
    wrapped.__chaseWrapped = true;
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
  // round 2 (the encore): the stats also keep, per leg, the most stars ever won on it in a won chase (legStars, merged by
  // max across runs and devices) and the encore's tally ({ runs, medal }); the best keeps the encore's best run (best.encore)
  var MEDAL_RANK = { bronze: 1, silver: 2, gold: 3 };
  function starCounts(st) {
    var out = [0, 0, 0, 0, 0];
    if (!st || typeof st !== 'object') return out;
    if (Array.isArray(st.legStars)) st.legStars.forEach(function (n, i) { if (i < 5) out[i] = Math.max(out[i], Math.min(3, +n || 0)); });
    if (Array.isArray(st.stars)) st.stars.forEach(function (l, i) { if (i < 5 && Array.isArray(l)) out[i] = Math.max(out[i], l.filter(Boolean).length); });
    return out;
  }
  function betterEncore(a, b) {
    if (!a || typeof a.score !== 'number') return (b && typeof b.score === 'number') ? b : null;
    if (!b || typeof b.score !== 'number') return a;
    return b.score > a.score ? b : a;
  }
  function encoreTally(a, b) {
    a = a && typeof a === 'object' ? a : {}; b = b && typeof b === 'object' ? b : {};
    var m = (MEDAL_RANK[a.medal] || 0) >= (MEDAL_RANK[b.medal] || 0) ? a.medal : b.medal;
    var runs = Math.max(+a.runs || 0, +b.runs || 0);
    return runs || m ? { runs: runs, medal: m || null } : null;
  }
  // the better of two saved stats, carrying both sides' per-leg stars and encore tally
  function mergeStats(a, b) {
    var keep = betterStats(a, b);
    if (!keep) return null;
    keep = Object.assign({}, keep);
    var sa = starCounts(a), sb = starCounts(b);
    keep.legStars = sa.map(function (n, i) { return Math.max(n, sb[i]); });
    var en = encoreTally(a && a.encore, b && b.encore);
    if (en) keep.encore = en; else delete keep.encore;
    return keep;
  }
  function mergeBest(a, b) {
    var keep = betterBest(a, b), en = betterEncore(a && a.encore, b && b.encore);
    if (!keep && !en) return null;
    keep = Object.assign({}, keep || {});
    if (en) keep.encore = en;
    return keep;
  }
  function saveLocalCompletion(statsObj) {
    try {
      localStorage.setItem(CHASE_DONE, 'true');
      var keep = mergeStats(parse(localStorage.getItem(CHASE_STATS)), statsObj);
      if (keep) localStorage.setItem(CHASE_STATS, JSON.stringify(keep));
    } catch (e) {}
  }
  // cloud progress → this device: the best stats, every feat, the best score (laptop bridge and phone alike)
  function mergeFromCloud(p) {
    if (!p) return;
    try {
      if (p[CHASE_DONE] === 'true') localStorage.setItem(CHASE_DONE, 'true');
      var st = mergeStats(parse(localStorage.getItem(CHASE_STATS)), parse(p[CHASE_STATS]));
      if (st) localStorage.setItem(CHASE_STATS, JSON.stringify(st));
      var f = mergeFeats(parse(localStorage.getItem(CHASE_FEATS)), parse(p[CHASE_FEATS]));
      if (f.length) localStorage.setItem(CHASE_FEATS, JSON.stringify(f));
      var b = mergeBest(parse(localStorage.getItem(CHASE_BEST)), parse(p[CHASE_BEST]));
      if (b) localStorage.setItem(CHASE_BEST, JSON.stringify(b));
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
        base[CHASE_DONE] = 'true';
        try {
          var ls = localStorage.getItem(CHASE_STATS), lf = localStorage.getItem(CHASE_FEATS), lb = localStorage.getItem(CHASE_BEST);
          base[CHASE_STATS] = ls || JSON.stringify(statsObj);
          if (lf) base[CHASE_FEATS] = lf;
          if (lb) base[CHASE_BEST] = lb;
        } catch (e) { base[CHASE_STATS] = JSON.stringify(statsObj); }
        base.order_last_seen_at = String(Date.now());
        var nowIso = new Date().toISOString();
        var save = { seeker: s, client_at: nowIso, hub_version: '2026-10-20', progress: base };
        return cloudPost(cfg, 'eclipse_saves', save, { 'Prefer': 'return=minimal' })
          .then(function () {
            return cloudPost(cfg, 'eclipse_events', [{
              seeker: s, client_at: nowIso, kind: 'key', key: CHASE_DONE, value: 'true', removed: false
            }], { 'Prefer': 'return=minimal' });
          })
          .then(function () { return { synced: true }; });
      })
      .catch(function (err) {
        if (window.EclipseCloud && typeof window.EclipseCloud.flush === 'function') window.EclipseCloud.flush();
        return { synced: false, error: String(err && err.message || err) };
      });
  }

  function isDone() { try { return localStorage.getItem(CHASE_DONE) === 'true'; } catch (e) { return false; } }
  function getStats() { try { return JSON.parse(localStorage.getItem(CHASE_STATS) || 'null'); } catch (e) { return null; } }

  function loadFeats() {
    try { var v = JSON.parse(localStorage.getItem(CHASE_FEATS) || '[]'); return Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string'; }) : []; }
    catch (e) { return []; }
  }
  function saveFeats(list) { try { localStorage.setItem(CHASE_FEATS, JSON.stringify(list || [])); } catch (e) {} }
  function loadBest() {
    try { var v = JSON.parse(localStorage.getItem(CHASE_BEST) || 'null'); return v && typeof v.score === 'number' ? v : null; }
    catch (e) { return null; }
  }
  function saveBest(b) { try { localStorage.setItem(CHASE_BEST, JSON.stringify(mergeBest(parse(localStorage.getItem(CHASE_BEST)), b))); } catch (e) {} }

  // the encore opens once every leg has had its three stars in a won chase; it never touches CHASE_DONE or the relic
  function encoreInfo() {
    var st = getStats(), n = starCounts(st), missing = [];
    n.forEach(function (k, i) { if (k < 3) missing.push(i); });
    return { open: !!st && missing.length === 0, missing: st ? missing : [], legStars: n };
  }
  function saveEncore(run) {
    var prev = null, best = run, newBest = true;
    try {
      var raw = parse(localStorage.getItem(CHASE_BEST)) || {};
      prev = raw.encore && typeof raw.encore.score === 'number' ? raw.encore : null;
      best = betterEncore(prev, run);
      newBest = best === run && (!prev || run.score > prev.score);
      raw.encore = best;
      localStorage.setItem(CHASE_BEST, JSON.stringify(raw));
      var st = parse(localStorage.getItem(CHASE_STATS));
      if (st) {
        var t = encoreTally(st.encore, { runs: 0, medal: run.medal });
        st.encore = { runs: (st.encore && +st.encore.runs || 0) + 1, medal: t && t.medal };
        st.legStars = starCounts(st);
        localStorage.setItem(CHASE_STATS, JSON.stringify(st));
      }
    } catch (e) {}
    return { best: best, newBest: newBest, prevBest: newBest ? prev : null };
  }
  // the phone's encore → the cloud save (the same merge as a chase; no event row: CHASE_DONE does not change)
  function pushEncore() {
    var cfg = cloudConfig();
    if (!cfg) return Promise.resolve({ synced: false, reason: 'local-only' });
    var s = getSeeker();
    return cloudPost(cfg, 'rpc/eclipse_latest_save', { p_seeker: s })
      .then(function (res) {
        var base = (res && res.progress && typeof res.progress === 'object') ? Object.assign({}, res.progress) : {};
        mergeFromCloud(base);
        try {
          [CHASE_STATS, CHASE_FEATS, CHASE_BEST].forEach(function (k) { var v = localStorage.getItem(k); if (v) base[k] = v; });
        } catch (e) {}
        base.order_last_seen_at = String(Date.now());
        return cloudPost(cfg, 'eclipse_saves', { seeker: s, client_at: new Date().toISOString(), hub_version: '2026-10-20', progress: base }, { 'Prefer': 'return=minimal' });
      })
      .then(function () { return { synced: true }; })
      .catch(function (err) { return { synced: false, error: String(err && err.message || err) }; });
  }

  var shared = {
    relic: BONUS_RELIC, keys: { done: CHASE_DONE, stats: CHASE_STATS, feats: CHASE_FEATS, best: CHASE_BEST },
    saveLocalCompletion: saveLocalCompletion, pushCompletionToCloud: pushCompletionToCloud, isDone: isDone, getStats: getStats,
    loadFeats: loadFeats, saveFeats: saveFeats, loadBest: loadBest, saveBest: saveBest,
    encoreInfo: encoreInfo, saveEncore: saveEncore, pushEncore: pushEncore
  };

  // ---- module loader ----
  var loadState = 'idle', waiting = [], core = null, veil = null;
  function loadScript(src, cb) {
    var sc = document.createElement('script');
    sc.src = src;
    sc.async = false;
    sc.onload = function () { cb(true); };
    sc.onerror = function () { if (window.console) console.warn('[Chase] could not load ' + src); cb(false); };
    (document.body || document.head).appendChild(sc);
  }
  function loadAll(done) {
    if (loadState === 'ready') { done(); return; }
    waiting.push(done);
    if (loadState === 'loading') return;
    loadState = 'loading';
    var queue = [];
    if (!window.THREE) queue.push(ROOT + 'assets/vendor/three.min.js' + QUERY);
    MODULES.forEach(function (m) { queue.push(STATIONS + 's25-chase/' + m + '.js' + QUERY); });
    (function next() {
      if (!queue.length) {
        loadState = 'ready';
        var w = waiting; waiting = [];
        w.forEach(function (fn) { try { fn(); } catch (e) { if (window.console) console.error('[Chase]', e); } });
        return;
      }
      loadScript(queue.shift(), next);
    })();
  }
  function showVeil(on) {
    if (on && !veil) {
      veil = document.createElement('div');
      veil.className = 'bc-veil';
      veil.setAttribute('role', 'status');
      veil.style.cssText = 'position:fixed;inset:0;z-index:2147483001;display:flex;align-items:center;justify-content:center;'
        + 'background:#120814;color:#f2d38a;font:italic 18px/1.4 Georgia,serif;letter-spacing:.04em;';
      veil.textContent = 'The old theatre is waking up…';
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
      if (!window.BCCore) { if (window.console) console.error('[Chase] BCCore missing'); return; }
      if (!core) core = window.BCCore.create(shared);
      core.open(pendingOpts);
    });
  }
  function close() {
    try { sessionStorage.removeItem('eclipse_pending_bonus_seal'); } catch (e) {}
    pendingOpts = null;
    showVeil(false);
    if (core) core.close();
  }

  // ---- Laptop bridge inside the Station 25 modal (unchanged behaviour; wording simplified) ----
  var bridgeEl = null, bridgeTimer = 0;
  function hideBridge() {
    clearInterval(bridgeTimer);
    bridgeTimer = 0;
    if (bridgeEl) bridgeEl.hidden = true;
  }

  // a phone (or a small touch screen) in the hand: the card offers the chase right here, not a seal to scan (12-12, like the descent)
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
      bridgeEl.id = 's25-chase-bridge';
      bridgeEl.setAttribute('role', 'dialog');
      bridgeEl.setAttribute('aria-label', 'Bonus Chase');
      bridgeEl.innerHTML = ''
        + '<div class="bc-bridge-card">'
        +   '<div class="bc-kicker">Station 25 · Bonus Chase</div>'
        +   '<h3 class="bc-title">The Masked Runner Bolts Backstage</h3>'
        +   '<p class="bc-desc">Before claiming Fragment VI, scan the <b>QR seal printed on your page “The Shadow Theatre”</b> with your phone to chase the masked runner and win a <b>Bonus Relic</b>.</p>'
        +   '<div class="bc-bridge-badge"><span class="bc-bridge-dot"></span><span class="bc-bridge-msg">Waiting for your phone…</span></div>'
        +   '<div class="bc-bridge-actions">'
        +     '<button type="button" class="bc-btn-primary bc-br-play">▶ Play here on this screen</button>'
        +     '<button type="button" class="bc-btn-secondary bc-br-skip">Skip &amp; claim Fragment VI →</button>'
        +   '</div>'
        + '</div>';
      body.appendChild(bridgeEl);
    }
    bridgeEl.hidden = false;
    var badge = bridgeEl.querySelector('.bc-bridge-badge');
    var msg = bridgeEl.querySelector('.bc-bridge-msg');
    if (badge) badge.classList.remove('is-done');
    if (msg) msg.textContent = 'Waiting for your phone…';
    // already on a phone: no seal to scan and no phone to wait for, the chase is right here
    var phone = onPhone();
    var desc = bridgeEl.querySelector('.bc-desc');
    if (desc) desc.innerHTML = phone
      ? 'Before claiming Fragment VI: you are on your phone already, so there is no need for the seal on your page “The Shadow Theatre”. Chase the masked runner right here and win a <b>Bonus Relic</b>.'
      : 'Before claiming Fragment VI, scan the <b>QR seal printed on your page “The Shadow Theatre”</b> with your phone to chase the masked runner and win a <b>Bonus Relic</b>.';
    if (badge) badge.hidden = phone;
    var pb = bridgeEl.querySelector('.bc-br-play');
    if (pb) pb.textContent = phone ? '▶ Play here' : '▶ Play here on this screen';

    var playBtn = bridgeEl.querySelector('.bc-br-play');
    var skipBtn = bridgeEl.querySelector('.bc-br-skip');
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
        if (badge) badge.classList.add('is-done');
        if (msg) msg.textContent = '✦ Chase complete! Unlocking rewards…';
        deliver();
        return;
      }
      var cfg = cloudConfig();
      if (!cfg) return;
      cloudPost(cfg, 'rpc/eclipse_latest_save', { p_seeker: getSeeker() })
        .then(function (res) {
          var p = res && res.progress;
          if (!p || p[CHASE_DONE] !== 'true' || delivered || gameOpen()) return;
          mergeFromCloud(p);   // stats (best), feats and best score from the phone
          if (badge) badge.classList.add('is-done');
          if (msg) msg.textContent = '✦ Chase complete! Unlocking rewards…';
          setTimeout(deliver, 550);
        })
        .catch(function () {});
    }, 2500);
  }

  wrapItemModal();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wrapItemModal);
  }

  window.EclipseS25Chase = {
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

  // until BCCore replaces it with the full debug hook
  if (!window.__chase) {
    window.__chase = { open: open, close: close, bridgeOpen: function () { return !!(bridgeEl && !bridgeEl.hidden); },
      state: function () { return { open: false, phase: core ? 'closed' : (pendingOpts ? 'loading' : 'closed') }; } };
  }
})();
