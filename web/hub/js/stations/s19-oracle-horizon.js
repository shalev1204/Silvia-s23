
    // =========================================================================
    // 🏛️ STATION 19 · THE ORACLE'S HORIZON · THE AUDIENCE IN TOWER II (SHEET 18A)
    // Part I (journal): the sigil OVERTURE (eight beacons across the three mirrors) opens the inner chamber.
    // Part II (web only), The Disc of 24 Sightings: the veiled Oracle raises the brass disc Hermes engraved
    // for Aurelia. Three rings of eight letters; each ring carries a star (Aldebaran, Capella, Polaris) that
    // must point where that star stands before dawn in late October at 30° N (W, NW, N: worked out from the
    // stars' positions, not guessed). The 24 sightings carry the 24 letters she can weigh by now (all but I and J).
    // Then the weighing, the last game of the Desert Path: the Oracle sings three riddles, each answer is a word, and the weight of
    // each word in Silvia's own Cipher Ledger is a number of the date: FEAR 18, LUX 20, ERA 12. The WHEN: 18 to 20 December.
    // Part III (web only), The Vow: she half remembers some words; Silvia orders them into the vow,
    // YOU WERE ALWAYS THE TREASURE, and Hermes says it. The veil comes off; her memory comes back in part.
    // Reward: the WHEN, two Ledger equations and the Gilded Star. The Desert Path ends afterwards, on the Field Wire (desert-farewell.js).
    // =========================================================================
    (function initOracleHorizon() {
      const modal = document.getElementById('modal-oracle-horizon');
      if (!modal) return;
      const sfx = window.sfx || null;
      const $ = (id) => document.getElementById(id);
      const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
      const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
      const cue = (kind, o) => { const a = window.EclipseAmbience; return !!(a && a.sfx && a.sfx(kind, o)); };
      const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const HOWTO_KEY = 'order_oracle_howto', CINE_INTRO = 'order_oracle_cine_intro', CINE_OUTRO = 'order_oracle_cine_outro';
      const KEYS = {
        awake: 'order_oracle_awake',
        done: 'order_oracle_horizon_completed',
        fails: 'order_oracle_key_fails',
        hint: 'order_oracle_hint',
        disc: 'order_oracle_disc',
        turns: 'order_oracle_disc_turns',
        discHint: 'order_oracle_disc_hint',
        when: 'order_oracle_when_read',
        hour: 'order_oracle_hour',              // 'dusk' once she has told the Oracle the hour her doors open (sheet 18A: "the hour and season")
        hourFails: 'order_oracle_hour_fails',
        readFails: 'order_oracle_read_fails',
        vowFails: 'order_oracle_vow_fails',
        vowHint: 'order_oracle_vow_hint',
        weighStep: 'order_oracle_weigh_step',   // how many of the three riddles are weighed (0 to 3)
        weighWord: 'order_oracle_weigh_word',   // 'true' once the word of the current riddle is found
        wordFails: 'order_oracle_word_fails',   // wrong words for the current riddle (a fourth line at 3, the first letter at 6)
        weighFails: 'order_oracle_weigh_fails', // weighings that did not settle (all three riddles)
        weighHint: 'order_oracle_weigh_hint',
        beams: 'order_oracle_beams_lost',       // times the light left the altar before a word was weighed
        key: 'order_oracle_key',        // 'turned' (she handed Hermes the Servant's Key) or 'servant' (the old man opened the stair himself)
        lamp: 'order_oracle_lamp',      // 'lit' (the Founders' Lamp burns on the stair) or 'dark'
        coin: 'order_oracle_coin',      // 'set': the Servant's coin is in the hollow disc of the slab
        pebble: 'order_oracle_pebble'   // 'given': the Tuning Pebble is back in her hands
      };
      const SIGIL = 'OVERTURE';
      const TURNS_PER_MISS = 15;   // turning the rings with no result counts as a miss every 15 turns

      // ---- The disc: spoke k (0 = north, clockwise) reads outer, middle, inner ----
      // The 24 sightings carry the 24 letters of the Order she can weigh by now: every letter but I and J, which this station gives.
      // Set true, each ring reads in order from the north: A to H on the rim, K to R in the middle, S to Z at the heart.
      const RINGS = ['ABCDEFGH', 'KLMNOPQR', 'STUVWXYZ'].map((s) => s.split(''));
      // ---- The weighing: three riddles, three words, three numbers of the date ----
      // (the weights are what the words weigh in the true Ledger; the page only ever compares her answer with them)
      const RIDDLES = [
        { word: 'FEAR', weight: 18, name: 'the first day',
          verse: ['I walk beside the brave, and still they walk.', 'I am the cold in a man’s hands before a door.', 'Four letters. Take my first away, and what is left can hear.'],
          extra: 'The cartographer has carried me for fifty-five years. This morning he told you my name.',
          near: { EAR: 'She tilts her head: that is what is left of it when its first letter is gone.', AFRAID: 'Close. But she wants the thing itself, in four letters.', DREAD: 'Close. But four letters, and without its first it can hear.', FRIGHT: 'Close. But four letters, and without its first it can hear.', COLD: 'Cold is how it feels, not what it is.' },
          found: 'FEAR. The Oracle lays four bronze letters on the pan, and the balance leans.',
          hermes: "Fear, Silvia. The days begin with fear. The Order never wrote a date in words: it wrote the weight of a word. Weigh it: add its four letters, with the numbers of your own Cipher Ledger.",
          memory: '“Cold,” she says, and stops singing. “A terrace, high up. Cold brass under my hands.”',
          settled: "The balance settled, Silvia. The first day is the eighteenth. And she remembered something: a terrace, and the cold. I know that terrace." },
        { word: 'LUX', weight: 20, name: 'the last day',
          verse: ['I am what the lamp gives, and what the mirror sends on.', 'The founders wrote me in their old tongue, short as a spark.', 'Three letters. I end with the mark that shows where treasure lies.'],
          extra: 'They named the cartographer after me: the cartographer of the distant kind.',
          near: { LIGHT: 'Light, yes. But she wants it in the old tongue of the founders: three letters, and the last is the mark on a treasure map.', LUZ: 'Almost. The old tongue ends it with the mark on a treasure map.', SUN: 'Brighter than a lamp, but not her word: hers ends with the mark on a treasure map.', RAY: 'A ray is made of it. Her word is older, and ends with the mark on a treasure map.' },
          found: 'LUX. Light, in the old tongue. Three bronze letters on the pan.',
          hermes: "Lux, Silvia: light, as the founders wrote it. From fear to light. Weigh it: three letters this time.",
          memory: '“Fire,” she says. “Shelves burning, and rolls of paper in my arms. I would not let them go.”',
          settled: "Twenty, Silvia: the last day. From the eighteenth to the twentieth. And she remembered a fire, and charts in her arms. I was there. I could not reach her." },
        { word: 'ERA', weight: 12, name: 'the month',
          verse: ['I am longer than a year, and longer than any life.', 'Kings give me their names, and I bury every king.', 'Three letters. Turn me round, and you ARE.'],
          extra: 'I was hiding inside her first word, in another order, once its head was gone.',
          near: { ARE: 'The same three letters. Turn them the other way.', EAR: 'The same three letters, in another order.', AGE: 'An age, yes. But three other letters: turned round, they say ARE.', EPOCH: 'An age, yes. But three letters: turned round, they say ARE.', TIME: 'Time is what it is made of. Three letters: turned round, they say ARE.' },
          found: 'ERA. Three letters on the pan: the same three that fear was hiding.',
          hermes: "Era, Silvia. An age. One more weighing, and the balance will tell us the month.",
          memory: '“A voice,” she says. “Someone counting stars aloud, and getting them wrong.” She turns her veiled face toward Hermes.',
          settled: '' }
      ];
      // Where each ring's star is engraved (its spoke when the ring is set true) and where that star stands in the sky
      const STARS = [
        { name: 'Aldebaran', ring: 'Outer ring', spoke: 6, where: 'west' },
        { name: 'Capella', ring: 'Middle ring', spoke: 7, where: 'north-west' },
        { name: 'Polaris', ring: 'Inner ring', spoke: 0, where: 'north' }
      ];
      const START = [3, 6, 2];   // how the Oracle holds the disc when she raises it
      const SPOKE_NAMES = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
      const R = [46, 34, 22];   // radius of each ring of letters

      // ---- The vow ----
      const VOW = ['YOU', 'WERE', 'ALWAYS', 'THE', 'TREASURE'];
      const TILES = ['ALWAYS', 'SEEKER', 'YOU', 'THE', 'NEVER', 'TREASURE', 'WERE', 'ONLY'];

      const el = {
        close: $('btn-close-oracle'), sigilCard: $('oracle-sigil-card'), keyInput: $('oracle-key-input'), speak: $('btn-oracle-speak'),
        keyFeedback: $('oracle-key-feedback'), discGame: $('oracle-disc-game'), discInner: document.querySelector('#oracle-disc-game .monolith-game-inner'),
        disc: $('oracle-disc'), sky: $('oracle-sky'), weighPanel: $('oracle-weigh-panel'), verse: $('oracle-verse'), balance: $('oracle-balance'),
        wordRow: $('oracle-word-row'), wordInput: $('oracle-word-input'), wordBtn: $('btn-oracle-word'),
        weightRow: $('oracle-weight-row'), weightInput: $('oracle-weight-input'), weighBtn: $('btn-oracle-weigh'), moonBtn: $('btn-oracle-moon'),
        lightBox: $('oracle-light'), lightBar: $('oracle-light-bar'), lightLabel: $('oracle-light-label'),
        dateBox: $('oracle-date'), dateSlots: Array.from(document.querySelectorAll('#oracle-date .oracle-date-slot')),
        when: $('oracle-when'), whenHour: $('oracle-when-hour'), hourBox: $('oracle-hour'), discFeedback: $('oracle-disc-feedback'), vowGame: $('oracle-vow-game'), vowInner: document.querySelector('#oracle-vow-game .monolith-game-inner'),
        said: $('oracle-said'), tiles: $('oracle-tiles'), unsay: $('btn-oracle-unsay'), vow: $('btn-oracle-vow'), vowFeedback: $('oracle-vow-feedback'),
        hint: $('oracle-hint'), victory: $('oracle-victory'), dispatch: $('oracle-dispatch-text'),
        rewardBtn: $('btn-oracle-reward'), coinBtn: $('btn-oracle-coin'), pebbleBtn: $('btn-oracle-pebble'), stairBtn: $('btn-oracle-stair'),
        stage: $('oracle3d-stage'), canvas: $('oracle3d-canvas'), subtitle: $('oracle3d-subtitle'), fade: $('oracle3d-fade'), aim: $('oracle3d-aim'),
        status: $('oracle3d-status'), howto: $('oracle3d-howto'), help: $('btn-oracle-howto'), ringCtrls: document.querySelector('#oracle-disc-game .oracle-ring-ctrls'),
        ringBtns: [0, 1, 2].map((r) => [$('btn-oracle-r' + r + '-l'), $('btn-oracle-r' + r + '-r')]),
        ringLabels: [0, 1, 2].map((r) => $('oracle-r' + r + '-label'))
      };

      const isAwake = () => get(KEYS.awake) === 'true';
      const isDone = () => get(KEYS.done) === 'true';
      const whenRead = () => isDone() || get(KEYS.when) === 'true';
      // the date alone is the season; the hour comes after it, from Silvia: the vow waits for both
      const hourRead = () => isDone() || get(KEYS.hour) === 'dusk';
      const vowOpen = () => whenRead() && hourRead();
      // Hints climb three levels (hub/js/hint-ladder.js); level 2 is the older help of each part
      const hints = window.EclipseHints;
      const sigilHints = hints.define({
        id: 's19-sigil', station: 'Station 19', title: 'the sigil of the three mirrors', group: 'desert',
        anchor: el.keyFeedback, solved: isAwake, legacyKey: KEYS.hint,
        texts: [
          'Do not read the eight beacons where they stand, Silvia. Each one has to travel across the chart first, through the three mirrors, and only the square where it lands gives a letter.',
          'I wrote down how a beacon crosses the mirrors. It is in Ask Hermes: "How do the three mirrors on the page “The Oracle\'s Horizon” work?"',
          'Let us send the first beacon together. It starts in column 2, Row A. Mirror I, on column 4, sends it to column 6, still on Row A. In column 6 Mirror II lies on Row D: Row A is three rows above it, so it lands three rows below, on Row G. Mirror III, on column 10, sends column 6 to column 14. Read the letter in column 14, Row G: that is the first letter of the sigil. Now beacon 2.'
        ]
      });
      const discHints = hints.define({
        id: 's19-disc', station: 'Station 19', title: 'the disc of 24 sightings', group: 'desert',
        anchor: el.discFeedback, solved: () => whenRead() || discTrue(), active: isAwake, legacyKey: KEYS.discHint,
        texts: [
          'Look for the little gold star on each ring, and then at the sky drawn beside the disc. The disc and the sky have to agree before the jewel answers.',
          'Turn each ring until its star points the same way as that star in the sky. When all three are true, each ring reads its letters in order from the north. My longer note is in Ask Hermes: "How do I set the disc of 24 sightings?"',
          'Start with the inner ring: its star is Polaris, the star that never leaves the north. Turn the inner ring until that star points straight up, to the north. Then find Capella and Aldebaran in the sky beside the disc and do the same with their rings.'
        ]
      });
      const weighHints = hints.define({
        id: 's19-weigh', station: 'Station 19', title: 'the weighing of the words', group: 'desert',
        anchor: el.discFeedback, solved: whenRead, active: () => isAwake() && discTrue(), legacyKey: KEYS.weighHint,
        texts: [
          'Each riddle hides one word, and each word weighs what its letters weigh together. Find the word first. Then open your Cipher Ledger, take the number of every letter of the word, and add them.',
          'I wrote down how the Oracle weighs a word. It is in Ask Hermes: "How do I set the disc of 24 sightings?"',
          'Let us do the first one together. Her first word is what I felt at her door this morning: FEAR. It has four letters: F, E, A and R. Find those four numbers in your Cipher Ledger and add them. If the balance still will not settle, one of the four is not what the desert taught you: go back to the lines of that letter.'
        ]
      });
      const vowHints = hints.define({
        id: 's19-vow', station: 'Station 19', title: 'the vow', group: 'desert',
        anchor: el.vowFeedback, solved: isDone, active: whenRead, legacyKey: KEYS.vowHint,
        texts: [
          'These are not new words, Silvia. You have written them to me before.',
          'They are the words you sent me from the cliffs, the night the storm began. Only the last five. My note is in Ask Hermes: "Which words does she remember?"',
          'The vow has five words. It begins like the prophecy, YOU WERE, but it does not go on with NEVER. Think of the five words you sent me that night and say them in the same order.'
        ]
      });
      let rot = (() => {
        const saved = get(KEYS.disc);
        return saved && /^[0-7]{3}$/.test(saved) ? saved.split('').map(Number) : START.slice();
      })();
      const discTrue = () => isDone() || get(KEYS.when) === 'true' || rot.every((r) => r === 0);
      let said = [];   // indexes into TILES
      let pulsing = null;
      let cineClosed = false;   // she closed the station while the opening film played: it will play again next time
      let justWon = false;      // the Gilded Star gets its own card when she leaves right after the vow

      function say(text) { if (el.dispatch) el.dispatch.textContent = '"' + text + '"'; }
      function subtitle(text, secs, kind) {
        if (!el.subtitle) return;
        el.subtitle.textContent = text;
        el.subtitle.classList.toggle('is-act', kind === 'act');
        el.subtitle.classList.add('is-on');
        clearTimeout(subtitle.t);
        subtitle.t = setTimeout(() => el.subtitle.classList.remove('is-on'), (secs || 4.5) * 1000);
      }
      function feedback(node, text, kind) {
        if (!node) return;
        node.textContent = text;
        node.classList.toggle('is-error', kind === 'error');
        node.classList.toggle('is-ok', kind === 'ok');
      }
      const svgEl = (tag, attrs) => {
        const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
        Object.keys(attrs).forEach((k) => n.setAttribute(k, attrs[k]));
        return n;
      };
      const letters = (s) => String(s || '').normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase();
      const at = (spoke, r) => [r * Math.sin(spoke * Math.PI / 4), -r * Math.cos(spoke * Math.PI / 4)];
      const letterAt = (ring, spoke) => RINGS[ring][((spoke - rot[ring]) % 8 + 8) % 8];
      const starSpoke = (ring) => (STARS[ring].spoke + rot[ring]) % 8;
      function starPath(x, y, r) {
        let d = '';
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r;
          d += (i ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(2) + ' ' + (y + rr * Math.sin(a)).toFixed(2) + ' ';
        }
        return d + 'Z';
      }

      // ---- Drawing the disc and the sky ----
      function drawDisc() {
        const svg = el.disc;
        if (!svg) return;
        svg.textContent = '';
        const lit = discTrue();
        svg.appendChild(svgEl('circle', { class: 'oracle-glow', cx: 0, cy: 0, r: 57, fill: 'rgba(253, 230, 138, 0.18)' }));
        svg.appendChild(svgEl('circle', { cx: 0, cy: 0, r: 54, fill: '#6b4a22', stroke: '#d4a853', 'stroke-width': 1.2 }));
        for (let i = 0; i < 48; i++) {   // the bevelled rim
          const [x1, y1] = at(i / 6 + 0.5, 52.5), [x2, y2] = at(i / 6 + 0.5, i % 6 === 0 ? 50 : 51.5);   // ticks sit between the letters
          svg.appendChild(svgEl('line', { x1, y1, x2, y2, stroke: '#3b2410', 'stroke-width': i % 6 === 0 ? 0.9 : 0.4 }));
        }
        svg.appendChild(svgEl('path', { d: 'M0 -58 L3 -52 L-3 -52 Z', fill: '#fde68a' }));   // north
        [40, 28, 16].forEach((r, i) => svg.appendChild(svgEl('circle', { cx: 0, cy: 0, r, fill: i % 2 ? '#7c5a2a' : '#8a6334', stroke: '#3b2410', 'stroke-width': 0.5 })));
        [52, 40, 28, 16].forEach((r) => svg.appendChild(svgEl('circle', { cx: 0, cy: 0, r, fill: 'none', stroke: '#d4a853', 'stroke-width': 0.35 })));
        for (let k = 0; k < 8; k++) {   // the spokes
          const [x1, y1] = at(k + 0.5, 16), [x2, y2] = at(k + 0.5, 52);
          svg.appendChild(svgEl('line', { x1, y1, x2, y2, stroke: '#3b2410', 'stroke-width': 0.35 }));
        }
        for (let ring = 0; ring < 3; ring++) {
          for (let k = 0; k < 8; k++) {
            const [x, y] = at(k, R[ring]);
            const t = svgEl('text', { x, y: y + 2.4, 'text-anchor': 'middle', 'font-size': 7, 'font-family': 'Cinzel, serif', 'font-weight': 700, fill: lit ? '#fff7d6' : '#2b1b0d' });
            t.textContent = letterAt(ring, k);
            svg.appendChild(t);
          }
          const [sx, sy] = at(starSpoke(ring), R[ring] - 5.6);   // on its letter's spoke, just inside the glyph
          svg.appendChild(svgEl('path', { d: starPath(sx, sy, 1.9), fill: '#fde68a', stroke: '#7c2d12', 'stroke-width': 0.3 }));
        }
        svg.appendChild(svgEl('circle', { cx: 0, cy: 0, r: 7, fill: lit ? '#fde68a' : '#3b2410', stroke: '#d4a853', 'stroke-width': 0.8 }));
        svg.appendChild(svgEl('path', { d: starPath(0, 0, 4.5), fill: lit ? '#b45309' : '#8a6334' }));
        const desc = [0, 1, 2].map((ring) => STARS[ring].ring + ': its star points ' + SPOKE_NAMES[starSpoke(ring)] + '; reading from the north: ' + Array.from({ length: 8 }, (_, k) => letterAt(ring, k)).join(' ')).join('. ');
        svg.setAttribute('aria-label', 'The brass disc of 24 sightings, north at the top. ' + desc + '.' + (lit ? ' The disc is shining.' : ''));
      }
      function drawSky() {
        const svg = el.sky;
        if (!svg || svg.firstChild) return;
        svg.appendChild(svgEl('circle', { cx: 0, cy: 0, r: 54, fill: 'none', stroke: '#3b4a6b', 'stroke-width': 0.8 }));
        for (let i = 0; i < 34; i++) {   // faint background stars, scattered by a fixed hash so they never form lines
          const a = (Math.sin(i * 12.9898) * 43758.5453) % 1, d = (Math.sin(i * 78.233) * 12345.678) % 1;
          const ang = Math.abs(a) * Math.PI * 2, rad = 6 + Math.abs(d) * 44;
          svg.appendChild(svgEl('circle', { cx: rad * Math.cos(ang), cy: rad * Math.sin(ang), r: i % 5 === 0 ? 0.7 : 0.4, fill: '#94a3b8', opacity: 0.7 }));
        }
        [['N', 0], ['E', 2], ['S', 4], ['W', 6]].forEach(([l, k]) => {
          const [x, y] = at(k, 48);
          const t = svgEl('text', { x, y: y + 2.4, 'text-anchor': 'middle', 'font-size': 7, 'font-family': 'Cinzel, serif', fill: '#b8a07a' });
          t.textContent = l;
          svg.appendChild(t);
        });
        STARS.forEach((s) => {
          const [x, y] = at(s.spoke, 32);
          svg.appendChild(svgEl('path', { d: starPath(x, y, 4), fill: '#fde68a' }));
          const t = svgEl('text', { x, y: y + 10, 'text-anchor': 'middle', 'font-size': 5.4, 'font-family': 'Cinzel, serif', fill: '#e7e5e4' });
          t.textContent = s.name;
          svg.appendChild(t);
        });
        svg.appendChild(svgEl('circle', { cx: 0, cy: 0, r: 1.6, fill: '#e7e5e4' }));
      }

      // ---- Turning the rings ----
      function turn(ring, dir) {
        if (!isAwake() || whenRead() || discTrue() || ring < 0 || ring > 2) return;   // once it is true, the disc goes on the balance
        rot[ring] = (rot[ring] + dir + 8) % 8;
        set(KEYS.disc, rot.join(''));
        const turns = (parseInt(get(KEYS.turns) || '0', 10) || 0) + 1;
        set(KEYS.turns, String(turns));
        if (turns % TURNS_PER_MISS === 0) discHints.fail();
        // a notch per turn; a ring whose star points true chimes higher the more rings are true
        const trueRings = rot.filter((r) => r === 0).length;
        const played = cue('ringGrind', { ring: ring });
        if (trueRings === 3) {
          cue('starAlign', { count: 3, all: true });
          cue('reveal');
        } else if (rot[ring] === 0) {
          cue('starAlign', { count: trueRings });
        }
        if (!played && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        sceneTurn(ring, rot[ring] === 0, trueRings === 3);
        if (rot.every((r) => r === 0)) {
          feedback(el.discFeedback, 'The three stars point true. The jewel of the disc wakes.', 'ok');
          say("Silvia... the jewel! Three short flashes, a pause, two long: the code I engraved in it more than fifty years ago. Twenty-four letters, and they spell nothing: they were never meant to be read. She has set the disc by a bronze balance in the beam of light, and she has begun to sing.");
          pulseCode();
          startWeighing();
        } else {
          feedback(el.discFeedback, STARS[ring].ring + ': ' + STARS[ring].name + ' points ' + SPOKE_NAMES[starSpoke(ring)] + '.', '');
        }
        render();
      }
      // three short, a pause, two long: the code of the disc
      function pulseCode() {
        stopPulse();
        if (!el.disc) return;
        pulsing = [];
        let t = 200;
        [220, 220, 220, 0, 700, 700].forEach((len) => {
          if (!len) { t += 600; return; }
          pulsing.push(setTimeout(() => { el.disc.classList.add('is-pulse'); cue('towerPulse', { long: len >= 500, own: false, v: 0.035 }); }, t));
          t += len;
          pulsing.push(setTimeout(() => el.disc.classList.remove('is-pulse'), t));
          t += 260;
        });
      }
      function stopPulse() {
        if (pulsing) pulsing.forEach((x) => clearTimeout(x));
        pulsing = null;
        if (el.disc) el.disc.classList.remove('is-pulse');
      }
      // ---- The weighing: her riddle, the word, its weight in Silvia's own Ledger ----
      const weighStep = () => (whenRead() ? RIDDLES.length : Math.max(0, Math.min(RIDDLES.length, parseInt(get(KEYS.weighStep) || '0', 10) || 0)));
      const riddle = () => RIDDLES[weighStep()] || null;
      const weighing = () => isAwake() && discTrue() && !whenRead();
      const wordFound = () => get(KEYS.weighWord) === 'true';
      const numOf = (k) => parseInt(get(k) || '0', 10) || 0;
      // the number she has written for a letter in her Cipher Ledger (never the true one): null when she has none yet
      function myNumber(ch) {
        const L = window.EclipseLedger;
        const v = L && typeof L.value === 'function' ? L.value(ch) : null;
        return typeof v === 'number' && v >= 1 && v <= 26 ? v : null;
      }
      // The beam of light from the opening in the roof crosses the altar while she weighs. When it has gone, nothing is lost:
      // the moon comes over the opening, and the word on the pan is weighed again.
      const LIGHT_MS = 240000, LIGHT_MS_LONG = 360000;
      const light = { left: LIGHT_MS, gone: false, moon: false, last: 0, timer: 0 };
      const lightTotal = () => (numOf(KEYS.beams) >= 2 ? LIGHT_MS_LONG : LIGHT_MS);
      const lightFrac = () => (light.gone ? 0 : Math.max(0, Math.min(1, light.left / lightTotal())));
      function lightTick() {
        if (!weighing() || light.gone || !modalOpen() || busyOverlay() || rewardOpen() || document.hidden) { light.last = 0; return; }
        const now = performance.now();
        if (light.last) light.left -= now - light.last;
        light.last = now;
        if (light.left <= 0) lightGone(); else drawLight();
      }
      function lightGone() {
        light.gone = true; light.left = 0; light.last = 0;
        set(KEYS.beams, String(numOf(KEYS.beams) + 1));
        cue('dusk');
        subtitle('The beam of light slides off the altar. The Oracle covers the balance with her sleeve, and waits.', 5.5, 'act');
        say("The light has left the altar, Silvia, and she will not weigh in the dark. Nothing is lost. The moon comes over the opening in a moment, and then we weigh this word again." + (numOf(KEYS.beams) === 2 ? " I will hold my cloak up to the draught: the light should stay with us longer." : ''));
        if (el.weightInput) el.weightInput.value = '';
        render();
        if (el.moonBtn) setTimeout(() => el.moonBtn.focus({ preventScroll: true }), 60);
      }
      function lightBack() {
        if (!light.gone) return;
        light.gone = false; light.moon = true; light.left = lightTotal(); light.last = 0;
        cue('shimmer', { deg: 6 });
        subtitle('Moonlight finds the opening in the roof and falls, cold and white, on the balance.', 5, 'act');
        say("The moon is over the opening, Silvia. She has uncovered the balance. Once more.");
        render();
        const t = wordFound() ? el.weightInput : el.wordInput;
        if (t) setTimeout(() => t.focus({ preventScroll: true }), 60);
      }
      function drawLight() {
        if (el.lightBar) el.lightBar.style.width = (lightFrac() * 100).toFixed(1) + '%';
        if (el.lightBox) { el.lightBox.classList.toggle('is-low', !light.gone && lightFrac() < 0.25); el.lightBox.classList.toggle('is-gone', light.gone); el.lightBox.classList.toggle('is-moon', light.moon && !light.gone); }
        if (el.lightLabel) el.lightLabel.textContent = light.gone ? 'The light has left the altar' : light.moon ? 'The moon on the altar' : 'The light on the altar';
      }
      // the bronze balance of the panel: her word on the left pan (with the numbers of her own Ledger), the day it weighs on the right
      const bal = { state: 'idle', t: 0 };   // 'idle' | 'loaded' | 'swing' | 'settled'
      function drawBalance() {
        const box = el.balance, r = riddle();
        if (!box) return;
        const word = r && wordFound() ? r.word : '';
        // on the pan, the word is a little stack of bronze; its letters stand upright under the balance, each with her own number
        const stack = word.split('').map((ch, i) => '<rect class="ob-block" x="' + (44 - word.length * 3.5 + i * 7) + '" y="' + (33 - (i % 2) * 5) + '" width="6" height="6" rx="1"/>').join('');
        const solved = RIDDLES.slice(0, weighStep()).map((x, i) => '<circle class="ob-gold" cx="' + (148 + i * 8) + '" cy="36" r="3.4"/>').join('');
        const tiles = word.split('').map((ch) => {
          const n = myNumber(ch);
          return '<span class="ob-tile"><b>' + ch + '</b><i class="' + (n === null ? 'is-none' : '') + '">' + (n === null ? '?' : n) + '</i></span>';
        }).join('<u aria-hidden="true">+</u>');
        box.className = 'oracle-balance is-' + bal.state;
        box.innerHTML = '<svg viewBox="0 0 200 62" role="img" aria-label="' + (word ? 'The bronze balance: the word ' + word + ' lies on the left pan' : 'The bronze balance of the Oracle, empty') + '">'
          + '<path class="ob-post" d="M100 10 L100 56 M84 58 L116 58"/>'
          + '<g class="ob-beam"><path class="ob-arm" d="M44 10 L156 10"/><path class="ob-chain" d="M44 10 L30 38 M44 10 L58 38 M156 10 L142 38 M156 10 L170 38"/>'
          + '<path class="ob-pan" d="M26 38 Q44 49 62 38 Z"/><path class="ob-pan" d="M138 38 Q156 49 174 38 Z"/>' + stack + solved + '</g>'
          + '<circle class="ob-pivot" cx="100" cy="10" r="3.2"/></svg>'
          + (word ? '<div class="ob-word" aria-label="The letters of ' + word + ', each with the number written in your Cipher Ledger">' + tiles + '<u aria-hidden="true">=</u><span class="ob-tile is-sum"><b>?</b></span></div>'
            + '<div class="ob-note">Under each letter: the number in <strong>your</strong> Cipher Ledger. A <b>?</b> means its lines are still waiting there.</div>' : '');
      }
      function setBalance(state) { bal.state = state; bal.t = performance.now(); drawBalance(); }
      function singRiddle() {
        const r = riddle();
        if (!r) return;
        const i = weighStep();
        if (!wordFound()) {
          say(i === 0 ? "She is singing a riddle, Silvia, in a voice like dry reeds. I think it is a rule of the Oracles: each riddle hides a word, and the word is weighed. Find her word."
            : i === 1 ? "She sings again, Silvia, a second riddle. The balance is empty and waiting. Find her word."
              : "The third riddle, Silvia, the last. She sings it more slowly, as if it cost her. Find her word.");
        } else say(r.hermes);
      }
      function startWeighing() {
        light.gone = false; light.moon = false; light.left = lightTotal(); light.last = 0;
        setBalance(wordFound() ? 'loaded' : 'idle');
        if (el.wordInput) setTimeout(() => { if (modalOpen()) el.wordInput.focus({ preventScroll: true }); }, 80);
      }
      function tryWord() {
        const r = riddle();
        if (!weighing() || !r || wordFound() || light.gone) return;
        const typed = letters(el.wordInput && el.wordInput.value);
        if (!typed) { feedback(el.discFeedback, 'Type the word her riddle hides.', 'error'); return; }
        if (typed !== r.word) {
          const fails = numOf(KEYS.wordFails) + 1;
          set(KEYS.wordFails, String(fails));
          weighHints.fail();
          cue('wrong'); oracleDoes('shake'); react('worry');
          feedback(el.discFeedback, r.near[typed] || (typed.length !== r.word.length
            ? 'She shakes her head. Count the letters her riddle asks for: ' + (r.word.length === 4 ? 'four' : 'three') + '.'
            : 'She shakes her head slowly, and sings the riddle again from the first line.'), 'error');
          if (fails === 3) subtitle('The Oracle adds a line she had left out: “' + r.extra + '”', 7, 'act');
          render();
          return;
        }
        set(KEYS.weighWord, 'true'); set(KEYS.wordFails, '0');
        if (el.wordInput) el.wordInput.value = '';
        if (!cue('scaleChime', { loaded: true, step: weighStep() }) && sfx && sfx.playChimeHover) sfx.playChimeHover();
        oracleDoes('nod'); react('wonder');
        subtitle(r.found, 5, 'act');
        feedback(el.discFeedback, r.word + '. Now weigh it: add the numbers of its letters in your Cipher Ledger.', 'ok');
        say(r.hermes);
        setBalance('loaded');
        render();
        if (el.weightInput) setTimeout(() => el.weightInput.focus({ preventScroll: true }), 60);
      }
      function tryWeight() {
        const r = riddle();
        if (!weighing() || !r || !wordFound() || light.gone) return;
        const raw = String(el.weightInput && el.weightInput.value || '').trim();
        if (!/^\d{1,3}$/.test(raw)) { feedback(el.discFeedback, 'Type what the word weighs: one number.', 'error'); return; }
        if (parseInt(raw, 10) !== r.weight) {
          set(KEYS.weighFails, String(numOf(KEYS.weighFails) + 1));
          weighHints.fail();
          cue('wrong'); cue('scaleChime', { swing: true }); react('worry');
          setBalance('swing');
          setTimeout(() => { if (bal.state === 'swing') setBalance('loaded'); }, 1500);
          // (never which way: the balance does not say whether she is over or under)
          feedback(el.discFeedback, 'The balance swings, and will not settle. Add the letters of ' + r.word + ' again, each with its number in your Cipher Ledger.', 'error');
          render();
          return;
        }
        const i = weighStep();
        set(KEYS.weighStep, String(i + 1)); set(KEYS.weighWord, 'false'); set(KEYS.wordFails, '0');
        if (el.weightInput) el.weightInput.value = '';
        if (!cue('scaleChime', { settled: true, step: i }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        cue('reveal');
        oracleDoes('nod'); react('wonder');
        sceneSettle(i);
        setBalance('settled');
        subtitle(r.memory, 7, 'act');
        if (i + 1 >= RIDDLES.length) { finishWhen(); return; }
        feedback(el.discFeedback, 'The balance settles: ' + r.name + ' is weighed.', 'ok');
        say(r.settled);
        light.left = lightTotal(); light.last = 0;   // a new word, and the whole beam again
        render();
        setTimeout(() => { if (weighing() && !wordFound()) { setBalance('idle'); singRiddle(); render(); if (el.wordInput && modalOpen()) el.wordInput.focus({ preventScroll: true }); } }, reduced() ? 600 : 5200);
      }
      // the three words are weighed: the first truth
      function finishWhen() {
        set(KEYS.when, 'true');
        stopPulse();
        sceneRead(true);
        if (hourRead()) { toVow(); return; }   // (a save that told her the hour before the date was weighed again)
        feedback(el.discFeedback, 'From FEAR to LUX, in the twelfth month: 18 – 20 December. She is not finished: she raises one finger.', 'ok');
        say("Twelve, Silvia: the twelfth month. From fear to light, the eighteenth to the twentieth of December. And you carried every weight across this desert yourself. But she is not done. One finger up, one line more: at what hour do her doors open? What do I tell her?");
        // (after the memory the last weight brought back, which is still on screen)
        setTimeout(() => { if (modalOpen() && !hourRead()) subtitle('She raises one finger, and sings one line more: “And at what hour do my doors open?”', 7, 'act'); }, reduced() ? 600 : 7200);
        render();
        const first = el.hourBox && el.hourBox.querySelector('button');
        if (first) setTimeout(() => first.focus({ preventScroll: true }), 60);
      }
      // ---- The hour (sheet 18A promises "the hour and season"): the lintel of the bronze doors, OPEN AT THE SETTING OF THE SUN ----
      // Dawn is the Servant's one lie at the gates; noon belongs to the falcon of the stone keepers. A miss costs nothing but a line.
      function pickHour(h) {
        if (!whenRead() || hourRead() || isDone()) return;
        const Road = window.GatesRoad, f = Road ? Road.flags() : {};
        // she has heard the lintel read aloud: Hermes looked at the arch, she caught the lie, or the Servant confessed it at the return
        const knowsLintel = !!((f.seen && f.seen.arch) || f.lieCaught || (f.lieHeard && Road && Road.returnState().asked));
        if (h !== 'dusk') {
          const fails = numOf(KEYS.hourFails) + 1;
          set(KEYS.hourFails, String(fails));
          cue('wrong'); react('worry');
          if (h === 'dawn') {
            oracleDoes('nod');
            subtitle('A soft laugh under the veil, the first one. “My keeper’s lie. He tells it to every traveller at the gates.”', 7, 'act');
            feedback(el.discFeedback, 'She laughs softly: dawn is the Servant’s lie, the one he tells everyone. Not the hour.', 'error');
            say(f.lieCaught ? "Dawn was his lie, Silvia. We caught him telling it, and he gave us a coin for it. She knows."
              : f.lieHeard ? "He told me dawn, on the steps, and I wrote it down as he said it. He lied to me, Silvia. She is laughing at me, kindly."
                : "Not dawn, then. She says her keeper tells that one to everybody.");
          } else {
            oracleDoes('shake');
            subtitle('She shakes her head. “Noon is for the falcon, who weighs the shortest shadow. Not for my doors.”', 7, 'act');
            feedback(el.discFeedback, 'She shakes her head: noon belongs to the falcon, not to her doors.', 'error');
            say("Not noon. Noon is for the stone keepers and their falcon.");
          }
          if (fails >= 2) say(knowsLintel ? "Silvia, the words over the bronze doors. We heard them read aloud at the gates, in worn capitals."
            : "Silvia, there were words over the bronze doors, in worn capitals. I never read them to you: I was watching the old man. But I remember they began with OPEN, and ended with the sun.");
          render();
          return;
        }
        set(KEYS.hour, 'dusk');
        if (!cue('scaleChime', { settled: true, step: 2 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        cue('reveal');
        oracleDoes('nod'); react('wonder');
        subtitle('“At the setting of the sun,” she sings, “when the light is half and half.” Like the sign of the Order: ◐.', 8, 'act');
        toVow((knowsLintel ? "The lintel said it, Silvia: OPEN AT THE SETTING OF THE SUN. " : "At the setting of the sun, Silvia: half light, half shadow, like the sign of the Order. ")
          + (f.lieHeard && !f.lieCaught && !knowsLintel ? "So the Servant’s dawn was a lie after all. " : ''));
      }
      // the WHEN is whole: the season and the hour. Then the vow.
      function toVow(lead) {
        feedback(el.discFeedback, 'From FEAR to LUX, in the twelfth month, at the setting of the sun: 18 – 20 December. The first truth: the WHEN.', 'ok');
        say((lead || '') + "The first truth, whole. Now she is whispering through her veil, like someone looking for a song. Help me. I think I know the words." + (pebbleWaits() ? " And I am carrying something of hers." : ''));
        render();
        const first = el.tiles && el.tiles.querySelector('button:not([disabled])');
        if (first) setTimeout(() => first.focus({ preventScroll: true }), 60);
        // on a short screen the words she half remembers are below the fold: bring them up
        const vowEnd = el.vowGame && el.vowGame.querySelector('.pillars-row');   // (its buttons: the words above them come too)
        if (vowEnd && vowEnd.scrollIntoView) setTimeout(() => { if (modalOpen()) vowEnd.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' }); }, 900);
      }

      // ---- The vow ----
      function drawTiles() {
        if (el.tiles) {
          el.tiles.textContent = '';
          TILES.forEach((w, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'chasm3d-btn oracle-tile' + (w === 'ALWAYS' && get(KEYS.pebble) === 'given' && !isDone() ? ' is-recalled' : '');
            b.textContent = w;
            b.setAttribute('aria-pressed', String(said.includes(i)));
            b.disabled = !vowOpen() || isDone() || said.includes(i);
            b.addEventListener('click', () => sayWord(i));
            el.tiles.appendChild(b);
          });
        }
        if (el.said) {
          el.said.textContent = '';
          (isDone() ? VOW.map((w) => TILES.indexOf(w)) : said).forEach((i) => {
            const s = document.createElement('span');
            s.className = 'monolith-equation';
            s.textContent = TILES[i];
            el.said.appendChild(s);
          });
        }
      }
      function sayWord(i) {
        if (!vowOpen() || isDone() || said.includes(i) || said.length >= TILES.length) return;
        said.push(i);
        sceneWord(TILES[i]);
        // each word sung a step higher, like the song she is trying to remember
        if (!cue('vowChord', { step: said.length }) && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        render();
        const next = el.tiles && el.tiles.querySelector('button:not([disabled])');
        if (next) next.focus({ preventScroll: true });
      }
      function unsay() {
        if (isDone() || !said.length) return;
        said.pop();
        cue('tick', { f: 1600, v: 0.06 });
        render();
      }
      function speakVow() {
        if (!vowOpen() || isDone()) return;
        if (!said.length) { feedback(el.vowFeedback, 'Choose the words first.', 'error'); return; }
        const words = said.map((i) => TILES[i]);
        if (words.join(' ') !== VOW.join(' ')) {
          set(KEYS.vowFails, String((parseInt(get(KEYS.vowFails) || '0', 10) || 0) + 1));
          vowHints.fail();
          cue('wrong');
          const full = words.join(' ') === 'YOU WERE NEVER ONLY THE SEEKER';
          feedback(el.vowFeedback, full
            ? 'She tilts her head: those words are true, but they are only the first half. They were never the words he said to her.'
            : 'She listens, and shakes her head slowly. Close, but not hers.', 'error');
          said = [];
          sceneVowWrong();
          render();
          return;
        }
        cue('vowChord', { final: true });
        sceneVow();
        completeStation();
        if (el.rewardBtn) setTimeout(() => el.rewardBtn.focus({ preventScroll: true }), 60);
        say("I said it, Silvia: 'You were always the treasure.' She let go of the disc and lifted the veil herself. Aurelia. Older, a white streak in her hair, lapis under her nails, and the same eyes. She remembers my voice, the fire, the terrace. Not everything. She said her own name slowly, like a word from a language she once spoke. I can't write any more right now.");
      }
      function completeStation() {
        // the star first: once the station is done the inventory counts it from that flag and would never mark it new
        if (typeof window.addRelicToInventory === 'function') window.addRelicToInventory('gilded_star');
        set(KEYS.done, 'true');
        set(KEYS.when, 'true');
        stopPulse();
        if (!cue('win') && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        applyVictory();
        render();
        if (typeof window.updateDesertMapMarkers === 'function') window.updateDesertMapMarkers();
        if (typeof window.refreshLedgerUnlocks === 'function') window.refreshLedgerUnlocks();
        if (typeof window.updatePathTabsUI === 'function') window.updatePathTabsUI();
        justWon = true;
        // the Desert Path is not over yet: its last scene, the farewell at the gates, waits behind Hermes's talk on the Field Wire
        if (window.DesertFarewell) window.DesertFarewell.markPending();
        // once she has lifted the veil, a short film closes the station (the first time), and then the reward rises
        clearTimeout(reward.timer);
        const film = !!(G && cine && !reduced() && get(CINE_OUTRO) !== 'seen');
        reward.timer = setTimeout(() => { if (film) outro(showReward); else showReward(); }, G && !reduced() ? 11600 : 700);
      }
      function endingShots() {
        return [
          { from: { p: [2.7, 1.9, 2.5], l: [0, 1.5, 0.1] }, to: { p: [1.8, 1.75, 1.7], l: [0, 1.55, -0.2] }, dur: 5.5,
            kicker: 'STATION 19', title: 'THE FIRST TRUTH', line: 'Fifty-five years. For a long time, neither of them says a word.' },
          { from: { p: [0.4, 1.4, 3.6], l: [0, 2.2, ALTAR[1]] }, to: { p: [0.2, 2.5, 2.7], l: [0, WALL_H + 2, ALTAR[1]] }, dur: 6,
            line: 'Above the altar the grey light turns to gold. The first truth is told: the eighteenth to the twentieth of December, at the setting of the sun.' },
          { from: { p: [0.5, 2.3, 2.9], l: [0, 2.6, RAD + 6] }, to: { p: [0.15, 1.9, 4.4], l: [0, 3.6, RAD + 10] }, dur: 5.5,
            line: 'At the top of the inner stair the Servant puts out his lamp. In the east, the ruts of the wagons run toward the Stage.' }
        ];
      }
      function outro(then) {
        if (!modalOpen() || modal.classList.contains('closing') || !isDone()) return;
        set(CINE_OUTRO, 'seen');
        cue('whoosh', { dur: 1.6 });
        cine.start(endingShots(), () => {
          if (el.subtitle) el.subtitle.classList.remove('is-on');
          view.snapNext = true;
          if (modalOpen() && !modal.classList.contains('closing')) then();
        }, { fade: true });
      }

      // ---- The satchel (relic-use.js): the key and the lamp on the inner stair, the coin in the door, the pebble for her ----
      const RU = () => window.RelicUse || null;
      const modalOpen = () => modal.style.display !== 'none';
      const stairDone = () => isDone() || isAwake() || (!!get(KEYS.key) && !!get(KEYS.lamp));
      const ARRIVE = "I'm at the bottom of the inner stair, Silvia. The door is sandstone carved with a horizon: three mirrors, eight small sockets. Only the Oracle's sigil opens it. Open your page “The Oracle's Horizon”. Someone is humming behind it.";
      // The way down, once: the locked door of the stair (the Servant's Key), then the dark (the Founders' Lamp, if she found it)
      function stairChain() {
        const ru = RU();
        if (stairDone() || !modalOpen() || busyOverlay()) return;
        if (!ru) { set(KEYS.key, 'turned'); set(KEYS.lamp, 'dark'); render(); return; }
        if (ru.isOpen()) return;
        if (!get(KEYS.key)) {
          if (!ru.has('servant_key')) { set(KEYS.key, 'servant'); stairChain(); return; }
          ru.ask({
            ask: 'The door of the inner stair is locked again, Silvia: every descent is asked for. The old man is watching my hands. What opens it?',
            want: 'servant_key',
            wrong: {
              servant_coin: 'Not the coin. I think its turn comes further down.',
              founders_lamp: 'A lamp for the dark, yes. First the lock.',
              tuning_pebble: 'Not the pebble. That one I keep for someone.',
              gilded_feather: 'A feather will not turn a lock of bronze, Silvia.'
            },
            cancel: 'Let the Servant open it',
            onRight: () => {
              set(KEYS.key, 'turned'); ru.spend('servant_key', { silent: true });
              cue('click'); react('nod');
              subtitle('The bronze key turns in the lock of the inner stair, as if it had been waiting. The Servant takes it back with a nod.', 4.6, 'act');
              setTimeout(stairChain, reduced() ? 300 : 2400);
            },
            onCancel: () => {
              set(KEYS.key, 'servant'); ru.spend('servant_key', { silent: true });
              subtitle('The Servant opens the door with his own ring of keys, and holds out his palm for the one he lent.', 4.6, 'act');
              setTimeout(stairChain, reduced() ? 300 : 2400);
            }
          });
          return;
        }
        if (!get(KEYS.lamp)) {
          if (!ru.has('founders_lamp')) { set(KEYS.lamp, 'dark'); say(ARRIVE + coinLine()); render(); return; }
          ru.ask({
            ask: 'This time he stays at the top with his lamp: she receives me, not him. The stair is dark, Silvia. Have we still got a lamp of our own?',
            want: 'founders_lamp',
            wrong: {
              flint_tinder: 'A spark, and nothing to feed it.',
              signal_mirror: 'A mirror needs a light to throw. Down there, there is none.',
              spyglass_lens: 'There is nothing to see down there yet. That is the trouble.'
            },
            cancel: 'Go down by touch',
            onRight: () => {
              set(KEYS.lamp, 'lit'); ru.spend('founders_lamp', { silent: true });
              if (hints && hints.grant) hints.grant('s19-disc', 1);
              cue('flame', { dur: 1.4 }); react('wonder');
              subtitle('The Servant tips a little oil from his own lamp into the founders’ lamp. It catches at once.', 4.6, 'act');
              say("The founders' lamp burns again, Silvia, and the whole stair lights up: three gold stars painted on blue, Polaris, Capella, Aldebaran. I left it on the last step. Now the door: sandstone carved with a horizon, three mirrors, eight sockets. Only the Oracle's sigil opens it. Open your page “The Oracle's Horizon”. Someone is humming behind it." + coinLine());
              render();
            },
            onCancel: () => { set(KEYS.lamp, 'dark'); say(ARRIVE + coinLine()); render(); }
          });
        }
      }
      // The Servant's coin has the half-lit disc on one face, and the slab has the same disc, hollow, over its sockets
      const coinWaits = () => { const ru = RU(); return !!ru && !isAwake() && !isDone() && stairDone() && get(KEYS.coin) !== 'set' && ru.has('servant_coin'); };
      const coinLine = () => (coinWaits() ? " And there is a small hollow disc cut over the sockets, the size of my thumb." : '');
      function setCoin() {
        const ru = RU();
        if (get(KEYS.coin) === 'set') return;
        set(KEYS.coin, 'set');
        if (ru) ru.spend('servant_coin', { silent: true });
        if (hints && hints.grant) hints.grant('s19-sigil', 1);
        cue('scaleChime', { loaded: true }); cue('shimmer', { deg: 10 }); react('nod');
        subtitle('The coin clicks into the hollow disc. For a breath, a thread of light runs from each beacon across the three mirrors.', 5, 'act');
        say("It fits, Silvia. And I remember the old man's last word about it: 'Do not read a beacon where it stands.' Each one has to cross the three mirrors first.");
        render();
      }
      function askCoin() {
        const ru = RU();
        if (!ru || ru.isOpen() || !coinWaits()) return;
        ru.ask({
          ask: 'There is a half-lit disc cut into the slab, Silvia, hollow, the size of my thumb. What have we got that would fit?',
          want: 'servant_coin',
          wrong: {
            order_wax_seal: 'The Order’s sign, yes, but wax would crumble in stone.',
            statue_seal: 'Too wide. That seal belongs to the stone keepers.',
            tuning_pebble: 'Not the pebble. That one I keep for someone.',
            signal_mirror: 'Too big for the hollow, and I will not leave my mirror in a door.'
          },
          onRight: setCoin
        });
      }
      // The pebble she once hid in the pillar of Cairn IV: back in her hands it brings one word of the song
      const pebbleWaits = () => { const ru = RU(); return !!ru && get(KEYS.when) === 'true' && !isDone() && get(KEYS.pebble) !== 'given' && ru.has('tuning_pebble'); };
      function givePebble() {
        const ru = RU();
        if (get(KEYS.pebble) === 'given') return;
        set(KEYS.pebble, 'given');
        if (ru) ru.spend('tuning_pebble', { silent: true });
        vowHints.grant ? vowHints.grant(1) : (hints && hints.grant && hints.grant('s19-vow', 1));
        cue('starAlign', { count: 2 }); oracleDoes('nod'); react('wonder');
        subtitle('She takes the painted pebble in both hands and holds it to her ear, like a shell. Then, very softly: “…always…”', 6, 'act');
        say("She knew it at once, Silvia. She held it to her ear and said one word: 'always'. It is one of the words she is looking for.");
        render();
      }
      function askPebble() {
        const ru = RU();
        if (!ru || ru.isOpen() || !pebbleWaits()) return;
        ru.ask({
          ask: 'She is reaching for a song she has lost, Silvia. I am carrying something of hers. Which is it?',
          want: 'tuning_pebble',
          who: 'Hermes asks',
          wrong: {
            gilded_feather: 'Gold, yes. But that one came from the Alps, not from her hands.',
            red_cord: 'The cord is the Servant’s blessing. Not hers.',
            signal_mirror: 'The mirror answered her light. It is not what she lost.',
            surveyor_compass: 'My compass, Silvia. She would only tell me it is two degrees off.'
          },
          onRight: givePebble
        });
      }

      // ---- The reward: the disc set true and the first truth, the vow, the star, the Ledger lines and glyphs, what the satchel gave ----
      const reward = { box: null, back: null, timer: 0 };
      const rewardOpen = () => !!reward.box && !reward.box.hidden;
      function rewardDisc() {
        let out = '';
        [52, 40, 28, 16].forEach((r) => { out += '<circle class="oracle-rw-ring" cx="0" cy="0" r="' + r + '"/>'; });
        for (let k = 0; k < 8; k++) { const [x1, y1] = at(k + 0.5, 16), [x2, y2] = at(k + 0.5, 52); out += '<line class="oracle-rw-spoke" x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '"/>'; }
        for (let k = 0; k < 8; k++) for (let ring = 0; ring < 3; ring++) {
          const [x, y] = at(k, R[ring]);
          out += '<text class="oracle-rw-letter" style="--t:' + (0.8 + (k * 3 + ring) * 0.09).toFixed(2) + 's" x="' + x.toFixed(1) + '" y="' + (y + 2.2).toFixed(1) + '">' + RINGS[ring][k] + '</text>';
        }
        return '<svg viewBox="-58 -58 116 116" role="img" aria-label="The brass disc of 24 sightings set true: December eighteen to twenty">' + out + '<circle class="oracle-rw-jewel" cx="0" cy="0" r="7"/></svg>';
      }
      const stat = (n, one, many) => '<div><b>' + n + '</b><span>' + (n === 1 ? one : many) + '</span></div>';   // the reward's counts, singular when there was only one
      function showReward() {
        clearTimeout(reward.timer);
        const body = modal.querySelector('.chasm3d-body');
        if (!body || !isDone() || !modalOpen()) return;
        if (!reward.box) {
          reward.box = document.createElement('div');
          reward.box.className = 'chasm3d-reward oracle-reward';
          reward.box.setAttribute('role', 'dialog');
          reward.box.setAttribute('aria-label', "Your reward for the Oracle's Horizon");
          reward.box.hidden = true;
          body.appendChild(reward.box);
          reward.box.addEventListener('pointerdown', (e) => { if (!(e.target.closest && e.target.closest('button'))) reward.box.classList.add('is-fast'); });
          reward.box.addEventListener('click', (e) => {
            const relic = e.target.closest && e.target.closest('[data-relic]');
            if (relic && typeof window.openItemAcquiredModal === 'function') { justWon = false; relic.classList.remove('is-new'); window.openItemAcquiredModal({ id: relic.getAttribute('data-relic') }); }
          });
        }
        const num = (k) => parseInt(get(k) || '0', 10) || 0;
        const vowFails = num(KEYS.vowFails);
        const words = VOW.map((w, i) => '<span class="drw-word" style="--t:' + (3.9 + i * 0.28).toFixed(2) + 's">' + w + '</span>').join(' ');
        const gave = [];
        if (get(KEYS.key)) gave.push(['item_servant_key.png', "The Servant's Key", get(KEYS.key) === 'turned' ? 'It turned in the lock of the inner stair.' : 'Back on the old man’s ring.']);
        if (get(KEYS.lamp) === 'lit') gave.push(['item_founders_lamp.png', "The Founders' Lamp", 'It burns on the last step of the inner stair.']);
        if (get(KEYS.coin) === 'set') gave.push(['item_servant_coin.png', "The Servant's Coin", 'Set in the Oracle’s door.']);
        if (get(KEYS.pebble) === 'given') gave.push(['item_tuning_pebble.png', 'The Tuning Pebble', 'Back in her hands.']);
        const spent = gave.length ? '<div class="rw-label drw-label">The satchel gave</div><ul class="drw-spent">' + gave.map((g) => '<li><img src="./assets/items/' + g[0] + '" alt=""><span><b>' + g[1] + '</b>' + g[2] + '</span></li>').join('') + '</ul>' : '';
        const glyphs = $('oracle-glyph-src');
        reward.box.innerHTML = '<div class="rw-rays" aria-hidden="true"></div>'
          + '<div class="rw-sparks" aria-hidden="true">' + Array.from({ length: 18 }, (_, i) => '<i style="--a:' + ((i * 360 / 18) | 0) + 'deg;--d:' + (120 + (i % 5) * 36) + 'px;--t:' + (0.9 + (i % 4) * 0.2).toFixed(2) + 's"></i>').join('') + '</div>'
          + '<div class="chasm3d-reward-card">'
          + "<div class=\"chasm3d-reward-kicker\">Station 19 · The Oracle's Horizon</div>"
          + '<h3 class="chasm3d-reward-title">The Oracle Remembers</h3>'
          + '<p class="rw-sub">The horizon was sealed, the disc told the first truth, and Hermes said the vow. She lifted the veil herself: Aurelia, alive.</p>'
          + '<div class="rw-grid">'
          + '<section class="rw-map oracle-rw-map" aria-label="The disc of 24 sightings, set true">'
          + '<div class="rw-label">The disc of 24 sightings</div>'
          + rewardDisc()
          + '<div class="oracle-rw-when">The First Truth · the WHEN<strong>18 – 20 December</strong><small>at the setting of the sun</small></div>'
          + '<div class="drw-words oracle-rw-weighed" aria-label="Weighed on the balance: FEAR, LUX, ERA">' + RIDDLES.map((r, i) => '<span class="drw-word" style="--t:' + (3.5 + i * 0.2).toFixed(2) + 's">' + r.word + '</span>').join('<u aria-hidden="true">·</u>') + '</div>'
          + '<div class="drw-words" aria-label="You were always the treasure">' + words + '</div>'
          + '<div class="chasm3d-reward-stats">'
          + stat(num(KEYS.turns), 'turn of the rings', 'turns of the rings')
          + stat(num(KEYS.weighFails), 'unsettled weighing', 'unsettled weighings')
          + stat(vowFails + 1, 'try at the vow', 'tries at the vow')
          + stat(num(KEYS.fails) + 1, 'sigil try', 'sigil tries')
          + '</div>'
          + (vowFails === 0 ? '<div class="rw-flawless">✦ The vow, at the first breath ✦</div>' : '')
          + '</section>'
          + '<section class="rw-loot">'
          + '<div class="drw-relics">'
          + '<button type="button" class="drw-relic' + (justWon ? ' is-new' : '') + '" data-relic="gilded_star" aria-label="The Gilded Star: open the card"><span class="drw-pic"><img src="./assets/items/item_gilded_star.webp" alt="" width="140" height="140"></span><span class="drw-name"><b>The Gilded Star</b><small>She painted it for you</small></span></button>'
          + '<div class="oracle-rw-glyphbox"><div class="rw-label">Two new glyphs</div><div class="oracle-rw-glyphs">' + (glyphs ? glyphs.innerHTML : '') + '</div></div>'
          + '</div>'
          + '<div class="drw-eqs">'
          + '<div class="rw-ledger"><div class="rw-ledger-text"><div class="rw-ledger-kicker">On the back of the disc, in a hand Hermes knows</div><div class="rw-ledger-title">The Line of the Heart</div><div class="rw-eq" aria-label="I plus E equals 12"><i>I</i><u>+</u><i>E</i><u>=</u><b>12</b></div><p>A line for your Cipher Ledger.</p></div></div>'
          + '<div class="rw-ledger"><div class="rw-ledger-text"><div class="rw-ledger-kicker">Beneath it, the same hand</div><div class="rw-ledger-title">The Line of the Shared Cell</div><div class="rw-eq" aria-label="I plus J equals 18"><i>I</i><u>+</u><i>J</i><u>=</u><b>18</b></div><p>Both lines are now in your Ledger.</p></div></div>'
          + '</div>'
          + spent
          + '<div class="rw-next">Next · Hermes on the Field Wire</div>'
          + '</section></div>'
          + '<div class="chasm3d-reward-actions">'
          + '<button type="button" class="chasm3d-reward-wire">📻 Hermes is calling on the Field Wire</button>'
          + '<button type="button" class="chasm3d-btn chasm3d-reward-stay">Stay with them</button>'
          + '</div></div>';
        if (!rewardOpen()) reward.back = document.activeElement;
        reward.box.hidden = false;
        reward.box.scrollTop = 0;
        reward.box.classList.remove('is-fast', 'is-on');
        void reward.box.offsetWidth;
        reward.box.classList.add('is-on');
        if (!cue('shimmer', { deg: 21 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        const goBtn = reward.box.querySelector('.chasm3d-reward-wire'), stayBtn = reward.box.querySelector('.chasm3d-reward-stay');
        if (goBtn) goBtn.addEventListener('click', () => { hideReward(true); leaveForWire(); });
        if (stayBtn) stayBtn.addEventListener('click', () => hideReward());
        if (goBtn) goBtn.focus({ preventScroll: true });
      }
      function hideReward(quietly) {
        clearTimeout(reward.timer);
        if (!rewardOpen()) return;
        reward.box.hidden = true;
        const back = reward.back; reward.back = null;
        if (quietly) return;
        const to = back && document.contains(back) && back.offsetParent ? back : el.rewardBtn;
        if (to && to.focus) to.focus({ preventScroll: true });
      }
      function applyVictory() {
        if (el.keyInput) { el.keyInput.value = SIGIL; el.keyInput.disabled = true; }
        if (el.speak) el.speak.disabled = true;
      }

      // ---- Part I: the sigil from Sheet 18A ----
      function speakSigil() {
        if (isAwake()) return;
        const typed = letters(el.keyInput && el.keyInput.value);
        if (!typed) { feedback(el.keyFeedback, 'Type the eight letters from the page “The Oracle\'s Horizon”.', 'error'); return; }
        if (typed !== SIGIL) {
          set(KEYS.fails, String((parseInt(get(KEYS.fails) || '0', 10) || 0) + 1));
          if (!cue('wrong') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
          feedback(el.keyFeedback, 'The door stays shut. Send the eight beacons across the mirrors on the page “The Oracle\'s Horizon” again.', 'error');
          sigilHints.fail();
          return;
        }
        set(KEYS.awake, 'true');
        sceneSigil();
        cue('stone', { dur: 2.6 });   // the sandstone door of the inner chamber
        if (!cue('reveal') && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        if (el.keyInput) { el.keyInput.value = SIGIL; el.keyInput.disabled = true; }
        if (el.speak) el.speak.disabled = true;
        feedback(el.keyFeedback, 'OVERTURE. The horizon is sealed, and the door of the inner chamber opens.', 'ok');
        say("OVERTURE, and the door sank into the floor, Silvia. A round chamber, grey light on a stone altar. And her: veiled, hooded, silent. She holds up a brass disc. My disc, Silvia: twenty-four sightings, three rings, every ring crooked. She turns it for me to read.");
        render();
        const b = el.ringBtns[0] && el.ringBtns[0][1];
        if (b) setTimeout(() => b.focus({ preventScroll: true }), 60);
      }

      function render() {
        const awake = isAwake(), done = isDone(), wRead = whenRead(), dTrue = discTrue();
        sigilHints.refresh(); discHints.refresh(); weighHints.refresh(); vowHints.refresh();
        drawDisc();
        drawSky();
        drawTiles();
        el.ringBtns.forEach((pair) => pair.forEach((b) => { if (b) b.disabled = !awake || wRead; }));
        el.ringLabels.forEach((n, ring) => {
          if (!n) return;
          n.textContent = STARS[ring].ring + ' · ' + STARS[ring].name + (awake ? ' → ' + SPOKE_NAMES[starSpoke(ring)] : '') + (awake && rot[ring] === 0 ? ' ✓' : '');
          n.classList.toggle('is-true', awake && rot[ring] === 0);
        });
        // the weighing: her riddle, the balance, the word and its weight, and the light that is leaving
        const wg = awake && dTrue && !wRead, rd = riddle(), found = wordFound();
        if (el.weighPanel) el.weighPanel.style.display = wg ? '' : 'none';
        if (wg && rd) {
          if (el.verse) {
            el.verse.textContent = '';
            const head = document.createElement('div'); head.className = 'oracle-verse-head';
            head.textContent = ['I', 'II', 'III'][weighStep()] + ' · She sings of ' + rd.name;
            el.verse.appendChild(head);
            rd.verse.concat(numOf(KEYS.wordFails) >= 3 && !found ? [rd.extra] : []).forEach((ln) => { const p = document.createElement('p'); p.textContent = '“' + ln + '”'; el.verse.appendChild(p); });
            if (numOf(KEYS.wordFails) >= 6 && !found) { const p = document.createElement('p'); p.className = 'oracle-verse-help'; p.textContent = 'Hermes, under his breath: “It begins with ' + rd.word.charAt(0) + '.”'; el.verse.appendChild(p); }
          }
          if (el.wordRow) el.wordRow.style.display = found || light.gone ? 'none' : '';
          if (el.weightRow) el.weightRow.style.display = found && !light.gone ? '' : 'none';
          if (el.moonBtn) el.moonBtn.hidden = !light.gone;
          if (el.verse) el.verse.style.display = light.gone ? 'none' : '';   // in the dark there is only the moon to wait for
          if (bal.state === 'idle' && found) bal.state = 'loaded';
          drawBalance();
          drawLight();
        }
        if (el.dateSlots) el.dateSlots.forEach((n, k) => { const ok = wRead || weighStep() > k; n.textContent = ok ? String(RIDDLES[k].weight) : '?'; n.classList.toggle('is-set', ok); });
        if (el.dateBox) el.dateBox.style.display = awake && dTrue && !wRead ? '' : 'none';
        const hRead = hourRead(), vOpen = wRead && hRead;
        if (el.when) el.when.style.display = wRead ? '' : 'none';
        if (el.whenHour) el.whenHour.hidden = !hRead;
        if (el.hourBox) el.hourBox.hidden = !(awake && wRead && !hRead && !done);
        if (el.unsay) el.unsay.disabled = !vOpen || done || !said.length;
        if (el.vow) el.vow.disabled = !vOpen || done;
        if (el.status) {
          const n = rot.filter((r) => r === 0).length;
          el.status.textContent = done ? '✦ She remembers' : !awake ? 'The door is shut' : wRead ? (hRead ? 'The vow' : 'The hour') : dTrue ? 'The weighing · ' + weighStep() + ' of 3 words' : n + ' of 3 stars true';
        }
        if (el.discGame) el.discGame.classList.toggle('is-locked', !awake);
        if (el.discInner) el.discInner.inert = !awake;
        if (el.vowGame) el.vowGame.classList.toggle('is-locked', !vOpen);
        if (el.vowInner) el.vowInner.inert = !vOpen;
        if (el.sigilCard) el.sigilCard.classList.toggle('is-collapsed', awake);
        if (awake && el.keyFeedback && !el.keyFeedback.textContent) feedback(el.keyFeedback, 'Sigil spoken: ' + SIGIL + ' ✓', 'ok');
        if (el.hint) {
          let hint = '';
          if (!done && vOpen && get(KEYS.vowHint) === 'true') hint = '✦ Hermes: they are the words you sent me from the cliffs, the night the storm began. Only the last five.';
          else if (!done && awake && !wRead && get(KEYS.discHint) === 'true') hint = '✦ Hermes: turn each ring until its little star points the same way as that star in the sky beside it. Then read north first, rim to heart, and go clockwise.';
          el.hint.style.display = hint ? '' : 'none';
          el.hint.textContent = hint;
        }
        if (el.victory) el.victory.style.display = done ? '' : 'none';
        if (el.coinBtn) el.coinBtn.hidden = !coinWaits();
        if (el.pebbleBtn) el.pebbleBtn.hidden = !pebbleWaits();
        // the sigil waits until Hermes has come down the inner stair
        if (el.keyInput && !awake) el.keyInput.disabled = !stairDone();
        if (el.speak && !awake) el.speak.disabled = !stairDone();
        if (el.stairBtn) el.stairBtn.hidden = stairDone();
        // the panel shows the part she is in; the scene shows the rest
        if (el.discGame) el.discGame.style.display = done ? 'none' : '';
        if (el.ringCtrls) el.ringCtrls.style.display = wRead || dTrue ? 'none' : '';
        if (el.vowGame) el.vowGame.style.display = awake && !done ? '' : 'none';
        syncWorld();
        mood();
      }
      // the sanctum music fills as the disc comes true and the vow is found
      function mood() {
        const amb = window.EclipseAmbience;
        if (!amb || !amb.intensity) return;
        const awake = isAwake(), wRead = whenRead();
        amb.intensity(isDone() ? 0.6 : wRead ? 0.5 + 0.02 * said.length : awake ? 0.35 + 0.04 * rot.filter((r) => r === 0).length : 0.3);
      }

      // ---- The inner chamber of Tower II in 3D. North is -z; the door is in the south wall; Hermes faces -z at yaw 0 ----
      const P = window.EclipsePaint, SC = window.EclipseScenery;
      const RAD = 6.4, WALL_H = 6.6, DOOR_W = 2.4, DOOR_H = 3.3, DR = 0.36;
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const ease = (u) => u * u * (3 - 2 * u);
      const faceYaw = (dx, dz) => Math.atan2(-dx, -dz);
      const SPOT_OUT = [-0.55, RAD + 1.6], SPOT_IN = [0, 1.25], ORACLE = [0, -1.0], ALTAR = [0, -2.7];
      const RING_R = [[0.7, 0.98], [0.46, 0.7], [0.22, 0.46]];   // each ring's band, as a share of the disc's radius
      let G = null, raf = 0, lastT = 0, cine = null, howtoPage = 0;
      const view = { snapNext: true, phase: '', sigilT: 0, endT: 0, hover: -1, endTimers: [] };
      const busyOverlay = () => (cine && cine.active) || (el.howto && !el.howto.hidden) || !!(window.RelicUse && window.RelicUse.isOpen());
      const ringTrue = (r) => rot[r] === 0;

      // ---- The engraved rings: brass with dark letters, and the same letters in white for when the disc shines ----
      function ringTextures(ring) {
        const draw = (glow) => P.canvasTex(512, 512, (g, w) => {
          g.clearRect(0, 0, w, w);
          const c = w / 2, [r0, r1] = RING_R[ring].map((f) => f * c), fs = [44, 38, 30][ring], mid = (r0 + r1) / 2 + fs * 0.3;
          if (!glow) {
            const gr = g.createRadialGradient(c, c, r0, c, c, r1);
            const tone = ['#9a7434', '#8a6630', '#a27a38'][ring];
            gr.addColorStop(0, '#5a4018'); gr.addColorStop(0.12, tone); gr.addColorStop(0.88, tone); gr.addColorStop(1, '#4a3412');
            g.fillStyle = gr; g.beginPath(); g.arc(c, c, r1, 0, Math.PI * 2); g.arc(c, c, r0, 0, Math.PI * 2, true); g.fill();
            g.strokeStyle = 'rgba(40,24,8,0.85)'; g.lineWidth = 3;
            [r0 + 1.5, r1 - 1.5].forEach((r) => { g.beginPath(); g.arc(c, c, r, 0, Math.PI * 2); g.stroke(); });
            g.lineWidth = 1.6;
            for (let k = 0; k < 8; k++) {   // the spokes run between the letters
              const a = (k + 0.5) * Math.PI / 4;
              g.beginPath(); g.moveTo(c + Math.sin(a) * r0, c - Math.cos(a) * r0); g.lineTo(c + Math.sin(a) * r1, c - Math.cos(a) * r1); g.stroke();
            }
          }
          g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 ' + fs + 'px Cinzel, Georgia, serif';
          for (let k = 0; k < 8; k++) {
            const a = k * Math.PI / 4;
            g.save(); g.translate(c + Math.sin(a) * mid, c - Math.cos(a) * mid);
            if (!glow) { g.fillStyle = 'rgba(255,230,170,0.4)'; g.fillText(RINGS[ring][k], 0, 2); }
            g.fillStyle = glow ? '#fff' : '#24160a'; g.fillText(RINGS[ring][k], 0, 0);
            g.restore();
          }
          // the ring's star, gilded on its letter's own spoke, just inside the letter
          const rs = [12, 11, 10][ring], a = STARS[ring].spoke * Math.PI / 4, sr = r0 + rs + 4;
          g.save(); g.translate(c + Math.sin(a) * sr, c - Math.cos(a) * sr);
          if (!glow) { const halo = g.createRadialGradient(0, 0, 0, 0, 0, rs * 1.6); halo.addColorStop(0, 'rgba(255,240,170,0.9)'); halo.addColorStop(1, 'rgba(255,240,170,0)'); g.fillStyle = halo; g.beginPath(); g.arc(0, 0, rs * 1.6, 0, Math.PI * 2); g.fill(); }
          g.beginPath();
          for (let i = 0; i < 10; i++) { const b = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? rs * 0.42 : rs; g.lineTo(rr * Math.cos(b), rr * Math.sin(b)); }
          g.closePath(); g.fillStyle = glow ? '#fff' : '#ffd84a'; g.fill();
          if (!glow) { g.strokeStyle = '#5a1c04'; g.lineWidth = 2; g.stroke(); }
          g.restore();
        });
        return { map: draw(false), glow: draw(true) };
      }
      // the door of the inner chamber: a horizon, three mirrors standing on it, eight sockets along the bottom
      function doorTexture() {
        return P.canvasTex(512, 704, (g, w, h) => {
          g.fillStyle = '#b08a62'; g.fillRect(0, 0, w, h);
          const r = P.rng(1919);
          for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '90,60,36' : '230,200,160') + ',' + (0.05 + r() * 0.1) + ')'; g.fillRect(r() * w, r() * h, 2 + r() * 18, 1 + r() * 3); }
          const cut = (fn) => { g.strokeStyle = 'rgba(255,236,200,0.4)'; fn(2); g.strokeStyle = 'rgba(40,22,10,0.9)'; fn(0); };
          g.lineCap = 'round';
          cut((d) => { g.lineWidth = 6; g.strokeRect(24 + d, 24 + d, w - 48, h - 48); });
          // the half-lit disc of the Oracle over the horizon
          cut((d) => { g.lineWidth = 5; g.beginPath(); g.arc(w / 2 + d, 150 + d, 62, 0, Math.PI * 2); g.stroke(); });
          g.fillStyle = 'rgba(40,22,10,0.55)'; g.beginPath(); g.arc(w / 2, 150, 60, Math.PI / 2, Math.PI * 1.5); g.fill();
          cut((d) => { g.lineWidth = 5; g.beginPath(); g.moveTo(48 + d, 330 + d); g.lineTo(w - 48 + d, 330 + d); g.stroke(); });
          // three mirrors standing on the horizon, at their slants
          [[150, -0.5], [256, 0.45], [362, -0.35]].forEach(([x, a]) => cut((d) => {
            g.lineWidth = 9; g.beginPath(); g.moveTo(x + Math.sin(a) * -70 + d, 330 - Math.cos(a) * 70 + d - 70); g.lineTo(x + Math.sin(a) * 30 + d, 330 - Math.cos(a) * -30 + d - 70); g.stroke();
          }));
          // rays of the eight beacons crossing from west to east
          g.setLineDash([10, 12]);
          cut((d) => { g.lineWidth = 2.5; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(52 + d, 400 + k * 30 + d); g.lineTo(w - 52 + d, 380 + k * 34 + d); g.stroke(); } });
          g.setLineDash([]);
          // the eight sockets (their stones are lit by the sigil)
          cut((d) => { g.lineWidth = 4; for (let k = 0; k < 8; k++) { g.beginPath(); g.arc(80 + k * 50.3 + d, 600 + d, 17, 0, Math.PI * 2); g.stroke(); } });
        });
      }

      function buildWorld() {
        const T = window.THREE;
        if (!T || !P || !SC || !el.canvas) return null;
        let renderer;
        try { renderer = new T.WebGLRenderer({ canvas: el.canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
        const lowPower = (navigator.hardwareConcurrency || 4) <= 4;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.75));
        renderer.outputEncoding = T.sRGBEncoding;
        if (T.ReinhardToneMapping) { renderer.toneMapping = T.ReinhardToneMapping; renderer.toneMappingExposure = 1.08; }
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        const scene = new T.Scene();
        scene.background = new T.Color(0x03040a);
        scene.fog = new T.Fog(0x05060c, 14, 40);
        const camera = new T.PerspectiveCamera(50, 16 / 10, 0.05, 300);
        const paint = SC.paint();
        const glowTex = P.canvasTex(64, 64, (g, w) => {
          const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
          gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
        });
        const glow = (color) => new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        const solid = (geo, mat, x, y, z, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; (parent || scene).add(m); return m; };

        // ---- Light: the grey hour before dawn falls through the opening in the roof; oil lamps burn in the niches ----
        const hemi = new T.HemisphereLight(0x5a6a9a, 0x140c08, 0.2);
        scene.add(hemi);
        const holeY = WALL_H + RAD * Math.cos(0.22) * 0.5;
        const A = new T.Vector3(ALTAR[0], 1.0, ALTAR[1]), Hh = new T.Vector3(0, holeY, 0), up = Hh.clone().sub(A);
        const beamLight = new T.SpotLight(0xb8c4e8, 1.5, 24, 0.2, 0.55, 1.2);
        beamLight.position.copy(Hh).addScaledVector(up, 0.25);
        beamLight.target.position.copy(A).addScaledVector(up, -0.1);
        beamLight.castShadow = true;
        beamLight.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
        beamLight.shadow.bias = -0.0006;
        scene.add(beamLight); scene.add(beamLight.target);
        const lamps = [1, 3, 6, 8].map((k, i) => {
          const a = (k + 0.5) * Math.PI * 2 / 10 + Math.PI, x = Math.sin(a) * (RAD - 0.3), z = Math.cos(a) * (RAD - 0.3);
          const l = new T.PointLight(0xffa654, 0.9, 7, 1.8); l.position.set(x, 1.95, z); scene.add(l);
          const f = new T.Sprite(new T.SpriteMaterial({ map: SC.tex.flame(), color: 0xffc070, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
          f.scale.set(0.16, 0.3, 1); f.position.set(x, 1.86, z); scene.add(f);
          return { l, f, ph: i * 1.7, x, z };
        });

        // ---- The round chamber, cut in the rock under Tower II: a paved floor with a brass compass let into it, dressed sandstone
        // below, the living rock above, a painted dome with its opening. Every piece of wall faces the room only: when she pulls
        // the camera back through a wall, the stone in front of it is not drawn (as before) ----
        const TAU = Math.PI * 2, ARC = Math.PI / 36, live = [];   // live: what moves or changes colour, called every frame
        const rep = (t, rx, ry) => { const c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(rx, ry); return c; };
        const sorted = (l) => l.sort((p, q) => p - q).filter((v, i, s) => !i || v - s[i - 1] > 1e-4);
        const geoOf = (pos, nor, uv, idx, col) => {
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
          g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
          g.setIndex(idx);
          return g;
        };
        // a stretch of round wall seen from inside. `holes` are openings left out, each [angle, half width, bottom, top];
        // `tile` is the size in metres of one tile of its texture; `shade(y)` darkens the stone by its height
        function wallGeo(r, y0, y1, a0, a1, holes, tile, shade) {
          const cuts = [a0, a1], rows = [y0, y1], pos = [], nor = [], uv = [], col = [], idx = [];
          holes.forEach(([a, hw, b, t]) => { cuts.push(a - hw, a + hw); rows.push(b, t); });
          for (let a = Math.ceil(a0 / ARC) * ARC; a < a1; a += ARC) cuts.push(a);
          for (let y = y0 + 0.7; y < y1; y += 0.7) rows.push(y);
          const as = sorted(cuts).filter((a) => a >= a0 - 1e-6 && a <= a1 + 1e-6), ys = sorted(rows).filter((y) => y >= y0 - 1e-6 && y <= y1 + 1e-6);
          as.forEach((a) => ys.forEach((y) => {
            const k = shade ? shade(y) : 1;
            pos.push(Math.sin(a) * r, y, Math.cos(a) * r); nor.push(-Math.sin(a), 0, -Math.cos(a)); uv.push(a * r / tile[0], y / tile[1]); col.push(k, k, k);
          }));
          for (let i = 0; i < as.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
            const am = (as[i] + as[i + 1]) / 2, ym = (ys[j] + ys[j + 1]) / 2;
            if (holes.some(([a, hw, b, t]) => Math.abs(am - a) < hw && ym > b && ym < t)) continue;
            const p = i * ys.length + j, q = p + ys.length;
            idx.push(p, p + 1, q, q, p + 1, q + 1);
          }
          return geoOf(pos, nor, uv, idx, col);
        }
        // a flat ring of paving: its stones run round the room, `around` tiles of the texture in a full turn and `across` from edge to edge
        function ringGeo(r0, r1, a0, a1, around, across) {
          const n = Math.max(2, Math.ceil((a1 - a0) / ARC)), pos = [], nor = [], uv = [], col = [], idx = [];
          for (let i = 0; i <= n; i++) {
            const a = a0 + (a1 - a0) * i / n;
            [r0, r1].forEach((r, k) => { pos.push(Math.sin(a) * r, 0, Math.cos(a) * r); nor.push(0, 1, 0); uv.push(a / TAU * around, k * across); col.push(1, 1, 1); });
            if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
          }
          return geoOf(pos, nor, uv, idx, col);
        }
        // a block of stone against the wall, with no back; placed by `round`, its own +z looks away from the middle of the room
        const openBox = (w, h, d) => { const g = new T.BoxGeometry(w, h, d), ix = Array.from(g.index.array); ix.splice(24, 6); g.setIndex(ix); g.clearGroups(); return g; };
        const spot = new T.Object3D();
        const onWall = (o, a, r, y) => { o.position.set(Math.sin(a) * r, y, Math.cos(a) * r); o.rotation.y = a; return o; };
        // the same piece many times round the wall, in one draw: each place is [angle, radius, height]
        function round(geo, mat, places) {
          const m = new T.InstancedMesh(geo, mat, places.length);
          places.forEach(([a, r, y], i) => { onWall(spot, a, r, y).updateMatrix(); m.setMatrixAt(i, spot.matrix); });
          m.frustumCulled = false; m.receiveShadow = true; scene.add(m);
          return m;
        }
        const flagTex = P.canvasTex(128, 128, (g, w) => {
          g.fillStyle = '#b8aa98'; g.fillRect(0, 0, w, w);
          const r = P.rng(919);
          for (let i = 0; i < 240; i++) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '60,50,40' : '230,220,200') + ',' + (0.05 + r() * 0.12) + ')'; g.beginPath(); g.arc(r() * w, r() * w, 1 + r() * 6, 0, Math.PI * 2); g.fill(); }
          g.strokeStyle = 'rgba(36,26,18,0.7)'; g.lineWidth = 3; g.strokeRect(0, 0, w, w);
        });
        flagTex.wrapS = flagTex.wrapT = T.RepeatWrapping; flagTex.repeat.set(7, 7);
        // the floor: a round of old flagstones under the compass, then courses of cut stone running round it, with two rings of brass
        const mas = SC.tex.masonry(19, 6, 4), cut = { map: rep(mas.map, 1, 1), bumpMap: rep(mas.bump, 1, 1) };
        const paveMat = paint(Object.assign({ bumpScale: 0.6, color: 0x72645a }, cut)), edgeMat = paint(Object.assign({ bumpScale: 0.6, color: 0x54483e }, cut));
        const inlayMat = paint({ color: 0xb08a40, emissive: 0x2a1a06 }, 0xffe0a0, 0.3);
        const fd = SC.tex.flagDisc(5);
        const floor = new T.Mesh(new T.CircleGeometry(1.56, 48), paint({ map: fd.map, bumpMap: fd.bump, bumpScale: 1.2, color: 0x7a6c5e }));
        floor.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = 0.5 + (v - 0.5) * 0.8; });   // (the rim of that picture is cut ragged: the middle of it only)
        floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
        [[1.56, 3.5, 6, 0.5, paveMat], [3.5, 5.4, 10, 0.5, paveMat], [5.4, RAD + 0.2, 14, 1 / 6, edgeMat], [1.5, 1.56, 1, 1, inlayMat], [5.36, 5.42, 1, 1, inlayMat]].forEach(([r0, r1, around, across, mat], i) => {
          const m = new T.Mesh(ringGeo(r0, r1, 0, TAU, around, across), mat);
          m.position.y = i > 2 ? 0.004 : 0; m.receiveShadow = true; scene.add(m);
        });
        const roseTex = P.canvasTex(256, 256, (g, w) => {
          g.clearRect(0, 0, w, w);
          const c = w / 2;
          g.strokeStyle = '#d9b060'; g.fillStyle = '#d9b060'; g.lineWidth = 3;
          g.beginPath(); g.arc(c, c, 110, 0, Math.PI * 2); g.stroke();
          g.lineWidth = 1.5; g.beginPath(); g.arc(c, c, 96, 0, Math.PI * 2); g.stroke();
          for (let k = 0; k < 8; k++) {
            const a = k * Math.PI / 4, l = k % 2 ? 60 : 92;
            g.beginPath(); g.moveTo(c + Math.sin(a) * l, c - Math.cos(a) * l); g.lineTo(c + Math.sin(a + 0.3) * 14, c - Math.cos(a + 0.3) * 14); g.lineTo(c + Math.sin(a - 0.3) * 14, c - Math.cos(a - 0.3) * 14); g.closePath();
            g.globalAlpha = k === 0 ? 1 : 0.55; g.fill(); g.globalAlpha = 1;
          }
          g.font = 'bold 26px Cinzel, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', c, 18);
        });
        const rose = new T.Mesh(new T.PlaneGeometry(2.4, 2.4), paint({ map: roseTex, transparent: true, color: 0xffffff }, 0xffe0a0, 0.3));
        rose.rotation.x = -Math.PI / 2; rose.position.set(0, 0.012, 0.15); rose.renderOrder = 1; rose.receiveShadow = true; scene.add(rose);
        const stoneMat = paint({ map: SC.tex.strata(19), color: 0x8a7462 }, 0xffb878, 0.12);
        // the wall in three bands, as at the gates above: courses of peach sandstone with eight round-headed niches, a painted
        // band of lapis and gold, and over it the red rock the chamber was cut from
        const NICHE = { r: 0.46, sill: 1.59, spring: 2.75 }, BAND = [3.9, 4.5];
        const nicheAt = (k) => ((k + 0.5) * TAU / 10 + Math.PI) % TAU, nicheHW = Math.asin(NICHE.r / RAD), gap = DOOR_W / RAD;
        const niches = [0, 1, 2, 3, 6, 7, 8, 9].map(nicheAt);   // none by the door
        const pillars = [1, 2, 3, 4, 6, 7, 8, 9].map((k) => (k * TAU / 10 + Math.PI) % TAU).concat(Math.PI);
        const holes = niches.map((a) => [a, nicheHW, NICHE.sill, NICHE.spring + NICHE.r]).concat([[0, gap / 2, 0, DOOR_H], [TAU, gap / 2, 0, DOOR_H]]);
        const wallMat = paint(Object.assign({ bumpScale: 0.8, color: 0x8c6a58, vertexColors: true }, cut), 0xffb878, 0.08);
        const wall = new T.Mesh(wallGeo(RAD, 0, BAND[0], 0, TAU, holes, [2.5, 1.9], (y) => 0.6 + 0.4 * ease(clamp(y / 1.5, 0, 1))), wallMat);
        wall.receiveShadow = true; scene.add(wall);
        const bandTex = P.canvasTex(512, 160, (g, w, h) => {
          g.fillStyle = '#1c2f72'; g.fillRect(0, 0, w, h);
          const r = P.rng(1971);
          for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '8,14,44' : '70,96,170') + ',' + (0.1 + r() * 0.2) + ')'; g.beginPath(); g.arc(r() * w, r() * h, 6 + r() * 22, 0, Math.PI * 2); g.fill(); }
          g.fillStyle = '#c99a3c'; g.fillRect(0, 0, w, 12); g.fillRect(0, h - 12, w, 12);
          g.fillStyle = '#5a3a14'; g.fillRect(0, 12, w, 3); g.fillRect(0, h - 15, w, 3);
          // gilded stars, and between them the half-lit disc that is cut in her door
          for (let k = 0; k < 4; k++) {
            const x = (k + 0.5) * w / 4, y = h / 2;
            g.fillStyle = '#e8c468';
            if (k % 2) {
              g.beginPath(); g.arc(x, y, 30, 0, Math.PI * 2); g.fillStyle = '#0c1640'; g.fill();
              g.beginPath(); g.arc(x, y, 30, Math.PI / 2, Math.PI * 1.5); g.closePath(); g.fillStyle = '#e8c468'; g.fill();
              g.strokeStyle = '#e8c468'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 30, 0, Math.PI * 2); g.stroke();
            } else {
              g.beginPath();
              for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rr = i % 2 ? 11 : (i % 4 ? 26 : 40); g.lineTo(x + Math.sin(a) * rr, y - Math.cos(a) * rr); }
              g.closePath(); g.fill();
            }
            [-1, 1].forEach((sd) => { g.beginPath(); g.arc(x + sd * w / 8, y, 4, 0, Math.PI * 2); g.fillStyle = '#e8c468'; g.fill(); });
          }
        });
        bandTex.wrapS = bandTex.wrapT = T.RepeatWrapping;
        const band = new T.Mesh(wallGeo(RAD - 0.03, BAND[0], BAND[1], 0, TAU, [], [TAU * (RAD - 0.03) / 20, BAND[1] - BAND[0]]), paint({ map: bandTex, color: 0x9a938c, emissive: 0xffe2a8, emissiveMap: bandTex, emissiveIntensity: 0.1 }));
        band.geometry.attributes.uv.array.forEach((v, i, a) => { if (i % 2) a[i] = v - BAND[0] / (BAND[1] - BAND[0]); });
        scene.add(band);
        const rockMat = paint({ map: rep(SC.tex.strata(19), 1, 1), color: 0x7c4c42, vertexColors: true }, 0xffb878, 0.1);
        scene.add(new T.Mesh(wallGeo(RAD, BAND[1], WALL_H, 0, TAU, [], [9, 5], (y) => 1 - 0.4 * clamp((y - BAND[1]) / (WALL_H - BAND[1]), 0, 1)), rockMat));
        // carved trim: pilasters between the niches with base and capital, a moulding under and over the painted band, a row of
        // dentils under the cornice, a stone bench round the foot of the wall
        const trimTex = P.canvasTex(128, 64, (g, w, h) => {
          g.fillStyle = '#c2a084'; g.fillRect(0, 0, w, h);
          const r = P.rng(77);
          for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '70,44,28' : '246,222,190') + ',' + (0.05 + r() * 0.1) + ')'; g.fillRect(r() * w, r() * h, 2 + r() * 10, 1 + r() * 2); }
          for (let k = 0; k < 5; k++) {   // five flutes
            const x = (k + 0.5) * w / 5, gr = g.createLinearGradient(x - 9, 0, x + 9, 0);
            gr.addColorStop(0, 'rgba(40,22,12,0.5)'); gr.addColorStop(0.5, 'rgba(40,22,12,0.12)'); gr.addColorStop(1, 'rgba(255,236,206,0.3)');
            g.fillStyle = gr; g.fillRect(x - 9, 0, 18, h);
          }
        });
        const trimMat = paint({ map: trimTex, color: 0xa07a66 }, 0xffc890, 0.12), plainMat = paint({ color: 0x866454 }, 0xffc890, 0.12);
        round(openBox(0.46, BAND[0], 0.16), trimMat, pillars.map((a) => [a, RAD - 0.06, BAND[0] / 2]));
        round(openBox(0.62, 0.24, 0.26), plainMat, pillars.map((a) => [a, RAD - 0.11, BAND[0] - 0.14]).concat(pillars.map((a) => [a, RAD - 0.11, 0.62])));
        round(openBox(0.38, WALL_H - BAND[1], 0.12), paint({ color: 0x6c4a40 }, 0xffc890, 0.1), pillars.map((a) => [a, RAD - 0.04, (WALL_H + BAND[1]) / 2]));
        round(openBox(0.15, 0.15, 0.16), plainMat, Array.from({ length: 96 }, (_, i) => [i * TAU / 96, RAD - 0.06, WALL_H - 0.22]));
        BAND.forEach((y) => { const m = new T.Mesh(new T.TorusGeometry(RAD - 0.03, 0.065, 6, 80), plainMat); m.rotation.x = Math.PI / 2; m.position.y = y; scene.add(m); });
        const benchMat = paint(Object.assign({ bumpScale: 0.6, color: 0x80665a }, cut), 0xffc890, 0.1), B0 = TAU / 10 - 0.06, B1 = TAU - B0;
        const benchFront = new T.Mesh(wallGeo(RAD - 0.42, 0, 0.5, B0, B1, [], [2.5, 1.9]), benchMat), benchTop = new T.Mesh(ringGeo(RAD - 0.42, RAD, B0, B1, 16, 1 / 6), benchMat);
        benchTop.position.y = 0.5;
        [benchFront, benchTop].forEach((m) => { m.receiveShadow = true; scene.add(m); });
        [[B0, -1], [B1, 1]].forEach(([a, sd]) => {
          const end = new T.Mesh(new T.PlaneGeometry(0.42, 0.5), benchMat);
          end.position.set(Math.sin(a) * (RAD - 0.21), 0.25, Math.cos(a) * (RAD - 0.21)); end.rotation.y = a + sd * Math.PI / 2; scene.add(end);
        });
        round(openBox(DOOR_W + 0.7, BAND[0] - DOOR_H + 0.02, 0.3), plainMat, [[0, RAD - 0.12, (BAND[0] + DOOR_H) / 2]]);   // the head of the door, on the chamber side
        const cornice = solid(new T.TorusGeometry(RAD - 0.05, 0.12, 6, 72), stoneMat, 0, WALL_H, 0); cornice.rotation.x = Math.PI / 2; cornice.castShadow = false;
        // the niches: each a half-round recess under a shell of stone, in a carved surround; an oil lamp burns in four of them
        const apseMat = paint({ color: 0x5a4238, side: T.BackSide }, 0xffb878, 0.1), inWall = niches.map((a) => [a, RAD, 0]);
        round(new T.CylinderGeometry(NICHE.r, NICHE.r, NICHE.spring - NICHE.sill, 14, 1, true, -Math.PI / 2, Math.PI).translate(0, (NICHE.spring + NICHE.sill) / 2, 0), apseMat, inWall);
        round(new T.SphereGeometry(NICHE.r, 14, 7, 0, Math.PI, 0, Math.PI / 2).translate(0, NICHE.spring, 0), apseMat, inWall);
        const PW = 0.68, PH = NICHE.spring + NICHE.r + 0.36 - NICHE.sill, archH = NICHE.spring - NICHE.sill;
        const surroundTex = P.canvasTex(256, 512, (g, w, h) => {
          g.fillStyle = '#bd9c80'; g.fillRect(0, 0, w, h);
          const r = P.rng(1900);
          for (let i = 0; i < 420; i++) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '80,50,30' : '250,226,192') + ',' + (0.05 + r() * 0.1) + ')'; g.fillRect(r() * w, r() * h, 2 + r() * 14, 1 + r() * 3); }
          // from here on in metres: across from the middle of the niche, up from its sill
          g.setTransform(w / (PW * 2), 0, 0, -h / PH, w / 2, h);
          const carve = (fn, lw) => { g.lineWidth = lw; g.strokeStyle = 'rgba(255,238,206,0.5)'; g.save(); g.translate(0.012, -0.012); fn(); g.restore(); g.strokeStyle = 'rgba(46,24,12,0.85)'; fn(); };
          const arch = (off) => () => { g.beginPath(); g.moveTo(-NICHE.r - off, 0); g.lineTo(-NICHE.r - off, archH); g.arc(0, archH, NICHE.r + off, Math.PI, 0, true); g.lineTo(NICHE.r + off, 0); g.stroke(); };
          carve(arch(0.04), 0.02); carve(arch(0.1), 0.012);
          carve(() => { g.strokeRect(-PW + 0.03, 0.02, PW * 2 - 0.06, PH - 0.05); }, 0.016);
          // the stones of the arch, and its keystone
          carve(() => { for (let k = 1; k < 10; k++) { if (k === 5) continue; const a = k * Math.PI / 10; g.beginPath(); g.moveTo(Math.cos(a) * (NICHE.r + 0.1), archH + Math.sin(a) * (NICHE.r + 0.1)); g.lineTo(Math.cos(a) * (NICHE.r + 0.2), archH + Math.sin(a) * (NICHE.r + 0.2)); g.stroke(); } }, 0.012);
          g.fillStyle = 'rgba(252,232,198,0.35)'; g.beginPath(); g.moveTo(-0.05, archH + NICHE.r + 0.02); g.lineTo(0.05, archH + NICHE.r + 0.02); g.lineTo(0.075, archH + NICHE.r + 0.21); g.lineTo(-0.075, archH + NICHE.r + 0.21); g.closePath(); g.fill();
          carve(() => { g.stroke(); }, 0.012);
          // the blocks the arch springs from
          [-1, 1].forEach((sd) => { g.fillStyle = 'rgba(252,232,198,0.28)'; g.fillRect(sd * (NICHE.r + 0.015), archH - 0.05, sd * 0.19, 0.1); carve(() => { g.strokeRect(sd * (NICHE.r + 0.015), archH - 0.05, sd * 0.19, 0.1); }, 0.01); });
        });
        const surround = new T.Shape();
        surround.moveTo(-PW, 0); surround.lineTo(PW, 0); surround.lineTo(PW, PH); surround.lineTo(-PW, PH); surround.closePath();
        const mouth = new T.Path();
        mouth.moveTo(-NICHE.r + 0.015, 0); mouth.lineTo(-NICHE.r + 0.015, archH); mouth.absarc(0, archH, NICHE.r - 0.015, Math.PI, 0, true); mouth.lineTo(NICHE.r - 0.015, 0); mouth.closePath();
        surround.holes.push(mouth);
        const surroundGeo = new T.ShapeGeometry(surround, 14), suv = surroundGeo.attributes.uv;
        for (let i = 0; i < suv.count; i++) suv.setXY(i, (suv.getX(i) + PW) / (PW * 2), suv.getY(i) / PH);
        round(surroundGeo.rotateY(Math.PI).translate(0, NICHE.sill, -0.05), paint({ map: surroundTex, color: 0xa88672 }, 0xffc890, 0.12), inWall);
        niches.forEach((a) => {
          const sill = solid(new T.BoxGeometry(0.98, 0.08, 0.44), stoneMat, Math.sin(a) * (RAD - 0.12), 1.55, Math.cos(a) * (RAD - 0.12)); sill.rotation.y = a;
          if (!lamps.some((lp) => Math.hypot(lp.x - Math.sin(a) * (RAD - 0.3), lp.z - Math.cos(a) * (RAD - 0.3)) < 0.1)) return;   // (a lamp in every second niche: see the lights above)
          const pot = solid(new T.SphereGeometry(0.09, 12, 8), paint({ color: 0x7a4a2a }), Math.sin(a) * (RAD - 0.3), 1.66, Math.cos(a) * (RAD - 0.3)); pot.scale.set(1.3, 0.6, 0.9);
        });
        // the dome: plaster painted lapis blue and sown with gilded stars, stone ribs rising from the pilasters to the ring of the opening
        const domeArt = (glowOnly) => P.canvasTex(lowPower ? 1024 : 2048, lowPower ? 256 : 512, (g, w, h) => {
          const r = P.rng(1970), th = (y) => 0.22 + (y / h) * (Math.PI / 2 - 0.22);   // (how far down from the opening a row of the picture is)
          if (glowOnly) { g.fillStyle = '#263d86'; g.fillRect(0, 0, w, h); }   // (its own faint light: the blue stays blue in the gloom, the gold glints)
          else {
            const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#101c50'); gr.addColorStop(0.75, '#1d3378'); gr.addColorStop(1, '#26408a');
            g.fillStyle = gr; g.fillRect(0, 0, w, h);
            for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(' + (r() < 0.55 ? '6,10,36' : '84,112,190') + ',' + (0.06 + r() * 0.14) + ')'; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 60, 6 + r() * 26, 0, 0, Math.PI * 2); g.fill(); }
          }
          const gold = glowOnly ? '#fff0c4' : '#e3bd62';
          // a sun of gilded rays round the opening, and a band of ochre and gold where the dome meets the wall
          g.fillStyle = gold; g.fillRect(0, 0, w, h * 0.035);
          for (let k = 0; k < 60; k++) { const x = (k + 0.5) * w / 60, l = h * (k % 2 ? 0.09 : 0.15); g.beginPath(); g.moveTo(x - w / 150, h * 0.03); g.lineTo(x + w / 150, h * 0.03); g.lineTo(x, h * 0.03 + l); g.closePath(); g.fill(); }
          if (!glowOnly) { g.fillStyle = '#8a5a34'; g.fillRect(0, h * 0.9, w, h * 0.1); }
          g.fillStyle = gold; g.fillRect(0, h * 0.89, w, h * 0.012); g.fillRect(0, h * 0.965, w, h * 0.008);
          for (let k = 0; k < 120; k++) { const x = (k + 0.5) * w / 120; g.beginPath(); g.moveTo(x - w / 300, h * 0.955); g.lineTo(x + w / 300, h * 0.955); g.lineTo(x, h * 0.915); g.closePath(); g.fill(); }
          // the stars: scattered by a fixed hash so they never form figures, drawn wider near the opening where the picture is squeezed
          for (let i = 0; i < 230; i++) {
            const x = r() * w, y = h * (0.2 + r() * 0.66), big = r() < 0.16, rad = h * (big ? 0.022 : 0.008 + r() * 0.008), wide = Math.min(4, 0.62 / Math.sin(th(y)));
            g.beginPath();
            for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rr = k % 2 ? rad * 0.36 : rad; g.lineTo(x + Math.sin(a) * rr * wide, y - Math.cos(a) * rr); }
            g.closePath(); g.fillStyle = gold; g.globalAlpha = big ? 1 : 0.6 + r() * 0.4; g.fill(); g.globalAlpha = 1;
          }
        });
        const domeMat = paint({ map: domeArt(false), color: 0x8e8a96, side: T.BackSide, emissive: 0xffffff, emissiveMap: domeArt(true), emissiveIntensity: 0.2 });
        const dome = new T.Mesh(new T.SphereGeometry(RAD, 64, 18, 0, Math.PI * 2, 0.22, Math.PI / 2 - 0.22), domeMat);
        dome.scale.y = 0.5; dome.position.y = WALL_H; scene.add(dome);
        const ribMat = paint({ color: 0x8e6c5a, emissive: 0x20140e }, 0xffc890, 0.12);
        const ribs = new T.InstancedMesh(new T.TorusGeometry(RAD - 0.03, 0.1, 5, 16, Math.PI / 2 - 0.25).scale(1, 0.5, 1), ribMat, pillars.length + 1);
        pillars.concat(0).forEach((a, i) => { spot.position.set(0, WALL_H, 0); spot.rotation.set(0, a - Math.PI / 2, 0); spot.updateMatrix(); ribs.setMatrixAt(i, spot.matrix); });
        ribs.frustumCulled = false; scene.add(ribs);
        const holeR = RAD * Math.sin(0.22);
        const collar = new T.Mesh(new T.TorusGeometry(holeR + 0.03, 0.15, 8, 44), ribMat); collar.rotation.x = Math.PI / 2; collar.position.y = holeY - 0.02; scene.add(collar);
        const lip = new T.Mesh(new T.TorusGeometry(holeR - 0.11, 0.04, 6, 44), inlayMat); lip.rotation.x = Math.PI / 2; lip.position.y = holeY - 0.1; scene.add(lip);
        // the way the light comes: a shaft bored up through the red rock along the line of the beam, and at the top of it the
        // sky. Grey and starred before dawn, white when the moon stands over it, gold when the morning comes
        const axis = up.clone().normalize(), lean = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis), SHAFT_H = 7.5;
        const shaftGeo = new T.CylinderGeometry(2.15, holeR + 0.05, SHAFT_H, 28, 6, true).translate(0, SHAFT_H / 2, 0);
        const sv = shaftGeo.attributes.position, shaftCol = [];
        for (let i = 0; i < sv.count; i++) {
          const y = sv.getY(i), k = 0.1 + 0.9 * Math.pow(y / SHAFT_H, 1.6);
          sv.setXYZ(i, sv.getX(i) + axis.x / axis.y * y, y, sv.getZ(i) + axis.z / axis.y * y);   // each ring stays level and slides along the beam
          shaftCol.push(k, k, k);
        }
        shaftGeo.setAttribute('color', new T.Float32BufferAttribute(shaftCol, 3));
        const shaft = new T.Mesh(shaftGeo, new T.MeshBasicMaterial({ map: rep(SC.tex.strata(19), 3, 2), vertexColors: true, side: T.BackSide, fog: false }));
        shaft.position.copy(Hh); scene.add(shaft);
        const shaftTop = Hh.clone().addScaledVector(axis, SHAFT_H / axis.y);
        // (the rock all round: whatever is not the chamber, the stair or the shaft is dark)
        const rock = new T.Mesh(new T.SphereGeometry(46, 20, 12, 0, TAU, 0.62, Math.PI - 0.62), new T.MeshBasicMaterial({ color: 0x0a0705, side: T.BackSide, fog: false }));
        rock.position.copy(shaftTop); rock.quaternion.copy(lean); scene.add(rock);
        const SKIES = {
          grey: { zenith: 0x1a2752, mid: 0x3a4670, horizon: 0x66668a, glow: 0x7a7088, sun: [0.9, -0.1, 0.3], shaft: 0x5a6488, stars: 0.9 },
          moon: { zenith: 0x1c2c62, mid: 0x3c4c80, horizon: 0x66709a, glow: 0xc8d6ff, sun: [axis.x, axis.y, axis.z], shaft: 0x8a98c4, stars: 0.7 },
          dawn: { zenith: 0x6e92cc, mid: 0xf1b4a2, horizon: 0xf3c09a, glow: 0xffd08c, sun: [0.9, 0.12, 0.3], shaft: 0xffb878, stars: 0 }
        };
        const sky = SC.sky(scene, Object.assign({ cloudA: new T.Color(0.2, 0.24, 0.38), cloudB: new T.Color(0.34, 0.4, 0.56), cloudK: 0.3, disc: new T.Color(0.92, 0.95, 1.0) }, SKIES.grey));
        const sr = P.rng(4040), sp = [], sc = [], dir = new T.Vector3();
        for (let i = 0; i < 420; i++) {   // stars only where the shaft looks: round the line of the beam
          const u = sr() * TAU, v = Math.acos(1 - sr() * (1 - Math.cos(0.75))), b = 0.35 + 0.65 * Math.pow(sr(), 3);
          dir.set(Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)).applyQuaternion(lean).multiplyScalar(110);
          sp.push(dir.x, dir.y, dir.z); sc.push(b * 0.92, b * 0.96, b);
        }
        const skyGeo = new T.BufferGeometry();
        skyGeo.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); skyGeo.setAttribute('color', new T.Float32BufferAttribute(sc, 3));
        const stars = new T.Points(skyGeo, new T.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, fog: false }));
        stars.frustumCulled = false; stars.renderOrder = -90; scene.add(stars);
        const tint = new T.Color(), tintB = new T.Color();
        const blend = (key, s) => tint.setHex(SKIES.grey[key]).lerp(tintB.setHex(SKIES.moon[key]), s.cold).lerp(tintB.setHex(SKIES.dawn[key]), s.dawn);
        live.push((t, dt, s) => {
          const u = sky.uniforms, sun = s.dawn > 0.02 ? SKIES.dawn.sun : s.cold ? SKIES.moon.sun : SKIES.grey.sun;
          u.uZenith.value.copy(blend('zenith', s)); u.uMid.value.copy(blend('mid', s)); u.uHorizon.value.copy(blend('horizon', s)); u.uGlow.value.copy(blend('glow', s));
          u.uSun.value.set(sun[0], sun[1], sun[2]);
          if (!s.rm) u.uTime.value = t;
          stars.material.opacity = (SKIES.grey.stars - 0.2 * s.cold) * (1 - s.dawn) * (s.rm ? 1 : 0.94 + 0.06 * Math.sin(t * 1.7));
          // the rock of the shaft takes the colour of the sky above it, and goes dim when the light has left the altar
          shaft.material.color.copy(blend('shaft', s)).multiplyScalar(0.35 + 0.65 * s.lk + 0.5 * s.dawn);
          domeMat.emissive.setHex(0xffffff).lerp(tintB.setHex(0xffd9a0), s.dawn); domeMat.emissiveIntensity = 0.2 + 0.4 * s.dawn;
        });
        // the shaft of light from the opening to the altar
        const beamTex = P.canvasTex(32, 256, (g, w, h) => {
          const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0.0)'); gr.addColorStop(0.15, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0.25)');
          g.fillStyle = gr; g.fillRect(0, 0, w, h);
        });
        const beamH = up.length() + 0.4;
        const beam = new T.Mesh(new T.CylinderGeometry(1.1, 1.0, beamH, 32, 1, true), new T.MeshBasicMaterial({ map: beamTex, color: 0x9aa8d8, transparent: true, opacity: 0.16, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false }));
        beam.position.copy(A).addScaledVector(up, 0.5); beam.position.y -= 0.2;
        beam.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), up.clone().normalize()); beam.renderOrder = 5; scene.add(beam);
        const beamPath = { a: A.clone().setY(0.3), d: up.clone().multiplyScalar(1.05).add(new T.Vector3(0, 0.7, 0)) };
        // the patch of light on the altar and the floor around it
        const pool = new T.Mesh(new T.CircleGeometry(1.25, 40), new T.MeshBasicMaterial({ map: glowTex, color: 0x8e9cc8, transparent: true, opacity: 0.35, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        pool.rotation.x = -Math.PI / 2; pool.position.set(ALTAR[0], 0.02, ALTAR[1] + 0.3); pool.scale.set(1.5, 1, 1); pool.renderOrder = 2; scene.add(pool);

        // ---- The altar under the light: a drum of stone, the Oracle's pigments on it (lapis blue) ----
        const altar = new T.Group(); altar.position.set(ALTAR[0], 0, ALTAR[1]); scene.add(altar);
        const altarTex = flagTex.clone(); altarTex.needsUpdate = true; altarTex.repeat.set(1.5, 1.5);
        const altarMat = paint({ map: altarTex, color: 0x8a7c6c }, 0xffd8a8, 0.12);
        solid(new T.CylinderGeometry(0.9, 1.0, 0.9, 32), stoneMat, 0, 0.45, 0, altar);
        solid(new T.CylinderGeometry(1.06, 1.06, 0.12, 32), altarMat, 0, 0.96, 0, altar);
        const lapis = new T.MeshStandardMaterial({ color: 0x1e3a9a, roughness: 0.8, emissive: 0x0a1440, emissiveIntensity: 0.4 });
        const bowlMat = paint({ color: 0x8a6a4a }, 0xffd0a0, 0.2);
        [[0.55, 0.25], [0.35, -0.45], [-0.55, 0.15]].forEach(([x, z], i) => {
          solid(new T.CylinderGeometry(0.16, 0.1, 0.1, 16), bowlMat, x, 1.07, z, altar);
          const p = new T.Mesh(new T.SphereGeometry(0.13, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), i ? lapis : paint({ color: 0xb8862a })); p.scale.y = 0.35; p.position.set(x, 1.1, z); altar.add(p);
        });
        const pestle = solid(new T.CylinderGeometry(0.03, 0.045, 0.32, 10), bowlMat, 0.62, 1.2, 0.2, altar); pestle.rotation.z = 0.7;
        // ---- The Oracle's balance, on the altar in the beam of light: a word on one pan, the day it weighs on the other ----
        const brassMat = new T.MeshStandardMaterial({ color: 0xb8893a, metalness: 0.78, roughness: 0.34, emissive: 0x2a1a04, emissiveIntensity: 0.6 });
        const goldMat = new T.MeshStandardMaterial({ color: 0xfde68a, metalness: 0.6, roughness: 0.3, emissive: 0xb07a1c, emissiveIntensity: 0.9 });
        const balance = new T.Group(); balance.position.set(-0.05, 1.02, -0.05); altar.add(balance);
        solid(new T.CylinderGeometry(0.16, 0.2, 0.05, 20), brassMat, 0, 0.025, 0, balance);
        solid(new T.CylinderGeometry(0.022, 0.03, 0.78, 10), brassMat, 0, 0.42, 0, balance);
        solid(new T.SphereGeometry(0.045, 12, 10), brassMat, 0, 0.83, 0, balance);
        const balBeam = new T.Group(); balBeam.position.set(0, 0.8, 0); balance.add(balBeam);
        const arm = solid(new T.CylinderGeometry(0.014, 0.014, 1.0, 8), brassMat, 0, 0, 0, balBeam); arm.rotation.z = Math.PI / 2;
        const balPans = [-1, 1].map((sd) => {
          const pan = new T.Group(); pan.position.set(sd * 0.5, 0, 0); balBeam.add(pan);   // hangs from the arm; kept level in the frame
          [[-0.11, 0], [0.11, 0], [0, 0.11], [0, -0.11]].forEach(([dx, dz]) => { const c = solid(new T.CylinderGeometry(0.004, 0.004, 0.36, 4), brassMat, dx / 2, -0.18, dz / 2, pan); c.rotation.z = -dx * 1.5; c.rotation.x = dz * 1.5; });
          solid(new T.CylinderGeometry(0.15, 0.1, 0.035, 20), brassMat, 0, -0.36, 0, pan);
          return pan;
        });
        const balBlocks = [0, 1, 2, 3].map((k) => { const m = solid(new T.BoxGeometry(0.055, 0.055, 0.055), brassMat, -0.09 + k * 0.06, -0.315, (k % 2 ? 0.03 : -0.03), balPans[0]); m.visible = false; return m; });
        const balGold = [0, 1, 2].map((k) => { const m = solid(new T.SphereGeometry(0.035, 12, 10), goldMat, -0.06 + k * 0.06, -0.31, 0, balPans[1]); m.visible = false; return m; });

        // ---- What an oracle keeps by her: embers in a bronze tripod behind the altar, a ringed sphere of the heavens, a sighting
        // tube on its tripod, hanging lamps, charts and pigments, jars of oil and water. All of it stands by the wall or hangs
        // high, away from the altar, the two of them and the places the camera goes ----
        const place = (o, deg, r, y, turn) => { onWall(o, deg * Math.PI / 180, r, y || 0).rotation.y += turn || 0; scene.add(o); return o; };
        const ormolu = paint({ color: 0xb08a40, emissive: 0x241604 }, 0xffe0a0, 0.4), woodMat = paint({ map: SC.tex.wood(0x6a4426, 5) }, 0xffd0a0, 0.12);
        const parchMat = paint({ color: 0xcdb98c }, 0xfff0d0, 0.15), scrollGeo = new T.CylinderGeometry(0.035, 0.035, 0.6, 8);
        const fire = place(SC.props.brazier(paint, { height: 0.95, intensity: 1.5, range: 7 }), 180, 5.35);
        const embers = [];
        fire.traverse((o) => { if (o.isLight) embers.push(o); else if (o.isMesh && o.material.isMeshBasicMaterial) o.material.color.setHex(0xb8521c); });
        if (lowPower) embers.forEach((o) => o.parent.remove(o));
        // burnt low: she will not weigh in the dark, and this is not light to weigh by
        live.push((t, dt, s) => fire.userData.update(s.rm ? 0 : t, 0, 0.3 + 0.15 * s.lk));
        // the sphere of the heavens: a horizon ring and a meridian, and inside them a cage of rings that turns very slowly
        const heavens = place(new T.Group(), 160, 5.1);
        solid(new T.CylinderGeometry(0.3, 0.38, 0.86, 20), stoneMat, 0, 0.43, 0, heavens);
        solid(new T.CylinderGeometry(0.42, 0.42, 0.08, 20), plainMat, 0, 0.9, 0, heavens);
        solid(new T.CylinderGeometry(0.03, 0.09, 0.32, 10), ormolu, 0, 1.1, 0, heavens);
        const ringOf = (r, tube, parent, rx, y) => { const m = solid(new T.TorusGeometry(r, tube, 6, 40), ormolu, 0, y || 0, 0, parent); m.rotation.x = rx || 0; return m; };
        const cage = new T.Group(); cage.position.y = 1.8; heavens.add(cage);
        ringOf(0.54, 0.024, cage, Math.PI / 2); ringOf(0.54, 0.02, cage);
        const inner = new T.Group(); inner.rotation.z = 0.52; cage.add(inner);
        ringOf(0.47, 0.016, inner, Math.PI / 2); ringOf(0.43, 0.012, inner, Math.PI / 2, 0.19); ringOf(0.43, 0.012, inner, Math.PI / 2, -0.19); ringOf(0.47, 0.03, inner, Math.PI / 2 + 0.41);
        solid(new T.CylinderGeometry(0.012, 0.012, 1.04, 6), ormolu, 0, 0, 0, inner);
        solid(new T.SphereGeometry(0.07, 14, 10), goldMat, 0, 0, 0, inner);
        live.push((t, dt, s) => { if (!s.rm) inner.rotation.y = t * 0.06; });
        // the sighting tube, turned up to the opening in the roof
        const sight = place(new T.Group(), 138, 4.9, 0, Math.PI);
        [0, 1, 2].forEach((k) => {
          const a = k * TAU / 3 + 0.5, leg = solid(new T.CylinderGeometry(0.02, 0.028, 1.52, 8), woodMat, Math.sin(a) * 0.3, 0.72, Math.cos(a) * 0.3, sight);
          leg.rotation.set(-Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4);
        });
        solid(new T.CylinderGeometry(0.07, 0.09, 0.1, 12), ormolu, 0, 1.46, 0, sight);
        const tube = new T.Group(); tube.position.y = 1.62; tube.rotation.x = 0.55; sight.add(tube);
        solid(new T.CylinderGeometry(0.04, 0.05, 1.0, 12), ormolu, 0, 0.1, 0, tube);
        [-0.38, 0.58].forEach((y) => { const m = solid(new T.TorusGeometry(0.055, 0.014, 6, 16), ormolu, 0, y, 0, tube); m.rotation.x = Math.PI / 2; });
        const arc = solid(new T.TorusGeometry(0.24, 0.012, 6, 18, Math.PI / 2), ormolu, 0, 1.62, 0, sight); arc.rotation.set(0, Math.PI / 2, -Math.PI / 4);
        // jars and stores along the bench
        [[240, 5.55, 0.9, 0xc2683c, 3], [244.5, 5.7, 0.72, 0x9a5a3a, 6], [98, 5.6, 0.85, 0xb06038, 4], [101.6, 5.72, 0.66, 0xc2683c, 9]].forEach(([deg, r, scale, body, seed]) => place(SC.props.amphora(paint, { scale, body, seed }), deg, r));
        place(SC.props.crate(paint, {}), 67, 5.62, 0, 0.3); place(SC.props.sack(paint, {}), 62, 5.6); place(SC.props.sack(paint, { color: 0xc8b088 }), 71.5, 5.68);
        // her own corner, to the west: a rug, a low table with her pigments and a chart half drawn, a basket of rolled charts
        const chartTex = (seed) => P.canvasTex(256, 320, (g, w, h) => {
          g.fillStyle = '#d2bd90'; g.fillRect(0, 0, w, h);
          const r = P.rng(seed), cx = w / 2, cy = h * 0.44;
          for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(' + (r() < 0.6 ? '110,80,40' : '250,238,206') + ',' + (0.05 + r() * 0.1) + ')'; g.beginPath(); g.arc(r() * w, r() * h, 4 + r() * 26, 0, Math.PI * 2); g.fill(); }
          g.strokeStyle = 'rgba(64,40,20,0.85)'; g.fillStyle = 'rgba(64,40,20,0.85)'; g.lineWidth = 2; g.strokeRect(10, 10, w - 20, h - 20); g.lineWidth = 1; g.strokeRect(16, 16, w - 32, h - 32);
          // circles of the sky, the slanting road of the sun, and stars set down by a fixed hash: no figure, no letter, no number
          [34, 62, 88, 104].forEach((rad, k) => { g.lineWidth = k === 3 ? 2 : 1; g.beginPath(); g.arc(cx, cy, rad, 0, Math.PI * 2); g.stroke(); });
          for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + seed; g.beginPath(); g.moveTo(cx + Math.sin(a) * 34, cy - Math.cos(a) * 34); g.lineTo(cx + Math.sin(a) * 104, cy - Math.cos(a) * 104); g.stroke(); }
          g.lineWidth = 1.5; g.beginPath(); g.ellipse(cx + 14, cy - 8, 62, 84, 0.9 + (seed % 3) * 0.5, 0, Math.PI * 2); g.stroke();
          for (let i = 0; i < 46; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 100; g.beginPath(); g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r() < 0.2 ? 3 : 1.4, 0, Math.PI * 2); g.fill(); }
          // along the foot, a ruled scale with nothing written on it
          g.lineWidth = 1; g.beginPath(); g.moveTo(36, h - 44); g.lineTo(w - 36, h - 44); g.moveTo(36, h - 36); g.lineTo(w - 36, h - 36);
          for (let k = 0; k <= 23; k++) { const x = 36 + k * (w - 72) / 23; g.moveTo(x, h - 44); g.lineTo(x, h - (k % 4 ? 40 : 30)); }
          g.stroke();
        });
        const charts = [31, 44].map((seed) => paint({ map: chartTex(seed), color: 0xb8ac98 }, 0xfff0d0, 0.1)), rodGeo = new T.CylinderGeometry(0.02, 0.02, 0.9, 8);
        [[259.4, 0], [280.6, 1], [151.4, 1], [136.6, 0]].forEach(([deg, k]) => {
          const c = place(new T.Group(), deg, RAD - 0.07, 2.4, Math.PI);
          c.add(new T.Mesh(new T.PlaneGeometry(0.8, 1.0), charts[k]));
          [-0.5, 0.5].forEach((y) => { const rod = solid(rodGeo, woodMat, 0, y, 0.01, c); rod.rotation.z = Math.PI / 2; rod.castShadow = false; });
        });
        const nook = place(new T.Group(), 270, 4.95, 0, Math.PI);
        const rug = new T.Mesh(new T.PlaneGeometry(2.5, 1.5), paint({ map: SC.tex.cloth(0x7a2a22, 0x1f3470, 6, 19), color: 0x9a8c84 }));
        rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.012, 0.2); rug.receiveShadow = true; nook.add(rug);
        solid(new T.BoxGeometry(1.1, 0.06, 0.55), woodMat, 0, 0.36, -0.1, nook);
        [[-0.48, -0.32], [0.48, -0.32], [-0.48, 0.12], [0.48, 0.12]].forEach(([x, z]) => solid(new T.BoxGeometry(0.06, 0.33, 0.06), woodMat, x, 0.165, z, nook));
        [[-0.36, lapis], [-0.12, paint({ color: 0xb8862a })], [0.1, paint({ color: 0x8a2a22 })]].forEach(([x, mat], i) => {
          solid(new T.CylinderGeometry(0.09, 0.06, 0.06, 14), bowlMat, x, 0.42, -0.22 + (i % 2) * 0.08, nook);
          const p = new T.Mesh(new T.SphereGeometry(0.075, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat); p.scale.y = 0.35; p.position.set(x, 0.44, -0.22 + (i % 2) * 0.08); nook.add(p);
        });
        solid(new T.CylinderGeometry(0.05, 0.045, 0.14, 12), bowlMat, 0.42, 0.46, -0.24, nook);
        [[-0.3, 0.2], [0.1, -0.25], [0.3, 0.1]].forEach(([rx, rz]) => { const b = solid(new T.CylinderGeometry(0.006, 0.008, 0.26, 5), woodMat, 0.42 + rz * 0.1, 0.6, -0.24 - rx * 0.1, nook); b.rotation.set(rx, 0, rz); });
        const sheet = new T.Mesh(new T.PlaneGeometry(0.4, 0.5), charts[0]); sheet.rotation.set(-Math.PI / 2, 0, 0.3); sheet.position.set(0.05, 0.392, 0.0); nook.add(sheet);
        const cushion = solid(new T.SphereGeometry(0.3, 16, 10), paint({ map: SC.tex.cloth(0x7a2a22, 0x5a1c18, 8, 4) }), 0.95, 0.09, 0.45, nook); cushion.scale.set(1, 0.3, 1);
        const basket = solid(new T.CylinderGeometry(0.2, 0.15, 0.42, 14, 1, true), paint({ map: SC.tex.wood(0x8a6a3c, 9), side: T.DoubleSide }), -0.98, 0.21, -0.2, nook);
        [[0.2, 0.1], [-0.15, 0.22], [0.05, -0.2], [-0.24, -0.1], [0.26, -0.14]].forEach(([rx, rz], i) => { const sc = solid(scrollGeo, parchMat, -0.98 + rz * 0.25, 0.36 + (i % 2) * 0.05, -0.2 - rx * 0.25, nook); sc.rotation.set(rx, 0, rz); });
        basket.castShadow = false;
        // in the niches without a lamp: rolled charts, her jars of pigment, a jar of oil, a small ring dial of brass
        const shelf = (k) => place(new T.Group(), nicheAt(k) * 180 / Math.PI, RAD + 0.08, NICHE.sill, Math.PI);
        const rolls = shelf(0);
        [[-0.1, 0.035, 0], [0.06, 0.035, 0.05], [-0.02, 0.1, 0.02]].forEach(([x, y, z], i) => { const sc = solid(scrollGeo, parchMat, x * 0.6, y, z, rolls); sc.rotation.set(0, 0.2 - i * 0.25, Math.PI / 2); });
        const jars = shelf(2);
        [[-0.2, 0.2, lapis], [0.02, 0.26, paint({ color: 0xb8862a })], [0.22, 0.17, paint({ color: 0x8a2a22 })]].forEach(([x, hgt, mat]) => {
          solid(new T.CylinderGeometry(0.075, 0.085, hgt, 12), bowlMat, x, hgt / 2, 0, jars);
          solid(new T.CylinderGeometry(0.05, 0.05, 0.03, 12), mat, x, hgt + 0.015, 0, jars);
        });
        shelf(7).add(SC.props.amphora(paint, { scale: 0.6, body: 0xb06038, seed: 5 }));
        const dial = shelf(9);
        solid(new T.CylinderGeometry(0.1, 0.13, 0.05, 14), ormolu, 0, 0.025, 0, dial);
        solid(new T.TorusGeometry(0.2, 0.018, 6, 30), ormolu, 0, 0.27, 0, dial);
        const pin = solid(new T.CylinderGeometry(0.008, 0.008, 0.4, 5), ormolu, 0, 0.27, 0, dial); pin.rotation.z = 0.6;
        // two lamps of pierced brass hang from the ribs, either side of the altar; the Order's sign hangs either side of the door
        const lantern = new T.LatheGeometry([[0.001, -0.2], [0.07, -0.17], [0.13, -0.07], [0.14, 0.03], [0.1, 0.11], [0.045, 0.17], [0.03, 0.22], [0.06, 0.24]].map((q) => new T.Vector2(q[0], q[1])), 16);
        const hung = [144, 216].map((deg, i) => {
          const g = place(new T.Group(), deg, 3.9, 3.5), top = WALL_H + 0.5 * Math.sqrt(RAD * RAD - 3.9 * 3.9) - 3.5;
          solid(lantern, ormolu, 0, 0, 0, g).castShadow = false;
          g.add(new T.Mesh(new T.CylinderGeometry(0.128, 0.137, 0.07, 16, 1, true), new T.MeshBasicMaterial({ color: 0xffb45a, toneMapped: false })).translateY(-0.02));
          g.add(new T.Mesh(new T.CylinderGeometry(0.008, 0.008, top - 0.24, 5), paint({ color: 0x4a3418 })).translateY(0.24 + (top - 0.24) / 2));
          const halo = glow(0xffb060); halo.scale.set(1.2, 1.2, 1); g.add(halo);
          return { halo, ph: i * 2.3 };
        });
        live.push((t, dt, s) => hung.forEach((h) => {
          const fl = s.rm ? 1 : 1 + Math.sin(t * 8 + h.ph) * 0.07 + Math.sin(t * 19 + h.ph) * 0.03;
          h.halo.material.opacity = 0.4 * fl;
        }));
        const flags = [24, -24].map((deg) => place(SC.props.banner(paint, { width: 0.85, height: 2.1, color: 0x22367a, color2: 0x182a62, wind: [0.05, 0, 0.08] }), deg, RAD - 0.16, 4.38, Math.PI));
        live.push((t, dt, s) => { if (!s.rm) flags.forEach((b) => b.userData.update(t)); });

        // ---- The vestibule outside the door, and the stair Hermes came down ----
        const vest = new T.Group(); scene.add(vest);
        const vMap = mas.map.clone(); vMap.needsUpdate = true; vMap.wrapS = vMap.wrapT = T.RepeatWrapping; vMap.repeat.set(2.5, 2);
        const vMat = paint({ map: vMap, color: 0x3a2e26 });
        solid(new T.BoxGeometry(DOOR_W + 0.4, 0.1, 4.4), paint({ map: flagTex, color: 0x4a3e34 }), 0, -0.05, RAD + 2.1, vest);
        [-1, 1].forEach((sd) => solid(new T.BoxGeometry(0.4, DOOR_H + 0.4, 4.4), vMat, sd * (DOOR_W / 2 + 0.2), (DOOR_H + 0.4) / 2, RAD + 2.1, vest));
        solid(new T.BoxGeometry(DOOR_W + 0.8, 0.4, 4.4), vMat, 0, DOOR_H + 0.4, RAD + 2.1, vest);
        // the stair itself, cut down through the red rock: a long flight under a sloping roof. At its top the Servant waits with his
        // lamp; when the morning comes he puts it out, and daylight stands in the door of the atrium
        const STEPS = 26, RISE = 0.24, GO = 0.42, Z0 = RAD + 4.3, Z1 = RAD + 3.1 + STEPS * GO, slope = Math.atan(RISE / GO);
        const steps = new T.InstancedMesh(new T.BoxGeometry(DOOR_W, RISE, 0.5), stoneMat, STEPS);
        for (let k = 0; k < STEPS; k++) { spot.position.set(0, RISE / 2 + k * RISE, RAD + 3.1 + k * GO); spot.rotation.set(0, 0, 0); spot.updateMatrix(); steps.setMatrixAt(k, spot.matrix); }
        steps.frustumCulled = false; steps.receiveShadow = true; vest.add(steps);
        const cutMat = paint({ map: rep(SC.tex.strata(19), 3, 3), color: 0x4c302a }, 0xffb878, 0.08), roofMat = paint({ map: rep(SC.tex.strata(19), 1, 4), color: 0x442a24 }, 0xffb878, 0.08);
        [-1, 1].forEach((sd) => {
          const side = new T.Mesh(new T.PlaneGeometry(Z1 - Z0, 10), cutMat);
          side.position.set(sd * DOOR_W / 2, 5, (Z0 + Z1) / 2); side.rotation.y = -sd * Math.PI / 2; vest.add(side);
          solid(new T.BoxGeometry(0.03, 0.12, 4.2), plainMat, sd * (DOOR_W / 2 - 0.015), 1.25, RAD + 2.2, vest).castShadow = false;
        });
        const roof = new T.Mesh(new T.PlaneGeometry(DOOR_W, (Z1 - Z0) / Math.cos(slope)), roofMat);
        roof.position.set(0, DOOR_H + 0.2 + (Z1 - Z0) / 2 * RISE / GO, (Z0 + Z1) / 2); roof.rotation.x = Math.PI / 2 - slope; vest.add(roof);
        solid(new T.BoxGeometry(DOOR_W, 0.24, 0.5), plainMat, 0, DOOR_H + 0.1, RAD + 0.32, vest);   // the head of the door, on the stair side
        solid(new T.BoxGeometry(DOOR_W, 0.04, 0.5), plainMat, 0, 0.02, RAD + 0.52, vest).castShadow = false;
        const topY = STEPS * RISE;
        const dayTex = P.canvasTex(32, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0.35)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
        const landing = new T.Mesh(new T.PlaneGeometry(DOOR_W, 3.6), new T.MeshBasicMaterial({ map: dayTex, color: 0x000000, fog: false, toneMapped: false }));
        landing.position.set(0, topY + 1.7, Z1 + 0.2); landing.rotation.y = Math.PI; vest.add(landing);
        const servantLamp = glow(0xffa050); servantLamp.scale.set(2.2, 2.2, 1); servantLamp.position.set(0.5, topY + 1.15, Z1 - 0.1); vest.add(servantLamp);
        // the founders' lamp, when she found it and lit it: Hermes left it on the last step
        const founders = new T.Group(); founders.position.set(0.86, RISE, RAD + 3.08); founders.visible = false; vest.add(founders);
        solid(new T.SphereGeometry(0.1, 14, 10), ormolu, 0, 0.07, 0, founders).scale.set(1.25, 0.7, 1);
        solid(new T.TorusGeometry(0.05, 0.012, 6, 14), ormolu, -0.15, 0.08, 0, founders);
        const foundersFlame = new T.Sprite(new T.SpriteMaterial({ map: SC.tex.flame(), color: 0xffc070, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        foundersFlame.scale.set(0.14, 0.26, 1); foundersFlame.position.set(0.1, 0.24, 0); founders.add(foundersFlame);
        const stairLight = new T.PointLight(0xffb060, 0, 8, 1.6); stairLight.position.set(0.7, 1.0, RAD + 3.2); scene.add(stairLight);
        const topLight = new T.PointLight(0xffa050, 0.8, 13, 1.4); topLight.position.set(0.3, topY - 1.2, Z1 - 3.4); scene.add(topLight);   // what comes down the stair from the top of it
        let lampLit = false, lampSeen = 0;
        live.push((t, dt, s) => {
          lampSeen -= dt;
          if (lampSeen <= 0) { lampSeen = 0.5; lampLit = get(KEYS.lamp) === 'lit'; }
          const fl = s.rm ? 1 : 1 + Math.sin(t * 10) * 0.06 + Math.sin(t * 23) * 0.03;
          founders.visible = lampLit; stairLight.intensity = lampLit ? 0.95 * fl : 0; foundersFlame.scale.set(0.14 * (2 - fl), 0.26 * fl, 1);
          servantLamp.material.opacity = 0.75 * fl * (1 - s.dawn);
          topLight.color.setRGB(1, 0.63 + 0.25 * s.dawn, 0.31 + 0.42 * s.dawn); topLight.intensity = 0.8 * fl * (1 - s.dawn) + 1.5 * s.dawn;
          landing.material.color.setRGB(0.1 + 1.0 * s.dawn, 0.045 + 0.84 * s.dawn, 0.02 + 0.62 * s.dawn);
        });
        // the door itself: a slab of sandstone, its eight sockets
        const door = new T.Group(); door.position.set(0, 0, RAD + 0.1); scene.add(door);
        const slab = solid(new T.BoxGeometry(DOOR_W, DOOR_H, 0.34), [stoneMat, stoneMat, stoneMat, stoneMat, paint({ map: doorTexture(), color: 0xc8a882 }, 0xffd0a0, 0.15), stoneMat], 0, DOOR_H / 2, 0, door);
        const sockGeo = new T.SphereGeometry(0.06, 14, 10);
        const sockets = Array.from({ length: 8 }, (_, k) => {
          const m = new T.Mesh(sockGeo, new T.MeshStandardMaterial({ color: 0x2a1c10, roughness: 0.5, emissive: 0xffc860, emissiveIntensity: 0 }));
          m.position.set(-DOOR_W / 2 + (80 + k * 50.3) / 512 * DOOR_W, DOOR_H * (1 - 600 / 704), 0.17); slab.add(m);
          return m;
        });
        sockets.forEach((m) => { m.position.y -= DOOR_H / 2; });
        const doorGlow = glow(0xffd890); doorGlow.scale.set(3.2, 1.2, 1); doorGlow.position.set(0, 0.55, 0.3); door.add(doorGlow);

        // ---- The Oracle, with the disc in her hands ----
        let oracle = null;
        try {
          oracle = SC.chars.oracle ? SC.chars.oracle(paint, { scale: 1.12 }) : SC.chars.elder(paint, { robe: 0x2e3552, trim: 0xb08a4a, mantle: 0x1c2034 });
          oracle.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          oracle.position.set(ORACLE[0], 0, ORACLE[1]); oracle.rotation.y = Math.PI; scene.add(oracle);
        } catch (e) { oracle = null; }
        const brass = paint({ color: 0xb88a3c, metalness: 0.35, roughness: 0.42, emissive: 0x1a0e04 }, 0xffe0a0, 0.45);
        const disc = new T.Group();
        const discBase = new T.Mesh(new T.CylinderGeometry(DR * 1.04, DR * 1.04, 0.035, 64), brass); discBase.rotation.x = Math.PI / 2; discBase.castShadow = true; disc.add(discBase);
        const rings = [0, 1, 2].map((r) => {
          const t = ringTextures(r);
          const m = new T.Mesh(new T.CircleGeometry(DR, 64), new T.MeshStandardMaterial({ map: t.map, transparent: true, metalness: 0.3, roughness: 0.45, emissive: 0xffd890, emissiveMap: t.glow, emissiveIntensity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 - r }));
          m.position.z = 0.019 + r * 0.002; m.renderOrder = 6 + r; disc.add(m);
          return m;
        });
        const north = new T.Mesh(new T.ConeGeometry(0.03, 0.07, 3), brass); north.position.set(0, DR * 1.04 + 0.03, 0.005); disc.add(north);
        const jewel = new T.Mesh(new T.SphereGeometry(DR * 0.15, 20, 14), new T.MeshStandardMaterial({ color: 0x5a3a10, roughness: 0.25, metalness: 0.2, emissive: 0xffc860, emissiveIntensity: 0 }));
        jewel.position.z = 0.03; jewel.scale.z = 0.5; disc.add(jewel);
        const jewelGlow = glow(0xffd890); jewelGlow.scale.set(0.9, 0.9, 1); jewelGlow.position.z = 0.06; disc.add(jewelGlow);
        const jewelLight = new T.PointLight(0xffd890, 0, 3, 1.6); jewelLight.position.z = 0.25; disc.add(jewelLight);
        const hover = new T.Mesh(new T.RingGeometry(DR * 0.7, DR * 0.98, 64), new T.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        hover.position.z = 0.026; hover.renderOrder = 10; disc.add(hover);
        if (oracle && oracle.userData.hold) { disc.rotation.set(0.12, Math.PI, 0); oracle.userData.hold.add(disc); }
        else { disc.position.set(ORACLE[0], 1.24, ORACLE[1] + 0.46); disc.rotation.x = -0.12; scene.add(disc); }

        // ---- Hermes and his lamp ----
        let H = null;
        try {
          H = P.buildHermes(T, glowTex);
          H.hermes.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          scene.add(H.hermes);
        } catch (e) { H = null; }
        const lamp = new T.PointLight(0xffc27a, 1.1, 6, 1.6); scene.add(lamp);

        // ---- The feel: a cool lens, dust in the light, a body for Hermes ----
        let fx = null, motes = null;
        try {
          if (window.EclipseFX) {
            fx = window.EclipseFX.kit(renderer, scene, H, {
              look: { bloom: 0.75, threshold: 0.82, knee: 0.2, vignette: 0.48, grain: 0.03, ca: 0.12, sat: 1.02, contrast: 1.05, gain: [0.98, 1.0, 1.05], shade: 0.3, shadeColor: [0.42, 0.46, 0.7] },
              sandColor: 0x7a6a5a, printsOn: false, scale: 1, wind: [0, 0, 0], ambient: null, sparkColor: 0xffe0a0
            });
            motes = window.EclipseFX.particles(scene, { max: lowPower ? 160 : 320, additive: true, wind: [0.03, 0, 0.02] });
          }
        } catch (e) { fx = null; }

        scene.updateMatrixWorld(true);
        const dp = disc.getWorldPosition(new T.Vector3());
        return { T, renderer, scene, camera, discAt: [dp.x, dp.y, dp.z], lowPower, beam, beamLight, hemi, lamps, door, slab, sockets, doorGlow, oracle, disc, rings, hover, jewel, jewelGlow, jewelLight,
          beamPath, pool, live, ringAng: [0, 1, 2].map((r) => -rot[r] * Math.PI / 4), H, hermes: H && H.hermes, lamp, fx, motes, moteAcc: 0, altar,
          balBeam, balPans, balBlocks, balGold, balTilt: 0, moon: 0,
          ray: new T.Raycaster(), hMove: null, hGoal: null, discPlaced: 0, discFrom: null,
          cam: { yaw: 0, pitch: 0, dist: 1, tYaw: 0, tPitch: 0, tDist: 1, p: null, l: null } };
      }

      // ---- Keeping the scene in step with the game ----
      function shortTurn(a, b) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
      function moveTo(obj, x, z, dur, yaw) {
        if (dur <= 0 || reduced()) { obj.position.x = x; obj.position.z = z; if (yaw != null) obj.rotation.y = yaw; return null; }
        return { fx: obj.position.x, fz: obj.position.z, tx: x, tz: z, t: 0, dur, ry0: obj.rotation.y, ry1: yaw == null ? obj.rotation.y : yaw };
      }
      function stepMv(obj, mv, dt) {
        if (!mv) return null;
        mv.t += dt;
        const u = Math.min(1, mv.t / mv.dur), e = ease(u);
        obj.position.x = mv.fx + (mv.tx - mv.fx) * e;
        obj.position.z = mv.fz + (mv.tz - mv.fz) * e;
        obj.rotation.y = mv.ry0 + shortTurn(mv.ry0, mv.ry1) * Math.min(1, mv.t / Math.min(0.3, mv.dur));
        return u >= 1 ? null : mv;
      }
      // the door stands until the sigil, then sinks into the floor; inside, Hermes waits before the Oracle
      const doorOpen = (now) => (!isAwake() ? 0 : !view.sigilT || reduced() ? 1 : clamp(((now || performance.now()) - view.sigilT - 1700) / 2600, 0, 1));
      function steerHermes(snap) {
        if (!G || !G.hermes) return;
        const inside = isAwake() && doorOpen() >= 0.6;
        const [x, z] = inside ? SPOT_IN : SPOT_OUT;
        if (!snap && G.hGoal && G.hGoal[0] === x && G.hGoal[1] === z) return;
        G.hGoal = [x, z];
        const h = G.hermes;
        if (snap || !G.hGoal0) { h.position.set(x, 0.02, z); h.rotation.y = 0; G.hGoal0 = true; G.hMove = null; return; }
        const d = Math.hypot(x - h.position.x, z - h.position.z);
        G.hMove = moveTo(h, x, z, Math.min(4.5, d / 1.7), faceYaw(x - h.position.x, z - h.position.z));
      }
      function syncWorld() {
        if (!G) return;
        const snap = view.snapNext;
        // each ring turns the short way to where it now stands
        [0, 1, 2].forEach((r) => {
          let goal = -rot[r] * Math.PI / 4;
          while (goal - G.ringAng[r] > Math.PI) goal -= Math.PI * 2;
          while (goal - G.ringAng[r] < -Math.PI) goal += Math.PI * 2;
          G.rings[r].userData.goal = goal;
          if (snap) G.ringAng[r] = goal;
        });
        if (snap) {
          G.discPlaced = isDone() ? 1 : 0;
          if (G.discPlaced) placeDisc(1);
        }
        steerHermes(snap);
        view.snapNext = false;
      }
      // after the vow she lays the disc on the altar, face up in the light
      function placeDisc(k) {
        const T = G.T, d = G.disc;
        if (!G.discFrom) {
          G.scene.updateMatrixWorld(true);
          const p = new T.Vector3(), q = new T.Quaternion();
          d.getWorldPosition(p); d.getWorldQuaternion(q);
          G.scene.attach(d);
          G.discFrom = { p, q };
          G.discTo = { p: new T.Vector3(ALTAR[0] - 0.05, 1.07, ALTAR[1] + 0.35), q: new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0)) };
        }
        const e = ease(k);
        d.position.lerpVectors(G.discFrom.p, G.discTo.p, e);
        d.position.y += Math.sin(e * Math.PI) * 0.35;
        d.quaternion.copy(G.discFrom.q).slerp(G.discTo.q, e);
      }

      // ---- The disc under the pointer: which ring, and what a click does ----
      function ringUnder(e) {
        if (!G || !el.canvas) return -1;
        const r = el.canvas.getBoundingClientRect();
        const ndc = new G.T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        G.ray.setFromCamera(ndc, G.camera);
        const hit = G.ray.intersectObject(G.rings[0], false)[0];
        if (!hit) return -1;
        const local = G.rings[0].worldToLocal(hit.point.clone());
        const f = Math.hypot(local.x, local.y) / DR;
        return RING_R.findIndex(([a, b]) => f >= a && f < b);
      }
      const canTurn = () => !!(G && isAwake() && !whenRead() && !busyOverlay() && view.phase === 'disc' && modal.style.display !== 'none');
      function setHover(ring) {
        view.hover = canTurn() ? ring : -1;
        if (el.canvas) el.canvas.style.cursor = view.hover >= 0 ? 'pointer' : '';
        if (!el.aim) return;
        if (view.hover >= 0) {
          const s = STARS[view.hover];
          el.aim.textContent = s.ring + ' · ' + s.name + ' points ' + SPOKE_NAMES[starSpoke(view.hover)] + (ringTrue(view.hover) ? ' ✓' : '') + ' · click ⟳, right-click ⟲';
          el.aim.classList.add('is-on');
          el.aim.classList.toggle('is-true', ringTrue(view.hover));
        } else el.aim.classList.remove('is-on');
      }
      function bindPointer() {
        const c = el.canvas;
        if (!c || c.__oraclePointer) return;
        c.__oraclePointer = true;
        c.style.touchAction = 'none';
        const pt = { down: false, x: 0, y: 0, moved: 0, button: 0 };
        c.addEventListener('contextmenu', (e) => e.preventDefault());
        c.addEventListener('pointerdown', (e) => { pt.down = true; pt.x = e.clientX; pt.y = e.clientY; pt.moved = 0; pt.button = e.button; try { c.setPointerCapture(e.pointerId); } catch (err) {} });
        c.addEventListener('pointermove', (e) => {
          if (pt.down) {
            const dx = e.clientX - pt.x, dy = e.clientY - pt.y;
            pt.moved += Math.abs(dx) + Math.abs(dy);
            if (G && pt.moved > 4) { G.cam.tYaw = clamp(G.cam.tYaw - dx * 0.003, -0.5, 0.5); G.cam.tPitch = clamp(G.cam.tPitch + dy * 0.003, -0.3, 0.45); }
            pt.x = e.clientX; pt.y = e.clientY;
          } else setHover(ringUnder(e));
        });
        c.addEventListener('pointerup', (e) => {
          if (!pt.down) return;
          pt.down = false;
          if (pt.moved > 6 || !canTurn()) return;
          const ring = ringUnder(e);
          if (ring >= 0) { turn(ring, pt.button === 2 || e.shiftKey ? -1 : 1); setHover(ring); }
        });
        c.addEventListener('pointercancel', () => { pt.down = false; });
        c.addEventListener('pointerleave', () => setHover(-1));
        c.addEventListener('wheel', (e) => { if (!G) return; e.preventDefault(); G.cam.tDist = clamp(G.cam.tDist * Math.exp(e.deltaY * 0.0012), 0.6, 1.7); }, { passive: false });
      }

      // ---- The camera: the door from the stair, the disc close in her hands, the two of them, the whole chamber ----
      function cameraPhase() {
        if (isDone()) return 'end';
        if (!isAwake() || (view.sigilT && performance.now() - view.sigilT < 5200)) return 'door';
        if (!whenRead()) return discTrue() ? 'weigh' : 'disc';
        return 'vow';
      }
      const SHOTS = {
        door: { p: [0.85, 2.5, RAD + 5.4], l: [0.05, 1.55, RAD] },
        disc: { p: [0.16, 1.42, 0.6], l: [0, 1.28, ORACLE[1] + 0.48] },
        weigh: { p: [2.55, 2.2, -0.75], l: [0, 1.5, ALTAR[1] + 0.12] },   // the balance on the altar, the Oracle beside it
        vow: { p: [3.3, 2.0, 1.5], l: [-0.1, 1.45, 0.0] },
        end: { p: [-3.4, 2.4, 3.2], l: [0, 1.3, -1.2] }
      };
      function shotFor(ph) {
        if (ph !== 'disc' || !G.discAt) return SHOTS[ph];
        const [x, y, z] = G.discAt;
        return { p: [x + 0.18, y + 0.12, z + 1.25], l: [x, y, z] };
      }
      function placeCamera(dt, snap) {
        const cam = G.camera, c = G.cam;
        let p, l;
        const cf = cine && cine.active ? cine.frame(dt) : null;
        if (cf) { p = cf.p; l = cf.l; snap = true; }
        else {
          const ph = cameraPhase();
          if (ph !== view.phase) { view.phase = ph; c.tYaw = 0; c.tPitch = 0; c.tDist = 1; setHover(-1); }
          const k = Math.min(1, dt * 4);
          c.yaw += (c.tYaw - c.yaw) * k; c.pitch += (c.tPitch - c.pitch) * k; c.dist += (c.tDist - c.dist) * k;
          const s = shotFor(ph);
          // orbit the shot's own point by her drag, and come closer or further with the wheel
          const ox = s.p[0] - s.l[0], oy = s.p[1] - s.l[1], oz = s.p[2] - s.l[2];
          const d0 = Math.hypot(ox, oy, oz), yaw0 = Math.atan2(ox, oz), pit0 = Math.asin(oy / d0);
          const yaw = yaw0 + c.yaw, pit = clamp(pit0 + c.pitch, -0.6, 1.2), d = d0 * c.dist;
          p = [s.l[0] + Math.sin(yaw) * Math.cos(pit) * d, s.l[1] + Math.sin(pit) * d, s.l[2] + Math.cos(yaw) * Math.cos(pit) * d];
          l = s.l.slice();
        }
        if (!c.p || snap) { c.p = p.slice(); c.l = l.slice(); }
        else {
          const k = 1 - Math.exp(-dt * 2.2);
          for (let i = 0; i < 3; i++) { c.p[i] += (p[i] - c.p[i]) * k; c.l[i] += (l[i] - c.l[i]) * k; }
        }
        cam.position.set(c.p[0], c.p[1], c.p[2]);
        cam.lookAt(c.l[0], c.l[1], c.l[2]);
      }
      function openingShots() {
        return [
          { from: { p: [0, 4.6, RAD + 7.5], l: [0, 1.4, RAD] }, to: { p: [0, 2.6, RAD + 5.2], l: [0, 1.6, RAD] }, dur: 5.5, kicker: 'STATION 19', title: "THE ORACLE'S HORIZON", line: 'The inner stair of Tower II goes down a long way, into the cool and the dark.' },
          { from: { p: [0.6, WALL_H + 2.6, 1.2], l: [0, 0.6, -1.6] }, to: { p: [0.4, WALL_H, 2.4], l: [0, 0.8, -1.8] }, dur: 5.5, line: 'Behind its door, a round chamber with an opening in the roof. Grey light falls on an altar.' },
          { from: { p: [1.7, 1.7, 1.4], l: [0, 1.6, ORACLE[1]] }, to: { p: [1.0, 1.65, 0.7], l: [0, 1.65, ORACLE[1]] }, dur: 5.5, line: 'And beside it, someone standing very still: veiled, humming a song with no words.' }
        ];
      }

      // ---- The frame ----
      function drawFrame(now, dt) {
        if (!G) return;
        const t = now / 1000, rm = reduced(), done = isDone(), lit = discTrue() && isAwake();
        // Hermes walks in once the door is down, and looks up at her
        steerHermes(false);
        if (G.hermes) {
          if (G.hMove) G.hMove = stepMv(G.hermes, G.hMove, dt);
          else G.hermes.rotation.y += shortTurn(G.hermes.rotation.y, 0) * Math.min(1, dt * 4);
          G.hermes.position.y = 0.02;
          if (G.H && G.H.flame) G.H.flame.getWorldPosition(G.lamp.position); else G.lamp.position.set(G.hermes.position.x, 1.4, G.hermes.position.z);
          G.lamp.intensity = 1.1 + (rm ? 0 : Math.sin(t * 11) * 0.07);
        }
        // the door: its sockets light one by one for the sigil, then it sinks, grinding, into the floor
        const sockN = !isAwake() ? 0 : !view.sigilT || rm ? 8 : clamp(Math.floor((now - view.sigilT) / 190), 0, 8);
        G.sockets.forEach((m, k) => { m.material.emissiveIntensity = k < sockN ? 1.6 : 0; });
        G.doorGlow.material.opacity = sockN && doorOpen(now) < 1 ? 0.35 * (1 - doorOpen(now)) : 0;
        const open = doorOpen(now), was = G.door.position.y;
        G.door.position.y = -ease(open) * (DOOR_H + 0.05);
        G.door.visible = open < 1;
        if (Math.abs(G.door.position.y - was) > 1e-4 && G.fx) {
          G.fx.shake.add(0.02);
          if (Math.random() < dt * 14) G.fx.puff({ x: (Math.random() - 0.5) * DOOR_W, y: 0.1, z: RAD + 0.4 }, 3, { color: 0x9a8a72, alpha: 0.3, size: [0.2, 0.45], up: [0.2, 0.6] });
        }
        // the rings turn to where she set them; the hovered one lights a little
        G.rings.forEach((m, r) => {
          const goal = m.userData.goal == null ? G.ringAng[r] : m.userData.goal;
          G.ringAng[r] += rm ? goal - G.ringAng[r] : (goal - G.ringAng[r]) * Math.min(1, dt * 9);
          m.rotation.z = G.ringAng[r];
          const want = lit ? 1.1 : (view.hover === r ? 0.22 : 0);
          m.material.emissiveIntensity += (want - m.material.emissiveIntensity) * Math.min(1, dt * 6);
        });
        if (view.hover >= 0 && !lit) {
          if (G.hover.userData.ring !== view.hover) {
            const [a, b] = RING_R[view.hover];
            G.hover.userData.ring = view.hover;
            G.hover.geometry.dispose(); G.hover.geometry = new G.T.RingGeometry(DR * a, DR * b, 64);
          }
          G.hover.material.opacity = 0.08 + (rm ? 0 : 0.04 * Math.sin(t * 5));
        } else G.hover.material.opacity = 0;
        // the jewel: dark, then three short flashes and two long ones, then a steady glow
        const pulse = el.disc && el.disc.classList.contains('is-pulse');
        const jw = !lit ? 0 : pulse ? 3.2 : 1.1 + (rm ? 0 : 0.2 * Math.sin(t * 2));
        G.jewel.material.emissiveIntensity += (jw - G.jewel.material.emissiveIntensity) * Math.min(1, dt * 18);
        G.jewelGlow.material.opacity = G.jewel.material.emissiveIntensity * 0.28;
        G.jewelLight.intensity = G.jewel.material.emissiveIntensity * 0.9;
        // the end: the disc goes down on the altar, the veil comes up, the grey light turns gold
        const e = view.endT ? (now - view.endT) / 1000 : (done ? 99 : -1);
        if (done) {
          const k = rm ? 1 : clamp(e / 1.8, 0, 1);
          if (k > G.discPlaced || !G.discFrom) { G.discPlaced = k; placeDisc(k); }
        }
        const veil = done ? (rm ? 1 : clamp((e - 1.6) / 2.2, 0, 1)) : 0;
        if (G.oracle) {
          if (G.oracle.userData.lift) G.oracle.userData.lift(veil);
          if (G.oracle.userData.look && G.hermes) G.oracle.userData.look({ x: G.hermes.position.x, y: 1.6, z: G.hermes.position.z });
          if (G.oracle.userData.update) G.oracle.userData.update(t);
        }
        const warm = done ? (rm ? 1 : clamp((e - 1.2) / 3, 0, 1)) : (lit ? 0.35 : 0);
        // while she weighs, the beam is leaving the altar (and comes back white with the moon)
        const wgh = weighing(), lk = wgh ? (light.gone ? 0.08 : 0.3 + 0.7 * lightFrac()) : 1, cold = wgh && light.moon ? 1 : 0;
        G.beam.material.color.setRGB(0.6 + 0.4 * warm - 0.05 * cold, 0.66 + 0.2 * warm + 0.06 * cold, 0.85 - 0.35 * warm + 0.12 * cold);
        G.beam.material.opacity = (0.14 + 0.1 * warm + (rm ? 0 : 0.015 * Math.sin(t * 0.7))) * lk;
        G.beamLight.color.setRGB(0.72 + 0.28 * warm, 0.77 + 0.1 * warm, 0.91 - 0.4 * warm);
        G.beamLight.intensity = (1.5 + 0.8 * warm) * (0.35 + 0.65 * lk);
        G.pool.material.color.copy(G.beam.material.color); G.pool.material.opacity = (0.3 + 0.2 * warm) * lk;
        // the scenery keeps step: the sky at the top of the shaft, the fires and lamps, the cloth by the door
        G.moon += ((cold ? 1 : 0) - G.moon) * (rm ? 1 : Math.min(1, dt * 1.5));
        const hour = { dawn: done ? warm : 0, cold: G.moon, lk, rm };
        G.live.forEach((fn) => fn(t, dt, hour));
        // the balance: it leans under a word, swings when the weight is wrong (never which way), and stands level when it settles
        if (G.balBeam) {
          const st = wgh ? bal.state : 'settled', age = (now - bal.t) / 1000;
          let want = st === 'loaded' ? 0.2 : 0, sway = 0;
          if (!rm) {
            if (st === 'idle') sway = 0.035 * Math.sin(t * 1.3);
            else if (st === 'loaded') sway = 0.03 * Math.sin(t * 1.7);
            else if (st === 'swing') { want = 0.2; sway = 0.42 * Math.exp(-age * 1.6) * Math.sin(age * 9); }
          }
          G.balTilt += (want - G.balTilt) * Math.min(1, dt * 3);
          G.balBeam.rotation.z = G.balTilt + sway;
          G.balPans.forEach((p) => { p.rotation.z = -G.balBeam.rotation.z; });
          const wlen = wgh && wordFound() && riddle() ? riddle().word.length : 0;
          G.balBlocks.forEach((m, k) => { m.visible = k < wlen; });
          G.balGold.forEach((m, k) => { m.visible = k < weighStep(); });
        }
        // dust turning slowly in the light, oil lamps breathing in the niches
        if (G.motes && !rm) {
          G.moteAcc += dt * (G.lowPower ? 8 : 16);
          const n = Math.floor(G.moteAcc); G.moteAcc -= n;
          for (let i = 0; i < n; i++) {
            const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.95, u = Math.random() * 0.8, bp = G.beamPath;
            G.motes.emit({ x: bp.a.x + bp.d.x * u + Math.cos(a) * r, y: bp.a.y + bp.d.y * u, z: bp.a.z + bp.d.z * u + Math.sin(a) * r }, 1, { color: warm > 0.5 ? 0xffe2a0 : 0xd8e0ff, size: [0.02, 0.05], speed: [0, 0.05], up: [-0.03, 0.05], gravity: 0, drag: 0.2, life: [3, 6], alpha: 0.5, fadeIn: 0.4, spread: 0.1 });
          }
        }
        G.lamps.forEach((lp) => {
          const fl = rm ? 1 : 1 + Math.sin(t * 9 + lp.ph) * 0.08 + Math.sin(t * 23 + lp.ph) * 0.04;
          lp.l.intensity = 0.9 * fl; lp.f.scale.set(0.16 * (2 - fl), 0.3 * fl, 1);
        });
        if (G.fx) G.fx.frame(dt, G.camera);
        if (G.motes) G.motes.update(dt, G.camera, G.renderer);
        placeCamera(dt, false);
        if (G.fx) G.fx.render(G.scene, G.camera, dt); else G.renderer.render(G.scene, G.camera);
        if (G.adapt) G.adapt(dt); else if (P.fitSpeed) G.adapt = P.fitSpeed(G.renderer);
      }
      function frame(t) {
        if (!G || modal.style.display === 'none') return;
        const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016;
        lastT = t;
        drawFrame(t, dt);
        raf = requestAnimationFrame(frame);
      }
      function fit() {
        if (!G || !el.stage) return;
        const w = el.stage.clientWidth || 800, h = el.stage.clientHeight || 450;
        G.renderer.setSize(w, h, false);
        G.camera.aspect = w / Math.max(1, h);
        G.camera.updateProjectionMatrix();
      }

      // ---- The moments the scene acts out ----
      const react = (kind) => { if (G && G.fx && G.fx.gait) G.fx.gait.react(kind); };
      const oracleDoes = (kind) => { if (G && G.oracle && G.oracle.userData.react) G.oracle.userData.react(kind); };
      function sceneSigil() {
        view.sigilT = performance.now();
        if (G && G.fx) G.fx.triumph({ x: 0, y: 0.8, z: RAD + 0.4 }, 0.5);
        subtitle('One by one the eight sockets of the door glow. Then the whole slab sinks into the floor, grinding, and the grey light of the chamber spills out.', 5.5, 'act');
      }
      function sceneTurn(ring, trueNow, allTrue) {
        if (!G || !G.fx) return;
        if (allTrue) {
          const p = new G.T.Vector3(); G.jewel.getWorldPosition(p);
          G.fx.triumph({ x: p.x, y: p.y, z: p.z }, 0.35);
          subtitle('The three stars point true. Every sighting on the disc lights up, and the jewel at its heart begins to flash.', 5, 'act');
          oracleDoes('nod');
        } else if (trueNow) {
          const p = new G.T.Vector3(); G.rings[ring].getWorldPosition(p);
          G.fx.sparks.emit({ x: p.x, y: p.y, z: p.z + 0.05 }, 8, { color: 0xffe0a0, size: [0.015, 0.03], speed: [0.1, 0.4], up: [0.1, 0.4], life: [0.4, 0.8], alpha: 0.9, gravity: -0.6, spread: 0.4 });
        }
      }
      function sceneSettle(i) {
        if (!G || !G.fx || !G.balBeam) return;
        const p = new G.T.Vector3(); G.balBeam.getWorldPosition(p);
        G.fx.triumph({ x: p.x, y: p.y, z: p.z }, 0.3 + 0.15 * i);
      }
      function sceneRead(ok) {
        if (ok) { setTimeout(() => { if (modalOpen()) subtitle('“December,” Hermes says. “The eighteenth to the twentieth.” She lowers the disc a little, and listens.', 5, 'act'); }, reduced() ? 200 : 6200); oracleDoes('nod'); react('wonder'); }
        else react('worry');
      }
      function sceneWord(word) {
        subtitle('Hermes, very softly: “' + word.charAt(0) + word.slice(1).toLowerCase() + '…”', 2.4, 'act');
        if (G && G.H && G.hermes) react('nod');
      }
      function sceneVowWrong() { subtitle('She listens with her head tilted, and slowly shakes it.', 3.4, 'act'); oracleDoes('shake'); react('worry'); }
      function sceneVow() {
        view.endT = performance.now();
        react('wonder');
        subtitle('“You were always the treasure.”', 3, 'act');
        view.endTimers.forEach(clearTimeout);
        view.endTimers = [
          setTimeout(() => { if (modal.style.display !== 'none') subtitle('Her hands let go of the disc. Then she lifts the veil herself.', 4.5, 'act'); }, reduced() ? 200 : 2600),
          setTimeout(() => {
            if (modal.style.display === 'none') return;
            subtitle('It is Aurelia: older, a white streak in her grey hair, lapis blue under her nails. Her eyes are exactly the same.', 6.5, 'act');
            oracleDoes('bow');
            if (G && G.fx && G.oracle) G.fx.triumph({ x: ORACLE[0], y: 1.9, z: ORACLE[1] }, 0.9);
          }, reduced() ? 400 : 4600)
        ];
      }

      // ---- Controls ----
      el.ringBtns.forEach((pair, ring) => {
        if (pair[0]) pair[0].addEventListener('click', () => turn(ring, -1));
        if (pair[1]) pair[1].addEventListener('click', () => turn(ring, 1));
      });
      if (el.speak) el.speak.addEventListener('click', speakSigil);
      if (el.keyInput) el.keyInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') speakSigil(); });
      if (el.wordBtn) el.wordBtn.addEventListener('click', tryWord);
      if (el.wordInput) el.wordInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryWord(); });
      if (el.weighBtn) el.weighBtn.addEventListener('click', tryWeight);
      if (el.weightInput) el.weightInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryWeight(); });
      if (el.moonBtn) el.moonBtn.addEventListener('click', lightBack);
      if (el.hourBox) el.hourBox.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-hour]'); if (b) pickHour(b.getAttribute('data-hour')); });
      if (el.unsay) el.unsay.addEventListener('click', unsay);
      if (el.vow) el.vow.addEventListener('click', speakVow);
      if (el.coinBtn) el.coinBtn.addEventListener('click', askCoin);
      if (el.pebbleBtn) el.pebbleBtn.addEventListener('click', askPebble);
      if (el.stairBtn) el.stairBtn.addEventListener('click', stairChain);
      if (el.rewardBtn) el.rewardBtn.addEventListener('click', showReward);
      if (window.RelicUse) {
        // the Use button of the satchel
        window.RelicUse.register('servant_coin', () => { if (!modalOpen() || !coinWaits()) return false; setCoin(); return true; });
        window.RelicUse.register('tuning_pebble', () => { if (!modalOpen() || !pebbleWaits()) return false; givePebble(); return true; });
      }

      // ---- Open / close ----
      const fiveSeals = () => [1, 2, 3, 4, 5].every((i) => get('order_seal_cairn_' + i) === 'true');
      function canOpen() {
        if (isDone()) return true;
        if (typeof window.isAdminTester === 'function' && window.isAdminTester()) return true;
        if (get('order_polybius_stele_completed') !== 'true' || !fiveSeals()) return false;
        return typeof window.isOracleStairOver === 'function' ? window.isOracleStairOver() : false;
      }
      // The Servant's coin (a caught lie at the gates) has the half-lit disc on one face: the Oracle's sign. Hermes holds it up to the slab.
      function coinNote() {
        const f = window.GatesRoad ? window.GatesRoad.flags() : {};
        if (!f.coin) return '';
        if (hints && hints.grant) hints.grant('s19-sigil', 1);
        return " The Servant's coin has the half-lit disc on one face, and the slab has the same disc over the sockets. The Servant's last word about it: “do not read a beacon where it stands”.";
      }
      // ---- How to play ----
      function showHowto(page) {
        if (!el.howto) return;
        howtoPage = page || 0;
        el.howto.hidden = false;
        el.howto.querySelectorAll('.chasm3d-howto-page').forEach((p) => { p.hidden = Number(p.getAttribute('data-page')) !== howtoPage; });
        const count = $('oracle3d-howto-count'); if (count) count.textContent = (howtoPage + 1) + ' of 4';
        const dots = $('oracle3d-howto-dots'); if (dots) dots.querySelectorAll('i').forEach((d, n) => d.classList.toggle('is-on', n === howtoPage));
        const next = $('btn-oracle-howto-next'); if (next) next.textContent = howtoPage === 3 ? 'Begin' : 'Next →';
        setHover(-1);
      }
      function focusTarget() {
        if (isDone()) return el.rewardBtn;
        if (!isAwake()) return el.keyInput;
        if (!whenRead()) return discTrue() ? (light.gone ? el.moonBtn : wordFound() ? el.weightInput : el.wordInput) : el.ringBtns[0][1];
        if (!hourRead()) return el.hourBox && el.hourBox.querySelector('button');
        return el.tiles && el.tiles.querySelector('button:not([disabled])');
      }
      function hideHowto() {
        if (el.howto) el.howto.hidden = true;
        set(HOWTO_KEY, 'seen');
        const target = focusTarget();
        if (target && modal.style.display !== 'none') target.focus({ preventScroll: true });
        if (!stairDone()) setTimeout(stairChain, 500);
      }
      if (el.help) el.help.addEventListener('click', () => showHowto(0));
      const hb = $('btn-oracle-howto-back'), hn = $('btn-oracle-howto-next'), hs = $('btn-oracle-howto-skip');
      if (hb) hb.addEventListener('click', () => { if (howtoPage === 0) hideHowto(); else showHowto(howtoPage - 1); });
      if (hn) hn.addEventListener('click', () => { if (howtoPage >= 3) hideHowto(); else showHowto(howtoPage + 1); });
      if (hs) hs.addEventListener('click', hideHowto);

      let returnFocusTo = null, scrollLockY = 0;
      function lockHubScroll(on) {
        const root = document.documentElement, body = document.body;
        if (!root || !body) return;
        if (on) {
          scrollLockY = window.scrollY || window.pageYOffset || 0;
          root.classList.add('game-open');
          body.style.overflow = 'hidden'; body.style.position = 'fixed'; body.style.top = '-' + scrollLockY + 'px';
          body.style.left = '0'; body.style.right = '0'; body.style.width = '100%';
        } else {
          body.style.overflow = ''; body.style.position = ''; body.style.top = ''; body.style.left = ''; body.style.right = ''; body.style.width = '';
          window.scrollTo(0, scrollLockY || 0);
        }
      }
      function stopHubScroll(e) {
        // the reward card may scroll (it is taller than the screen on a laptop); the stage and the map behind must not
        if (e.target.closest && e.target.closest('.chasm3d-reward')) return;
        const panel = el.dispatch && el.dispatch.closest('.chasm3d-panel');
        if (panel && panel.contains(e.target) && (panel.scrollHeight > panel.clientHeight + 1 || panel.parentElement.scrollHeight > panel.parentElement.clientHeight + 1)) return;
        if (el.howto && el.howto.contains(e.target)) return;
        if (e.target === el.canvas) return;
        e.preventDefault();
      }
      function openOracleModal() {
        if (!canOpen()) {
          const toast = typeof window.showDesertToast === 'function' ? window.showDesertToast : null;
          if (!toast) return;
          if (get('order_polybius_stele_completed') !== 'true') toast('✦ TERRA INCOGNITA ✦ Save the Servant of Tower II (Station 18) before the inner stair opens.');
          else if (!fiveSeals()) {
            // The Servant leads the seeker back to Cairn I (and lifts its lock: four seals are more than enough)
            if (typeof window.checkServantCairnRequirement === 'function' && window.checkServantCairnRequirement()) return;
            toast("'She receives no one until the five seals are home.' The first seal still sleeps by the dry wash, at Cairn I.");
          }
          else toast('Hermes is waiting for dawn by the inner stair. Open the Cliffside Workshop: he will wire you before he goes down.');
          return;
        }
        // With five seals home, the bronze doors of the gates open first (once), and the welcome depends on the road taken
        if (!isDone() && fiveSeals() && window.GatesRoad && window.GatesRoad.needsReturn() && typeof window.openGatesTowerIIModal === 'function') {
          window.openGatesTowerIIModal({ mode: 'return', onDone: openOracleModal });
          return;
        }
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        modal.style.display = 'flex';
        modal.classList.remove('closing');
        lockHubScroll(true);
        modal.addEventListener('wheel', stopHubScroll, { passive: false });
        modal.addEventListener('touchmove', stopHubScroll, { passive: false });
        returnFocusTo = document.activeElement;
        if (!G && el.canvas) G = buildWorld();
        bindPointer();
        if (G && !cine && el.stage && P.cinema) {
          cine = P.cinema(el.stage, {
            reduced,
            onShot: (i, sh) => { if (sh.line) subtitle(sh.line, sh.dur + 30); if (i === 0) cue('whoosh', { dur: 1.8 }); }
          });
        }
        if (el.stage) el.stage.classList.toggle('is-flat', !G);
        if (G && 'ResizeObserver' in window && !el.stage.__oracleFit) { el.stage.__oracleFit = true; new ResizeObserver(fit).observe(el.stage); }
        fit();
        view.snapNext = true; view.sigilT = 0; view.endT = 0; view.phase = ''; view.hover = -1;
        if (G) { G.cam.p = null; G.hGoal = null; G.hGoal0 = false; G.hMove = null; }
        if (el.fade) el.fade.classList.remove('is-on');
        if (isDone()) { applyVictory(); say("She is grinding lapis by the altar, Silvia, and humming. Every now and then she looks up at me as if to check that I am still here. I am."); }
        else if (!isAwake() && !stairDone()) say(get(KEYS.key)
          ? "The door is open, Silvia, and the stair goes down into the dark. The Servant stays at the top: this door is not his to open."
          : "Silvia, we are back at the door of the inner stair, with the five seals home in the arch. The Servant locked it behind us at dawn, and he is watching my hands.");
        else if (!isAwake()) say(ARRIVE + (RU() ? coinLine() : coinNote()));
        else if (!whenRead() && !discTrue()) say("She is still holding the disc up for us, Silvia, patient as stone. Set the rings by the sky.");
        else if (!whenRead()) { startWeighing(); singRiddle(); }
        else if (!hourRead()) say("The eighteenth to the twentieth of December, Silvia. And she is still holding up one finger: at what hour do her doors open?");
        else say("She is waiting, Silvia, with her lips moving on words she cannot quite find. Give them back to her.");
        render();
        setTimeout(mood, 700);   // the bed starts on its next poll (600 ms) and resets the intensity to 0.5
        const finishOpen = () => {
          if (get(HOWTO_KEY) !== 'seen' && !isDone()) { showHowto(0); return; }
          // won, but closed before the closing film: it plays now, and the reward rises after it
          if (isDone() && G && cine && !reduced() && get(CINE_OUTRO) !== 'seen') { outro(showReward); return; }
          const target = focusTarget();
          if (target) setTimeout(() => { if (modal.style.display !== 'none') target.focus({ preventScroll: true }); }, 60);
          if (!stairDone()) setTimeout(stairChain, 900);
        };
        lastT = 0;
        cancelAnimationFrame(raf);
        if (G) raf = requestAnimationFrame(frame);
        clearInterval(light.timer); light.last = 0;
        light.timer = setInterval(lightTick, 250);
        if (G && cine && !reduced() && !isDone() && get(CINE_INTRO) !== 'seen') {
          cineClosed = false;
          cine.start(openingShots(), () => { if (!cineClosed) set(CINE_INTRO, 'seen'); finishOpen(); });
        } else finishOpen();
      }
      function closeOracleModal() {
        if (modal.style.display === 'none') return;
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        stopPulse();
        hideReward(true);
        clearInterval(light.timer); light.last = 0;
        if (window.RelicUse && window.RelicUse.isOpen()) window.RelicUse.close();
        if (cine && cine.active) { cineClosed = true; cine.skip(); }
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        setHover(-1);
        if (el.fade) el.fade.classList.remove('is-on');
        modal.classList.add('closing');
        modal.removeEventListener('wheel', stopHubScroll);
        modal.removeEventListener('touchmove', stopHubScroll);
        cancelAnimationFrame(raf);
        setTimeout(() => { modal.style.display = 'none'; modal.classList.remove('closing'); lockHubScroll(false); }, 220);
        if (returnFocusTo && typeof returnFocusTo.focus === 'function' && document.contains(returnFocusTo)) returnFocusTo.focus();
        returnFocusTo = null;
      }
      window.openOracleModal = openOracleModal;
      window.closeOracleModal = closeOracleModal;
      if (el.close) el.close.addEventListener('click', () => closeOracleModal());
      modal.addEventListener('click', (e) => { if (e.target === modal) closeOracleModal(); });
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || modal.style.display === 'none') return;
        if (cine && cine.active) { e.stopImmediatePropagation(); e.preventDefault(); cine.skip(); return; }
        if (el.howto && !el.howto.hidden) { e.stopImmediatePropagation(); hideHowto(); return; }
        if (rewardOpen() && (!$('modal-item-acquired') || $('modal-item-acquired').style.display === 'none')) { e.stopImmediatePropagation(); hideReward(); return; }
        closeOracleModal();
      }, true);

      // the Gilded Star's card first (when she has just won it), then straight to Hermes on the Field Wire:
      // the Desert Path ends there, with the farewell at the gates (hub/js/desert-farewell.js)
      function leaveForWire() {
        closeOracleModal();
        const go = () => {
          if (typeof window.switchMapPath === 'function') window.switchMapPath('desert', true);
          if (typeof window.updateDesertMapMarkers === 'function') window.updateDesertMapMarkers();
          const wireTab = document.querySelector('[data-view="view-field-wire"]');
          if (wireTab) wireTab.click();
          if (typeof window.showDesertToast === 'function') window.showDesertToast('✦ The first truth is yours ✦ Hermes is waiting for you on the Field Wire.');
        };
        if (justWon && typeof window.openItemAcquiredModal === 'function') { justWon = false; setTimeout(() => window.openItemAcquiredModal({ id: 'gilded_star' }, go), 260); }
        else go();
      }

      // Test hook for scripts/audit/web_smoke.py: the disc and the vow (they are in this source anyway) and the controls
      window.__oracle = {
        rings: RINGS.map((r) => r.join('')),
        stars: STARS.map((s) => ({ name: s.name, spoke: s.spoke })),
        tiles: TILES.slice(),
        rot: () => rot.slice(),
        letterAt: (ring, spoke) => letterAt(ring, spoke),
        turn: (ring, dir) => turn(ring, dir),
        riddles: RIDDLES.map((r) => ({ word: r.word, letters: r.word.length })),
        weighState: () => ({ step: weighStep(), word: wordFound(), light: +lightFrac().toFixed(3), gone: light.gone, moon: light.moon, balance: bal.state, beams: numOf(KEYS.beams) }),
        word: (w) => { if (el.wordInput) el.wordInput.value = w; tryWord(); },
        weigh: (n) => { if (el.weightInput) el.weightInput.value = String(n); tryWeight(); },
        expireLight: () => { if (weighing() && !light.gone) { light.left = 0; light.last = 0; lightGone(); } },
        moon: () => lightBack(),
        say: (i) => sayWord(i),
        hour: (h) => pickHour(h),
        vow: () => speakVow(),
        gfx: () => G,
        cine: () => !!(cine && cine.active), skipCine: () => { if (cine) cine.skip(); },
        showReward: () => showReward(), rewardOpen: () => rewardOpen(),
        relics: () => ({ key: get(KEYS.key), lamp: get(KEYS.lamp), coin: get(KEYS.coin), pebble: get(KEYS.pebble), stairDone: stairDone() }),
        stair: () => stairChain(),
        world: () => {
          if (!G) return { gl: false };
          return {
            gl: true, phase: view.phase, hermes: G.hermes ? [+G.hermes.position.x.toFixed(2), +G.hermes.position.z.toFixed(2)] : null,
            door: +(-G.door.position.y).toFixed(2), sockets: G.sockets.filter((m) => m.material.emissiveIntensity > 0).length,
            rings: G.ringAng.map((a) => +a.toFixed(2)), jewel: +G.jewel.material.emissiveIntensity.toFixed(2),
            onAltar: !!(G.discFrom && G.disc.parent === G.scene), veil: !!G.oracle, post: !!(G.fx && G.fx.post)
          };
        },
        aimRing: (ring) => {
          // where a ring of the disc is on the screen (its south letter), so a test can click it like she would
          if (!G) return null;
          G.scene.updateMatrixWorld(true);
          const [a, b] = RING_R[ring];
          const v = G.rings[0].localToWorld(new G.T.Vector3(0, -DR * (a + b) / 2, 0));
          v.project(G.camera);
          const r = el.canvas.getBoundingClientRect();
          return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
        },
        frames: (n) => { for (let i = 0; i < (n || 1); i++) drawFrame(performance.now() + i * 33, 1 / 30); },
        settle: () => { view.sigilT = 0; view.endT = 0; view.snapNext = true; syncWorld(); }
      };

      if (isDone()) applyVictory();
      else if (isAwake() && el.keyInput) { el.keyInput.value = SIGIL; el.keyInput.disabled = true; if (el.speak) el.speak.disabled = true; }
      render();
    })();
