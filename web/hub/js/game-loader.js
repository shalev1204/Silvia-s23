    // The loading screen of the Stage Path and of Tower I (the Operator, 2-12-2026): when a room of Tower III (Stations 20–28)
    // or of the return to Tower I (29–31 and the Fourth Door) opens, a title card in the room's own dress covers the screen for a
    // few seconds while the room is built behind it, so the play is smooth from its first moment instead of arriving in pieces.
    //   · behind the card the room opens as always: its world is built, its loop runs, and every scene it renders is compiled on
    //     the graphics card with all its textures sent up front (THREE renderer.compile / initTexture), not when each first shows;
    //   · it waits for the fonts, the pictures of the room, the textures still on their way, and for the frames to run steady;
    //   · it lasts at least 5 s the first time a room opens in a visit (2.4 s after that) and never more than 10 s;
    //   · what would play under it waits for it to lift: the room's film (EclipsePaint.cinema), the curtain of the Stage
    //     (StageFrame) and the iris of the Tower (TowerFrame); they start, in their own order, as the card fades.
    // It wraps window.STAGE_OPENERS and window.PEAK_OPENERS, so every way into a room passes through it. Under automation
    // (navigator.webdriver, the smoke) it stays out of the way unless window.__eclipseLoaderOn is set.
    // Styles: hub/css/game-loader.css.
    window.EclipseLoader = (function () {
      'use strict';
      var MIN_FIRST = 5000, MIN_AGAIN = 2400, MAX = 10000;
      var STAGE_LINES = ['The stagehands are setting the scene', 'The footlights warm, one by one', 'The orchestra tunes in the pit',
        'The ropes are drawn and tied off', 'The house goes quiet'];
      var TOWER_LINES = ['The frost leaves the glass of the dome', 'The great lens turns toward the night', 'The lamps of the stair are lit',
        'The star charts are unrolled', 'The tower holds its breath'];
      var hold = false, queue = [], current = null, visited = {}, scenes = [], born = null;

      function reduced() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
      function shown(m) { return !!(m && m.style.display && m.style.display !== 'none'); }
      function bypass() { return !!(navigator.webdriver && !window.__eclipseLoaderOn); }
      function flush() { var q = queue; queue = []; q.forEach(function (fn) { try { fn(); } catch (e) { setTimeout(function () { throw e; }); } }); }

      // ---- every scene a renderer draws is noted (renderer, scene, camera), so the card can compile it whole on the GPU
      (function hookScenes() {
        var T = window.THREE;
        if (!T || !T.Scene) return;
        var own = T.Scene.prototype.onBeforeRender;
        T.Scene.prototype.onBeforeRender = function (renderer, scene, camera) {
          if (current && !current.compiled) {
            var known = scenes.some(function (s) { return s.scene === scene && s.renderer === renderer; });
            if (!known) scenes.push({ renderer: renderer, scene: scene, camera: camera });
          }
          if (own) return own.apply(this, arguments);
        };
        // every texture the room makes while it is built (needsUpdate is set on each new one), so the card can send to the GPU
        // even those that wait in a drawer of the room until she wins (the masks made whole, a lit lamp) and would stall that moment
        var nu = Object.getOwnPropertyDescriptor(T.Texture.prototype, 'needsUpdate');
        if (nu && nu.set && nu.configurable) {
          Object.defineProperty(T.Texture.prototype, 'needsUpdate', {
            configurable: true, get: nu.get,
            set: function (v) { if (born && v === true) born.add(this); nu.set.call(this, v); }
          });
        }
        // and the textures that are still on their way (TextureLoader and the like use the default manager)
        var M = T.DefaultLoadingManager;
        if (M && M.itemStart && M.itemEnd) {
          var start = M.itemStart, end = M.itemEnd;
          M.itemStart = function () { if (current) current.texWait++; return start.apply(this, arguments); };
          M.itemEnd = function () { if (current && current.texWait > 0) current.texWait--; return end.apply(this, arguments); };
        }
      })();
      // the room's scenes are compiled at once (every material, seen or not yet), and its textures are listed to be sent to the
      // GPU a few per frame (sendSome), so the card keeps turning while they go
      function warmGpu(modal, c) {
        var list = new Set(), renderer = null;
        scenes.forEach(function (s) {
          var el = s.renderer && s.renderer.domElement;
          if (!el || !modal.contains(el)) return;
          renderer = renderer || s.renderer;
          try { s.renderer.compile(s.scene, s.camera); } catch (e) {}
          try {
            s.scene.traverse(function (o) {
              var mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
              mats.forEach(function (m) { Object.keys(m).forEach(function (k) { if (m[k] && m[k].isTexture) list.add(m[k]); }); });
            });
          } catch (e) {}
        });
        if (born) born.forEach(function (t) { list.add(t); });
        scenes = [];
        c.renderer = renderer && renderer.initTexture ? renderer : null;
        c.toSend = c.renderer ? Array.from(list) : [];
      }
      function sendSome(c, n) {
        while (n > 0 && c.toSend.length) {
          var t = c.toSend.shift(), im = t.image;
          if (im && !(im.width || im.videoWidth || t.isDataTexture)) continue;   // a picture still on its way goes up when it arrives
          try { c.renderer.initTexture(t); } catch (e) {}
          n--;
        }
      }

      // ---- what the room needs before it plays: the fonts and its own pictures
      function waitFor(modal, c) {
        var jobs = [];
        if (document.fonts && document.fonts.ready) jobs.push(document.fonts.ready);
        Array.prototype.forEach.call(modal.querySelectorAll('img'), function (im) {
          if (!im.getAttribute('src') || im.loading === 'lazy' || (im.complete && im.naturalWidth)) return;
          jobs.push(new Promise(function (ok) { im.addEventListener('load', ok, { once: true }); im.addEventListener('error', ok, { once: true }); }));
        });
        Array.prototype.forEach.call(modal.querySelectorAll('image'), function (im) {
          var href = im.getAttribute('href') || im.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
          if (!href || href.indexOf('data:') === 0) return;
          jobs.push(new Promise(function (ok) { var p = new Image(); p.onload = ok; p.onerror = ok; p.src = href; }));
        });
        // and the pictures of its reward, decoded ahead (the fragment of the mirror and the mirror's photograph): the reward
        // rises without a stall
        var M = window.StageMirror, idx = c.node - 40;
        if (M && idx >= 0 && idx < 9) {
          var urls = ['./assets/items/item_mirror_fragment_' + (idx + 1) + '.png'];
          [false, true].forEach(function (w) { try { var ph = M.photo && M.photo(idx, w); if (ph && ph.href) urls.push(ph.href); } catch (e) {} });
          c.keep = [];
          urls.filter(function (u, i) { return urls.indexOf(u) === i; }).forEach(function (u) {
            var im = new Image(); c.keep.push(im); im.src = u;
            jobs.push(im.decode ? im.decode().catch(function () {}) : new Promise(function (ok) { im.onload = ok; im.onerror = ok; }));
          });
        }
        c.jobs = jobs.length + 1;   // and one for the steady frames
        jobs.forEach(function (j) { Promise.resolve(j).then(function () { c.done++; }, function () { c.done++; }); });
      }

      // ---- the card
      function card(modal, kind, info) {
        var box = document.createElement('div');
        box.className = 'game-loader is-' + kind + (reduced() ? ' is-still' : '');
        box.setAttribute('role', 'status');
        box.setAttribute('aria-live', 'polite');
        box.setAttribute('aria-label', 'Loading ' + info.room);
        var R = 54, LEN = 2 * Math.PI * R;
        box.innerHTML =
          '<div class="gl-veil" aria-hidden="true"></div>' +
          '<div class="gl-body">' +
            '<div class="gl-emblem" aria-hidden="true">' +
              '<svg viewBox="0 0 140 140">' +
                '<circle class="gl-track" cx="70" cy="70" r="' + R + '"/>' +
                '<circle class="gl-ring" cx="70" cy="70" r="' + R + '" stroke-dasharray="' + LEN.toFixed(2) + '" stroke-dashoffset="' + LEN.toFixed(2) + '" transform="rotate(-90 70 70)"/>' +
                '<g class="gl-sign"><circle class="gl-disc" cx="70" cy="70" r="30"/><path class="gl-half" d="M70 40 A30 30 0 0 1 70 100 Z"/><circle class="gl-rim" cx="70" cy="70" r="30"/></g>' +
                '<g class="gl-ticks">' + Array.from({ length: 12 }, function (_, i) { return '<line x1="70" y1="9" x2="70" y2="15" transform="rotate(' + i * 30 + ' 70 70)"/>'; }).join('') + '</g>' +
              '</svg>' +
            '</div>' +
            '<p class="gl-kicker"></p>' +
            '<h2 class="gl-title"></h2>' +
            '<p class="gl-line"><span></span></p>' +
            '<div class="gl-bar" aria-hidden="true"><i></i></div>' +
            '<p class="gl-pct" aria-hidden="true">0%</p>' +
          '</div>';
        box.querySelector('.gl-kicker').textContent = info.kicker;
        box.querySelector('.gl-title').textContent = info.room;
        modal.appendChild(box);
        return { box: box, ring: box.querySelector('.gl-ring'), len: LEN, bar: box.querySelector('.gl-bar i'), pct: box.querySelector('.gl-pct'), line: box.querySelector('.gl-line span') };
      }
      function infoOf(modal, node) {
        var peak = modal.classList.contains('is-peak-room');
        if (peak) {
          var rooms = window.TowerDome && window.TowerDome.rooms ? window.TowerDome.rooms : [];
          var r = rooms.find(function (x) { return x.node === node; }) || {};
          return { kind: 'tower', room: r.room || 'Tower I', kicker: r.station ? 'Station ' + r.station + ' · Tower I' : 'Tower I · the last door', lines: TOWER_LINES };
        }
        var st = (window.StageMirror && window.StageMirror.stations || []).find(function (x) { return x.node === node; }) || {};
        return { kind: 'stage', room: st.room || 'Tower III', kicker: st.station ? 'Station ' + st.station + ' · Tower III' : 'Tower III', lines: STAGE_LINES };
      }

      // ---- one loading, from the open to the lift
      function begin(modal, node) {
        var info = infoOf(modal, node);
        var first = !visited[modal.id]; visited[modal.id] = true;
        var min = first ? MIN_FIRST : MIN_AGAIN;
        var c = { modal: modal, t0: performance.now(), last: 0, frames: 0, dts: [], done: 0, jobs: 1, texWait: 0, compiled: false, shown: 0, lineAt: 0, line: -1, ending: false, lines: info.lines, node: node, toSend: [] };
        current = c;
        c.ui = card(modal, info.kind, info);
        document.documentElement.classList.add('is-game-loading');
        waitFor(modal, c);
        var keys = function (e) { if (current === c) { e.preventDefault(); e.stopImmediatePropagation(); } };
        c.keys = keys;
        window.addEventListener('keydown', keys, true);
        nextLine(c);
        c.guard = setTimeout(function () { lift(c); }, MAX + 400);   // a hidden tab draws no frames: the card lifts all the same
        var tick = function (now) {
          if (current !== c || c.ending) return;
          if (!shown(modal)) { abort(c); return; }
          if (c.last) { c.dts.push(now - c.last); if (c.dts.length > 15) c.dts.shift(); }
          c.last = now; c.frames++;
          // after the room's first frames every scene it has drawn is compiled whole, with its textures sent to the card
          if (c.frames === 4 && !c.compiled) { c.compiled = true; warmGpu(modal, c); c.dts = []; }
          else if (c.toSend.length) { sendSome(c, 3); c.dts = []; }
          var t = now - c.t0;
          var steady = c.compiled && !c.toSend.length && c.frames > 40 && c.dts.length >= 15 && c.dts.every(function (d) { return d < 42; });
          var ready = c.done + (steady ? 1 : 0);
          var work = Math.min(1, ready / c.jobs) * (c.texWait ? 0.85 : 1);
          var target = Math.min(1, 0.55 * Math.min(1, t / min) + 0.45 * work);
          if (t >= MAX) target = 1;
          c.shown += (target - c.shown) * (reduced() ? 1 : 0.08);
          if (target >= 1 && c.shown > 0.995) c.shown = 1;
          paint(c);
          if (now - c.lineAt > 1900) nextLine(c);
          if (c.shown >= 1 && (t >= MAX || (t >= min && ready >= c.jobs && !c.texWait))) { setTimeout(function () { lift(c); }, reduced() ? 0 : 320); c.ending = true; return; }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
      function paint(c) {
        var k = c.shown;
        c.ui.ring.setAttribute('stroke-dashoffset', (c.ui.len * (1 - k)).toFixed(2));
        c.ui.bar.style.transform = 'scaleX(' + k.toFixed(4) + ')';
        c.ui.pct.textContent = Math.round(k * 100) + '%';
      }
      function nextLine(c) {
        c.line = (c.line + 1) % c.lines.length; c.lineAt = performance.now();
        var span = c.ui.line;
        span.classList.remove('is-on'); void span.offsetWidth;
        span.textContent = c.lines[c.line] + '…';
        span.classList.add('is-on');
      }
      function end(c) {
        clearTimeout(c.guard);
        window.removeEventListener('keydown', c.keys, true);
        document.documentElement.classList.remove('is-game-loading');
        if (current === c) current = null;
        born = null; c.toSend = [];
        hold = false;
      }
      function lift(c) {
        if (c.lifted) return;
        c.lifted = true; c.shown = 1; paint(c);
        end(c);
        if (!shown(c.modal)) { queue = []; c.ui.box.remove(); return; }
        flush();   // the film, the curtain or the iris start now, under the card as it fades
        c.ui.box.classList.add('is-leaving');
        setTimeout(function () { c.ui.box.remove(); }, reduced() ? 0 : 650);
      }
      function abort(c) {
        if (c.lifted) return;
        c.lifted = true; end(c); queue = []; c.ui.box.remove();
      }

      // ---- the way in: every opener of a room passes here
      function run(fn, ctx, args, node) {
        if (bypass() || current || hold) return fn.apply(ctx, args);
        var all = Array.prototype.slice.call(document.querySelectorAll('.chasm-modal-backdrop'));
        var before = all.filter(shown);
        hold = true; queue = []; born = new Set();
        var res;
        try { res = fn.apply(ctx, args); } catch (e) { hold = false; born = null; flush(); throw e; }
        var modal = all.find(function (m) { return shown(m) && before.indexOf(m) < 0; });
        if (!modal) { hold = false; born = null; flush(); return res; }   // the room stayed shut (a toast said why): nothing to load
        begin(modal, node);
        return res;
      }
      function wrap(fn, key) {
        if (typeof fn !== 'function' || fn.__loader) return fn;
        var node = parseInt(key, 10);
        var g = function () { return run(fn, this, arguments, node); };
        g.__loader = true; g.__raw = fn;
        return g;
      }
      function guard(name) {
        var base = window[name] || {};
        Object.keys(base).forEach(function (k) { base[k] = wrap(base[k], k); });
        if (typeof Proxy !== 'function') { window[name] = base; return; }
        window[name] = new Proxy(base, { set: function (t, k, v) { t[k] = wrap(v, k); return true; } });
      }
      guard('STAGE_OPENERS');
      guard('PEAK_OPENERS');

      return {
        // true while a card is up: what would play under it asks to wait with after(fn)
        holding: function () { return hold; },
        after: function (fn) { if (hold) queue.push(fn); else fn(); },
        busy: function () { return !!current; }
      };
    })();
