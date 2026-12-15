/* The Frozen Descent · UI layer (forked from the Rooftop Pursuit) (screens, HUD, toasts, flashes). window.FDUI
   FDUI.create(root, handlers) appends one <div class="fd-ui"> to `root` (the game overlay, above the canvas) and returns
   { el, show(screen, data), hide(), hud(data), toast(text, ms), flash(kind), controls(on), setSync(state, text),
     screen(), isModal(), destroy(),
     pass 2 (rewards): pop(text, kind, opts), feat({id, title, desc}), legClear({leg, legName, stars, time, coins, coinsTotal}) }.
   hud() also takes score (rolls up), stride 1–5 (badge pulses up, dims on reset), chain (+ optional chainFrom/chainNext;
   by default the bar fills between the stride thresholds 0/10/25/45/70).
   Screens (modal unless said): 'title', 'howto', 'countdown' (centre numbers, not modal), 'legIntro' (top banner, not modal),
   'pause', 'fail', 'win', 'none'. The layer lets swipes through to the canvas except where a button or a modal screen is.
   Handlers (all optional): onStart, onHowto, onHowtoDone, onGo, onPause, onResume, onRetry, onQuit, onFinish, onReplay,
   onMute(muted), onInput(dir: 'left'|'right'|'up'|'down'), sound(name, opts). Plain ES5, no dependencies.
   Painted art (FDUI.ART): feat medals web/assets/items/pursuit/feat_<id>[_locked].png on the toast and the end card, and the
   epilogue plate pursuit_epilogue.jpg on the win card; loaded only when shown, the drawn icons stay as the fallback. */
(function () {
  'use strict';

  var RELIC = { name: 'The Courier’s Silver Sled-Bell', image: './assets/items/item_courier_sled_bell.svg' };
  // (15-12) four legs: the descent (forest, bridge, avalanche), then the whiteout with the forks and the duel
  var LEG_NAMES = ['The Pine Forest', 'The Stone Bridge', 'The Avalanche', 'The Whiteout'];
  var NLEGS = 4, NBELLS = 3;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function reducedMotion() {
    try { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  }
  function isTouch() {
    try { return ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (e) { return false; }
  }
  function fmtTime(t) {
    if (typeof t === 'string') return t;
    var s = Math.max(0, Math.round(+t || 0));
    var m = Math.floor(s / 60);
    s = s % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function legName(data) {
    if (data && data.legName) return data.legName;
    var i = ((data && data.leg) || 1) - 1;
    return LEG_NAMES[i] || '';
  }
  function legLine(data) {
    var n = (data && data.leg) || 1;
    var nm = legName(data);
    return 'Leg ' + n + (nm ? ' · ' + nm : '');
  }

  // ---- little engraved icons (inline SVG, currentColor strokes) ----
  var ICON = {
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    soundOn: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
    soundOff: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="m16 9 6 6M22 9l-6 6"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    // the hooded scout: a cowl with a shadowed face and a cloak
    hood: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2.5c-5.6 0-9 4.6-9 10.2 0 3.2 1 5.6 2.4 7.4L5 29.5h22l-4.4-9.4c1.4-1.8 2.4-4.2 2.4-7.4 0-5.6-3.4-10.2-9-10.2z" fill="#3a3f4a" stroke="#e6ecf5" stroke-width="1.6" stroke-linejoin="round"/><path d="M10.6 13.4c0-3.6 2.4-6.2 5.4-6.2s5.4 2.6 5.4 6.2c0 2.6-1.4 5-5.4 5s-5.4-2.4-5.4-5z" fill="#0b0306"/><path d="M13.4 13.6h1.6M17 13.6h1.6" stroke="#ffcf7a" stroke-width="1.2" stroke-linecap="round"/><path d="M9 24l2-4M23 24l-2-4M12.5 28l1-5M19.5 28l-1-5" stroke="#f2d38a" stroke-opacity=".45" stroke-width=".9"/></svg>',
    coin: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#c98f2e" stroke="#ffe7a6" stroke-width="1.4"/><circle cx="12" cy="12" r="6.6" fill="none" stroke="#7a4a12" stroke-width="1.1"/><path d="M12 6.4a5.6 5.6 0 0 1 0 11.2z" fill="#fff0c0" opacity=".9"/><path d="M12 6.4a5.6 5.6 0 0 0 0 11.2" fill="none" stroke="#fff0c0" stroke-width="1"/></svg>',
    hand: '<svg viewBox="0 0 44 60" aria-hidden="true"><g stroke="#2a0b12" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M14 30V7.5a4 4 0 0 1 8 0V27" fill="#f4e4c2"/><path d="M22 26.5v-3.2a3.6 3.6 0 0 1 7.2 0v4" fill="#f4e4c2"/><path d="M29.2 27.5v-2a3.4 3.4 0 0 1 6.8 0v4.4" fill="#f4e4c2"/><path d="M36 29.4a3.2 3.2 0 0 1 6.2 1V40c0 9-6 16-15 16h-2c-6 0-9.4-3-12-8l-6-10.5a3.4 3.4 0 0 1 5.6-3.8L14 37V30" fill="#f4e4c2"/></g><path d="M17 12v14M24.5 26v4M31.5 28v4" stroke="#8a6a3a" stroke-width=".9" stroke-linecap="round" opacity=".55"/><path d="M20 44c3 2 7 2 11 0M18 49c4 2.4 9 2.4 13 .4" stroke="#8a6a3a" stroke-width=".8" fill="none" opacity=".5"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l2.4 7.4H22l-6.2 4.6 2.4 7.6L12 16.4l-6.2 4.7 2.4-7.6L2 8.9h7.6z" fill="currentColor"/></svg>',
    eclipse: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>'
  };

  var STRIDE_AT = [0, 10, 25, 45, 70];
  var FEATS = {
    first_bell: { title: 'First Bell', svg: '<path d="M12 3.5c-3.2 0-5.4 2.6-5.4 6v4.2L4.8 17h14.4l-1.8-3.3V9.5c0-3.4-2.2-6-5.4-6z"/><path d="M10 19.5a2 2 0 0 0 4 0M12 2v1.5"/>' },
    all_bells: { title: 'Three Bells', svg: '<path d="M7 5c-1.8 0-3 1.4-3 3.4V11l-1 2h8l-1-2V8.4C10 6.4 8.8 5 7 5zM17 5c-1.8 0-3 1.4-3 3.4V11l-1 2h8l-1-2V8.4C20 6.4 18.8 5 17 5z"/><path d="M12 13c-1.8 0-3 1.4-3 3.4V18l-1 2h8l-1-2v-1.6c0-2-1.2-3.4-3-3.4z"/>' },
    clean_leg: { title: 'Fresh Snow', svg: '<path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6"/><path d="m9.5 4 2.5 2.5L14.5 4M9.5 20l2.5-2.5 2.5 2.5"/>' },
    full_line: { title: 'Full Purse', svg: '<path d="M8.5 7.5h7l-1.6-3h-3.8z"/><path d="M8.5 7.5C5 10 4 13.5 4.6 16.2 5.3 19.4 8 21 12 21s6.7-1.6 7.4-4.8c.6-2.7-.4-6.2-3.9-8.7"/><circle cx="12" cy="14.5" r="2.6"/>' },
    airborne: { title: 'First Air', svg: '<path d="M3 18c4-1 7-4 9-9"/><path d="M12 9c1.5 3 4 5.5 9 6"/><circle cx="12" cy="5.5" r="2"/><path d="M5 21h14"/>' },
    double: { title: 'Twice Round', svg: '<path d="M12 4a8 8 0 1 1-7.4 5"/><path d="M4.6 4.5v4.6h4.6"/><path d="M12 8.5a3.5 3.5 0 1 1-3.3 2.3"/>' },
    showman: { title: 'Showman', svg: '<path d="m12 2.8 2.3 5 5.4.6-4 3.7 1.1 5.4L12 14.8l-4.8 2.7 1.1-5.4-4-3.7 5.4-.6z"/><path d="M5 21c2-1.6 4.4-2.4 7-2.4s5 .8 7 2.4"/>' },
    near_10: { title: 'Hair’s Breadth', svg: '<path d="M19.5 3.5C12 4.5 6.5 9.5 5.5 18.5"/><path d="M19.5 3.5c-1 6-4.5 11-11.5 13M19.5 3.5c-5.5 1.5-9.5 4.8-11.6 9.4"/><path d="M5.5 18.5 3.5 21"/>' },
    x5: { title: 'In Full Flow', svg: '<path d="m4 6 5 6-5 6M10 6l5 6-5 6M16 6l5 6-5 6"/>' },
    outrun: { title: 'Outrun the White', svg: '<path d="M2.5 20c2-4 3.5-6 5.5-6s2.5 2 4.5 2 3-4 5-4 2.5 3 4 8z"/><path d="M14 4l4 3-4 3M6 7h12"/>' },
    flawless: { title: 'Untouched', svg: '<path d="M12 2.8 19.5 5.6v6c0 4.6-3.2 8.2-7.5 9.6-4.3-1.4-7.5-5-7.5-9.6v-6z"/><path d="M12 7v10M8 11.5h8"/>' },
    swift: { title: 'Swift as the Wind', svg: '<path d="M3 9h11.5a3 3 0 1 0-3-3"/><path d="M3 13h15.5a3 3 0 1 1-3 3"/><path d="M3 17h7"/>' },
    true_north: { title: 'True North', svg: '<path d="m12 2.5 1.6 4.6 4.8.1-3.8 2.9 1.4 4.6L12 12l-4 2.7 1.4-4.6-3.8-2.9 4.8-.1z"/><path d="M5 21.5 9 17M19 21.5 15 17M12 15.5v6"/>' },
    shoulder: { title: 'Shoulder to Shoulder', svg: '<path d="M3 20c.4-4 2.4-6.4 5.5-6.4S13.6 16 14 20"/><circle cx="8.5" cy="8.5" r="3"/><path d="M10 20c.4-4 2.4-6.4 5.5-6.4S20.6 16 21 20"/><circle cx="15.5" cy="8.5" r="3"/>' }
  };

  function featIcon(id) {
    var f = FEATS[id];
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'
      + (f ? f.svg : '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>') + '</svg>';
  }
  // ---- painted art (feat medals, the epilogue plate): an enhancement over the drawn icons. Loaded only when a toast or the
  // end card needs it; on any load error the drawn icon simply stays. FDUI.ART.base can be changed before create().
  var ART = { base: './assets/items/descent/', medals: false, epilogue: '' };
  var IMGS = {};   // url -> { s: 0 loading | 1 ok | -1 failed, cb: [] }
  function preload(url, cb) {
    if (!url) { if (cb) cb(false); return; }
    var c = IMGS[url];
    if (c) { if (c.s === 0) { if (cb) c.cb.push(cb); } else if (cb) cb(c.s === 1); return; }
    c = IMGS[url] = { s: 0, cb: cb ? [cb] : [] };
    function done(ok) {
      c.s = ok ? 1 : -1;
      if (!ok && IMGS[url] === c) delete IMGS[url];   // a failed load (a flaky connection) is tried again the next time it is needed
      var l = c.cb; c.cb = [];
      for (var i = 0; i < l.length; i++) { try { l[i](ok); } catch (e) {} }
    }
    try {
      var im = new Image();
      im.decoding = 'async';
      im.onload = function () { done(true); };
      im.onerror = function () { done(false); };
      im.src = url;
    } catch (e) { done(false); }
  }
  function medalUrl(id, locked) {
    return ART.medals && id && FEATS[id] ? ART.base + 'feat_' + id + (locked ? '_locked' : '') + '.png' : null;
  }
  // put the medal over the drawn icon inside `box` (a .fd-wfeat or .fd-feat-ic) once it has loaded
  function dressMedal(box, id, locked, again) {
    var url = medalUrl(id, locked);
    if (!box || !url) return;
    preload(url, function (ok) {
      // one more try a moment later (a dropped request on a weak connection); after that the drawn icon stays
      if (!ok) { if (!again) setTimeout(function () { if (document.documentElement.contains(box)) dressMedal(box, id, locked, true); }, 1200); return; }
      if (box.querySelector('img.fd-medal')) return;
      var img = document.createElement('img');
      img.className = 'fd-medal';
      img.alt = '';
      img.setAttribute('aria-hidden', 'true');
      img.setAttribute('draggable', 'false');
      img.onerror = function () { box.classList.remove('has-medal'); if (img.parentNode) img.parentNode.removeChild(img); };
      img.src = url;
      box.appendChild(img);
      box.classList.add('has-medal');
    });
  }
  function fmtNum(n) {
    n = Math.round(+n || 0);
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17.1l-6.1 3.5 1.5-6.8L2.2 9.2l6.9-.7z"/></svg>';

  var MUTE_KEY = 'order_s29_descent_muted';
  function loadMuted() { try { var v = window.localStorage.getItem(MUTE_KEY); return v === '1' ? true : v === '0' ? false : null; } catch (e) { return null; } }
  function saveMuted(m) { try { window.localStorage.setItem(MUTE_KEY, m ? '1' : '0'); } catch (e) {} }

  function keptLine(k) {
    if (!k || (k.coins == null && k.score == null)) return '';
    var parts = [];
    if (k.coins != null) parts.push('<span class="fd-coin-ic">' + ICON.coin + '</span><b>' + fmtNum(k.coins) + '</b> coins');
    if (k.score != null) parts.push('<b>' + fmtNum(k.score) + '</b> points');
    return '<p class="fd-kept">Still yours: ' + parts.join(' and ') + '.</p>';
  }

  // (15-12 review) two small pictures for the How to play: the Plough pointing to Polaris over a split track, and the duel
  var PIC = {
    north: '<div class="fd-gs fd-pic" aria-hidden="true"><svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#0b1430"/>'
      + '<polyline points="14,40 26,36 30,48 18,52 14,40" fill="none" stroke="#9fb6e6" stroke-width="1.4"/><polyline points="18,52 8,62 4,74 2,86" fill="none" stroke="#9fb6e6" stroke-width="1.4"/>'
      + '<line x1="26" y1="36" x2="66" y2="16" stroke="#ffd98a" stroke-width="1.6" stroke-dasharray="3 3"/>'
      + '<circle cx="66" cy="16" r="4" fill="#fff"/><circle cx="66" cy="16" r="8" fill="none" stroke="#ffd98a" stroke-width="1.4"/><circle cx="86" cy="30" r="2.6" fill="#fff"/><circle cx="44" cy="62" r="2.6" fill="#fff"/>'
      + '<path d="M50 100 L40 70 M50 100 L66 70" stroke="#dbe8f7" stroke-width="2" fill="none"/><path d="M66 70 l-4 6 h8 z" fill="#ffd98a"/></svg></div>',
    duel: '<div class="fd-gs fd-pic" aria-hidden="true"><svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#1b2a44"/>'
      + '<path d="M38 6 10 98M62 6l28 92M50 6v92" stroke="#dbe8f7" stroke-opacity=".5" stroke-width="1.2" fill="none"/>'
      + '<rect x="24" y="62" width="16" height="22" rx="3" fill="#5b79c9"/><rect x="58" y="58" width="16" height="22" rx="3" fill="#8a8f99"/>'
      + '<path d="M56 50 l-10 4 l10 4" fill="none" stroke="#e8645a" stroke-width="2.4"/><text x="66" y="44" font-size="13" fill="#ffd98a" text-anchor="middle">♪</text></svg></div>'
  };
  function gestureStage(kind) {
    // a small framed "roof" with three lanes in perspective, a runner token and a hand that swipes
    return ''
      + '<div class="fd-gs fd-gs-' + kind + '" aria-hidden="true">'
      +   '<svg class="fd-gs-lanes" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M40 6 8 98M60 6l32 92" stroke="#dbe8f7" stroke-width="1.6" fill="none"/><path d="M47 6 36 98M53 6l11 92" stroke="#dbe8f7" stroke-opacity=".38" stroke-width="1.1" stroke-dasharray="4 5" fill="none"/></svg>'
      +   (kind === 'up' ? '<span class="fd-gs-block is-low"></span>' : '')
      +   (kind === 'down' ? '<span class="fd-gs-block is-high"></span>' : '')
      +   (kind === 'side' ? '<span class="fd-gs-block is-wall"></span>' : '')
      +   (kind === 'trick' ? '<span class="fd-gs-block is-ramp"></span>' : '')
      +   '<span class="fd-gs-runner"><span class="fd-gs-shadow"></span><span class="fd-gs-body"></span></span>'
      +   '<span class="fd-gs-trail"></span>'
      +   '<span class="fd-gs-hand">' + ICON.hand + '<span class="fd-gs-touch"></span></span>'
      + '</div>';
  }

  function create(root, handlers) {
    handlers = handlers || {};
    if (!root) root = document.body;
    var el = document.createElement('div');
    el.className = 'fd-ui';
    el.setAttribute('data-screen', 'none');
    if (reducedMotion()) el.classList.add('is-reduced');
    el.innerHTML = ''
      + '<div class="fd-flash" aria-hidden="true"></div>'
      + '<div class="fd-hud is-hidden">'
      +   '<div class="fd-hud-row">'
      +     '<button type="button" class="fd-hbtn fd-hud-pause" aria-label="Pause">' + ICON.pause + '</button>'
      +     '<div class="fd-gap" role="meter" aria-label="Gap to the courier" aria-valuemin="0" aria-valuemax="100" aria-valuenow="40">'
      +       '<div class="fd-gap-track">'
      +         '<div class="fd-gap-aval"></div><div class="fd-gap-fill"></div>'
      +         '<span class="fd-gap-end" aria-hidden="true"></span>'
      +         '<span class="fd-gap-me" aria-hidden="true">S</span>'
      +         '<span class="fd-gap-scout" aria-hidden="true">' + ICON.hood + '</span>'
      +       '</div>'
      +       '<div class="fd-gap-cap"><span class="fd-gap-word">In sight</span><span class="fd-stumble" aria-hidden="true"><i></i><i></i></span></div>'
      +     '</div>'
      +     '<button type="button" class="fd-hbtn fd-hud-mute" aria-label="Sound off">' + ICON.soundOn + '</button>'
      +   '</div>'
      +   '<div class="fd-hud-sub">'
      +     '<div class="fd-legs" aria-label="Leg 1 of ' + NLEGS + '">' + new Array(NLEGS + 1).join('<span class="fd-leg-pip"></span>') + '<span class="fd-leg-word">Leg 1</span>'
      +       '<span class="fd-sparkpips" aria-label="Sled-bells" hidden>' + new Array(NBELLS + 1).join('<span></span>') + '</span></div>'
      +     '<div class="fd-stride" data-level="1" aria-label="Flow x1"><b class="fd-stride-x">\u00d71</b><span class="fd-chain"><i class="fd-chain-fill"></i></span></div>'
      +     '<div class="fd-purse">'
      +       '<span class="fd-score" aria-label="Score"><span class="fd-score-n">0</span></span>'
      +       '<span class="fd-coins" aria-label="Coins"><span class="fd-coin-ic">' + ICON.coin + '</span><span class="fd-coin-n">0</span></span>'
      +     '</div>'
      +   '</div>'
      + '</div>'
      + '<div class="fd-pops" aria-hidden="true"></div>'
      + '<div class="fd-banner" aria-live="polite"></div>'
      + '<div class="fd-legclear" aria-live="polite"></div>'
      + '<div class="fd-feat" role="status" aria-live="polite"></div>'
      + '<div class="fd-toast" aria-live="polite"></div>'
      + '<div class="fd-say" aria-live="polite"></div>'
      + '<div class="fd-gust" aria-hidden="true"></div>'
      + '<div class="fd-sky" aria-hidden="true"></div>'
      + '<div class="fd-north" aria-hidden="true"><span>\u2605</span><b>Polaris</b><i>\u25BC</i></div>'
      + '<div class="fd-duel" aria-live="polite" hidden></div>'
      + '<div class="fd-count" aria-live="assertive"></div>'
      + '<div class="fd-pads" hidden>'
      +   '<div class="fd-pad-grp"><button type="button" class="fd-pad" data-dir="left" aria-label="Move left">◀</button><button type="button" class="fd-pad" data-dir="right" aria-label="Move right">▶</button></div>'
      +   '<div class="fd-pad-grp"><button type="button" class="fd-pad" data-dir="down" aria-label="Duck">▼</button><button type="button" class="fd-pad" data-dir="up" aria-label="Jump">▲</button></div>'
      + '</div>'
      + '<div class="fd-screen" role="dialog" aria-modal="true" hidden></div>';
    root.appendChild(el);

    var q = function (s) { return el.querySelector(s); };
    var ui = {
      flash: q('.fd-flash'), hud: q('.fd-hud'), pause: q('.fd-hud-pause'), mute: q('.fd-hud-mute'),
      gap: q('.fd-gap'), gapFill: q('.fd-gap-fill'), gapScout: q('.fd-gap-scout'), gapMe: q('.fd-gap-me'), gapWord: q('.fd-gap-word'),
      stumble: q('.fd-stumble'), legs: q('.fd-legs'), legWord: q('.fd-leg-word'), pips: el.querySelectorAll('.fd-leg-pip'),
      sparkpips: q('.fd-sparkpips'), coins: q('.fd-coins'), coinN: q('.fd-coin-n'), banner: q('.fd-banner'), toast: q('.fd-toast'),
      count: q('.fd-count'), pads: q('.fd-pads'), screen: q('.fd-screen'),
      stride: q('.fd-stride'), strideX: q('.fd-stride-x'), chainFill: q('.fd-chain-fill'), score: q('.fd-score'), scoreN: q('.fd-score-n'),
      pops: q('.fd-pops'), legclear: q('.fd-legclear'), feat: q('.fd-feat'), say: q('.fd-say'), gust: q('.fd-gust'), gapAval: q('.fd-gap-aval'),
      sky: q('.fd-sky'), north: q('.fd-north'), duel: q('.fd-duel')
    };
    var st = { screen: 'none', muted: false, coins: 0, gap: -1, leg: 0, data: null, prevScreen: null, sync: null };
    var timers = { count: [], banner: 0, toast: 0, flash: 0, coin: 0, stride: 0, legclear: [], feat: 0, win: [] };
    st.stride = 1; st.score = 0; st.scoreShown = 0; st.scoreRaf = 0; st.featQ = []; st.featOn = false; st.lastCoinPop = null; st.popSide = 1;

    function sound(name, opts) { try { if (handlers.sound) handlers.sound(name, opts || {}); } catch (e) {} }
    function call(name, arg) { try { if (typeof handlers[name] === 'function') return handlers[name](arg); } catch (e) { if (window.console) console.warn('[FDUI] ' + name, e); } }

    // ---- HUD buttons ----
    ui.pause.addEventListener('click', function (e) { e.stopPropagation(); sound('uiTap'); call('onPause'); });
    ui.mute.addEventListener('click', function (e) {
      e.stopPropagation();
      setMuted(!st.muted); saveMuted(st.muted);           // only the player's own choice is remembered, not the Hub's mute
      if (!st.muted) sound('uiTap');
      call('onMute', st.muted);
    });
    function setMuted(m) {
      st.muted = !!m;
      ui.mute.innerHTML = st.muted ? ICON.soundOff : ICON.soundOn;
      ui.mute.setAttribute('aria-label', st.muted ? 'Sound on' : 'Sound off');
      ui.mute.classList.toggle('is-off', st.muted);
      var pm = ui.screen.querySelector('.fd-act-mute');
      if (pm) pm.textContent = st.muted ? 'Sound: off' : 'Sound: on';
    }

    // ---- optional on-screen pads ----
    Array.prototype.forEach.call(el.querySelectorAll('.fd-pad'), function (b) {
      b.addEventListener('pointerdown', function (e) {
        e.preventDefault(); e.stopPropagation();
        b.classList.add('is-on');
        call('onInput', b.getAttribute('data-dir'));
      });
      var off = function () { b.classList.remove('is-on'); };
      b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
    });

    // ---- screen clicks (delegated) ----
    ui.screen.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!t) {
        // the whole title screen is a "Tap to start"
        if (st.screen === 'title') { sound('uiTap'); call('onStart'); }
        return;
      }
      e.stopPropagation();
      act(t.getAttribute('data-act'));
    });
    function act(a) {
      if (a !== 'mute') sound('uiTap');
      if (a === 'start') call('onStart');
      else if (a === 'howto') { if (handlers.onHowto) call('onHowto'); else show('howto', { back: st.screen }); }
      else if (a === 'howtoDone') {
        var back = st.data && st.data.back;
        if (back === 'pause' || back === 'title') show(back, st.prevData || {});
        else call('onHowtoDone');
      }
      else if (a === 'resume') call('onResume');
      else if (a === 'lessonDone') call('onLessonDone');
      else if (a === 'retry') call('onRetry');
      else if (a === 'quit') call('onQuit');
      else if (a === 'finish') call('onFinish');
      else if (a === 'replay') call('onReplay');
      else if (a === 'retrySync') call('onRetrySync');
      else if (a === 'easy') { call('onEasy'); var eb = ui.screen.querySelector('.fd-easy'); if (eb) { eb.textContent = 'Gentle pace is on'; eb.disabled = true; } }
      else if (a === 'mute') { setMuted(!st.muted); saveMuted(st.muted); if (!st.muted) sound('uiTap'); call('onMute', st.muted); }
    }
    ui.screen.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    ui.screen.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });

    // keyboard on modal screens: Enter / Space = the main button; Escape = back / resume. Capture phase on window, so the
    // game's own key handler never also reads the same press (no jump on the frame the pause closes).
    function onKey(e) {
      if (!el.isConnected || !isModal()) return;
      var k = e.key;
      if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
        var focused = document.activeElement;
        e.stopImmediatePropagation();
        if (focused && el.contains(focused) && focused.tagName === 'BUTTON') return; // the button's own click
        var main = ui.screen.querySelector('.fd-main');
        e.preventDefault();
        if (st.screen === 'title') { sound('uiTap'); call('onStart'); return; }
        if (main) act(main.getAttribute('data-act'));
      } else if (k === 'Escape') {
        e.preventDefault(); e.stopImmediatePropagation();
        if (st.screen === 'pause') act('resume');
        else if (st.screen === 'howto') {
          var bk = st.data && st.data.back;
          if (bk === 'pause' || bk === 'title') act('howtoDone');
          else { sound('uiTap'); show('title', st.titleData || {}); }
        }
        else if (st.screen === 'title') act('quit');
      } else if (/^Arrow|^[wasdWASD]$/.test(k)) {
        e.stopImmediatePropagation();
      }
    }
    window.addEventListener('keydown', onKey, true);

    function isModal() { return /^(title|howto|pause|fail|win|lesson|duelLesson)$/.test(st.screen); }

    // a card taller than the screen scrolls inside .fd-scroll: a soft fade at its lower edge says there is more
    function markOverflow() {
      var sc = ui.screen.querySelector('.fd-scroll');
      if (!sc) return;
      var card = sc.parentNode, over = sc.scrollHeight > sc.clientHeight + 2;
      card.classList.toggle('is-overflow', over);
      card.classList.toggle('is-end', !over || sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 4);
    }
    ui.screen.addEventListener('scroll', function (e) { if (e.target && e.target.classList && e.target.classList.contains('fd-scroll')) markOverflow(); }, true);
    function onResize() { if (isModal()) markOverflow(); }
    window.addEventListener('resize', onResize);

    // sound off is remembered across reloads
    if (loadMuted() === true) { setMuted(true); call('onMute', true); }

    // ---- screens ----
    function closeBtn() { return '<button type="button" class="fd-x" data-act="quit" aria-label="Leave the descent">' + ICON.close + '</button>'; }
    // every card = .fd-scroll (the story; scrolls inside the card on short screens; the game lets touchmove through it)
    // + .fd-foot (the primary button and its links; never scrolls away)
    function frame(cls, body, foot) {
      return '<div class="fd-card ' + cls + '"><span class="fd-corner is-tl"></span><span class="fd-corner is-tr"></span><span class="fd-corner is-bl"></span><span class="fd-corner is-br"></span>'
        + '<div class="fd-scroll">' + body + '</div>' + (foot ? '<div class="fd-foot">' + foot + '</div>' : '') + '</div>';
    }

    var BUILD = {
      title: function (d) {
        var touch = d.touch != null ? !!d.touch : isTouch();
        var lines = d.lines || [
          'The shelf in the dome has opened, and someone saw. High on the ridge, a lookout of the Ashes is already on a sled, racing down to carry the news.',
          'A silver bell rings on his sled with every bump.',
          'In the shed by the door waits the observatory’s old wooden sled. Silvia drags it out into the snow. Down the mountain, before the news gets there.'
        ];
        var p = '';
        for (var i = 0; i < lines.length; i++) p += '<p class="fd-line" style="--i:' + i + '">' + esc(lines[i]) + '</p>';
        return closeBtn() + frame('is-title',
          '<div class="fd-kicker">' + esc(d.kicker || 'A bonus chase') + '</div>'
          + '<h2 class="fd-title">The Frozen Descent</h2>'
          + '<div class="fd-rule" aria-hidden="true">' + ICON.eclipse + '</div>'
          + '<div class="fd-lines">' + p + '</div>'
          + (d.done ? '<p class="fd-note">You caught this courier once already. Ride it again for the joy of it.</p>' : '')
          + (d.noGL ? '<p class="fd-note is-warn">This screen cannot draw the 3D mountain. Try another browser, or turn on hardware graphics.</p>' : ''),
          '<button type="button" class="fd-btn fd-main fd-tapstart" data-act="start">' + (touch ? 'Tap to start' : 'Press Space to start') + '</button>'
          + '<button type="button" class="fd-link" data-act="howto">How to play</button>');
      },
      howto: function (d) {
        var touch = d.touch != null ? !!d.touch : isTouch();
        var keys = d.keyboard != null ? !!d.keyboard : !touch;
        function row(kind, verb, what, key) {
          return '<li class="fd-how">' + gestureStage(kind)
            + '<div class="fd-how-txt"><b>' + verb + '</b><span>' + what + '</span>'
            + (keys ? '<em class="fd-keys">' + key + '</em>' : '') + '</div></li>';
        }
        return frame('is-howto',
          '<div class="fd-kicker">How to play</div>'
          + '<h2 class="fd-title">Ride, Silvia</h2>'
          + '<ul class="fd-hows">'
          +   row('side', touch ? 'Swipe left or right' : 'Left or right', 'Steer. Rocks and pines cannot be jumped. On ice the sled slides a little past.', '<kbd>←</kbd><kbd>→</kbd> or <kbd>A</kbd><kbd>D</kbd>')
          +   row('up', touch ? 'Swipe up' : 'Up', 'Hop over snow drifts and fallen logs.', '<kbd>↑</kbd> <kbd>W</kbd> or <kbd>Space</kbd>')
          +   row('down', touch ? 'Swipe down' : 'Down', 'Duck flat under low branches and ice. In the air, it drops you fast.', '<kbd>↓</kbd> or <kbd>S</kbd>')
          +   row('trick', touch ? 'Swipe in the air' : 'Steer keys in the air', 'Off a snow ramp: left or right spins, up flips. Finish it before you land.', '<kbd>←</kbd><kbd>→</kbd><kbd>↑</kbd>')
          + '</ul>'
          + '<div class="fd-kicker fd-how-k">Then, near the end</div>'
          + '<ul class="fd-hows">'
          +   '<li class="fd-how">' + PIC.north + '<div class="fd-how-txt"><b>The whiteout: follow Polaris</b><span>The track splits six times. The clouds open: find the Plough (a pan of seven stars), follow its two end stars to Polaris, and steer into the way under it. The game shows you how the first time.</span></div></li>'
          +   '<li class="fd-how">' + PIC.duel + '<div class="fd-how-txt"><b>The duel: three bumps</b><span>The courier rides beside you. When the red strip says <i>He leans in</i>, steer away or hop. Right after he misses, he wobbles: steer toward him to bump him. Three bumps and his bell is yours.</span></div></li>'
          + '</ul>'
          + '<p class="fd-tip">Clip the side of something and the sled stumbles. Stumble twice in a row and the courier gets away. Gold coins close the gap.</p>'
          ,
          '<button type="button" class="fd-btn fd-main" data-act="howtoDone">' + (d.back === 'pause' ? 'Back' : 'I’m ready') + '</button>');
      },
      // (15-12 review) the first fork of the whiteout: the game waits while the sky is explained, step by step, on the real sky
      // of this fork. d = the sky (as sky()) + right (the index of the way under Polaris)
      lesson: function (d) {
        var touch = isTouch();
        var steps = [
          ['Find the Plough', 'Seven stars shaped like a pan with a long handle. It is the biggest shape in this sky.'],
          ['Follow its two pointer stars', 'The two stars at the end of the pan, away from the handle, point in a straight line to Polaris.'],
          ['That star is Polaris, the North Star', 'The other bright stars are only there to fool you. Polaris is the one at the end of the line.'],
          ['Ride the way under Polaris', 'Steer into the way that lies under it before the rocks split the track. This time: the ' + esc((d.ways && d.ways[d.right] && d.ways[d.right].name) || 'marked') + ' way, marked in gold.']
        ];
        var li = '';
        steps.forEach(function (t, i) { li += '<li class="fd-les-step" style="--i:' + i + '"><b><span>' + (i + 1) + '</span>' + esc(t[0]) + '</b><em>' + t[1] + '</em></li>'; });
        return frame('is-lesson',
          '<div class="fd-kicker">The whiteout · how to find the way</div>'
          + '<h2 class="fd-title">Follow Polaris</h2>'
          + '<div class="fd-les-sky">' + skySvg(d, { lesson: true, right: d.right }) + '</div>'
          + '<ol class="fd-les-steps">' + li + '</ol>'
          + '<p class="fd-tip">Six times the track splits, and each time the clouds open for about two seconds. When they close, a gold star stays at the top of the screen over the right way. A wrong way never ends the ride: it is only longer, and the avalanche comes closer.</p>',
          '<button type="button" class="fd-btn fd-main" data-act="lessonDone">' + (touch ? 'Got it. Ride!' : 'Got it. Ride! (Space)') + '</button>');
      },
      // (15-12 review) the duel, shown once before it starts
      duelLesson: function (d) {
        var touch = d.touch != null ? !!d.touch : isTouch();
        var away = touch ? 'swipe away from him' : 'press the arrow away from him', toward = touch ? 'swipe toward him' : 'press the arrow toward him';
        var steps = [
          ['He leans in: get away', 'A red strip says <i>He leans in</i> and shows his side. Before he hits, ' + away + ', or hop.'],
          ['He wobbles: bump him', 'When he misses, he wobbles and the strip turns gold: <i>Bump him!</i> Quick, ' + toward + '.'],
          ['Three bumps win the bell', 'The three marks on the strip count your bumps. On the third, his silver bell flies and you catch it.']
        ];
        var li = '';
        steps.forEach(function (t, i) { li += '<li class="fd-les-step" style="--i:' + i + '"><b><span>' + (i + 1) + '</span>' + esc(t[0]) + '</b><em>' + t[1] + '</em></li>'; });
        return frame('is-lesson',
          '<div class="fd-kicker">The last stretch · the duel</div>'
          + '<h2 class="fd-title">Side by side</h2>'
          + '<div class="fd-les-pic">' + PIC.duel + '</div>'
          + '<ol class="fd-les-steps">' + li + '</ol>'
          + '<p class="fd-tip">If he shoves you, the avalanche comes a little closer, but the ride goes on. Snow drifts still come in the free lane: hop them.</p>',
          '<button type="button" class="fd-btn fd-main" data-act="lessonDone">' + (touch ? 'Got it. Ride!' : 'Got it. Ride! (Space)') + '</button>');
      },
      pause: function (d) {
        return frame('is-pause',
          '<div class="fd-kicker">' + esc(legLine(d)) + '</div>'
          + '<h2 class="fd-title">A breath of cold air</h2>'
          + '<p class="fd-desc">The courier has stopped too, somewhere below in the snow. Nothing moves until you do.</p>',
          '<button type="button" class="fd-btn fd-main" data-act="resume">Ride on</button>'
          + '<div class="fd-row2">'
          +   '<button type="button" class="fd-btn2" data-act="howto">How to play</button>'
          +   '<button type="button" class="fd-btn2 fd-act-mute" data-act="mute">' + (st.muted ? 'Sound: off' : 'Sound: on') + '</button>'
          + '</div>'
          + '<button type="button" class="fd-link" data-act="quit">Leave the descent</button>');
      },
      fail: function (d) {
        var kind = d.kind || 'crash';
        var T = {
          crash: ['Into the snow', 'The sled hit it square and tipped. Silvia shakes the snow from her hood. The courier has not gone far.',
                  'Rocks, pines and ice walls: steer round. Low things: hop. Hanging things: duck.'],
          fall: ['Over the edge', 'The snow gave way under the runners. Silvia catches a root and climbs back up with the sled.',
                 'Mind the edges. The ramps throw you over the gaps; the old bridge holds in the middle only.'],
          escaped: ['The courier got away', 'Two stumbles, one after the other, and the grey hood vanishes among the pines.',
                    'A stumble is a side bump. Give yourself a breath between moves.'],
          lost: ['The courier got away', 'Too far ahead to follow. Only his tracks are left in the snow.',
                 'Every trail of gold coins closes the gap a little.'],
          buried: ['The snow caught up', 'The white wall rolls over the track. Silvia digs out, coughing snow. She has to go again.',
                   'Do not stop for anything. Gold coins and clean moves keep you ahead of it.'],
          trick: ['A crooked landing', 'The sled came down mid-spin and threw her off.',
                  'Start a trick early in the jump, and only one more if there is air left.'],
          outrode: ['The courier rode clear', 'He kept his bell and pulled away toward the hut, out of reach.',
                    'Three bumps win the bell. After he misses a shove he wobbles: swipe toward him then.']
        };
        if (kind === 'stumble') kind = 'escaped';
        var t = T[kind] || T.crash;
        var tries = d.tries ? '<span class="fd-tries">Try ' + (d.tries + 1) + ' coming up</span>' : '';
        return frame('is-fail is-' + kind,
          '<div class="fd-kicker">' + esc(legLine(d)) + '</div>'
          + '<h2 class="fd-title">' + esc(d.title || t[0]) + '</h2>'
          + '<p class="fd-desc">' + esc(d.text || t[1]) + '</p>'
          + '<p class="fd-tip">' + esc(d.tip || t[2]) + '</p>'
          + keptLine(d.kept),
          '<button type="button" class="fd-btn fd-main" data-act="retry">' + (d.checkpoint ? 'Ride the duel again' : 'Ride this leg again') + '</button>'
          + (d.offerEasy ? '<button type="button" class="fd-btn2 fd-easy" data-act="easy">' + (d.easy ? 'Gentle pace is on' : 'Take it at a gentler pace') + '</button>' : '')
          + tries
          + '<button type="button" class="fd-link" data-act="quit">Leave the descent</button>');
      },
      win: function (d) {
        var relic = d.relic || RELIC;
        var ep = d.epilogue || [
          'Above the shepherds’ hut the third bump shakes the silver bell from the courier’s sled, and Silvia catches it in the air. On the flat the avalanche slows and sinks into the snow.',
          'He rides off into the dark without it. His news is lost on the mountain. The bell stays in Silvia’s hand. It rings with the same note as the bells on the observatory door.'
        ];
        var p = '';
        for (var i = 0; i < ep.length; i++) p += '<p class="fd-line" style="--i:' + i + '">' + esc(ep[i]) + '</p>';
        function stat(v, l) { return '<div class="fd-stat"><b>' + esc(v) + '</b><span>' + l + '</span></div>'; }
        var stats = stat(fmtTime(d.time), 'Time')
          + stat(d.coins != null ? d.coins : 0, 'Coins')
          + stat(d.stumbles != null ? d.stumbles : 0, 'Stumbles')
          + stat(d.tries != null ? d.tries : 1, d.tries === 1 ? 'Try' : 'Tries');
        var sync = d.sync ? '<div class="fd-sync is-' + esc(d.sync.state || 'info') + '">' + esc(d.sync.text || '') + '</div>' : '<div class="fd-sync" hidden></div>';
        var hasScore = d.score != null;
        var bestN = d.best != null ? (typeof d.best === 'object' ? d.best.score : d.best) : null;
        var scoreBox = hasScore
          ? '<div class="fd-win-score"><span class="fd-relic-k">Score</span><b class="fd-win-score-n" data-to="' + Math.round(+d.score || 0) + '">0</b>'
            + '<span class="fd-win-best">' + (d.newBest ? (d.prevBest != null ? 'Before: ' + fmtNum(typeof d.prevBest === 'object' ? d.prevBest.score : d.prevBest) : '') : (bestN != null ? 'Best ' + fmtNum(bestN) : '')) + '</span>'
            + '<span class="fd-ribbon" aria-hidden="true">New best!</span></div>'
          : '';
        var hon = '';
        if (Array.isArray(d.stars) && d.stars.length) {
          var rows = '', ROMAN = ['I', 'II', 'III', 'IV', 'V'];
          for (var li = 0; li < d.stars.length; li++) {
            var ss = '';
            for (var k = 0; k < 3; k++) ss += '<i class="fd-wstar' + ((d.stars[li] || [])[k] ? ' is-got' : '') + '" data-leg="' + li + '" data-k="' + k + '">' + STAR + '</i>';
            rows += '<span class="fd-wleg"><em>' + (ROMAN[li] || li + 1) + '</em>' + ss + '</span>';
          }
          hon += '<div class="fd-wstars" aria-label="Stars per leg">' + rows + '</div>';
        }
        if (Array.isArray(d.feats) && d.feats.length) {
          var got = 0, fic = '', news = [];
          d.feats.forEach(function (f) {
            if (f.got) got++;
            if (f.new) news.push(f.title || (FEATS[f.id] || {}).title || f.id);
            fic += '<i class="fd-wfeat' + (f.got ? ' is-got' : '') + (f.new ? ' is-new' : '') + '" data-feat="' + esc(f.id || '') + '" title="' + esc(f.title || (FEATS[f.id] || {}).title || '') + '">' + featIcon(f.id) + '</i>';
          });
          hon += '<div class="fd-wfeats"><span class="fd-wfeats-k">Feats <b>' + got + ' of ' + (d.featsTotal || d.feats.length) + '</b></span><span class="fd-wfeats-row">' + fic + '</span>'
            + (news.length ? '<span class="fd-wfeats-new">New: ' + esc(news.join(', ')) + '</span>' : '') + '</div>';
        }
        // the epilogue engraving: the src is set after the card is in, only if the plate is shown at this size
        var plate = d.epilogueArt === false || !ART.epilogue ? ''
          : '<figure class="fd-plate" aria-hidden="true"><img class="fd-plate-img" alt="" decoding="async" loading="lazy" draggable="false"></figure>';
        return frame('is-win' + (hasScore ? ' has-score' : '') + (d.newBest ? ' is-best' : ''),
          plate
          + '<div class="fd-kicker">' + esc(d.kicker || 'The shepherds’ hut') + '</div>'
          + '<h2 class="fd-title">' + esc(d.title || 'The bell is hers') + '</h2>'
          + '<div class="fd-win-body">'
          +   '<div class="fd-lines">' + p + '</div>'
          +   '<div class="fd-relic"><div class="fd-relic-glow"><img src="' + esc(relic.image) + '" alt="" width="112" height="112"></div>'
          +     '<div class="fd-relic-txt"><span class="fd-relic-k">Bonus relic</span><b>' + esc(relic.name) + '</b></div></div>'
          +   scoreBox
          +   (hon ? '<div class="fd-honours">' + hon + '</div>' : '')
          +   '<div class="fd-stats">' + stats + '</div>'
          + '</div>',
          sync
          + '<div class="fd-acts"><button type="button" class="fd-btn fd-main" data-act="finish">' + esc(d.finishLabel || 'Back to the Hub') + '</button>'
          + (d.showReplay === false ? '' : '<button type="button" class="fd-link" data-act="replay">Ride it again</button>') + '</div>'
          + '<button type="button" class="fd-link fd-retrysync" data-act="retrySync"' + (d.retrySync ? '' : ' hidden') + '>Try saving again</button>');
      }
    };

    function clearCount() {
      for (var i = 0; i < timers.count.length; i++) clearTimeout(timers.count[i]);
      timers.count = [];
      ui.count.className = 'fd-count';
      ui.count.innerHTML = '';
    }

    function countdown(d) {
      clearCount();
      var from = d.from || 3;
      var step = d.step || (reducedMotion() ? 700 : 760);
      var seq = [];
      for (var n = from; n >= 1; n--) seq.push(n);
      seq.push(0);
      ui.count.classList.add('is-on');
      seq.forEach(function (n, i) {
        timers.count.push(setTimeout(function () {
          ui.count.innerHTML = '<span class="fd-num' + (n === 0 ? ' is-go' : '') + '">' + (n === 0 ? esc(d.goText || 'Go!') : n) + '</span>';
          if (n === 0) { sound('go'); call('onGo'); }
          else sound('countdownTick', { n: n });
        }, i * step));
      });
      timers.count.push(setTimeout(function () { ui.count.className = 'fd-count'; ui.count.innerHTML = ''; if (st.screen === 'countdown') st.screen = 'none'; el.setAttribute('data-screen', st.screen); }, seq.length * step - step + 620));
    }

    function legIntro(d) {
      clearTimeout(timers.banner);
      yieldFeat();
      ui.banner.innerHTML = '<span class="fd-ban-k">Leg ' + ((d && d.leg) || 1) + ' of ' + ((d && d.legs) || NLEGS) + '</span><b>' + esc(legName(d)) + '</b>'
        + (d && d.sub ? '<span class="fd-ban-s">' + esc(d.sub) + '</span>' : '');
      ui.banner.classList.remove('is-on');
      void ui.banner.offsetWidth;
      ui.banner.classList.add('is-on');
      timers.banner = setTimeout(function () { ui.banner.classList.remove('is-on'); }, (d && d.ms) || 2600);
    }

    function show(screen, data) {
      data = data || {};
      if (screen === 'legIntro') { legIntro(data); return; }
      if (screen === 'countdown') {
        hideModal();
        st.screen = 'countdown';
        el.setAttribute('data-screen', 'countdown');
        if (data.leg) legIntro({ leg: data.leg, legName: data.legName, legs: data.legs, ms: (data.from || 3) * 760 + 500 });
        countdown(data);
        return;
      }
      if (screen === 'none' || !BUILD[screen]) { hide(); return; }
      clearCount();
      if (screen === 'howto' && (st.screen === 'pause' || st.screen === 'title')) {
        st.prevData = st.data;
        if (!data.back) data.back = st.screen;
      }
      st.prevScreen = st.screen;
      st.screen = screen;
      st.data = data;
      if (screen === 'title') st.titleData = data;
      if (screen === 'win' && data.sync) st.sync = data.sync;
      ui.pops.innerHTML = ''; // floating labels belong to the run, not to a card
      el.setAttribute('data-screen', screen);
      ui.screen.innerHTML = BUILD[screen](data);
      ui.screen.hidden = false;
      ui.screen.setAttribute('aria-label', screen === 'title' ? 'The Frozen Descent' : (ui.screen.querySelector('.fd-title') || {}).textContent || screen);
      ui.screen.classList.remove('is-in');
      void ui.screen.offsetWidth;
      ui.screen.classList.add('is-in');
      ui.screen.scrollTop = 0;
      var sc = ui.screen.querySelector('.fd-scroll');
      if (sc) sc.scrollTop = 0;
      markOverflow();
      requestAnimationFrame(markOverflow);
      setTimeout(markOverflow, 450);
      var main = ui.screen.querySelector('.fd-main');
      if (main && !isTouch()) setTimeout(function () { try { main.focus({ preventScroll: true }); } catch (e) {} }, 60);
      if (screen === 'win') { dressWin(); winSequence(data); }
    }

    // painted medals for the feats row (won → medal, missing → its locked medal) and the epilogue plate, if this size shows it
    function dressWin() {
      var card = ui.screen.querySelector('.fd-card.is-win');
      if (!card) return;
      var fs = card.querySelectorAll('.fd-wfeat[data-feat]');
      for (var i = 0; i < fs.length; i++) dressMedal(fs[i], fs[i].getAttribute('data-feat'), !fs[i].classList.contains('is-got'));
      var fig = card.querySelector('.fd-plate'), img = fig && fig.querySelector('img');
      if (!img) return;
      var shown = false;
      try { shown = window.getComputedStyle(fig).display !== 'none'; } catch (e) {}
      if (!shown) return;   // skipped at this size: nothing is downloaded
      var url = ART.base + ART.epilogue, tried = 0;
      function drop() { if (fig.parentNode) fig.parentNode.removeChild(fig); markOverflow(); }
      img.onload = function () { fig.classList.add('is-loaded'); };
      // one more try a moment later (a dropped request); then the plate goes and the card closes up
      img.onerror = function () { if (tried++) drop(); else setTimeout(function () { if (fig.parentNode) { img.removeAttribute('src'); img.src = url; } }, 1200); };
      img.src = url;
      if (img.complete && img.naturalWidth) fig.classList.add('is-loaded');
    }

    // ---- the end card, revealed in steps: score counts up → stars → feats → "New best!" (a tap skips to the end)
    function clearWin() { for (var i = 0; i < timers.win.length; i++) clearTimeout(timers.win[i]); timers.win = []; cancelAnimationFrame(st.winRaf || 0); }
    function winSequence(d) {
      clearWin();
      var card = ui.screen.querySelector('.fd-card.is-win');
      if (!card) return;
      var nEl = card.querySelector('.fd-win-score-n'), to = nEl ? +nEl.getAttribute('data-to') || 0 : 0;
      var stars = card.querySelectorAll('.fd-wstar.is-got'), feats = card.querySelector('.fd-wfeats'), done = false;
      function finishAll(withSound) {
        if (done) return; done = true;
        clearWin();
        if (nEl) nEl.textContent = fmtNum(to);
        card.classList.add('is-counted', 'is-starred', 'is-feated');
        for (var i = 0; i < stars.length; i++) stars[i].classList.add('is-in');
        if (d.newBest) { card.classList.add('is-ribbon'); if (withSound) sound('newBest'); }
      }
      card.addEventListener('pointerdown', function () { finishAll(false); }, { once: true });
      if (reducedMotion()) { finishAll(true); return; }
      // quick and in parallel: the score counts up while the stars fill (all settled in about 1.5 s), then feats and ribbon
      var t0 = 350, dur = to > 0 ? Math.min(900, 450 + to / 25) : 0, step = 110, pending = 2;
      function part() { if (--pending === 0) timers.win.push(setTimeout(step3, 150)); }
      timers.win.push(setTimeout(function () {
        if (!nEl || !to) { card.classList.add('is-counted'); part(); return; }
        var start = performance.now(), lastTick = 0;
        (function frameFn(now) {
          if (done) return;
          var k = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - k, 3);
          nEl.textContent = fmtNum(to * e);
          if (now - lastTick > 70 && k < 1) { lastTick = now; sound('scoreTick', { p: k }); }
          if (k < 1) st.winRaf = requestAnimationFrame(frameFn);
          else { card.classList.add('is-counted'); part(); }
        })(start);
      }, t0));
      timers.win.push(setTimeout(function () {
        if (done) return;
        card.classList.add('is-starred');
        var perLeg = {};
        for (var i = 0; i < stars.length; i++) (function (s, i) {
          var leg = s.getAttribute('data-leg'); perLeg[leg] = (perLeg[leg] || 0) + 1; var n = perLeg[leg];
          timers.win.push(setTimeout(function () { s.classList.add('is-in'); sound('star', { n: n }); }, i * step));
        })(stars[i], i);
        timers.win.push(setTimeout(part, stars.length * step + 120));
      }, t0 + 150));
      function step3() {
        if (done) return;
        card.classList.add('is-feated');
        if (feats && feats.querySelector('.is-new')) sound('feat');
        timers.win.push(setTimeout(function () {
          if (d.newBest) { card.classList.add('is-ribbon'); sound('newBest'); }
          done = true;
        }, feats ? 520 : 120));
      }
    }
    function hideModal() {
      clearWin();
      ui.screen.hidden = true;
      ui.screen.innerHTML = '';
    }
    function hide() {
      clearCount();
      hideModal();
      st.screen = 'none';
      st.data = null;
      el.setAttribute('data-screen', 'none');
    }

    // ---- HUD ----
    function hud(d) {
      d = d || {};
      if (d.visible != null) ui.hud.classList.toggle('is-hidden', !d.visible);
      if (d.muted != null && !!d.muted !== st.muted) setMuted(d.muted);
      if (d.gap != null) {
        var g = Math.max(0, Math.min(1, +d.gap));
        if (Math.abs(g - st.gap) > 0.001) {
          st.gap = g;
          var pct = (g * 100).toFixed(1);
          ui.gapScout.style.left = pct + '%';
          ui.gapFill.style.width = pct + '%';
          ui.gap.setAttribute('aria-valuenow', Math.round(g * 100));
          var word = g < 0.22 ? 'Close behind' : g < 0.55 ? 'In sight' : g < 0.82 ? 'Pulling away' : 'Almost gone!';
          if (st.aval != null) word = st.aval > 0.7 ? 'The snow is on you!' : st.aval > 0.4 ? 'The snow is close' : 'Outrun the snow';
          if (ui.gapWord.textContent !== word) ui.gapWord.textContent = word;
          ui.gap.classList.toggle('is-close', g < 0.22);
          ui.gap.classList.toggle('is-warn', g >= 0.55 && g < 0.82);
          ui.gap.classList.toggle('is-danger', g >= 0.82);
        }
      }
      if (d.aval !== undefined) {
        var av = d.aval == null ? null : Math.max(0, Math.min(1, +d.aval));
        if (av !== st.aval) {
          st.aval = av;
          ui.gap.classList.toggle('is-aval', av != null);
          ui.gapAval.style.transform = 'scaleX(' + (av == null ? 0 : (0.08 + 0.92 * av)).toFixed(3) + ')';
          ui.gap.classList.toggle('is-aval-danger', av != null && av > 0.7);
          st.gap = -1;
        }
      }
      if (d.stumble != null) {
        // 0 = steady; 0 < s < 1 = one stumble still counting down its 4 s (s = what is left); >= 1 = just stumbled
        var s = Math.max(0, Math.min(1, +d.stumble));
        ui.stumble.classList.toggle('is-on', s > 0);
        ui.stumble.style.setProperty('--s', s.toFixed(2));
        ui.gapMe.classList.toggle('is-hurt', s > 0);
      }
      if (d.leg != null && d.leg !== st.leg) {
        st.leg = d.leg;
        for (var i = 0; i < ui.pips.length; i++) {
          ui.pips[i].classList.toggle('is-done', i < d.leg - 1);
          ui.pips[i].classList.toggle('is-now', i === d.leg - 1);
        }
        ui.legWord.textContent = 'Leg ' + d.leg;
        ui.legs.setAttribute('aria-label', 'Leg ' + d.leg + ' of ' + (d.legs || NLEGS));
      }
      if (d.legProgress != null) {
        var cur = ui.pips[(st.leg || 1) - 1];
        if (cur) cur.style.setProperty('--p', Math.max(0, Math.min(1, +d.legProgress)).toFixed(3));
      }
      if (d.sparks != null) {
        ui.sparkpips.hidden = false;
        var sp = ui.sparkpips.children;
        for (var j = 0; j < sp.length; j++) {
          var on = Array.isArray(d.sparks) ? !!d.sparks[j] : j < d.sparks;
          if (on && !sp[j].classList.contains('is-on')) { sp[j].classList.add('is-on', 'is-new'); (function (n) { setTimeout(function () { n.classList.remove('is-new'); }, 700); })(sp[j]); }
          else if (!on) sp[j].classList.remove('is-on');
        }
      }
      if (d.stride != null) {
        var L = Math.max(1, Math.min(5, d.stride | 0));
        if (L !== st.stride) {
          var rose = L > st.stride;
          st.stride = L;
          ui.stride.setAttribute('data-level', L);
          ui.strideX.textContent = '×' + L;
          ui.stride.setAttribute('aria-label', 'Flow x' + L);
          ui.stride.classList.remove('is-up', 'is-lost');
          void ui.stride.offsetWidth;
          ui.stride.classList.add(rose ? 'is-up' : 'is-lost');
          clearTimeout(timers.stride);
          timers.stride = setTimeout(function () { ui.stride.classList.remove('is-up', 'is-lost'); }, 700);
        }
      }
      if (d.chain != null) {
        var Ls = st.stride, from = d.chainFrom != null ? d.chainFrom : STRIDE_AT[Ls - 1], next = d.chainNext != null ? d.chainNext : STRIDE_AT[Ls];
        var prog = Ls >= 5 || next == null ? 1 : Math.max(0, Math.min(1, (d.chain - from) / Math.max(1, next - from)));
        ui.chainFill.style.transform = 'scaleX(' + prog.toFixed(3) + ')';
      }
      if (d.score != null && Math.round(d.score) !== st.score) {
        var target = Math.max(0, Math.round(+d.score || 0)), delta = target - st.score;
        st.score = target;
        if (delta < 0 || reducedMotion()) { st.scoreShown = target; ui.scoreN.textContent = fmtNum(target); if (delta < 0) bump(ui.score, 'is-down'); }
        else {
          if (delta >= 50) bump(ui.score, 'is-bonus');
          if (!st.scoreRaf) st.scoreRaf = requestAnimationFrame(rollScore);
        }
      }
      if (d.coins != null && d.coins !== st.coins) {
        var up = d.coins > st.coins;
        st.coins = d.coins;
        ui.coinN.textContent = d.coins;
        if (up) {
          ui.coins.classList.remove('is-pop');
          void ui.coins.offsetWidth;
          ui.coins.classList.add('is-pop');
          clearTimeout(timers.coin);
          timers.coin = setTimeout(function () { ui.coins.classList.remove('is-pop'); }, 360);
        }
      }
    }

    function bump(node, cls) {
      node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls);
      setTimeout(function () { node.classList.remove(cls); }, 600);
    }
    function rollScore() {
      var diff = st.score - st.scoreShown;
      if (Math.abs(diff) < 1) { st.scoreShown = st.score; ui.scoreN.textContent = fmtNum(st.score); st.scoreRaf = 0; return; }
      st.scoreShown += diff > 0 ? Math.max(1, diff * 0.2) : Math.min(-1, diff * 0.2);
      ui.scoreN.textContent = fmtNum(st.scoreShown);
      st.scoreRaf = requestAnimationFrame(rollScore);
    }

    // ---- floating labels: small, short (≤ 0.8 s), never over the lane ahead of Hermes
    function anchorOf(node) {
      var r = node.getBoundingClientRect(), b = el.getBoundingClientRect();
      return { x: r.left - b.left + r.width / 2, top: r.top - b.top, bottom: r.bottom - b.top };
    }
    function pop(text, kind, opts) {
      try {
        opts = opts || {};
        kind = kind || 'coin';
        var W = el.clientWidth || window.innerWidth, H = el.clientHeight || window.innerHeight;
        var x, y, cls = 'fd-pop is-' + kind;
        if (kind === 'coin' && st.lastCoinPop && st.lastCoinPop.isConnected && performance.now() - st.lastCoinPop._t < 320) {
          // a run of coins re-uses one label instead of stacking a column of numbers
          var n = st.lastCoinPop; n.textContent = text; n._t = performance.now();
          n.classList.remove('is-go'); void n.offsetWidth; n.classList.add('is-go');
          clearTimeout(n._k); n._k = setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 800);
          return;
        }
        if (kind === 'milestone') { x = W / 2; y = H - 30; }
        else if (kind === 'spark') { var hb = anchorOf(ui.hud); x = W / 2; y = hb.bottom + 52; }
        else if (kind === 'stride') { var sa = anchorOf(ui.stride); x = sa.x; y = sa.bottom + 18; }
        else if (kind === 'reach') { var ga = anchorOf(ui.gap), hr = anchorOf(ui.hud); x = ga.x; y = Math.max(ga.bottom, hr.bottom) + 16; }
        else if (kind === 'legstar') { var la = anchorOf(ui.legs); x = la.x; y = la.bottom + 16; }
        else {
          // coin, near, perfect, line: beside Hermes, on the side away from the lane he runs in
          var hx = opts.x != null ? +opts.x : W / 2, hy = opts.y != null ? +opts.y : H * 0.74;
          var side = opts.side || (hx < W * 0.42 ? 1 : hx > W * 0.58 ? -1 : (st.popSide = -st.popSide));
          var off = Math.max(70, Math.min(170, W * 0.21));
          x = hx + side * off;
          // below the middle third (where the lanes ahead are read), with room for the float upwards
          y = Math.max(H * 0.72, H * 2 / 3 + 40, Math.min(H - 60, hy - 30));
          // two labels at once (a coin and a close call) stack instead of printing over each other
          var now = performance.now(), live = ui.pops.children;
          for (var tries = 0; tries < 3; tries++) {
            var hit = false;
            for (var q = 0; q < live.length; q++) {
              var o = live[q];
              if (now - o._t < 450 && Math.abs(o._x - x) < 120 && Math.abs(o._y - y) < 28) { hit = true; break; }
            }
            if (!hit) break;
            y = y + 30 > H - 30 ? y - 30 : y + 30;
          }
        }
        x = Math.max(64, Math.min(W - 64, x));
        var p = document.createElement('div');
        p.className = cls;
        p.textContent = String(text == null ? '' : text);
        p.style.left = x.toFixed(0) + 'px';
        p.style.top = y.toFixed(0) + 'px';
        p._t = performance.now(); p._x = x; p._y = y;
        ui.pops.appendChild(p);
        while (ui.pops.children.length > 6) ui.pops.removeChild(ui.pops.firstChild);
        void p.offsetWidth;
        p.classList.add('is-go');
        if (kind === 'coin') st.lastCoinPop = p;
        p._k = setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 800);
      } catch (e) {}
    }

    // ---- feats: one small toast at a time, queued; waits while a leg banner is up
    function feat(f) {
      if (!f) return;
      preload(medalUrl(f.id));   // warm the medal while the toast waits its turn
      st.featQ.push(f);
      // start on the next tick, so a leg banner fired in the same moment takes the screen first and the toast (and its sound) follow it
      if (!st.featOn) { st.featOn = true; clearTimeout(timers.feat); timers.feat = setTimeout(nextFeat, 0); }
    }
    function nextFeat() {
      clearTimeout(timers.feat);
      if (!st.featQ.length) { st.featOn = false; return; }
      st.featOn = true;
      if (ui.legclear.classList.contains('is-on') || ui.banner.classList.contains('is-on')) { timers.feat = setTimeout(nextFeat, 400); return; }
      var f = st.featQ.shift();
      st.featCur = f;
      var title = f.title || (FEATS[f.id] || {}).title || 'A feat';
      ui.feat.innerHTML = '<span class="fd-feat-ic">' + featIcon(f.id) + '</span><span class="fd-feat-t"><em>Feat</em><b>' + esc(title) + '</b>'
        + (f.desc ? '<span>' + esc(f.desc) + '</span>' : '') + '</span>';
      dressMedal(ui.feat.querySelector('.fd-feat-ic'), f.id, false);
      ui.feat.classList.remove('is-on'); void ui.feat.offsetWidth; ui.feat.classList.add('is-on');
      if (!f._played) { f._played = true; sound('feat'); }
      timers.feat = setTimeout(function () {
        st.featCur = null;
        ui.feat.classList.remove('is-on');
        timers.feat = setTimeout(nextFeat, 380);
      }, 2300);
    }

    // a leg banner always wins the top of the screen: a feat on show steps back to the head of the queue and returns after it
    function yieldFeat() {
      if (!st.featOn) return;
      clearTimeout(timers.feat);
      if (st.featCur) { st.featQ.unshift(st.featCur); st.featCur = null; }
      ui.feat.classList.remove('is-on');
      timers.feat = setTimeout(nextFeat, 400);
    }

    // ---- leg clear banner: stars pop in one by one
    function legClear(d) {
      d = d || {};
      yieldFeat();
      for (var i = 0; i < timers.legclear.length; i++) clearTimeout(timers.legclear[i]);
      timers.legclear = [];
      clearTimeout(timers.banner); ui.banner.classList.remove('is-on');
      var stars = d.stars || [true, false, false], labels = d.starLabels || ['Cleared', 'No stumble', 'Coins'];
      var sh = '';
      for (var k = 0; k < 3; k++) sh += '<span class="fd-lc-star' + (stars[k] ? ' is-got' : '') + '">' + STAR + '<small>' + esc(labels[k] || '') + '</small></span>';
      var line = [];
      if (d.time != null) line.push(fmtTime(d.time));
      if (d.coins != null) line.push(d.coins + (d.coinsTotal ? ' of ' + d.coinsTotal : '') + ' coins');
      ui.legclear.innerHTML = '<span class="fd-ban-k">Leg ' + (d.leg || 1) + ' cleared</span><b>' + esc(legName(d)) + '</b>'
        + '<span class="fd-lc-stars">' + sh + '</span>' + (line.length ? '<span class="fd-lc-line">' + esc(line.join(' · ')) + '</span>' : '');
      ui.legclear.classList.remove('is-on'); void ui.legclear.offsetWidth; ui.legclear.classList.add('is-on');
      var nodes = ui.legclear.querySelectorAll('.fd-lc-star'), n = 0;
      for (var j = 0; j < nodes.length; j++) (function (node, j) {
        var got = node.classList.contains('is-got'), idx = got ? ++n : 0;
        timers.legclear.push(setTimeout(function () { node.classList.add('is-in'); if (got) sound('star', { n: idx }); }, 380 + j * 330));
      })(nodes[j], j);
      timers.legclear.push(setTimeout(function () { ui.legclear.classList.remove('is-on'); }, d.ms || 3100));
    }

    function toast(text, ms) {
      clearTimeout(timers.toast);
      ui.toast.textContent = text || '';
      ui.toast.classList.remove('is-on');
      void ui.toast.offsetWidth;
      if (text) ui.toast.classList.add('is-on');
      timers.toast = setTimeout(function () { ui.toast.classList.remove('is-on'); }, ms || 1700);
    }

    function flash(kind) {
      // hit = red vignette, coin = gold edge glow (a trail), spark = gold bloom, catch = white, stumble = soft red
      var k = kind || 'hit';
      clearTimeout(timers.flash);
      ui.flash.className = 'fd-flash';
      void ui.flash.offsetWidth;
      ui.flash.className = 'fd-flash is-' + k;
      timers.flash = setTimeout(function () { ui.flash.className = 'fd-flash'; }, k === 'catch' ? 1300 : 700);
    }

    // a spoken line: a short subtitle in the upper third with the speaker's name (Hermes, Aurelia), gone after ms
    function say(text, who, ms) {
      clearTimeout(timers.say);
      ui.say.innerHTML = text ? (who ? '<em>' + esc(who) + '</em>' : '') + '<span>' + esc(text) + '</span>' : '';
      ui.say.classList.remove('is-on');
      void ui.say.offsetWidth;
      if (text) ui.say.classList.add('is-on');
      timers.say = setTimeout(function () { ui.say.classList.remove('is-on'); }, ms || 3200);
    }
    // a gust warning: blowing snow arrows on the side the wind comes from, pointing where it will push (dir -1 / +1)
    function gust(dir, ms) {
      clearTimeout(timers.gust);
      ui.gust.className = 'fd-gust';
      void ui.gust.offsetWidth;
      ui.gust.innerHTML = dir ? '<span>' + (dir < 0 ? '\u2039\u2039\u2039' : '\u203a\u203a\u203a') + '</span><b>Wind!</b>' : '';
      if (dir) ui.gust.className = 'fd-gust is-on ' + (dir < 0 ? 'is-left' : 'is-right');
      timers.gust = setTimeout(function () { ui.gust.className = 'fd-gust'; }, ms || 1500);
    }

    // (15-12 review) the night sky of a fork, shared by the glimpse and the lesson. d = { polaris, plough[7], decoys[],
    // guide: 'faint' | 'strong', ways: [{ x, name }], seed }; o.lesson = draw the lesson's labels (shown step by step by CSS),
    // o.right = the index of the way under Polaris (lesson only)
    function skySvg(d, o) {
      var rnd = (function (n) { return function () { n = (n * 9301 + 49297) % 233280; return n / 233280; }; })(((d.seed || 0) + 3) * 7919);
      var bg = '';
      for (var i = 0; i < 46; i++) bg += '<circle cx="' + Math.round(rnd() * 1000) + '" cy="' + Math.round(rnd() * 400) + '" r="' + (0.8 + rnd() * 1.3).toFixed(1) + '" fill="#c9d6f2" opacity="' + (0.25 + rnd() * 0.4).toFixed(2) + '"/>';
      var P = d.polaris, K = d.plough || [];
      function pt(q) { return Math.round(q.x) + ',' + Math.round(q.y); }
      var SZ = o.lesson ? 1.9 : 1;
      function star(q, r, cls) { r *= SZ; return '<g class="' + cls + '"><circle cx="' + Math.round(q.x) + '" cy="' + Math.round(q.y) + '" r="' + (r * 3.2) + '" fill="url(#fdSkyGlow)"/><circle cx="' + Math.round(q.x) + '" cy="' + Math.round(q.y) + '" r="' + r + '" fill="#fbfdff"/></g>'; }
      function label(x, y, t, cls, anchor) { return '<text class="fd-sky-lab ' + (cls || '') + '" x="' + Math.round(x) + '" y="' + Math.round(y) + '" text-anchor="' + (anchor || 'middle') + '">' + esc(t) + '</text>'; }
      var lines = K.length === 7 ? '<polyline points="' + [K[0], K[1], K[2], K[3], K[0]].map(pt).join(' ') + '" /><polyline points="' + [K[3], K[4], K[5], K[6]].map(pt).join(' ') + '" />' : '';
      // the pointer line: from the far pointer (Merak) through the near one (Dubhe) on to Polaris
      var guide = K.length ? '<line class="fd-sky-guide is-' + (d.guide || 'faint') + '" x1="' + Math.round(K[1].x) + '" y1="' + Math.round(K[1].y) + '" x2="' + Math.round(P.x) + '" y2="' + Math.round(P.y) + '"/>' : '';
      var ways = '';
      (d.ways || []).forEach(function (w, wi) {
        var on = o.lesson && wi === o.right;
        ways += '<g class="fd-sky-way' + (on ? ' is-right' : '') + '"><path d="M' + Math.round(w.x) + ' 402 l-9 14 h18 z"/>' + label(w.x, 446, w.name, 'is-way') + '</g>';
      });
      var lab = '';
      if (o.lesson && K.length === 7) {
        var mid = { x: (K[2].x + K[4].x + K[5].x) / 3, y: (K[2].y + K[4].y + K[5].y) / 3 };
        // the label beside the shape, on the side away from Polaris, never across its stars
        var kx = K.map(function (q) { return q.x; }), kxMin = Math.min.apply(null, kx), kxMax = Math.max.apply(null, kx);
        var plLeft = P.x > mid.x ? kxMin - 24 : kxMax + 24;
        var plLab = label(plLeft, mid.y + 12, 'The Plough', 'is-gold', P.x > mid.x ? 'end' : 'start');
        lab += '<g class="fd-les fd-les-1">' + '<polyline class="fd-les-pan" points="' + [K[0], K[1], K[2], K[3], K[0]].map(pt).join(' ') + '"/><polyline class="fd-les-pan" points="' + [K[3], K[4], K[5], K[6]].map(pt).join(' ') + '"/>' + plLab + '</g>';
        lab += '<g class="fd-les fd-les-2"><circle class="fd-les-ring" cx="' + Math.round(K[0].x) + '" cy="' + Math.round(K[0].y) + '" r="15"/><circle class="fd-les-ring" cx="' + Math.round(K[1].x) + '" cy="' + Math.round(K[1].y) + '" r="15"/>'
          + '<line class="fd-sky-guide is-strong fd-les-draw" x1="' + Math.round(K[1].x) + '" y1="' + Math.round(K[1].y) + '" x2="' + Math.round(P.x) + '" y2="' + Math.round(P.y) + '"/></g>';
        lab += '<g class="fd-les fd-les-3"><circle class="fd-les-ring is-big" cx="' + Math.round(P.x) + '" cy="' + Math.round(P.y) + '" r="22"/>' + label(P.x, P.y - 32, 'Polaris', 'is-gold is-big', P.x > 760 ? 'end' : P.x < 240 ? 'start' : 'middle') + '</g>';
        var wr = (d.ways || [])[o.right];
        if (wr) lab += '<g class="fd-les fd-les-4"><line class="fd-les-down" x1="' + Math.round(P.x) + '" y1="' + Math.round(P.y + 26) + '" x2="' + Math.round(wr.x) + '" y2="396"/></g>';
      }
      var vb = '-40 -30 1080 500';
      if (o.lesson) {   // the lesson zooms on what matters: the Plough, Polaris and the ways under them
        var xs = K.map(function (q) { return q.x; }).concat([P.x]).concat((d.ways || []).map(function (w) { return w.x; }));
        var ys = K.map(function (q) { return q.y; }).concat([P.y]);
        var x0 = Math.max(-40, Math.min.apply(null, xs) - 110), x1 = Math.min(1040, Math.max.apply(null, xs) + 110), y0 = Math.max(-30, Math.min.apply(null, ys) - 90);
        vb = Math.round(x0) + ' ' + Math.round(y0) + ' ' + Math.round(x1 - x0) + ' ' + Math.round(470 - y0);
      }
      return '<svg class="' + (o.lesson ? 'is-lesson' : 'is-glimpse') + '" viewBox="' + vb + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="The night sky: the Plough points to Polaris">'
        + '<defs><radialGradient id="fdSkyGlow"><stop offset="0" stop-color="#e8f0ff" stop-opacity=".85"/><stop offset="1" stop-color="#e8f0ff" stop-opacity="0"/></radialGradient>'
        + '<linearGradient id="fdSkyNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050b1f"/><stop offset="1" stop-color="#17264a"/></linearGradient></defs>'
        + '<rect x="-40" y="-30" width="1080" height="500" fill="url(#fdSkyNight)"/>' + bg
        + '<g class="fd-sky-lines">' + lines + '</g>' + guide
        + K.map(function (q, j) { return star(q, j < 2 ? 4.6 : 4, 'fd-sky-plough'); }).join('')
        + (d.decoys || []).map(function (q) { return star(q, 6.4, 'fd-sky-star'); }).join('')
        + star(P, 6.4, 'fd-sky-star fd-sky-polaris')
        + (d.guide === 'strong' && !o.lesson ? label(P.x, P.y - 24, 'Polaris', 'is-gold') : '')
        + ways + lab
        + '</svg>';
    }
    // (15-12 review) after the clouds close, a small gold star stays at the top over the way Polaris was above, until the fork
    function north(d) {
      if (!ui.north) return;
      if (!d) { ui.north.classList.remove('is-on'); return; }
      ui.north.style.left = (((d.x + 40) / 1080) * 100).toFixed(1) + '%';
      ui.north.classList.add('is-on');
    }
    // (15-12) a glimpse of the night sky through the blizzard: Polaris, the Plough (its two pointer stars lead to Polaris)
    // and bright stars that are not Polaris. d = { polaris, plough[7], decoys[], guide, seed, ms } in a 1000 × 400 box; null hides it
    function sky(d) {
      clearTimeout(timers.sky);
      if (!d) { ui.sky.classList.remove('is-on'); return; }
      var svg = skySvg(d, {});
      ui.sky.innerHTML = svg + '<span class="fd-sky-cap">' + (d.guide === 'strong' ? 'Follow the dotted line to Polaris. Ride the way under it.' : 'Ride the way under Polaris') + '</span>';
      ui.sky.classList.remove('is-on');
      void ui.sky.offsetWidth;
      ui.sky.classList.add('is-on');
      if (d.ms) timers.sky = setTimeout(function () { ui.sky.classList.remove('is-on'); }, d.ms + 400);   // the core hides it on time; a safety net
    }
    // (15-12) the duel strip: three bell marks for the bumps; on a tell the side he leans in from, in the wobble the side to bump
    function duel(d) {
      if (!d || !d.on) { ui.duel.hidden = true; ui.duel.className = 'fd-duel'; return; }
      ui.duel.hidden = false;
      var pips = '';
      for (var i = 0; i < (d.of || 3); i++) pips += '<i class="' + (i < (d.bumps || 0) ? 'is-on' : '') + '"></i>';
      var msg = d.phase === 'tell' ? (d.side < 0 ? '\u2039\u2039 He leans in' : 'He leans in \u203a\u203a')
        : d.phase === 'wobble' ? (d.side < 0 ? '\u2039 Bump him!' : 'Bump him! \u203a')
        : d.phase === 'won' ? 'The bell!' : 'Side by side';
      ui.duel.innerHTML = '<span class="fd-duel-msg">' + esc(msg) + '</span><span class="fd-duel-pips" aria-label="Bumps ' + (d.bumps || 0) + ' of ' + (d.of || 3) + '">' + pips + '</span>';
      ui.duel.className = 'fd-duel is-' + (d.phase || 'ride') + (d.side < 0 ? ' is-left' : d.side > 0 ? ' is-right' : '') + (d.hit ? ' is-hit' : '');
    }

    function controls(on) { ui.pads.hidden = !on; el.classList.toggle('has-pads', !!on); }

    function setSync(state, text, retry) {
      st.sync = { state: state, text: text };
      var rb = ui.screen.querySelector('.fd-retrysync');
      if (retry && typeof retry === 'object') retry = retry.retry;   // setSync(state, text, true) or (…, { retry: true })
      if (rb && retry != null) rb.hidden = !retry;
      var n = ui.screen.querySelector('.fd-sync');
      if (!n) return;
      n.hidden = !text;
      n.className = 'fd-sync is-' + (state || 'info');
      n.textContent = text || '';
    }

    function destroy() {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', onResize);
      clearCount(); clearTimeout(timers.banner); clearTimeout(timers.toast); clearTimeout(timers.flash); clearTimeout(timers.coin);
      clearTimeout(timers.stride); clearTimeout(timers.feat); clearTimeout(timers.say); clearTimeout(timers.gust); clearTimeout(timers.sky); clearWin(); cancelAnimationFrame(st.scoreRaf || 0);
      timers.legclear.forEach(clearTimeout);
      if (el.parentNode) el.parentNode.removeChild(el);
    }

    return {
      el: el, show: show, hide: hide, hud: hud, toast: toast, flash: flash, controls: controls, setSync: setSync,
      setMuted: setMuted, screen: function () { return st.screen; }, isModal: isModal, destroy: destroy,
      pop: pop, feat: feat, legClear: legClear, say: say, gust: gust, sky: sky, north: north, duel: duel
    };
  }

  window.FDUI = { ART: ART, loadMuted: loadMuted, MUTE_KEY: MUTE_KEY, create: create, LEG_NAMES: LEG_NAMES, RELIC: RELIC, fmtTime: fmtTime, FEATS: FEATS, STRIDE_AT: STRIDE_AT };
})();
