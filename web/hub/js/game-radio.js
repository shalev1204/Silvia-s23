    // Hermes on the radio, inside the games (GAME_MASTER_GUIDE H-07 #5). While a station is open he speaks a short line
    // now and then, as if from the other end of the wire: when she arrives, after some of her misses, when he writes her
    // a note under the puzzle (hint-ladder.js announces 'eclipse-hint'), and once if she goes quiet for a long while.
    // He never gives anything away: the notes under the puzzle stay the only help. One line at a time, at the top of the
    // window, away from the subtitles; never over a film, a how-to, the satchel tray or a reward. A 📻 button in the
    // header lets her turn him off (order_radio_quiet) and on again. Story scenes (gates, Erg, dream, spyglass) are left out.
    (function () {
      'use strict';
      var QUIET = 'order_radio_quiet';
      var F = !!window.__radioFast;   // the smoke test does not wait a person's minutes
      var GAP_MS = F ? 400 : 18000, SHOW_MS = F ? 900 : 6500, OPEN_MS = F ? 200 : 2800, IDLE_MS = F ? 2500 : 80000;
      function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
      function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
      function quiet() { return get(QUIET) === 'true'; }

      // The station games, each with how Hermes greets it (he is there; she guides him)
      var STAGE = { 'modal-hall-of-mirrors': 1, 'modal-shadow-theatre': 1, 'modal-mirror-stage': 1, 'modal-kaleidoscope-lantern': 1, 'modal-fly-tower': 1, 'modal-automaton-orchestra': 1, 'modal-masks-gate': 1, 'modal-camera-obscura': 1, 'modal-whispering-gallery': 1 };
      var PEAKS = { 'modal-fourth-door': 1, 'modal-alignment': 1, 'modal-cold-dome': 1, 'modal-burnt-chart': 1 };   // Tower I, the return
      var OPEN = {
        'modal-cairn-one': ['I am at the foundations, Silvia. Three of them, and the stones are heavy. Tell me which one to lift.',
                            'Never a big stone on a small one. I will not argue with the river.'],
        'modal-whispering-chasm': ['The chasm is whispering again. Walk me through it, one step at a time.'],
        'modal-salt-playa': ['Salt as far as I can see, white as paper. My eyes ache. Be my eyes, Silvia.'],
        'modal-desert-lexicon': ['The ruins are full of words, old ones. Read them with me.'],
        'modal-oasis-clepsydra': ['The water clock is dry, and every vessel waits for its hour. I will pour where you tell me.'],
        'modal-oasis-visions': ['The oasis plays tricks in this heat. Tell me what is real.'],
        'modal-sun-monolith': ['The Monolith is casting its long shadow. Today the sun is our tool, Silvia.'],
        'modal-sandstone-labyrinth': ['It is dark in here, and every wall looks like the last one. Keep your head clear. I will keep my feet quiet.'],
        'modal-cairn-four': ['The pillars are humming. Listen with me: the canyon always answers.'],
        'modal-solstice-arch': ['The arch is cold at this hour. Whatever we do, we do it before the sun clears the rim.'],
        'modal-polybius-stele': ['Rows and columns of worn letters. I need your patient eyes, Silvia. Mine are tired.'],
        'modal-oracle-horizon': ['She is right here, Silvia. Speak gently. I will repeat every word you send.'],
        'modal-masks-gate': ['A wall of masks, and every one of them is looking at me. Let us take our time.'],
        'modal-camera-obscura': ['The room is dark, and the city hangs upside down on the wall. Tell me where to look.'],
        'modal-whispering-gallery': ['Every whisper here comes back from the far side of the room. Careful what we say.'],
        'modal-automaton-orchestra': ["Three players, and not one pin in their drum. Read me the old song, Silvia, and I will be your hands."],
        'modal-fly-tower': ["Ropes everywhere, Silvia, and knives somewhere above them. I have my hand on the wheel. Tell me when to stop.", "The curtain is lower than it was a minute ago. Steady. Steady is faster than quick."],
        'modal-kaleidoscope-lantern': ["We are thirty paces above the stage, Silvia, and the lantern is right in front of me. Guide my hands.", "Aurelia is watching the glass as if it might speak. Take your time."],
        'modal-mirror-stage': ["A real stage, Silvia. Boards, footlights, and a mirror taller than me in a gilt frame, broken into nine. Aurelia will not take her eyes off it.", "Eight pieces on the velvet, and I can feel every room we walked through in them. One at a time. The glowing gap first."],
        'modal-shadow-theatre': ["A little theatre, Silvia, and it smells of lamp oil and dust. I am your stagehand tonight. Tell me where things go.", "Aurelia has sat down on the first bench. She says she will just watch. She is not just watching."],
        'modal-hall-of-mirrors': ["A hall of glass, Silvia, and a Hermes in every pane. Tell me which one is me.", "Twenty paces, Aurelia says. I am counting every one of them out loud."],
        'modal-cold-dome': ["This is my house, Silvia, and I am ashamed of it tonight. Help me set one thing right.", "Seven mirrors, and I ground every one of them. Six still know their work."],
        'modal-burnt-chart': ["Tell me which star is which, Silvia. Aurelia will lay them.", "It is the lamp I used to draw by. Slide them gently."],
        'modal-alignment': ["Quietly, Silvia. He hears everything and answers nothing.", "The plumb line first. Then the bearings. I will not speak unless I must."],
        'modal-fourth-door': ["We are down, Silvia. A bronze door under the first arch, and Aurelia has her hand flat on it.", "Six rings and no keyhole. I have a feeling it is not waiting for me."]
      };
      var MISS = {
        desert: ['Not that one. No harm done. Again.',
                 'The desert forgives a wrong step if you take the next one slowly.',
                 'Breathe, Silvia. I am in no hurry, and the sand is not either.',
                 'Wrong, but now we know one more thing that is not the answer.',
                 'Close, I think. Try it another way.'],
        stage: ['Not that. The theatre is patient; it has waited fifty years.',
                'Every actor misses a line at the first rehearsal. Again.',
                'A miss. Nobody is watching but me, and I am on your side.',
                'Breathe. The mirror will still be here when you are ready.'],
        peaks: ["Not that way. This house has waited fifty-five years; it can wait for one more try.", "A miss. Light is patient, Silvia. It will go wherever you send it.", "Gently. A mirror gives back twice what you turn it, and twice what you hurry it.", "Look at what stands round it, Silvia, not at the thing itself."]
      };
      var IDLE = {
        desert: ['Still with me? Take your time. I am resting my feet.',
                 'No rush. I am sketching the place in the notebook while you think.'],
        stage: ['I am waiting in the wings for your cue. Take all the time you need.',
                'No rush. The theatre is quiet, and so am I.'],
        peaks: ["No rush. I am counting the rivets of my own dome, to see what they took.", "Aurelia is warming her hands at their brazier. She says it is the only good thing they left."]
      };
      var NOTE = {
        1: 'I wrote you a note under the puzzle. Read it when you want, not before.',
        2: 'Another note under the puzzle. It is the rule of the thing, the way I understand it.',
        3: 'One last note under the puzzle: the first step, done together. The rest is yours.'
      };

      // ---- state of the open game
      var cur = null;       // { modal, id, idleSaid, misses, lastAct }
      var last = 0, hideT = 0, idleT = 0, openT = 0, waitT = 0;
      var said = {};        // the greeting is said once per station per visit to the page
      var nth = 0;
      function pick(list) { nth++; return list[nth % list.length]; }
      // rooms where Hermes keeps quiet after his greeting (S31: the masked man hears everything): no idle or miss lines
      var HUSHED = { 'modal-alignment': 1 };
      function path(id) { return PEAKS[id] ? 'peaks' : STAGE[id] ? 'stage' : 'desert'; }
      function shown(el) { return !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'; }

      // something else has the screen: a film, a how-to, the satchel tray, a reward, or the game's own film shot
      function busy(modal) {
        var cine = document.getElementById('cinematic-layer');
        if (cine && !cine.hidden) return true;
        if (window.RelicUse && window.RelicUse.isOpen()) return true;
        if (modal.querySelector('.chasm3d-stage.is-cine')) return true;
        if (shown(document.getElementById('modal-item-acquired'))) return true;
        var blockers = modal.querySelectorAll('.chasm3d-howto:not([hidden]), [role="region"][id$="-howto"]:not([hidden]), [id$="-victory"]:not([hidden]), .chasm3d-reward.is-on');
        for (var i = 0; i < blockers.length; i++) if (shown(blockers[i])) return true;
        return false;
      }

      // ---- the line on screen
      function strip(modal) {
        // over the 3D scene when there is one (centred on what she watches, clear of the side panel), else under the header
        var stage = modal.querySelector('.chasm3d-stage'), win = stage || modal.firstElementChild;
        if (!win) return null;
        var s = win.querySelector(':scope > .game-radio');
        if (!s) {
          s = document.createElement('div');
          s.className = 'game-radio';
          s.setAttribute('role', 'status');
          s.setAttribute('aria-live', 'polite');
          s.innerHTML = '<span class="gr-ico" aria-hidden="true">📻</span><span class="gr-who">Hermes</span><span class="gr-text"></span>';
          win.appendChild(s);
        }
        var head = stage ? null : win.querySelector('[class*="header-bar"]');
        s.style.top = (stage ? 12 : (head ? head.offsetHeight : 56) + 10) + 'px';
        return s;
      }
      function say(text, force) {
        if (!cur || !text || quiet()) return false;
        var now = Date.now();
        if (!force && now - last < GAP_MS) return false;
        if (busy(cur.modal)) return false;
        // a subtitle is on: a line that must be said waits for it, any other is let go
        if (shown(cur.modal.querySelector('.chasm3d-subtitle.is-on')) || shown(cur.modal.querySelector('.calm-toast.is-on'))) {   // or a notice of the game (calm-panel.js)
          if (force) { clearTimeout(waitT); waitT = setTimeout(function () { say(text, true); }, 2500); }
          return false;
        }
        var s = strip(cur.modal);
        if (!s) return false;
        s.querySelector('.gr-text').textContent = text;
        s.classList.remove('is-on'); void s.offsetWidth; s.classList.add('is-on');
        last = now;
        var fx = window.sfx;
        try { if (fx && fx.playTelegraphArrival) fx.playTelegraphArrival(); } catch (e) {}
        clearTimeout(hideT);
        hideT = setTimeout(function () { s.classList.remove('is-on'); }, onFor(text));
        window.__radioLines = (window.__radioLines || []).concat(text).slice(-20);   // for the smoke test
        return true;
      }
      function onFor(text) { return SHOW_MS + (F ? 0 : Math.min(4000, text.length * 25)); }
      function hush() {
        clearTimeout(hideT); clearTimeout(idleT); clearTimeout(openT); clearTimeout(waitT);
        if (cur) { var s = cur.modal.querySelector('.game-radio'); if (s) s.classList.remove('is-on'); }
      }

      // ---- what makes him speak
      function greet(tries) {
        if (!cur || said[cur.id]) return;
        if (busy(cur.modal) && tries < 12) { openT = setTimeout(function () { greet(tries + 1); }, 2000); return; }
        var lines = OPEN[cur.id] || [];
        if (say(lines[0], true)) {
          said[cur.id] = true;
          if (lines[1]) openT = setTimeout(function () { if (cur) say(lines[1], true); }, onFor(lines[0]) + (F ? 200 : 1500));
        }
      }
      function armIdle() {
        clearTimeout(idleT);
        if (!cur || cur.idleSaid || HUSHED[cur.id]) return;
        // counted from her last touch or his last line, whichever came later
        var since = function () { return Math.max(last, cur ? cur.lastAct : 0); };
        idleT = setTimeout(function () {
          if (!cur || cur.idleSaid || document.visibilityState === 'hidden') return;
          if (Date.now() - since() < IDLE_MS - 50) { armIdle(); return; }
          if (say(pick(IDLE[path(cur.id)]))) cur.idleSaid = true; else armIdle();
        }, Math.max(200, since() + IDLE_MS - Date.now()));
      }
      function onAct() { if (cur) { cur.lastAct = Date.now(); armIdle(); } }
      window.addEventListener('eclipse-hint', function (e) {
        var d = e.detail || {};
        if (!cur) return;
        if (d.kind === 'level' && NOTE[d.n]) { clearTimeout(openT); say(NOTE[d.n], true); return; }
        if (d.kind === 'fail' && !HUSHED[cur.id]) {
          cur.misses++;
          // the first miss, the third, the fifth: not every one (a radio that talks at each slip is a nag)
          if (cur.misses === 1 || cur.misses === 3 || cur.misses === 5) say(pick(MISS[path(cur.id)]));
        }
      });

      // ---- the games open and close
      function opened(modal) {
        if (cur && cur.modal === modal) return;
        hush();
        cur = { modal: modal, id: modal.id, idleSaid: false, misses: 0, lastAct: Date.now() };
        // in the Cold Dome the ghost hand shows the first touch: his greeting waits until it has gone
        openT = setTimeout(function () { greet(0); }, OPEN_MS + (!F && modal.id === 'modal-cold-dome' ? 7000 : 0));
        armIdle();
      }
      function closed(modal) {
        if (!cur || cur.modal !== modal) return;
        hush();
        cur = null;
      }
      function isOpen(modal) { return getComputedStyle(modal).display !== 'none'; }

      // the 📻 switch in the header, next to the ✕ (inside the 3D tools when the game has them)
      function paintToggle(b) {
        var off = quiet();
        b.setAttribute('aria-pressed', off ? 'false' : 'true');
        b.setAttribute('aria-label', off ? 'Let Hermes speak on the radio' : 'Turn Hermes’s radio off');
        b.title = off ? 'Hermes’s radio: off' : 'Hermes’s radio: on';
        b.classList.toggle('is-off', off);
      }
      function toggles() { return document.querySelectorAll('.gr-toggle'); }
      function addToggle(modal) {
        var head = modal.querySelector('[class*="header-bar"]');
        var close = head && head.querySelector('[class*="close-btn"]');
        if (!head || !close || head.querySelector('.gr-toggle')) return;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'gf-btn gr-toggle';
        b.textContent = '📻';
        b.addEventListener('click', function () {
          set(QUIET, quiet() ? 'false' : 'true');
          [].forEach.call(toggles(), paintToggle);
          if (quiet()) hush();
          else if (cur) { last = 0; say('I am back on the wire, Silvia.', true); }
        });
        var tools = head.querySelector('.gf-tools');
        if (tools) tools.insertBefore(b, tools.firstChild);
        else head.insertBefore(b, close);
        paintToggle(b);
      }

      function init() {
        Object.keys(OPEN).forEach(function (id) {
          var modal = document.getElementById(id);
          if (!modal) return;
          addToggle(modal);
          new MutationObserver(function () { if (isOpen(modal)) opened(modal); else closed(modal); })
            .observe(modal, { attributes: true, attributeFilter: ['style'] });
          ['pointerdown', 'keydown', 'wheel'].forEach(function (ev) { modal.addEventListener(ev, onAct, { passive: true }); });
          if (isOpen(modal)) opened(modal);
        });
        document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') armIdle(); });
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
      else init();

      window.GameRadio = { say: function (t) { return say(t, true); }, quiet: quiet, hush: hush };
    })();
