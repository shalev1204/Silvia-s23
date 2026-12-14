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

      // ---- Tower I HUD (matches approved Stage Path layout in Midnight Lapis & Cold Brass)
      // the Page chip: a small engraved sheet with a turned corner (it opens the printed page, hub/js/page-viewer.js)
      var SVG_BOOK = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2.5h8.6L19 6.9v14.6H6z"/><path d="M14.6 2.5v4.4H19"/><path d="M8.7 10.4h7.6M8.7 13.4h7.6M8.7 16.4h4.8"/><path d="M15.3 19.4l1.6-1.6M17.2 19.4l1-1" stroke-width="1"/></svg>';
      var SVG_BAG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 8V6.5a4 4 0 0 1 8 0V8"/><path d="M5.5 8h13l1 12h-15z"/><path d="M9 13h6"/></svg>';
      var SVG_GUIDE = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M9.5 9.2a2.7 2.7 0 0 1 5.1.8c0 1.8-2.6 2.2-2.6 3.8"/><circle cx="12" cy="17.2" r="0.6" fill="currentColor"/></svg>';
      var BADGE = { 49: 'ST. 29', 50: 'ST. 30', 51: 'ST. 31', 52: 'VAULT' };

      function enhanceTowerHud(modal, node) {
        var head = modal.querySelector('.chasm-header-bar');
        var panel = modal.querySelector('.chasm3d-panel');
        if (!head || !panel) return;

        // 1) Observatory badge replacing emoji icon
        var headIcon = head.querySelector('.chasm-header-icon');
        if (headIcon && !headIcon.dataset.tfActDone && BADGE[node]) {
          headIcon.dataset.tfActDone = '1';
          headIcon.classList.add('tf-act-emblem');
          headIcon.innerHTML = '<span class="tf-act-num">' + BADGE[node] + '</span><span class="tf-act-sub">TOWER I</span>';
        }

        // 2) Uniform 36px A3 top toolbar inside .gf-tools
        var tools = head.querySelector('.gf-tools');
        var bubble = panel.querySelector('.calm-bubble');
        var bookOrig = (bubble && bubble.querySelector('.calm-book')) || panel.querySelector('#btn-colddome-page, .colddome-page-btn, .journal-ref-pill');
        var howtoOrig = panel.querySelector('.chasm3d-help');
        if (tools && !tools.dataset.tfToolbarDone) {
          tools.dataset.tfToolbarDone = '1';
          var bag = tools.querySelector('.gf-satchel');
          if (bag) bag.innerHTML = SVG_BAG + '<span>Satchel</span>';

          var pageBtn = document.createElement('button');
          pageBtn.type = 'button';
          pageBtn.className = 'tf-tool-chip tf-page-btn';
          pageBtn.innerHTML = SVG_BOOK + '<span>Page</span>';
          pageBtn.title = (bookOrig && bookOrig.title) || 'See printed journal page';
          pageBtn.setAttribute('aria-label', (bookOrig && bookOrig.getAttribute('aria-label')) || 'See printed journal page');
          if (!bookOrig) pageBtn.hidden = true;
          // it shows only while the room shows its own page button (a Tower I page appears once its picture is in the Hub)
          var pageRow = panel.querySelector('.station-page-pill, #colddome-page-row');
          var syncPage = function () { pageBtn.hidden = !bookOrig || !!(pageRow && pageRow.hidden); };
          syncPage();
          if (pageRow) { try { new MutationObserver(syncPage).observe(pageRow, { attributes: true, attributeFilter: ['hidden'] }); } catch (e) {} }
          pageBtn.addEventListener('click', function () {
            var b = panel.querySelector('.calm-book') || panel.querySelector('#btn-colddome-page, .colddome-page-btn, .journal-ref-pill');
            if (b) b.click();
          });

          var guideBtn = document.createElement('button');
          guideBtn.type = 'button';
          guideBtn.className = 'tf-tool-chip tf-guide-btn';
          guideBtn.innerHTML = SVG_GUIDE + '<span>Guide</span>';
          guideBtn.title = 'How to play';
          guideBtn.setAttribute('aria-label', 'How to play: what everything on the screen means');
          if (!howtoOrig) guideBtn.hidden = true;
          guideBtn.addEventListener('click', function () {
            var h = panel.querySelector('.chasm3d-help');
            if (h) h.click();
          });

          tools.appendChild(pageBtn);
          tools.appendChild(guideBtn);
          ['tf-sep-1', 'tf-sep-2', 'tf-sep-3'].forEach(function (cls) {
            var sep = document.createElement('span');
            sep.className = 'tf-tb-sep ' + cls;
            sep.setAttribute('aria-hidden', 'true');
            tools.appendChild(sep);
          });
        }

        // 3) Side panel structure & observers (idempotent once CalmPanel has initialized)
        if (!panel.classList.contains('calm-panel') || panel.dataset.tfHudDone) return;
        panel.dataset.tfHudDone = '1';

        // Tabs: SCENE / NOTES <count>
        var tabs = panel.querySelector('.calm-tabs');
        var tNow = tabs && tabs.children[0], tNotes = tabs && tabs.children[1];
        if (tNow) tNow.textContent = 'SCENE';
        var notesBadge = null;
        if (tNotes) {
          tNotes.innerHTML = 'NOTES <span class="tf-notes-badge" hidden>0</span>';
          notesBadge = tNotes.querySelector('.tf-notes-badge');
        }
        var logList = panel.querySelector('.calm-log');
        function syncNotesBadge() {
          if (!notesBadge || !logList) return;
          var n = logList.children.length;
          var want = String(n);
          if (notesBadge.textContent !== want) notesBadge.textContent = want;
          notesBadge.hidden = n === 0;
        }
        syncNotesBadge();
        if (logList) {
          try { new MutationObserver(syncNotesBadge).observe(logList, { childList: true }); } catch (e) {}
        }

        // Borderless Hermes whisper label
        var voiceLabel = bubble && bubble.querySelector('.chasm3d-voice-label');
        if (voiceLabel) voiceLabel.innerHTML = '<span class="tf-wire-dot" aria-hidden="true"></span>HERMES · FIELD WIRE';

        // Replace emojis inside step head icons
        Array.prototype.forEach.call(panel.querySelectorAll('.calm-head-icon'), function (ico) {
          var t = ico.textContent || '';
          if (/🔭/.test(t)) ico.textContent = '◎';
          else if (/✊/.test(t)) ico.textContent = '◈';
        });

        // Keep S29's custom page-row in NOTES tab alongside other stations
        var cdPageRow = panel.querySelector('#colddome-page-row');
        var notesHead = panel.querySelector('.calm-notes-head');
        if (cdPageRow && notesHead) notesHead.appendChild(cdPageRow);

        // Ornamental divider & connected stepper (hidden on single-part rooms)
        var nowPane = panel.querySelector('.calm-now');
        if (nowPane && bubble) {
          var ornTop = document.createElement('div');
          ornTop.className = 'tf-orn-rule tf-orn-top';
          ornTop.setAttribute('aria-hidden', 'true');
          ornTop.innerHTML = '<span>✦</span>';
          if (bubble.nextSibling) nowPane.insertBefore(ornTop, bubble.nextSibling);
          else nowPane.appendChild(ornTop);
        }

        var track = nowPane && nowPane.querySelector('.calm-track');
        if (track) {
          var chips = Array.prototype.slice.call(track.querySelectorAll('.calm-chip'));
          if (chips.length <= 1) {
            track.classList.add('tf-track-single');
          } else {
            track.classList.add('tf-stepper');
            var rails = [];
            chips.forEach(function (ch, cIdx) {
              if (cIdx > 0) {
                var rail = document.createElement('span');
                rail.className = 'tf-step-rail';
                rail.setAttribute('aria-hidden', 'true');
                track.insertBefore(rail, ch);
                rails.push({ prev: chips[cIdx - 1], rail: rail });
              }
            });
            var syncRails = function () {
              rails.forEach(function (r) {
                var lit = r.prev.classList.contains('is-done');
                if (r.rail.classList.contains('is-lit') !== lit) r.rail.classList.toggle('is-lit', lit);
              });
            };
            syncRails();
            try { new MutationObserver(syncRails).observe(track, { subtree: true, attributes: true, attributeFilter: ['class'] }); } catch (e) {}
          }
        }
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
          if (!now) return;
          enhanceTowerHud(modal, node);
          if (!node || node > 51) return;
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
        setTimeout(function () {
          Array.prototype.forEach.call(document.querySelectorAll('.is-peak-room'), function (m) {
            enhanceTowerHud(m, parseInt(m.getAttribute('data-peak-node') || '0', 10));
          });
        }, 0);
        watchMap();
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

      return { sound: sound, sounds: SOUNDS, loaded: function (name) { return !!buffers['sfx/' + name]; }, installed: function () { return INSTALLED; }, iris: iris, irisAt: irisAt, call: call };
    })();
