    // «Previously on…» (docs/IDEAS_BACKLOG.md #1). Once each time Silvia opens the Hub and the gate lets her in,
    // a series narrator tells her where the story stands: the last thing that happened, where Hermes is now,
    // and what to do next. The same card returns if she has been away for 12 hours or more.
    // The same recap stays in Ask Hermes ("Previously on The Eclipse Order…"), always up to date.
    // "Last time" comes from the last game she solved; "now" and "next" are read from the Field Wire's own waypoint
    // (or, when the wire is waiting for her, from the wire itself), so the recap never disagrees with the chat.
    // State: order_last_seen_at (travels with the cloud save, so time away counts across devices).
    window.EclipsePreviously = (function () {
      'use strict';
      var KEY = 'order_last_seen_at';
      var SESSION_KEY = 'eclipse_previously_shown';
      var AWAY_MS = 12 * 3600 * 1000;
      var STAMP_EVERY_MS = 5 * 60 * 1000;
      var SHOW_DELAY_MS = 1200;

      // One line per solved game, in the narrator's voice. Never an answer, never the WHERE.
      var LAST = {
        start: 'A storm of red sand buried the raiders’ tracks, and Hermes rode it out under a rock shelf by Watchtower VI, with a copper wire to Silvia his only light.',
        cairn1: 'At dawn, by the dry wash, Silvia guided Hermes stone by stone through Cairn I, and the Wash River seal went into his satchel.',
        chasm: 'Silvia walked Hermes through the Whispering Chasm, fork by fork, and he found the six relics: M, I, R, A, G, E.',
        playa: 'Silvia found Hermes a safe road across the Salt Playa, slab by slab, around the sinkholes. CRYSTAL opened the post of the Order, and at noon, in the Sump, Hermes was her eyes until he reached a marker with a little brass balance.',
        lexicon: 'At Camp VII, under the torch of the raiders’ rearguard, Silvia read the nomad steles and locked the Al-Qibla bearing: the true road to Tower II. Hermes fled through the old walls and read the raiders’ name on their hearth: the BC Ashes.',
        clepsydra: 'At the Four Wells of Camp VIII the heat showed Hermes four basins that were never there. Silvia kept his head clear with the page in her journal, and under a carved falcon he found a real spring and filled the water skins.',
        gates: 'At the gates of Tower II the Servant took the first seal and pointed north-north-east: four seals still sleep in stone, and Hermes set out across the Great Erg.',
        s14: 'At the Sun Monolith, Silvia woke Cairn II and its seal came out of the niche. On the rim, Hermes found a smear of cobalt blue, ground the way Aurelia ground her lapis.',
        s15: 'In the Sandstone Labyrinth, Silvia slipped Hermes past the raiders’ torches to the Seal of Cairn III. On the way out he saw a star in gold leaf, painted over blue.',
        s16: 'Between the singing pillars of Cairn IV, the song gave up the fourth seal and a river pebble painted with a gold star. At dawn the raiders split: a few men on Hermes’s tracks, the wagons back north-east.',
        s17: 'Under the Arch of the Solstice, Silvia woke Cairn V, and its seal was sewn into Hermes’s coat with the others. Over Tower II, the smoke was still rising.',
        s18: 'In the burning atrium of Tower II, Silvia read the stele and led Hermes through the fire to the well. The Servant was alive, and the Oracle’s charts were safe.',
        s19: 'Behind the door of the inner stair, the Oracle turned out to be Aurelia, alive since 1971. And her disc gave Silvia the first truth: the WHEN.',
        s20: 'The Gate of a Thousand Masks opened for Hermes and Aurelia. Inside: Fragment I of the Mirror Speaker’s mirror, and a note sealed with ash.',
        s21: 'In the dark room under Tower III, Silvia held the page “The Camera Obscura” against the city on the wall and found where the Ashes had lit their fire. The second piece of the mirror was in the chimney of the narrow house.',
        s22: 'In the Whispering Gallery, Silvia found where the pins of the ellipse had stood and heard the Ashes say: she will come. She played the niche its tune backwards, the way a mirror would, and the third piece of the mirror was hers.',
        s23: 'In the music room above the gallery, Silvia put the old pins back in their rust rings, heard the song the drum remembered, and played it from the last note to the first. The door opened, and a drawer in the drum gave up the fourth piece of the mirror and a second note sealed with ash.',
        s24: 'Under the fly tower of Tower III, Silvia settled the plumb-bob on its mark while Pope-E’s Ashes cut the lines above, and weighed the west cradle against the iron curtain. It rose, and the fifth piece of the mirror lay in the sill beneath it.',
        s27: 'High under the dome of Tower III, Silvia rocked Aurelia’s old iron pin free in time with the lantern’s drum, hung the counterweights where the page “The Kaleidoscope Lantern” draws them, and turned the amber light to the north arch. In the glass she lit the terrace of 1970, slab by slab, past cracked stone and smoke, until Aurelia stood at the parapet and a small lamp in the gorge looked up. Then the light spelt its word on the passage dial, and the eighth piece of the mirror was hers.',
        s28: 'On the stage at the top of Tower III, Silvia laid the pieces of the mirror back from memory, each in the gap of the room that gave it, and answered the Mirror Speaker as her mirror, rose for rose, until the ninth was whole. Line by line, the liturgy of the page “The Stage of the Mirror Speaker” came true: the whole glass showed a house in the snow, and when she had counted the five arches of its loggia, it spoke the name of the place. Last, she set the Meridian Dial to the bearing on her page.',
        s25: 'In the little shadow theatre of Tower III, Silvia hung the lamps and stood the brass figures where the old engraving drew them, then played “The Vow” until the shadows spelled one word, ALWAYS. The prompter’s box gave up the sixth piece of the mirror, and a bronze twin of the disc Hermes once engraved.',
        s26: 'In the Hall of Mirrors of Tower III, Silvia walked Hermes twenty Venetian paces through stone and glass, by lantern, by shadow and by the fold of the page. Pope-E walked ahead of them in the glass, never turning; on the threshold of the chamber lay a golden feather, and on the pedestal, the seventh piece of the mirror.',
        s29: 'In the dark dome of Tower I, Silvia turned the slit to the north until Polaris stood in it, and carried her thread of light from mirror to mirror into the burning-glass of the chart shelf. Inside stood the case Aurelia carried out of the fire in 1971. Up the terrace stair, a lamp is still burning.',
        s30: 'In the chart room of Tower I, Silvia mended the chart Aurelia had carried out of the fire: eight burnt pieces, six stars known by their neighbours, each pin-hole on its stud. In the margin, in Aurelia’s hand, was the bearing of Tower II.',
        s31: 'On the roof terrace of Tower I, Silvia set the three rings of the Astrolabe true at one moment while a man in a mask kept moving them. Three lines of light met, the rule pointed down into the gorge, and he left his mask on the empty pedestal.',
        s32: 'Under the broken arch of the Southern Bridge, Silvia knocked Aurelia’s call on a bronze door and turned its six rings to her own name. Inside, in the Vault of the Grand Eclipse, she signed the last line of the Book of Seekers, and the Order thanked its Keeper.'
      };
      var DO_WORDS = /^(Open|Keep|Read|Trace|Follow|Help|Guide|Speak|Wake|Answer)\b/;

      function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
      function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
      function gateOpen() { return typeof window.__gateIsOpen !== 'function' || window.__gateIsOpen(); }
      function handsOff() {
        try { return navigator.webdriver === true; } catch (e) { return false; }
      }

      function lastSolved() {
        var T = window.TesterDesert, id = null;
        if (!T) return null;
        T.games.forEach(function (g) { if (T.isDone(g.id)) id = g.id; });
        return id;
      }

      // Where Hermes stands and what to do, from the Field Wire's waypoint card
      function wireNow() {
        var bar = document.getElementById('wire-completed-bar');
        if (!bar || bar.style.display === 'none') {
          return { place: 'On the Field Wire', now: ['Hermes is on the wire, waiting for Silvia’s answer.'], next: ['Open the Field Wire and reply to him.'] };
        }
        var titleEl = bar.querySelector('.messenger-waypoint-title');
        var descEl = bar.querySelector('.messenger-waypoint-desc');
        var place = (titleEl ? titleEl.textContent : '').replace(/✦/g, '').trim();
        var eta = '', now = [], next = [];
        if (descEl) {
          var copy = descEl.cloneNode(true);
          Array.prototype.forEach.call(copy.querySelectorAll('button'), function (b) { b.remove(); });
          Array.prototype.forEach.call(copy.querySelectorAll('div'), function (d) {
            var m = /(\d+)\s*h\s*(\d+)\s*m/i.exec(d.textContent);
            if (m) { eta = m[1] + '\u00a0h\u00a0' + m[2] + '\u00a0min'; d.remove(); }
          });
          copy.textContent.replace(/\s+/g, ' ').trim().replace(/([.!?])\s+(?=[A-Z])/g, '$1\n').split('\n').forEach(function (s) {
            if (!s) return;
            if (/^Next:\s*/.test(s)) next.push(s.replace(/^Next:\s*/, ''));
            else if (DO_WORDS.test(s)) next.push(s);
            else now.push(s);
          });
        }
        if (eta) now.push('He arrives in ' + eta + '.');
        if (!next.length) {
          if (eta) next.push('Nothing to solve until he arrives: follow his beacon on the Grand Desert Map.');
          else if (now.length > 1) next.push(now.pop());
        }
        return { place: place, now: now, next: next };
      }

      function recap() {
        var id = lastSolved();
        var w = wireNow();
        var last = LAST[id] || LAST.start;
        // the door can be open before the Book of Seekers is signed: then the recap does not say she signed it
        if (id === 's32' && !get('order_vault_signature')) last = 'Under the broken arch of the Southern Bridge, Silvia knocked Aurelia’s call on a bronze door and turned its six rings to her own name. Inside, in the Vault of the Grand Eclipse, the last line of the Book of Seekers waits for her.';
        return { id: id || 'start', last: last, place: w.place, now: w.now.join(' '), next: w.next.join(' ') };
      }

      // ---- The card
      var overlay = null;
      function close() {
        if (!overlay) return;
        overlay.remove();
        overlay = null;
        document.removeEventListener('keydown', onKey);
      }
      function onKey(e) { if (e.key === 'Escape') close(); }
      function section(label, lines) {
        var s = document.createElement('section');
        s.className = 'previously-section';
        var h = document.createElement('h3');
        h.textContent = label;
        s.appendChild(h);
        lines.forEach(function (l) {
          if (!l.text) return;
          var p = document.createElement('p');
          if (l.cls) p.className = l.cls;
          p.textContent = l.text;
          s.appendChild(p);
        });
        return s;
      }
      function show() {
        if (overlay) return;
        var r = recap();
        overlay = document.createElement('div');
        overlay.className = 'previously-overlay';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.setAttribute('aria-labelledby', 'previously-title');
        var card = document.createElement('div');
        card.className = 'previously-card';
        card.innerHTML = '<p class="previously-eyebrow">Previously on</p><h2 class="previously-title" id="previously-title">The Eclipse Order…</h2>';
        card.appendChild(section('Last time', [{ text: r.last }]));
        card.appendChild(section('Where things stand', [{ text: r.place, cls: 'previously-place' }, { text: r.now }]));
        if (r.next) card.appendChild(section('Next', [{ text: r.next }]));
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'previously-continue';
        btn.textContent = 'Continue the story ➔';
        btn.addEventListener('click', close);
        card.appendChild(btn);
        var foot = document.createElement('p');
        foot.className = 'previously-foot';
        foot.textContent = 'Hermes keeps this recap in Ask Hermes.';
        card.appendChild(foot);
        overlay.appendChild(card);
        overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
        document.addEventListener('keydown', onKey);
        document.body.appendChild(overlay);
        btn.focus();
      }

      // ---- Time away
      function stamp(force) {
        var last = parseInt(get(KEY) || '0', 10) || 0;
        if (force || Date.now() - last >= STAMP_EVERY_MS) set(KEY, String(Date.now()));
      }
      function awayLongEnough() {
        var last = parseInt(get(KEY) || '0', 10) || 0;
        return last > 0 && Date.now() - last >= AWAY_MS;
      }
      function sessionShown() {
        try { return sessionStorage.getItem(SESSION_KEY) === '1'; } catch (e) { return false; }
      }
      function markSession() {
        try { sessionStorage.setItem(SESSION_KEY, '1'); } catch (e) {}
      }
      // The wire card is what the recap quotes. A question on the wire counts too: Hermes is waiting for an answer.
      function whenWireReady(fn) {
        var tries = 0;
        (function tick() {
          var bar = document.getElementById('wire-completed-bar');
          var prompt = document.getElementById('wire-prompt-box');
          var barReady = bar && bar.style.display !== 'none' && bar.textContent.replace(/\s/g, '').length > 20;
          var promptReady = prompt && prompt.style.display !== 'none';
          if (barReady || promptReady || tries >= 8) fn();
          else { tries += 1; setTimeout(tick, 100); }
        })();
      }
      // Stamps are written at most every 5 minutes (each one is a cloud event); 5 minutes is nothing against 12 hours.
      // Once per browser session, as soon as the gate is open (the reload after she signs in). Also after 12 h away.
      function arrive(onLoad) {
        if (!gateOpen()) return;
        var away = awayLongEnough();
        // A real visit shows the recap once per session, and again after 12 hours away.
        // Automated browsers keep the old rule (only after 12 hours), so a test click is never covered by the card.
        var due = handsOff() ? away : (!sessionShown() || away);
        if (due) {
          if (!handsOff()) markSession();
          whenWireReady(function () {
            setTimeout(function () { if (gateOpen()) show(); }, SHOW_DELAY_MS);
          });
        }
        stamp(onLoad || due);
      }

      arrive(true);
      setInterval(function () { if (document.visibilityState === 'visible' && gateOpen()) stamp(false); }, STAMP_EVERY_MS);
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') arrive(false);
        else if (gateOpen()) stamp(false);
      });
      window.addEventListener('pagehide', function () { if (gateOpen()) stamp(false); });

      var testerBtn = document.getElementById('tester-previously');
      if (testerBtn) testerBtn.addEventListener('click', show);

      // Ask Hermes: the recap, always current. A new chapter reads as unread again.
      function inquiry() {
        var r = recap();
        var step = get('order_field_wire_step') || '0';
        return {
          id: 'inq-previously-' + r.id + '-' + step,
          title: 'Previously on The Eclipse Order…',
          category: 'The story so far',
          group: 'desert',
          unlocked: function () { return true; },
          answer: 'Last time: ' + r.last + ' Where things stand: ' + (r.place ? r.place + '. ' : '') + r.now + (r.next ? ' Next: ' + r.next : '')
        };
      }

      return { show: show, recap: recap, inquiry: inquiry, AWAY_MS: AWAY_MS };
    })();
