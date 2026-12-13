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
      var MIN_FIRST = 10000, MIN_AGAIN = 3200, MAX = 20000;
      var STAGE_LINES = ['The stagehands are setting the scene', 'The footlights warm, one by one', 'The orchestra tunes in the pit',
        'The ropes are drawn and tied off', 'The house goes quiet'];
      var TOWER_LINES = ['The frost leaves the glass of the dome', 'The great lens turns toward the night', 'The lamps of the stair are lit',
        'The star charts are unrolled', 'The tower holds its breath'];
      var hold = false, queue = [], current = null, visited = {}, scenes = [], born = null;

      function reduced() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
      function shown(m) { return !!(m && m.style.display && m.style.display !== 'none'); }
      function bypass() { return !!(navigator.webdriver && !window.__eclipseLoaderOn); }
      function flush() { var q = queue; queue = []; q.forEach(function (fn) { try { fn(); } catch (e) { setTimeout(function () { throw e; }); } }); }

      // ---- every scene a renderer draws is noted (renderer, scene, camera), so the card can compile it gently on the GPU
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
      // collect scenes and unique textures belonging to this modal without stalling the frame
      function collectGpu(modal, c) {
        var list = new Set(), renderer = null, compileQueue = [];
        scenes.forEach(function (s) {
          var el = s.renderer && s.renderer.domElement;
          if (!el || !modal.contains(el)) return;
          renderer = renderer || s.renderer;
          compileQueue.push(s);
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
        c.compileQueue = compileQueue;
        c.totalTex = c.toSend.length;
        c.totalCompile = compileQueue.length;
      }
      function sendOne(c) {
        while (c.toSend.length) {
          var t = c.toSend.shift(), im = t.image;
          if (im && !(im.width || im.videoWidth || t.isDataTexture)) continue;
          try { c.renderer.initTexture(t); } catch (e) {}
          c.texSent = c.totalTex - c.toSend.length;
          return true;
        }
        c.texSent = c.totalTex;
        return false;
      }

      // ---- what the room needs before it plays: the fonts and its own pictures (decoded 1-by-1 so images never spike the thread)
      function waitFor(modal, c) {
        var makeJobs = [];
        if (document.fonts && document.fonts.ready) makeJobs.push(function () { return document.fonts.ready; });
        Array.prototype.forEach.call(modal.querySelectorAll('img'), function (im) {
          if (!im.getAttribute('src') || im.loading === 'lazy' || (im.complete && im.naturalWidth)) return;
          makeJobs.push(function () { return new Promise(function (ok) { im.addEventListener('load', ok, { once: true }); im.addEventListener('error', ok, { once: true }); }); });
        });
        Array.prototype.forEach.call(modal.querySelectorAll('image'), function (im) {
          var href = im.getAttribute('href') || im.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
          if (!href || href.indexOf('data:') === 0) return;
          makeJobs.push(function () { return new Promise(function (ok) { var p = new Image(); p.onload = ok; p.onerror = ok; p.src = href; }); });
        });
        var M = window.StageMirror, idx = c.node - 40;
        if (M && idx >= 0 && idx < 9) {
          var urls = ['./assets/items/item_mirror_fragment_' + (idx + 1) + '.png'];
          [false, true].forEach(function (w) { try { var ph = M.photo && M.photo(idx, w); if (ph && ph.href) urls.push(ph.href); } catch (e) {} });
          c.keep = [];
          urls.filter(function (u, i) { return urls.indexOf(u) === i; }).forEach(function (u) {
            var im = new Image(); c.keep.push(im); im.src = u;
            makeJobs.push(function () {
              return im.decode ? im.decode().catch(function () {}) : new Promise(function (ok) { im.onload = ok; im.onerror = ok; });
            });
          });
        }
        c.jobs = makeJobs.length + 1;   // and one for the steady frames
        var chain = Promise.resolve();
        makeJobs.forEach(function (mk) {
          chain = chain.then(function () {
            if (current !== c || c.lifted) return;
            return Promise.resolve().then(mk).catch(function () {}).then(function () {
              c.done++;
              return new Promise(function (ok) { setTimeout(ok, 16); });
            });
          });
        });
      }

      // ---- the card (mounted on document.body so it paints immediately with 0 ms freeze)
      function card(host, kind, info) {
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
        host.appendChild(box);
        return { box: box, ring: box.querySelector('.gl-ring'), len: LEN, bar: box.querySelector('.gl-bar i'), pct: box.querySelector('.gl-pct'), line: box.querySelector('.gl-line span') };
      }
      function infoFromNode(node) {
        if (node >= 49) {
          var rooms = window.TowerDome && window.TowerDome.rooms ? window.TowerDome.rooms : [];
          var r = rooms.find(function (x) { return x.node === node; }) || {};
          return { kind: 'tower', room: r.room || 'Tower I', kicker: r.station ? 'Station ' + r.station + ' · Tower I' : 'Tower I · the last door', lines: TOWER_LINES };
        }
        var st = (window.StageMirror && window.StageMirror.stations || []).find(function (x) { return x.node === node; }) || {};
        return { kind: 'stage', room: st.room || 'Tower III', kicker: st.station ? 'Station ' + st.station + ' · Tower III' : 'Tower III', lines: STAGE_LINES };
      }

      // ---- one progressive loading, painted before building the 3D scene
      function begin(fn, ctx, args, node) {
        var info = infoFromNode(node);
        var c = {
          modal: null, node: node, phase: 'paint', t0: performance.now(), last: 0, frames: 0, dts: [], steadyStreak: 0,
          done: 0, jobs: 1, texWait: 0, compiled: false, shown: 0, min: MIN_FIRST, lineAt: 0, line: -1,
          ending: false, lines: info.lines, toSend: [], compileQueue: [], totalTex: 0, texSent: 0, totalCompile: 0,
          compiledCount: 0, nextCompileAt: 0, collectUntil: 0, first: true
        };
        current = c;
        c.ui = card(document.body, info.kind, info);
        document.documentElement.classList.add('is-game-loading');
        var keys = function (e) { if (current === c) { e.preventDefault(); e.stopImmediatePropagation(); } };
        c.keys = keys;
        window.addEventListener('keydown', keys, true);
        nextLine(c);
        paint(c);
        c.guard = setTimeout(function () { lift(c); }, MAX + 600);   // a hidden tab draws no frames: the card lifts cleanly
        var workFrac = function () {
          var jobFrac = c.jobs > 1 ? Math.min(1, c.done / (c.jobs - 1)) : 1;
          var texFrac = c.totalTex ? Math.min(1, c.texSent / c.totalTex) : 1;
          var compFrac = c.totalCompile ? Math.min(1, c.compiledCount / c.totalCompile) : 1;
          if (c.phase === 'paint') return 0.04;
          if (c.phase === 'build' || c.phase === 'collect') return 0.14;
          if (c.phase === 'textures') return 0.18 + 0.48 * (0.6 * texFrac + 0.4 * jobFrac);
          if (c.phase === 'compile') return 0.66 + 0.22 * compFrac;
          return 0.88 + 0.12 * Math.min(1, c.steadyStreak / 18);
        };
        var tick = function (now) {
          if (current !== c || c.ending) return;
          if (c.modal && !shown(c.modal)) { abort(c); return; }
          var dt = c.last ? now - c.last : 16;
          c.last = now;
          c.frames++;

          if (c.phase === 'paint') {
            if (c.frames >= 3) c.phase = 'build';
          } else if (c.phase === 'build') {
            var all = Array.prototype.slice.call(document.querySelectorAll('.chasm-modal-backdrop'));
            var before = all.filter(shown);
            try { fn.apply(ctx, args); } catch (e) { abort(c); setTimeout(function () { throw e; }); return; }
            var modal = all.find(function (m) { return shown(m) && before.indexOf(m) < 0; });
            if (!modal) { abort(c); return; }
            c.modal = modal;
            c.first = !visited[modal.id]; visited[modal.id] = true;
            c.min = c.first ? MIN_FIRST : MIN_AGAIN;
            waitFor(modal, c);
            if (info.kind === 'stage' && window.StageFrame && window.StageFrame.preload) window.StageFrame.preload();
            c.phase = 'collect';
            c.collectUntil = c.frames + 6;
            c.last = performance.now();
          } else if (c.phase === 'collect') {
            if (c.frames >= c.collectUntil) {
              collectGpu(c.modal, c);
              c.phase = c.toSend.length ? 'textures' : (c.compileQueue.length ? 'compile' : 'settle');
              c.nextCompileAt = now + 80;
              c.last = performance.now();
            }
          } else if (c.phase === 'textures') {
            if (c.toSend.length) {
              if (c.frames % 2 === 0 && dt <= 24) sendOne(c);
            } else {
              c.phase = c.compileQueue.length ? 'compile' : 'settle';
              c.nextCompileAt = now + 120;
            }
          } else if (c.phase === 'compile') {
            if (c.compileQueue.length) {
              if (now >= c.nextCompileAt && dt <= 28) {
                var s = c.compileQueue.shift();
                try { s.renderer.compile(s.scene, s.camera); } catch (e) {}
                c.compiledCount++;
                c.nextCompileAt = performance.now() + 200;
                c.last = performance.now();
              }
            } else {
              c.compiled = true;
              c.dts = [];
              c.steadyStreak = 0;
              c.phase = 'settle';
            }
          } else if (c.phase === 'settle') {
            c.dts.push(dt);
            if (c.dts.length > 24) c.dts.shift();
            if (dt < 38) c.steadyStreak++; else c.steadyStreak = 0;
          }

          var t = now - c.t0;
          var steady = c.phase === 'settle' && (c.steadyStreak >= 18 || (c.dts.length >= 24 && c.dts.filter(function (d) { return d < 42; }).length >= 20));
          var ready = c.done + (steady ? 1 : 0);
          var work = workFrac() * (c.texWait ? 0.9 : 1);
          var target = Math.min(1, 0.48 * Math.min(1, t / c.min) + 0.52 * work);
          if (t >= MAX) target = 1;
          var step = (target - c.shown) * (reduced() ? 1 : 0.055);
          if (step > 0) c.shown += step;
          if (target >= 1 && c.shown > 0.988) c.shown = 1;
          paint(c);
          if (now - c.lineAt > 2300) nextLine(c);
          if (c.shown >= 1 && (t >= MAX || (t >= c.min && c.phase === 'settle' && ready >= c.jobs && !c.texWait && steady))) {
            setTimeout(function () { lift(c); }, reduced() ? 0 : 280);
            c.ending = true;
            return;
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
      function paint(c) {
        var k = Math.max(0, Math.min(1, c.shown));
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
        born = null; c.toSend = []; c.compileQueue = []; scenes = [];
        hold = false;
      }
      function lift(c) {
        if (c.lifted) return;
        c.lifted = true; c.shown = 1; paint(c);
        var m = c.modal;
        end(c);
        if (!shown(m)) { queue = []; c.ui.box.remove(); return; }
        flush();   // the film, the curtain or the iris start now, under the card as it fades
        c.ui.box.classList.add('is-leaving');
        setTimeout(function () { c.ui.box.remove(); }, reduced() ? 0 : 650);
      }
      function abort(c) {
        if (c.lifted) return;
        c.lifted = true; end(c); flush(); c.ui.box.remove();
      }

      // ---- the way in: every opener of a room passes here
      function run(fn, ctx, args, node) {
        if (bypass() || current || hold) return fn.apply(ctx, args);
        hold = true; queue = []; born = new Set();
        begin(fn, ctx, args, node);
      }
      // A room out of its order never opens, whatever button, link or page asks for it (the map's cards say so first).
      // Carles (the tester) may still open any room. Under automation it stays out of the way unless window.__eclipseOrderOn.
      function outOfOrder(node) {
        if (navigator.webdriver && !window.__eclipseOrderOn) return '';
        if (typeof window.isAdminTester === 'function' && window.isAdminTester()) return '';
        if (node >= 41 && node <= 48 && window.EclipseStagePause && window.EclipseStagePause.before) {
          var f = window.EclipseStagePause.before(node);
          return f ? 'its door opens once Station ' + f.station + ', ' + f.room + ', is won.' : '';
        }
        if (node >= 49 && node <= 52 && window.TowerDome && window.TowerDome.state && window.TowerDome.state(node) === 'shut') return 'that part of the tower is still dark.';
        return '';
      }
      function wrap(fn, key) {
        if (typeof fn !== 'function' || fn.__loader) return fn;
        var node = parseInt(key, 10);
        var g = function () {
          var why = outOfOrder(node);
          if (why) { if (typeof window.showDesertToast === 'function') window.showDesertToast('This room is not open yet: ' + why); return null; }
          // the Wire first: Hermes's words before the room, if she has not read them yet (hub-core.js, EclipseWireGate)
          if (window.EclipseWireGate && window.EclipseWireGate.stop(node)) return null;
          return run(fn, this, arguments, node);
        };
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
