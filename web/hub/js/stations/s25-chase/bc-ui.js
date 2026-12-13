/* The Backstage Chase · UI layer (forked from the Rooftop Pursuit) (screens, HUD, toasts, flashes). window.BCUI
   BCUI.create(root, handlers) appends one <div class="bc-ui"> to `root` (the game overlay, above the canvas) and returns
   { el, show(screen, data), hide(), hud(data), toast(text, ms), flash(kind), controls(on), setSync(state, text),
     screen(), isModal(), destroy(),
     pass 2 (rewards): pop(text, kind, opts), feat({id, title, desc}), legClear({leg, legName, stars, time, coins, coinsTotal}) }.
   hud() also takes score (rolls up), stride 1–5 (badge pulses up, dims on reset), chain (+ optional chainFrom/chainNext;
   by default the bar fills between the stride thresholds 0/10/25/45/70).
   Screens (modal unless said): 'title', 'howto', 'countdown' (centre numbers, not modal), 'legIntro' (top banner, not modal),
   'pause', 'fail', 'win', 'none'. The layer lets swipes through to the canvas except where a button or a modal screen is.
   Handlers (all optional): onStart, onHowto, onHowtoDone, onGo, onPause, onResume, onRetry, onQuit, onFinish, onReplay,
   onMute(muted), onInput(dir: 'left'|'right'|'up'|'down'), sound(name, opts). Plain ES5, no dependencies.
   The medals are drawn inline (SVG in a brass rim, CSS); no painted art is loaded (BCUI.ART.medals = false). */
(function () {
  'use strict';

  var RELIC = { name: 'The Runaway’s Brass Half-Mask', image: './assets/items/item_runaway_half_mask.svg' };
  var LEG_NAMES = ['The Trap Room', 'The Wings', 'The Fly Gallery', 'The Grid', 'The Stage'];
  var NLEGS = LEG_NAMES.length;
  var ROMAN = ['I', 'II', 'III', 'IV', 'V'];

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
    // the masked runner: a plumed hat over a dark mask, a cape
    hood: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 29.5 9.6 19c-1.6-1.6-2.4-3.6-2.4-6 0-4.6 3.8-7.6 8.8-7.6s8.8 3 8.8 7.6c0 2.4-.8 4.4-2.4 6L25 29.5z" fill="#2a0b12" stroke="#f2d38a" stroke-width="1.4" stroke-linejoin="round"/><path d="M10.2 13.2c1.8-1.2 3.8-1.6 5.8-1.6s4 .4 5.8 1.6c-.4 2.6-2.6 4.4-5.8 4.4s-5.4-1.8-5.8-4.4z" fill="#0b0306" stroke="#c8a050" stroke-width=".9"/><path d="M12.4 13.8h2M17.6 13.8h2" stroke="#ffcf7a" stroke-width="1.1" stroke-linecap="round"/><path d="M4.5 9.8c4-1.6 8-2.2 11.5-2.2s7.5.6 11.5 2.2" fill="none" stroke="#f2d38a" stroke-width="1.5" stroke-linecap="round"/><path d="M11 7.6c.4-2.4 2.4-4 5-4s4.6 1.6 5 4z" fill="#2a0b12" stroke="#f2d38a" stroke-width="1.1"/><path d="M20 5.4c2.4-3 6-3.6 8.6-2.4-2.4.4-4.4 1.6-6 3.6" fill="#b83a3a" stroke="#f2d38a" stroke-width=".8"/></svg>',
    coin: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#c98f2e" stroke="#ffe7a6" stroke-width="1.4"/><circle cx="12" cy="12" r="6.6" fill="none" stroke="#7a4a12" stroke-width="1.1"/><path d="M12 6.4a5.6 5.6 0 0 1 0 11.2z" fill="#fff0c0" opacity=".9"/><path d="M12 6.4a5.6 5.6 0 0 0 0 11.2" fill="none" stroke="#fff0c0" stroke-width="1"/></svg>',
    hand: '<svg viewBox="0 0 44 60" aria-hidden="true"><g stroke="#2a0b12" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"><path d="M14 30V7.5a4 4 0 0 1 8 0V27" fill="#f4e4c2"/><path d="M22 26.5v-3.2a3.6 3.6 0 0 1 7.2 0v4" fill="#f4e4c2"/><path d="M29.2 27.5v-2a3.4 3.4 0 0 1 6.8 0v4.4" fill="#f4e4c2"/><path d="M36 29.4a3.2 3.2 0 0 1 6.2 1V40c0 9-6 16-15 16h-2c-6 0-9.4-3-12-8l-6-10.5a3.4 3.4 0 0 1 5.6-3.8L14 37V30" fill="#f4e4c2"/></g><path d="M17 12v14M24.5 26v4M31.5 28v4" stroke="#8a6a3a" stroke-width=".9" stroke-linecap="round" opacity=".55"/><path d="M20 44c3 2 7 2 11 0M18 49c4 2.4 9 2.4 13 .4" stroke="#8a6a3a" stroke-width=".8" fill="none" opacity=".5"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l2.4 7.4H22l-6.2 4.6 2.4 7.6L12 16.4l-6.2 4.7 2.4-7.6L2 8.9h7.6z" fill="currentColor"/></svg>',
    eclipse: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>',
    lantern: '<svg class="bc-ic-lantern" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5v2M9 4.5h6M8.5 7h7l-1 11h-5z"/><path d="M8 18.5h8M10 21.5h4"/><path d="M12 10.5c1.2 1.3 1.2 3 0 4.3-1.2-1.3-1.2-3 0-4.3z" fill="currentColor"/></svg>',
    medal: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M16 3h6l3 13h-6zM32 3h-6l-3 13h6z" fill="#7a1e24"/><circle cx="24" cy="30" r="14" fill="currentColor"/><circle cx="24" cy="30" r="10.5" fill="none" stroke="rgba(0,0,0,0.28)" stroke-width="1.4"/><path d="M24 22.5l2.2 4.6 5 .6-3.7 3.4 1 5-4.5-2.5-4.5 2.5 1-5-3.7-3.4 5-.6z" fill="rgba(0,0,0,0.3)"/></svg>'
  };

  var STRIDE_AT = [0, 10, 25, 45, 70];
  var FEATS = {
    first_spark: { title: 'First Gilt Star', svg: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v3.2M12 18.3v3.2M2.5 12h3.2M18.3 12h3.2M5.3 5.3l2.2 2.2M16.5 16.5l2.2 2.2M5.3 18.7l2.2-2.2M16.5 7.5l2.2-2.2"/>' },
    clean_leg: { title: 'Clean Boards', svg: '<path d="M12 3 21 12 12 21 3 12z"/><path d="m8.2 12.2 2.6 2.6 5-5.2"/>' },
    full_line: { title: 'Full Purse', svg: '<path d="M8.5 7.5h7l-1.6-3h-3.8z"/><path d="M8.5 7.5C5 10 4 13.5 4.6 16.2 5.3 19.4 8 21 12 21s6.7-1.6 7.4-4.8c.6-2.7-.4-6.2-3.9-8.7"/><circle cx="12" cy="14.5" r="2.6"/>' },
    near_10: { title: 'Feather-Footed', svg: '<path d="M19.5 3.5C12 4.5 6.5 9.5 5.5 18.5"/><path d="M19.5 3.5c-1 6-4.5 11-11.5 13M19.5 3.5c-5.5 1.5-9.5 4.8-11.6 9.4"/><path d="M5.5 18.5 3.5 21"/>' },
    perfect_5: { title: 'Sure Feet', svg: '<path d="M7 3.5h5v8.5l6.5 3.3c1.4.7 2 1.9 2 3.2v1H4.5v-3.5L7 12z"/><path d="M4.5 19.5h16M9.5 7.5h2.5"/>' },
    x5: { title: 'In Full Stride', svg: '<path d="m4 6 5 6-5 6M10 6l5 6-5 6M16 6l5 6-5 6"/>' },
    all_sparks: { title: 'Five Gilt Stars', svg: '<path d="m12 2.5 1.1 2.7 2.7.7-2.7.8L12 9.4l-1.1-2.7-2.7-.8 2.7-.7z"/><path d="m5 9 .9 2 2 .7-2 .8L5 14.5l-.9-2-2-.8 2-.7z"/><path d="m19 9 .9 2 2 .7-2 .8-.9 2-.9-2-2-.8 2-.7z"/><path d="m8 16 .8 1.8 1.8.6-1.8.7L8 21l-.8-1.9-1.8-.7 1.8-.6z"/><path d="m16 16 .8 1.8 1.8.6-1.8.7L16 21l-.8-1.9-1.8-.7 1.8-.6z"/>' },
    traps_10: { title: 'Light on the Trapdoors', svg: '<path d="M3.5 15.5h17"/><path d="M8 15.5 5.5 20.5M16 15.5l2.5 5"/><path d="M8 15.5h8"/><path d="M7 11c2-5 8-5 10 0"/><path d="m15.4 8.6 1.8 2.6 2.4-1.6"/>' },
    rope_rider: { title: 'Rope Rider', svg: '<path d="M2.5 5.5 21.5 14"/><path d="M11 9.5v3.5M13 10.4v3.4"/><path d="M10 13h4l-1 4.5h-2z"/><path d="m9.5 21 1.5-3.5M14.5 21 13 17.5"/>' },
    trapeze: { title: 'Trapeze Artist', svg: '<path d="M6 2.5 9.5 13M18 2.5 14.5 13M9.5 13h5"/><circle cx="12" cy="16.5" r="1.8"/><path d="M12 18.3v3.2M9.5 21.5h5"/>' },
    flawless: { title: 'Untouched', svg: '<path d="M12 2.8 19.5 5.6v6c0 4.6-3.2 8.2-7.5 9.6-4.3-1.4-7.5-5-7.5-9.6v-6z"/><path d="M12 7v10M8 11.5h8"/>' },
    swift: { title: 'Quick as a Cue', svg: '<path d="M3 9h11.5a3 3 0 1 0-3-3"/><path d="M3 13h15.5a3 3 0 1 1-3 3"/><path d="M3 17h7"/>' },
    // round 2 (the encore): drawn only, no painted medal yet
    curtain_call: { title: 'Curtain Call', noMedal: true, svg: '<path d="M3 3.5h18M4 3.5c0 6 1.5 11 4 16M20 3.5c0 6-1.5 11-4 16"/><circle cx="12" cy="10" r="1.6"/><path d="M12 11.6c0 2-1.6 3-3 3.4M12 11.6v3.4l1.6 4.5M12 15l-1.5 4.5"/><path d="M3 20.5h18"/>' }
  };
  function featIcon(id) {
    var f = FEATS[id];
    return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'
      + (f ? f.svg : '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>') + '</svg>';
  }
  // ---- painted art (feat medals, the epilogue plate): an enhancement over the drawn icons. Loaded only when a toast or the
  // end card needs it; on any load error the drawn icon simply stays. BCUI.ART.base can be changed before create().
  var ART = { base: './assets/items/chase/', medals: false, epilogue: null };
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
    return ART.medals && id && FEATS[id] && !FEATS[id].noMedal ? ART.base + 'feat_' + id + (locked ? '_locked' : '') + '.png' : null;
  }
  // put the medal over the drawn icon inside `box` (a .bc-wfeat or .bc-feat-ic) once it has loaded
  function dressMedal(box, id, locked, again) {
    var url = medalUrl(id, locked);
    if (!box || !url) return;
    preload(url, function (ok) {
      // one more try a moment later (a dropped request on a weak connection); after that the drawn icon stays
      if (!ok) { if (!again) setTimeout(function () { if (document.documentElement.contains(box)) dressMedal(box, id, locked, true); }, 1200); return; }
      if (box.querySelector('img.bc-medal')) return;
      var img = document.createElement('img');
      img.className = 'bc-medal';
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

  var MUTE_KEY = 'order_s25_chase_muted';
  function loadMuted() { try { var v = window.localStorage.getItem(MUTE_KEY); return v === '1' ? true : v === '0' ? false : null; } catch (e) { return null; } }
  function saveMuted(m) { try { window.localStorage.setItem(MUTE_KEY, m ? '1' : '0'); } catch (e) {} }

  function keptLine(k) {
    if (!k || (k.coins == null && k.score == null)) return '';
    var parts = [];
    if (k.coins != null) parts.push('<span class="bc-coin-ic">' + ICON.coin + '</span><b>' + fmtNum(k.coins) + '</b> tokens');
    if (k.score != null) parts.push('<b>' + fmtNum(k.score) + '</b> points');
    return '<p class="bc-kept">Still yours: ' + parts.join(' and ') + '.</p>';
  }

  function gestureStage(kind) {
    // a small framed strip of boards with three lanes in perspective, a runner token and a hand that swipes
    return ''
      + '<div class="bc-gs bc-gs-' + kind + '" aria-hidden="true">'
      +   '<svg class="bc-gs-lanes" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M40 6 8 98M60 6l32 92" stroke="#d8b46a" stroke-width="1.6" fill="none"/><path d="M47 6 36 98M53 6l11 92" stroke="#d8b46a" stroke-opacity=".38" stroke-width="1.1" stroke-dasharray="4 5" fill="none"/></svg>'
      +   (kind === 'up' ? '<span class="bc-gs-block is-low"></span>' : '')
      +   (kind === 'down' ? '<span class="bc-gs-block is-high"></span>' : '')
      +   (kind === 'side' ? '<span class="bc-gs-block is-wall"></span>' : '')
      +   '<span class="bc-gs-runner"><span class="bc-gs-shadow"></span><span class="bc-gs-body"></span></span>'
      +   '<span class="bc-gs-trail"></span>'
      +   '<span class="bc-gs-hand">' + ICON.hand + '<span class="bc-gs-touch"></span></span>'
      + '</div>';
  }

  function create(root, handlers) {
    handlers = handlers || {};
    if (!root) root = document.body;
    var el = document.createElement('div');
    el.className = 'bc-ui';
    el.setAttribute('data-screen', 'none');
    if (reducedMotion()) el.classList.add('is-reduced');
    el.innerHTML = ''
      + '<div class="bc-dark" aria-hidden="true"></div>'
      + '<div class="bc-flash" aria-hidden="true"></div>'
      + '<div class="bc-hud is-hidden">'
      +   '<div class="bc-hud-row">'
      +     '<button type="button" class="bc-hbtn bc-hud-pause" aria-label="Pause">' + ICON.pause + '</button>'
      +     '<div class="bc-gap" role="meter" aria-label="Gap to the masked runner" aria-valuemin="0" aria-valuemax="100" aria-valuenow="40">'
      +       '<div class="bc-gap-track">'
      +         '<div class="bc-gap-fill"></div>'
      +         '<span class="bc-gap-end" aria-hidden="true"></span>'
      +         '<span class="bc-gap-me" aria-hidden="true">S</span>'
      +         '<span class="bc-gap-scout" aria-hidden="true">' + ICON.hood + '</span>'
      +       '</div>'
      +       '<div class="bc-gap-cap"><span class="bc-gap-word">In sight</span><span class="bc-stumble" aria-hidden="true"><i></i><i></i></span></div>'
      +     '</div>'
      +     '<button type="button" class="bc-hbtn bc-hud-mute" aria-label="Sound off">' + ICON.soundOn + '</button>'
      +   '</div>'
      +   '<div class="bc-hud-sub">'
      +     '<div class="bc-legs" aria-label="Leg 1 of ' + NLEGS + '">' + new Array(NLEGS + 1).join('<span class="bc-leg-pip"></span>') + '<span class="bc-leg-word">Leg 1</span>'
      +       '<span class="bc-sparkpips" aria-label="Gilt stars" hidden>' + new Array(NLEGS + 1).join('<span></span>') + '</span></div>'
      +     '<div class="bc-stride" data-level="1" aria-label="Stride x1"><b class="bc-stride-x">\u00d71</b><span class="bc-chain"><i class="bc-chain-fill"></i></span></div>'
      +     '<div class="bc-purse">'
      +       '<span class="bc-score" aria-label="Score"><span class="bc-score-n">0</span></span>'
      +       '<span class="bc-coins" aria-label="Coins"><span class="bc-coin-ic">' + ICON.coin + '</span><span class="bc-coin-n">0</span></span>'
      +     '</div>'
      +   '</div>'
      + '</div>'
      + '<div class="bc-pops" aria-hidden="true"></div>'
      + '<div class="bc-banner" aria-live="polite"></div>'
      + '<div class="bc-legclear" aria-live="polite"></div>'
      + '<div class="bc-feat" role="status" aria-live="polite"></div>'
      + '<div class="bc-toast" aria-live="polite"></div>'
      + '<div class="bc-count" aria-live="assertive"></div>'
      + '<div class="bc-pads" hidden>'
      +   '<div class="bc-pad-grp"><button type="button" class="bc-pad" data-dir="left" aria-label="Move left">◀</button><button type="button" class="bc-pad" data-dir="right" aria-label="Move right">▶</button></div>'
      +   '<div class="bc-pad-grp"><button type="button" class="bc-pad" data-dir="down" aria-label="Roll">▼</button><button type="button" class="bc-pad" data-dir="up" aria-label="Jump">▲</button></div>'
      + '</div>'
      + '<div class="bc-screen" role="dialog" aria-modal="true" hidden></div>';
    root.appendChild(el);

    var q = function (s) { return el.querySelector(s); };
    var ui = {
      flash: q('.bc-flash'), hud: q('.bc-hud'), pause: q('.bc-hud-pause'), mute: q('.bc-hud-mute'),
      gap: q('.bc-gap'), gapFill: q('.bc-gap-fill'), gapScout: q('.bc-gap-scout'), gapMe: q('.bc-gap-me'), gapWord: q('.bc-gap-word'),
      stumble: q('.bc-stumble'), legs: q('.bc-legs'), legWord: q('.bc-leg-word'), pips: el.querySelectorAll('.bc-leg-pip'),
      sparkpips: q('.bc-sparkpips'), coins: q('.bc-coins'), coinN: q('.bc-coin-n'), banner: q('.bc-banner'), toast: q('.bc-toast'),
      count: q('.bc-count'), pads: q('.bc-pads'), screen: q('.bc-screen'),
      stride: q('.bc-stride'), strideX: q('.bc-stride-x'), chainFill: q('.bc-chain-fill'), score: q('.bc-score'), scoreN: q('.bc-score-n'),
      pops: q('.bc-pops'), legclear: q('.bc-legclear'), feat: q('.bc-feat')
    };
    var st = { screen: 'none', muted: false, coins: 0, gap: -1, leg: 0, data: null, prevScreen: null, sync: null };
    var timers = { count: [], banner: 0, toast: 0, flash: 0, coin: 0, stride: 0, legclear: [], feat: 0, win: [] };
    st.stride = 1; st.score = 0; st.scoreShown = 0; st.scoreRaf = 0; st.featQ = []; st.featOn = false; st.lastCoinPop = null; st.popSide = 1;

    function sound(name, opts) { try { if (handlers.sound) handlers.sound(name, opts || {}); } catch (e) {} }
    function call(name, arg) { try { if (typeof handlers[name] === 'function') return handlers[name](arg); } catch (e) { if (window.console) console.warn('[BCUI] ' + name, e); } }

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
      var pm = ui.screen.querySelector('.bc-act-mute');
      if (pm) pm.textContent = st.muted ? 'Sound: off' : 'Sound: on';
    }

    // ---- optional on-screen pads ----
    Array.prototype.forEach.call(el.querySelectorAll('.bc-pad'), function (b) {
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
      else if (a === 'retry') call('onRetry');
      else if (a === 'easy') call('onEasy');
      else if (a === 'quit') call('onQuit');
      else if (a === 'finish') call('onFinish');
      else if (a === 'replay') call('onReplay');
      else if (a === 'retrySync') call('onRetrySync');
      else if (a === 'encore') call('onEncore');
      else if (a === 'encoreGo') call('onEncoreGo');
      else if (a === 'encoreBack') call('onEncoreBack');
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
        var main = ui.screen.querySelector('.bc-main');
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
        else if (st.screen === 'encore') act('encoreBack');
      } else if (/^Arrow|^[wasdWASD]$/.test(k)) {
        e.stopImmediatePropagation();
      }
    }
    window.addEventListener('keydown', onKey, true);

    function isModal() { return /^(title|howto|pause|fail|win|encore|encoreEnd)$/.test(st.screen); }

    // a card taller than the screen scrolls inside .bc-scroll: a soft fade at its lower edge says there is more
    function markOverflow() {
      var sc = ui.screen.querySelector('.bc-scroll');
      if (!sc) return;
      var card = sc.parentNode, over = sc.scrollHeight > sc.clientHeight + 2;
      card.classList.toggle('is-overflow', over);
      card.classList.toggle('is-end', !over || sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 4);
    }
    ui.screen.addEventListener('scroll', function (e) { if (e.target && e.target.classList && e.target.classList.contains('bc-scroll')) markOverflow(); }, true);
    function onResize() { if (isModal()) markOverflow(); }
    window.addEventListener('resize', onResize);

    // sound off is remembered across reloads
    if (loadMuted() === true) { setMuted(true); call('onMute', true); }

    // ---- screens ----
    function closeBtn() { return '<button type="button" class="bc-x" data-act="quit" aria-label="Leave the chase">' + ICON.close + '</button>'; }
    // every card = .bc-scroll (the story; scrolls inside the card on short screens; the game lets touchmove through it)
    // + .bc-foot (the primary button and its links; never scrolls away)
    function frame(cls, body, foot) {
      return '<div class="bc-card ' + cls + '"><span class="bc-corner is-tl"></span><span class="bc-corner is-tr"></span><span class="bc-corner is-bl"></span><span class="bc-corner is-br"></span>'
        + '<div class="bc-scroll">' + body + '</div>' + (foot ? '<div class="bc-foot">' + foot + '</div>' : '') + '</div>';
    }

    var BUILD = {
      title: function (d) {
        var touch = d.touch != null ? !!d.touch : isTouch();
        var lines = d.lines || [
          'The last scene of “The Vow” fades from the linen. In the dark of the wings, a rope parts with a crack.',
          'A lamp swings. One of the Ashes, masked and plumed, a cape at their heels, bolts into the wings.',
          'Silvia is already running. Under the stage, up through the ropes, all the way to the footlights.'
        ];
        var p = '';
        for (var i = 0; i < lines.length; i++) p += '<p class="bc-line" style="--i:' + i + '">' + esc(lines[i]) + '</p>';
        return closeBtn() + frame('is-title',
          '<div class="bc-kicker">' + esc(d.kicker || 'A bonus chase') + '</div>'
          + '<h2 class="bc-title">The Backstage Chase</h2>'
          + '<div class="bc-rule" aria-hidden="true">' + ICON.eclipse + '</div>'
          + '<div class="bc-lines">' + p + '</div>'
          + (d.done ? '<p class="bc-note">You caught this runner once already. Run it again for the joy of it.</p>' : '')
          + (d.noGL ? '<p class="bc-note is-warn">This screen cannot draw the 3D theatre. Try another browser, or turn on hardware graphics.</p>' : ''),
          '<button type="button" class="bc-btn bc-main bc-tapstart" data-act="start">' + (touch ? 'Tap to start' : 'Press Space to start') + '</button>'
          + (d.encore ? '<button type="button" class="bc-btn2 bc-encore-btn" data-act="encore">' + ICON.lantern + 'Encore</button>' : '')
          + '<button type="button" class="bc-link" data-act="howto">How to play</button>');
      },
      howto: function (d) {
        var touch = d.touch != null ? !!d.touch : isTouch();
        var keys = d.keyboard != null ? !!d.keyboard : !touch;
        function row(kind, verb, what, key) {
          return '<li class="bc-how">' + gestureStage(kind)
            + '<div class="bc-how-txt"><b>' + verb + '</b><span>' + what + '</span>'
            + (keys ? '<em class="bc-keys">' + key + '</em>' : '') + '</div></li>';
        }
        return frame('is-howto',
          '<div class="bc-kicker">How to play</div>'
          + '<h2 class="bc-title">Run, Silvia</h2>'
          + '<ul class="bc-hows">'
          +   row('side', touch ? 'Swipe left or right' : 'Left or right', 'Change lane. Counterweights, racks and sliding flats cannot be jumped.', '<kbd>←</kbd><kbd>→</kbd> or <kbd>A</kbd><kbd>D</kbd>')
          +   row('up', touch ? 'Swipe up' : 'Up', 'Jump crates, coils and open trapdoors. On a swinging rope: let go at the top.', '<kbd>↑</kbd> <kbd>W</kbd> or <kbd>Space</kbd>')
          +   row('down', touch ? 'Swipe down' : 'Down', 'Roll under joists, drapes and swinging sandbags. In the air, it drops you fast.', '<kbd>↓</kbd> or <kbd>S</kbd>')
          + '</ul>'
          + '<p class="bc-tip">A rope over the dark carries you down by itself: steer left and right. Clip the side of something and you stumble; twice in a row and the runner gets away. Brass tokens close the gap.</p>',
          '<button type="button" class="bc-btn bc-main" data-act="howtoDone">' + (d.back === 'pause' ? 'Back' : 'I’m ready') + '</button>');
      },
      pause: function (d) {
        return frame('is-pause',
          '<div class="bc-kicker">' + esc(d.kicker || legLine(d)) + '</div>'
          + '<h2 class="bc-title">Catching her breath</h2>'
          + '<p class="bc-desc">' + esc(d.text || 'The runner has stopped too, somewhere behind the curtains. Nothing moves until you do.') + '</p>',
          '<button type="button" class="bc-btn bc-main" data-act="resume">Run on</button>'
          + '<div class="bc-row2">'
          +   '<button type="button" class="bc-btn2" data-act="howto">How to play</button>'
          +   '<button type="button" class="bc-btn2 bc-act-mute" data-act="mute">' + (st.muted ? 'Sound: off' : 'Sound: on') + '</button>'
          + '</div>'
          + '<button type="button" class="bc-link" data-act="quit">Leave the chase</button>');
      },
      fail: function (d) {
        var kind = d.kind || 'crash';
        var T = {
          crash: ['Silvia goes down', 'She hit it square and hard. Up again, sawdust on her coat. The runner has not gone far.',
                  'Tall things: change lane. Low things: jump. Hanging things: roll.'],
          fall: ['A fall into the dark', 'The boards gave way to nothing. Silvia catches a rope and climbs back up.',
                 'Jump a moment before the edge. On a swinging rope, let go at the very top of the swing.'],
          escaped: ['The runner got away', 'Two stumbles, one after the other, and the cape slips behind a curtain.',
                    'A stumble is a side bump. Give yourself a breath between moves.'],
          lost: ['The runner got away', 'Too far ahead to follow. The plume melts into the dark of the wings.',
                 'Every line of brass tokens closes the gap a little.']
        };
        if (kind === 'stumble') kind = 'escaped';
        var t = T[kind] || T.crash;
        var tries = d.tries ? '<span class="bc-tries">Try ' + (d.tries + 1) + ' coming up</span>' : '';
        return frame('is-fail is-' + kind,
          '<div class="bc-kicker">' + esc(d.kicker || legLine(d)) + '</div>'
          + '<h2 class="bc-title">' + esc(d.title || t[0]) + '</h2>'
          + '<p class="bc-desc">' + esc(d.text || t[1]) + '</p>'
          + '<p class="bc-tip">' + esc(d.tip || t[2]) + '</p>'
          + keptLine(d.kept),
          '<button type="button" class="bc-btn bc-main" data-act="retry">Run this leg again</button>'
          + (d.easy ? '<button type="button" class="bc-btn2 bc-easy" data-act="easy">Try an easier pace</button>' : '')
          + (d.easyOn ? '<span class="bc-tries">An easier pace, until this leg is done</span>' : tries)
          + '<button type="button" class="bc-link" data-act="quit">Leave the chase</button>');
      },
      win: function (d) {
        var relic = d.relic || RELIC;
        var ep = d.epilogue || [
          'At the footlights, under the three Venetian lamps, Silvia catches a fistful of cape.',
          'The runner twists free and slips behind the great curtain, as the Ashes always do. But a brass half-mask falls to the boards and rolls to her feet.'
        ];
        var p = '';
        for (var i = 0; i < ep.length; i++) p += '<p class="bc-line" style="--i:' + i + '">' + esc(ep[i]) + '</p>';
        function stat(v, l) { return '<div class="bc-stat"><b>' + esc(v) + '</b><span>' + l + '</span></div>'; }
        var stats = stat(fmtTime(d.time), 'Time')
          + stat(d.coins != null ? d.coins : 0, 'Tokens')
          + stat(d.stumbles != null ? d.stumbles : 0, 'Stumbles')
          + stat(d.tries != null ? d.tries : 1, d.tries === 1 ? 'Try' : 'Tries');
        var sync = d.sync ? '<div class="bc-sync is-' + esc(d.sync.state || 'info') + '">' + esc(d.sync.text || '') + '</div>' : '<div class="bc-sync" hidden></div>';
        var hasScore = d.score != null;
        var bestN = d.best != null ? (typeof d.best === 'object' ? d.best.score : d.best) : null;
        var scoreBox = hasScore
          ? '<div class="bc-win-score"><span class="bc-relic-k">Score</span><b class="bc-win-score-n" data-to="' + Math.round(+d.score || 0) + '">0</b>'
            + '<span class="bc-win-best">' + (d.newBest ? (d.prevBest != null ? 'Before: ' + fmtNum(typeof d.prevBest === 'object' ? d.prevBest.score : d.prevBest) : '') : (bestN != null ? 'Best ' + fmtNum(bestN) : '')) + '</span>'
            + '<span class="bc-ribbon" aria-hidden="true">New best!</span></div>'
          : '';
        var hon = '';
        if (Array.isArray(d.stars) && d.stars.length) {
          var rows = '';
          for (var li = 0; li < d.stars.length; li++) {
            var ss = '';
            for (var k = 0; k < 3; k++) ss += '<i class="bc-wstar' + ((d.stars[li] || [])[k] ? ' is-got' : '') + '" data-leg="' + li + '" data-k="' + k + '">' + STAR + '</i>';
            rows += '<span class="bc-wleg"><em>' + (ROMAN[li] || li + 1) + '</em>' + ss + '</span>';
          }
          hon += '<div class="bc-wstars" aria-label="Stars per leg">' + rows + '</div>';
        }
        if (Array.isArray(d.feats) && d.feats.length) {
          var got = 0, fic = '', news = [];
          d.feats.forEach(function (f) {
            if (f.got) got++;
            if (f.new) news.push(f.title || (FEATS[f.id] || {}).title || f.id);
            fic += '<i class="bc-wfeat' + (f.got ? ' is-got' : '') + (f.new ? ' is-new' : '') + '" data-feat="' + esc(f.id || '') + '" title="' + esc(f.title || (FEATS[f.id] || {}).title || '') + '">' + featIcon(f.id) + '</i>';
          });
          hon += '<div class="bc-wfeats"><span class="bc-wfeats-k">Feats <b>' + got + ' of ' + (d.featsTotal || d.feats.length) + '</b></span><span class="bc-wfeats-row">' + fic + '</span>'
            + (news.length ? '<span class="bc-wfeats-new">New: ' + esc(news.join(', ')) + '</span>' : '') + '</div>';
        }
        // the epilogue engraving: the src is set after the card is in, only if the plate is shown at this size
        var plate = d.epilogueArt === false || !ART.epilogue ? ''
          : '<figure class="bc-plate" aria-hidden="true"><img class="bc-plate-img" alt="" decoding="async" loading="lazy" draggable="false"></figure>';
        return frame('is-win' + (hasScore ? ' has-score' : '') + (d.newBest ? ' is-best' : ''),
          plate
          + '<div class="bc-kicker">' + esc(d.kicker || 'The Stage') + '</div>'
          + '<h2 class="bc-title">' + esc(d.title || 'Caught at the footlights') + '</h2>'
          + '<div class="bc-win-body">'
          +   '<div class="bc-lines">' + p + '</div>'
          +   '<div class="bc-relic"><div class="bc-relic-glow"><img src="' + esc(relic.image) + '" alt="" width="112" height="112"></div>'
          +     '<div class="bc-relic-txt"><span class="bc-relic-k">Bonus relic</span><b>' + esc(relic.name) + '</b></div></div>'
          +   scoreBox
          +   (hon ? '<div class="bc-honours">' + hon + '</div>' : '')
          +   '<div class="bc-stats">' + stats + '</div>'
          + '</div>',
          sync
          + encoreOffer(d.encore)
          + '<div class="bc-acts"><button type="button" class="bc-btn bc-main" data-act="finish">' + esc(d.finishLabel || 'Back to the Hub') + '</button>'
          + (d.showReplay === false ? '' : '<button type="button" class="bc-link" data-act="replay">Run it again</button>') + '</div>'
          + '<button type="button" class="bc-link bc-retrysync" data-act="retrySync"' + (d.retrySync ? '' : ' hidden') + '>Try saving again</button>');
      },
      // round 2: the encore's own card (the dark stage, her lantern) and its end card (a bow, a medal, a best)
      encore: function (d) {
        var b = d.best, touch = d.touch != null ? !!d.touch : isTouch();
        return frame('is-encore-intro',
          '<div class="bc-kicker">Encore</div>'
          + '<h2 class="bc-title">The stage in the dark</h2>'
          + '<div class="bc-rule" aria-hidden="true">' + ICON.lantern + '</div>'
          + '<div class="bc-lines">'
          +   '<p class="bc-line" style="--i:0">The house lights are out. One more run, lit only by Silvia’s lantern.</p>'
          +   '<p class="bc-line" style="--i:1">Every room’s tricks at once. No runner: reach the footlights and bow.</p>'
          + '</div>'
          + (b ? '<p class="bc-note">Your best: ' + esc(fmtNum(b.score)) + ' · ' + esc(fmtTime(b.timeSec)) + ' · ' + esc(MEDAL[b.medal] || '') + '</p>' : ''),
          '<button type="button" class="bc-btn bc-main" data-act="encoreGo">' + (touch ? 'Light the lantern' : 'Light the lantern (Space)') + '</button>'
          + '<button type="button" class="bc-link" data-act="encoreBack">Not now</button>');
      },
      encoreEnd: function (d) {
        var r = d.run || {}, medal = d.medal || r.medal || 'bronze';
        function stat(v, l) { return '<div class="bc-stat"><b>' + esc(v) + '</b><span>' + l + '</span></div>'; }
        var bestN = d.best ? d.best.score : null;
        var ss = '';
        for (var k = 0; k < 3; k++) ss += '<i class="bc-wstar' + ((d.stars || [])[k] ? ' is-got' : '') + '" data-leg="0" data-k="' + k + '">' + STAR + '</i>';
        var feats = '';
        if (Array.isArray(d.feats)) {
          var f = null;
          d.feats.forEach(function (x) { if (x.id === 'curtain_call') f = x; });
          if (f) feats = '<div class="bc-wfeats"><span class="bc-wfeats-k">' + (f.new ? 'New feat' : 'Feat') + '</span><span class="bc-wfeats-row">'
            + '<i class="bc-wfeat is-got' + (f.new ? ' is-new' : '') + '" data-feat="curtain_call" title="Curtain Call">' + featIcon('curtain_call') + '</i></span>'
            + '<span class="bc-wfeats-new">Curtain Call</span></div>';
        }
        return frame('is-win is-encore-end has-score' + (d.newBest ? ' is-best' : ''),
          '<div class="bc-kicker">Encore</div>'
          + '<h2 class="bc-title">A bow at the footlights</h2>'
          + '<div class="bc-win-body">'
          +   '<div class="bc-lines"><p class="bc-line" style="--i:0">The lantern sways to a stop. Silvia bows to the empty house, and the great curtain falls.</p></div>'
          +   '<div class="bc-relic bc-medal-box is-' + esc(medal) + '"><div class="bc-relic-glow bc-enc-medal">' + ICON.medal + '</div>'
          +     '<div class="bc-relic-txt"><span class="bc-relic-k">Encore medal</span><b>' + esc(MEDAL[medal] || 'Bronze') + '</b></div></div>'
          +   '<div class="bc-win-score"><span class="bc-relic-k">Score</span><b class="bc-win-score-n" data-to="' + Math.round(+r.score || 0) + '">0</b>'
          +     '<span class="bc-win-best">' + (d.newBest ? (d.prevBest ? 'Before: ' + fmtNum(d.prevBest.score) : '') : (bestN != null ? 'Best ' + fmtNum(bestN) : '')) + '</span>'
          +     '<span class="bc-ribbon" aria-hidden="true">New best!</span></div>'
          +   '<div class="bc-honours"><div class="bc-wstars" aria-label="Stars"><span class="bc-wleg"><em>✦</em>' + ss + '</span></div>' + feats + '</div>'
          +   '<div class="bc-stats">' + stat(fmtTime(r.timeSec), 'Time') + stat(r.coins != null ? r.coins : 0, 'Tokens') + stat(r.stumbles || 0, 'Stumbles') + stat(r.tries || 1, r.tries === 1 ? 'Try' : 'Tries') + '</div>'
          + '</div>',
          '<div class="bc-acts"><button type="button" class="bc-btn bc-main" data-act="encoreGo">Encore again</button>'
          + '<button type="button" class="bc-link" data-act="finish">' + esc(d.finishLabel || 'Back to the Hub') + '</button></div>');
      }
    };
    var MEDAL = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold' };
    // the end card's line about the encore: the button once every leg has had its three stars, else what is still missing
    function encoreOffer(e) {
      if (!e) return '';
      if (e.open) return '<button type="button" class="bc-btn2 bc-encore-btn" data-act="encore">' + ICON.lantern + 'Encore: the stage in the dark</button>';
      if (!e.missing || !e.missing.length) return '';
      return '<p class="bc-enc-hint">Three stars on every leg opens an encore. Still to do: ' + esc(e.missing.map(function (i) { return ROMAN[i] || i + 1; }).join(' · ')) + '</p>';
    }

    function clearCount() {
      for (var i = 0; i < timers.count.length; i++) clearTimeout(timers.count[i]);
      timers.count = [];
      ui.count.className = 'bc-count';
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
          ui.count.innerHTML = '<span class="bc-num' + (n === 0 ? ' is-go' : '') + '">' + (n === 0 ? esc(d.goText || 'Run!') : n) + '</span>';
          if (n === 0) { sound('go'); call('onGo'); }
          else sound('countdownTick', { n: n });
        }, i * step));
      });
      timers.count.push(setTimeout(function () { ui.count.className = 'bc-count'; ui.count.innerHTML = ''; if (st.screen === 'countdown') st.screen = 'none'; el.setAttribute('data-screen', st.screen); }, seq.length * step - step + 620));
    }

    function legIntro(d) {
      clearTimeout(timers.banner);
      yieldFeat();
      ui.banner.innerHTML = '<span class="bc-ban-k">' + (d && d.kick ? esc(d.kick) : 'Leg ' + ((d && d.leg) || 1) + ' of ' + ((d && d.legs) || NLEGS)) + '</span><b>' + esc(legName(d)) + '</b>'
        + (d && d.sub ? '<span class="bc-ban-s">' + esc(d.sub) + '</span>' : '');
      ui.banner.classList.remove('is-on');
      void ui.banner.offsetWidth;
      ui.banner.classList.add('is-on');
      timers.banner = setTimeout(function () { ui.banner.classList.remove('is-on'); }, (d && d.ms) || 2600);
    }

    function show(screen, data, opts) {
      data = data || {};
      if (opts && opts.pre && BUILD[screen]) { prebuild(screen, data); return; }
      ui.screen.classList.remove('is-pre');
      st.pre = null;
      if (screen === 'legIntro') { legIntro(data); return; }
      if (screen === 'countdown') {
        hideModal();
        st.screen = 'countdown';
        el.setAttribute('data-screen', 'countdown');
        if (data.leg) legIntro({ leg: data.leg, legName: data.legName, legs: data.legs, kick: data.kick, ms: (data.from || 3) * 760 + 500 });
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
      ui.screen.setAttribute('aria-label', screen === 'title' ? 'The Backstage Chase' : (ui.screen.querySelector('.bc-title') || {}).textContent || screen);
      ui.screen.classList.remove('is-in');
      void ui.screen.offsetWidth;
      ui.screen.classList.add('is-in');
      ui.screen.scrollTop = 0;
      var sc = ui.screen.querySelector('.bc-scroll');
      if (sc) sc.scrollTop = 0;
      markOverflow();
      requestAnimationFrame(markOverflow);
      setTimeout(markOverflow, 450);
      var main = ui.screen.querySelector('.bc-main');
      if (main && !isTouch()) setTimeout(function () { try { main.focus({ preventScroll: true }); } catch (e) {} }, 60);
      if (screen === 'win' || screen === 'encoreEnd') { dressWin(); winSequence(data); }
    }
    // round 2: the end card is built ahead, hidden (the catch's still beat pays its ~300 ms of layout and images), then
    // reveal() only shows it. Not modal while hidden: no keys, no taps reach it.
    function prebuild(screen, data) {
      clearCount(); clearWin();
      st.pre = { screen: screen, data: data };
      if (screen === 'win' && data.sync) st.sync = data.sync;
      ui.screen.classList.remove('is-in');
      ui.screen.classList.add('is-pre');
      ui.screen.innerHTML = BUILD[screen](data);
      ui.screen.hidden = false;
      void ui.screen.offsetWidth;   // layout now, not at the reveal
      dressWin();
    }
    function reveal() {
      var p = st.pre;
      if (!p || !ui.screen.classList.contains('is-pre')) return false;
      st.pre = null;
      st.prevScreen = st.screen;
      st.screen = p.screen;
      st.data = p.data;
      ui.pops.innerHTML = '';
      el.setAttribute('data-screen', p.screen);
      ui.screen.setAttribute('aria-label', (ui.screen.querySelector('.bc-title') || {}).textContent || p.screen);
      ui.screen.classList.remove('is-pre');
      ui.screen.classList.add('is-in');
      ui.screen.scrollTop = 0;
      markOverflow();
      requestAnimationFrame(markOverflow);
      setTimeout(markOverflow, 450);
      var main = ui.screen.querySelector('.bc-main');
      if (main && !isTouch()) setTimeout(function () { try { main.focus({ preventScroll: true }); } catch (e) {} }, 60);
      winSequence(p.data);
      return true;
    }
    // the encore's darkness over the 3D: black everywhere but a warm pool round her lantern (x, y in 0..1 of the screen;
    // a = how dark, 0 = gone). A few style writes a frame, no layout.
    var darkEl = el.querySelector('.bc-dark'), darkLast = '';
    function dark(x, y, a, r) {
      if (!darkEl) return;
      var k = (x * 100).toFixed(1) + '|' + (y * 100).toFixed(1) + '|' + a.toFixed(2) + '|' + (r || 0).toFixed(2);
      if (k === darkLast) return;
      darkLast = k;
      darkEl.style.setProperty('--dx', (x * 100).toFixed(1) + '%');
      darkEl.style.setProperty('--dy', (y * 100).toFixed(1) + '%');
      darkEl.style.setProperty('--dr', ((r || 1) * 100).toFixed(1) + 'vmin');
      darkEl.style.opacity = a.toFixed(2);
    }
    function mode(m) {
      st.mode = m;
      el.classList.toggle('is-encore', m === 'encore');
      st.leg = null;
      ui.legWord.textContent = m === 'encore' ? 'Encore' : 'Leg 1';
      if (m !== 'encore') dark(0.5, 0.5, 0, 1);
    }

    // painted medals for the feats row (won → medal, missing → its locked medal) and the epilogue plate, if this size shows it
    function dressWin() {
      var card = ui.screen.querySelector('.bc-card.is-win');
      if (!card) return;
      var fs = card.querySelectorAll('.bc-wfeat[data-feat]');
      for (var i = 0; i < fs.length; i++) dressMedal(fs[i], fs[i].getAttribute('data-feat'), !fs[i].classList.contains('is-got'));
      var fig = card.querySelector('.bc-plate'), img = fig && fig.querySelector('img');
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
      var card = ui.screen.querySelector('.bc-card.is-win');
      if (!card) return;
      var nEl = card.querySelector('.bc-win-score-n'), to = nEl ? +nEl.getAttribute('data-to') || 0 : 0;
      var stars = card.querySelectorAll('.bc-wstar.is-got'), feats = card.querySelector('.bc-wfeats'), done = false;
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
      st.pre = null;
      ui.screen.classList.remove('is-pre');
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
          if (ui.gapWord.textContent !== word) ui.gapWord.textContent = word;
          ui.gap.classList.toggle('is-close', g < 0.22);
          ui.gap.classList.toggle('is-warn', g >= 0.55 && g < 0.82);
          ui.gap.classList.toggle('is-danger', g >= 0.82);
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
        ui.legWord.textContent = st.mode === 'encore' ? 'Encore' : 'Leg ' + d.leg;
        ui.legs.setAttribute('aria-label', 'Leg ' + d.leg + ' of ' + NLEGS);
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
          ui.stride.setAttribute('aria-label', 'Stride x' + L);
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

    // ---- floating labels: small, short (≤ 0.8 s), never over the lane ahead of her
    function anchorOf(node) {
      var r = node.getBoundingClientRect(), b = el.getBoundingClientRect();
      return { x: r.left - b.left + r.width / 2, top: r.top - b.top, bottom: r.bottom - b.top };
    }
    function pop(text, kind, opts) {
      try {
        opts = opts || {};
        kind = kind || 'coin';
        var W = el.clientWidth || window.innerWidth, H = el.clientHeight || window.innerHeight;
        var x, y, cls = 'bc-pop is-' + kind;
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
      ui.feat.innerHTML = '<span class="bc-feat-ic">' + featIcon(f.id) + '</span><span class="bc-feat-t"><em>Feat</em><b>' + esc(title) + '</b>'
        + (f.desc ? '<span>' + esc(f.desc) + '</span>' : '') + '</span>';
      dressMedal(ui.feat.querySelector('.bc-feat-ic'), f.id, false);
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
      var stars = d.stars || [true, false, false], labels = d.starLabels || ['Cleared', 'No stumble', 'Tokens'];
      var sh = '';
      for (var k = 0; k < 3; k++) sh += '<span class="bc-lc-star' + (stars[k] ? ' is-got' : '') + '">' + STAR + '<small>' + esc(labels[k] || '') + '</small></span>';
      var line = [];
      if (d.time != null) line.push(fmtTime(d.time));
      if (d.coins != null) line.push(d.coins + (d.coinsTotal ? ' of ' + d.coinsTotal : '') + ' tokens');
      ui.legclear.innerHTML = '<span class="bc-ban-k">Leg ' + (d.leg || 1) + ' cleared</span><b>' + esc(legName(d)) + '</b>'
        + '<span class="bc-lc-stars">' + sh + '</span>' + (line.length ? '<span class="bc-lc-line">' + esc(line.join(' · ')) + '</span>' : '');
      ui.legclear.classList.remove('is-on'); void ui.legclear.offsetWidth; ui.legclear.classList.add('is-on');
      var nodes = ui.legclear.querySelectorAll('.bc-lc-star'), n = 0;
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
      ui.flash.className = 'bc-flash';
      void ui.flash.offsetWidth;
      ui.flash.className = 'bc-flash is-' + k;
      timers.flash = setTimeout(function () { ui.flash.className = 'bc-flash'; }, k === 'catch' ? 1300 : 700);
    }

    function controls(on) { ui.pads.hidden = !on; el.classList.toggle('has-pads', !!on); }

    function setSync(state, text, retry) {
      st.sync = { state: state, text: text };
      var rb = ui.screen.querySelector('.bc-retrysync');
      if (retry && typeof retry === 'object') retry = retry.retry;   // setSync(state, text, true) or (…, { retry: true })
      if (rb && retry != null) rb.hidden = !retry;
      var n = ui.screen.querySelector('.bc-sync');
      if (!n) return;
      n.hidden = !text;
      n.className = 'bc-sync is-' + (state || 'info');
      n.textContent = text || '';
    }

    function destroy() {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('resize', onResize);
      clearCount(); clearTimeout(timers.banner); clearTimeout(timers.toast); clearTimeout(timers.flash); clearTimeout(timers.coin);
      clearTimeout(timers.stride); clearTimeout(timers.feat); clearWin(); cancelAnimationFrame(st.scoreRaf || 0);
      timers.legclear.forEach(clearTimeout);
      if (el.parentNode) el.parentNode.removeChild(el);
    }

    return {
      el: el, show: show, hide: hide, hud: hud, toast: toast, flash: flash, controls: controls, setSync: setSync,
      setMuted: setMuted, screen: function () { return st.screen; }, isModal: isModal, destroy: destroy, reveal: reveal, mode: mode, dark: dark,
      pop: pop, feat: feat, legClear: legClear
    };
  }

  window.BCUI = { ART: ART, loadMuted: loadMuted, MUTE_KEY: MUTE_KEY, create: create, LEG_NAMES: LEG_NAMES, RELIC: RELIC, fmtTime: fmtTime, FEATS: FEATS, STRIDE_AT: STRIDE_AT };
})();
