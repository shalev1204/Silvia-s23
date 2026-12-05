    // The Stage Path's own frame (GAME_MASTER_GUIDE A-61): what makes a room of Tower III feel like a night in a
    // playhouse and not like a station of the desert. One module for the nine rooms, and it never blocks a click:
    //   · the curtain: three knocks, the footlights catch one by one, and the velvet parts on the room (the first
    //     time in a visit; afterwards it only parts, quickly). Never with reduced motion.
    //   · the motif: a music box plays the tune of the tower, one note longer for every fragment she holds.
    //   · the mirror call: on the reward of a room, the mirror of Tower III in small, and the piece she has just
    //     won falls into its place ("Fragment VI takes its place · 6 of 9").
    // It watches the nine modals from outside (style, hidden), so no room has to know about it.
    // Styles: hub/css/stage-frame.css. Sounds: EclipseAmbience.sfx (synth) until the recorded ones arrive.
    window.StageFrame = (function () {
      'use strict';
      // the rooms in the order of their fragments, I … IX
      var ROOMS = ['modal-masks-gate', 'modal-camera-obscura', 'modal-whispering-gallery', 'modal-automaton-orchestra', 'modal-fly-tower',
        'modal-shadow-theatre', 'modal-hall-of-mirrors', 'modal-kaleidoscope-lantern', 'modal-mirror-stage'];
      var ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
      var NOTES = { C: 261.63, D: 293.66, E: 329.63, F: 349.23, G: 392.0, A: 440.0 };
      var MOTIF = ['F', 'A', 'C', 'A', 'D', 'E'];
      var SVG = 'http://www.w3.org/2000/svg';
      var seen = {};   // rooms whose curtain has risen in this visit to the Hub

      function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
      function reduced() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
      function sfx(kind, o) { try { return !!(window.EclipseAmbience && window.EclipseAmbience.sfx && window.EclipseAmbience.sfx(kind, o)); } catch (e) { return false; } }
      function stations() { return window.StageMirror && window.StageMirror.stations ? window.StageMirror.stations : []; }
      function owned() { return stations().map(function (s) { return ls(s.flag) === 'true'; }); }

      // ---- recorded sounds (assets/audio/stage/sfx/<name>.mp3, put there by scratch/utils/stage_assets_install.py)
      // sound(name, { volume, rate, delay }) plays one and returns true; it returns false while the file is not loaded, when the
      // browser has not been touched yet, or when the Hub is muted, so a caller writes  sound('x') || <its synth cue>.
      var AUDIO = './assets/audio/stage/', actx = null, bus = null, buffers = {}, asked = {}, touched = false;
      var SOUNDS = ['three_knocks', 'curtain_rise', 'curtain_fall', 'footlights_on', 'interval_bell', 'candle_snuff', 'fragment_set', 'applause_ghost',
        'quill_scratch', 'mirror_turn', 'wire_tick_soft', 'rope_creak', 'pulley_run', 'counterweight_thud', 'rope_cut', 'boards_step_1', 'boards_step_2',
        'boards_step_3', 'glass_bump', 'clockwork_wind', 'clockwork_run', 'pin_click', 'linen_roll', 'lamp_light', 'brass_figure_set', 'prompter_bell',
        'prism_turn', 'prism_chime', 'lens_slide', 'whisper_pass', 'mask_turn', 'door_open_stage']
        .concat(['C', 'D', 'E', 'F', 'G', 'A'].reduce(function (all, n) { return all.concat(['musicbox_' + n + '4', 'lute_' + n + '4', 'bell_' + n + '5']); }, []));
      var TUNED_EXACT = /^(musicbox_|lute_|bell_|prism_chime)/;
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
        if (buffers[key] || asked[key] || !audio()) return;
        asked[key] = true;
        fetch(AUDIO + key + '.mp3').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })
          .then(function (b) { return new Promise(function (ok, no) { actx.decodeAudioData(b, ok, no); }); })
          .then(function (buf) { buffers[key] = buf; }).catch(function () { asked[key] = false; });
      }
      var PRIORITY_SOUNDS = ['three_knocks', 'footlights_on', 'curtain_rise', 'curtain_fall', 'fragment_set'];
      var preloadStarted = false;
      function preload() {
        if (preloadStarted || !audio()) return;
        preloadStarted = true;
        var ordered = PRIORITY_SOUNDS.concat(SOUNDS.filter(function (n) { return PRIORITY_SOUNDS.indexOf(n) < 0; }));
        var idx = 0;
        (function step() {
          for (var k = 0; k < 2 && idx < ordered.length; k++) load('sfx/' + ordered[idx++]);
          if (idx < ordered.length) setTimeout(step, 85);
        })();
      }
      function sound(name, o) {
        o = o || {};
        var c = audio(), buf = buffers['sfx/' + name];
        if (!c || muted() || SOUNDS.indexOf(name) < 0) return false;   // only the sounds that exist are ever asked of the server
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
          src.buffer = buf; src.playbackRate.value = o.rate || 1;
          g.gain.value = o.volume == null ? 0.8 : o.volume;
          src.connect(g); g.connect(bus || c.destination); src.start(c.currentTime + (o.delay || 0));
        } catch (e) { return false; }
        return true;
      }
      ['pointerdown', 'keydown'].forEach(function (ev) {
        window.addEventListener(ev, function once() { touched = true; window.removeEventListener(ev, once, true); if (stageShown) preload(); }, true);
      });
      var stageShown = false;
      function onStage() { stageShown = true; if (touched) preload(); }

      // ---- the music box
      function note(letter, v) {
        var l = String(letter || '').toUpperCase(), f = NOTES[l];
        if (f && !sound('musicbox_' + l + '4', { volume: Math.min(1, (v || 0.07) * 9) })) sfx('bell', { f: f * 2, v: v || 0.07, len: 1.6 });
        return !!f;
      }
      function play(letters, gap, v) {
        (letters || []).forEach(function (l, i) { setTimeout(function () { note(l, v); }, i * (gap || 340)); });
        return (letters || []).length * (gap || 340);
      }
      // the tune of the tower grows with the mirror: one note for each fragment, and whole from the fifth on
      function motif() { return MOTIF.slice(0, Math.max(1, Math.min(MOTIF.length, owned().filter(Boolean).length + 1))); }

      // ---- the curtain
      function curtain(modal) {
        var win = modal.id === 'stage-map-canvas-wrap' ? modal : modal.querySelector('.chasm3d-window') || modal.firstElementChild;
        if (!win || reduced()) return;
        var old = win.querySelector('.stage-curtain'); if (old) old.remove();
        var first = !seen[modal.id]; seen[modal.id] = true;
        var leftPos = [11, 33, 55, 77, 98.8];
        var rightPos = [23, 45, 67, 89];
        var hemHtml = function (xs, offset, claspLast) {
          return '<div class="sc-hem"><div class="sc-foot">' + xs.map(function (x, k) {
            var cls = claspLast && k === xs.length - 1 ? ' class="sc-clasp"' : '';
            return '<i' + cls + ' style="--i:' + (offset + k) + ';--x:' + x + '%"></i>';
          }).join('') + '</div><div class="sc-fringe"></div></div>';
        };
        var c = document.createElement('div');
        c.className = 'stage-curtain' + (first ? ' is-first' : ' is-quick');
        c.setAttribute('aria-hidden', 'true');
        c.innerHTML =
          '<div class="sc-half sc-left">' + hemHtml(leftPos, 0, true) + '</div>' +
          '<div class="sc-half sc-right">' + hemHtml(rightPos, 5, false) + '</div>' +
          '<div class="sc-valance"></div>';
        win.appendChild(c);
        onStage();
        if (first) {
          if (!sound('three_knocks', { volume: 0.7 })) [0, 380, 760].forEach(function (d) { setTimeout(function () { sfx('thud'); }, d); });
          sound('footlights_on', { volume: 0.45, delay: 0.15 });
          setTimeout(function () { if (!sound('curtain_rise', { volume: 0.6 })) sfx('whoosh'); play(motif(), 300, 0.05); }, 1050);
        } else if (!sound('curtain_rise', { volume: 0.4, rate: 1.7 })) {
          sfx('paper');
        }
        setTimeout(function () { if (c.parentNode) c.remove(); }, first ? 3100 : 1200);
      }

      // ---- the mirror call
      function el(tag, attrs, parent) {
        var e = document.createElementNS(SVG, tag), k;
        for (k in attrs || {}) e.setAttribute(k, attrs[k]);
        if (parent) parent.appendChild(e);
        return e;
      }
      function pathOf(points, close) {
        return points.map(function (p, i) { return (i ? 'L' : 'M') + p[0] + ' ' + p[1]; }).join(' ') + (close ? ' Z' : '');
      }
      function mirrorCall(box, idx) {
        var D = window.STAGE_MIRROR;
        if (!D || !D.shards || box.querySelector('.sf-mirror')) return;
        var have = owned(); have[idx] = true;
        var count = have.filter(Boolean).length;
        var wrap = document.createElement('div');
        wrap.className = 'sf-mirror';
        var svg = el('svg', { viewBox: '56 76 488 688', role: 'img', 'aria-label': 'The mirror of Tower III: ' + count + ' of 9 fragments set' }, null);
        var defs = el('defs', null, svg), uid = 'sfm' + idx + '-';
        var warm = el('radialGradient', { id: uid + 'warm', cx: '50%', cy: '62%', r: '70%' }, defs);
        [['0', '#5a3320'], ['0.55', '#2e1636'], ['1', '#150b20']].forEach(function (s) { el('stop', { offset: s[0], 'stop-color': s[1] }, warm); });
        D.shards.forEach(function (sh, i) {
          var g = el('g', { class: 'sf-shard' + (have[i] ? ' is-set' : ' is-missing') + (i === idx ? ' is-new' : '') }, svg);
          var d = pathOf(sh.points, true);
          if (have[i]) {
            el('path', { d: d }, el('clipPath', { id: uid + i }, defs));
            el('path', { d: d, fill: 'url(#' + uid + 'warm)' }, g);
            var at = window.StageMirror && window.StageMirror.photo ? window.StageMirror.photo(i, count === 9) : null;
            if (at) {   // the photograph of the Living Mirror: each fragment its own glimpse, and the whole house at nine
              el('image', { href: at.href, x: at.x.toFixed(1), y: at.y.toFixed(1), width: at.width.toFixed(1), height: at.height.toFixed(1), preserveAspectRatio: 'none', 'clip-path': 'url(#' + uid + i + ')' }, g);
            } else {
              var lines = el('g', { 'clip-path': 'url(#' + uid + i + ')', fill: 'none', stroke: '#f6e3b0', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.9 }, g);
              (D.facade || []).forEach(function (pl) { el('path', { d: pathOf(pl, false) }, lines); });
            }
            if (i === idx) el('path', { class: 'sf-sheen', d: d }, g);
          } else {
            el('path', { d: d, fill: 'rgba(8, 5, 16, 0.72)' }, g);
            el('text', { x: sh.center[0], y: sh.center[1] + 9, 'text-anchor': 'middle', class: 'sf-roman' }, g).textContent = sh.roman;
          }
          el('path', { class: 'sf-edge', d: d, fill: 'none' }, g);
        });
        wrap.appendChild(svg);
        var cap = document.createElement('div');
        cap.className = 'sf-mirror-cap';
        cap.innerHTML = '<b></b><span></span>';
        cap.firstChild.textContent = count === 9 ? 'The mirror is whole' : 'Fragment ' + ROMAN[idx] + ' takes its place';
        cap.lastChild.textContent = count + ' of 9';
        wrap.appendChild(cap);
        var loot = box.querySelector('.rw-loot') || box.querySelector('.chasm3d-reward-card') || box;
        loot.insertBefore(wrap, loot.firstChild);
        box.classList.add('sf-stage-call');
        // the ninth piece: the score of the tower closes over the room's own music
        if (count === 9 && idx === 8 && window.EclipseAmbience && window.EclipseAmbience.sting) setTimeout(function () { if (document.contains(wrap) && !box.hidden) window.EclipseAmbience.sting('mirror_whole'); }, 2400);
        if (!reduced()) setTimeout(function () {
          if (!document.contains(wrap) || box.hidden) return;
          if (!sound('fragment_set', { volume: 0.75 })) { sfx('tick', { f: 2600, v: 0.08 }); sfx('bell', { f: 1396.9, v: 0.07, len: 2.2 }); }
        }, 2350);
      }

      // ---- watching the nine rooms
      function watch(modal, idx) {
        var open = modal.style.display && modal.style.display !== 'none';
        var check = function () {
          var now = !!(modal.style.display && modal.style.display !== 'none');
          if (now && !open) {   // under the loading card (hub/js/game-loader.js) the curtain waits and parts as the card lifts
            if (window.EclipseLoader && window.EclipseLoader.holding()) window.EclipseLoader.after(function () { if (modal.style.display && modal.style.display !== 'none') curtain(modal); });
            else curtain(modal);
          }
          if (now !== open) inRoom();
          open = now;
          if (!now) return;
          var box = modal.querySelector('.chasm3d-reward');
          if (box && !box.hidden && !box.querySelector('.sf-mirror')) mirrorCall(box, idx);
        };
        // the modal's own style says open or shut; a reward redraws its card each time it shows, which is a change of children
        // (the styles inside a room change every frame, so they are not watched)
        try {
          new MutationObserver(check).observe(modal, { attributes: true, attributeFilter: ['style'] });
          new MutationObserver(check).observe(modal, { childList: true, subtree: true });
        } catch (e) {}
      }
      // while a room of Tower III is open, the screens it shares with the rest of the Hub (the satchel's tray, the card of a new
      // relic, the satchel itself) dress in the Stage's crimson and silver too (hub/css/stage-theme.css, html.in-stage-room)
      function inRoom() {
        var any = ROOMS.some(function (id) { var m = document.getElementById(id); return !!(m && m.style.display && m.style.display !== 'none'); });
        document.documentElement.classList.toggle('in-stage-room', any);
      }
      // the map of the Stage Path opens the same way, once in a visit: the curtain parts on the mirror of Tower III
      function watchMap() {
        var wrap = document.getElementById('stage-map-canvas-wrap'), html = document.documentElement;
        if (!wrap) return;
        var look = function () {
          if (seen[wrap.id] || html.getAttribute('data-map-path') !== 'stage' || !wrap.offsetParent) return;
          curtain(wrap);
        };
        try { new MutationObserver(look).observe(html, { attributes: true, attributeFilter: ['data-map-path'] }); } catch (e) {}
        setTimeout(look, 600);
      }
      function start() {
        ROOMS.forEach(function (id, i) { var m = document.getElementById(id); if (m) { m.classList.add('is-stage-frame'); watch(m, i); } });
        watchMap();
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

      return { rooms: ROOMS, inRoom: inRoom, preload: preload, note: note, play: play, motif: motif, curtain: curtain, sound: sound, sounds: SOUNDS, loaded: function (name) { return !!buffers['sfx/' + name]; } };
    })();
