
    // =========================================================================
    // 🌓 STATION 17 · THE ARCH OF THE SOLSTICE & CAIRN V (SHEET 16B)
    // Part I (journal): the eight-letter sigil of the midsummer ray opens the courtyard.
    // Part II (web only), The Autumn Dawn: in November the sun rises further south, so the ray enters the
    // arch at another place and keeps sliding west as the sun climbs (four steps). Silvia turns the bronze
    // mirrors so each ray reaches the brass ring of the altar before the sun moves on. The courtyard was
    // checked offline: every step has exactly one route, no setting lights two consecutive steps, and the
    // next step is 2 to 4 turns away.
    // Part III (web only), The Night Signal: a light on Tower II flashes patterns; Silvia answers with
    // Hermes's mirror (short and long flashes). The last pattern is the code of the brass disc.
    // Reward: the Seal of Cairn V (the fifth), two Ledger equations and the Signal Mirror.
    // =========================================================================
    (function initSolsticeArch() {
      const modal = document.getElementById('modal-solstice-arch');
      if (!modal) return;
      const sfx = window.sfx || null;
      const cue = (kind, o) => { const a = window.EclipseAmbience; return !!(a && a.sfx && a.sfx(kind, o)); };
      // A held key turns mirrors faster than the ticks should sound
      let lastTurnCue = 0;
      const turnCue = (i) => { const n = Date.now(); if (n - lastTurnCue < 80) return true; lastTurnCue = n; return cue('brassTurn', { i: i }); };
      const $ = (id) => document.getElementById(id);
      const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
      const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
      const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const KEYS = {
        awake: 'order_cairn5_awake',
        done: 'order_arch_solstice_completed',
        fails: 'order_cairn5_key_fails',
        hint: 'order_cairn5_hint',
        mirrors: 'order_cairn5_mirrors',
        dawnDone: 'order_cairn5_dawn_done',
        dawnFails: 'order_cairn5_dawn_fails',
        dawnHint: 'order_cairn5_dawn_hint',
        round: 'order_cairn5_signal_round',
        signalFails: 'order_cairn5_signal_fails',
        signalHint: 'order_cairn5_signal_hint',
        lamp: 'order_cairn5_lamp',                  // 'lit' (the lamp oil burnt by night) or 'dark' (no light: the first ray waits longer)
        mirrorRaised: 'order_cairn5_mirror_raised', // she handed Hermes the Signal Mirror for the night signal
        rays: 'order_cairn5_rays'                   // the road of each of the four rays that closed a lock, for the reward
      };
      const HOWTO_KEY = 'order_cairn5_howto', CINE_INTRO = 'order_cairn5_cine_intro', CINE_OUTRO = 'order_cairn5_cine_outro';
      let cineClosed = false;   // she closed the station while the opening film played: it will play again next time
      const SIGIL = 'DAYBREAK';

      // ---- The courtyard: 9 × 9 flagstones, the arch above row 0 ----
      // Mirrors: 'f' is a forward slash (/), 'b' a backslash (\). Every mirror can be turned.
      const COURT = {
        cols: 9,
        rows: 9,
        entries: [6, 5, 3, 2],   // where the ray enters the arch at each step of the November dawn
        altar: [3, 8],
        mirrors: [[1, 1], [2, 1], [3, 1], [5, 1], [2, 2], [3, 2], [0, 4], [6, 4], [0, 5], [2, 5], [2, 6], [6, 8]],
        start: 'bbbbbbbffbbf',
        pillars: [[5, 2], [7, 4], [2, 8], [8, 3], [0, 8]]
      };
      const STEP_MS = 30000, STEP_MS_HINTED = 45000;
      const REFLECT = {
        f: { '0,1': [-1, 0], '0,-1': [1, 0], '1,0': [0, -1], '-1,0': [0, 1] },
        b: { '0,1': [1, 0], '0,-1': [-1, 0], '1,0': [0, 1], '-1,0': [0, -1] }
      };
      const cellKey = (x, y) => x + ',' + y;
      const mirrorIndex = new Map(COURT.mirrors.map(([x, y], i) => [cellKey(x, y), i]));
      const pillarSet = new Set(COURT.pillars.map(([x, y]) => cellKey(x, y)));

      // ---- The night signal: what the light on Tower II asks; S is a short flash, L a long one ----
      const ROUNDS = ['SS', 'SLS', 'LLSS', 'SSSLL'];
      const FLASH_MS = { S: 220, L: 760 }, GAP_MS = 380, PAUSE_MS = 1100, LONG_PRESS_MS = 380;
      const ROUND_DISPATCH = [
        "We answered it, Silvia, flash for flash, and it has sent another at once. Whoever is up there is testing us.",
        "Again. Longer this time. My hands are steadier than my heart.",
        "One more. Silvia... I think I know the next one before it comes."
      ];
      const LOCK_DISPATCH = [
        "The ring took the light! One lock closed. But the sun is moving, Silvia, and the ray is already sliding west along the arch.",
        "Two locks! Quickly, it slides again.",
        "Three. One more ray, and the sun will be too high."
      ];

      const el = {
        close: $('btn-close-solstice'), sigilCard: $('solstice-sigil-card'), keyInput: $('solstice-key-input'), speak: $('btn-solstice-speak'),
        keyFeedback: $('solstice-key-feedback'), dawnGame: $('solstice-dawn-game'), dawnInner: document.querySelector('#solstice-dawn-game .monolith-game-inner'),
        court: $('solstice-court'), clock: $('solstice-clock-bar'), dawnBtn: $('btn-solstice-dawn'), locks: document.querySelectorAll('.solstice-locks b'),
        dawnFeedback: $('solstice-dawn-feedback'), nightGame: $('solstice-night-game'), nightInner: document.querySelector('#solstice-night-game .monolith-game-inner'),
        night: $('solstice-night'), watch: $('btn-solstice-watch'), raise: $('btn-solstice-raise'), roundLabel: $('solstice-round-label'), flash: $('btn-solstice-flash'),
        pulses: $('solstice-pulses'), clear: $('btn-solstice-clear'), send: $('btn-solstice-send'), message: $('solstice-message'),
        signalFeedback: $('solstice-signal-feedback'), hint: $('solstice-hint'), rewardBtn: $('btn-solstice-reward'), victory: $('solstice-victory'), victoryText: $('solstice-victory-text'),
        dispatch: $('solstice-dispatch-text'), moon: $('solstice-moon-row'), towerTrace: $('solstice-tower-trace'),
        tSigil: $('solstice-telem-sigil'), tDawn: $('solstice-telem-dawn'), tSignal: $('solstice-telem-signal'), tSeal: $('solstice-telem-seal'),
        stage: $('solstice3d-stage'), canvas: $('solstice3d-canvas'), subtitle: $('solstice3d-subtitle'), fade: $('solstice3d-fade'), aim: $('solstice3d-aim'),
        status: $('solstice3d-status'), sun: $('solstice3d-sun'), sunLabel: $('solstice3d-sun-label'), howto: $('solstice3d-howto'), help: $('btn-solstice-howto'),
        courtBox: document.querySelector('.solstice3d-court-box')
      };

      const isAwake = () => get(KEYS.awake) === 'true';
      const isDone = () => get(KEYS.done) === 'true';
      const dawnDone = () => isDone() || get(KEYS.dawnDone) === 'true';
      const roundsDone = () => (isDone() ? ROUNDS.length : Math.max(0, Math.min(ROUNDS.length - 1, parseInt(get(KEYS.round) || '0', 10) || 0)));

      // Hints climb three levels (hub/js/hint-ladder.js); level 2 is the older help of each part
      const hints = window.EclipseHints;
      const sigilHints = hints.define({
        id: 's17-sigil', station: 'Station 17', title: 'the sigil of the midsummer ray', group: 'desert',
        anchor: el.keyFeedback, solved: isAwake, legacyKey: KEYS.hint,
        texts: [
          'Do not read every sun-stone on the page “Arch of the Solstice & The Solar Altar”, Silvia. Follow the ray from the arrow under the arch: only the stones it crosses count, in the order it crosses them.',
          'I wrote down how the ray bounces off the mirrors. It is in Ask Hermes: "How do I follow the ray on the page “Arch of the Solstice & The Solar Altar”?"',
          'Let us follow it together. From the arrow the ray goes straight down, and on the third flagstone it meets a mirror leaning like \\, which sends it to the right. Two flagstones further on it crosses the first sun-stone: D. Keep following it, mirror by mirror, until it reaches the altar.'
        ]
      });
      const dawnHints = hints.define({
        id: 's17-dawn', station: 'Station 17', title: 'the autumn dawn', group: 'desert',
        anchor: el.dawnFeedback, solved: dawnDone, active: isAwake, legacyKey: KEYS.dawnHint,
        texts: dawnTexts()
      });
      // with the lamp lit the first ray can be set in the dark; without it, the moonlight still shows where it will fall
      function dawnTexts() {
        const dark = () => get(KEYS.lamp) === 'dark';
        const t = [];
        Object.defineProperty(t, 0, { enumerable: true, get: () => (dark()
          ? 'We have no light for the pins, Silvia, but the moon still shows where each ray will fall. Plan your turns by moonlight before you call the dawn: the first ray will wait longer for us.'
          : 'Do not wait for the sun to turn the mirrors, Silvia. With the lamp lit, the first ray can be set in the dark: turn the mirrors before you call the dawn, and save your haste for the other three.') });
        t[1] = 'I have learnt to breathe slowly: now each ray waits longer. My note on working backwards from the altar is in Ask Hermes: "How do I aim the mirrors for a November dawn?"';
        Object.defineProperty(t, 2, { enumerable: true, get: () => 'Let us set the first ray together' + (dark() ? ', by moonlight' : ', in the dark') + '. Light can reach the altar from straight above it, or from the east along the bottom row. Try the first way: follow its column up to the first mirror, it must catch the light from the west and drop it down, so it leans like \\. Now look west of that mirror: the one there must send the light toward it. Ask the same question there, and walk back until you reach the arch.' });
        return t;
      }
      const signalHints = hints.define({
        id: 's17-signal', station: 'Station 17', title: 'the night signal', group: 'desert',
        anchor: el.signalFeedback, solved: isDone, active: dawnDone, legacyKey: KEYS.signalHint,
        texts: [
          'Watch the whole pattern before you touch the mirror. Some flashes are short and some are long, and the order matters as much as the count.',
          'I wrote the last pattern in my log for you, under the night sky. My note is in Ask Hermes: "How do I answer the light on Tower II?"',
          'Let us answer together. Touch the mirror and let go at once for a short flash; for a long one, hold it while you count one, two. Copy the flashes from my log one at a time, check the dots and dashes under the mirror, then send. A pause in the light is not a flash: leave it out.'
        ]
      });

      let mirrors = (() => {
        const saved = get(KEYS.mirrors);
        return saved && /^[fb]{12}$/.test(saved) ? saved.split('') : COURT.start.split('');
      })();
      const dawn = { running: false, step: 0, locks: 0, deadline: 0, raf: null, rays: [] };
      let pulses = [];
      let playing = null;   // timers of the light on Tower II
      let towerOn = false;  // the light on Tower II is burning this instant
      let speaking = false; // the light on Tower II is spelling a pattern: the scene is left clear to watch it
      let finale = false;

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

      // ---- The ray ----
      function trace(col) {
        let x = col, y = 0, dx = 0, dy = 1;
        const pts = [[x, y]];
        for (let i = 0; i < 200; i++) {
          if (x < 0 || y < 0 || x >= COURT.cols || y >= COURT.rows) { pts.push([x - dx, y - dy]); return { pts, end: 'out', dir: [dx, dy] }; }
          const k = cellKey(x, y);
          if (x === COURT.altar[0] && y === COURT.altar[1]) { pts.push([x, y]); return { pts, end: 'altar' }; }
          if (pillarSet.has(k)) { pts.push([x, y]); return { pts, end: 'pillar' }; }
          if (mirrorIndex.has(k)) {
            [dx, dy] = REFLECT[mirrors[mirrorIndex.get(k)]][dx + ',' + dy];
            pts.push([x, y]);
          }
          x += dx; y += dy;
        }
        return { pts, end: 'loop' };
      }

      // ---- Drawing the courtyard ----
      const C = 10, cx = (x) => x * C + C / 2, cy = (y) => y * C + C / 2;
      function drawCourt() {
        const svg = el.court;
        if (!svg) return;
        svg.textContent = '';
        svg.classList.toggle('is-dawn', dawn.running);
        const W = COURT.cols * C, H = COURT.rows * C;
        svg.appendChild(svgEl('rect', { x: 0, y: 0, width: W, height: H, fill: 'rgba(59, 42, 23, 0.55)', stroke: '#8a6d3b', 'stroke-width': 0.6 }));
        for (let i = 1; i < COURT.cols; i++) svg.appendChild(svgEl('line', { x1: i * C, y1: 0, x2: i * C, y2: H, stroke: '#5c4524', 'stroke-width': 0.25 }));
        for (let j = 1; j < COURT.rows; j++) svg.appendChild(svgEl('line', { x1: 0, y1: j * C, x2: W, y2: j * C, stroke: '#5c4524', 'stroke-width': 0.25 }));
        // the arch, the sun's track over it and the four places where the ray will enter
        svg.appendChild(svgEl('path', { d: `M 14 0 L 14 -8 Q 45 -20 76 -8 L 76 0`, fill: 'none', stroke: '#d4a853', 'stroke-width': 1.2 }));
        COURT.entries.forEach((col, k) => {
          const past = dawnDone() || k < dawn.locks;
          svg.appendChild(svgEl('path', { d: `M ${cx(col) - 2} -3 L ${cx(col) + 2} -3 L ${cx(col)} 0 Z`, fill: past ? '#86efac' : (dawn.running && k === dawn.step ? '#fde68a' : '#7a6a52') }));
        });
        const moonCol = !dawn.running && rehearsing() ? COURT.entries[view.rehearse.k] : -1;
        if (dawn.running || moonCol >= 0) {
          const col = dawn.running ? COURT.entries[dawn.step] : moonCol, moon = !dawn.running;
          svg.appendChild(svgEl('circle', { cx: cx(col), cy: -15, r: 4.5, fill: moon ? '#dbe6ff' : '#fbbf24', stroke: moon ? '#f4f7ff' : '#fff7d6', 'stroke-width': 0.6 }));
          const ray = trace(col);
          const pts = [[cx(col), -11]].concat(ray.pts.map(([x, y]) => [cx(x), cy(y)]));
          if (ray.end === 'out') {
            // the ray leaves the courtyard: carry it on past the wall in the direction it was going
            const [lx, ly] = ray.pts[ray.pts.length - 1];
            pts.push([cx(lx) + ray.dir[0] * 9, cy(ly) + ray.dir[1] * 9]);
          }
          const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
          svg.appendChild(svgEl('path', { d, fill: 'none', stroke: moon ? 'rgba(170, 195, 255, 0.28)' : 'rgba(253, 230, 138, 0.28)', 'stroke-width': 4, 'stroke-linejoin': 'round' }));
          svg.appendChild(svgEl('path', { d, fill: 'none', stroke: moon ? '#c7d6ff' : '#fde68a', 'stroke-width': 1.1, 'stroke-linejoin': 'round', 'stroke-dasharray': moon ? '2 1.2' : 'none' }));
        }
        // fallen pillars
        COURT.pillars.forEach(([x, y]) => {
          svg.appendChild(svgEl('circle', { cx: cx(x), cy: cy(y), r: 3.6, fill: '#3b2a17', stroke: '#8a6d3b', 'stroke-width': 0.6 }));
          svg.appendChild(svgEl('line', { x1: cx(x) - 2.6, y1: cy(y) + 1.6, x2: cx(x) + 2.6, y2: cy(y) - 1.6, stroke: '#8a6d3b', 'stroke-width': 0.6 }));
        });
        // the Solar Altar and the four locks of its brass ring
        const [ax, ay] = COURT.altar;
        const locks = dawnDone() ? 4 : dawn.locks;
        svg.appendChild(svgEl('circle', { cx: cx(ax), cy: cy(ay), r: 4.2, fill: '#2b1b0d', stroke: '#b8a07a', 'stroke-width': 0.6 }));
        for (let i = 0; i < 4; i++) {
          const a0 = -Math.PI / 2 + i * Math.PI / 2 + 0.12, a1 = a0 + Math.PI / 2 - 0.24, rr = 4.2;
          svg.appendChild(svgEl('path', { d: `M ${cx(ax) + rr * Math.cos(a0)} ${cy(ay) + rr * Math.sin(a0)} A ${rr} ${rr} 0 0 1 ${cx(ax) + rr * Math.cos(a1)} ${cy(ay) + rr * Math.sin(a1)}`, fill: 'none', stroke: i < locks ? '#fde68a' : '#5c4524', 'stroke-width': 1.4 }));
        }
        // the bronze mirrors
        COURT.mirrors.forEach(([x, y], i) => {
          const g = svgEl('g', { class: 'solstice-mirror', tabindex: '0', role: 'button', 'data-i': String(i), 'aria-label': 'Bronze mirror, row ' + (y + 1) + ', column ' + (x + 1) + ', ' + (mirrors[i] === 'f' ? 'facing up and right' : 'facing down and right') });
          g.appendChild(svgEl('rect', { x: x * C + 0.6, y: y * C + 0.6, width: C - 1.2, height: C - 1.2, rx: 1, fill: 'rgba(212, 168, 83, 0.06)', stroke: 'rgba(212, 168, 83, 0.25)', 'stroke-width': 0.4 }));
          const f = mirrors[i] === 'f';
          g.appendChild(svgEl('line', { x1: x * C + 1.8, y1: f ? y * C + 8.2 : y * C + 1.8, x2: x * C + 8.2, y2: f ? y * C + 1.8 : y * C + 8.2, stroke: '#d97706', 'stroke-width': 1.8, 'stroke-linecap': 'round' }));
          svg.appendChild(g);
        });
      }

      // ---- Moonlight: before the dawn she can see where each of the four rays would go, with no clock and no locks ----
      let rehearseT = 0;
      const rehearsing = () => !!view.rehearse && isAwake() && !dawnDone() && !dawn.running;
      function rehearse(k) {
        if (!isAwake() || dawnDone() || dawn.running || k < 0 || k >= COURT.entries.length) return;
        if (view.rehearse && view.rehearse.k === k) { endRehearse(); return; }
        view.rehearse = { k };
        cue('sunBeam', { moon: true, k: k });
        if (G && G.fx && G.fx.gait) G.fx.gait.react('wonder');
        moonNote();
        armRehearse();
        render();
      }
      function armRehearse() { clearTimeout(rehearseT); rehearseT = setTimeout(endRehearse, 20000); }
      function endRehearse() {
        clearTimeout(rehearseT);
        if (!view.rehearse) return;
        view.rehearse = null;
        if (!dawn.running) feedback(el.dawnFeedback, '', '');
        render();
      }
      function moonNote() {
        if (!rehearsing()) return;
        const k = view.rehearse.k, end = trace(COURT.entries[k]).end;
        const n = ['first', 'second', 'third', 'fourth'][k];
        feedback(el.dawnFeedback, end === 'altar'
          ? '🌙 By moonlight, the ' + n + ' ray reaches the brass ring. At dawn it would close a lock.'
          : '🌙 By moonlight, the ' + n + ' ray ' + (end === 'pillar' ? 'dies on a fallen pillar.' : 'runs out of the courtyard.') + ' Turn the mirrors and watch it move.', end === 'altar' ? 'ok' : '');
      }
      function turnMirror(i) {
        if (!isAwake() || dawnDone() || i < 0 || i >= mirrors.length) return;
        // by night the pins of the mirrors cannot be seen without a light
        if (!dawn.running && get(KEYS.lamp) !== 'lit') { askLamp(); return; }
        mirrors[i] = mirrors[i] === 'f' ? 'b' : 'f';
        set(KEYS.mirrors, mirrors.join(''));
        if (!turnCue(i) && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        const hadFocus = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-i') === String(i);
        checkRay();
        if (rehearsing()) { moonNote(); armRehearse(); }
        drawCourt();
        syncWorld();
        if (hadFocus) { const g = el.court.querySelector('[data-i="' + i + '"]'); if (g) g.focus(); }
      }

      // ---- The lamp: Hermes asks for a light to set the mirrors by night ----
      const RU = () => window.RelicUse;
      function askLamp() {
        const ru = RU();
        if (!ru) { set(KEYS.lamp, 'lit'); return; }
        if (ru.isOpen()) return;
        if (get(KEYS.lamp) === 'dark' && !ru.has('lamp_oil')) {
          feedback(el.dawnFeedback, '🌙 Too dark to find the pins. The mirrors turn in the light of the dawn.', '');
          return;
        }
        ru.ask({
          ask: 'The moon shows me where the rays will fall, Silvia, but not the pins that turn the mirrors. I need a light. What do we have?',
          want: 'lamp_oil',
          wrong: {
            flint_tinder: 'A spark lasts a blink. I need a flame that stays.',
            spyglass_lens: 'The lens makes the dark bigger, not lighter.',
            founders_lamp: 'Empty: I poured its oil into my own lamp in the labyrinth.'
          },
          cancel: get(KEYS.lamp) === 'dark' ? 'Wait for the dawn' : 'We have no light',
          onRight: () => {
            set(KEYS.lamp, 'lit');
            ru.spend('lamp_oil', { tag: 'BURNT UNDER THE ARCH', lore: 'The last of the nomads’ oil. It burnt down under the Arch of the Solstice while Hermes set the mirrors for the dawn.' }, () => {
              cue('flame', { dur: 1.6 });
              say('Lit. The last of the oil, Silvia: it will not last until morning, but it shows me every pin. Set the first ray now, while we can see.');
              feedback(el.dawnFeedback, '🪔 The lamp is lit. Turn the mirrors before you call the dawn.', 'ok');
              render();
            });
          },
          onCancel: () => {
            if (get(KEYS.lamp) === 'lit') return;
            if (!get(KEYS.lamp)) {
              set(KEYS.lamp, 'dark');
              say('No light, then. We wait for the dawn and turn them by its light. I will count my breaths: the first ray will wait longer for us.');
            }
            feedback(el.dawnFeedback, '🌙 Too dark to find the pins. The mirrors turn in the light of the dawn.', '');
            render();
          }
        });
      }

      // ---- The dawn ----
      // each ray has 30 seconds; 45 once Hermes has learnt to breathe slowly, or for the first ray when there was no light by night
      const stepMs = () => ((get(KEYS.dawnHint) === 'true' || (dawn.step === 0 && get(KEYS.lamp) === 'dark')) ? STEP_MS_HINTED : STEP_MS);
      function startDawn() {
        if (!isAwake() || dawnDone() || dawn.running) return;
        if (view.rehearse) { view.rehearse = null; clearTimeout(rehearseT); }
        dawn.running = true; dawn.step = 0; dawn.locks = 0; dawn.seen = 0;
        dawn.deadline = performance.now() + stepMs();
        cue('sunBeam', { dur: 1.8 });
        feedback(el.dawnFeedback, 'The first ray slips under the arch.', '');
        subtitle('The sun comes up behind the arch. Its first ray slips in at the bronze notch, low and gold.', 5, 'act');
        if (G && G.fx && G.fx.gait) G.fx.gait.react('wonder');
        say("Dawn, Silvia. There it is: the first ray, coming under the arch at an angle the founders never planned for. Turn the mirrors before the sun climbs.");
        checkRay();
        tick();
        render();
      }
      function tick() {
        if (!dawn.running) return;
        const now = performance.now();
        // the sun waits while she reads How to play
        if (dawn.seen && el.howto && !el.howto.hidden) dawn.deadline += now - dawn.seen;
        dawn.seen = now;
        const left = dawn.deadline - now;
        if (el.clock) el.clock.style.width = Math.max(0, Math.min(100, (left / stepMs()) * 100)).toFixed(1) + '%';
        sunClock(left);
        if (left <= 0) { dawnSpent(); return; }
        dawn.raf = requestAnimationFrame(tick);
      }
      // the clock of the sun over the scene: drawn by the timer, so it also shows without WebGL
      function sunClock(left) {
        if (!el.sun) return;
        el.sun.classList.toggle('is-on', dawn.running);
        if (!dawn.running || !el.sunLabel) return;
        const secs = Math.max(0, Math.ceil(left / 1000));
        const txt = '☀ Ray ' + (dawn.step + 1) + ' of 4 · ' + secs + ' s';
        if (el.sunLabel.textContent !== txt) el.sunLabel.textContent = txt;
        el.sun.classList.toggle('is-late', secs <= 8);
      }
      let pausedLeft = null;
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          cancelPress();
          if (dawn.running) { pausedLeft = dawn.deadline - performance.now(); if (dawn.raf) cancelAnimationFrame(dawn.raf); dawn.raf = null; }
        } else if (dawn.running && pausedLeft !== null) {
          dawn.deadline = performance.now() + Math.max(0, pausedLeft);
          pausedLeft = null; dawn.seen = 0;
          tick();
        }
      });
      function stopDawn() {
        dawn.running = false;
        if (dawn.raf) cancelAnimationFrame(dawn.raf);
        dawn.raf = null;
        if (el.clock) el.clock.style.width = '0%';
        sunClock(0);
      }
      function checkRay() {
        if (!dawn.running) return;
        const hit = trace(COURT.entries[dawn.step]);
        if (hit.end !== 'altar') return;
        dawn.rays[dawn.step] = hit.pts.map((p) => p.slice());
        dawn.locks++;
        const last = dawn.locks >= COURT.entries.length;
        sceneLock(dawn.locks, last, COURT.entries[dawn.step]);
        // each lock rings a step higher; the last one opens the altar
        if (last) {
          cue('altarOpen');
          if (!cue('reveal') && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        } else if (!cue('archLock', { lock: dawn.locks }) && sfx && sfx.playCelestialChime) {
          sfx.playCelestialChime();
        }
        setMood();
        if (dawn.locks >= COURT.entries.length) {
          stopDawn();
          set(KEYS.dawnDone, 'true');
          set(KEYS.rays, JSON.stringify(dawn.rays));
          sceneDawnDone();
          subtitle('The fourth lock closes. The brass ring turns, and the altar opens like a flower.', 5.2, 'act');
          feedback(el.dawnFeedback, 'The fourth lock closes. The altar opens.', 'ok');
          say("Four locks! The ring turned, Silvia, and the altar opened like a flower. The Seal of Cairn V is in my hand: the fifth and last. Under it lay a small bronze mirror with the Order's mark on its rim. Now we wait for the night. From up here I can see Tower II.");
          if (typeof window.addRelicToInventory === 'function') window.addRelicToInventory('signal_mirror');
          render();
          return;
        }
        say(LOCK_DISPATCH[dawn.locks - 1]);
        feedback(el.dawnFeedback, 'Lock ' + dawn.locks + ' of 4 closed. The sun moves on.', 'ok');
        dawn.step = dawn.locks;
        dawn.deadline = performance.now() + stepMs();
        render();
        checkRay();
      }
      function dawnSpent() {
        stopDawn();
        const fails = (parseInt(get(KEYS.dawnFails) || '0', 10) || 0) + 1;
        set(KEYS.dawnFails, String(fails));
        dawnHints.fail();
        cue('dusk');
        sceneSpent();
        subtitle('The sun climbs clear of the arch. The courtyard turns to plain day, and the brass ring lets go of its locks.', 5, 'act');
        dawn.locks = 0; dawn.step = 0;
        feedback(el.dawnFeedback, 'The sun climbed past the arch. The dawn is spent; the ring only takes a dawn ray.', 'error');
        say("Too high, Silvia. Plain daylight now, and the ring has let go of its locks. The sun rises again tomorrow, and the mirrors stay where you left them." + (get(KEYS.dawnHint) === 'true' ? " I have counted my breaths: tomorrow each ray will wait longer for us." : ''));
        render();
      }

      // ---- The night signal ----
      function lightOn(on) {
        towerOn = !!on;
        const dot = el.night && el.night.querySelector('.solstice-light');
        if (dot) dot.setAttribute('r', on ? '3.4' : '0.9');
        const glow = el.night && el.night.querySelector('.solstice-light-glow');
        if (glow) glow.setAttribute('opacity', on ? '0.9' : '0');
      }
      function drawNight(fire) {
        const svg = el.night;
        if (!svg) return;
        svg.textContent = '';
        for (let i = 0; i < 40; i++) {
          const sx = (i * 47) % 200, sy = (i * 29) % 46;
          svg.appendChild(svgEl('circle', { cx: sx, cy: sy + 2, r: i % 7 === 0 ? 0.7 : 0.35, fill: '#e7e5e4', opacity: 0.6 }));
        }
        svg.appendChild(svgEl('path', { d: 'M0 70 Q 40 58 80 66 T 160 62 T 200 66 L 200 90 L 0 90 Z', fill: '#140f0a' }));
        // Tower II on the horizon
        svg.appendChild(svgEl('path', { d: 'M128 64 L128 42 L131 38 L134 42 L134 36 L138 31 L142 36 L142 42 L145 38 L148 42 L148 64 Z', fill: '#0b0806', stroke: '#3b2a17', 'stroke-width': 0.5 }));
        if (fire) {
          svg.appendChild(svgEl('ellipse', { cx: 138, cy: 63, rx: 22, ry: 6, fill: 'rgba(220, 38, 38, 0.45)' }));
          svg.appendChild(svgEl('path', { d: 'M132 60 C 128 48, 140 46, 136 30 C 146 42, 150 30, 146 18', fill: 'none', stroke: 'rgba(120, 113, 108, 0.6)', 'stroke-width': 3, 'stroke-linecap': 'round' }));
        }
        svg.appendChild(svgEl('circle', { class: 'solstice-light-glow', cx: 138, cy: 33, r: 9, fill: 'rgba(253, 230, 138, 0.35)', opacity: 0 }));
        svg.appendChild(svgEl('circle', { class: 'solstice-light', cx: 138, cy: 33, r: fire ? 0 : 0.9, fill: '#fde68a' }));
        // Hermes's mirror, under the arch in the foreground
        svg.appendChild(svgEl('circle', { class: 'solstice-own', cx: 30, cy: 80, r: 2, fill: '#b8a07a' }));
      }
      function stopLight() {
        if (playing) playing.forEach((t) => clearTimeout(t));
        playing = null; speaking = false;
        lightOn(false);
      }
      // a flash is drawn as a pip: a round dot for a short one, a bar for a long one; a pause in the light is a gap
      function pips(pattern) {
        return pattern.split('').map((p) => (p === ' ' ? '<i class="sp-gap"></i>' : '<i class="' + (p === 'L' ? 'sp-l' : 'sp-s') + '"></i>')).join('');
      }
      const spoken = (pattern) => pattern.replace(/ /g, '').split('').map((p) => (p === 'L' ? 'long' : 'short')).join(', ');
      function towerTrace(pattern) {
        if (!el.towerTrace) return;
        if (pattern === '' || pattern === undefined) { el.towerTrace.classList.remove('is-on'); el.towerTrace.innerHTML = ''; el.towerTrace.removeAttribute('aria-label'); return; }
        el.towerTrace.innerHTML = '<span class="sp-who">Tower II</span><span class="sp-row">' + pips(pattern) + '</span>';
        el.towerTrace.setAttribute('aria-label', 'Tower II: ' + (spoken(pattern) || 'watching'));
        el.towerTrace.classList.add('is-on');
      }
      function playPattern(pattern, done, traced) {
        stopLight();
        playing = [];
        let t = 400, seen = '';
        if (traced) towerTrace(' ');
        speaking = true; setHover(view.hover);
        pattern.split('').forEach((p, i) => {
          const pause = pattern === ROUNDS[3] && i === 3;
          if (pause) t += PAUSE_MS - GAP_MS;
          // a high bell rings with each flash of the far light, longer for a long flash; the log draws it as it comes
          playing.push(setTimeout(() => {
            lightOn(true); cue('towerPulse', { long: p === 'L', own: false });
            if (traced) { seen += (pause ? ' ' : '') + p; towerTrace(seen); }
          }, t));
          t += FLASH_MS[p];
          playing.push(setTimeout(() => lightOn(false), t));
          t += GAP_MS;
        });
        playing.push(setTimeout(() => { playing = null; speaking = false; setHover(view.hover); if (done) done(); }, t));
      }
      // ---- The Signal Mirror: she hands it to Hermes before he can answer the tower ----
      const mirrorRaised = () => isDone() || get(KEYS.mirrorRaised) === 'true';
      function askMirror() {
        const ru = RU();
        if (!ru) { raiseMirror(); return; }
        if (ru.isOpen() || mirrorRaised()) return;
        ru.ask({
          ask: 'The light on Tower II is awake, Silvia, and it is waiting. My lamp is spent. Hand me something that can answer it.',
          want: 'signal_mirror',
          wrong: {
            spyglass_lens: 'The lens can watch the light. It cannot answer it.',
            lamp_oil: 'Oil makes a flame, and a flame cannot blink. I need something that throws light back.',
            flint_tinder: 'Sparks will not carry that far.',
            tuning_pebble: 'Not the pebble. That one I keep for someone.'
          },
          onRight: () => raiseMirror()
        });
      }
      function raiseMirror() {
        if (mirrorRaised() || !dawnDone()) return;
        set(KEYS.mirrorRaised, 'true');
        cue('shimmer', { deg: 8 });
        if (G && G.fx && G.fx.gait) G.fx.gait.react('cheer');
        say('The little mirror from under the altar. Of course: it catches even the starlight. Watch the tower first, Silvia, then tell me what to send.');
        render();
        setTimeout(watchLight, 900);
      }
      if (window.RelicUse) {
        // the Use button of the satchel: the mirror answers the tower; the lens looks at it
        const nightOpen = () => modal.style.display !== 'none' && dawnDone() && !isDone() && view.ending === 0;
        window.RelicUse.register('signal_mirror', () => { if (!nightOpen() || mirrorRaised()) return false; raiseMirror(); return true; });
        window.RelicUse.register('spyglass_lens', () => {
          if (!nightOpen()) return false;
          say('Through the lens the light on Tower II is a lantern in a high window, and something passes in front of it, again and again. Not a fire, Silvia. Someone is moving that lantern by hand.');
          return true;
        });
      }
      function watchLight() {
        if (!dawnDone() || isDone() || finale || modal.style.display === 'none') return;
        if (!mirrorRaised()) { askMirror(); return; }
        const r = roundsDone();
        if (!el.signalFeedback || !el.signalFeedback.classList.contains('is-error')) feedback(el.signalFeedback, '', '');
        if (el.hint) el.hint.style.display = 'none';   // the log shows the flashes only once they have been seen
        playPattern(ROUNDS[r], () => {
          if (get(KEYS.signalHint) === 'true') showHint();
        }, true);
      }
      function renderPulses() {
        if (!el.pulses) return;
        el.pulses.innerHTML = pulses.length ? pips(pulses.join('')) : '<span class="sp-empty">your flashes</span>';
        el.pulses.setAttribute('aria-label', pulses.length ? 'Your flashes: ' + spoken(pulses.join('')) : 'No flashes yet');
        el.pulses.classList.toggle('is-full', pulses.length >= 8);
      }
      let pressAt = 0, pressPointer = null, longT = 0;
      function cancelPress() {
        pressAt = 0; pressPointer = null; clearTimeout(longT);
        if (el.flash) el.flash.classList.remove('is-down', 'is-long');
        const own = el.night && el.night.querySelector('.solstice-own');
        if (own) { own.setAttribute('fill', '#b8a07a'); own.setAttribute('r', '2'); }
      }
      function pressStart(e) {
        if (!dawnDone() || isDone() || finale || pressAt || !mirrorRaised()) return;
        if (e) e.preventDefault();
        pressPointer = e && e.pointerId !== undefined ? e.pointerId : null;
        pressAt = performance.now();
        if (el.flash) el.flash.classList.add('is-down');
        clearTimeout(longT);
        longT = setTimeout(() => { if (pressAt && el.flash) { el.flash.classList.add('is-long'); cue('tick', { f: 1100, v: 0.05 }); } }, LONG_PRESS_MS);
        const own = el.night && el.night.querySelector('.solstice-own');
        if (own) { own.setAttribute('fill', '#fff7d6'); own.setAttribute('r', '4'); }
      }
      function pressEnd(e) {
        if (!pressAt) return;
        if (e && e.pointerId !== undefined && pressPointer !== null && e.pointerId !== pressPointer) return;
        if (e) e.preventDefault();
        pressPointer = null;
        const held = performance.now() - pressAt;
        pressAt = 0; clearTimeout(longT);
        if (el.flash) el.flash.classList.remove('is-down', 'is-long');
        const own = el.night && el.night.querySelector('.solstice-own');
        if (own) { own.setAttribute('fill', '#b8a07a'); own.setAttribute('r', '2'); }
        if (pulses.length >= 8) { feedback(el.signalFeedback, 'Eight flashes is all the mirror can hold. Clear them with ⌫ and try again.', 'error'); return; }
        cue('towerPulse', { long: held >= LONG_PRESS_MS, own: true });
        pulses.push(held >= LONG_PRESS_MS ? 'L' : 'S');
        view.pulseT = performance.now();
        renderPulses();
      }
      function sendSignal() {
        if (!dawnDone() || isDone() || finale || !pulses.length || !mirrorRaised()) return;
        const r = roundsDone();
        if (pulses.join('') !== ROUNDS[r]) {
          const fails = (parseInt(get(KEYS.signalFails) || '0', 10) || 0) + 1;
          set(KEYS.signalFails, String(fails));
          signalHints.fail();
          cue('wrong');
          if (G && G.fx && G.fx.gait) G.fx.gait.react('worry');
          feedback(el.signalFeedback, 'The light on Tower II waits, then asks again.', 'error');
          pulses = []; renderPulses();
          render();
          setTimeout(() => { if (!pulses.length) watchLight(); }, 1600);   // unless she is already answering
          return;
        }
        pulses = []; renderPulses(); towerTrace('');
        set(KEYS.round, String(r + 1));
        if (!cue('starAlign', { count: Math.min(3, r + 1) }) && sfx && sfx.playChimeHover) sfx.playChimeHover();
        if (r + 1 >= ROUNDS.length) { runFinale(); return; }
        feedback(el.signalFeedback, 'The light answers.', 'ok');
        if (G && G.fx && G.fx.gait) G.fx.gait.react('cheer');
        subtitle('Far away, the light on Tower II answers.', 3.2, 'act');
        say(ROUND_DISPATCH[r]);
        render();
        setTimeout(watchLight, 1200);
      }
      function showHint() {
        if (!el.hint) return;
        const r = roundsDone();
        el.hint.style.display = '';
        const last = ROUNDS[Math.min(r, ROUNDS.length - 1)];
        el.hint.innerHTML = '✦ Hermes wrote the last flashes in his log: <span class="sp-row" role="img" aria-label="' + spoken(last) + '">' + pips(last) + '</span>';
      }
      function runFinale() {
        finale = true;
        feedback(el.signalFeedback, '', '');
        say("Three short, a pause, two long. Silvia... I made that code for one person, more than fifty years ago. Now the light is spelling something in the old light-code of the Order. I am writing it down.");
        const lines = ['[Y] − [O] = 2', '[L] + [G] = 23'];
        const burst = 'SLSSLLSLSSLSLLSS';
        let shown = '';
        playPattern(burst, () => {
          if (el.message) el.message.textContent = lines.join('   ·   ');
          drawNight(true);
          view.burn = 1;
          if (G && G.fx) { G.fx.shake.add(0.25); if (G.fx.gait) G.fx.gait.react('flinch'); }
          subtitle('The light on Tower II goes out, all at once. A red glow rises at its foot.', 5.5, 'act');
          cue('thud');
          cue('emberSurge', { dur: 2.4, count: 4 });
          say("Then the light went out. All at once, Silvia. A red glow at the foot of Tower II, and the wind smells of smoke. The wagons have reached the Sanctuary.");
          setTimeout(closeTheNight, reduced() ? 1800 : 6000);
        });
        lines.forEach((line, i) => setTimeout(() => {
          shown += (shown ? '   ·   ' : '') + line;
          if (el.message) el.message.textContent = shown;
        }, 2600 + i * 3200));
        render();
      }
      // the film of the end plays once, before the seal is granted: the five seals and the reward follow it.
      // A reload during the film finishes the station (the last signal is saved), so nothing can strand.
      function endingShots() {
        const tl = [TOWER.x, TOWER.h * 0.45, TOWER.z];
        return [
          { from: { p: [-1.4, 3.1, 6.5], l: tl }, to: { p: [-0.7, 3.5, 3.6], l: [TOWER.x, TOWER.h * 0.5, TOWER.z] }, dur: 5.5,
            kicker: 'STATION 17', title: 'THE LIGHT GOES OUT', line: 'Far off, at the foot of Tower II, a red glow. Smoke climbs into the stars.' },
          { from: { p: [2.3, 1.75, -2.7], l: [0.9, 1.3, 0.2] }, to: { p: [1.7, 1.6, -1.9], l: [0.9, 1.35, 0.2] }, dur: 5,
            line: 'Hermes watches the glow for a long while, and says nothing.' },
          { from: { p: [0.3, 2.4, 4], l: [4, 3, -40] }, to: { p: [-3, 14, 17], l: [6, 4, -60] }, dur: 6,
            line: 'Five seals in the satchel now. And the road ahead runs straight into the smoke.' }
        ];
      }
      function closeTheNight() {
        const film = !!(G && cine && !reduced() && get(CINE_OUTRO) !== 'seen' && modal.style.display !== 'none' && !modal.classList.contains('closing'));
        if (!film) { completeStation(); return; }
        set(CINE_OUTRO, 'seen');
        cine.start(endingShots(), () => {
          if (el.subtitle) el.subtitle.classList.remove('is-on');
          view.snapNext = true;
          completeStation();
        }, { fade: true });
      }
      function completeStation() {
        if (isDone()) return;
        set(KEYS.done, 'true');
        finale = false;
        if (!cue('win') && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        if (typeof window.addRelicToInventory === 'function') window.addRelicToInventory('signal_mirror');
        if (typeof window.grantCairnSeal === 'function') window.grantCairnSeal(5);
        else set('order_seal_cairn_5', 'true');
        applyVictory();
        render();
        if (typeof window.updateDesertMapMarkers === 'function') window.updateDesertMapMarkers();
        if (typeof window.refreshLedgerUnlocks === 'function') window.refreshLedgerUnlocks();
        // the reward rises after the ceremony of the five seals (closeCeremony), or by itself when there is no ceremony
        clearTimeout(reward.timer);
        reward.timer = setTimeout(() => { const c = $('five-seals-overlay'); if (!c || c.style.display === 'none') showReward(); }, 2600);
      }

      // ---- The reward: the courtyard with the four rays of the dawn, the code of the night, the seal, the mirror and the Ledger lines ----
      const reward = { box: null, back: null, timer: 0 };
      const rewardOpen = () => !!reward.box && !reward.box.hidden;
      const sealCount = () => { let n = 0; for (let i = 1; i <= 5; i++) if (get('order_seal_cairn_' + i) === 'true') n++; return n; };
      function rewardMap() {
        let rays = null;
        try { rays = JSON.parse(get(KEYS.rays) || 'null'); } catch (e) { rays = null; }
        if (!Array.isArray(rays) || rays.length !== COURT.entries.length || rays.some((r) => !Array.isArray(r))) rays = [null, null, null, trace(COURT.entries[COURT.entries.length - 1]).pts];
        const W = COURT.cols * C, H = COURT.rows * C, ROMAN = ['I', 'II', 'III', 'IV'];
        let out = '<rect class="arch-rw-floor" x="-1" y="-1" width="' + (W + 2) + '" height="' + (H + 2) + '" rx="2"/>';
        for (let y = 0; y < COURT.rows; y++) for (let x = 0; x < COURT.cols; x++) out += '<rect class="arch-rw-cell" x="' + (x * C) + '" y="' + (y * C) + '" width="' + C + '" height="' + C + '"/>';
        COURT.pillars.forEach(([x, y]) => { out += '<circle class="arch-rw-pillar" cx="' + cx(x) + '" cy="' + cy(y) + '" r="3.4"/>'; });
        rays.forEach((pts, k) => {
          if (!pts) return;
          const line = [[COURT.entries[k], -1]].concat(pts).map((p) => cx(p[0]) + ',' + cy(p[1])).join(' ');
          const d0 = (0.7 + k * 0.75).toFixed(2);
          out += '<polyline class="rw-road-glow" pathLength="1" style="--dd:0.7s;--d0:' + d0 + 's" points="' + line + '"/><polyline class="rw-road" pathLength="1" style="--dd:0.7s;--d0:' + d0 + 's" points="' + line + '"/>';
        });
        COURT.mirrors.forEach(([x, y], i) => {
          const f = mirrors[i] === 'f';
          out += '<line class="arch-rw-mirror" x1="' + (x * C + 2) + '" y1="' + (f ? y * C + 8 : y * C + 2) + '" x2="' + (x * C + 8) + '" y2="' + (f ? y * C + 2 : y * C + 8) + '"/>';
        });
        COURT.entries.forEach((col, k) => { out += '<text class="arch-rw-entry" x="' + cx(col) + '" y="-3.2">' + ROMAN[k] + '</text>'; });
        const [ax, ay] = COURT.altar;
        out += '<g class="arch-rw-altar" style="--t:3.9s"><circle cx="' + cx(ax) + '" cy="' + cy(ay) + '" r="4.2"/><text x="' + cx(ax) + '" y="' + (cy(ay) + 1.8) + '">☀</text></g>';
        return '<svg viewBox="-2 -9 ' + (W + 4) + ' ' + (H + 11) + '" role="img" aria-label="The Courtyard of Rays from above: the four rays of the November dawn, each from its place under the arch to the brass ring of the altar">' + out + '</svg>';
      }
      function showReward() {
        clearTimeout(reward.timer);
        const body = modal.querySelector('.chasm3d-body');
        if (!body || !isDone() || modal.style.display === 'none') return;
        if (!reward.box) {
          reward.box = document.createElement('div');
          reward.box.className = 'chasm3d-reward arch-reward';
          reward.box.setAttribute('role', 'dialog');
          reward.box.setAttribute('aria-label', 'Your reward for the Arch of the Solstice');
          reward.box.hidden = true;
          body.appendChild(reward.box);
          reward.box.addEventListener('pointerdown', (e) => { if (!(e.target.closest && e.target.closest('button'))) reward.box.classList.add('is-fast'); });
          reward.box.addEventListener('click', (e) => {
            const relic = e.target.closest && e.target.closest('[data-relic]');
            if (relic && typeof window.openItemAcquiredModal === 'function') { relic.classList.remove('is-new'); window.openItemAcquiredModal({ id: relic.getAttribute('data-relic') }); }
          });
        }
        const num = (k) => parseInt(get(k) || '0', 10) || 0;
        const lost = num(KEYS.dawnFails), wrong = num(KEYS.signalFails);
        const code = (p) => p.split('').map((ch) => (ch === 'S' ? '·' : '—')).join(' ');
        const signals = ROUNDS.map((r, i) => '<span class="arch-rw-signal' + (i === ROUNDS.length - 1 ? ' is-last' : '') + '" style="--t:' + (4.2 + i * 0.25).toFixed(2) + 's">' + code(r) + '</span>').join('');
        const lit = get(KEYS.lamp) === 'lit';
        const spent = lit ? '<div class="rw-label drw-label">The satchel gave</div><ul class="drw-spent"><li><img src="./assets/items/item_lamp_oil_half.png" alt=""><span><b>The Lamp Oil</b>Burnt under the arch, to set the first ray by night.</span></li></ul>' : '';
        reward.box.innerHTML = '<div class="rw-rays" aria-hidden="true"></div>'
          + '<div class="rw-sparks" aria-hidden="true">' + Array.from({ length: 18 }, (_, i) => '<i style="--a:' + ((i * 360 / 18) | 0) + 'deg;--d:' + (120 + (i % 5) * 36) + 'px;--t:' + (0.9 + (i % 4) * 0.2).toFixed(2) + 's"></i>').join('') + '</div>'
          + '<div class="chasm3d-reward-card">'
          + '<div class="chasm3d-reward-kicker">Station 17 · The Arch of the Solstice, Cairn V</div>'
          + '<h3 class="chasm3d-reward-title">The Last Seal</h3>'
          + '<p class="rw-sub">Four rays of a November dawn closed the brass ring. That night a light on Tower II answered in a code Hermes made for one person only.</p>'
          + '<div class="rw-grid">'
          + '<section class="rw-map arch-rw-map" aria-label="The four rays of the dawn">'
          + '<div class="rw-label">The four rays of the dawn</div>'
          + rewardMap()
          + '<div class="rw-label arch-rw-night">The light on Tower II, and your answers</div>'
          + '<div class="arch-rw-signals" aria-label="The four signals of the night; the last is three short and two long">' + signals + '</div>'
          + '<div class="chasm3d-reward-stats">'
          + '<div><b>4/4</b><span>locks</span></div>'
          + '<div><b>' + lost + '</b><span>dawns lost</span></div>'
          + '<div><b>' + wrong + '</b><span>wrong answers</span></div>'
          + '<div><b>' + (num(KEYS.fails) + 1) + '</b><span>sigil tries</span></div>'
          + '</div>'
          + (lost === 0 ? '<div class="rw-flawless">✦ The altar opened at the first dawn ✦</div>' : '')
          + '</section>'
          + '<section class="rw-loot">'
          + '<div class="drw-relics">'
          + '<button type="button" class="drw-relic" data-relic="seal_cairn_5" aria-label="The Seal of Cairn V: open the card"><span class="drw-pic"><img src="./assets/items/item_seal_cairn_5.png" alt="" width="140" height="140"></span><span class="drw-name"><b>The Seal of Cairn V</b><small>Sacred Seal · ' + sealCount() + ' of 5</small></span></button>'
          + '<button type="button" class="drw-relic" data-relic="signal_mirror" aria-label="The Signal Mirror: open the card"><span class="drw-pic"><img src="./assets/items/item_signal_mirror.png" alt="" width="140" height="140"></span><span class="drw-name"><b>The Signal Mirror</b><small>Found under the seal</small></span></button>'
          + '</div>'
          + '<div class="drw-eqs">'
          + '<div class="rw-ledger"><div class="rw-ledger-text"><div class="rw-ledger-kicker">Spelled in light from Tower II</div><div class="rw-ledger-title">The First Line of Light</div><div class="rw-eq" aria-label="Y minus O equals 2"><i>Y</i><u>−</u><i>O</i><u>=</u><b>2</b></div><p>A line for your Cipher Ledger.</p></div></div>'
          + '<div class="rw-ledger"><div class="rw-ledger-text"><div class="rw-ledger-kicker">Then, before the light went out</div><div class="rw-ledger-title">The Second Line of Light</div><div class="rw-eq" aria-label="L plus G equals 23"><i>L</i><u>+</u><i>G</i><u>=</u><b>23</b></div><p>Both lines are now in your Ledger.</p></div></div>'
          + '</div>'
          + spent
          + '<div class="rw-next">Next · Hermes on the Field Wire</div>'
          + '</section></div>'
          + '<div class="chasm3d-reward-actions">'
          + '<button type="button" class="chasm3d-reward-wire">📻 Hermes is calling on the Field Wire</button>'
          + '<button type="button" class="chasm3d-btn chasm3d-reward-stay">Stay under the Arch</button>'
          + '</div></div>';
        if (!rewardOpen()) reward.back = document.activeElement;
        reward.box.hidden = false;
        reward.box.scrollTop = 0;
        reward.box.classList.remove('is-fast', 'is-on');
        void reward.box.offsetWidth;
        reward.box.classList.add('is-on');
        if (!cue('shimmer', { deg: 21 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        const wireBtn = reward.box.querySelector('.chasm3d-reward-wire'), stayBtn = reward.box.querySelector('.chasm3d-reward-stay');
        if (wireBtn) wireBtn.addEventListener('click', () => { hideReward(true); leaveForWire(); });
        if (stayBtn) stayBtn.addEventListener('click', () => hideReward());
        if (wireBtn) wireBtn.focus({ preventScroll: true });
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
      // as at the other cairns: straight to Hermes on the Field Wire
      function leaveForWire() {
        closeSolsticeModal();
        if (typeof window.switchMapPath === 'function') window.switchMapPath('desert', true);
        if (typeof window.updateDesertMapMarkers === 'function') window.updateDesertMapMarkers();
        const wireTab = document.querySelector('[data-view="view-field-wire"]');
        if (wireTab) wireTab.click();
        if (typeof window.showDesertToast === 'function') window.showDesertToast('✦ Seal of Cairn V secured (' + sealCount() + ' of 5) ✦ Hermes is waiting for you on the Field Wire.');
      }
      function applyVictory() {
        if (el.victoryText) {
          el.victoryText.textContent = "On the fourth ray of a November dawn the brass ring closed its locks and the altar gave up the Seal of Cairn V, the last of the five. That night a light on Tower II answered Hermes's mirror in a code he made for one person only, and spelled two lines in the old light-code of the Order. Then it went out. At dawn, smoke rose over the Sanctuary. He will tell you on the wire.";
        }
        if (el.keyInput) { el.keyInput.value = SIGIL; el.keyInput.disabled = true; }
        if (el.speak) el.speak.disabled = true;
        if (el.message) el.message.textContent = '[Y] − [O] = 2   ·   [L] + [G] = 23';
      }

      // ---- Part I: the sigil from Sheet 16B ----
      function speakSigil() {
        if (isAwake()) return;
        const typed = (el.keyInput ? el.keyInput.value : '').normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase();
        if (!typed) { feedback(el.keyFeedback, 'Type the eight letters from the page “Arch of the Solstice & The Solar Altar”.', 'error'); return; }
        if (typed !== SIGIL) {
          const fails = (parseInt(get(KEYS.fails) || '0', 10) || 0) + 1;
          set(KEYS.fails, String(fails));
          if (!cue('wrong') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
          feedback(el.keyFeedback, 'The altar stays closed. Follow the midsummer ray across the page “Arch of the Solstice & The Solar Altar” again.', 'error');
          sigilHints.fail();
          return;
        }
        set(KEYS.awake, 'true');
        cue('tick', { f: 2600, v: 0.08 });
        if (!cue('reveal') && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        if (el.keyInput) { el.keyInput.value = SIGIL; el.keyInput.disabled = true; }
        if (el.speak) el.speak.disabled = true;
        view.sigilT = performance.now();
        if (G && G.fx) { const [ax, ay] = COURT.altar; G.fx.triumph({ x: colX(ax), y: BEAM_Y, z: rowZ(ay) }, 0.7); }
        subtitle('The carved sun on the arch glows. The brass ring of the altar unlocks its four catches.', 4.8, 'act');
        feedback(el.keyFeedback, 'DAYBREAK. The brass ring of the altar wakes, waiting for its light.', 'ok');
        say("DAYBREAK! The brass ring unlocked its four catches, Silvia. But only a ray of dawn can close them, and this courtyard was built for a midsummer sun. In November the sun rises further south. We must turn the mirrors for an autumn dawn: tonight, if we have a light, and quickly when the sun comes.");
        render();
        if (el.dawnBtn) setTimeout(() => el.dawnBtn.focus({ preventScroll: true }), 60);
      }

      function render() {
        const awake = isAwake(), done = isDone(), dDone = dawnDone(), r = roundsDone();
        drawCourt();
        if (!finale && el.night && (!el.night.firstChild || done)) drawNight(done);
        if (el.locks) el.locks.forEach((b, i) => b.classList.toggle('is-on', i < (dDone ? 4 : dawn.locks)));
        if (el.moon) {
          el.moon.hidden = !awake || dDone || dawn.running;
          el.moon.querySelectorAll('button[data-k]').forEach((b) => b.classList.toggle('is-on', rehearsing() && view.rehearse.k === +b.getAttribute('data-k')));
        }
        if (done || !dDone) towerTrace('');
        if (el.dawnBtn) {
          el.dawnBtn.disabled = !awake || dDone || dawn.running;
          el.dawnBtn.textContent = dDone ? '☀ The altar is open' : (dawn.running ? '☀ Dawn · step ' + (dawn.step + 1) + ' of 4' : '☀ Await the dawn');
        }
        if (el.roundLabel) el.roundLabel.textContent = done ? 'The light has gone out.' : 'Signal ' + Math.min(r + 1, ROUNDS.length) + ' of ' + ROUNDS.length;
        const raised = mirrorRaised();
        [el.flash, el.clear, el.send].forEach((b) => { if (b) b.disabled = !dDone || done || finale || !raised; });
        if (el.watch) el.watch.disabled = !dDone || done || finale;
        if (el.raise) el.raise.hidden = !dDone || done || raised;
        if (el.tSigil) el.tSigil.textContent = awake ? SIGIL + ' ✓' : '[ 8 LETTERS ]';
        if (el.tDawn) el.tDawn.textContent = dDone ? '4 / 4 LOCKS ✓' : (dawn.running ? 'RAY ' + (dawn.step + 1) + ' · ' + dawn.locks + ' / 4' : '[ NIGHT ]');
        if (el.tSignal) el.tSignal.textContent = done ? 'ANSWERED ✓' : (dDone ? r + ' / ' + ROUNDS.length : '[ DARK ]');
        if (el.tSeal) el.tSeal.textContent = done ? 'CAIRN V ✓' : (dDone ? 'IN HERMES\'S HAND' : '[ SEALED ]');
        if (el.dawnGame) el.dawnGame.classList.toggle('is-locked', !awake);
        if (el.dawnInner) el.dawnInner.inert = !awake;
        if (el.nightGame) el.nightGame.classList.toggle('is-locked', !dDone);
        if (el.nightInner) el.nightInner.inert = !dDone;
        if (el.sigilCard) el.sigilCard.classList.toggle('is-collapsed', awake);
        if (awake && el.keyFeedback && !el.keyFeedback.textContent) feedback(el.keyFeedback, 'Sigil spoken: ' + SIGIL + ' ✓', 'ok');
        if (el.hint && !done) {
          if (get(KEYS.dawnHint) === 'true' && !dDone) {
            el.hint.style.display = '';
            el.hint.textContent = '✦ Hermes counts his breaths: each ray now waits ' + (STEP_MS_HINTED / 1000) + ' seconds.';
          } else if (!(get(KEYS.signalHint) === 'true' && dDone)) {
            el.hint.style.display = 'none';
          }
        } else if (el.hint) {
          el.hint.style.display = 'none';
        }
        if (el.victory) el.victory.style.display = done ? '' : 'none';
        // the panel shows the part she is in; the scene shows the rest
        if (el.dawnGame) el.dawnGame.style.display = dDone ? 'none' : '';
        if (el.nightGame) el.nightGame.style.display = (!dDone || done || view.ending === 1) ? 'none' : '';
        if (el.status) el.status.textContent = done ? '✦ The last seal' : !awake ? 'The altar sleeps' : view.ending === 1 ? '✦ The altar opens' : !dDone ? 'Locks ' + (dawn.running ? dawn.locks : 0) + ' / 4' : 'Signal ' + Math.min(r + 1, ROUNDS.length) + ' of ' + ROUNDS.length;
        if (el.stage) el.stage.classList.toggle('is-night', nightMode());
        setHover(view.hover !== null && awake && !dDone ? view.hover : null);
        syncWorld();
        placeHermes(false);
        setMood();
        sigilHints.refresh(); dawnHints.refresh(); signalHints.refresh();
      }
      // The courtyard's music fills with each lock at dawn and each answered signal at night
      function setMood() {
        const amb = window.EclipseAmbience;
        if (!amb || !amb.intensity) return;
        let k;
        if (isDone() || finale) k = 0.6;
        else if (dawnDone()) k = 0.4 + 0.05 * roundsDone();
        else if (dawn.running) k = 0.42 + 0.04 * dawn.locks;
        else k = isAwake() ? 0.35 : 0.3;
        amb.intensity(k);
      }

      // ---- The courtyard in 3D. Column x runs east (+X), row y runs south (+Z); the arch stands north of row 0 ----
      const P = window.EclipsePaint, SC = window.EclipseScenery;
      const S = 2.2, BEAM_Y = 1.2, ARCH_Z = -(COURT.rows / 2) * S - 0.75, ARCH_R = 7.3, PIER_H = 2.4;
      const colX = (x) => (x - (COURT.cols - 1) / 2) * S;
      const rowZ = (y) => (y - (COURT.rows - 1) / 2) * S;
      const TOWER = { x: 14, z: -125, h: 40, base: 6 }, LIGHT_Y = TOWER.base + TOWER.h - 2.1;   // the lantern burns in the open room under the roof
      const faceYaw = (dx, dz) => Math.atan2(-dx, -dz);
      let G = null, raf = 0, lastT = 0, cine = null, howtoPage = 0;
      const view = { snapNext: true, ending: 0, hover: null, sigilT: 0, sky: 0, spentT: 0, pulseT: 0, lockT: 0, opened: 0, fire: 0, rayCol: -1, endTimer: 0, holdCol: -1, holdT: 0, holdFx: null, rehearse: null, moonBeam: false, fill: 0, deep: 0 };
      const nightMode = () => dawnDone() && view.ending === 0;

      function discTex() {
        return P.canvasTex(256, 256, (g, w) => {
          const gr = g.createRadialGradient(w * 0.42, w * 0.38, 4, w / 2, w / 2, w / 2);
          gr.addColorStop(0, '#f6d38a'); gr.addColorStop(0.55, '#c08a3e'); gr.addColorStop(1, '#6a4416');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
          g.strokeStyle = 'rgba(70, 40, 10, 0.55)'; g.lineWidth = 3;
          [0.44, 0.36].forEach((r) => { g.beginPath(); g.arc(w / 2, w / 2, w * r, 0, Math.PI * 2); g.stroke(); });
          // a small engraved sun in the middle
          g.lineWidth = 4; g.beginPath(); g.arc(w / 2, w / 2, w * 0.07, 0, Math.PI * 2); g.stroke();
          for (let i = 0; i < 12; i++) {
            const a = i * Math.PI / 6;
            g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * w * 0.1, w / 2 + Math.sin(a) * w * 0.1); g.lineTo(w / 2 + Math.cos(a) * w * 0.16, w / 2 + Math.sin(a) * w * 0.16); g.stroke();
          }
        });
      }
      function sealTex(T) {
        return P.canvasTex(128, 128, (g, w) => {
          g.clearRect(0, 0, w, w);
          const gr = g.createRadialGradient(w / 2, w / 2, 6, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,230,160,1)'); gr.addColorStop(0.45, 'rgba(255,200,110,0.6)'); gr.addColorStop(1, 'rgba(255,180,80,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
          g.fillStyle = '#7a4a1a'; g.beginPath(); g.arc(w / 2, w / 2, 22, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#ffe8b0'; g.font = '700 30px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('V', w / 2, w / 2 + 1);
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
        // night, the dawn that warms ray by ray, and plain day: the sky, the haze, the far mesas and the sand all take their colour from here
        const C = (h) => new T.Color(h);
        const PAL = {
          night: { zenith: C(0x03061a), mid: C(0x0d1a40), horizon: C(0x1c2a58), glow: C(0x3d5aa8), cloudA: new T.Color(0.16, 0.2, 0.34), cloudB: new T.Color(0.3, 0.36, 0.52), disc: new T.Color(0.86, 0.92, 1.0), ridge: C(0x222c5c), land: C(0x56639a), cliff: C(0x565a8c) },
          dawn: { zenith: C(0x2f3f78), mid: C(0xc8788a), horizon: C(0xf2a878), glow: C(0xff9650), cloudA: new T.Color(1.0, 0.6, 0.5), cloudB: new T.Color(1.0, 0.8, 0.68), disc: new T.Color(1.0, 0.92, 0.8), ridge: C(0xc88c7c), land: C(0xe8a888), cliff: C(0xc07a66) },
          day: { zenith: C(0x86aecc), mid: C(0xe6d4b6), horizon: C(0xe8cfa8), glow: C(0xffd9a0), cloudA: new T.Color(1.0, 0.86, 0.72), cloudB: new T.Color(1.0, 0.97, 0.9), disc: new T.Color(1.0, 0.97, 0.88), ridge: C(0xffffff), land: C(0xffffff), cliff: C(0xb8786e) }
        };
        // the haze takes the sky's own horizon colour as it shows, so the dunes melt into it with no seam
        scene.fog = new T.Fog(PAL.night.horizon.getHex(), 55, 300);
        const camera = new T.PerspectiveCamera(46, 16 / 10, 0.3, 900);
        const paint = SC.paint();
        const glowTex = P.canvasTex(64, 64, (g, w) => {
          const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
          gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
        });
        const glow = (color, sx, sy, extra) => new T.Sprite(new T.SpriteMaterial(Object.assign({ map: glowTex, color, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }, extra || {})));

        // ---- The sky: the painted dome of the desert walks (zenith to haze, cirrus that drifts, the glow of the moon or the sun) ----
        const sky = SC.sky(scene, { zenith: 0x03061a, mid: 0x0d1a40, horizon: 0x1c2a58, glow: 0x3d5aa8, sun: [-0.45, 0.55, 0.7], cloudA: PAL.night.cloudA.clone(), cloudB: PAL.night.cloudB.clone(), cloudK: 0.4, disc: PAL.night.disc.clone() });
        sky.mesh.scale.setScalar(4);
        const mixPal = (key, s, out) => {
          if (s <= 0.5) return out.copy(PAL.night[key]).lerp(PAL.dawn[key], s / 0.5);
          return out.copy(PAL.dawn[key]).lerp(PAL.day[key], (s - 0.5) / 0.5);
        };
        const tinted = [];   // what takes its colour from the hour: [the colour to set, the key of the palette]
        const paintSky = (s) => {
          const U = sky.uniforms;
          mixPal('zenith', s, U.uZenith.value); mixPal('mid', s, U.uMid.value); mixPal('horizon', s, U.uHorizon.value); mixPal('glow', s, U.uGlow.value);
          mixPal('cloudA', s, U.uCloudA.value); mixPal('cloudB', s, U.uCloudB.value); mixPal('disc', s, U.uDisc.value);
          U.uCloudK.value = 0.4 + 0.25 * Math.min(1, s * 2);
          mixPal('horizon', s, scene.fog.color);
          tinted.forEach(([col, key]) => mixPal(key, s, col));
        };
        paintSky(0);
        const starsV = new Float32Array(1800 * 3), sr = P.rng(1717);
        for (let i = 0; i < 1800; i++) {
          const a = sr() * Math.PI * 2, y = 0.1 + Math.pow(sr(), 0.7) * 0.9, rr = Math.sqrt(1 - y * y);
          starsV.set([Math.cos(a) * rr * 420, y * 420, Math.sin(a) * rr * 420], i * 3);
        }
        const starsG = new T.BufferGeometry(); starsG.setAttribute('position', new T.BufferAttribute(starsV, 3));
        const stars = new T.Points(starsG, new T.PointsMaterial({ color: 0xe8ecff, size: 2.3, sizeAttenuation: false, map: glowTex, transparent: true, opacity: 0.9, fog: false, depthWrite: false, blending: T.AdditiveBlending }));
        scene.add(stars);
        const moon = new T.Sprite(new T.SpriteMaterial({ map: P.canvasTex(256, 256, (g, w) => {
          const gr = g.createRadialGradient(w / 2, w / 2, w * 0.16, w / 2, w / 2, w / 2);
          gr.addColorStop(0, 'rgba(220,232,255,0.6)'); gr.addColorStop(1, 'rgba(160,180,255,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
          g.fillStyle = '#f4f1e6'; g.beginPath(); g.arc(w / 2, w / 2, w * 0.16, 0, Math.PI * 2); g.fill();
          g.fillStyle = 'rgba(180,176,160,0.35)'; g.beginPath(); g.arc(w * 0.46, w * 0.47, w * 0.04, 0, Math.PI * 2); g.arc(w * 0.55, w * 0.55, w * 0.03, 0, Math.PI * 2); g.fill();
        }), fog: false, depthWrite: false, transparent: true, toneMapped: false }));
        moon.scale.set(70, 70, 1); moon.position.set(-160, 190, 260);
        scene.add(moon);
        const sun = new T.Sprite(new T.SpriteMaterial({ map: P.canvasTex(256, 256, (g, w) => {
          const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
          gr.addColorStop(0, 'rgba(255,250,225,1)'); gr.addColorStop(0.16, 'rgba(255,236,170,1)'); gr.addColorStop(0.22, 'rgba(255,190,110,0.55)'); gr.addColorStop(1, 'rgba(255,140,60,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
        }), fog: false, depthWrite: false, transparent: true, opacity: 0, toneMapped: false }));
        sun.scale.set(60, 60, 1); sun.position.set(0, -20, -300);
        scene.add(sun);
        const hemi = new T.HemisphereLight(0x6a7cc8, 0x1a1626, 0.3);
        scene.add(hemi);
        // one light casts the shadows: the moon by night, the sun at dawn and by day
        const key = new T.DirectionalLight(0xbccbff, 0.55);
        key.castShadow = true;
        key.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
        Object.assign(key.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 140 });
        key.shadow.bias = -0.0008;
        key.target.position.set(0, 0, 0);
        scene.add(key); scene.add(key.target);

        // ---- The land: real dunes round the flat of the courtyard, far mesas in layers, rocks, dry scrub, dust on the wind ----
        const sand = SC.tex.sand(17);
        const land = SC.terrain(scene, paint, { size: 780, segments: lowPower ? 110 : 160, flatRadius: 17.5, seed: 17 });
        try { const gm = land.mesh.material; [gm.map, gm.bumpMap].forEach((tx) => { if (tx) tx.repeat.set(132, 132); }); gm.bumpScale = 0.75; } catch (e) {}   // fine ripples: under the moon the coarse ones read as furrows
        tinted.push([land.mesh.material.color, 'land']);
        const hexc = SC.util.hex;
        SC.ridges(scene, { horizon: 0xe8cfa8, rings: [{ R: 255, h: 30, seed: 3, col: hexc(0xc88a5e), haze: 0.5 }, { R: 330, h: 48, seed: 9, col: hexc(0xa98a86), haze: 0.7 }] })
          .forEach((m) => tinted.push([m.material.color, 'ridge']));
        // rocks outside the walls and out on the way to the tower, so the eye has something to cross
        [[-17, -24, 31, 2.4], [18.5, -31, 37, 3.0], [-31, -54, 41, 4.4], [36, -66, 43, 5.2], [-21, 17, 47, 2.2], [23, 13, 53, 2.6], [-40, -5, 59, 3.6], [43, -15, 61, 3.4], [7, -47, 67, 2.3], [-9, -78, 71, 3.8]].forEach(([x, z, seed, sc]) => {
          try {
            const rk = SC.props.rocks(paint, { seed, scale: sc, count: 4 });
            rk.position.set(x, land.heightAt(x, z) - 0.1, z); rk.rotation.y = seed;
            scene.add(rk);
          } catch (e) {}
        });
        try { SC.scatter(scene, paint, land.heightAt, { cx: 0, cz: 0.01, clear: 15.8, pebbles: lowPower ? 160 : 300, tufts: lowPower ? 220 : 460, scrub: 28, seed: 19 }); } catch (e) {}
        // the air of the place: dust in the light and sand along the ground; birds only once there is a day to fly in
        let air = null, airBits = [];
        try {
          const n0 = scene.children.length;
          air = SC.air(scene, { cz: 0, dust: lowPower ? 40 : 80, sand: lowPower ? 60 : 120, birds: 3 });
          airBits = scene.children.slice(n0);
          airBits.forEach((o) => { o.userData.o0 = o.material.opacity === undefined ? 1 : o.material.opacity; o.material.transparent = true; });
        } catch (e) { air = null; }
        const stoneMap = sand.map.clone(), stoneBump = sand.bump.clone();
        [stoneMap, stoneBump].forEach((t) => { t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(0.18, 0.18); });
        const stoneMat = paint({ bumpMap: stoneBump, bumpScale: 0.25, color: 0x9a8268 }, 0x8ea0ff, 0.1);
        const flagGeo = new T.BoxGeometry(S * 0.95, 0.26, S * 0.95);
        const flags = new T.InstancedMesh(flagGeo, paint({ bumpMap: stoneBump, bumpScale: 0.25, color: 0xffffff }), COURT.cols * COURT.rows);
        const dmy = new T.Object3D(), fr = P.rng(1719), fc = new T.Color();
        let fi = 0;
        for (let y = 0; y < COURT.rows; y++) for (let x = 0; x < COURT.cols; x++) {
          dmy.position.set(colX(x), 0.1 + (fr() - 0.5) * 0.04, rowZ(y)); dmy.rotation.set((fr() - 0.5) * 0.02, 0, (fr() - 0.5) * 0.02); dmy.updateMatrix();
          flags.setMatrixAt(fi, dmy.matrix);
          fc.setHSL(0.07 + fr() * 0.03, 0.28 + fr() * 0.1, 0.4 + fr() * 0.08); flags.setColorAt(fi, fc);
          fi++;
        }
        flags.receiveShadow = true; scene.add(flags);
        const walls = new T.Group();
        const addWall = (x0, z0, x1, z1, seed) => {
          const r = P.rng(seed), len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 1.6));
          for (let i = 0; i < n; i++) {
            if (r() < 0.14) continue;   // a gap where the wall has fallen
            const u = (i + 0.5) / n, h = 0.5 + r() * 1.1;
            const b = new T.Mesh(new T.BoxGeometry(len / n * 0.98, h, 0.7), stoneMat);
            b.position.set(x0 + (x1 - x0) * u, h / 2, z0 + (z1 - z0) * u);
            b.rotation.y = Math.atan2(-(z1 - z0), x1 - x0);
            b.castShadow = true; b.receiveShadow = true; walls.add(b);
          }
        };
        const E = (COURT.cols / 2) * S + 0.5;
        addWall(-E, ARCH_Z, -E, E, 171); addWall(E, ARCH_Z, E, E, 172);
        addWall(-E, E, colX(2) + S * 0.5, E, 173); addWall(colX(4) + S * 0.6, E, E, E, 174);   // the south wall opens behind the altar
        addWall(-E, ARCH_Z, -ARCH_R - 1.3, ARCH_Z, 175); addWall(ARCH_R + 1.3, ARCH_Z, E, ARCH_Z, 176);
        scene.add(walls);

        // ---- The Arch of the Solstice: a wall of sandstone with a great round opening, a carved sun on its keystone ----
        const outerW = ARCH_R + 1.3, outerH = PIER_H + ARCH_R + 1.4;
        const shape = new T.Shape();
        shape.moveTo(-outerW, 0); shape.lineTo(-outerW, outerH); shape.lineTo(outerW, outerH); shape.lineTo(outerW, 0); shape.lineTo(ARCH_R, 0);
        shape.lineTo(ARCH_R, PIER_H); shape.absarc(0, PIER_H, ARCH_R, 0, Math.PI, false); shape.lineTo(-ARCH_R, 0); shape.lineTo(-outerW, 0);
        const archGeo = new T.ExtrudeGeometry(shape, { depth: 1.6, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 2, curveSegments: 40 });
        archGeo.translate(0, 0, -0.8);
        const archStrata = SC.tex.strata(23).clone(); archStrata.needsUpdate = true; archStrata.wrapS = archStrata.wrapT = T.RepeatWrapping; archStrata.repeat.set(0.08, 0.08);
        const arch = new T.Mesh(archGeo, paint({ map: archStrata, color: 0xc8b49a }, 0xffc890, 0.12));
        arch.position.set(0, 0, ARCH_Z); arch.castShadow = true; arch.receiveShadow = true; scene.add(arch);
        const cornice = new T.Mesh(new T.BoxGeometry(outerW * 2 + 0.8, 0.5, 2.2), stoneMat);
        cornice.position.set(0, outerH + 0.25, ARCH_Z); cornice.castShadow = true; scene.add(cornice);
        const keySun = new T.Mesh(new T.CircleGeometry(0.9, 24), new T.MeshStandardMaterial({ map: discTex(), metalness: 0.6, roughness: 0.4, emissive: 0xffa040, emissiveIntensity: 0.1 }));
        keySun.position.set(0, PIER_H + ARCH_R + 0.65, ARCH_Z + 0.95); scene.add(keySun);
        // the four bronze notches in the threshold, where the November rays come in
        const notchMat = () => new T.MeshStandardMaterial({ color: 0x8a6430, metalness: 0.6, roughness: 0.45, emissive: 0x000000 });
        const notches = COURT.entries.map((col) => {
          const m = new T.Mesh(new T.ConeGeometry(0.34, 0.6, 3), notchMat());
          m.rotation.x = Math.PI / 2; m.position.set(colX(col), 0.32, rowZ(0) - S * 0.75); scene.add(m);
          return m;
        });

        // ---- The fallen pillars: a broken stump and its drums in the dust ----
        const pillarMat = stoneMat;
        const pr = P.rng(1720);
        COURT.pillars.forEach(([x, y]) => {
          const g = new T.Group();
          const h = 1.5 + pr() * 1.2;
          const stump = new T.Mesh(new T.CylinderGeometry(0.55, 0.62, h, 16), pillarMat);
          stump.position.y = h / 2; stump.castShadow = true; stump.receiveShadow = true; g.add(stump);
          const top = new T.Mesh(new T.CylinderGeometry(0.5, 0.55, 0.2, 7), pillarMat); top.position.y = h + 0.05; top.rotation.set(0.15, pr() * 3, 0.1); g.add(top);
          const drum = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.9, 14), pillarMat);
          drum.rotation.set(0, pr() * 3, Math.PI / 2); drum.position.set((pr() - 0.5) * 0.6, 0.5, 0.65); drum.castShadow = true; g.add(drum);
          const base = new T.Mesh(new T.BoxGeometry(1.5, 0.3, 1.5), pillarMat); base.position.y = 0.3; base.receiveShadow = true; g.add(base);
          g.position.set(colX(x), 0, rowZ(y)); g.rotation.y = pr() * Math.PI;
          scene.add(g);
        });
        const pillarSpark = glow(0xffd27a); pillarSpark.scale.set(1.6, 1.6, 1); scene.add(pillarSpark);

        // ---- The bronze mirrors: a disc on a pivot over a stone pedestal ----
        const discMap = discTex();
        const mirrorObjs = COURT.mirrors.map(([x, y], i) => {
          const g = new T.Group();
          const ped = new T.Mesh(new T.CylinderGeometry(0.4, 0.5, 0.22, 12), stoneMat); ped.position.y = 0.11; ped.castShadow = true; g.add(ped);
          const pivot = new T.Group(); pivot.position.y = BEAM_Y - 0.22; g.add(pivot);
          const mat = new T.MeshStandardMaterial({ map: discMap, color: 0xffffff, metalness: 0.55, roughness: 0.32, emissive: 0xffb050, emissiveIntensity: 0.12 });
          const disc = new T.Mesh(new T.CylinderGeometry(0.62, 0.62, 0.08, 32), mat);
          disc.rotation.x = Math.PI / 2; disc.castShadow = true; pivot.add(disc);
          const rim = new T.Mesh(new T.TorusGeometry(0.64, 0.05, 6, 32), new T.MeshStandardMaterial({ color: 0x6a4416, metalness: 0.7, roughness: 0.4, emissive: 0xffd27a, emissiveIntensity: 0 }));
          pivot.add(rim);
          const yokeMat = new T.MeshStandardMaterial({ color: 0x8a6430, metalness: 0.3, roughness: 0.5 });
          [-1, 1].forEach((s) => { const post = new T.Mesh(new T.BoxGeometry(0.08, 0.8, 0.08), yokeMat); post.position.set(s * 0.72, -0.36, 0); pivot.add(post); });
          const foot = new T.Mesh(new T.BoxGeometry(1.52, 0.07, 0.14), yokeMat); foot.position.y = -0.74; pivot.add(foot);
          const ang = mirrors[i] === 'f' ? Math.PI / 4 : -Math.PI / 4;
          pivot.rotation.y = ang;
          // the pointer picks the bronze she sees, not a tall invisible box (those overlapped their neighbours in perspective)
          const pick = [ped, disc, rim];
          pivot.children.forEach((o) => { if (o.isMesh && pick.indexOf(o) < 0) pick.push(o); });
          pick.forEach((o) => { o.userData.i = i; });
          const flare = glow(0xffe6a0); flare.scale.set(2.4, 2.4, 1); flare.position.y = BEAM_Y - 0.22; g.add(flare);
          g.position.set(colX(x), 0.22, rowZ(y));
          scene.add(g);
          return { g, pivot, mat, rim, pick, flare, angle: ang, target: ang, lit: 0, kick: 0 };
        });
        // the square of the mirror under the pointer, outlined on its flagstone
        const frameTex = P.canvasTex(128, 128, (g, w) => {
          g.clearRect(0, 0, w, w);
          g.strokeStyle = 'rgba(255, 226, 150, 1)'; g.lineWidth = 7; g.strokeRect(6, 6, w - 12, w - 12);
          g.lineWidth = 12; g.lineCap = 'square';
          [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([cx, cy]) => {
            const x0 = 8 + cx * (w - 16), y0 = 8 + cy * (w - 16), sx = cx ? -1 : 1, sy = cy ? -1 : 1;
            g.beginPath(); g.moveTo(x0 + sx * 26, y0); g.lineTo(x0, y0); g.lineTo(x0, y0 + sy * 26); g.stroke();
          });
        });
        const hoverTile = new T.Mesh(new T.PlaneGeometry(S * 0.98, S * 0.98), new T.MeshBasicMaterial({ map: frameTex, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        hoverTile.rotation.x = -Math.PI / 2; hoverTile.position.y = 0.27; hoverTile.renderOrder = 2; scene.add(hoverTile);

        // ---- The Solar Altar: a drum on its terrace, and the brass ring of four locks standing up to face the light ----
        const [ax, ay] = COURT.altar;
        const altar = new T.Group();
        const terrace = new T.Mesh(new T.BoxGeometry(S * 1.1, 0.3, S * 1.1), stoneMat); terrace.position.y = 0.05; terrace.receiveShadow = true; terrace.castShadow = true; altar.add(terrace);
        const drum = new T.Mesh(new T.CylinderGeometry(0.6, 0.7, 1.0, 20), stoneMat); drum.position.set(0, 0.7, 0.75); drum.castShadow = true; drum.receiveShadow = true; altar.add(drum);
        const lid = new T.Mesh(new T.CylinderGeometry(0.66, 0.64, 0.14, 20), new T.MeshStandardMaterial({ color: 0xb08040, metalness: 0.3, roughness: 0.45, emissive: 0x3a2008, emissiveIntensity: 0.3 }));
        lid.position.set(0, 1.26, 0.75); altar.add(lid);
        // the ring stands at the height of the ray, facing north, on two bronze posts
        const RING_Y = BEAM_Y - 0.1;
        const ringGroup = new T.Group(); ringGroup.position.set(0, RING_Y, 0); altar.add(ringGroup);
        const lockArcs = [];
        for (let i = 0; i < 4; i++) {
          const m = new T.MeshStandardMaterial({ color: 0xc89048, metalness: 0.3, roughness: 0.4, emissive: 0xffc860, emissiveIntensity: 0 });
          const arc = new T.Mesh(new T.TorusGeometry(0.62, 0.08, 8, 24, Math.PI / 2 - 0.24), m);
          arc.rotation.z = Math.PI / 2 + i * Math.PI / 2 + 0.12; arc.castShadow = true;
          ringGroup.add(arc); lockArcs.push(m);
        }
        const postMat = new T.MeshStandardMaterial({ color: 0x8a6430, metalness: 0.3, roughness: 0.5 });
        [-1, 1].forEach((sx) => { const p2 = new T.Mesh(new T.BoxGeometry(0.1, RING_Y - 0.2, 0.1), postMat); p2.position.set(sx * 0.74, (RING_Y - 0.2) / 2 + 0.2, 0); altar.add(p2); });
        const ringGlow = glow(0xffd27a); ringGlow.scale.set(2.6, 2.6, 1); ringGlow.position.set(0, RING_Y, 0); altar.add(ringGlow);
        const altarLight = new T.PointLight(0xffc06a, 0, 9, 1.6); altarLight.position.set(0, RING_Y + 0.6, 0.4); altar.add(altarLight);
        const seal = new T.Sprite(new T.SpriteMaterial({ map: sealTex(T), transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
        seal.scale.set(1.1, 1.1, 1); seal.position.set(0, RING_Y, 0); altar.add(seal);
        // the target on the terrace, wider than the drum so it shows round it: it breathes while it waits, and fills when a ray arrives
        const targetTex = P.canvasTex(256, 256, (g, w) => {
          g.clearRect(0, 0, w, w);
          const c = w / 2;
          g.strokeStyle = 'rgba(255, 214, 120, 1)';
          [[0.47, 10], [0.36, 6], [0.25, 6]].forEach(([r, lw]) => { g.lineWidth = lw; g.beginPath(); g.arc(c, c, w * r, 0, Math.PI * 2); g.stroke(); });
          g.lineWidth = 5;
          for (let k = 0; k < 16; k++) {
            const a = k * Math.PI / 8, r0 = w * (k % 2 ? 0.4 : 0.38), r1 = w * 0.44;
            g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); g.stroke();
          }
        });
        const fillTex = P.canvasTex(128, 128, (g, w) => {
          const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
          gr.addColorStop(0, 'rgba(255,240,190,1)'); gr.addColorStop(0.6, 'rgba(255,200,110,0.75)'); gr.addColorStop(1, 'rgba(255,170,70,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
        });
        const flatMat = (map) => new T.MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
        const target = new T.Mesh(new T.PlaneGeometry(2.4, 2.4), flatMat(targetTex));
        target.rotation.x = -Math.PI / 2; target.position.set(0, 0.215, 0); target.renderOrder = 2; altar.add(target);
        const targetFill = new T.Mesh(new T.PlaneGeometry(2.2, 2.2), flatMat(fillTex));
        targetFill.rotation.x = -Math.PI / 2; targetFill.position.set(0, 0.22, 0); targetFill.renderOrder = 2; altar.add(targetFill);
        altar.position.set(colX(ax), 0.1, rowZ(ay));
        scene.add(altar);

        // ---- The ray: a gold core and a soft sheath, one piece per straight run, drawn out from the arch ----
        const segGeo = new T.BoxGeometry(1, 1, 1);
        const beam = Array.from({ length: 18 }, () => {
          const core = new T.Mesh(segGeo, new T.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.95, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
          const sheath = new T.Mesh(segGeo, new T.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: 0.22, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
          core.visible = sheath.visible = false; core.renderOrder = sheath.renderOrder = 4;
          scene.add(core); scene.add(sheath);
          return { core, sheath };
        });
        // the shaft of morning light that comes down past the arch to where the ray enters
        const shaft = new T.Mesh(segGeo, new T.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: false }));
        shaft.renderOrder = 3; scene.add(shaft);
        const entryGlow = glow(0xffd890); entryGlow.scale.set(2.2, 2.2, 1); scene.add(entryGlow);
        const tipGlow = glow(0xfff0c0); tipGlow.scale.set(1.3, 1.3, 1); scene.add(tipGlow);

        // ---- Tower II on the northern horizon, seen through the arch: the Sandstone Sanctuary on its rock, its lantern, and later the fire ----
        const towerMat = paint({ color: 0x2a2230 });
        const tower = new T.Group();
        const tb = (w, h, d, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), towerMat); m.position.set(x, y + h / 2, z); tower.add(m); return m; };
        // the rock it stands on, the curtain wall with its merlons, and a turret at each end
        tb(32, 2.4, 16, 0, 0, 0); tb(25, 1.6, 12, 1, 2.4, 0);
        tb(22, 5.5, 1.4, 0, 4, 5);
        for (let i = 0; i < 11; i++) tb(1.1, 0.9, 1.4, -10 + i * 2, 9.5, 5);
        [-1, 1].forEach((sd) => {
          const tr = new T.Mesh(new T.CylinderGeometry(2.1, 2.5, 13, 8), towerMat); tr.position.set(sd * 11.5, 10.5, 4.6); tower.add(tr);
          const cap = new T.Mesh(new T.ConeGeometry(2.8, 3.4, 8), towerMat); cap.position.set(sd * 11.5, 18.7, 4.6); tower.add(cap);
        });
        // the keep: three tiers, each with its ledge and its corner merlons
        let ty0 = 4;
        const tSpan = TOWER.h - 3.2 - ty0;
        [[7.4, 0.56], [5.4, 0.24], [3.8, 0.12]].forEach(([w2, k]) => {
          const h = tSpan * k / 0.92;
          tb(w2, h, w2, 0, ty0, 0);
          tb(w2 + 0.9, 0.5, w2 + 0.9, 0, ty0 + h - 0.5, 0);
          [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => tb(0.8, 0.9, 0.8, sx * (w2 / 2 + 0.05), ty0 + h, sz * (w2 / 2 + 0.05))));
          ty0 += h;
        });
        // the lantern room: four posts, a pointed roof and its finial; the light burns between the posts
        [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => tb(0.3, 2.3, 0.3, sx * 1.3, ty0, sz * 1.3)));
        const roof = new T.Mesh(new T.ConeGeometry(2.5, 2.2, 4), towerMat); roof.rotation.y = Math.PI / 4; roof.position.set(0, ty0 + 2.3 + 1.1, 0); tower.add(roof);
        tb(0.16, 1.5, 0.16, 0, ty0 + 4.3, 0);
        // lit windows and the gate: someone is awake in there
        const winMat = new T.MeshBasicMaterial({ color: 0xffb060, fog: false, toneMapped: false, transparent: true, opacity: 0 });
        const win = (x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w || 0.42, h || 1.2), winMat); m.position.set(x, y, z); tower.add(m); };
        [[-1.7, 9], [1.5, 13.5], [-0.5, 18], [1.9, 21.5]].forEach(([x, y]) => win(x, y, 3.76));
        [[-0.9, 26.5], [0.9, 30]].forEach(([x, y]) => win(x, y, 2.76));
        win(0, 34.6, 1.96); win(-6.2, 7, 5.76); win(5.4, 6.4, 5.76); win(-11.5, 12.5, 7.05); win(11.5, 10.5, 7.05); win(0, 5.4, 5.76, 1.5, 2.6);
        tower.position.set(TOWER.x, TOWER.base, TOWER.z); scene.add(tower);
        // the red cliff it rises from (the same rock as at its gates): a bluff that bows toward the courtyard, lower where the tower stands
        try {
          const cliff = SC.cliffWall(paint, { width: 190, height: 17, z: 0, flat: 9, curve: 0.0035, seed: 17, tint: 0xb8786e, minTop: 7.6, dip: { x: 30, h: 7.4 }, cols: lowPower ? 90 : 150, rows: lowPower ? 24 : 40 });
          cliff.position.set(TOWER.x, -0.5, TOWER.z + 9.5); scene.add(cliff);
          tinted.push([cliff.material.color, 'cliff']);
        } catch (e) {}
        // the sky behind it: a pale band low on the horizon that draws its outline, a river of faint stars, and a few bright ones that twinkle
        const horizonGlow = glow(0x6272d8, 1, 1, { fog: false }); horizonGlow.scale.set(300, 80, 1); horizonGlow.position.set(TOWER.x, 12, TOWER.z - 60); horizonGlow.renderOrder = -8; scene.add(horizonGlow);
        const riverTex = P.canvasTex(512, 128, (g, w) => {
          const hh = 128, rr = P.rng(1731);
          g.clearRect(0, 0, w, hh);
          for (let i = 0; i < 90; i++) {
            const x = rr() * w, y = hh / 2 + (rr() - 0.5) * hh * 0.5 * Math.sin(Math.PI * x / w), r = 14 + rr() * 34;
            const gr = g.createRadialGradient(x, y, 0, x, y, r);
            gr.addColorStop(0, 'rgba(190,200,255,' + (0.05 + rr() * 0.07).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(190,200,255,0)');
            g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
          }
          g.fillStyle = 'rgba(255,255,255,0.8)';
          for (let i = 0; i < 260; i++) { const x = rr() * w, y = hh / 2 + (rr() - 0.5) * hh * 0.6; g.globalAlpha = 0.25 + rr() * 0.6; g.fillRect(x, y, 1, 1); }
          g.globalAlpha = 1;
        });
        const river = new T.Mesh(new T.PlaneGeometry(760, 190), new T.MeshBasicMaterial({ map: riverTex, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: T.AdditiveBlending, toneMapped: false }));
        river.position.set(TOWER.x + 30, 105, -400); river.rotation.z = 0.42; river.renderOrder = -9; scene.add(river);
        const brightStars = [0, 1, 2].map((k) => {
          const n = 46, v = new Float32Array(n * 3), br = P.rng(1740 + k);
          for (let i = 0; i < n; i++) {
            const az = (br() - 0.5) * 1.7, alt = 0.05 + Math.pow(br(), 1.4) * 0.75, R = 410;
            v.set([Math.sin(az) * Math.cos(alt) * R, Math.sin(alt) * R, -Math.cos(az) * Math.cos(alt) * R], i * 3);
          }
          const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(v, 3));
          const pts = new T.Points(sg, new T.PointsMaterial({ color: k === 1 ? 0xffe9c8 : 0xdfe8ff, size: 3.4 + k * 0.5, sizeAttenuation: false, map: glowTex, transparent: true, opacity: 0, fog: false, depthWrite: false, blending: T.AdditiveBlending }));
          scene.add(pts);
          return pts;
        });
        const lightAt = [TOWER.x, LIGHT_Y, TOWER.z + 2.7];
        const towerLight = glow(0xfff2c0, 1, 1, { fog: false }); towerLight.scale.set(24, 24, 1); towerLight.position.set(lightAt[0], lightAt[1], lightAt[2]); scene.add(towerLight);
        const towerSpark = glow(0xffffff, 1, 1, { fog: false }); towerSpark.scale.set(3.4, 3.4, 1); towerSpark.position.copy(towerLight.position); scene.add(towerSpark);
        // the flare of the lantern when it flashes: a long thin streak across the lens, and a short one upright
        const towerStreak = glow(0xffe2a8, 1, 1, { fog: false }); towerStreak.scale.set(90, 2.4, 1); towerStreak.position.copy(towerLight.position); scene.add(towerStreak);
        const towerStreakV = glow(0xffe2a8, 1, 1, { fog: false }); towerStreakV.scale.set(1.8, 34, 1); towerStreakV.position.copy(towerLight.position); scene.add(towerStreakV);
        const fireGlow = glow(0xff3a1a, 1, 1, { fog: false }); fireGlow.scale.set(60, 18, 1); fireGlow.position.set(TOWER.x, TOWER.base + 4, TOWER.z + 4); scene.add(fireGlow);
        const smokeTex = P.canvasTex(64, 64, (g, w) => {
          const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
          gr.addColorStop(0, 'rgba(120,112,108,0.75)'); gr.addColorStop(1, 'rgba(120,112,108,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
        });
        const smoke = Array.from({ length: 16 }, (u, i) => {
          const m = new T.Sprite(new T.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0, depthWrite: false, fog: false }));
          m.userData.t = i / 16; scene.add(m);
          return m;
        });

        // ---- Hermes, his lamp, and the signal mirror he flashes at night ----
        let H = null;
        try {
          H = P.buildHermes(T, glowTex);
          H.hermes.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          scene.add(H.hermes);
        } catch (e) { H = null; }
        const lamp = new T.PointLight(0xffc27a, 1.3, 7, 1.6); scene.add(lamp);
        const glare = glow(0xfff6d0); glare.scale.set(1.6, 1.6, 1); scene.add(glare);
        const glareBeam = new T.Mesh(segGeo, new T.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: false }));
        scene.add(glareBeam);

        let fx = null;
        try {
          if (window.EclipseFX) fx = window.EclipseFX.kit(renderer, scene, H, {
            look: { bloom: 0.7, threshold: 0.84, knee: 0.16, vignette: 0.34, grain: 0.03, ca: 0.12, sat: 1.04, contrast: 1.04, gain: [1.0, 1.0, 1.03], shade: 0.18, shadeColor: [0.5, 0.58, 0.95] },
            sandColor: 0xb8a48c, printColor: 0x5a4a3a, printLife: 30, scale: 1, wind: [0.4, 0, 0.6],
            ambient: () => (dawn.running ? { x: 0, z: 0 } : null), ambientRadius: 10, ambientAlpha: 0.08, ambientColor: 0xffd8a0, ambientEvery: 0.1
          });
        } catch (e) { fx = null; }

        return { T, renderer, scene, camera, lowPower, sky, paintSky, air, airBits, stars, moon, sun, hemi, key, notches, mirrors: mirrorObjs, altar, lockArcs, ringGlow, altarLight, seal,
          target, targetFill, hoverTile, beam, shaft, entryGlow, tipGlow, pillarSpark, keySun, tower, winMat, horizonGlow, river, brightStars, towerLight, towerSpark, towerStreak, towerStreakV, fireGlow, smoke, H, hermes: H && H.hermes, lamp, glare, glareBeam, fx,
          ray: new T.Raycaster(), pick: [].concat.apply([], mirrorObjs.map((m) => m.pick)), floor: new T.Plane(new T.Vector3(0, 1, 0), -0.23), tmpV: new T.Vector3(),
          skyShown: -1, rayKey: '', reveal: 0, rayLen: 0, rayPts: [],
          cam: { yaw: 0, pitch: 0.86, dist: 31, tYaw: 0, tPitch: 0.86, tDist: 31, p: null, l: null }, hermesAt: null };
      }

      // ---- The ray in the scene: where it runs, how far it has come, what it touches ----
      function rayPoints(col) {
        const r = trace(col);
        const pts = [[colX(col), ARCH_Z - 2.4]].concat(r.pts.map(([x, y]) => [colX(x), rowZ(y)]));
        if (r.end === 'out') {
          const [lx, ly] = r.pts[r.pts.length - 1];
          pts.push([colX(lx) + r.dir[0] * S * 0.9, rowZ(ly) + r.dir[1] * S * 0.9]);
        }
        // a stone or the altar stops it at its near face, not in its middle
        if (r.end === 'pillar' || r.end === 'altar') {
          const a = pts[pts.length - 2], b = pts[pts.length - 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          const cut = r.end === 'pillar' ? 0.62 : 0;
          pts[pts.length - 1] = [b[0] - (b[0] - a[0]) / d * cut, b[1] - (b[1] - a[1]) / d * cut];
        }
        // only the corners matter for drawing
        const out = [pts[0]];
        for (let i = 1; i < pts.length - 1; i++) {
          const a = out[out.length - 1], b = pts[i], c = pts[i + 1];
          const straight = (Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(b[0] - c[0]) < 1e-6) || (Math.abs(a[1] - b[1]) < 1e-6 && Math.abs(b[1] - c[1]) < 1e-6);
          if (!straight) out.push(b);
        }
        out.push(pts[pts.length - 1]);
        return { pts: out, end: r.end, cells: r.pts };
      }
      function updateBeam(dt, now) {
        const holding = view.holdCol >= 0 && now - view.holdT < 1300;
        if (!holding && view.holdCol >= 0) { view.holdCol = -1; if (view.holdFx) { view.holdFx(); view.holdFx = null; } }
        const moon = !holding && !dawn.running && view.ending !== 1 && rehearsing();
        const showRay = dawn.running || view.ending === 1 || moon;
        const col = holding ? view.holdCol : dawn.running ? COURT.entries[dawn.step] : moon ? COURT.entries[view.rehearse.k] : view.rayCol;
        if (moon !== view.moonBeam) {
          view.moonBeam = moon;
          G.beam.forEach((b) => { b.core.material.color.setHex(moon ? 0xe6eeff : 0xfff2c0); b.sheath.material.color.setHex(moon ? 0x7f9cff : 0xffb040); });
          G.tipGlow.material.color.setHex(moon ? 0xdbe6ff : 0xfff0c0); G.entryGlow.material.color.setHex(moon ? 0xb8c8ff : 0xffd890);
        }
        G.beam.forEach((b) => { b.core.visible = b.sheath.visible = false; });
        G.mirrors.forEach((m) => { m.lit = Math.max(0, m.lit - dt * 3); });
        if (!showRay || col < 0) {
          G.rayKey = ''; G.reveal = 0;
          G.shaft.material.opacity = Math.max(0, G.shaft.material.opacity - dt * 2);
          G.entryGlow.material.opacity = 0; G.tipGlow.material.opacity = 0; G.pillarSpark.material.opacity = 0;
          return;
        }
        const r = rayPoints(col);
        const keyNow = col + ':' + r.pts.map((p) => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(';');
        if (keyNow !== G.rayKey) {
          // the ray keeps what it shares with the old one and draws out only the new part
          let shared = 0;
          const old = G.rayPts;
          if (old.length && old[0][0] === r.pts[0][0]) {
            for (let i = 1; i < Math.min(old.length, r.pts.length); i++) {
              const a = old[i], b = r.pts[i];
              const prev = r.pts[i - 1];
              if (Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6) shared += Math.hypot(b[0] - prev[0], b[1] - prev[1]);
              else {
                // the old and the new run leave the same corner: they share up to that corner
                break;
              }
            }
          }
          G.reveal = Math.min(G.reveal, shared);
          G.rayKey = keyNow; G.rayPts = r.pts; G.rayEnd = r.end;
        }
        let total = 0;
        for (let i = 1; i < r.pts.length; i++) total += Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]);
        G.rayLen = total;
        G.reveal = reduced() ? total : Math.min(total, G.reveal + dt * 60);
        let left = G.reveal, tip = r.pts[0];
        for (let i = 1; i < r.pts.length && i - 1 < G.beam.length; i++) {
          const a = r.pts[i - 1], b = r.pts[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (left <= 0) break;
          const use = Math.min(len, left);
          left -= use;
          const ux = (b[0] - a[0]) / (len || 1), uz = (b[1] - a[1]) / (len || 1);
          const e = [a[0] + ux * use, a[1] + uz * use];
          tip = e;
          const s = G.beam[i - 1];
          const mx = (a[0] + e[0]) / 2, mz = (a[1] + e[1]) / 2, yaw = Math.atan2(ux, uz);
          const flick = reduced() ? 1 : 1 + Math.sin(now / 90 + i) * 0.08;
          s.core.position.set(mx, BEAM_Y, mz); s.core.rotation.set(0, yaw, 0); s.core.scale.set(0.09 * flick, 0.09 * flick, use + 0.09);
          s.sheath.position.set(mx, BEAM_Y, mz); s.sheath.rotation.set(0, yaw, 0); s.sheath.scale.set(0.42, 0.42, use + 0.3);
          s.core.visible = s.sheath.visible = true;
          // a mirror the ray has reached shines
          if (use >= len - 1e-3 && i < r.pts.length - 1) {
            const mi = mirrorIndex.get(cellKey(Math.round(b[0] / S + (COURT.cols - 1) / 2), Math.round(b[1] / S + (COURT.rows - 1) / 2)));
            if (mi !== undefined) G.mirrors[mi].lit = 1;
          }
        }
        const arrived = G.reveal >= total - 1e-3;
        // the caught ray: once it is seen to reach the ring, the lock closes in the scene and the next ray comes
        if (holding && arrived && now - view.holdT > 250) { view.holdT = now - 1300; }
        G.tipGlow.position.set(tip[0], BEAM_Y, tip[1]);
        G.tipGlow.material.opacity = arrived ? (r.end === 'out' ? 0 : 0.85) : 0.95;
        G.pillarSpark.material.opacity = arrived && r.end === 'pillar' ? 0.7 + (reduced() ? 0 : 0.25 * Math.sin(now / 70)) : 0;
        if (arrived && r.end === 'pillar') G.pillarSpark.position.set(tip[0], BEAM_Y, tip[1]);
        G.entryGlow.position.set(r.pts[0][0], BEAM_Y, rowZ(0) - S * 0.75);
        G.entryGlow.material.opacity = 0.9;
        // the shaft: from the sun, down past the arch, to where the ray comes in
        const sp = G.sun.position, ex = r.pts[0][0], ez = r.pts[0][1];
        const dx = ex - sp.x * 0.25, dy = BEAM_Y - (sp.y * 0.25), dz = ez - (sp.z * 0.25);
        const L = Math.hypot(dx, dy, dz);
        G.shaft.position.set(ex - dx / 2, BEAM_Y - dy / 2, ez - dz / 2);
        G.shaft.lookAt(ex, BEAM_Y, ez);
        G.shaft.scale.set(1.4, 1.4, L);
        G.shaft.material.opacity = moon ? Math.max(0, G.shaft.material.opacity - dt * 2) : Math.min(0.12, G.shaft.material.opacity + dt * 0.2);
      }

      // ---- Keeping the scene in step with the game ----
      function syncWorld() {
        if (!G) return;
        G.mirrors.forEach((m, i) => {
          const want = mirrors[i] === 'f' ? Math.PI / 4 : -Math.PI / 4;
          // turn it the short way, a quarter at a time, whichever way it last went
          let d = want - m.target;
          d = ((d % Math.PI) + Math.PI * 1.5) % Math.PI - Math.PI / 2;
          if (Math.abs(d) > 1e-3) { m.target += Math.abs(d) < Math.PI / 2 - 1e-3 ? d : Math.PI / 2; if (!view.snapNext) m.kick = 1; }
          if (view.snapNext) m.angle = m.target;
        });
        view.snapNext = false;
      }
      function placeHermes(snap) {
        if (!G || !G.hermes) return;
        let at, face;
        const [ax, ay] = COURT.altar;
        if (nightMode()) { at = [1.5, -2.6]; face = [TOWER.x - 1.5, TOWER.z + 2.6]; }
        else if (view.ending === 1) { at = [colX(ax) + 2.2, rowZ(ay) - 2.2]; face = [-1, 1]; }   // beside the altar, not between it and the camera
        else if (!isAwake()) { at = [colX(ax) + 1.6, rowZ(ay) + 0.5]; face = [-1.6, -0.5]; }
        else { at = [colX(ax) + 1.25, rowZ(ay) + S * 0.95]; face = [-0.6, -1]; }
        if (snap || !G.hermesAt) { G.hermesAt = at.slice(); }
        G.hermesGoal = at; G.hermesFace = face;
      }

      // ---- The camera: over the courtyard from the south; she can turn it, raise it, come closer ----
      function bindPointer() {
        const c = el.canvas;
        if (!c || c.__solsticePointer) return;
        c.__solsticePointer = true;
        c.style.touchAction = 'none';
        const pt = { down: false, x: 0, y: 0, moved: 0, flash: false };
        c.addEventListener('pointerdown', (e) => {
          // at night the whole scene is Hermes's mirror: press and hold to flash
          if (nightMode() && !isDone() && !finale && !busyOverlay()) {
            if (!mirrorRaised()) { askMirror(); return; }
            pt.flash = true; pressStart(e); return;
          }
          pt.down = true; pt.x = e.clientX; pt.y = e.clientY; pt.moved = 0; try { c.setPointerCapture(e.pointerId); } catch (err) {}
        });
        c.addEventListener('pointermove', (e) => {
          if (pt.down) {
            const dx = e.clientX - pt.x, dy = e.clientY - pt.y;
            pt.moved += Math.abs(dx) + Math.abs(dy);
            if (G && pt.moved > 4) {
              G.cam.tYaw = Math.max(-0.7, Math.min(0.7, G.cam.tYaw - dx * 0.004));
              G.cam.tPitch = Math.max(0.45, Math.min(1.3, G.cam.tPitch + dy * 0.004));
            }
            pt.x = e.clientX; pt.y = e.clientY;
          } else if (!pt.flash) setHover(mirrorUnder(e));
        });
        const up = (e) => {
          if (pt.flash) { pt.flash = false; pressEnd(e); return; }
          if (!pt.down) return;
          pt.down = false;
          if (pt.moved > 6 || !G) return;
          const m = mirrorUnder(e);
          if (m !== null && !busyOverlay()) turnMirror(m);
        };
        c.addEventListener('pointerup', up);
        c.addEventListener('pointercancel', (e) => { if (pt.flash) { pt.flash = false; pressEnd(e); } pt.down = false; });
        c.addEventListener('pointerleave', (e) => { if (pt.flash) { pt.flash = false; pressEnd(e); } setHover(null); });
        c.addEventListener('wheel', (e) => { if (!G) return; e.preventDefault(); G.cam.tDist = Math.max(13, Math.min(44, G.cam.tDist * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
        c.addEventListener('dblclick', () => { if (G) { G.cam.tYaw = 0; G.cam.tPitch = 0.86; G.cam.tDist = 31; } });
      }
      function mirrorUnder(e) {
        if (!G || !isAwake() || dawnDone()) return null;
        const r = el.canvas.getBoundingClientRect();
        const ndc = new G.T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        G.ray.setFromCamera(ndc, G.camera);
        // first the bronze itself: the mirror she sees under the pointer is the one she gets
        const hit = G.ray.intersectObjects(G.pick, false)[0];
        if (hit) return hit.object.userData.i;
        // then the flagstone under the pointer: each mirror owns its own square and nothing else, and the joint between two stones is no one's
        const p = G.ray.ray.intersectPlane(G.floor, G.tmpV);
        if (!p) return null;
        const cx = p.x / S + (COURT.cols - 1) / 2, cy = p.z / S + (COURT.rows - 1) / 2, x = Math.round(cx), y = Math.round(cy);
        if (Math.abs(cx - x) > 0.46 || Math.abs(cy - y) > 0.46) return null;
        const i = mirrorIndex.get(cellKey(x, y));
        return i === undefined ? null : i;
      }

      // ---- The courtyard's numbers, columns along the arch and rows down the west wall, and the target over the altar ----
      let marks = null;
      function buildMarks() {
        if (marks || !el.stage) return marks;
        const hud = el.stage.querySelector('.chasm3d-hud') || el.stage;
        const box = document.createElement('div');
        box.className = 'solstice-marks'; box.setAttribute('aria-hidden', 'true');
        const mk = (cls, html) => { const s = document.createElement('span'); s.className = cls; s.innerHTML = html; box.appendChild(s); return s; };
        const cols = [], rows = [];
        for (let x = 0; x < COURT.cols; x++) cols.push(mk('sm-n sm-col', String(x + 1)));
        for (let y = 0; y < COURT.rows; y++) rows.push(mk('sm-n sm-row', String(y + 1)));
        const axisC = mk('sm-axis', 'Columns →'), axisR = mk('sm-axis sm-axis-row', 'Rows →');
        const target = mk('sm-target', '<b>☀ The brass ring</b><i>bring the light here</i>');
        hud.insertBefore(box, hud.firstChild);
        marks = { box, cols, rows, axisC, axisR, target, v: null, on: null, hot: [-1, -1], lit: null };
        return marks;
      }
      function placeMarks(on) {
        const m = buildMarks();
        if (!m) return;
        if (on !== m.on) { m.on = on; m.box.classList.toggle('is-on', on); }
        if (!on) return;
        const c = el.canvas, w = c.clientWidth, h = c.clientHeight, ox = c.offsetLeft, oy = c.offsetTop;
        const v = m.v || (m.v = new G.T.Vector3());
        const at = (x, y, z) => {
          v.set(x, y, z).project(G.camera);
          return { x: ox + (v.x + 1) / 2 * w, y: oy + (1 - v.y) / 2 * h, ok: v.z < 1 && Math.abs(v.x) < 1.04 && Math.abs(v.y) < 1.04 };
        };
        const put = (node, p, shift) => {
          node.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) ' + (shift || 'translate(-50%,-50%)');
          node.style.visibility = p.ok ? '' : 'hidden';
        };
        const zc = rowZ(0) - S * 0.66, xr = colX(0) - S * 0.66;
        // the plaques grow and shrink with the courtyard on the screen, within a size that stays easy to read
        const a = at(colX(0), 0.25, zc), b = at(colX(COURT.cols - 1), 0.25, zc);
        const cell = Math.hypot(b.x - a.x, b.y - a.y) / (COURT.cols - 1);
        m.box.style.setProperty('--sm', Math.max(20, Math.min(34, cell * 0.62)).toFixed(1) + 'px');
        m.cols.forEach((n, x) => put(n, at(colX(x), 0.25, zc)));
        // on a narrow screen the west wall falls outside the view: the row plaques then keep to the edge of the screen, each at the height of its row
        const edge = ox + parseFloat(m.box.style.getPropertyValue('--sm')) / 2 + 4;
        m.rows.forEach((n, y) => { const q = at(xr, 0.25, rowZ(y)); if (q.x < edge) { q.x = edge; q.ok = v.z < 1 && Math.abs(v.y) < 1.04; } put(n, q); });
        put(m.axisC, at(colX(0) - S * 1.25, 0.25, zc), 'translate(-100%,-50%)');
        put(m.axisR, at(xr, 0.25, rowZ(0) - S * 1.0), 'translate(-50%,-100%)');
        // beside the ring, not over it: the notes of the game come up just above the altar
        put(m.target, at(colX(COURT.altar[0]) + 0.9, 1.0, rowZ(COURT.altar[1])), 'translate(12px,-50%)');
        const lit = view.fill > 0.5;
        if (lit !== m.lit) { m.lit = lit; m.target.classList.toggle('is-lit', lit); }
      }
      function markHot(i) {
        const m = marks;
        if (!m) return;
        const [x, y] = i === null ? [-1, -1] : COURT.mirrors[i];
        if (x === m.hot[0] && y === m.hot[1]) return;
        if (m.hot[0] >= 0) { m.cols[m.hot[0]].classList.remove('is-hot'); m.rows[m.hot[1]].classList.remove('is-hot'); }
        if (x >= 0) { m.cols[x].classList.add('is-hot'); m.rows[y].classList.add('is-hot'); }
        m.hot = [x, y];
      }
      function setHover(i) {
        view.hover = i === null || i === undefined ? null : i;
        markHot(view.hover);
        if (el.canvas) el.canvas.style.cursor = view.hover !== null ? 'pointer' : (nightMode() && !isDone() ? 'crosshair' : '');
        if (!el.aim) return;
        if (view.hover !== null) {
          const [x, y] = COURT.mirrors[view.hover];
          el.aim.textContent = '⟲ Turn this mirror · row ' + (y + 1) + ', column ' + (x + 1);
          el.aim.classList.add('is-on');
        } else if (nightMode() && !isDone() && dawnDone() && !finale && !speaking) {
          el.aim.textContent = mirrorRaised() ? '🪞 Press and hold on the scene to flash the mirror' : '🎒 Hand Hermes the little mirror first';
          el.aim.classList.add('is-on');
        } else el.aim.classList.remove('is-on');
      }
      function placeCamera(dt, snap) {
        const cam = G.camera, c = G.cam;
        let p, l;
        const [ax, ay] = COURT.altar;
        const cf = cine && cine.active ? cine.frame(dt) : null;
        if (cf) { p = cf.p; l = cf.l; snap = true; }
        else if (!isAwake()) { p = [colX(ax) - 1.8, 3.2, rowZ(ay) + 6.2]; l = [colX(ax) + 0.6, 1.2, rowZ(ay) - 1.4]; }
        else if (view.ending === 1) { p = [colX(ax) + 3.2, 2.9, rowZ(ay) + 4.4]; l = [colX(ax), 1.6, rowZ(ay)]; }
        else if (nightMode()) {
          // behind Hermes's shoulder and close to the arch, so the whole of Tower II stands clear inside it, lantern and roof and the sky above
          // (from further back the top of the arch hid the lantern); the view breathes a little, like someone standing there
          const back = isDone() ? 2.2 : 0, tt = performance.now() / 1000, sway = reduced() ? 0 : 1;
          p = [-1.2 + Math.sin(tt * 0.21) * 0.16 * sway, 3.2 + back * 0.25 + Math.sin(tt * 0.33) * 0.05 * sway, 3.5 + back];
          l = [TOWER.x, TOWER.h * 0.36, TOWER.z];
        } else {
          const k = Math.min(1, dt * 5);
          c.yaw += (c.tYaw - c.yaw) * k; c.pitch += (c.tPitch - c.pitch) * k; c.dist += (c.tDist - c.dist) * k;
          const tx = 0, ty = 0, tz = 1.2;
          p = [tx + Math.sin(c.yaw) * Math.cos(c.pitch) * c.dist, ty + Math.sin(c.pitch) * c.dist, tz + Math.cos(c.yaw) * Math.cos(c.pitch) * c.dist];
          l = [tx, ty, tz - 1.8];
        }
        if (!c.p || snap) { c.p = p.slice(); c.l = l.slice(); }
        else {
          const k = 1 - Math.exp(-dt * (view.ending === 1 ? 2.2 : 3.2));
          for (let i = 0; i < 3; i++) { c.p[i] += (p[i] - c.p[i]) * k; c.l[i] += (l[i] - c.l[i]) * k; }
        }
        cam.position.set(c.p[0], c.p[1], c.p[2]);
        cam.lookAt(c.l[0], c.l[1], c.l[2]);
        // a wider lens for the night, so the arch and the tower fit together
        const fov = nightMode() && !cf ? 54 : 46;
        if (Math.abs(cam.fov - fov) > 0.02) { cam.fov = snap ? fov : cam.fov + (fov - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); }
      }
      function openingShots() {
        const [ax, ay] = COURT.altar;
        return [
          { from: { p: [0, 34, 30], l: [0, 2, -4] }, to: { p: [0, 22, 20], l: [0, 2, -2] }, dur: 6, kicker: 'STATION 17', title: 'THE ARCH OF THE SOLSTICE', line: 'Night under the Arch of the Solstice. A courtyard of bronze mirrors, built to catch one sun a year.' },
          { from: { p: [-9.5, 2.2, -3], l: [4, 1, -4] }, to: { p: [-8, 2.4, 4], l: [4, 1, 3] }, dur: 5.5, line: 'Twelve bronze mirrors on their pivots, and five fallen pillars that stop the light.' },
          { from: { p: [colX(ax) + 6, 4.2, rowZ(ay) + 5], l: [colX(ax), 1.5, rowZ(ay)] }, to: { p: [colX(ax) + 3, 2.7, rowZ(ay) + 4], l: [colX(ax), 1.7, rowZ(ay)] }, dur: 5.5, line: 'The Solar Altar, and its brass ring of four locks. It only takes a ray of the dawn.' }
        ];
      }

      // ---- The frame ----
      function drawFrame(now, dt) {
        if (!G) return;
        const t = now / 1000, rm = reduced();
        const night = nightMode(), done = isDone();
        // the sky: night, a dawn that warms ray by ray, the day when it is spent or won
        let target = 0, frac = 0;
        if (dawn.running) {
          frac = Math.max(0, Math.min(1, 1 - (dawn.deadline - performance.now()) / stepMs()));
          target = 0.3 + 0.12 * (dawn.step + frac);
        } else if (view.ending === 1) target = 0.82;
        else if (!night && view.spentT && now - view.spentT < 2600) target = 1;
        view.sky += (target - view.sky) * Math.min(1, dt * (rm ? 50 : 1.1));
        if (Math.abs(view.sky - G.skyShown) > 0.003) {
          G.skyShown = view.sky;
          const s = view.sky;
          G.paintSky(s);
          G.stars.material.opacity = 0.9 * Math.max(0, 1 - s * 2.2);
          G.moon.material.opacity = Math.max(0, 1 - s * 2);
          G.hemi.color.setHex(0x6a7cc8).lerp(new G.T.Color(0xffe8c8), Math.min(1, s * 1.4));
          G.hemi.groundColor.setHex(0x1a1626).lerp(new G.T.Color(0x6a5040), s);
          // the lens of the night: the stones and the sand go cool and grey under the moon, and warm again with the dawn
          // (without it the courtyard read as a bright day under a night sky)
          if (G.fx && G.fx.post) {
            const n = Math.max(0, 1 - s * 2.2), pp = G.fx.post.params;
            pp.gain = [1.0 - 0.3 * n, 1.0 - 0.2 * n, 1.03 - 0.02 * n];
            pp.sat = 1.04 - 0.34 * n;
          }
        }
        // the sun: low behind the arch, sliding west and climbing with every ray
        const s = view.sky;
        const col = dawn.running ? COURT.entries[dawn.step] : (view.rayCol >= 0 ? view.rayCol : COURT.entries[0]);
        const climb = dawn.running ? dawn.step + frac : (view.ending === 1 ? 4 : 5);
        G.sun.position.set(colX(col) * 6 - frac * S * 3, 14 + climb * 16, -300);
        G.sun.material.opacity = Math.min(1, Math.max(0, (s - 0.18) * 3));
        // the dome: its clouds drift, and its glow sits where the moon is by night and where the sun is once it is up
        if (!rm) G.sky.uniforms.uTime.value = t;
        if (s > 0.18) G.sky.uniforms.uSun.value.copy(G.sun.position).normalize(); else G.sky.uniforms.uSun.value.set(-0.45, 0.55, 0.7).normalize();
        if (G.air) {
          G.air.update(t, dt, rm);
          // dust catches the light it is given: faint under the moon, bright in the dawn; the birds wait for the day
          G.airBits.forEach((o) => { if (o.isSprite) o.material.opacity = Math.max(0, Math.min(1, (s - 0.3) * 4)); else o.material.opacity = o.userData.o0 * (0.22 + 0.78 * Math.min(1, s * 2)); });
        }
        const kd = Math.min(1, s * 2);
        const moonDir = [-14, 40, 30], sunDir = [G.sun.position.x * 0.12, G.sun.position.y * 0.12, -36];
        G.key.position.set(moonDir[0] + (sunDir[0] - moonDir[0]) * kd, moonDir[1] + (sunDir[1] - moonDir[1]) * kd, moonDir[2] + (sunDir[2] - moonDir[2]) * kd);
        G.key.color.setHex(0xbccbff).lerp(new G.T.Color(s > 0.6 ? 0xfff0dc : 0xffc890), kd);
        // a real night: the moon draws the stones, it does not light them like a day.
        // And the night of the signal is deeper than the night of the mirrors: the courtyard falls to a silhouette and the far light carries
        view.deep += ((night ? 1 : 0) - view.deep) * Math.min(1, dt * (rm ? 50 : 1.4));
        const deep = view.deep * Math.max(0, 1 - s * 2.2);
        G.key.intensity = (0.34 + kd * (s > 0.6 ? 1.16 : 0.91)) * (1 - 0.42 * deep);
        G.hemi.intensity = (0.17 + s * 0.63) * (1 - 0.34 * deep);
        if (G.fx && G.fx.post) G.fx.post.params.vignette = 0.34 + 0.14 * Math.max(0, 1 - s * 2.2) + 0.1 * deep;
        // the mirrors turn on their pivots with a little overshoot, and shine where the ray strikes them
        G.mirrors.forEach((m, i) => {
          const d = m.target - m.angle;
          m.angle += rm ? d : d * Math.min(1, dt * 11);
          m.kick = Math.max(0, m.kick - dt * 2.4);
          m.pivot.rotation.y = m.angle + (rm ? 0 : Math.sin(m.kick * Math.PI * 3) * m.kick * 0.08);
          const hot = view.hover === i;
          m.mat.emissiveIntensity = 0.12 + m.lit * 0.75 + (hot ? 0.18 : 0);
          m.rim.material.emissiveIntensity = (hot ? 0.9 : 0) + m.kick * 0.6 + m.lit * 0.3;
          m.flare.material.opacity = m.lit * (0.65 + (rm ? 0 : 0.2 * Math.sin(t * 9 + i)));
        });
        updateBeam(dt, now);
        // the threshold notches: gold for the ray to come, green for a ray already caught
        const locks = dawnDone() ? 4 : dawn.locks;
        G.notches.forEach((n, k) => {
          const past = k < locks, cur = dawn.running && k === dawn.step;
          n.material.emissive.setHex(past ? 0x22c55e : cur ? 0xffc040 : 0x000000);
          n.material.emissiveIntensity = past ? (night ? 0.03 : 0.6) : cur ? 0.8 + (rm ? 0 : 0.4 * Math.sin(t * 6)) : 0;
        });
        // the ring: a lock lights for each ray it took; a fresh lock flares
        const flare = view.lockT ? Math.max(0, 1 - (now - view.lockT) / 900) : 0;
        G.lockArcs.forEach((m, i) => { m.emissiveIntensity = i < locks ? 0.9 + flare * 1.2 : (isAwake() ? 0.12 : 0.03); });
        const ringOn = (dawn.running && G.rayEnd === 'altar' && G.reveal >= G.rayLen - 1e-3) || view.ending === 1;
        // part II: the target on the altar breathes while it waits and fills when a ray (of the dawn or of the moon) reaches it
        const aiming = isAwake() && !dawnDone() && view.ending === 0;
        const arrived = aiming && G.beam[0].core.visible && G.rayEnd === 'altar' && G.reveal >= G.rayLen - 1e-3;
        view.fill += ((arrived ? 1 : 0) - view.fill) * Math.min(1, dt * (rm ? 50 : 4));
        const breathe = rm ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.4);
        G.target.material.opacity = aiming ? 0.45 + 0.3 * breathe * (1 - view.fill) + view.fill * 0.5 : 0;
        G.target.scale.setScalar(1 + (rm ? 0 : 0.05 * breathe * (1 - view.fill)));
        G.targetFill.material.opacity = aiming ? view.fill * 0.9 : 0;
        if (aiming && view.hover !== null) {
          const [hx, hy] = COURT.mirrors[view.hover];
          G.hoverTile.position.x = colX(hx); G.hoverTile.position.z = rowZ(hy); G.hoverTile.material.opacity = 0.9;
        } else G.hoverTile.material.opacity = 0;
        G.ringGlow.material.opacity = Math.min(1, flare + (ringOn ? 0.7 : 0) + (dawnDone() && !night ? 0.4 : 0) + (aiming && !ringOn ? 0.14 + 0.16 * breathe * (1 - view.fill) : 0));
        G.altarLight.intensity = 2.4 * Math.min(1, flare + (ringOn ? 0.6 : 0)) + (view.opened || 0) * 1.6;
        const opening = dawnDone() ? Math.min(1, (view.opened || 0) + dt / (rm ? 0.01 : 2.4)) : 0;
        view.opened = opening;
        G.seal.material.opacity = view.ending === 1 ? opening : 0;
        G.seal.position.y = BEAM_Y - 0.1 + 1.5 * opening + (rm ? 0 : Math.sin(t * 1.6) * 0.06 * opening);
        G.keySun.material.emissiveIntensity = 0.1 + (view.sigilT ? Math.max(0, 1 - (now - view.sigilT) / 2200) * 1.4 : 0) + s * 0.3;
        // Tower II: its light when it speaks, the glow of Hermes's mirror when she flashes, the fire at the end
        const lv = towerOn ? 1 : 0;
        view.lamp2 = (view.lamp2 || 0) + (lv - (view.lamp2 || 0)) * Math.min(1, dt * (rm ? 60 : 26));   // the lantern opens and shuts fast, but not in one frame
        const lampK = view.lamp2, dark = done || view.burn ? 0 : 1;   // after the fire the lantern is out for good
        G.towerLight.material.opacity = night ? lampK * 1.0 + 0.05 * dark : 0;
        G.towerLight.scale.setScalar(24 * (1 + (rm ? 0 : 0.05 * Math.sin(t * 17)) * lampK));
        G.towerSpark.material.opacity = night ? Math.max(lampK, 0.35 * dark * (0.8 + (rm ? 0 : 0.2 * Math.sin(t * 2.3)))) : 0;
        G.towerStreak.material.opacity = night ? lampK * 0.55 : 0;
        G.towerStreakV.material.opacity = night ? lampK * 0.3 : 0;
        // the sky of the signal and the windows of the Sanctuary
        const nk = night ? Math.max(0, 1 - s * 2.2) : 0;
        G.winMat.opacity = nk * (0.8 + (rm ? 0 : 0.12 * Math.sin(t * 1.7) + 0.06 * Math.sin(t * 7.3)));
        G.winMat.color.setHex(view.fire > 0.3 ? 0xff7040 : 0xffb060);
        G.horizonGlow.material.opacity = nk * 0.42;
        G.river.material.opacity = nk * 0.75;
        G.brightStars.forEach((pts, k) => { pts.material.opacity = nk * (0.62 + (rm ? 0 : 0.32 * Math.sin(t * (0.9 + k * 0.55) + k * 2.1))); });
        const fireOn = done || view.burn ? 1 : 0;
        view.fire += (fireOn - view.fire) * Math.min(1, dt * (rm ? 50 : 0.5));
        G.fireGlow.material.opacity = night ? view.fire * (0.75 + (rm ? 0 : 0.15 * Math.sin(t * 3.3))) : 0;
        G.smoke.forEach((m, i) => {
          m.userData.t = (m.userData.t + dt * 0.05) % 1;
          const u = m.userData.t;
          m.position.set(TOWER.x + Math.sin(u * 5 + i) * 3 + u * 22, TOWER.base + TOWER.h * 0.6 + u * 70, TOWER.z - u * 6);
          m.scale.setScalar(10 + u * 40);
          m.material.opacity = night ? view.fire * 0.55 * Math.sin(u * Math.PI) : 0;
        });
        // Hermes: walks where the scene needs him, faces his work, holds the mirror up at night
        if (G.hermes) {
          if (!G.hermesGoal) placeHermes(true);
          const a = G.hermesAt, b = G.hermesGoal;
          const dx = b[0] - a[0], dz = b[1] - a[1], dist = Math.hypot(dx, dz);
          const step = Math.min(dist, dt * 1.6);
          let faceTo = G.hermesFace;
          if (dist > 0.02) { a[0] += dx / dist * step; a[1] += dz / dist * step; faceTo = [dx, dz]; }
          G.hermes.position.set(a[0], 0.22, a[1]);
          const want = faceYaw(faceTo[0], faceTo[1]);
          let dy = want - G.hermes.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          G.hermes.rotation.y += dy * Math.min(1, dt * 6);
          if (G.H && G.H.flame) G.H.flame.getWorldPosition(G.lamp.position); else G.lamp.position.set(a[0], 1.4, a[1]);
          G.lamp.intensity = (night ? 0.7 : 1.3) * (1 - s * 0.7) + (rm ? 0 : Math.sin(t * 11) * 0.06);
          // the signal mirror: a glint in front of him while she holds it, a thread of light toward the tower
          const holding = night && !done && pressAt ? 1 : 0;
          const pulse = view.pulseT ? Math.max(0, 1 - (now - view.pulseT) / 400) : 0;
          const gx = a[0] + 0.25, gy = 1.55, gz = a[1] - 0.5;
          G.glare.position.set(gx, gy, gz);
          G.glare.material.opacity = night && !done ? Math.max(holding, pulse * 0.6) * (0.9 + (rm ? 0 : 0.1 * Math.sin(t * 30))) : 0;
          G.glare.scale.setScalar(1.6 + holding * 1.4);
          const tx = TOWER.x, ty = LIGHT_Y, tz = TOWER.z;
          const L = Math.hypot(tx - gx, ty - gy, tz - gz);
          G.glareBeam.position.set((gx + tx) / 2, (gy + ty) / 2, (gz + tz) / 2);
          G.glareBeam.lookAt(tx, ty, tz);
          G.glareBeam.scale.set(0.05 + holding * 0.05, 0.05 + holding * 0.05, L);
          G.glareBeam.material.opacity = holding * 0.35 + pulse * 0.15;
        }
        if (G.fx) G.fx.frame(dt, G.camera);
        placeCamera(dt, false);
        if (G.fx) G.fx.render(G.scene, G.camera, dt); else G.renderer.render(G.scene, G.camera);
        placeMarks(aiming && !(cine && cine.active) && !(el.howto && !el.howto.hidden));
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
      // the moments the scene acts out
      function sceneLock(n, last, col) {
        const fire = () => {
          view.lockT = performance.now();
          if (!G || !G.fx) return;
          const [ax, ay] = COURT.altar;
          G.fx.triumph({ x: colX(ax), y: BEAM_Y, z: rowZ(ay) }, last ? 1.2 : 0.6);
          G.fx.shake.add(last ? 0.3 : 0.12);
        };
        if (!G || last || reduced()) { fire(); return; }
        // the scene keeps the caught ray on screen until it has reached the ring, then the lock flares
        if (view.holdFx) view.holdFx();
        view.holdCol = col; view.holdT = performance.now(); view.holdFx = fire;
      }
      function sceneDawnDone() {
        view.rayCol = COURT.entries[COURT.entries.length - 1];
        view.ending = 1; view.opened = 0;
        clearTimeout(view.endTimer);
        // the altar opens in the morning light; then the day goes by, and Hermes waits under the arch for the night
        view.endTimer = setTimeout(() => toNight(), reduced() ? 600 : 5600);
      }
      function toNight() {
        const go = () => { view.ending = 0; view.rayCol = -1; view.sky = 0; if (G) G.skyShown = -1; placeHermes(true); if (G) G.cam.p = null; render(); };
        if (!G || reduced() || !el.fade || modal.style.display === 'none') { go(); return; }
        el.fade.classList.add('is-on');
        setTimeout(() => { go(); subtitle('Night again. Far off, through the arch, a light burns on top of Tower II.', 5, 'act'); el.fade.classList.remove('is-on'); }, 700);
      }
      function sceneSpent() {
        view.spentT = performance.now();
        if (G && G.fx) G.fx.blow(null, 0.35);
      }

      // ---- Controls ----
      const busyOverlay = () => (cine && cine.active) || (el.howto && !el.howto.hidden);
      if (el.court) {
        const pick = (e) => {
          const g = e.target.closest && e.target.closest('.solstice-mirror');
          if (g) turnMirror(parseInt(g.getAttribute('data-i'), 10));
        };
        el.court.addEventListener('click', pick);
        el.court.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e); } });
      }
      if (el.dawnBtn) el.dawnBtn.addEventListener('click', startDawn);
      if (el.moon) el.moon.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button[data-k]'); if (b) rehearse(+b.getAttribute('data-k')); });
      if (el.watch) el.watch.addEventListener('click', watchLight);
      if (el.raise) el.raise.addEventListener('click', askMirror);
      if (el.flash) {
        el.flash.addEventListener('pointerdown', pressStart);
        el.flash.addEventListener('pointerup', pressEnd);
        el.flash.addEventListener('pointercancel', pressEnd);
        el.flash.addEventListener('pointerleave', pressEnd);
        el.flash.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) pressStart(e); else if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); });
        el.flash.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') pressEnd(e); });
        el.flash.addEventListener('click', (e) => e.preventDefault());
        el.flash.addEventListener('blur', cancelPress);
      }
      if (el.clear) el.clear.addEventListener('click', () => {
        if (pulses.length) cue('tick', { f: 1300, v: 0.06 });
        // ⌫ takes back the last flash; a second press soon after clears them all
        const now = performance.now();
        if (pulses.length && now - (el.clear.__t || 0) > 900) pulses.pop(); else pulses = [];
        el.clear.__t = now;
        if (el.signalFeedback && el.signalFeedback.classList.contains('is-error')) feedback(el.signalFeedback, '', '');
        renderPulses();
      });
      if (el.send) el.send.addEventListener('click', sendSignal);
      if (el.speak) el.speak.addEventListener('click', speakSigil);
      if (el.keyInput) el.keyInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') speakSigil(); });

      // ---- Open / close ----
      function canOpen() {
        if (isDone()) return true;
        if (typeof window.isAdminTester === 'function' && window.isAdminTester()) return true;
        if (get('order_cairn_iv_completed') !== 'true') return false;
        return typeof window.isSolsticeMarchOver === 'function' ? window.isSolsticeMarchOver() : false;
      }
      // ---- How to play ----
      function showHowto(page) {
        if (!el.howto) return;
        howtoPage = page || 0;
        el.howto.hidden = false;
        el.howto.querySelectorAll('.chasm3d-howto-page').forEach((p) => { p.hidden = Number(p.getAttribute('data-page')) !== howtoPage; });
        const count = $('solstice3d-howto-count'); if (count) count.textContent = (howtoPage + 1) + ' of 4';
        const dots = $('solstice3d-howto-dots'); if (dots) dots.querySelectorAll('i').forEach((d, n) => d.classList.toggle('is-on', n === howtoPage));
        const next = $('btn-solstice-howto-next'); if (next) next.textContent = howtoPage === 3 ? 'Begin' : 'Next →';
        // the time each ray waits, as it is for her now
        const secs = $('solstice-howto-secs');
        if (secs) secs.textContent = get(KEYS.dawnHint) === 'true' ? (STEP_MS_HINTED / 1000) + ' seconds'
          : (STEP_MS / 1000) + ' seconds' + (get(KEYS.lamp) === 'dark' ? ' (' + (STEP_MS_HINTED / 1000) + ' for the first, set without a light)' : '');
      }
      function focusTarget() { return isDone() ? el.rewardBtn : (!isAwake() ? el.keyInput : (dawnDone() ? el.watch : el.dawnBtn)); }
      function hideHowto() {
        if (el.howto) el.howto.hidden = true;
        set(HOWTO_KEY, 'seen');
        const target = focusTarget();
        if (target && modal.style.display !== 'none') target.focus({ preventScroll: true });
      }
      if (el.help) el.help.addEventListener('click', () => showHowto(0));
      const hb = $('btn-solstice-howto-back'), hn = $('btn-solstice-howto-next'), hs = $('btn-solstice-howto-skip');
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
      function openSolsticeModal() {
        if (!canOpen()) {
          const toast = typeof window.showDesertToast === 'function' ? window.showDesertToast : null;
          if (!toast) return;
          if (get('order_cairn_iv_completed') !== 'true') {
            toast('✦ TERRA INCOGNITA ✦ Wake the Sentry of the Canyon (Station 16) before the road to the Arch of the Solstice opens.');
          } else if (typeof window.getSolsticeMarchEta === 'function' && window.getSolsticeMarchEta()) {
            toast('Hermes is walking to the Arch of the Solstice. Arrival in ' + window.getSolsticeMarchEta() + '.');
          } else {
            toast('Hermes is still at Cairn IV. Open the Cliffside Workshop: he will wire you before he sets out.');
          }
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
        // without WebGL the courtyard from above is the game: open it
        if (!G && el.courtBox) el.courtBox.open = true;
        if (G && 'ResizeObserver' in window && !el.stage.__solsticeFit) { el.stage.__solsticeFit = true; new ResizeObserver(fit).observe(el.stage); }
        fit();
        view.snapNext = true; view.ending = 0; view.sigilT = 0; view.rayCol = -1; view.holdCol = -1; view.holdFx = null;
        view.opened = dawnDone() ? 1 : 0;
        view.sky = 0; view.fire = isDone() ? 1 : 0; view.burn = 0;
        if (G) { G.cam.p = null; G.skyShown = -1; G.hermesGoal = null; }
        if (isDone()) { applyVictory(); say('Smoke still rises over Tower II. The Seal of Cairn V is in the satchel with the other four. Come to the Field Wire, Silvia: I will tell you what I see.'); }
        else if (!isAwake()) say("Silvia, I am under the Arch of the Solstice. Behind it lies a courtyard of bronze mirrors and fallen pillars, and the Solar Altar with its brass ring. The bootprints of the torch-men from the labyrinth run east from here, toward the wagons. Open the page “Arch of the Solstice & The Solar Altar”: the sigil first.");
        else if (!dawnDone()) say("The mirrors are where you left them. Set them as you think best, and call the dawn when you are ready.");
        else say("Night again. Watch the light on Tower II, and answer it with my mirror.");
        render();
        // The bed starts at its own level when the modal appears; set ours once it has
        setTimeout(setMood, 700);
        const finishOpen = () => {
          if (get(HOWTO_KEY) !== 'seen' && !isDone()) { showHowto(0); return; }
          const target = focusTarget();
          if (target) setTimeout(() => { if (modal.style.display !== 'none') target.focus({ preventScroll: true }); }, 60);
        };
        lastT = 0;
        cancelAnimationFrame(raf);
        if (G) raf = requestAnimationFrame(frame);
        if (G && cine && !reduced() && !isDone() && get(CINE_INTRO) !== 'seen') {
          cineClosed = false;
          cine.start(openingShots(), () => { if (!cineClosed) set(CINE_INTRO, 'seen'); finishOpen(); });
        } else finishOpen();
      }
      function closeSolsticeModal() {
        if (modal.style.display === 'none') return;
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        if (dawn.running) { stopDawn(); dawn.locks = 0; dawn.step = 0; feedback(el.dawnFeedback, 'Hermes looked away and the dawn went by.', ''); }
        if (!finale) stopLight();
        cancelPress();
        hideReward(true);
        if (window.RelicUse && window.RelicUse.isOpen()) window.RelicUse.close();
        if (cine && cine.active) { cineClosed = true; cine.skip(); }
        clearTimeout(view.endTimer);
        if (view.holdFx) { view.holdFx(); view.holdFx = null; }
        view.ending = 0; view.holdCol = -1;
        modal.classList.add('closing');
        modal.removeEventListener('wheel', stopHubScroll);
        modal.removeEventListener('touchmove', stopHubScroll);
        cancelAnimationFrame(raf);
        setTimeout(() => { modal.style.display = 'none'; modal.classList.remove('closing'); lockHubScroll(false); }, 220);
        if (returnFocusTo && typeof returnFocusTo.focus === 'function' && document.contains(returnFocusTo)) returnFocusTo.focus();
        returnFocusTo = null;
        render();
      }
      window.openSolsticeModal = openSolsticeModal;
      window.closeSolsticeModal = closeSolsticeModal;
      if (el.close) el.close.addEventListener('click', closeSolsticeModal);
      modal.addEventListener('click', (e) => { if (e.target === modal) closeSolsticeModal(); });
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || modal.style.display === 'none') return;
        // the five-seal ceremony over the courtyard answers its own Escape
        const ceremony = $('five-seals-overlay');
        if (ceremony && ceremony.style.display !== 'none') return;
        if (cine && cine.active) { e.stopImmediatePropagation(); e.preventDefault(); cine.skip(); return; }
        if (el.howto && !el.howto.hidden) { e.stopImmediatePropagation(); hideHowto(); return; }
        if (rewardOpen() && (!$('modal-item-acquired') || $('modal-item-acquired').style.display === 'none')) { e.stopImmediatePropagation(); hideReward(); return; }
        closeSolsticeModal();
      }, true);
      if (el.rewardBtn) el.rewardBtn.addEventListener('click', showReward);

      // ---- The five seals come home (called by grantCairnSeal the first time all five are in the satchel) ----
      const overlay = $('five-seals-overlay');
      const ring = $('five-seals-ring');
      window.showFiveSealsCeremony = function () {
        if (!overlay || !ring) return;
        ring.textContent = '';
        ['I', 'II', 'III', 'IV', 'V'].forEach((roman, i) => {
          const a = -Math.PI / 2 + i * 2 * Math.PI / 5;
          const seal = document.createElement('div');
          seal.className = 'five-seal';
          seal.textContent = roman;
          seal.style.left = (50 + 36 * Math.cos(a)).toFixed(2) + '%';
          seal.style.top = (50 + 36 * Math.sin(a)).toFixed(2) + '%';
          seal.style.setProperty('--fx', (Math.cos(a) * 160).toFixed(0) + 'px');
          seal.style.setProperty('--fy', (Math.sin(a) * 160).toFixed(0) + 'px');
          seal.style.animationDelay = (0.35 + i * 0.35) + 's';
          ring.appendChild(seal);
        });
        ceremonyReturnFocus = document.activeElement;
        overlay.style.display = 'flex';
        setTimeout(() => { if (!cue('reveal') && sfx && sfx.playCelestialChime) sfx.playCelestialChime(); }, 2100);
        const btn = $('btn-five-seals-close');
        if (btn) setTimeout(() => btn.focus(), 80);
      };
      let ceremonyReturnFocus = null;
      const closeCeremony = () => {
        const was = overlay && overlay.style.display !== 'none';
        if (overlay) overlay.style.display = 'none';
        // under the Arch, the reward of Cairn V follows the ceremony
        if (was && modal.style.display !== 'none' && isDone() && !rewardOpen()) { clearTimeout(reward.timer); reward.timer = setTimeout(showReward, 350); }
        if (ceremonyReturnFocus && document.contains(ceremonyReturnFocus) && typeof ceremonyReturnFocus.focus === 'function') ceremonyReturnFocus.focus();
        ceremonyReturnFocus = null;
      };
      if ($('btn-five-seals-close')) $('btn-five-seals-close').addEventListener('click', closeCeremony);
      document.addEventListener('keydown', (e) => {
        if (!overlay || overlay.style.display === 'none') return;
        if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); closeCeremony(); }
        else if (e.key === 'Tab') { e.preventDefault(); const btn = $('btn-five-seals-close'); if (btn) btn.focus(); }   // the ceremony holds the focus
      }, true);

      // Test hook for scripts/audit/web_smoke.py: the courtyard and signals (they are in this source anyway) and the controls
      window.__cairn5 = {
        court: JSON.parse(JSON.stringify(COURT)),
        rounds: ROUNDS.slice(),
        mirrors: () => mirrors.join(''),
        turn: (i) => turnMirror(i),
        startDawn: () => startDawn(),
        state: () => ({ running: dawn.running, step: dawn.step, locks: dawn.locks, dawnDone: dawnDone(), round: roundsDone(), finale, stepMs: stepMs(), lamp: get(KEYS.lamp), raised: mirrorRaised() }),
        lamp: (v) => set(KEYS.lamp, v),
        raiseMirror: () => raiseMirror(),
        showReward: () => showReward(), rewardOpen: () => rewardOpen(),
        expireStep: () => { if (dawn.running) dawn.deadline = performance.now() - 1; },
        flash: (p) => { pulses.push(p === 'L' ? 'L' : 'S'); renderPulses(); },
        send: () => sendSignal(),
        gfx: () => G,
        cine: () => !!(cine && cine.active), skipCine: () => { if (cine) cine.skip(); },
        world: () => {
          if (!G) return { gl: false };
          return {
            gl: true, mirrors: G.mirrors.length, beam: G.beam.filter((b) => b.core.visible).length, rayEnd: G.rayEnd || null,
            locks: G.lockArcs.filter((m) => m.emissiveIntensity > 0.5).length, sky: +view.sky.toFixed(2), night: nightMode(), ending: view.ending,
            tower: +G.towerLight.material.opacity.toFixed(2), fire: +view.fire.toFixed(2), seal: +G.seal.material.opacity.toFixed(2),
            angles: G.mirrors.map((m) => +m.angle.toFixed(2)), post: !!(G.fx && G.fx.post)
          };
        },
        pickAt: (x, y) => mirrorUnder({ clientX: x, clientY: y }),
        marks: () => (marks && marks.on ? { on: true, cols: marks.cols.map((n) => n.getBoundingClientRect()).map((r) => [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2), Math.round(r.width)]),
          rows: marks.rows.map((n) => n.getBoundingClientRect()).map((r) => [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]),
          target: (marks.target.getBoundingClientRect()), lit: marks.target.classList.contains('is-lit'), hot: marks.hot.slice() } : { on: false }),
        aimAt: (i) => {
          // where a mirror is on the screen, so a test can click it like she would
          if (!G || !G.mirrors[i]) return null;
          const v = new G.T.Vector3(); G.mirrors[i].g.getWorldPosition(v); v.y += BEAM_Y - 0.22;
          v.project(G.camera);
          const r = el.canvas.getBoundingClientRect();
          return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
        },
        toNight: () => { clearTimeout(view.endTimer); toNight(); },
        frames: (n) => { for (let i = 0; i < (n || 1); i++) drawFrame(performance.now() + i * 33, 1 / 30); }
      };

      // A save that answered the last signal but was closed before the light finished speaking: finish it now
      if (!isDone() && dawnDone() && (parseInt(get(KEYS.round) || '0', 10) || 0) >= ROUNDS.length) completeStation();
      if (isDone()) applyVictory();
      else if (isAwake() && el.keyInput) { el.keyInput.value = SIGIL; el.keyInput.disabled = true; if (el.speak) el.speak.disabled = true; }
      renderPulses();
      render();
    })();
