    // The frame of Tower I, the return (GAME_MASTER_GUIDE A-62): what makes a room of the Alpine Observatory feel like
    // a winter night at an instrument, and not like the playhouse or the desert. One module for every room of the
    // chapter (any modal with the class is-peak-room) and for its map, and it never blocks a click:
    //   · the iris: the room opens like the brass shutter of a telescope, over glass white with frost that clears
    //     from the middle (the first time in a visit; afterwards only the iris, quickly). Never with reduced motion.
    //   · the call: Aurelia's signal of 1971, three short and two long, on a glass bell, once as the room opens.
    //   · the dome call: on the reward of a room, three small gores and the one just lit ("The dome takes its light").
    //   · the recorded sounds of the chapter: TowerFrame.sound(name) || <a synth cue>.
    // Styles: hub/css/tower-frame.css.
    window.TowerFrame = (function () {
      'use strict';
      var seen = {};   // rooms whose iris has opened in this visit to the Hub

      function reduced() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
      function sfx(kind, o) { try { return !!(window.EclipseAmbience && window.EclipseAmbience.sfx && window.EclipseAmbience.sfx(kind, o)); } catch (e) { return false; } }
      function done(k) { try { return localStorage.getItem(k) === 'true'; } catch (e) { return false; } }

      // ---- recorded sounds (assets/audio/peaks/sfx/<name>.mp3). INSTALLED turns true when the files are in the Hub;
      // until then sound() always answers false and nothing is ever asked of the server.
      var INSTALLED = true;   // the 34 recorded sounds are in assets/audio/peaks/sfx (4 Dec 2026)
      var AUDIO = './assets/audio/peaks/', actx = null, bus = null, buffers = {}, asked = {}, touched = false, shown = false;
      var SOUNDS = ['iris_open', 'iris_close', 'frost_clear', 'breath', 'call_glass', 'watch_bell', 'dome_turn_loop', 'dome_stop', 'mirror_turn', 'mirror_catch',
        'light_dies', 'brazier_hiss', 'shelf_unlock', 'case_open', 'piece_lift', 'piece_slide', 'piece_set', 'chart_whole', 'ring_turn_loop', 'ring_true',
        'ring_nudged', 'plumb_swing', 'plumb_still', 'pin_set', 'tremor', 'lines_meet', 'astrolabe_lift', 'mask_down', 'bridge_run_loop', 'stone_break',
        'case_throw', 'case_caught', 'knock_bronze', 'dial_click', 'door_opens'];
      var TUNED_EXACT = /^(call_glass|watch_bell)/;
      function muted() { try { return !!(window.EclipseAmbience && window.EclipseAmbience.state && window.EclipseAmbience.state().muted); } catch (e) { return false; } }
      function audio() {
        if (actx || !touched) return actx;   // a browser lets sound start only after the first touch or key
        if (window.EclipseAmbience && window.EclipseAmbience.ctx) {
          actx = window.EclipseAmbience.ctx();
          if (actx) return actx;
        }
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try { actx = new AC(); bus = actx.createGain(); bus.gain.value = 0.9; bus.connect(actx.destination); } catch (e) { actx = null; }
        return actx;
      }
      function load(key) {
        if (!INSTALLED || buffers[key] || asked[key] || !audio()) return;
        asked[key] = true;
        fetch(AUDIO + key + '.mp3').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })
          .then(function (b) { return new Promise(function (ok, no) { actx.decodeAudioData(b, ok, no); }); })
          .then(function (buf) { buffers[key] = buf; }).catch(function () { asked[key] = false; });
      }
      function preload() { SOUNDS.forEach(function (n) { load('sfx/' + n); }); }
      function sound(name, o) {
        o = o || {};
        if (!INSTALLED || SOUNDS.indexOf(name) < 0 || muted()) return false;
        var c = audio(), buf = buffers['sfx/' + name];
        if (!c) return false;
        if (!buf) { load('sfx/' + name); return false; }
        if (window.EclipseAmbience && window.EclipseAmbience.playBuffer) {
          return window.EclipseAmbience.playBuffer(buf, {
            volume: o.volume, rate: o.rate, delay: o.delay, pan: o.pan, reverb: o.reverb,
            loop: !!o.loop, exact: !!(o.exact || o.loop || TUNED_EXACT.test(name))
          });
        }
        if (c.state !== 'running') { try { c.resume(); } catch (e) {} if (c.state !== 'running') return false; }
        try {
          var src = c.createBufferSource(), g = c.createGain();
          src.buffer = buf; src.playbackRate.value = o.rate || 1; src.loop = !!o.loop;
          g.gain.value = o.volume == null ? 0.8 : o.volume;
          src.connect(g); g.connect(bus || c.destination); src.start(c.currentTime + (o.delay || 0));
          return o.loop ? { stop: function () { try { src.stop(); } catch (e) {} } } : true;
        } catch (e) { return false; }
      }
      ['pointerdown', 'keydown'].forEach(function (ev) {
        window.addEventListener(ev, function once() { touched = true; window.removeEventListener(ev, once, true); if (shown) preload(); }, true);
      });

      // ---- the call: three short, a pause, two long (Aurelia's letter of August 1971)
      var CALL = [[0, 0.5], [260, 0.5], [520, 0.5], [1180, 1.5], [1900, 1.9]];
      function call(v) {
        if (sound('call_glass', { volume: v == null ? 0.55 : v * 8 })) return 3000;
        CALL.forEach(function (n) { setTimeout(function () { sfx('bell', { f: 1760, v: v || 0.05, len: n[1] }); }, n[0]); });
        return 3000;
      }

      // ---- the iris: twelve brass leaves (the photograph assets/peaks/iris_blade.webp), each turning on its rivet as in a real
      // shutter, over a dark brass disc that closes what the leaves leave open; behind them, the first time, glass white with frost
      var LEAVES = 12, PHI_MAX = 58, PIVOT = [0.194, 0.570], REACH = 0.676;   // the rivet and the length of the leaf, as fractions of its picture
      var ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
      // the shutter at e (0 shut … 1 wide open): the leaves swing out and the hole in the disc follows their inner edge
      function pose(c, e) {
        var g = c._g; if (!g) return;
        var phi = e * PHI_MAX, hole = g.rp * Math.sin(phi * Math.PI / 180);
        c.style.setProperty('--ti-phi', phi.toFixed(2) + 'deg');
        c.style.setProperty('--ti-hole', (hole * 1.04 + g.rp * 0.08 * Math.min(1, e * 2.2)).toFixed(1) + 'px');
      }
      function build(win, first) {
        var c = document.createElement('div');
        c.className = 'tower-iris' + (first ? ' is-first' : ' is-quick');
        c.setAttribute('aria-hidden', 'true');
        var r = win.getBoundingClientRect(), w = r.width || 800, h = r.height || 600, rp = 0.6 * Math.sqrt(w * w + h * h), size = rp * 1.03 / REACH;
        var leaves = '';
        for (var i = 0; i < LEAVES; i++) {
          var th = i * 360 / LEAVES, x = w / 2 + rp * Math.cos(th * Math.PI / 180), y = h / 2 + rp * Math.sin(th * Math.PI / 180);
          leaves += '<i style="left:' + (x - PIVOT[0] * size).toFixed(1) + 'px;top:' + (y - PIVOT[1] * size).toFixed(1) + 'px;width:' + size.toFixed(1) + 'px;--a:' + (th + 180) + 'deg"></i>';
        }
        c.innerHTML = (first ? '<div class="ti-frost"></div>' : '') + '<div class="ti-blades"></div><div class="ti-leaves">' + leaves + '</div>';
        c._g = { rp: rp };
        pose(c, 0);
        return c;
      }
      function iris(modal) {
        var win = modal.id === 'peaks-map-canvas-wrap' ? modal : modal.querySelector('.chasm3d-window') || modal.firstElementChild;
        if (!win || reduced()) return;
        var old = win.querySelector('.tower-iris'); if (old) old.remove();
        var first = !seen[modal.id]; seen[modal.id] = true;
        var c = build(win, first);
        win.appendChild(c);
        shown = true; if (touched) preload();
        if (first) {
          setTimeout(function () { if (!sound('iris_open', { volume: 0.6 })) sfx('whoosh'); }, 700);
          setTimeout(function () { sound('frost_clear', { volume: 0.4 }); if (modal.id !== 'peaks-map-canvas-wrap') call(0.045); }, 1300);
        } else if (!sound('iris_open', { volume: 0.4, rate: 1.6 })) {
          sfx('paper');
        }
        // the leaves open by the clock, so a slow frame never leaves the shutter half shut
        var t0 = performance.now(), wait = first ? 750 : 100, dur = first ? 1500 : 800;
        (function step() {
          if (!c.parentNode) return;
          var k = (performance.now() - t0 - wait) / dur;
          pose(c, ease(Math.max(0, Math.min(1, k))));
          if (k < 1) requestAnimationFrame(step);
        })();
        setTimeout(function () { if (c.parentNode) c.remove(); }, first ? 3100 : 1100);
      }
      // for the probes: the shutter held at e over a window, never removed by itself
      function irisAt(modal, e, first) {
        var win = modal.id === 'peaks-map-canvas-wrap' ? modal : modal.querySelector('.chasm3d-window') || modal.firstElementChild;
        if (!win) return false;
        var old = win.querySelector('.tower-iris'); if (old) old.remove();
        var c = build(win, !!first); c.classList.add('is-held'); win.appendChild(c); pose(c, e);
        return true;
      }

      // ---- the dome call, on the reward of a room
      function domeCall(box, node) {
        var D = window.TowerDome;
        if (!D || box.querySelector('.tf-call')) return;
        var rooms = D.rooms.slice(0, 3), lit = rooms.map(function (r) { return r.node === node || done(r.flag); });
        var count = lit.filter(Boolean).length;
        var wrap = document.createElement('div');
        wrap.className = 'tf-call';
        wrap.innerHTML = '<span class="tf-gores">' + rooms.map(function (r, i) {
          return '<i class="' + (lit[i] ? 'is-lit' : '') + (r.node === node ? ' is-new' : '') + '"></i>';
        }).join('') + '</span><span class="tf-cap"><b></b><span></span></span>';
        wrap.querySelector('b').textContent = count === 3 ? 'The dome is lit again' : 'The dome takes its light';
        wrap.querySelector('.tf-cap span').textContent = count + ' of 3';
        var loot = box.querySelector('.rw-loot') || box.querySelector('.chasm3d-reward-card') || box;
        loot.insertBefore(wrap, loot.firstChild);
      }

      // ---- watching the rooms of the chapter
      function watch(modal) {
        var node = parseInt(modal.getAttribute('data-peak-node') || '0', 10);
        var open = modal.style.display && modal.style.display !== 'none';
        var check = function () {
          var now = !!(modal.style.display && modal.style.display !== 'none');
          if (now && !open) {   // under the loading card (hub/js/game-loader.js) the iris waits and opens as the card lifts
            if (window.EclipseLoader && window.EclipseLoader.holding()) window.EclipseLoader.after(function () { if (modal.style.display && modal.style.display !== 'none') iris(modal); });
            else iris(modal);
          }
          open = now;
          if (!now || !node || node > 51) return;
          var box = modal.querySelector('.chasm3d-reward');
          if (box && !box.hidden && !box.querySelector('.tf-call')) domeCall(box, node);
        };
        try {
          new MutationObserver(check).observe(modal, { attributes: true, attributeFilter: ['style'] });
          new MutationObserver(check).observe(modal, { childList: true, subtree: true });
        } catch (e) {}
      }
      function watchMap() {
        var wrap = document.getElementById('peaks-map-canvas-wrap'), html = document.documentElement;
        if (!wrap) return;
        var look = function (tries) {
          if (seen[wrap.id] || html.getAttribute('data-map-path') !== 'peaks') return;
          // the path may turn to the dome a frame before its map is shown: look again for a moment
          if (!wrap.offsetParent) { if ((tries || 0) < 30) requestAnimationFrame(function () { look((tries || 0) + 1); }); return; }
          iris(wrap);
        };
        try { new MutationObserver(function () { look(0); }).observe(html, { attributes: true, attributeFilter: ['data-map-path'] }); } catch (e) {}
        setTimeout(function () { look(0); }, 600);
      }
      function start() {
        Array.prototype.forEach.call(document.querySelectorAll('.is-peak-room'), function (m) { m.classList.add('is-peak-frame'); watch(m); });
        watchMap();
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

      return { sound: sound, sounds: SOUNDS, loaded: function (name) { return !!buffers['sfx/' + name]; }, installed: function () { return INSTALLED; }, iris: iris, irisAt: irisAt, call: call };
    })();
