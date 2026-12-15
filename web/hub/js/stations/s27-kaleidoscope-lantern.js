    // =========================================================================
    // STATION 27 · THE KALEIDOSCOPE LANTERN (Tower III, Stage Path · node 47)
    // The last stair ends in a round gallery under a coffered dome, thirty paces above the empty stage. Eight arches ring it;
    // in the middle, over the void, an eight-sided lantern of glass hangs on a chain. The printed page “The Kaleidoscope
    // Lantern” (25A) says what Aurelia did in 1970: she turned the prism vernier to the northern angle, so that a beam of
    // amber light guided her companions across the terrace, and then dropped an iron pin into the gear train so that no
    // stranger could turn the glass. Hermes found the pin there in 1998. Three acts (made longer on 7-12-2026,
    // scratch/verifications/longer_games/s27/DESIGN.md):
    //   I   the iron pin: the old drum still ticks. Rock the outer brass ring in time with it, one way and then the other, and the
    //       pin rises in three stages (out of time, or the same way twice, it sinks a stage); then lift it out;
    //   II  the counterweights and the northern angle: hang the four iron weights where the page draws a block on the rigging,
    //       the big drum first and from the top down (until they hang, the ring slides back), then turn the ring until the amber
    //       light lies on the north arch (the lily, the passage dial);
    //   III the terrace of 1970 and the word: in the amber glass, the night of the fire. Light the way across the terrace, slab
    //       by slab, for two companions, two more, and Aurelia herself; then tilt the five quartz prisms (no sound, a faint
    //       letter) until their rays sit on the golden band of the dial, and say the word they spell (NORTH): only then.
    // Optional: the Lutenist's Key frees the gear train at once; the Surveyor's Compass points at the north arch;
    // the Servant's Spectacles split the light and show a second word (ANSWER) on the lintel.
    // Reward: Fragment VIII (a lamp-post with two globes, in falling snow), Aurelia's iron pin, Pope-E's third note
    // on the terrace, a new glyph, and Aurelia's third letter in the Chronicles.
    // =========================================================================
    (function initKaleidoscopeLantern() {
      const modal = document.getElementById('modal-kaleidoscope-lantern');
      if (!modal) return;
      const sfx = window.sfx || null;
      const $ = (id) => document.getElementById(id);
      const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
      const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
      const cue = (kind, o) => { const a = window.EclipseAmbience; return !!(a && a.sfx && a.sfx(kind, o)); };
      const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const snd = (name, o) => { try { const f = window.StageFrame; return !!(f && f.sound && f.sound(name, o)); } catch (e) { return false; } };
      const NODE = 47;
      const NS = 'http://www.w3.org/2000/svg';
      const KEYS = {
        done: 'order_kaleidoscope_lantern_completed',
        pin: 'order_kaleidoscope_lantern_pin',
        ring: 'order_kaleidoscope_lantern_ring',
        north: 'order_kaleidoscope_lantern_north',
        prisms: 'order_kaleidoscope_lantern_prisms',
        answer: 'order_kaleidoscope_lantern_answer',
        key: 'order_kaleidoscope_lantern_key_used',
        howto: 'order_kaleidoscope_lantern_howto',
        cineIntro: 'order_kaleidoscope_lantern_cine_intro',
        cineOutro: 'order_kaleidoscope_lantern_cine_outro',
        gesture: 'order_kaleidoscope_lantern_gesture_seen',      // she has turned the lantern with her own hand, through the eye-piece
        petal: 'order_kaleidoscope_lantern_gesture_petal_seen',  // ... and a prism, by one of its petals
        // the longer room (7-12-2026)
        pinStage: 'order_kaleidoscope_lantern_pin_stage',        // '0'..'3': how far the pin has risen in time with the drum
        notimer: 'order_kaleidoscope_lantern_notimer',           // 'true': she plays the pin without the tick (accessibility)
        weights: 'order_kaleidoscope_lantern_weights',           // JSON: the hooks hung so far, in order ('rope-height')
        terrace: 'order_kaleidoscope_lantern_terrace',           // '0'..'3': crossings of the terrace of 1970 lit to the end
        walk: 'order_kaleidoscope_lantern_walk',                 // JSON {leg, at, broken}: the crossing under way
        misses: 'order_kaleidoscope_lantern_misses'              // JSON counts for the reward: pin, weights, slabs
      };
      const PREV = 'order_hall_of_mirrors_completed';
      const WORD = 'NORTH', SECOND = 'ANSWER';
      const COLORS = ['#ff6b5a', '#ffa94d', '#ffe066', '#8ce99a', '#74c0fc'];
      const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
      const BAND = 3, NOTCHES = 7;
      const START_PRISMS = [0, 5, 1, 6, 4];        // where the whirl leaves them
      const KEY_PRISMS = [3, 4, 3, 2, 3];          // with the Lutenist's Key the train unwinds gently: three stay on the band
      const RING_START = 2;                        // in fifty-six years the drum has drifted round to the east arch
      const RING_AFTER_WHIRL = 5;
      // Act I: rocks a stage needs, the beat of the drum (ms) and how near a tick a rock must fall (ms), stage by stage
      const PIN_NEED = [5, 6, 7], PIN_TICK = [1500, 1300, 1100], PIN_WIN = [330, 290, 250], PIN_PAUSE = 1700;
      // (12-12, gameplay pass) help with the pin comes only after three slips: the Lutenist's Key, and the way without the tick
      // (that one also from the start under reduced motion). The key does not free the pin: it slows the gears and holds the pin
      // two thirds out, and she still plays the last pushes, on a slow tick
      const HELP_AFTER = 3, KEY_NEED = 4, KEY_TICK = 1500, KEY_WIN = 330;
      // Act II: the rigging over the lantern as the page draws it. The big drum (left) lets down three ropes, the small drum (right)
      // two. 25A draws a running block on four of them: the inner rope of the big drum high, its middle rope halfway, its outer rope
      // low, and the outer rope of the small drum low. The Order hung them the big drum first, from the top down.
      const ROPES = ['the outer rope of the big drum', 'the middle rope of the big drum', 'the inner rope of the big drum', 'the inner rope of the small drum', 'the outer rope of the small drum'];
      const HEIGHTS = ['high up', 'halfway down', 'low down'];
      const HANG = ['2-0', '1-1', '0-2', '4-2'];
      // Act III: the terrace of 1970, five slabs wide, row 0 at the north door; 'x' a cracked slab. A beam lights one slab at a time
      const LEGS = [
        { rows: ['x....', '.x..x', 'xx..x', '...x.', '.xx..', '.x.xx'], goal: [5, 0], walkers: 2, smoke: 0, goalName: 'the west stair' },
        { rows: ['...x.', 'x.x.x', 'x.x.x', 'x.xx.', 'x....', '.x.x.', 'x.x..'], goal: [6, 4], walkers: 2, smoke: 1, goalName: 'the east stair' },
        { rows: ['.x...', 'x...x', '.xx.x', 'x.x..', '.x.x.', '.x...', 'x..xx', 'x.x.x'], goal: [7, 1], walkers: 1, smoke: 2, goalName: 'her place at the parapet' }
      ];
      const COLS = 5, START = [0, 2], LOOK_S = 1.6, WALK_S = 2.0;
      // the eight arches of the gallery, clockwise from the north as seen from above; what is carved over each one
      const BAYS = [
        { em: 'lily', mark: '⚜', name: 'the arch of the lily' },
        { em: 'star', mark: '✦', name: 'an arch with a star' },
        { em: 'cross', mark: '✚', name: 'the arch of the cross' },
        { em: 'star', mark: '✦', name: 'an arch with a star' },
        { em: 'stair', mark: '▼', name: 'the stair we came up' },
        { em: 'star', mark: '✦', name: 'an arch with a star' },
        { em: 'star', mark: '✦', name: 'an arch with a star' },
        { em: 'star', mark: '✦', name: 'an arch with a star' }
      ];
      const WRONG_REST = {
        cross: 'The arch of the cross stays dark. The cross marks east.',
        stair: 'That is the stair we came up: south. It stays dark.',
        star: 'An arch with a star stays dark. North is marked with a lily ⚜.'
      };

      const el = {
        close: $('btn-close-lantern'), speaker: $('lantern-speaker'), dispatch: $('lantern-dispatch-text'),
        pinStep: $('lantern-pin-step'), angleStep: $('lantern-angle-step'), terraceStep: $('lantern-terrace-step'), wordStep: $('lantern-word-step'),
        rockL: $('btn-lantern-rock-left'), rockR: $('btn-lantern-rock-right'), lift: $('btn-lantern-lift'), keyBtn: $('btn-lantern-key'),
        pinMeter: $('lantern-pin-meter'), pinStages: $('lantern-pin-stages'), tick: $('lantern-tick'), notimer: $('btn-lantern-notimer'), pinFeedback: $('lantern-pin-feedback'),
        weights: $('lantern-weights'), weightsCount: $('lantern-weights-count'), rigBtn: $('btn-lantern-rig'), weightsFeedback: $('lantern-weights-feedback'),
        plan: $('lantern-plan'), turnL: $('btn-lantern-turn-left'), turnR: $('btn-lantern-turn-right'), lit: $('lantern-lit'),
        rest: $('btn-lantern-rest'), angleFeedback: $('lantern-angle-feedback'),
        tLeft: $('btn-lantern-t-left'), tRight: $('btn-lantern-t-right'), tFar: $('btn-lantern-t-far'), tNear: $('btn-lantern-t-near'), tWalk: $('btn-lantern-t-walk'),
        terraceBtn: $('btn-lantern-terrace'), terraceCount: $('lantern-terrace-count'), terraceFeedback: $('lantern-terrace-feedback'),
        dial: $('lantern-dial'), prisms: $('lantern-prisms'), input: $('lantern-word-input'), speak: $('btn-lantern-speak'),
        twice: $('btn-lantern-twice'), wordFeedback: $('lantern-word-feedback'),
        hint: $('lantern-hint'), victory: $('lantern-victory'), victoryText: $('lantern-victory-text'), victoryTwice: $('btn-lantern-twice-done'),
        answerNote: $('lantern-answer-note'), done: $('btn-lantern-reward'),
        stage: $('lantern3d-stage'), stage3d: $('lantern3d-canvas'), subtitle: $('lantern3d-subtitle'), fade: $('lantern3d-fade'),
        status: $('lantern3d-status'), marks: $('lantern3d-marks'), howto: $('lantern3d-howto'), help: $('btn-lantern-howto')
      };
      // on a phone held upright the gallery fills the screen above the panel and only the Left/Right row shows under it:
      // the drum's pendulum moves into that row, over the beads, so she sees the tick right beside her thumbs
      if (el.tick && el.pinMeter && el.pinMeter.parentNode && window.matchMedia) {
        const tickHome = el.tick.parentNode, tickMq = window.matchMedia('(max-width: 767px)');
        const placeTick = () => {
          const narrow = tickMq.matches, to = narrow ? el.pinMeter.parentNode : tickHome;
          if (el.tick.parentNode !== to) to.insertBefore(el.tick, narrow ? el.pinMeter : to.firstChild);
          el.tick.classList.toggle('is-inrow', narrow);
        };
        placeTick();
        if (tickMq.addEventListener) tickMq.addEventListener('change', placeTick); else if (tickMq.addListener) tickMq.addListener(placeTick);
      }
      // (12-12) on a phone held upright the panel sits under the scene, so in Act I the Left/Right row (with the pendulum) and the
      // lift dock at the foot of the scene: the drum and her thumbs on one screen. Placed again by render() and on a turn of the phone
      const rockRow = el.rockL && el.rockL.closest('.lantern-rock-row');
      const dockMq = window.matchMedia ? window.matchMedia('(max-width: 767px)') : null;
      let dock = null;
      function placeDock() {
        if (!rockRow || !el.stage || !el.lift) return;
        const on = !!(dockMq && dockMq.matches) && !pinOut();
        if (on && !dock) {
          dock = document.createElement('div'); dock.className = 'lantern-dock';
          dock.help = document.createElement('div'); dock.help.className = 'lantern-dock-help';   // the key and the way without the tick, once offered
          dock.home = el.lift.parentNode; dock.after = el.pinFeedback;
        }
        if (on && dock.parentNode !== el.stage) el.stage.appendChild(dock);
        if (on && rockRow.parentNode !== dock) {
          dock.appendChild(dock.help); dock.appendChild(rockRow); dock.appendChild(el.lift);
          [el.keyBtn, el.notimer].forEach((b) => { if (b) dock.help.appendChild(b); });
        }
        if (!on && dock && rockRow.parentNode === dock) {
          [rockRow, el.lift, el.keyBtn, el.notimer].forEach((n) => { if (n) dock.home.insertBefore(n, dock.after); });
          if (dock.parentNode) dock.parentNode.removeChild(dock);
        }
        const helpOn = !!(dock && on && !loose() && [el.keyBtn, el.notimer].some((b) => b && b.style.display !== 'none'));
        if (dock) dock.help.classList.toggle('is-on', helpOn);
        el.stage.classList.toggle('is-dock-help', helpOn);
        if (dock) dock.classList.toggle('is-loose', on && loose());
        el.stage.classList.toggle('is-docked', on);
      }
      if (dockMq) { const re = () => placeDock(); if (dockMq.addEventListener) dockMq.addEventListener('change', re); else if (dockMq.addListener) dockMq.addListener(re); }

      const num = (k) => parseInt(get(k) || '0', 10) || 0;
      const isDone = () => get(KEYS.done) === 'true';
      const pinOut = () => isDone() || get(KEYS.pin) === 'true' || get(KEYS.north) === 'true';   // the north is only ever set with the pin out
      const northSet = () => isDone() || get(KEYS.north) === 'true';
      const answerSeen = () => get(KEYS.answer) === 'seen';
      const mod8 = (n) => ((n % 8) + 8) % 8;
      const keyMode = () => !pinOut() && get(KEYS.key) === 'true';   // the key turned in the gears: the last pushes are left
      const pinStage = () => (pinOut() ? 3 : Math.max(keyMode() ? 2 : 0, Math.min(3, num(KEYS.pinStage))));
      const loose = () => !pinOut() && pinStage() >= 3;
      // an old save with the north set has its counterweights hung: it never met them
      function hung() {
        if (northSet()) return HANG.slice();
        try { const a = JSON.parse(get(KEYS.weights) || '[]'); return Array.isArray(a) ? a.filter((h, i) => h === HANG[i]).slice(0, HANG.length) : []; } catch (e) { return []; }
      }
      const weightsDone = () => northSet() || hung().length >= HANG.length;
      const legsWalked = () => (isDone() ? 3 : Math.max(0, Math.min(3, num(KEYS.terrace))));
      const terraceDone = () => isDone() || (northSet() && legsWalked() >= 3);
      const raysOn = () => isDone() || (northSet() && terraceDone());   // the five rays leave the glass once the old way is walked again
      function missesOf() { try { const m = JSON.parse(get(KEYS.misses) || '{}'); return m && typeof m === 'object' ? m : {}; } catch (e) { return {}; } }
      function addMiss(kind) { const m = missesOf(); m[kind] = (m[kind] || 0) + 1; set(KEYS.misses, JSON.stringify(m)); return m[kind]; }
      const noTimer = () => get(KEYS.notimer) === 'true';
      const pinHelp = () => (missesOf().tick || 0) >= HELP_AFTER;    // three slips of the rhythm (not of the lift): the satchel and the way without the tick
      const tickOptional = () => noTimer() || reduced() || pinHelp();
      function loadPrisms() {
        if (isDone()) return [BAND, BAND, BAND, BAND, BAND];
        try { const p = JSON.parse(get(KEYS.prisms) || 'null'); if (Array.isArray(p) && p.length === 5) return p.map((v) => Math.max(0, Math.min(NOTCHES - 1, v | 0))); } catch (e) {}
        return (get(KEYS.key) === 'true' ? KEY_PRISMS : START_PRISMS).slice();
      }
      let prisms = loadPrisms();
      let ringIdx = northSet() ? 0 : pinOut() ? (parseInt(get(KEYS.ring) || String(RING_AFTER_WHIRL), 10) || 0) : RING_START;
      let ringHome = ringIdx;                      // where the loose ring slides back to while its counterweights lie on the catwalk
      let rocks = 0, lastRock = 0, sel = 0;
      const aligned = () => prisms.every((v) => v === BAND);
      const has = (id) => !!(window.RelicUse && window.RelicUse.has(id));
      // (11-12, clear game) the guide: her last touch, and whether she has turned the ring or a prism yet this visit
      let idleSince = performance.now(), turned = false, prismMoved = false, guideTimer = 0, guideKey = '';

      // ---- Hints (hub/js/hint-ladder.js): one ladder for each part ----
      const H = window.EclipseHints;
      // (11-12, clear game) short hints: 1 a nudge, 2 the method, 3 nearly the answer; Notes keeps the ones unlocked
      const PIN_HINT_TEXTS = [
        'The old drum still ticks. The ring gives only on a tick.',
        'Push one way, then the other, each on its own tick.',
        'Press as the pendulum reaches a side: Left, then Right, then Left. Fill the beads three times, then Lift.'
      ], WEIGHT_HINT_TEXTS = [
        'Your page “The Kaleidoscope Lantern” draws the ropes. Compare them with these.',
        'A weight holds only where the page draws a round block: four, ringed beside the rigging. Same rope, same height.',
        'Big drum: the rope nearest the lantern high, the middle rope halfway, the far rope low. Then the small drum’s far rope, low.'
      ], ANGLE_HINT_TEXTS = [
        'Aurelia turned the glass to the northern angle. Which arch is north?',
        'Old wind-roses mark north with a lily, east with a cross. The stair is south.',
        'Turn the light onto the lily arch, opposite the stair, and let it rest.'
      ], TERRACE_HINT_TEXTS = [
        'Light a slab and wait a moment: the light shows its cracks.',
        'Smoke hides cracks. Wait for it to pass before you trust a stone.',
        'Try each slab beside them: light it, wait for ✓, then Walk. If all ahead are cracked, go sideways or step back.'
      ], WORD_HINT_TEXTS = [
        'Each prism throws one ray. Tilt each one until it sits on the gold band.',
        'No sound helps here. A ray on the band lights its letter faintly.',
        'Use ▲ and ▼ under each prism. Then read the five letters, left to right.'
      ];
      const noHints = { fail() {}, level: () => 0, refresh() {} };
      const pinHints = H ? H.define({
        id: 's27-pin', station: 'Station 27', title: 'the iron pin', group: 'stage',
        anchor: el.pinFeedback, solved: pinOut,
        texts: PIN_HINT_TEXTS
      }) : noHints;
      const weightHints = H ? H.define({
        id: 's27-weights', station: 'Station 27', title: 'the counterweights', group: 'stage',
        anchor: el.weightsFeedback, solved: weightsDone, active: () => pinOut() && !northSet(),
        texts: WEIGHT_HINT_TEXTS
      }) : noHints;
      const angleHints = H ? H.define({
        id: 's27-angle', station: 'Station 27', title: 'the northern angle', group: 'stage',
        anchor: el.angleFeedback, solved: northSet, active: () => pinOut() && weightsDone(),
        texts: ANGLE_HINT_TEXTS
      }) : noHints;
      const terraceHints = H ? H.define({
        id: 's27-terrace', station: 'Station 27', title: 'the terrace in the dark', group: 'stage',
        anchor: el.terraceFeedback, solved: terraceDone, active: () => northSet() && !terraceDone(),
        texts: TERRACE_HINT_TEXTS
      }) : noHints;
      const wordHints = H ? H.define({
        id: 's27-word', station: 'Station 27', title: 'the word of the light', group: 'stage',
        anchor: el.wordFeedback, solved: isDone, active: raysOn,
        texts: WORD_HINT_TEXTS
      }) : noHints;

      // (11-12, clear game) Hermes's words go on the Wire over the scene; the panel's line says what to do now
      function say(text) {
        if (window.ClearUI && window.ClearUI.on(modal)) { talk({ who: 'Hermes', text }); return; }
        if (el.dispatch) el.dispatch.textContent = '"' + text + '"';
      }
      function feedbackTo(node, text, kind, quiet) {
        if (!node) return;
        if (quiet) node.dataset.calmQuiet = '1';   // the scene says it in a subtitle: the panel keeps it, the scene shows it once
        node.textContent = text;
        node.classList.toggle('is-error', kind === 'error');
        node.classList.toggle('is-ok', kind === 'ok');
      }
      // once she has moved on, the notice of a miss over the scene is old news (the panel keeps it): it goes
      function dropMissNotice() {
        const t = el.stage && el.stage.querySelector('.calm-toast.is-on.is-error');
        if (t) t.classList.remove('is-on');
      }
      // ---- Live words from the two of them on the radio (game-radio.js): a key makes a line once a visit ----
      let said = {}, talkTimers = [];
      function talk(entry, key) {
        if (!entry || modal.style.display === 'none') return;
        try {
          if (key && window.EclipseRadio && window.EclipseRadio.beat) window.EclipseRadio.beat(key, entry, { force: true });
          else if (window.GameRadio && window.GameRadio.say) window.GameRadio.say(entry);
        } catch (e) {}
      }
      const once = (k, entry, key) => { if (said[k]) return; said[k] = true; talk(entry, key); };
      const talkLater = (fn, ms) => { talkTimers.push(setTimeout(fn, ms)); };
      const HERMES = (text) => ({ who: 'Hermes', text }), AURELIA = (text) => ({ who: 'Aurelia', text });
      const PIN_STAGE_REACT = [null, HERMES('It rose! Again, Silvia, with the tick.'),
        AURELIA('Two thirds out. Keep with it, little bird.'), HERMES('It is loose! Lift it out, Silvia.')];
      const PIN_MISS_REACT = { 1: HERMES('It sank back. Push on the tick.'), 3: AURELIA('Breathe with the tick. Not before, not after.'), 6: HERMES('Slowly. One tick, one push.') };
      const HANG_REACT = [HERMES('Clunk. It holds!'), AURELIA('Good. The lantern breathes easier.'),
        HERMES('One more, Silvia.'), AURELIA('Level at last! Now the ring stays put.')];
      const WEIGHT_MISS_REACT = { 1: HERMES('It slid off. Not there, or not yet.'), 3: AURELIA('Look at my page: the blocks show where.'),
        5: HERMES('Big drum first, top down. Riggers never change.') };
      const SLAB_MISS_REACT = { 1: HERMES('Cracked! They stepped back just in time.'), 3: AURELIA('Light it first. Then wait, and look.'),
        6: HERMES('Sometimes the way turns aside. Even back.') };
      const LEG_REACT = [
        [AURELIA('Two of ours, carrying the star charts out of the fire.'), HERMES('They reached the west stair. Two charts saved!')],
        [HERMES('Smoke now. Wait for it to pass.'), AURELIA('The last charts. All safe, that night.')],
        [AURELIA('That is me, going out to the parapet.'), null]
      ];
      function statusLine() {
        if (!el.status) return;
        const lit = BAYS[mod8(ringIdx)].name;
        el.status.textContent = isDone() ? '✦ The door is open · Fragment VIII'
          : raysOn() ? 'Northern angle ✓ · terrace ✓ · ' + prisms.filter((v) => v === BAND).length + ' of 5 rays on the band'
          : northSet() ? 'Northern angle ✓ · the terrace, 1970 · ' + legsWalked() + ' of 3 crossings lit'
          : pinOut() ? (weightsDone() ? 'Counterweights ✓ · the light lies on ' + lit : 'The pin is out ✓ · ' + hung().length + ' of 4 counterweights hung')
          : 'The ring is jammed · ' + (loose() ? 'the pin is loose' : 'the pin has risen ' + pinStage() + ' of 3');
      }

      // ---- Part I: the iron pin, rocked in time with the drum ----
      let tickT0 = 0, tickTimer = 0, lastTickN = -99;
      const pinPeriod = () => (keyMode() ? KEY_TICK : PIN_TICK[Math.min(2, pinStage())]);
      const pinNeed = () => (keyMode() ? KEY_NEED : PIN_NEED[Math.min(2, pinStage())]);
      const pinWin = () => (keyMode() ? KEY_WIN : PIN_WIN[Math.min(2, pinStage())]);
      const tickLive = () => modal.style.display !== 'none' && !pinOut() && !loose() && !(cine && cine.active) && !(el.howto && !el.howto.hidden) && !lessonOn() && !noTimer();
      function startTicks(delay) {
        clearTimeout(tickTimer);
        tickT0 = performance.now() + (delay || 0);
        lastTickN = -99;
        tickTimer = setTimeout(tickLoop, Math.max(0, delay || 0));
      }
      function stopTicks() { clearTimeout(tickTimer); tickTimer = 0; }
      function tickLoop() {
        clearTimeout(tickTimer);
        if (modal.style.display === 'none' || pinOut() || loose()) return;
        const now = performance.now(), P = pinPeriod(), n = Math.round((now - tickT0) / P);
        if (tickLive()) {
          cue('tick', { f: n % 2 ? 1250 : 1500, v: 0.07 });
          view.tickT = now; view.tickN = n;
          paintTick();
        }
        tickTimer = setTimeout(tickLoop, Math.max(20, tickT0 + (n + 1) * P - performance.now()));
      }
      // the little pendulum beside the buttons swings from tick to tick
      function paintTick() {
        if (!el.tick) return;
        const on = !pinOut() && !loose() && !noTimer();
        el.tick.classList.toggle('is-off', !on);
        el.tick.style.setProperty('--p', (pinPeriod() / 1000).toFixed(2) + 's');
        if (on && view.tickT) { el.tick.classList.remove('is-beat'); void el.tick.offsetWidth; el.tick.classList.add('is-beat'); el.tick.dataset.side = view.tickN % 2 ? 'r' : 'l'; }
      }
      function rock(dir) {
        if (pinOut() || view.whirlT || lessonOn()) return;
        dir = dir < 0 ? -1 : 1;
        if (loose()) { feedbackTo(el.pinFeedback, 'The pin is loose. Lift it out.', ''); return; }
        const now = performance.now();
        sceneRock(dir);
        if (!noTimer() && now < tickT0 - 120) {
          feedbackTo(el.pinFeedback, 'Wait for the first tick: when the pendulum reaches a side.', '');
          return;
        }
        const P = pinPeriod(), n = Math.round((now - tickT0) / P), off = Math.abs(now - (tickT0 + n * P));
        const why = lastRock === dir ? 'same' : noTimer() ? '' : n === lastTickN ? 'twice' : off > pinWin() ? 'time' : '';
        if (why) { pinMiss(why); return; }
        lastTickN = n; lastRock = dir; rocks++;
        cue('ringGrind', { ring: 1 });
        if (rocks < pinNeed()) {
          feedbackTo(el.pinFeedback, rocks === 1 ? 'It gives! Now the other way.' : 'Good! Again, the other way.', '');
          render();
          return;
        }
        const st = pinStage() + 1;
        set(KEYS.pinStage, String(st));
        rocks = 0; lastRock = 0;
        view.stageT = now;
        cue('click');
        setTimeout(() => cue('bell', { f: 262 + st * 66, v: 0.08, len: 1.6 }), 140);
        if (st >= 3) {
          stopTicks();
          feedbackTo(el.pinFeedback, 'The pin is loose! Lift it out.', 'ok');
        } else {
          feedbackTo(el.pinFeedback, st === 1 ? 'The pin rises! The tick is quicker now.' : 'Two thirds out! Keep with the tick.', 'ok');
          startTicks(PIN_PAUSE);
        }
        talk(PIN_STAGE_REACT[st]);
        render();
      }
      function pinMiss(why) {
        const st = pinStage(), held = keyMode(), sank = !held && st > 0 && st < 3;   // the key holds the pin two thirds out
        rocks = 0; lastRock = 0; lastTickN = -99;
        if (sank) set(KEYS.pinStage, String(st - 1));
        if (!cue('groan') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        const lead = why === 'same' ? 'Same way twice' : why === 'twice' ? 'Twice on one tick' : 'Out of time';
        const fix = why === 'same' ? ' Change sides each push: Left, then Right.' : why === 'twice' ? ' One push per tick.' : ' Press just as the pendulum reaches a side.';
        feedbackTo(el.pinFeedback, lead + (sank ? ': the pin sinks a stage.' : held ? '. The key holds it: start the last pushes again.' : '.') + fix, 'error');
        const n = addMiss('pin'), slips = addMiss('tick');
        if (n % 2 === 0) pinHints.fail();   // her slips climb the ladder at half speed: a rhythm takes a few tries
        if (slips === HELP_AFTER && !held) talk(has('lutenist_key') ? HERMES('These gears fight back. Anything in the satchel for gears?') : AURELIA('Breathe with the tick. Or let it go quiet, if you like.'));
        else if (PIN_MISS_REACT[n]) talk(PIN_MISS_REACT[n]);
        sceneMiss();
        if (sank) startTicks(900);
        render();
      }
      function toggleNoTimer() {
        if (pinOut() || !tickOptional()) return;
        set(KEYS.notimer, noTimer() ? 'false' : 'true');
        rocks = 0; lastRock = 0;
        if (noTimer()) { stopTicks(); feedbackTo(el.pinFeedback, 'No tick: rock one way, then the other.', ''); }
        else { startTicks(600); feedbackTo(el.pinFeedback, 'The tick is back: rock in time.', ''); }
        render();
      }
      function liftPin() {
        if (pinOut() || view.whirlT) return;
        const withKey = get(KEYS.key) === 'true';   // the key stays in the gears: the prisms unwind gently
        if (!loose()) {
          feedbackTo(el.pinFeedback, 'Stuck fast. Raise the pin three stages first: rock on the tick.', 'error');
          const n = addMiss('pin');
          if (n % 2 === 0) pinHints.fail();
          sceneMiss();
          render();
          return;
        }
        stopTicks();
        set(KEYS.pin, 'true');
        set(KEYS.pinStage, '3');
        prisms = (withKey ? KEY_PRISMS : START_PRISMS).slice();
        set(KEYS.prisms, JSON.stringify(prisms));
        cue('click');
        setTimeout(() => cue('ringGrind', { ring: 2 }), 300);
        setTimeout(() => cue('shimmer', { deg: 14 }), 700);
        sceneWhirl();
        ringIdx = ringIdx + 11 + mod8(RING_AFTER_WHIRL - ringIdx - 11);   // one spin and more, to the south-west
        ringHome = ringIdx;
        set(KEYS.ring, String(mod8(ringIdx)));
        feedbackTo(el.pinFeedback, 'The pin is out! The drum spins free.', 'ok', true);
        say(withKey ? 'Out, and your key unwinds the gears gently! But now the lantern hangs crooked.' : 'Aurelia’s pin, from 1970! But now the lantern hangs crooked.');
        talkLater(() => { if (pinOut() && !weightsDone()) talk(AURELIA('Its weights fell. My page shows where they hung.')); }, 4600);
        setTimeout(() => { if (pinOut() && !weightsDone() && modal.style.display !== 'none') rigOpen(); }, reduced() ? 300 : 2900);
        render();
      }
      function askKey() {
        const ru = window.RelicUse;
        if (!ru || pinOut() || keyMode() || ru.isOpen()) return;
        ru.ask({
          ask: 'The pin is wedged in little gears. Anything in the satchel for gears?',
          want: 'lutenist_key',
          wrong: {
            servant_key: 'A door key, Silvia. These are gears.',
            surveyor_compass: 'The needle has other work in this room.',
            servant_spectacles: 'Two jammed pins would be worse!'
          },
          onRight: () => useKey()
        });
      }
      function useKey() {
        if (pinOut() || keyMode() || loose()) return false;
        if (!pinHelp()) {   // from the satchel, before she has tried the drum: not yet
          feedbackTo(el.pinFeedback, 'Not yet. Try the drum first: the ring gives on the tick.', '');
          say('Keep the key for now, Silvia. Try the drum first.');
          return true;
        }
        set(KEYS.key, 'true');
        stopTicks(); rocks = 0; lastRock = 0;
        render();   // the satchel's button goes at once; the gears slow once the satchel has shown the key leave
        const go = () => {
          sceneKey();
          if (num(KEYS.pinStage) < 2) set(KEYS.pinStage, '2');
          rocks = 0; lastRock = 0;
          if (!noTimer()) startTicks(PIN_PAUSE);
          feedbackTo(el.pinFeedback, 'The key turns. The gears slow down: ' + KEY_NEED + ' last pushes, ' + (noTimer() ? 'one way then the other.' : 'on the tick.'), 'ok');
          say('Your key fits the gears! They slow down. Now the last pushes, Silvia.');
          render();
        };
        if (window.RelicUse && window.RelicUse.spend) {
          window.RelicUse.spend('lutenist_key', { tag: 'LEFT IN THE LANTERN', lore: 'The winding key of the automata. It fitted the gear train of the Kaleidoscope Lantern, and it stayed there.' }, go);
        } else go();
        return true;
      }

      // ---- Part II: the counterweights, then the northern angle ----
      let slideT = 0, slideSaid = false;
      function hang(h) {
        if (!pinOut() || weightsDone() || view.whirlT || rig.busy) return false;
        const list = hung();
        if (list.includes(h)) { feedbackTo(el.weightsFeedback, 'A weight hangs there already.', ''); return false; }
        const want = HANG[list.length], drawn = HANG.includes(h);
        rig.busy = true;
        setTimeout(() => { rig.busy = false; render(); }, reduced() ? 150 : h === HANG[list.length] ? 700 : 1250);
        if (h === want) {
          list.push(h);
          set(KEYS.weights, JSON.stringify(list));
          rigAnim(h, 'hang');
          setTimeout(() => { if (!cue('thud') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick(); }, reduced() ? 0 : 420);
          setTimeout(() => cue('groan', { dur: 0.6 }), reduced() ? 0 : 650);
          const k = list.length;
          feedbackTo(el.weightsFeedback, k < HANG.length ? ['One weight hangs! The rope holds.', 'Two weights hang.', 'Three weights hang. One side is still light.'][k - 1]
            : 'All four hang! The lantern is level.', 'ok');
          talk(HANG_REACT[k - 1]);
          if (k >= HANG.length) {
            clearTimeout(slideT);
            ringHome = ringIdx;
            setTimeout(() => cue('archLock', { lock: false }), reduced() ? 0 : 900);
            say('Level! Now, which arch is north, Silvia?');
            setTimeout(() => { if (rig.open) rigClose(); setTimeout(lessonDue, reduced() ? 0 : 400); }, reduced() ? 400 : 2000);
          }
        } else {
          rigAnim(h, 'slip');
          setTimeout(() => { if (!cue('stone') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick(); }, reduced() ? 0 : 700);
          const n = addMiss('weights');
          weightHints.fail();
          setTimeout(() => slipRing(), reduced() ? 0 : 750);
          const rope = h.split('-')[0], ropeHas = HANG.some((x) => x.split('-')[0] === rope);
          feedbackTo(el.weightsFeedback, drawn ? 'A block is drawn there, but not yet. Big drum first, from its highest block down; small drum last.'
            : h === '3-2' ? 'The page draws no block there. On the small drum, the block hangs on the far rope, away from the lantern.'
            : ropeHas ? 'The page draws no block at that height. Compare the height of the ringed block on that rope.'
            : 'The page draws no block on that rope. Tap a rope with a ringed block.', 'error');
          if (WEIGHT_MISS_REACT[n]) talk(WEIGHT_MISS_REACT[n]);
          sceneMiss();
        }
        render();
        return true;
      }
      // a fallen weight shakes the loose ring round one arch, the way the drum likes to drift (clockwise)
      function slipRing() {
        if (!pinOut() || northSet()) return;
        ringIdx += 1; ringHome = ringIdx;
        set(KEYS.ring, String(mod8(ringIdx)));
        cue('brassTurn', { i: mod8(ringIdx) });
        render();
      }
      // until the four weights hang, a turned ring slides back by itself to where it hung
      function slideBack() {
        clearTimeout(slideT);
        if (!pinOut() || northSet() || weightsDone() || ringIdx === ringHome) return;
        if ((E && E.drag) || (view.drag && view.drag.moved)) { slideT = setTimeout(slideBack, 400); return; }
        ringIdx += ringHome > ringIdx ? 1 : -1;
        set(KEYS.ring, String(mod8(ringIdx)));
        if (!snd('prism_turn', { volume: 0.5, rate: 0.6 })) cue('brassTurn', { i: mod8(ringIdx) });
        if (!slideSaid) {
          slideSaid = true;
          feedbackTo(el.angleFeedback, 'The ring slides back. Hang the weights first.', 'error');
          once('slide', HERMES('It slid back by itself. The weights are missing.'));
        }
        render();
        if (ringIdx !== ringHome) slideT = setTimeout(slideBack, 260);
      }
      function turnRing(d) {
        if (!pinOut() || northSet() || view.whirlT) return;
        ringIdx += d < 0 ? -1 : 1;
        if (weightsDone()) turned = true;
        set(KEYS.ring, String(mod8(ringIdx)));
        if (!snd('prism_turn', { volume: 0.7, rate: 0.8, pan: Math.sin(mod8(ringIdx) * Math.PI / 4) * 0.55 })) cue('brassTurn', { i: mod8(ringIdx) });
        if (el.angleFeedback && el.angleFeedback.classList.contains('is-error')) { feedbackTo(el.angleFeedback, '', ''); dropMissNotice(); }
        if (!weightsDone()) { clearTimeout(slideT); slideT = setTimeout(slideBack, 1100); }
        else ringHome = ringIdx;
        render();
      }
      function setRing(k) {
        if (!pinOut() || northSet() || view.whirlT) return;
        let d = mod8(k - ringIdx);
        if (d > 4) d -= 8;
        if (!d) return;
        const step = d > 0 ? 1 : -1;
        for (let n = 0; n < Math.abs(d); n++) setTimeout(() => turnRing(step), n * 140);
      }
      function rest() {
        if (!pinOut() || northSet() || view.whirlT) return;
        if (!weightsDone()) {
          feedbackTo(el.angleFeedback, 'The light will not rest: hang the weights first.', 'error');
          slideBack();
          return;
        }
        const b = BAYS[mod8(ringIdx)];
        if (mod8(ringIdx) === 0) {
          set(KEYS.north, 'true');
          ringIdx = 0;
          set(KEYS.ring, '0');
          prisms = loadPrisms();
          cue('archLock', { lock: true });
          setTimeout(() => cue('bell', { f: 196, v: 0.12, len: 2.4 }), 200);
          feedbackTo(el.angleFeedback, 'The ring locks on the lily door!', 'ok', true);
          sceneNorth();
          say('It caught! The light runs out onto the terrace.');
          talkLater(() => talk(AURELIA('Look into the amber glass. That night is still in it.')), 1600);
          setTimeout(() => { if (northSet() && !terraceDone() && modal.style.display !== 'none') terraceOpen(); }, reduced() ? 400 : 3200);
          render();
          return;
        }
        if (!cue('wrong') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        feedbackTo(el.angleFeedback, WRONG_REST[b.em], 'error');
        angleHints.fail();
        sceneMiss();
        render();
      }

      // ---- Part III: the five prisms and the word (after the terrace) ----
      function turnPrism(i, d) {
        if (!raysOn() || isDone() || i < 0 || i > 4) return;
        const v = Math.max(0, Math.min(NOTCHES - 1, prisms[i] + (d < 0 ? -1 : 1)));
        sel = i; prismMoved = true;
        if (v === prisms[i]) { cue('tick', { f: 900, v: 0.04 }); paintPrisms(); return; }
        const was = aligned();
        prisms[i] = v;
        set(KEYS.prisms, JSON.stringify(prisms));
        // the quartz turns with a whisper of brass, the same for every prism and every notch: no note says when a ray sits true
        if (!snd('prism_turn', { volume: 0.5, rate: 1.06 })) cue('lens');
        if (v === BAND) eyeTrue(i);
        if (!was && aligned()) {
          setTimeout(() => cue('starAlign', { count: 5, all: true }), 300);
          feedbackTo(el.wordFeedback, 'All five on the band: five letters burn! Read them left to right.', 'ok');
          talk(AURELIA('Five letters. Read them to me, little bird.'));
          sceneAligned();
        } else if (el.wordFeedback && el.wordFeedback.classList.contains('is-error')) { feedbackTo(el.wordFeedback, '', ''); dropMissNotice(); }
        render();
      }
      function speak(raw) {
        if (!raysOn() || isDone()) return;
        const w = String(raw == null ? (el.input ? el.input.value : '') : raw).toUpperCase().replace(/[^A-Z]/g, '');
        if (!w) { feedbackTo(el.wordFeedback, 'Type the word the light spells first.', ''); return; }
        if (w === WORD && aligned()) { completeStation(); return; }
        if (!cue('wrong') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        // the dial reads only its own light: a word, even the right one, is nothing to it until the five rays sit on the band
        feedbackTo(el.wordFeedback, !aligned()
          ? 'The dial stays dark: not all five rays sit on the band.'
          : w === SECOND ? 'That word is for eyes that look twice. The door wants the rays’ word.'
          : 'The dial stays dark. Not that word.', 'error');
        if (!aligned() && w === WORD) once('early', HERMES('The dial only takes the word of its own light.'));
        wordHints.fail();
        sceneMiss();
        render();
      }
      // the Servant's Spectacles: the cracked lens shows every light twice
      function askTwice() {
        const ru = window.RelicUse;
        if (!ru || !raysOn() || ru.isOpen()) return;
        ru.ask({
          ask: 'Aurelia says this door has more, for eyes that look twice. Anything that sees twice?',
          want: 'servant_spectacles',
          wrong: {
            spyglass_lens: 'It sees far. I need something that sees twice.',
            surveyor_compass: 'The needle has done its work already.',
            signal_mirror: 'A mirror only throws the light back.'
          },
          onRight: () => lookTwice()
        });
      }
      function lookTwice() {
        if (!raysOn() || modal.style.display === 'none') return false;
        const first = !answerSeen();
        set(KEYS.answer, 'seen');
        cue('shimmer', { deg: 6 });
        setTimeout(() => cue('reveal'), 500);
        view.answerT = performance.now();
        react('wonder');
        say(first ? 'Through the cracked lens, a second word on the lintel: ANSWER. I wrote it down.' : 'Through the lens again: ANSWER, on the lintel.');
        if (!isDone()) feedbackTo(el.wordFeedback, 'A second word on the lintel: ANSWER. The door still wants the rays’ word.', 'ok');
        render();
        return true;
      }

      function completeStation() {
        if (isDone()) return;
        set(KEYS.done, 'true');
        prisms = [BAND, BAND, BAND, BAND, BAND];
        cue('reveal');
        setTimeout(() => { if (!cue('win') && sfx && sfx.playCelestialChime) sfx.playCelestialChime(); }, 400);
        // quiet: the closing film (or, without it, the reward at once) tells it; a notice would sit over the reward
        feedbackTo(el.wordFeedback, 'North! The door to the terrace swings open.', 'ok', true);
        if (window.EclipseGlyphCard && typeof window.EclipseGlyphCard.grant === 'function') { try { window.EclipseGlyphCard.grant('M', 's27'); } catch (e) {} }
        if (window.EclipseNotebook && typeof window.EclipseNotebook.clue === 'function') { try { window.EclipseNotebook.clue('note3'); } catch (e) {} }
        justWon = true;
        justSet = true;
        say('The door is open, Silvia! And a little drawer held Fragment VIII.');
        applyVictory();
        render();
        sceneWin();
        if (typeof window.updatePathTabsUI === 'function') window.updatePathTabsUI();
        if (modal.style.display === 'none') return;
        if (el.done) setTimeout(() => el.done.focus({ preventScroll: true }), 60);
        clearTimeout(rewardTimer);
        if (W && cine && !reduced() && get(KEYS.cineOutro) !== 'seen') {
          set(KEYS.cineOutro, 'seen');
          rewardTimer = setTimeout(() => {
            if (modal.style.display === 'none') return;
            cine.start(closingShots(), () => { view.final = true; showReward(); }, { fade: true });
          }, 1400);
        } else {
          view.final = true;
          rewardTimer = setTimeout(showReward, 900);
        }
      }
      let justSet = false;

      // ---- The reward (hub/js/reward-screen.js) ----
      let justWon = false, rewardTimer = 0;
      const FRAG = {
        id: 'mirror_fragment_8', name: 'Fragment VIII of the Mirror · The Kaleidoscope Lantern', category: 'Mirror Fragment',
        image: 'assets/items/item_mirror_fragment_8.png', origin: 'The Kaleidoscope Lantern · Tower III · Station 27',
        summary: 'A shard of old silvered glass. In it, a lamp-post with two globes, in falling snow.',
        lore: 'It lay in a little drawer in the base of the Kaleidoscope Lantern, which opened when the passage dial took its word. The lantern had held its secret since 1970.'
      };
      const PIN = {
        id: 'aurelia_iron_pin', name: 'Aurelia’s Iron Pin', category: 'Order Relic',
        image: 'assets/items/item_aurelia_iron_pin.png', origin: 'The Kaleidoscope Lantern · Tower III · Station 27',
        summary: 'A hand-forged iron pin with a ring for a head, a little bent, grey with the dust of fifty-six years.',
        lore: 'In 1970 Aurelia dropped it into the gear train of the lantern so that no stranger could turn the glass. Hermes saw it there in 1998 and left it. Silvia freed it.'
      };
      const reward = window.EclipseReward ? window.EclipseReward.create({
        modal, label: 'Your reward for the Kaleidoscope Lantern', className: 'lantern-reward',
        back: () => el.done, onRelic: () => { justWon = false; },
        cue: () => { if (!cue('shimmer', { deg: 27 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime(); },
        onWire: () => leaveForWire()
      }) : null;
      // the dial as it ended: the five letters on the golden band, and the second word if she looked twice
      function rewardDial() {
        const letters = WORD.split('').map((c, i) => '<g class="lantern-rw-letter" style="--t:' + (1.1 + i * 0.18).toFixed(2) + 's"><circle cx="' + (50 + i * 15) + '" cy="44" r="7" fill="' + COLORS[i] + '" opacity="0.3"/>'
          + '<text x="' + (50 + i * 15) + '" y="48" text-anchor="middle" font-size="11" font-family="Cinzel, serif" font-weight="700" fill="' + COLORS[i] + '">' + c + '</text></g>').join('');
        const second = answerSeen() ? SECOND.split('').map((c, i) => '<g class="lantern-rw-letter" style="--t:' + (2.2 + i * 0.12).toFixed(2) + 's"><rect x="' + (36 + i * 15) + '" y="95" width="12" height="13" rx="2" fill="#1a1208" stroke="#8a6a44" stroke-width="0.8"/>'
          + '<text x="' + (42 + i * 15) + '" y="105" text-anchor="middle" font-size="8.5" font-family="Cinzel, serif" fill="#f3e2b8" opacity="0.8">' + c + '</text></g>').join('') : '';
        return '<svg viewBox="0 0 160 ' + (answerSeen() ? 112 : 92) + '" style="width:100%;max-width:340px;display:block;margin:0 auto" role="img" aria-label="The passage dial: the five rays on the golden band spell ' + WORD + (answerSeen() ? '; through the cracked lens, the lintel shows ' + SECOND : '') + '">'
          + '<circle cx="80" cy="44" r="40" fill="#3a2614" stroke="#c99a3b" stroke-width="2"/><circle cx="80" cy="44" r="34" fill="none" stroke="#8a6a44" stroke-width="0.8" stroke-dasharray="2 3"/>'
          + '<rect x="40" y="38" width="80" height="12" rx="3" fill="#f7dc8c" opacity="0.22"/>'
          + '<text x="80" y="12" text-anchor="middle" font-size="9" fill="#f7dc8c">⚜</text>' + letters
          + (answerSeen() ? '<text x="80" y="91" text-anchor="middle" font-size="6.5" fill="#7a5a3a" font-family="Cinzel, serif" letter-spacing="0.8">THROUGH THE CRACKED LENS</text>' + second : '') + '</svg>';
      }
      function showReward() {
        clearTimeout(rewardTimer);
        if (!reward || !isDone() || modal.style.display === 'none') return;
        const m = missesOf();
        const pinF = m.pin || 0, weightsF = m.weights || 0, slabs = m.slabs || 0, arches = num('order_hint_s27-angle_fails'), words = num('order_hint_s27-word_fails');
        const notes = pinHints.level() + weightHints.level() + angleHints.level() + terraceHints.level() + wordHints.level();
        const blocks = [
          { label: 'In the base of the lantern', lines: ['A little drawer slid open in the bronze. In it lay a piece of mirror, and in the glass a lamp-post with two globes, in falling snow.'] },
          { label: 'Aurelia’s iron pin', lines: ['The pin she dropped into the gears in 1970, so that no stranger could turn the glass. A little bent, grey with dust. She put it into Hermes’s hand without a word.'] },
          { label: 'On the terrace, under a stone', lines: ['A folded note, sealed with a circle cut by a line:', '“The last door does not need me. Walk.”'] },
          { label: 'In the Chronicles', lines: ['Aurelia’s third letter is waiting, sealed.'] }
        ];
        if (answerSeen()) blocks.splice(3, 0, { label: 'Through the cracked lens', lines: ['Under the word of the rays, fainter, on the six windows of the lintel: ANSWER.'] });
        // a relic spent here says so (the Lutenist's Key stayed in the gears)
        if (get(KEYS.key) === 'true') blocks.push({ label: 'The satchel gave', lines: ['The Lutenist’s Key slowed the gears for the pin, and it stayed in the lantern.'] });
        reward.show({
          kicker: 'Station 27 · The Kaleidoscope Lantern', title: 'The Door to the Terrace',
          sub: 'Silvia rocked Aurelia’s pin free in time with the drum, hung the counterweights where the page draws them, turned the lantern to the northern angle, lit the way across the terrace of 1970, and read the word of the light.',
          mapLabel: 'The passage dial', map: rewardDial(),
          // each kind of slip is counted on its own, and only when it happened
          stats: (pinF ? [[pinF, 'slip at the pin', 'slips at the pin']] : []).concat(weightsF ? [[weightsF, 'weight that fell', 'weights that fell']] : [], slabs ? [[slabs, 'slab that gave way', 'slabs that gave way']] : [],
            [[arches, 'arch that stayed dark', 'arches that stayed dark'], [words, 'word the dial refused', 'words the dial refused'], [notes, 'note from Aurelia', 'notes from Aurelia']]),
          flawless: pinF === 0 && weightsF === 0 && slabs === 0 && arches === 0 && words === 0 && notes === 0 ? '✦ Not one slip, from the pin to the word ✦' : '',
          relics: [
            { id: 'mirror_fragment_8', img: './assets/items/item_mirror_fragment_8.png', name: 'Fragment VIII', desc: 'Eight ninths of the mirror of Tower III', isNew: justWon },
            { id: 'aurelia_iron_pin', img: './assets/items/item_aurelia_iron_pin.png', name: 'Aurelia’s Iron Pin', desc: 'Kept since 1970 in the teeth of the lantern', isNew: justWon }
          ],
          glyph: 'M',
          blocks,
          next: 'Next · Hermes on the Field Wire', stay: 'Stay on the terrace'
        });
      }
      function leaveForWire() {
        justSet = false;
        closeLanternModal();
        const go = () => {
          if (typeof window.switchMapPath === 'function') window.switchMapPath('stage', true);
          else if (window.StageMirror && typeof window.StageMirror.refresh === 'function') window.StageMirror.refresh();
          const wireTab = document.querySelector('[data-view="view-field-wire"]');
          if (wireTab) wireTab.click();
          if (typeof window.showDesertToast === 'function') window.showDesertToast('✦ Fragment VIII is in the mirror ✦ Hermes waits on the Field Wire.');
        };
        const relic = (o) => (window.SATCHEL_RELICS && window.SATCHEL_RELICS[o.id]) || o;
        if (justWon && typeof window.openItemAcquiredModal === 'function') {
          justWon = false;
          setTimeout(() => window.openItemAcquiredModal(relic(FRAG), () => setTimeout(() => window.openItemAcquiredModal(relic(PIN), go), 200)), 260);
        } else go();
      }
      function applyVictory() {
        if (el.victoryText) {
          el.victoryText.textContent = 'Silvia freed the pin, hung the weights, found the north, lit the terrace of 1970 and read the word of the light. Fragment VIII is hers.';
        }
        if (window.EclipseAureliaLetters && typeof window.EclipseAureliaLetters.render === 'function') { try { window.EclipseAureliaLetters.render(); } catch (e) {} }
      }

      // ---- The panel: the plan of the gallery (part II) and the passage dial (part III) ----
      const mk = (tag, attrs, parent) => {
        const n = document.createElementNS(NS, tag);
        Object.keys(attrs).forEach((k) => n.setAttribute(k, attrs[k]));
        if (parent) parent.appendChild(n);
        return n;
      };
      const planXY = (k, r) => [Math.sin(k * Math.PI / 4) * r, -Math.cos(k * Math.PI / 4) * r];
      let planBeam = null, planBays = [], dialSpots = [], dialLetters = [], dialAnswer = null, prismBtns = [];
      function drawPanel() {
        if (el.plan && !el.plan.childNodes.length) {
          mk('circle', { cx: 0, cy: 0, r: 100, class: 'lp-wall' }, el.plan);
          mk('circle', { cx: 0, cy: 0, r: 86, class: 'lp-floor' }, el.plan);
          mk('circle', { cx: 0, cy: 0, r: 48, class: 'lp-void' }, el.plan);
          mk('rect', { x: -7, y: 14, width: 14, height: 36, class: 'lp-walk' }, el.plan);
          planBeam = mk('path', { d: 'M0 0 L-17 -88 A90 90 0 0 1 17 -88 Z', class: 'lp-beam' }, el.plan);
          BAYS.forEach((b, k) => {
            const g = mk('g', { class: 'lp-bay', role: 'button', tabindex: '-1', 'data-bay': k, 'aria-label': 'Turn the light to ' + b.name }, el.plan);
            const [x, y] = planXY(k, 93), [tx, ty] = planXY(k, 70);
            mk('circle', { cx: x, cy: y, r: 11, class: 'lp-arch' }, g);
            const t = mk('text', { x: tx, y: ty + 6, 'text-anchor': 'middle', class: 'lp-mark' + (b.em === 'stair' ? ' is-stair' : '') }, g);
            t.textContent = b.em === 'stair' ? 'stair' : b.mark;
            g.addEventListener('click', () => setRing(k));
            planBays.push(g);
          });
          mk('circle', { cx: 0, cy: 0, r: 12, class: 'lp-lantern' }, el.plan);
          el.plan.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft') { e.preventDefault(); turnRing(-1); }
            else if (e.key === 'ArrowRight') { e.preventDefault(); turnRing(1); }
            else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); rest(); }
          });
        }
        if (el.dial && !el.dial.childNodes.length) {
          const defs = mk('defs', {}, el.dial);
          const gr = mk('radialGradient', { id: 'lantern-dial-bronze', cx: '0.4', cy: '0.35', r: '0.75' }, defs);
          mk('stop', { offset: '0', 'stop-color': '#8a5a2a' }, gr);
          mk('stop', { offset: '0.7', 'stop-color': '#4a2e16' }, gr);
          mk('stop', { offset: '1', 'stop-color': '#2a180a' }, gr);
          mk('circle', { cx: 0, cy: 0, r: 92, fill: 'url(#lantern-dial-bronze)', stroke: '#c99a3b', 'stroke-width': 3 }, el.dial);
          mk('circle', { cx: 0, cy: 0, r: 84, fill: 'none', stroke: 'rgba(201,154,59,0.5)', 'stroke-width': 1, 'stroke-dasharray': '3 4' }, el.dial);
          const lily = mk('text', { x: 0, y: -66, 'text-anchor': 'middle', class: 'ld-lily' }, el.dial); lily.textContent = '⚜';
          mk('rect', { x: -78, y: -9, width: 156, height: 18, rx: 5, class: 'ld-band' }, el.dial);
          for (let i = 0; i < 5; i++) {
            const x = (i - 2) * 30;
            mk('line', { x1: x, y1: -50, x2: x, y2: 50, class: 'ld-track' }, el.dial);
            for (let j = 0; j < NOTCHES; j++) mk('line', { x1: x - 5, y1: -(j - BAND) * 15, x2: x + 5, y2: -(j - BAND) * 15, class: 'ld-notch' }, el.dial);
            const n = mk('text', { x, y: 68, 'text-anchor': 'middle', class: 'ld-num' }, el.dial); n.textContent = ROMAN[i];
            dialSpots.push(mk('circle', { cx: x, cy: 0, r: 7, fill: COLORS[i], class: 'ld-spot' }, el.dial));
            const l = mk('text', { x, y: 6, 'text-anchor': 'middle', fill: COLORS[i], class: 'ld-letter' }, el.dial); l.textContent = WORD[i];
            dialLetters.push(l);
          }
          dialAnswer = mk('g', { class: 'ld-answer' }, el.dial);
          mk('rect', { x: -84, y: 104, width: 168, height: 24, rx: 4, class: 'ld-lintel' }, dialAnswer);
          SECOND.split('').forEach((c, k) => {
            const x = -62.5 + k * 25;
            mk('rect', { x: x - 9, y: 107, width: 18, height: 18, rx: 2, class: 'ld-window' }, dialAnswer);
            const t = mk('text', { x, y: 121, 'text-anchor': 'middle', class: 'ld-ghost' }, dialAnswer); t.textContent = c;
          });
          // a tap on a track moves its ray one notch toward the tap
          el.dial.addEventListener('pointerdown', (e) => {
            if (!raysOn() || isDone()) return;
            const pt = el.dial.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
            const m = el.dial.getScreenCTM(); if (!m) return;
            const p = pt.matrixTransform(m.inverse());
            const i = Math.round(p.x / 30 + 2);
            if (i < 0 || i > 4 || Math.abs(p.x - (i - 2) * 30) > 14 || Math.abs(p.y) > 62) return;
            const want = -p.y / 15 + BAND;
            if (Math.abs(want - prisms[i]) < 0.5) return;
            turnPrism(i, want > prisms[i] ? 1 : -1);
          });
        }
        if (el.prisms && !el.prisms.childNodes.length) {
          for (let i = 0; i < 5; i++) {
            const col = document.createElement('div');
            col.className = 'lantern-prism';
            col.style.setProperty('--c', COLORS[i]);
            col.innerHTML = '<button type="button" class="chasm3d-btn lantern-pbtn" aria-label="Tilt prism ' + ROMAN[i] + ' up">▲</button><span class="lantern-pname" aria-hidden="true">' + ROMAN[i] + '</span><button type="button" class="chasm3d-btn lantern-pbtn" aria-label="Tilt prism ' + ROMAN[i] + ' down">▼</button>';
            const [up, down] = col.querySelectorAll('button');
            up.addEventListener('click', () => turnPrism(i, 1));
            down.addEventListener('click', () => turnPrism(i, -1));
            el.prisms.appendChild(col);
            prismBtns.push({ col, up, down });
          }
        }
      }
      function paintPlan() {
        if (!planBeam) return;
        const k = mod8(ringIdx);
        planBeam.setAttribute('transform', 'rotate(' + (ringIdx * 45) + ')');   // where the ring is set (the drum in the scene eases to it)
        planBeam.classList.toggle('is-on', pinOut());
        planBays.forEach((g, n) => { g.classList.toggle('is-lit', pinOut() && n === k); g.setAttribute('tabindex', '-1'); });
        if (el.lit) el.lit.textContent = pinOut() ? 'The light lies on ' + BAYS[k].name + (BAYS[k].em === 'stair' ? '' : ' ' + BAYS[k].mark) : 'The ring is jammed';
        if (el.plan) el.plan.setAttribute('aria-valuetext', el.lit ? el.lit.textContent : '');
      }
      function paintPrisms() {
        dialSpots.forEach((s, i) => {
          const on = prisms[i] === BAND;
          s.setAttribute('cy', String(-(prisms[i] - BAND) * 15));
          s.classList.toggle('is-on', on);
          dialLetters[i].classList.toggle('is-on', on && raysOn());
          dialLetters[i].classList.toggle('is-faint', on && raysOn() && !aligned());   // a ray on the band shows its letter faintly; all five, and they burn
        });
        if (el.dial) el.dial.classList.toggle('is-live', raysOn());
        if (dialAnswer) dialAnswer.classList.toggle('is-seen', answerSeen());
        prismBtns.forEach((p, i) => {
          const lock = !raysOn() || isDone();
          p.up.disabled = lock || prisms[i] >= NOTCHES - 1;
          p.down.disabled = lock || prisms[i] <= 0;
          p.col.classList.toggle('is-on', prisms[i] === BAND);
          p.col.classList.toggle('is-sel', i === sel && raysOn() && !isDone());
        });
        if (el.dial) el.dial.setAttribute('aria-label', !raysOn() ? 'The passage dial, dark: no ray falls on it yet.' : 'The passage dial. ' + prisms.map((v, i) => 'Ray ' + ROMAN[i] + (v === BAND ? ' on the band, letter ' + WORD[i] : ' ' + Math.abs(v - BAND) + (v > BAND ? ' above' : ' below') + ' the band')).join('. ') + '.');
      }

      function render() {
        const done = isDone(), out = pinOut(), north = northSet(), rays = raysOn(), wd = weightsDone(), st = pinStage();
        pinHints.refresh(); weightHints.refresh(); angleHints.refresh(); terraceHints.refresh(); wordHints.refresh();
        if (el.angleStep) el.angleStep.classList.toggle('is-locked', !out);
        if (el.wordStep) el.wordStep.classList.toggle('is-locked', !north);
        [el.rockL, el.rockR].forEach((b) => { if (b) b.disabled = out || loose() || !!view.whirlT; });
        // the lift is a plain button until the pin stands loose; only then does it take the bright look of the way on
        if (el.lift) { el.lift.style.display = out ? 'none' : ''; el.lift.classList.toggle('is-ready', loose()); el.lift.classList.toggle('is-way', loose()); }
        if (el.keyBtn) el.keyBtn.style.display = !out && !loose() && !keyMode() && pinHelp() && has('lutenist_key') ? '' : 'none';
        if (el.notimer) {
          el.notimer.style.display = out || loose() || !tickOptional() ? 'none' : '';
          el.notimer.setAttribute('aria-pressed', String(noTimer()));
          el.notimer.textContent = noTimer() ? '🕰 Play with the tick again' : '🕰 Play without the tick';
        }
        placeDock();
        if (el.pinStages) {
          el.pinStages.innerHTML = '';
          for (let k = 0; k < 3; k++) { const b = document.createElement('b'); if (k < st) b.className = 'is-on'; el.pinStages.appendChild(b); }
          el.pinStages.setAttribute('aria-label', out ? 'The pin is out' : 'The pin has risen ' + st + ' of 3 stages');
        }
        if (el.pinMeter) {
          const need = pinNeed();
          el.pinMeter.innerHTML = '';
          if (!out && !loose()) for (let k = 0; k < need; k++) { const b = document.createElement('b'); if (k < rocks) b.className = 'is-on'; el.pinMeter.appendChild(b); }
          el.pinMeter.setAttribute('aria-label', out ? 'The pin is out' : loose() ? 'The pin stands loose' : rocks + ' of ' + need + ' rocks in time');
        }
        if (el.tick) el.tick.classList.toggle('is-off', out || loose() || noTimer());
        if (el.weights) el.weights.style.display = out && !north ? '' : 'none';
        if (el.weightsCount) el.weightsCount.textContent = wd ? '✓ All four weights hang' : hung().length + ' of 4 weights hang';
        if (el.rigBtn) { el.rigBtn.style.display = out && !wd ? '' : 'none'; el.rigBtn.disabled = !!view.whirlT || rig.open; }
        [el.turnL, el.turnR].forEach((b) => { if (b) b.disabled = !out || north || !!view.whirlT; });
        if (el.rest) el.rest.disabled = !out || north || !!view.whirlT || !wd;
        if (el.terraceStep) el.terraceStep.style.display = north && (!rays || (terr.open && terr.finale)) ? '' : 'none';
        if (el.terraceCount) el.terraceCount.textContent = legsWalked() + ' of 3 crossings lit';
        if (el.terraceBtn) el.terraceBtn.disabled = terr.open;
        const night = north && (!rays || (terr.open && terr.finale));   // the dial stays dark while the night of 1970 is in the glass
        const dw = el.dial && el.dial.closest('.lantern-dial-wrap');
        if (dw) dw.style.display = night ? 'none' : '';
        const wr = el.input && el.input.closest('.lantern-word-row');
        if (wr) wr.style.display = night ? 'none' : '';
        if (el.input) el.input.disabled = !rays || done;
        if (el.speak) el.speak.disabled = !rays || done;
        if (el.twice) el.twice.style.display = rays && !done && has('servant_spectacles') ? '' : 'none';
        if (el.victoryTwice) el.victoryTwice.style.display = done && has('servant_spectacles') && !answerSeen() ? '' : 'none';
        if (el.answerNote) el.answerNote.style.display = done && answerSeen() ? '' : 'none';
        if (el.hint) {
          const hint = done || (window.ClearUI && window.ClearUI.on(modal)) ? ''   // a clear game keeps its hints in Notes
            : done ? '' : !out && pinHints.level() >= 2 ? '✦ Aurelia: “The old drum keeps time, little bird. Push with it, never against it.”'
            : out && !wd && weightHints.level() >= 2 ? '✦ Aurelia: “The weights hung where my page draws the little round blocks.”'
            : out && !north && angleHints.level() >= 2 ? '✦ Aurelia: “The sailors put a lily on the north of their roses, and a cross on the east.”'
            : north && !rays && terraceHints.level() >= 2 ? '✦ Aurelia: “Smoke passes. Cracked stone does not. Wait, and look.”'
            : rays && wordHints.level() >= 2 ? '✦ Aurelia: “The light writes from left to right, like you and me.”' : '';
          el.hint.style.display = hint ? '' : 'none';
          el.hint.textContent = hint;
        }
        if (el.victory) el.victory.style.display = done ? '' : 'none';
        if (rig.open) rigPaint();
        if (terr.open) terrText();
        paintPlan();
        paintPrisms();
        statusLine();
        mood();
        eyeSync();
        guideKey = ''; guideTick();
      }
      // ---- (11-12, clear game: clear-ui.js) what to do now: one line in the panel and in Notes, and a coach mark on the real
      //      thing to touch while that is what she has to do, or after a while without a touch ----
      const GOAL = 'Free the lantern, hang its weights, turn its light north, light the terrace, and read the word.';
      function nowLine() {
        if (isDone()) return 'Done! The door to the terrace is open.';
        if (!pinOut()) return loose() ? 'The pin is loose: lift it out.' : keyMode() ? 'The key slows the gears. The last pushes' + (noTimer() ? ': Left, then Right.' : ', on each tick: Left, then Right.')
          : noTimer() ? 'Rock the ring: Left, then Right.' : 'Rock the ring on each tick: Left, then Right. ' + pinStage() + ' of 3.';
        if (!weightsDone()) return 'Hang the weights on the hooks where your page draws round blocks. Big drum first, top down. ' + hung().length + ' of 4.';
        if (!northSet()) return 'Turn the light to the north arch with ⟲ ⟳, then press ✦ Let the light rest here.';
        if (!terraceDone()) {
          if (!terr.open) return 'Look into the amber glass: the terrace of 1970.';
          if (terr.finale) return 'All across! Go back to the lantern.';
          return 'Light a slab beside them, wait for ✓, then ➜ Walk. Crossing ' + (terr.leg + 1) + ' of 3.';
        }
        if (!aligned()) return 'Press ▲ ▼ under each prism until its dot sits on the gold band. ' + prisms.filter((v) => v === BAND).length + ' of 5.';
        return 'Read the five letters left to right, type the word, then press Speak to the dial.';
      }
      const activeHints = () => (!pinOut() ? [pinHints, PIN_HINT_TEXTS] : !weightsDone() ? [weightHints, WEIGHT_HINT_TEXTS] : !northSet() ? [angleHints, ANGLE_HINT_TEXTS]
        : !terraceDone() ? [terraceHints, TERRACE_HINT_TEXTS] : [wordHints, WORD_HINT_TEXTS]);
      function guideTick() {
        const CU = window.ClearUI;
        if (!CU || !CU.on(modal) || modal.style.display === 'none') return;
        const line = nowLine(), [h, t] = activeHints(), lv = Math.max(0, Math.min(3, h.level())), key = line + '|' + lv + '|' + t[0];
        if (key !== guideKey) {
          guideKey = key;
          if (el.dispatch) el.dispatch.textContent = line;
          CU.notes(modal, { goal: GOAL, now: line, hints: t.slice(0, lv) });
        }
        const idle = performance.now() - idleSince > 12000;
        let c = null;
        if (isDone() || (cine && cine.active) || E.open || view.whirlT || lessonOn() || (window.RelicUse && window.RelicUse.isOpen())) c = null;
        else if (!pinOut()) {
          const side = el.stage && el.stage.classList.contains('is-docked') ? 'top' : 'left';   // docked on the scene (a phone): above it
          if (loose()) c = { id: 'lift', text: 'Lift the pin out', side, target: el.lift };
          else if (pinHelp() && idle && [el.keyBtn, el.notimer].some((b) => b && b.style.display !== 'none'))
            c = { id: 'help', text: 'Stuck? Help is here', side, target: () => (dock && dock.parentNode && dock.help.classList.contains('is-on') ? dock.help : el.keyBtn.style.display !== 'none' ? el.keyBtn : el.notimer) };
          else if ((pinStage() === 0 && rocks === 0 && !pinHelp()) || idle) c = { id: 'rock', text: noTimer() ? 'Left, then Right' : 'Press on each tick: Left, then Right', side, target: () => rockRow };
        } else if (!weightsDone()) {
          if (!rig.open) c = { id: 'rig', text: 'Hang the weights', side: 'left', target: el.rigBtn };
          else if (!hung().length || idle) c = { id: 'page', text: 'Your page shows where they hung', side: 'top', target: () => rig.node && rig.node.querySelector('.lantern-ov-page') };
        } else if (!northSet()) {
          if (!turned || idle) c = { id: 'turn', text: 'Turn the light, then let it rest', side: 'left', target: () => el.turnL && el.turnL.closest('.lantern-turn-row') };
        } else if (!terraceDone()) {
          if (!terr.open) c = { id: 'glass', text: 'Look into the amber glass', side: 'left', target: el.terraceBtn };
          else if (terr.finale) c = { id: 'back', text: 'Back to the lantern', side: 'top', target: terr.done };
          else if (!terr.walking) {
            const [br, bc] = terr.beam, [ar, ac] = terr.at;
            const ready = terr.seen[sk(br, bc)] === 'o' && !isBroken(br, bc) && Math.abs(br - ar) + Math.abs(bc - ac) === 1;
            if (ready) c = { id: 'walk', text: 'Sound stone: Walk', side: 'top', target: terr.btns.walk };
            else if ((terr.leg === 0 && ar === START[0] && ac === START[1] && !terr.broken.length) || idle) c = { id: 'pad', text: 'Move the light to a slab beside them', side: 'top', target: () => terr.node && terr.node.querySelector('.lantern-ov-pad') };
          }
        } else if (!aligned()) {
          if (!prismMoved || idle) c = { id: 'prisms', text: 'Tilt each ray onto the gold band', side: 'left', target: el.prisms };
        } else c = { id: 'word', text: 'Type the word, then speak', side: 'left', target: () => el.input && el.input.closest('.lantern-word-row') };
        if (c) CU.coach(modal, c); else if (CU.coachId(modal)) CU.uncoach(modal);
      }
      ['pointerdown', 'keydown'].forEach((ev) => modal.addEventListener(ev, () => { idleSince = performance.now(); }, { passive: true }));
      function mood() {
        const amb = window.EclipseAmbience;
        if (amb && amb.intensity) amb.intensity(isDone() ? 0.6 : raysOn() ? 0.45 : northSet() ? 0.3 : 0.35);
      }

      if (el.rockL) el.rockL.addEventListener('click', () => rock(-1));
      if (el.rockR) el.rockR.addEventListener('click', () => rock(1));
      if (el.lift) el.lift.addEventListener('click', () => liftPin());
      if (el.notimer) el.notimer.addEventListener('click', toggleNoTimer);
      if (el.rigBtn) el.rigBtn.addEventListener('click', () => rigOpen());
      if (el.terraceBtn) el.terraceBtn.addEventListener('click', () => terraceOpen());
      if (el.keyBtn) el.keyBtn.addEventListener('click', askKey);
      if (el.turnL) el.turnL.addEventListener('click', () => turnRing(-1));
      if (el.turnR) el.turnR.addEventListener('click', () => turnRing(1));
      if (el.rest) el.rest.addEventListener('click', rest);
      if (el.speak) el.speak.addEventListener('click', () => speak());
      if (el.input) el.input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); speak(); } });
      if (el.twice) el.twice.addEventListener('click', askTwice);
      if (el.victoryTwice) el.victoryTwice.addEventListener('click', askTwice);
      if (window.RelicUse) {
        const open = () => modal.style.display !== 'none';
        window.RelicUse.register('lutenist_key', () => (open() && !pinOut() ? useKey() : false));
        window.RelicUse.register('servant_spectacles', () => (open() && raysOn() ? lookTwice() : false));
        // for once, north is exactly what we need
        window.RelicUse.register('surveyor_compass', () => {
          if (!open() || !pinOut() || northSet()) return false;
          cue('brassTurn', { i: 0 });
          view.compassT = performance.now();
          say('For once, north is just what we need! The needle points at the lily.');
          feedbackTo(el.angleFeedback, '🧭 The compass points at the arch of the lily.', 'ok');
          return true;
        });
      }

      // ---- The gallery in 3D. North is -z; an arch k stands at the angle k·45° clockwise from the north (seen from above) ----
      const P = window.EclipsePaint, SC = window.EclipseScenery;
      const R = 8, RI = 4.4, WH = 6.2, AWD = 1.9, AHT = 3.3, NW = 2.1, NH = 3.6;
      const DIAL_Y = 2.85, DIAL_R = 0.6, DIAL_Z = -7.86, TRACK_DX = 0.17, TRACK_DY = 0.095;
      const FACE_Y = 2.25, FACE_R = 0.72;
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const ease = (u) => u * u * (3 - 2 * u);
      const dirOf = (a) => [Math.sin(a), -Math.cos(a)];
      const faceYaw = (dx, dz) => Math.atan2(-dx, -dz);
      const trackPos = (i, j) => [(i - 2) * TRACK_DX, DIAL_Y + (j - BAND) * TRACK_DY, DIAL_Z + 0.035];
      let W = null, raf = 0, lastT = 0, cine = null, howtoPage = 0;
      const view = { snapNext: true, phase: '', ringA: RING_START * Math.PI / 4, rockT: 0, rockDir: 0, whirlT: 0, whirlFrom: 0, keyT: 0, northT: 0, alignT: 0,
        winT: 0, final: false, answerT: 0, compassT: 0, wickT: 0, prismD: prisms.slice(), endTimers: [], hover: null, drag: null };

      function canvasTex(w, h, fn) { return P.canvasTex(w, h, fn); }
      function emblemTex(kind) {
        return canvasTex(128, 128, (c, w) => {
          c.clearRect(0, 0, w, w);
          c.fillStyle = '#e8c878'; c.strokeStyle = '#6a4a20'; c.lineWidth = 3;
          c.save(); c.translate(w / 2, w / 2);
          if (kind === 'lily') {
            c.beginPath(); c.moveTo(0, -48); c.bezierCurveTo(16, -30, 14, -6, 0, 10); c.bezierCurveTo(-14, -6, -16, -30, 0, -48); c.fill(); c.stroke();
            [-1, 1].forEach((s) => { c.beginPath(); c.moveTo(s * 4, 6); c.bezierCurveTo(s * 20, -4, s * 42, -6, s * 40, -26); c.bezierCurveTo(s * 52, -4, s * 34, 14, s * 8, 16); c.closePath(); c.fill(); c.stroke(); });
            c.fillRect(-22, 12, 44, 8); c.strokeRect(-22, 12, 44, 8);
            c.beginPath(); c.moveTo(-10, 20); c.lineTo(0, 44); c.lineTo(10, 20); c.closePath(); c.fill(); c.stroke();
          } else if (kind === 'cross') {
            c.fillRect(-9, -42, 18, 84); c.strokeRect(-9, -42, 18, 84); c.fillRect(-36, -10, 72, 18); c.strokeRect(-36, -10, 72, 18);
          } else {
            c.beginPath();
            for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, r = k % 2 ? 14 : (k % 4 ? 30 : 42); c.lineTo(Math.sin(a) * r, -Math.cos(a) * r); }
            c.closePath(); c.fill(); c.stroke();
          }
          c.restore();
        });
      }
      function voidTex(kind) {
        return canvasTex(256, 384, (c, w, h) => {
          const g = c.createLinearGradient(0, 0, 0, h);
          if (kind === 'stair') { g.addColorStop(0, '#0a0706'); g.addColorStop(0.6, '#1a0e08'); g.addColorStop(1, '#5a3418'); }
          else { g.addColorStop(0, '#050407'); g.addColorStop(1, '#100c10'); }
          c.fillStyle = g; c.fillRect(0, 0, w, h);
          if (kind === 'stair') {
            for (let k = 0; k < 9; k++) {
              const y = h * 0.55 + k * 19, a = 0.15 + k * 0.08;
              c.fillStyle = 'rgba(255,170,90,' + a.toFixed(2) + ')'; c.fillRect(w * 0.1 + k * 3, y, w * 0.8 - k * 6, 3);
            }
          } else if (kind === 'loggia') {
            c.fillStyle = 'rgba(70,60,72,0.55)';
            [[0.3, 0.32], [0.7, 0.3]].forEach(([x, y]) => {
              c.beginPath(); c.arc(w * x, h * y, 14, 0, Math.PI * 2); c.fill();
              c.beginPath(); c.moveTo(w * x - 22, h * 0.95); c.quadraticCurveTo(w * x - 18, h * y + 20, w * x, h * y + 14); c.quadraticCurveTo(w * x + 18, h * y + 20, w * x + 22, h * 0.95); c.fill();
            });
          } else {
            c.strokeStyle = 'rgba(120,100,110,0.22)'; c.lineWidth = 6;
            c.beginPath(); c.moveTo(w * 0.2, h); c.lineTo(w * 0.2, h * 0.45); c.arc(w * 0.5, h * 0.45, w * 0.3, Math.PI, 0); c.lineTo(w * 0.8, h); c.stroke();
            c.fillStyle = 'rgba(120,100,110,0.18)';
            for (let k = 0; k < 7; k++) c.fillRect(w * (0.12 + k * 0.12), h * 0.78, 8, h * 0.14);
            c.fillRect(w * 0.08, h * 0.76, w * 0.84, 6);
          }
        });
      }
      function paneTex() {
        return canvasTex(256, 512, (c, w, h) => {
          c.fillStyle = '#140c18'; c.fillRect(0, 0, w, h);
          const cols = ['#ff6b5a', '#ffa94d', '#ffe066', '#8ce99a', '#74c0fc', '#b197fc', '#f783ac'];
          const rand = P.rng ? P.rng(27) : Math.random;
          for (let k = 0; k < 90; k++) {
            const x = rand() * w, y = rand() * h, s = 14 + rand() * 40;
            c.fillStyle = cols[k % cols.length]; c.globalAlpha = 0.35 + rand() * 0.35;
            c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * 0.9, y + s * 0.6); c.lineTo(x - s * 0.9, y + s * 0.6); c.closePath(); c.fill();
          }
          c.globalAlpha = 1; c.strokeStyle = 'rgba(40,24,10,0.9)'; c.lineWidth = 5;
          for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(0, k * h / 4); c.lineTo(w, k * h / 4); c.stroke(); }
          c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, h); c.stroke();
        });
      }
      function dialTex() {
        return canvasTex(512, 512, (c, w) => {
          const g = c.createRadialGradient(w * 0.4, w * 0.35, 10, w / 2, w / 2, w / 2);
          g.addColorStop(0, '#a8743a'); g.addColorStop(0.65, '#5a3818'); g.addColorStop(1, '#2a1708');
          c.fillStyle = g; c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, Math.PI * 2); c.fill();
          c.strokeStyle = '#d9b060'; c.lineWidth = 10; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 6, 0, Math.PI * 2); c.stroke();
          c.lineWidth = 3;
          for (let k = 0; k < 64; k++) { const a = k * Math.PI / 32, r0 = w / 2 - 16, r1 = r0 - (k % 8 ? 10 : 22); c.beginPath(); c.moveTo(w / 2 + Math.sin(a) * r0, w / 2 - Math.cos(a) * r0); c.lineTo(w / 2 + Math.sin(a) * r1, w / 2 - Math.cos(a) * r1); c.stroke(); }
          const px = (x) => (x / (DIAL_R * 2) + 0.5) * w, py = (y) => (0.5 - y / (DIAL_R * 2)) * w;
          c.fillStyle = 'rgba(247,220,140,0.28)'; c.fillRect(px(-0.46), py(0.05), px(0.46) - px(-0.46), py(-0.05) - py(0.05));
          c.strokeStyle = '#f7dc8c'; c.lineWidth = 2; c.strokeRect(px(-0.46), py(0.05), px(0.46) - px(-0.46), py(-0.05) - py(0.05));
          for (let i = 0; i < 5; i++) {
            const x = px((i - 2) * TRACK_DX);
            c.strokeStyle = 'rgba(20,10,4,0.85)'; c.lineWidth = 9; c.beginPath(); c.moveTo(x, py(0.31)); c.lineTo(x, py(-0.31)); c.stroke();
            c.strokeStyle = '#c99a3b'; c.lineWidth = 2;
            for (let j = 0; j < NOTCHES; j++) { const y = py((j - BAND) * TRACK_DY); c.beginPath(); c.moveTo(x - 12, y); c.lineTo(x + 12, y); c.stroke(); }
            c.fillStyle = '#e8c878'; c.font = '600 26px Cinzel, Georgia, serif'; c.textAlign = 'center'; c.fillText(ROMAN[i], x, py(-0.4));
          }
          c.fillStyle = '#f7dc8c'; c.font = '48px Georgia, serif'; c.textAlign = 'center'; c.fillText('⚜', w / 2, py(0.36) + 10);
        });
      }
      function letterTex(ch, color, small) {
        return canvasTex(128, 128, (c, w) => {
          c.clearRect(0, 0, w, w);
          c.fillStyle = color; c.font = '700 ' + (small ? 84 : 100) + 'px Cinzel, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.shadowColor = color; c.shadowBlur = 18; c.fillText(ch, w / 2, w / 2 + 6);
        });
      }
      function noteTex() {
        return canvasTex(256, 192, (c, w, h) => {
          c.fillStyle = '#e9dcbc'; c.fillRect(0, 0, w, h);
          c.strokeStyle = 'rgba(120,90,50,0.35)'; c.lineWidth = 2; c.strokeRect(6, 6, w - 12, h - 12);
          c.fillStyle = '#2a1c10'; c.font = 'italic 600 24px Georgia, serif'; c.textAlign = 'center';
          c.fillText('The last door', w / 2, 58); c.fillText('does not need me.', w / 2, 90); c.fillText('Walk.', w / 2, 122);
          c.strokeStyle = '#7a2a1a'; c.lineWidth = 4; c.beginPath(); c.arc(w - 46, h - 40, 18, 0, Math.PI * 2); c.stroke();
          c.beginPath(); c.moveTo(w - 70, h - 22); c.lineTo(w - 22, h - 58); c.stroke();
        });
      }
      function coffersTex() {
        return canvasTex(512, 512, (c, w, h) => {
          c.fillStyle = '#3a3036'; c.fillRect(0, 0, w, h);
          const nx = 4, ny = 6, cw = w / nx, ch = h / ny;
          for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
            const x = i * cw, y = j * ch, m = 10;
            c.fillStyle = '#4e4248'; c.fillRect(x + m, y + m, cw - 2 * m, ch - 2 * m);
            c.fillStyle = '#2a2228'; c.fillRect(x + m + 10, y + m + 10, cw - 2 * m - 20, ch - 2 * m - 20);
            c.fillStyle = '#1a1418'; c.fillRect(x + m + 18, y + m + 18, cw - 2 * m - 36, ch - 2 * m - 36);
            c.fillStyle = '#8a6a3a'; c.beginPath(); c.arc(x + cw / 2, y + ch / 2, 7, 0, Math.PI * 2); c.fill();
          }
        });
      }
      function gratingTex() {
        return canvasTex(128, 128, (c, w) => {
          c.fillStyle = '#16120f'; c.fillRect(0, 0, w, w);
          c.strokeStyle = '#4a3f36'; c.lineWidth = 5;
          for (let k = 0; k <= 8; k++) { c.beginPath(); c.moveTo(k * 16, 0); c.lineTo(k * 16, w); c.stroke(); c.beginPath(); c.moveTo(0, k * 16); c.lineTo(w, k * 16); c.stroke(); }
        });
      }
      function archShape(w, h, x0, y0) {
        const s = new window.THREE.Shape(), r = w / 2, cx = x0 || 0, by = y0 || 0;
        s.moveTo(cx - r, by); s.lineTo(cx - r, by + h - r); s.absarc(cx, by + h - r, r, Math.PI, 0, true); s.lineTo(cx + r, by); s.lineTo(cx - r, by);
        return s;
      }
      function gearGeo(T, r, n, depth) {
        const s = new T.Shape(), tooth = r * 0.16;
        for (let k = 0; k < n; k++) {
          const a0 = (k / n) * Math.PI * 2, a1 = ((k + 0.25) / n) * Math.PI * 2, a2 = ((k + 0.5) / n) * Math.PI * 2, a3 = ((k + 0.75) / n) * Math.PI * 2;
          const pt = (a, rr) => [Math.cos(a) * rr, Math.sin(a) * rr];
          const p = [pt(a0, r - tooth), pt(a1, r), pt(a2, r), pt(a3, r - tooth)];
          p.forEach((q, i) => { if (k === 0 && i === 0) s.moveTo(q[0], q[1]); else s.lineTo(q[0], q[1]); });
        }
        s.closePath();
        const hole = new T.Path(); hole.absarc(0, 0, r * 0.25, 0, Math.PI * 2, false); s.holes.push(hole);
        const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 4 });
        g.translate(0, 0, -depth / 2); g.rotateX(-Math.PI / 2);
        return g;
      }

      function buildWorld() {
        const T = window.THREE;
        if (!T || !P || !SC || !el.stage3d) return null;
        let renderer;
        try { renderer = new T.WebGLRenderer({ canvas: el.stage3d, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
        const lowPower = (navigator.hardwareConcurrency || 4) <= 4;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.75));
        renderer.outputEncoding = T.sRGBEncoding;
        if (T.ReinhardToneMapping) { renderer.toneMapping = T.ReinhardToneMapping; renderer.toneMappingExposure = 1.08; }
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        const scene = new T.Scene();
        scene.background = new T.Color(0x04050a);
        const fogIn = new T.Color(0x05060c), fogOut = new T.Color(0x0c1630);
        scene.fog = new T.Fog(0x05060c, 20, 95);
        const camera = new T.PerspectiveCamera(46, 16 / 10, 0.05, 700);
        const paint = SC.paint();
        if (SC.env) SC.env(renderer, scene, { mode: 'stage' });
        const glowTex = P.canvasTex(64, 64, (g, w) => {
          const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
          gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
        });
        const glow = (color, op) => new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op == null ? 0 : op, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        const solid = (geo, mat, x, y, z, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; (parent || scene).add(m); return m; };
        const many = (geo, mat, list, parent) => {
          const im = new T.InstancedMesh(geo, mat, list.length), o = new T.Object3D();
          list.forEach((t, i) => { o.position.set(t[0], t[1], t[2]); o.rotation.set(t[4] || 0, t[3] || 0, 0); o.scale.set(1, 1, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
          im.castShadow = true; im.receiveShadow = true; (parent || scene).add(im); return im;
        };
        const at = (a, r, y) => [Math.sin(a) * r, y, -Math.cos(a) * r];

        // ---- Night: moonlight through the oculus, a blue breath from the arches, the warm stair below ----
        scene.add(new T.HemisphereLight(0x4a5a8a, 0x120a08, 0.32));
        const moon = new T.DirectionalLight(0x9aaad8, 0.42);
        moon.position.set(-3, 22, -5); moon.target.position.set(0, 0, 0);
        moon.castShadow = true; moon.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
        Object.assign(moon.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 2, far: 40 });
        moon.shadow.bias = -0.0006;
        scene.add(moon); scene.add(moon.target);
        const stairLight = new T.PointLight(0xff9a50, 0.9, 7, 1.8); stairLight.position.set(0, 1.0, R - 0.8); scene.add(stairLight);

        // ---- Textures and materials ----
        const rep = (t, rx, ry) => {
          const c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(rx, ry);
          if (t.userData && t.userData.__pbr) c.userData = { __pbr: t.userData.__pbr };
          return c;
        };
        const ash27 = SC.tex.ashlar(27, 7, 4, [132, 118, 114]), flags0 = SC.tex.masonry(28, 8, 8);
        const stoneMap = rep(ash27, 10, 1.8), flagMap = rep(flags0.map, 5, 5), flagBump = rep(flags0.bump, 5, 5);
        const marble27 = SC.tex.marble(0xa49488, 0x625652, 27);
        const giltKit = SC.tex.metal('gilt', 27), brassKit = SC.tex.metal('brass', 27), bronzeKit = SC.tex.metal('bronze', 27), ironKit = SC.tex.metal('iron', 27);
        const wallMat = paint({ map: stoneMap, color: 0x766462, roughness: 0.84, side: T.BackSide, envMapIntensity: 0.55 });
        const stoneMat = paint({ map: stoneMap, color: 0x786862, roughness: 0.82, envMapIntensity: 0.55 });
        const trimMat = paint({ map: rep(marble27, 2, 1), color: 0x86746a, roughness: 0.52, envMapIntensity: 0.65 });
        const darkStone = paint({ map: rep(marble27, 1, 1), color: 0x463c42, roughness: 0.62 });
        const brass = paint({ map: brassKit.map, color: 0xb88c38, metalness: 0.86, roughness: 0.28, envMapIntensity: 0.95 }, 0xffd890, 0.22);
        const bronze = paint({ map: bronzeKit.map, color: 0x7c5028, metalness: 0.82, roughness: 0.34, envMapIntensity: 0.9 }, 0xffc880, 0.18);
        const iron = paint({ map: ironKit.map, color: 0x322e30, metalness: 0.8, roughness: 0.44, envMapIntensity: 0.85 });
        const grate = gratingTex(); grate.wrapS = grate.wrapT = T.RepeatWrapping;
        const voidMat = (kind) => new T.MeshBasicMaterial({ map: voidTex(kind), polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, fog: true });

        // ---- The gallery floor, its edge over the void, and eight brass lines toward the arches ----
        const floor = new T.Mesh(new T.RingGeometry(RI, R, 96, 1), paint({ map: flagMap, bumpMap: flagBump, bumpScale: 0.35, color: 0x726660, roughness: 0.68, side: T.DoubleSide }));
        floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
        const lip = new T.Mesh(new T.CylinderGeometry(RI, RI, 0.45, 96, 1, true), paint({ color: 0x5a4e4a, side: T.DoubleSide }));
        lip.position.y = -0.22; scene.add(lip);
        for (let k = 0; k < 8; k++) {
          const a = k * Math.PI / 4, mid = (RI + R) / 2, p = at(a, mid, 0.004);
          const strip = solid(new T.BoxGeometry(0.035, 0.006, R - RI - 0.6), brass, p[0], p[1], p[2]); strip.rotation.y = -a; strip.castShadow = false;
        }
        // the balustrade round the void: turned Renaissance stone balusters, open where the catwalk leaves for the lantern
        const balG = new T.LatheGeometry([[0.001, -0.39], [0.068, -0.39], [0.064, -0.33], [0.036, -0.24], [0.072, -0.06], [0.056, 0.14], [0.032, 0.28], [0.062, 0.39], [0.001, 0.39]].map((q) => new T.Vector2(q[0], q[1])), 12);
        const railList = [], balList = [], NB = 104;
        for (let k = 0; k < NB; k++) {
          const a = (k / NB) * Math.PI * 2;
          if (Math.abs(a - Math.PI) < 0.17) continue;
          const p = at(a, RI + 0.12, 0.42); balList.push([p[0], p[1], p[2]]);
          const q = at(a + Math.PI / NB, RI + 0.12, 0.86);
          if (Math.abs(a + Math.PI / NB - Math.PI) > 0.17) railList.push([q[0], q[1], q[2], -(a + Math.PI / NB)]);
        }
        many(balG, stoneMat, balList);
        many(new T.BoxGeometry(0.3, 0.08, 0.16), trimMat, railList);

        // ---- The void: the fly loft falls thirty paces to the bare stage, with its ghost light ----
        const pit = new T.Mesh(new T.CylinderGeometry(RI, RI, 22, 64, 1, true), paint({ map: stoneMap, color: 0x2a2428, side: T.BackSide }));
        pit.position.y = -11.4; scene.add(pit);
        const boards = new T.Mesh(new T.CircleGeometry(RI, 48), paint({ map: SC.tex.wood(0x3a2418, 27), color: 0x4a3020 }));
        boards.rotation.x = -Math.PI / 2; boards.position.y = -22.3; scene.add(boards);
        const ghost = glow(0xffd8a0, 0.9); ghost.scale.set(1.2, 1.2, 1); ghost.position.set(0.8, -21.0, 1.2); scene.add(ghost);
        solid(new T.CylinderGeometry(0.03, 0.03, 1.3, 6), iron, 0.8, -21.65, 1.2);
        const ghostLight = new T.PointLight(0xffc890, 1.2, 14, 1.6); ghostLight.position.set(0.8, -20.8, 1.2); scene.add(ghostLight);

        // ---- The drum wall: eight bays, open to the north for the door to the terrace ----
        const gap = (NW / 2 + 0.15) / R;
        const wall = new T.Mesh(new T.CylinderGeometry(R, R, WH, 96, 1, true, Math.PI + gap, Math.PI * 2 - gap * 2), wallMat);
        wall.position.y = WH / 2; wall.receiveShadow = true; scene.add(wall);
        const northZ = -R * Math.cos(gap), nHalf = R * Math.sin(gap);
        const npiece = new T.Shape();
        npiece.moveTo(-nHalf, 0); npiece.lineTo(-0.95, 0); npiece.lineTo(-0.95, 2.05); npiece.lineTo(0.95, 2.05); npiece.lineTo(0.95, 0); npiece.lineTo(nHalf, 0); npiece.lineTo(nHalf, WH); npiece.lineTo(-nHalf, WH); npiece.lineTo(-nHalf, 0);
        const nGeo = new T.ShapeGeometry(npiece);
        const nuv = nGeo.attributes.position, nuvA = new Float32Array(nuv.count * 2);
        for (let i = 0; i < nuv.count; i++) { nuvA[i * 2] = nuv.getX(i) * 0.55; nuvA[i * 2 + 1] = nuv.getY(i) * 0.3; }
        nGeo.setAttribute('uv', new T.BufferAttribute(nuvA, 2));
        const nstone = rep(ash27, 1, 1);
        solid(nGeo, paint({ map: nstone, color: 0x6a5a58, side: T.DoubleSide }), 0, 0, northZ).castShadow = false;

        // the arches: a molded frame, a dark recess, a keystone with its carving; a little loggia above each
        const frameGeo = (w, h) => {
          const s = archShape(w + 0.34, h + 0.17); s.holes.push(archShape(w, h));
          return new T.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: false, curveSegments: 20 });
        };
        const frameA = frameGeo(AWD, AHT), frameN = frameGeo(NW, NH);
        const voidA = new T.ShapeGeometry(archShape(AWD, AHT), 20), loggiaG = new T.ShapeGeometry(archShape(1.2, 1.3), 16), loggiaF = frameGeo(1.2, 1.3);
        const fitUV = (g, w, h) => { const p = g.attributes.position, a = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { a[i * 2] = p.getX(i) / w + 0.5; a[i * 2 + 1] = p.getY(i) / h; } g.setAttribute('uv', new T.BufferAttribute(a, 2)); };
        fitUV(voidA, AWD, AHT); fitUV(loggiaG, 1.2, 1.3);
        const mats = { arch: voidMat('arch'), stair: voidMat('stair'), loggia: voidMat('loggia') };
        const emblems = { lily: emblemTex('lily'), cross: emblemTex('cross'), star: emblemTex('star') };
        const bays = BAYS.map((b, k) => {
          const a = k * Math.PI / 4, g = new T.Group();
          const rr = k === 0 ? -northZ : R - 0.08;
          g.position.set(Math.sin(a) * rr, 0, -Math.cos(a) * rr); g.rotation.y = -a; scene.add(g);
          const h = k === 0 ? NH : AHT;
          solid(k === 0 ? frameN : frameA, trimMat, 0, 0, 0.0, g).castShadow = false;
          let recess = null;
          if (k !== 0) { recess = new T.Mesh(voidA, b.em === 'stair' ? mats.stair : mats.arch); recess.position.z = 0.02; g.add(recess); }
          const key = solid(new T.BoxGeometry(0.36, 0.46, 0.18), stoneMat, 0, h + 0.12, 0.08, g);
          let emb = null;
          if (b.em !== 'stair') {
            emb = new T.Mesh(new T.PlaneGeometry(0.32, 0.32), new T.MeshStandardMaterial({ map: emblems[b.em], transparent: true, roughness: 0.4, metalness: 0.6, emissive: 0xffd890, emissiveMap: emblems[b.em], emissiveIntensity: 0.05 }));
            emb.position.set(0, h + 0.13, 0.18); g.add(emb);
          }
          // the loggia above
          const lg = new T.Mesh(loggiaG, mats.loggia); lg.position.set(0, 4.25, 0.02); g.add(lg);
          solid(loggiaF, trimMat, 0, 4.25, 0, g).castShadow = false;
          solid(new T.BoxGeometry(1.6, 0.1, 0.5), trimMat, 0, 4.22, 0.25, g);
          const lb = [];
          for (let n = 0; n < 7; n++) lb.push([-0.6 + n * 0.2, 4.45, 0.42]);
          many(new T.CylinderGeometry(0.03, 0.04, 0.36, 6), stoneMat, lb, g);
          solid(new T.BoxGeometry(1.5, 0.06, 0.1), trimMat, 0, 4.66, 0.42, g);
          return { g, key, emb, recess, a, glowK: 0 };
        });
        // pilasters between the bays, with bases and capitals
        const pil = [], cap = [];
        for (let k = 0; k < 8; k++) {
          const a = k * Math.PI / 4 + Math.PI / 8, p = at(a, R - 0.14, WH / 2), q = at(a, R - 0.2, 0);
          pil.push([p[0], p[1], p[2], -a]); cap.push([q[0], 0.15, q[2], -a]); cap.push([q[0], WH - 0.2, q[2], -a]);
        }
        many(new T.BoxGeometry(0.5, WH, 0.26), stoneMat, pil);
        many(new T.BoxGeometry(0.7, 0.3, 0.4), trimMat, cap);
        // the cornice
        const cornice = new T.Mesh(new T.CylinderGeometry(R - 0.25, R - 0.25, 0.4, 96, 1, true), paint({ color: 0x8a7868, side: T.DoubleSide }));
        cornice.position.y = WH + 0.05; scene.add(cornice);
        const ledge = new T.Mesh(new T.RingGeometry(R - 0.5, R, 96, 1), paint({ color: 0x6a5a52, side: T.DoubleSide }));
        ledge.rotation.x = -Math.PI / 2; ledge.position.y = WH + 0.25; scene.add(ledge);

        // ---- The coffered dome, its ribs, and the oculus open to the night ----
        const coff = coffersTex(); coff.wrapS = coff.wrapT = T.RepeatWrapping; coff.repeat.set(4, 1);
        const DR = R - 0.15, DY = WH + 0.3, DK = 0.82, OC = 0.17;
        const dome = new T.Mesh(new T.SphereGeometry(DR, 64, 24, 0, Math.PI * 2, OC, Math.PI / 2 - OC), paint({ map: coff, color: 0x9a8a88, side: T.BackSide }));
        dome.scale.y = DK; dome.position.y = DY; dome.receiveShadow = true; scene.add(dome);
        const ribPts = [];
        for (let n = 0; n <= 24; n++) { const e = (n / 24) * (Math.PI / 2 - OC); ribPts.push(new T.Vector3((DR - 0.12) * Math.cos(e), DY + DK * (DR - 0.12) * Math.sin(e), 0)); }
        const ribGeo = new T.TubeGeometry(new T.CatmullRomCurve3(ribPts), 32, 0.08, 5, false);
        for (let k = 0; k < 16; k++) { const rib = new T.Mesh(ribGeo, trimMat); rib.rotation.y = k * Math.PI / 8; scene.add(rib); }
        const topY = DY + DK * DR * Math.cos(OC), ocR = DR * Math.sin(OC);
        const oculus = new T.Mesh(new T.TorusGeometry(ocR, 0.12, 8, 40), brass); oculus.rotation.x = Math.PI / 2; oculus.position.y = topY; scene.add(oculus);
        const cupola = new T.Mesh(new T.CylinderGeometry(ocR, ocR, 1.2, 32, 1, true), paint({ color: 0x4a3e40, side: T.DoubleSide })); cupola.position.y = topY + 0.6; scene.add(cupola);
        const shaftTex = P.canvasTex(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(170,190,255,0.5)'); g.addColorStop(1, 'rgba(170,190,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
        const shaft = new T.Mesh(new T.CylinderGeometry(ocR * 0.95, ocR * 1.9, topY - 0.2, 32, 1, true), new T.MeshBasicMaterial({ map: shaftTex, transparent: true, opacity: 0.18, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false }));
        shaft.position.set(-0.25, topY / 2 + 0.1, -0.35); shaft.rotation.z = 0.03; scene.add(shaft);
        // the patches of coloured light the glass throws on the dome
        const patches = [];
        const pcol = [0xff6b5a, 0xffa94d, 0xffe066, 0x8ce99a, 0x74c0fc, 0xb197fc, 0xf783ac];
        for (let n = 0; n < (lowPower ? 10 : 16); n++) {
          const s = glow(pcol[n % pcol.length], 0.0); s.scale.set(1.4, 1.0, 1); scene.add(s);
          patches.push({ s, a: n * 2.4, e: 0.25 + (n % 4) * 0.22 });
        }

        // ---- The beam across the dome: a chain for the lantern, two pulleys and their counterweights ----
        const BY = 9.2;
        const beam = solid(new T.BoxGeometry(14.6, 0.34, 0.3), paint({ map: SC.tex.wood(0x4a3020, 29), color: 0x6a4a30 }), 0, BY, 0);
        beam.castShadow = false;
        const hungW = [], fallenW = [];
        const chainLinks = [], chainTop = BY - 0.2, chainBot = 3.82, NL = Math.round((chainTop - chainBot) / 0.1);
        for (let n = 0; n < NL; n++) chainLinks.push([0, chainBot + n * 0.1 + 0.05, 0, (n % 2) * Math.PI / 2]);
        many(new T.TorusGeometry(0.04, 0.011, 6, 12), iron, chainLinks.map((c) => [c[0], c[1], c[2], c[3], 0]));
        [-1, 1].forEach((sd) => {
          const px = sd * 1.35;
          const wheel = solid(new T.TorusGeometry(0.22, 0.04, 8, 24), bronze, px, BY - 0.42, 0); wheel.rotation.y = Math.PI / 2;
          solid(new T.BoxGeometry(0.06, 0.5, 0.06), iron, px, BY - 0.2, 0);
          const rope = (a, b) => { const d = new T.Vector3().subVectors(b, a), m = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, d.length(), 5), paint({ color: 0x8a7050 })); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()); scene.add(m); return m; };
          rope(new T.Vector3(sd * 0.32, 3.5, 0), new T.Vector3(px - sd * 0.2, BY - 0.5, 0));
          rope(new T.Vector3(px + sd * 0.22, BY - 0.42, 0), new T.Vector3(px + sd * 0.22, 5.1, 0));
          hungW.push(solid(new T.CylinderGeometry(0.17, 0.17, 0.62, 14), iron, px + sd * 0.22, 4.76, 0));
          hungW.push(solid(new T.TorusGeometry(0.06, 0.015, 6, 12), iron, px + sd * 0.22, 5.12, 0));
          // ... and the same weight fallen on the iron platform, on its side, until she hangs it again
          const fw = solid(new T.CylinderGeometry(0.17, 0.17, 0.62, 14), iron, sd * 1.05, 0.17, -0.55 + sd * 0.25);
          fw.rotation.z = Math.PI / 2; fw.rotation.y = sd * 0.5; fallenW.push(fw);
        });

        // ---- The iron platform round the lantern, and the catwalk from the south gallery ----
        const gr2 = grate.clone(); gr2.needsUpdate = true; gr2.repeat.set(3, 3);
        const gr3 = grate.clone(); gr3.needsUpdate = true; gr3.repeat.set(2, 6);
        solid(new T.CylinderGeometry(1.7, 1.7, 0.08, 32), [paint({ color: 0x2a2420 }), paint({ map: gr2, color: 0xffffff }), paint({ color: 0x2a2420 })], 0, -0.04, 0).castShadow = false;
        solid(new T.BoxGeometry(1.1, 0.08, RI - 1.5 + 0.4), [paint({ color: 0x2a2420 }), paint({ color: 0x2a2420 }), paint({ map: gr3, color: 0xffffff }), paint({ color: 0x2a2420 }), paint({ color: 0x2a2420 }), paint({ color: 0x2a2420 })], 0, -0.04, (RI + 1.5) / 2 + 0.1).castShadow = false;
        const posts = [];
        [-0.55, 0.55].forEach((x) => { for (let z = 1.75; z <= RI + 0.1; z += 0.55) posts.push([x, 0.48, z]); });
        for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2; if (Math.abs(a - Math.PI) < 0.5) continue; const p = at(a, 1.66, 0.48); posts.push(p); }
        many(new T.CylinderGeometry(0.022, 0.022, 0.96, 6), iron, posts);
        [-0.55, 0.55].forEach((x) => solid(new T.BoxGeometry(0.04, 0.04, RI - 1.6), iron, x, 0.96, (RI + 1.7) / 2).castShadow = false);
        const ringRail = new T.Mesh(new T.TorusGeometry(1.66, 0.02, 6, 64, Math.PI * 2 - 1.0), iron);
        ringRail.rotation.x = -Math.PI / 2; ringRail.rotation.z = Math.PI / 2 + 0.5 - Math.PI; ringRail.position.y = 0.96; scene.add(ringRail);
        [0, 2.1, 4.2].forEach((a) => { const top = at(a + 0.5, 1.4, -0.1), bot = at(a + 0.5, RI - 0.05, -3.4); const d = new T.Vector3(bot[0] - top[0], bot[1] - top[1], bot[2] - top[2]); const m = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, d.length(), 6), iron); m.position.set((top[0] + bot[0]) / 2, (top[1] + bot[1]) / 2, (top[2] + bot[2]) / 2); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); scene.add(m); });

        // ---- The lantern: a bronze base with a drawer, the toothed brass ring, eight sides of glass, a crown on the chain ----
        const lantern = new T.Group(); scene.add(lantern);
        const base = solid(new T.CylinderGeometry(0.62, 0.5, 0.36, 8), bronze, 0, 1.12, 0, lantern); base.rotation.y = Math.PI / 8;
        solid(new T.CylinderGeometry(0.2, 0.12, 0.3, 8), bronze, 0, 0.82, 0, lantern);
        solid(new T.SphereGeometry(0.07, 10, 8), brass, 0, 0.64, 0, lantern);
        // the drawer is on the east face, clear of the gear train on Hermes's side (the film must see it open)
        const drawer = new T.Group(); drawer.position.set(0.5, 1.1, 0); drawer.rotation.y = Math.PI / 2; lantern.add(drawer);
        solid(new T.BoxGeometry(0.34, 0.16, 0.12), brass, 0, 0, 0, drawer);
        solid(new T.SphereGeometry(0.025, 8, 6), iron, 0, 0, 0.07, drawer);
        let shard = null;
        const D = window.STAGE_MIRROR;
        if (D && D.shards && D.shards[7]) {
          const pts = D.shards[7].points, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
          const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, sc = 0.3 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
          const shape = new T.Shape(pts.map((p) => new T.Vector2((p[0] - cx) * sc, -(p[1] - cy) * sc)));
          const shardTex = P.canvasTex(256, 256, (c, w) => {
            const gr = c.createLinearGradient(0, 0, w, w); gr.addColorStop(0, '#1c2a40'); gr.addColorStop(1, '#0c1220');
            c.fillStyle = gr; c.fillRect(0, 0, w, w);
            c.fillStyle = 'rgba(255,255,255,0.7)'; for (let k = 0; k < 40; k++) c.fillRect((k * 53) % w, (k * 97) % w, 3, 3);
            c.strokeStyle = '#f6e3b0'; c.lineWidth = 6;
            c.beginPath(); c.moveTo(w / 2, w * 0.92); c.lineTo(w / 2, w * 0.34); c.moveTo(w * 0.3, w * 0.34); c.lineTo(w * 0.7, w * 0.34); c.stroke();
            [0.3, 0.7].forEach((x) => { c.fillStyle = '#fff1c4'; c.beginPath(); c.arc(w * x, w * 0.26, w * 0.07, 0, Math.PI * 2); c.fill(); });
          });
          const geo = new T.ShapeGeometry(shape);
          const pos = geo.attributes.position, uv = new Float32Array(pos.count * 2);
          for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i) / 0.3 + 0.5; uv[i * 2 + 1] = pos.getY(i) / 0.3 + 0.5; }
          geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
          shard = new T.Mesh(geo, new T.MeshStandardMaterial({ map: shardTex, roughness: 0.1, metalness: 0.3, emissive: 0xffffff, emissiveMap: shardTex, emissiveIntensity: 0.45, side: T.DoubleSide }));
          shard.position.set(0.5, 1.1, 0); shard.visible = false; lantern.add(shard);
          // its silvered edge, a hair wider than the glass: it reads as a piece of mirror, not a scrap of night
          const rim = new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0xe4e2ea, roughness: 0.2, metalness: 0.85, emissive: 0x5a5a66, side: T.DoubleSide }));
          rim.scale.set(1.08, 1.08, 1); rim.position.z = -0.004; shard.add(rim);
        }
        const shardGlow = glow(0xf7dc8c); shardGlow.scale.set(0.7, 0.7, 1); lantern.add(shardGlow);
        // the glint of the fragment: a four-pointed star of light on the corner of its glass
        const starTex = P.canvasTex(128, 128, (g, w) => {
          const c = w / 2, gr = g.createRadialGradient(c, c, 0, c, c, c * 0.34);
          gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
          [[1, 0.06], [0.62, 0.04]].forEach(([len, wid], n) => {
            g.save(); g.translate(c, c); g.rotate(n * Math.PI / 4);
            for (let k = 0; k < 4; k++) {
              g.rotate(Math.PI / 2);
              const sp = g.createLinearGradient(0, 0, c * len, 0); sp.addColorStop(0, 'rgba(255,255,255,1)'); sp.addColorStop(1, 'rgba(255,255,255,0)');
              g.fillStyle = sp; g.beginPath(); g.moveTo(0, -c * wid); g.lineTo(c * len, 0); g.lineTo(0, c * wid); g.closePath(); g.fill();
            }
            g.restore();
          });
        });
        const shardStar = new T.Sprite(new T.SpriteMaterial({ map: starTex, color: 0xfff4d8, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, toneMapped: false }));
        shardStar.renderOrder = 5; lantern.add(shardStar);
        // the drum turns with the ring: the ring, the glass, the ribs and the five prisms on the amber face
        const drum = new T.Group(); lantern.add(drum);
        const RING_Y = 1.36, RING_R = 0.84;
        const ringBody = solid(new T.CylinderGeometry(RING_R, RING_R, 0.1, 64, 1, true), brass, 0, RING_Y, 0, drum); ringBody.material = brass;
        const ringTop = new T.Mesh(new T.RingGeometry(0.6, RING_R, 64), paint({ map: giltKit.map, color: 0xc29242, metalness: 0.85, roughness: 0.28, side: T.DoubleSide, envMapIntensity: 0.95 }, 0xffd890, 0.22));
        ringTop.rotation.x = -Math.PI / 2; ringTop.position.y = RING_Y + 0.05; drum.add(ringTop);
        const teeth = [];
        for (let k = 0; k < 72; k++) { const a = k * Math.PI / 36; teeth.push([Math.sin(a) * (RING_R + 0.025), RING_Y, -Math.cos(a) * (RING_R + 0.025), -a]); }
        many(new T.BoxGeometry(0.03, 0.08, 0.05), brass, teeth, drum);
        [0, 1, 2, 3].forEach((k) => { const a = k * Math.PI / 2 + Math.PI / 4; solid(new T.SphereGeometry(0.045, 10, 8), brass, Math.sin(a) * (RING_R + 0.07), RING_Y, -Math.cos(a) * (RING_R + 0.07), drum); });
        const notch = solid(new T.BoxGeometry(0.06, 0.03, 0.12), paint({ color: 0xffe9a8, emissive: 0x8a6a20 }), 0, RING_Y + 0.07, -RING_R + 0.05, drum); notch.castShadow = false;
        const paneT = paneTex();
        const paneMat = new T.MeshStandardMaterial({ map: paneT, emissive: 0xffffff, emissiveMap: paneT, emissiveIntensity: 0.42, transparent: true, opacity: 0.86, roughness: 0.15, metalness: 0.1, side: T.DoubleSide, depthWrite: false });
        const amberMat = new T.MeshStandardMaterial({ color: 0xffb040, emissive: 0xff9a20, emissiveIntensity: 0.9, transparent: true, opacity: 0.85, roughness: 0.1, side: T.DoubleSide, depthWrite: false });
        const apo = 0.66 * Math.cos(Math.PI / 8), pw = 2 * 0.66 * Math.sin(Math.PI / 8), panes = [];
        for (let k = 0; k < 8; k++) {
          const a = k * Math.PI / 4, pane = new T.Mesh(new T.PlaneGeometry(pw * 0.92, 1.6), k === 0 ? amberMat : paneMat);
          pane.position.set(Math.sin(a) * apo, 2.25, -Math.cos(a) * apo); pane.rotation.y = Math.PI - a; drum.add(pane); panes.push(pane);
        }
        const ribs = [];
        for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; ribs.push([Math.sin(a) * 0.66, 2.25, -Math.cos(a) * 0.66, -a]); }
        many(new T.BoxGeometry(0.05, 1.72, 0.05), brass, ribs, drum);
        [1.42, 3.08].forEach((y) => { const f = solid(new T.CylinderGeometry(0.7, 0.7, 0.07, 8), brass, 0, y, 0, drum); f.rotation.y = Math.PI / 8; });
        const face = new T.Group(); face.position.set(0, FACE_Y, -FACE_R); face.rotation.y = Math.PI; drum.add(face);
        const quartz = new T.MeshPhysicalMaterial({ color: 0xd0dcff, emissive: 0xffe8c0, emissiveIntensity: 0.08, transparent: true, opacity: 0.78, roughness: 0.05, metalness: 0.1, clearcoat: 1.0, clearcoatRoughness: 0.04, reflectivity: 1.0, envMapIntensity: 1.2 });
        const prismMeshes = [];
        for (let i = 0; i < 5; i++) {
          const piv = new T.Group(); piv.position.set((2 - i) * 0.1, 0, 0.04); face.add(piv);
          solid(new T.BoxGeometry(0.014, 0.04, 0.04), brass, -0.03, 0, 0, piv).castShadow = false;
          solid(new T.BoxGeometry(0.014, 0.04, 0.04), brass, 0.03, 0, 0, piv).castShadow = false;
          const q = solid(new T.CylinderGeometry(0.028, 0.028, 0.16, 3), quartz, 0, 0, 0.02, piv); q.castShadow = false;
          q.userData.prism = i;
          const h = glow(new T.Color(COLORS[i]).getHex()); h.scale.set(0.22, 0.22, 1); h.position.z = 0.06; piv.add(h);
          prismMeshes.push({ piv, q, h });
        }
        // the crown, fixed to the chain
        const crown = solid(new T.CylinderGeometry(0.16, 0.72, 0.45, 8), bronze, 0, 3.34, 0, lantern); crown.rotation.y = Math.PI / 8;
        solid(new T.SphereGeometry(0.09, 12, 10), brass, 0, 3.64, 0, lantern);
        solid(new T.TorusGeometry(0.06, 0.016, 6, 14), iron, 0, 3.77, 0, lantern);
        // the flame inside
        const flame = glow(0xffd090, 0); flame.scale.set(0.9, 1.2, 1); flame.position.set(0, 2.2, 0); lantern.add(flame);
        const core = glow(0xfff4d8, 0); core.scale.set(0.22, 0.36, 1); core.position.set(0, 2.15, 0); lantern.add(core);
        const flameLight = new T.PointLight(0xffb060, 0, 9, 1.6); flameLight.position.set(0, 2.2, 0); lantern.add(flameLight);
        // the gear train on Hermes's side, with Aurelia's pin in its teeth
        const gears = new T.Group(); lantern.add(gears);
        const pinion = solid(gearGeo(T, 0.12, 10, 0.07), brass, 0, RING_Y, RING_R + 0.13, gears);
        const wheel2 = solid(gearGeo(T, 0.22, 18, 0.06), bronze, 0.3, RING_Y, RING_R + 0.29, gears);
        solid(new T.BoxGeometry(0.7, 0.04, 0.12), iron, 0.15, RING_Y - 0.12, RING_R + 0.22, gears);
        solid(new T.CylinderGeometry(0.018, 0.018, 0.3, 6), iron, 0, RING_Y - 0.02, RING_R + 0.13, gears);
        solid(new T.CylinderGeometry(0.018, 0.018, 0.3, 6), iron, 0.3, RING_Y - 0.02, RING_R + 0.29, gears);
        const pin = new T.Group(); pin.position.set(0.08, RING_Y + 0.06, RING_R + 0.05); lantern.add(pin);
        const pinRod = solid(new T.CylinderGeometry(0.016, 0.012, 0.34, 6), iron, 0, 0.1, 0, pin);
        const pinHead = solid(new T.TorusGeometry(0.035, 0.01, 6, 12), iron, 0, 0.29, 0, pin);
        pinRod.userData.pin = true; pinHead.userData.pin = true;
        pin.rotation.set(0.25, 0, -0.2);
        const pinGlow = glow(0xffe0a0, 0); pinGlow.scale.set(0.3, 0.3, 1); pinGlow.position.y = 0.2; pin.add(pinGlow);

        // ---- The amber beam, the light on the wall, and the five rays of the prisms ----
        const beamTex = P.canvasTex(32, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,190,90,0.05)'); g.addColorStop(0.7, 'rgba(255,190,90,0.45)'); g.addColorStop(1, 'rgba(255,200,110,0.9)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
        const beamGeo = new T.CylinderGeometry(1, 0.12, 1, 32, 1, true); beamGeo.translate(0, 0.5, 0); beamGeo.rotateX(Math.PI / 2);
        const beamMesh = new T.Mesh(beamGeo, new T.MeshBasicMaterial({ map: beamTex, color: 0xffb860, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false, fog: false }));
        scene.add(beamMesh);
        const wallGlow = glow(0xffb050, 0); wallGlow.scale.set(3.2, 3.8, 1); scene.add(wallGlow);
        const spot = new T.SpotLight(0xffb060, 0, 16, 0.2, 0.7, 1.2); scene.add(spot); scene.add(spot.target);
        const rayGeo = new T.CylinderGeometry(0.007, 0.007, 1, 6, 1, true); rayGeo.translate(0, 0.5, 0); rayGeo.rotateX(Math.PI / 2);
        const rays = COLORS.map((c) => { const m = new T.Mesh(rayGeo, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: false })); scene.add(m); return m; });
        const ghosts = COLORS.map((c) => { const m = new T.Mesh(rayGeo, new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, fog: false })); scene.add(m); return m; });

        // ---- The door to the northern terrace: two leaves, five bolts, the passage dial and the lintel's six windows ----
        const door = new T.Group(); door.position.set(0, 0, northZ); scene.add(door);
        const doorWood = paint({ map: SC.tex.wood(0x3a2214, 31), color: 0x6a4228 });
        const leaves = [-1, 1].map((sd) => {
          const hinge = new T.Group(); hinge.position.set(sd * 0.95, 0, 0.02); door.add(hinge);
          solid(new T.BoxGeometry(0.95, 2.05, 0.08), doorWood, -sd * 0.475, 1.025, 0, hinge);
          [0.55, 1.5].forEach((y) => solid(new T.BoxGeometry(0.9, 0.06, 0.03), iron, -sd * 0.475, y, 0.055, hinge).castShadow = false);
          return hinge;
        });
        const bolts = [];
        for (let n = 0; n < 5; n++) { const b = solid(new T.BoxGeometry(0.26, 0.05, 0.05), brass, 0, 0.3 + n * 0.38, 0.08, door); b.castShadow = false; bolts.push(b); }
        solid(new T.BoxGeometry(2.1, 0.24, 0.16), trimMat, 0, 2.15, 0.05, door);
        const windows = [], winLetters = [];
        SECOND.split('').forEach((ch, k) => {
          const x = (k - 2.5) * 0.24;
          const w0 = solid(new T.PlaneGeometry(0.17, 0.17), new T.MeshBasicMaterial({ color: 0x120c08 }), x, 2.15, 0.135, door); w0.castShadow = false; windows.push(w0);
          const lm = new T.Mesh(new T.PlaneGeometry(0.16, 0.16), new T.MeshBasicMaterial({ map: letterTex(ch, '#f3e2b8', true), transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
          lm.position.set(x, 2.15, 0.14); door.add(lm); winLetters.push(lm);
        });
        const dialMesh = new T.Mesh(new T.CircleGeometry(DIAL_R, 64), paint({ map: dialTex(), color: 0xffffff, metalness: 0.4, roughness: 0.45, emissive: 0x2a1a08 }, 0xffd090, 0.3));
        dialMesh.position.set(0, DIAL_Y, DIAL_Z); scene.add(dialMesh);
        solid(new T.TorusGeometry(DIAL_R + 0.02, 0.035, 8, 64), brass, 0, DIAL_Y, DIAL_Z).castShadow = false;
        const dialGlow = glow(0xffc070, 0); dialGlow.scale.set(1.8, 1.8, 1); dialGlow.position.set(0, DIAL_Y, DIAL_Z + 0.1); scene.add(dialGlow);
        const spots = COLORS.map((c) => { const s = glow(new T.Color(c).getHex(), 0); s.scale.set(0.16, 0.16, 1); scene.add(s); return s; });
        const letters = WORD.split('').map((ch, i) => {
          const m = new T.Mesh(new T.PlaneGeometry(0.14, 0.14), new T.MeshBasicMaterial({ map: letterTex(ch, COLORS[i]), transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
          const p = trackPos(i, BAND); m.position.set(p[0], p[1], p[2] + 0.01); scene.add(m); return m;
        });
        const doorLight = new T.PointLight(0x9ab0e8, 0, 9, 1.5); doorLight.position.set(0, 1.6, northZ + 0.8); scene.add(doorLight);

        // ---- The northern terrace under the stars: photorealistic Alpine night cyclorama, 3D precipice & pines, climbing torches, light mist & snow ----
        const sky = SC.sky(scene, {
          radius: 560, zenith: 0x02040d, mid: 0x050b1e, horizon: 0x0b1530, glow: 0x16264e, sun: [-0.293, 0.327, -0.898],
          cloudA: new T.Color(0.05, 0.08, 0.16), cloudB: new T.Color(0.08, 0.12, 0.24), cloudK: 0.0, disc: new T.Color(0x050b1e)
        });
        const starN = lowPower ? 260 : 520, sp = new Float32Array(starN * 3), sc = new Float32Array(starN * 3);
        const starRng = P.rng(2709);
        for (let i = 0; i < starN; i++) {
          const a = starRng() * Math.PI * 2, e = 0.22 + starRng() * 1.25, r = 510;
          sp[i * 3] = Math.cos(e) * Math.sin(a) * r; sp[i * 3 + 1] = Math.sin(e) * r; sp[i * 3 + 2] = -Math.cos(e) * Math.cos(a) * r;
          const lum = 0.35 + Math.pow(starRng(), 2.5) * 0.55;
          sc[i * 3] = lum * 0.88; sc[i * 3 + 1] = lum * 0.94; sc[i * 3 + 2] = lum;
        }
        const starGeo = new T.BufferGeometry();
        starGeo.setAttribute('position', new T.BufferAttribute(sp, 3));
        starGeo.setAttribute('color', new T.BufferAttribute(sc, 3));
        const stars = new T.Points(starGeo, new T.PointsMaterial({ map: glowTex, vertexColors: true, size: 1.4, transparent: true, opacity: 0.45, depthWrite: false, blending: T.AdditiveBlending, fog: false, toneMapped: false }));
        stars.frustumCulled = false; scene.add(stars);

        const terr = solid(new T.PlaneGeometry(12, 8.4), paint({ map: flagMap, bumpMap: flagBump, bumpScale: 0.3, color: 0x625a6a, roughness: 0.72 }), 0, 0, northZ - 4.2); terr.rotation.x = -Math.PI / 2; terr.castShadow = false;
        const tb = [];
        for (let x = -5.8; x <= 5.81; x += 0.3) tb.push([x, 0.42, northZ - 8.25]);
        for (let z = northZ - 0.6; z >= northZ - 8.2; z -= 0.3) { tb.push([-5.9, 0.42, z]); tb.push([5.9, 0.42, z]); }
        many(balG, stoneMat, tb);
        solid(new T.BoxGeometry(12, 0.1, 0.24), trimMat, 0, 0.86, northZ - 8.25);
        [-5.9, 5.9].forEach((x) => solid(new T.BoxGeometry(0.24, 0.1, 7.8), trimMat, x, 0.86, northZ - 4.4));

        // Curved photorealistic 16:9 Alpine night panorama cyclorama (zero geometric distortion, exact UV mapping)
        const CYC_X = 0, CYC_Y = 35, CYC_Z = -9.0, CYC_R = 280, CYC_H = 250;
        const CYC_ARC = (CYC_H * 16 / 9) / CYC_R, CYC_THETA_MID = Math.PI + 0.11;
        const cycGeo = new T.CylinderGeometry(CYC_R, CYC_R, CYC_H, 64, 1, true, CYC_THETA_MID - CYC_ARC / 2, CYC_ARC);
        const cycUv = cycGeo.attributes.uv;
        for (let ui = 0; ui < cycUv.count; ui++) cycUv.setX(ui, 1 - cycUv.getX(ui));
        const panTex = new T.TextureLoader().load('./assets/stage/s27_alpine_panorama.webp');
        panTex.encoding = T.sRGBEncoding;
        panTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        panTex.wrapS = panTex.wrapT = T.ClampToEdgeWrapping;
        const panMesh = new T.Mesh(cycGeo, new T.MeshBasicMaterial({ map: panTex, side: T.BackSide, fog: false, toneMapped: false }));
        panMesh.position.set(CYC_X, CYC_Y, CYC_Z);
        panMesh.frustumCulled = false; panMesh.renderOrder = -50;
        scene.add(panMesh);
        const cycPoint = (u, v, inset) => {
          const r = CYC_R - (inset || 4), th = CYC_THETA_MID + (0.5 - u) * CYC_ARC;
          return [CYC_X + Math.sin(th) * r, CYC_Y + (0.5 - v) * CYC_H, CYC_Z + Math.cos(th) * r];
        };

        // Live 3D Observatory window flicker & 14 pinpoint climbing torches anchored precisely to the mountain ridge in the photo
        const obsPt = cycPoint(0.369, 0.356, 4);
        const obsHalo = glow(0xffa448, 0.22); obsHalo.material.fog = false; obsHalo.scale.set(7.5, 7.5, 1); obsHalo.position.set(obsPt[0], obsPt[1], obsPt[2]); scene.add(obsHalo);
        const obsWin = glow(0xffcf7a, 0.92); obsWin.material.fog = false; obsWin.scale.set(2.2, 2.2, 1); obsWin.position.set(obsPt[0], obsPt[1], obsPt[2] + 0.1); scene.add(obsWin);
        const TRAIL_UV = [
          [0.535, 0.725], [0.475, 0.675], [0.505, 0.620], [0.455, 0.565],
          [0.420, 0.505], [0.388, 0.455], [0.369, 0.398]
        ];
        const torches = [];
        for (let n = 0; n < 14; n++) {
          const tPos = (n / 13) * (TRAIL_UV.length - 1), idx = Math.min(TRAIL_UV.length - 2, Math.floor(tPos)), frac = tPos - idx;
          const a0 = TRAIL_UV[idx], a1 = TRAIL_UV[idx + 1];
          const tu = a0[0] + (a1[0] - a0[0]) * frac, tv = a0[1] + (a1[1] - a0[1]) * frac;
          const pt = cycPoint(tu, tv, 4), u = n / 13, scTorch = 2.0 - 0.9 * u;
          const s = glow(0xffa044, 0.90); s.material.fog = false; s.scale.set(scTorch, scTorch, 1); s.position.set(pt[0], pt[1], pt[2]); scene.add(s);
          torches.push({ s, base: scTorch, ph: n * 1.7 });
        }

        // Foreground 3D rocky precipice ledges & moonlit alpine conifers flanking the terrace drop-off for real spatial parallax
        const chasmRockMat = paint({ map: SC.tex.alpineRock(27), color: 0x1c2438, roughness: 0.94 }, 0x6278a8, 0.22);
        [[-10.5, -5.8, -19.5, 3.2, 11], [11.2, -6.2, -20.5, 3.5, 13], [-15.5, -8.5, -27.5, 4.6, 17], [16.0, -9.0, -29.0, 4.8, 19], [-5.5, -11.5, -22.5, 2.8, 23], [6.2, -12.0, -23.5, 3.0, 29]].forEach((rc) => {
          try {
            const rGrp = SC.props.rocks(paint, { seed: rc[4], scale: rc[3], count: lowPower ? 3 : 5 });
            rGrp.traverse((o) => { if (o.isMesh) { o.material = chasmRockMat; o.castShadow = false; o.receiveShadow = false; } });
            rGrp.position.set(rc[0], rc[1], rc[2]); scene.add(rGrp);
          } catch (e) {}
        });
        const pineDarkMat = paint({ color: 0x0d1522, roughness: 0.92 }, 0x4b6296, 0.20);
        [
          [-13.5, -9.5, -21, 1.35], [-10.0, -8.2, -24, 1.15], [-7.2, -9.8, -28, 1.4],
          [-15.2, -7.8, -32, 1.5], [-8.8, -10.8, -35, 1.25], [-5.4, -10.6, -21, 0.95],
          [7.4, -9.6, -22, 1.1], [10.6, -8.0, -25, 1.3], [14.0, -9.2, -20, 1.4],
          [12.8, -10.4, -31, 1.55], [8.6, -11.0, -36, 1.35], [16.5, -8.4, -34, 1.45]
        ].forEach((tr) => {
          const pGrp = new T.Group(); pGrp.position.set(tr[0], tr[1], tr[2]); pGrp.scale.setScalar(tr[3]);
          [0, 1.15, 2.25, 3.15].forEach((ty, ti) => {
            const cM = new T.Mesh(new T.ConeGeometry(1.15 - ti * 0.24, 1.65 - ti * 0.18, 7), pineDarkMat);
            cM.position.y = ty + 0.8; pGrp.add(cM);
          });
          scene.add(pGrp);
        });
        const precipFloor = new T.Mesh(new T.CircleGeometry(28, 24), paint({ map: SC.tex.alpineRock(27), color: 0x050812, roughness: 0.96 }));
        precipFloor.rotation.x = -Math.PI / 2; precipFloor.position.set(0, -18, northZ - 14); scene.add(precipFloor);

        // Understated, silky low-altitude chasm mist hugging ONLY the valley bottom (clear peaks & moonlit sky above)
        const cloudBankTex = P.canvasTex(256, 128, (g, w, h) => {
          const r = P.rng(2744);
          g.clearRect(0, 0, w, h);
          for (let i = 0; i < 14; i++) {
            const cx = w * (0.14 + r() * 0.72), cy = h * (0.30 + r() * 0.40);
            const rx = w * (0.14 + r() * 0.22), ry = h * (0.12 + r() * 0.16);
            g.save(); g.translate(cx, cy); g.scale(1, ry / rx);
            const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx);
            gr.addColorStop(0, 'rgba(218,232,255,0.22)'); gr.addColorStop(0.55, 'rgba(178,202,244,0.09)'); gr.addColorStop(1, 'rgba(155,180,235,0)');
            g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, Math.PI * 2); g.fill();
            g.restore();
          }
        });
        const gorgeMist = [
          [-18, -9, -26, 44, 8, 0x6f8ac4, 0.12, 0.028, 4.5, 0.4],
          [14, -10, -30, 48, 8.5, 0x6883bd, 0.11, 0.025, 5.0, 1.9],
          [-4, -12, -38, 60, 10, 0x738ec8, 0.13, 0.022, 6.0, 3.1],
          [-26, -8, -46, 66, 11, 0x6f8ac4, 0.10, 0.024, 6.5, 4.6],
          [24, -9, -52, 70, 11, 0x6a85bf, 0.09, 0.021, 7.0, 1.1],
          [-10, -14, -62, 82, 13, 0x728dc7, 0.12, 0.019, 8.0, 2.5],
          [10, -16, -72, 92, 14, 0x6b86c0, 0.10, 0.018, 8.5, 5.2],
          [-28, -11, -78, 88, 13, 0x708bc5, 0.08, 0.020, 9.0, 3.8],
          [0, -17, -88, 106, 15, 0x7590ca, 0.11, 0.016, 9.5, 0.8],
          [-16, -15, -95, 112, 15, 0x6e89c3, 0.09, 0.015, 10.0, 4.2]
        ].map((q) => {
          const s = new T.Sprite(new T.SpriteMaterial({ map: cloudBankTex, color: q[5], transparent: true, opacity: 0, depthWrite: false, fog: false }));
          s.position.set(q[0], q[1], q[2]); s.scale.set(q[3], q[4], 1);
          s.userData = { x: q[0], op: q[6], spd: q[7], amp: q[8], ph: q[9] };
          scene.add(s); return s;
        });
        // live drifting alpine snowfall across the open northern terrace & gorge edge
        const tSnowN = lowPower ? 180 : 360, tSnowPos = new Float32Array(tSnowN * 3), tFlakes = [];
        const tSnowRng = P.rng(2777);
        for (let i = 0; i < tSnowN; i++) {
          const fx = (tSnowRng() - 0.5) * 36, fy = -3 + tSnowRng() * 16, fz = northZ - 1.2 - tSnowRng() * 32.8;
          tFlakes.push({ x: fx, y: fy, z: fz, vy: 0.72 + tSnowRng() * 1.10, vx: 0.42 + tSnowRng() * 0.60, ph: tSnowRng() * 6.28 });
          tSnowPos[i * 3] = fx; tSnowPos[i * 3 + 1] = fy; tSnowPos[i * 3 + 2] = fz;
        }
        const tSnowGeo = new T.BufferGeometry(); tSnowGeo.setAttribute('position', new T.BufferAttribute(tSnowPos, 3));
        const tSnowMat = new T.PointsMaterial({ map: glowTex, color: 0xeaf2ff, size: 0.085, transparent: true, opacity: 0, depthWrite: false, fog: false, toneMapped: false });
        const terraceSnow = new T.Points(tSnowGeo, tSnowMat); terraceSnow.frustumCulled = false; scene.add(terraceSnow);
        // the brass refractor telescope on its mahogany tripod, the Venetian balustrade lantern, and the note under a stone
        const scope = new T.Group(); scope.position.set(2.4, 0, northZ - 5.0); scene.add(scope);
        const tripodWood = paint({ map: SC.tex.wood(0x3a2418, 33), color: 0x623f26, roughness: 0.6 });
        [0, 2.1, 4.2].forEach((a) => { const l = solid(new T.CylinderGeometry(0.022, 0.028, 1.4, 8), tripodWood, Math.sin(a) * 0.3, 0.65, Math.cos(a) * 0.3, scope); l.rotation.set(Math.cos(a) * 0.22, 0, -Math.sin(a) * 0.22); });
        solid(new T.CylinderGeometry(0.08, 0.09, 0.08, 12), brass, 0, 1.32, 0, scope);
        const tube = solid(new T.LatheGeometry([[0.032, -0.6], [0.04, -0.48], [0.068, -0.45], [0.072, 0.1], [0.095, 0.14], [0.095, 0.56], [0.105, 0.6], [0.085, 0.6]].map((q) => new T.Vector2(q[0], q[1])), 18), brass, 0, 1.45, -0.2, scope); tube.rotation.x = -0.9;
        const balLamp = new T.Group(); balLamp.position.set(-2.6, 0.92, northZ - 8.25); scene.add(balLamp);
        solid(new T.LatheGeometry([[0.001, 0], [0.095, 0], [0.08, 0.04], [0.105, 0.21], [0.03, 0.28], [0.001, 0.3]].map((q) => new T.Vector2(q[0], q[1])), 12), bronze, 0, 0, 0, balLamp);
        const balFlame = glow(0xffc070, 0.8); balFlame.scale.set(0.6, 0.6, 1); balFlame.position.y = 0.18; balLamp.add(balFlame);
        const balLight = new T.PointLight(0xffb060, 0.7, 5, 1.6); balLight.position.y = 0.3; balLamp.add(balLight);
        const note = new T.Mesh(new T.PlaneGeometry(0.3, 0.22), paint({ map: noteTex(), color: 0xffffff, emissive: 0x2a2010 }));
        note.rotation.x = -Math.PI / 2; note.rotation.z = 0.2; note.position.set(0.7, 0.92, northZ - 8.25); scene.add(note);
        solid(new T.DodecahedronGeometry(0.07, 0), darkStone, 0.62, 0.97, northZ - 8.22);
        const noteGlow = glow(0xfff0c0, 0); noteGlow.scale.set(0.8, 0.8, 1); noteGlow.position.set(0.7, 1.0, northZ - 8.25); scene.add(noteGlow);

        // ---- Hermes at the gears, and Aurelia with her lamp ----
        let HM = null;
        try {
          HM = P.buildHermes(T, glowTex);
          HM.hermes.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          scene.add(HM.hermes);
        } catch (e) { HM = null; }
        const hermesLight = new T.PointLight(0xffc27a, 0.8, 4.5, 1.6); scene.add(hermesLight);
        let aurelia = null;
        const lampLight = new T.PointLight(0xffc27a, 0.6, 4.5, 1.6); scene.add(lampLight);
        try {
          aurelia = SC.chars.oracle(paint, { scale: 1.12 });
          aurelia.userData.lift(1);
          aurelia.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          const lamp = new T.Group();
          solid(new T.CylinderGeometry(0.05, 0.07, 0.1, 12), brass, 0, 0, 0, lamp);
          const lf = glow(0xffc070, 0.7); lf.scale.set(0.3, 0.3, 1); lf.position.y = 0.09; lamp.add(lf);
          lamp.position.set(0, -0.02, 0.06);
          if (aurelia.userData.hold) aurelia.userData.hold.add(lamp);
          aurelia.userData.lampAt = lf;
          scene.add(aurelia);
        } catch (e) { aurelia = null; }

        let fx = null, dust = null, sparks = null;
        try {
          if (window.EclipseFX) {
            fx = window.EclipseFX.kit(renderer, scene, HM, {
              look: { bloom: 0.9, threshold: 0.78, knee: 0.22, vignette: 0.55, grain: 0.045, ca: 0.1, sat: 1.0, contrast: 1.06, gain: [1.0, 0.99, 1.03], shade: 0.36, shadeColor: [0.3, 0.32, 0.5] },
              sandColor: 0x6a5e58, printsOn: false, scale: 1, wind: [0, 0, 0], ambient: null, sparkColor: 0xffd890
            });
            dust = window.EclipseFX.particles(scene, { max: lowPower ? 140 : 280, additive: true, wind: [0.01, 0, 0] });
            sparks = window.EclipseFX.particles(scene, { max: 160, additive: true, wind: [0, 0, 0] });
          }
        } catch (e) { fx = null; }

        return { T, renderer, scene, camera, lowPower, bays, lantern, drum, hungW, fallenW, tilt: 0, panes, ringBody, prismMeshes, quartz, drawer, shard, shardGlow, shardStar, pin, pinGlow, pinion, wheel2,
          flame, core, flameLight, beamMesh, wallGlow, spot, rays, ghosts, leaves, bolts, winLetters, dialMesh, dialGlow, spots, letters, doorLight,
          patches, torches, gorgeMist, terraceSnow, tSnowPos, tSnowGeo, tSnowMat, tFlakes, northZ, obsHalo, obsWin, fogIn, fogOut, noteGlow, sky, stairLight, ghost,
          H: HM, hermes: HM && HM.hermes, hermesLight, aurelia, lampLight, fx, dust, dustAcc: 0, sparks, aPath: null, aSpot: null,
          beamK: 0, doorOpen: 0, drawerOut: 0, pinUp: 0, cam: { p: null, l: null, dist: 1, tDist: 1 } };
      }

      // ---- Keeping the scene in step with the game ----
      function shortTurn(a, b) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
      const sinceWin = (now) => (view.final || !view.winT || reduced() ? (isDone() ? 99 : -1) : ((now || performance.now()) - view.winT) / 1000);
      const HERMES_AT = [-0.6, 1.12];
      const HERMES_END = [1.5, -R - 4.4];   // on the terrace, by the telescope, to the right of Aurelia: in sight of the terrace shot
      // Aurelia: on the catwalk behind Hermes; by the north door while the prisms are set; out on the terrace at the end
      function aureliaSpot(now) {
        const e = sinceWin(now);
        if (isDone() && e >= 7.5) return [0.6, -R - 3.2];
        if (northSet()) return [-1.25, -6.7];
        return [-1.22, 0.3];
      }
      // the way round the gallery, from the catwalk to the north door along the west side, and out onto the terrace
      function pathTo(from, to) {
        const pts = [from];
        const onWalk = (p) => Math.hypot(p[0], p[1]) < 1.8 || (p[1] > 1.2 && Math.abs(p[0]) < 0.8);
        if (onWalk(from) && to[1] < 0) {
          if (Math.hypot(from[0], from[1]) < 1.8) pts.push([-0.9, 1.3], [0, 1.85]);
          pts.push([0, 5.3]);
          for (let k = 1; k <= 6; k++) { const a = Math.PI + k * (Math.PI * 0.86) / 6; pts.push([Math.sin(a) * 5.8, -Math.cos(a) * 5.8]); }
        }
        if (to[1] < -R) pts.push([0, -7.2], [0, -R - 0.8]);
        pts.push(to);
        return pts;
      }
      function steerAurelia(snap, now) {
        if (!W || !W.aurelia) return;
        const s = aureliaSpot(now), key = s.join();
        if (!snap && W.aSpot === key) return;
        W.aSpot = key;
        const a = W.aurelia;
        if (snap || reduced()) { a.position.set(s[0], 0.02, s[1]); W.aPath = null; return; }
        W.aPath = { pts: pathTo([a.position.x, a.position.z], s), i: 1 };
      }
      function stepAurelia(dt) {
        const pth = W.aPath, a = W.aurelia;
        if (!pth) return false;
        const t = pth.pts[pth.i];
        const dx = t[0] - a.position.x, dz = t[1] - a.position.z, d = Math.hypot(dx, dz), st = dt * 1.8;
        if (d <= st) { a.position.x = t[0]; a.position.z = t[1]; pth.i++; if (pth.i >= pth.pts.length) W.aPath = null; }
        else { a.position.x += dx / d * st; a.position.z += dz / d * st; }
        a.rotation.y += shortTurn(a.rotation.y, faceYaw(dx, dz)) * Math.min(1, dt * 6);
        return true;
      }
      function syncWorld() {
        if (!W) return;
        if (view.snapNext) {
          const hp = isDone() && view.final ? HERMES_END : HERMES_AT;
          if (W.hermes) { W.hermes.position.set(hp[0], 0.02, hp[1]); W.hermes.rotation.y = faceYaw(-hp[0], -hp[1]); }
          view.ringA = ringIdx * Math.PI / 4;
          view.prismD = prisms.slice();
          W.doorOpen = isDone() ? 1 : 0; W.drawerOut = isDone() ? 1 : 0; W.pinUp = pinOut() ? 1 : 0;
        }
        steerAurelia(view.snapNext);
        view.snapNext = false;
      }

      // ---- The camera ----
      function cameraPhase(now) {
        if (isDone()) { const e = sinceWin(now); return e >= 0 && e < 99 ? 'win' : 'terrace'; }
        if (northSet()) return 'dial';
        return pinOut() && !view.whirlT ? 'ring' : 'pin';
      }
      function shotFor(ph, now) {
        const asp = W.camera.aspect || 1.6, narrow = asp < 1;
        if (ph === 'pin') return narrow ? { p: [2.2, 2.4, 3.9], l: [-0.05, 1.5, 0.7] } : { p: [2.05, 2.05, 2.75], l: [-0.05, 1.45, 0.75] };
        if (ph === 'ring') {
          const d = dirOf(view.ringA), side = [-d[1], d[0]];
          const back = narrow ? 3.0 : 2.2, off = narrow ? 3.0 : 2.7;
          return { p: [-d[0] * back + side[0] * off, 3.1, -d[1] * back + side[1] * off], l: [d[0] * 4.2, 2.1, d[1] * 4.2] };
        }
        if (ph === 'dial') return narrow ? { p: [1.0, 2.6, -3.4], l: [-0.05, 2.45, -7.9] } : { p: [1.9, 2.75, -3.0], l: [-0.25, 2.4, -7.9] };
        if (ph === 'win') return { p: [0.9, 2.2, -4.4], l: [0, 1.9, -9.5] };
        return narrow ? { p: [2.0, 2.3, -R - 0.1], l: [-4.5, 3.4, -40] } : { p: [2.6, 2.2, -R - 0.6], l: [-5, 3.6, -40] };
      }
      function placeCamera(dt, now, snap) {
        const cam = W.camera, c = W.cam;
        let p, l;
        const cf = cine && cine.active ? cine.frame(dt) : null;
        if (cf) { p = cf.p; l = cf.l; snap = true; }
        else {
          const ph = cameraPhase(now);
          if (ph !== view.phase) view.phase = ph;
          c.dist += (c.tDist - c.dist) * Math.min(1, dt * 4);
          const s = shotFor(ph, now);
          p = s.p.slice(); l = s.l.slice();
          for (let i = 0; i < 3; i++) p[i] = l[i] + (p[i] - l[i]) * c.dist;
          if (!reduced()) { const t = now / 1000; p[0] += Math.sin(t * 0.19) * 0.05; p[1] += Math.sin(t * 0.23) * 0.03; }
        }
        if (!c.p || snap) { c.p = p.slice(); c.l = l.slice(); }
        else {
          const k = 1 - Math.exp(-dt * 2.4);
          for (let i = 0; i < 3; i++) { c.p[i] += (p[i] - c.p[i]) * k; c.l[i] += (l[i] - c.l[i]) * k; }
        }
        cam.position.set(c.p[0], c.p[1], c.p[2]);
        cam.lookAt(c.l[0], c.l[1], c.l[2]);
      }
      // a phone holds the scene upright, and its subtitle sits over the middle: the shots keep what they speak of in sight
      const tallView = () => !!(W && W.camera.aspect < 1);
      function openingShots() {
        const n = tallView();
        return [
          { from: { p: [0.6, -19.5, 1.6], l: [0, 4, 0] }, to: { p: [0.4, -11, 1.2], l: [0, 5, 0] }, dur: 6, kicker: 'STATION 27', title: 'THE KALEIDOSCOPE LANTERN', line: 'Thirty paces above the empty stage, the last stair ends in a round gallery under a dome.' },
          n ? { from: { p: [2.0, 2.6, 4.4], l: [-0.5, 2.05, 0.2] }, to: { p: [1.2, 2.35, 4.3], l: [-0.55, 2.05, 0.2] }, dur: 5.5, line: 'Over the void hangs a lantern of eight glass sides. Aurelia lights its wick, for the first time since 1970.' }
            : { from: { p: [2.4, 2.5, 2.4], l: [0, 2.1, 0] }, to: { p: [1.3, 2.3, 2.7], l: [0, 2.15, 0] }, dur: 5.5, line: 'Over the void hangs a lantern of eight glass sides. Aurelia lights its wick, for the first time since 1970.' },
          // the lantern, the amber beam and, at its end, the east arch with its cross: the light is seen to land where it is wrong
          n ? { from: { p: [-5.2, 3.9, 4.2], l: [4.4, 2.0, -0.7] }, to: { p: [-5.6, 3.5, 3.4], l: [4.5, 2.0, -0.6] }, dur: 6, shake: true, line: 'Its amber light falls on the east arch. Aurelia shakes her head: that is not where she left it.' }
            : { from: { p: [-1.6, 5.6, 7.4], l: [3.0, 2.0, -1.0] }, to: { p: [-1.8, 4.9, 6.5], l: [3.2, 2.0, -0.9] }, dur: 6, shake: true, line: 'Its amber light falls on the east arch. Aurelia shakes her head: that is not where she left it.' }
        ];
      }
      function closingShots() {
        const n = tallView();
        return [
          // the drawer slides open; then, close, the fragment lifts out, rises and catches the light (its subtitle runs on over both)
          n ? { from: { p: [2.7, 1.3, 1.4], l: [0.85, 0.9, 0.03] }, to: { p: [2.5, 1.3, 1.25], l: [0.9, 0.97, 0.03] }, dur: 2, sub: 4.6, line: 'The dial takes the word. In the base of the lantern a little drawer slides open, and in it lies Fragment VIII.' }
            : { from: { p: [2.5, 1.5, 1.35], l: [0.75, 1.3, 0.05] }, to: { p: [2.3, 1.5, 1.2], l: [0.83, 1.37, 0.04] }, dur: 2, sub: 4.6, line: 'The dial takes the word. In the base of the lantern a little drawer slides open, and in it lies Fragment VIII.' },
          n ? { from: { p: [2.2, 1.25, 0.85], l: [1.04, 1.3, 0.05] }, to: { p: [2.08, 1.66, 0.78], l: [1.1, 1.62, 0.02] }, dur: 3 }
            : { from: { p: [1.78, 1.3, 0.64], l: [1.02, 1.4, 0.05] }, to: { p: [1.66, 1.62, 0.56], l: [1.1, 1.68, 0.02] }, dur: 3 },
          { from: { p: [1.1, 1.9, -4.0], l: [0.1, 1.6, -12] }, to: { p: [0.7, 1.75, -6.3], l: [0, 1.5, -13] }, dur: 5.5, line: 'The bolts slide back one by one, and the door to the northern terrace swings open on the night.' },
          // on a phone the subtitle sits over the middle: from the torches across the gorge, the camera comes round to the two of them
          // at the balustrade, low enough that their heads stand above the subtitle (Hermes, by the telescope, enters from the right)
          n ? { from: { p: [2.2, 1.85, -R - 0.7], l: [-5, 1.6, -24] }, to: { p: [0.85, 1.65, -R - 0.7], l: [3, 0, -24] }, dur: 6.5, line: 'Across the gorge a line of torches climbs toward the ice. Under a stone on the balustrade, a note is waiting.' }
            : { from: { p: [3.3, 2.4, -R - 0.7], l: [-2.5, 1.0, -R - 9] }, to: { p: [2.7, 2.15, -R - 1.5], l: [-4, 2.5, -R - 22] }, dur: 6.5, line: 'Across the gorge a line of torches climbs toward the ice. Under a stone on the balustrade, a note is waiting.' }
        ];
      }

      // ---- Pointing: the pin, the arches, the prisms and the dial; dragging turns the ring ----
      function bindPointer() {
        const c = el.stage3d;
        if (!c || c.__lanternPointer) return;
        c.__lanternPointer = true;
        const ray = (e) => {
          const T = W.T, r = c.getBoundingClientRect(), rc = new T.Raycaster();
          rc.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), W.camera);
          return rc;
        };
        const pick = (e) => {
          if (!W || (cine && cine.active)) return null;
          const rc = ray(e);
          // the glass of the lantern: a click on it puts her eye to it (the eye-piece)
          const glass = rc.intersectObjects(W.panes, false)[0], lens = glass ? { kind: 'lantern' } : null;
          if (!pinOut()) { const h = rc.intersectObjects([W.pin], true)[0]; return h ? { kind: 'pin' } : lens; }
          if (!northSet()) {
            const hit = rc.intersectObjects(W.bays.map((b) => b.recess || b.key).concat(W.bays.filter((b) => b.emb).map((b) => b.emb), [W.dialMesh]), false)[0];
            if (!hit || (glass && glass.distance < hit.distance)) return lens;
            const k = hit.object === W.dialMesh ? 0 : W.bays.findIndex((b) => b.recess === hit.object || b.key === hit.object || b.emb === hit.object);
            return k >= 0 ? { kind: 'bay', k } : null;
          }
          if (isDone()) return lens;
          if (!raysOn()) return { kind: 'terrace' };
          const hp = rc.intersectObjects(W.prismMeshes.map((m) => m.q), false)[0];
          if (hp) return { kind: 'prism', i: hp.object.userData.prism };
          const hd = rc.intersectObject(W.dialMesh, false)[0];
          if (hd) {
            const x = hd.point.x, y = hd.point.y, i = Math.round(x / TRACK_DX + 2);
            if (i >= 0 && i <= 4 && Math.abs(x - (i - 2) * TRACK_DX) < TRACK_DX * 0.45) return { kind: 'track', i, want: (y - DIAL_Y) / TRACK_DY + BAND };
          }
          return lens;
        };
        c.addEventListener('pointerdown', (e) => {
          if (!W || (cine && cine.active)) return;
          const h = pick(e);
          if (h && h.kind === 'pin') { e.preventDefault(); liftPin(false); return; }
          if (h && h.kind === 'terrace') { e.preventDefault(); terraceOpen(); return; }
          if (h && h.kind === 'prism') { e.preventDefault(); turnPrism(h.i, e.shiftKey ? -1 : 1); return; }
          if (h && h.kind === 'track') { e.preventDefault(); if (Math.abs(h.want - prisms[h.i]) >= 0.5) turnPrism(h.i, h.want > prisms[h.i] ? 1 : -1); return; }
          if (h && h.kind === 'lantern' && !(pinOut() && !northSet())) { e.preventDefault(); eyeOpen(); return; }
          if (pinOut() && !northSet()) {
            e.preventDefault();
            view.drag = { id: e.pointerId, x0: e.clientX, i0: ringIdx, moved: false, bay: h && h.kind === 'bay' ? h.k : -1, lens: !!(h && h.kind === 'lantern') };
            try { c.setPointerCapture(e.pointerId); } catch (err) {}
          }
          if (el.stage) el.stage.focus({ preventScroll: true });
        });
        c.addEventListener('pointermove', (e) => {
          if (!W) return;
          const d = view.drag;
          if (d && d.id === e.pointerId) {
            if (e.pointerType === 'mouse' && e.buttons === 0) { view.drag = null; return; }   // the button came up where the page never heard it
            const steps = Math.round((e.clientX - d.x0) / 70);
            if (steps !== 0) d.moved = true;
            const want = d.i0 + steps;
            if (want !== ringIdx) turnRing(want > ringIdx ? 1 : -1);
            return;
          }
          const h = pick(e);
          view.hover = h;
          c.style.cursor = h ? (h.kind === 'lantern' ? 'zoom-in' : 'pointer') : (pinOut() && !northSet() ? 'ew-resize' : 'default');
        });
        const end = (e) => {
          const d = view.drag;
          if (!d || d.id !== e.pointerId) return;
          view.drag = null;
          if (!d.moved && d.lens) eyeOpen();
          else if (!d.moved && d.bay >= 0) setRing(d.bay);
        };
        const drop = (e) => { if (view.drag && view.drag.id === e.pointerId) view.drag = null; };   // a cancelled or stolen pointer turns nothing and opens nothing
        c.addEventListener('pointerup', end);
        c.addEventListener('pointercancel', drop);
        c.addEventListener('lostpointercapture', drop);
        c.addEventListener('wheel', (e) => { if (!W || (el.howto && el.howto.contains(e.target))) return; e.preventDefault(); W.cam.tDist = clamp(W.cam.tDist * Math.exp(e.deltaY * 0.001), 0.7, 1.2); }, { passive: false });
        if (el.stage) el.stage.addEventListener('keydown', (e) => {
          if (e.target !== el.stage || (cine && cine.active)) return;
          if (!pinOut()) {
            if (e.key === 'ArrowLeft') { e.preventDefault(); rock(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); rock(1); } else if (e.key === 'Enter') { e.preventDefault(); liftPin(false); }
          } else if (!northSet()) {
            if (e.key === 'ArrowLeft') { e.preventDefault(); turnRing(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); turnRing(1); } else if (e.key === 'Enter') { e.preventDefault(); rest(); }
          } else if (!raysOn()) {
            if (e.key === 'Enter') { e.preventDefault(); terraceOpen(); }
          } else if (!isDone()) {
            if (e.key === 'ArrowLeft') { e.preventDefault(); sel = (sel + 4) % 5; paintPrisms(); }
            else if (e.key === 'ArrowRight') { e.preventDefault(); sel = (sel + 1) % 5; paintPrisms(); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); turnPrism(sel, 1); }
            else if (e.key === 'ArrowDown') { e.preventDefault(); turnPrism(sel, -1); }
          }
        });
      }

      // ---- Labels over the scene: the carvings over the arches (part II), the numbers of the prisms (part III) ----
      let markNodes = [];
      function buildMarks() {
        if (!el.marks || markNodes.length) return;
        BAYS.forEach((b, k) => {
          const n = document.createElement('span');
          n.className = 'lm-arch' + (b.em === 'stair' ? ' is-stair' : '');
          n.innerHTML = '<b>' + (b.em === 'stair' ? '▼' : b.mark) + '</b><i>' + (b.em === 'lily' ? 'lily' : b.em === 'cross' ? 'cross' : b.em === 'stair' ? 'the stair' : 'star') + '</i>';
          el.marks.appendChild(n);
          markNodes.push({ n, kind: 'bay', k });
        });
        for (let i = 0; i < 5; i++) {
          const n = document.createElement('span');
          n.className = 'lm-track';
          n.style.setProperty('--c', COLORS[i]);
          n.textContent = ROMAN[i];
          el.marks.appendChild(n);
          markNodes.push({ n, kind: 'track', i });
        }
      }
      const tmpV = { v: null };
      function placeMarks() {
        if (!el.marks || !W) return;
        const part2 = pinOut() && !northSet() && !view.whirlT, part3 = raysOn() && !isDone();
        const on = !(cine && cine.active) && (part2 || part3) && !E.open && !rig.open && !terr.open;
        el.marks.classList.toggle('is-on', on);
        if (!on) return;
        const T = W.T, r = el.stage.getBoundingClientRect(), v = tmpV.v || (tmpV.v = new T.Vector3()), camDir = new T.Vector3();
        W.camera.getWorldDirection(camDir);
        W.camera.updateMatrixWorld();
        const k = mod8(ringIdx);
        markNodes.forEach((m) => {
          let show = false;
          if (m.kind === 'bay' && part2) {
            const a = m.k * Math.PI / 4, rr = R - 0.4, h = m.k === 0 ? NH : AHT;
            v.set(Math.sin(a) * rr, h + 0.62, -Math.cos(a) * rr);
            const to = v.clone().sub(W.camera.position);
            show = to.dot(camDir) > 0.5;
            m.n.classList.toggle('is-lit', m.k === k);
            m.n.classList.toggle('is-hover', !!(view.hover && view.hover.kind === 'bay' && view.hover.k === m.k));
            m.n.classList.toggle('is-compass', m.k === 0 && view.compassT && performance.now() - view.compassT < 6000);
          } else if (m.kind === 'track' && part3) {
            const p = trackPos(m.i, NOTCHES - 1); v.set(p[0], p[1] + 0.1, p[2]); show = true;
            m.n.classList.toggle('is-on', prisms[m.i] === BAND);
            m.n.classList.toggle('is-sel', m.i === sel);
          }
          if (!show) { m.n.style.opacity = '0'; return; }
          const q = v.clone().project(W.camera);
          if (q.z > 1 || Math.abs(q.x) > 1.1 || Math.abs(q.y) > 1.1) { m.n.style.opacity = '0'; return; }
          m.n.style.opacity = '';
          m.n.style.transform = 'translate(' + Math.round((q.x + 1) / 2 * r.width) + 'px,' + Math.round((1 - q.y) / 2 * r.height) + 'px) translate(-50%,-50%)';
        });
      }

      // ---- The frame ----
      const v3 = (T, a) => new T.Vector3(a[0], a[1], a[2]);
      function aimAt(mesh, from, to, width) {
        mesh.position.copy(from);
        mesh.lookAt(to);
        const d = from.distanceTo(to);
        mesh.scale.set(width, width, d);
      }
      function drawFrame(now, dt) {
        if (!W) return;
        const T = W.T, t = now / 1000, rm = reduced(), done = isDone(), out = pinOut(), north = northSet();
        // the ring: a rock, a whirl, or a smooth turn to where she set it
        let target = ringIdx * Math.PI / 4;
        if (E.open && !view.whirlT) target = E.rot;
        if (view.whirlT) {
          const u = clamp((now - view.whirlT) / 2600, 0, 1);
          view.ringA = view.whirlFrom + (target - view.whirlFrom) * (1 - Math.pow(1 - u, 3));
          if (u >= 1) { view.whirlT = 0; view.ringA = target; render(); }
        } else if (rm) view.ringA = target;
        else view.ringA += (target - view.ringA) * Math.min(1, dt * 7);
        let rockOff = 0;
        if (view.rockT) { const a = (now - view.rockT) / 1000; rockOff = a < 0.9 && !rm ? view.rockDir * 0.06 * Math.sin(a * 18) * Math.exp(-a * 4) : 0; if (a > 0.9) view.rockT = 0; }
        W.drum.rotation.y = -(view.ringA + rockOff);
        W.pinion.rotation.y = (view.ringA + rockOff) * 7; W.wheel2.rotation.y = -(view.ringA + rockOff) * 3.8;
        // the prisms tilt toward where she set them; during the whirl they spin loose
        for (let i = 0; i < 5; i++) {
          if (rm) view.prismD[i] = prisms[i]; else view.prismD[i] += (prisms[i] - view.prismD[i]) * Math.min(1, dt * 8);
          const pm = W.prismMeshes[i];
          pm.piv.rotation.x = view.whirlT && !rm ? Math.sin(t * (9 + i * 2.3) + i) * 0.9 : -(view.prismD[i] - BAND) * 0.16;
          const onBand = raysOn() && prisms[i] === BAND;
          pm.h.material.opacity = raysOn() ? (onBand ? 0.85 : 0.35) * (i === sel && !done ? 1 : 0.8) : 0.12;
        }
        // the pin rises, then leaves
        const pu = out ? 1 : loose() ? 0.45 : pinStage() * 0.1;
        W.pinUp += (pu - W.pinUp) * Math.min(1, dt * (rm ? 99 : 3));
        W.pin.position.y = 1.42 + W.pinUp * 0.22;
        W.pin.visible = W.pinUp < 0.97;
        const tk = view.tickT && !out && !loose() && !noTimer() ? Math.max(0, 1 - (now - view.tickT) / 260) : 0;   // the pin answers each tick of the drum
        W.pinGlow.material.opacity = !out && loose() ? 0.4 + 0.25 * Math.sin(t * 4) : Math.max(view.hover && view.hover.kind === 'pin' ? 0.35 : 0, 0.3 * tk);
        const wd = weightsDone();
        W.hungW.forEach((m) => { m.visible = wd; });
        W.fallenW.forEach((m) => { m.visible = !wd; });
        const tiltTo = out && !wd ? 0.035 * (HANG.length - hung().length) / HANG.length : 0;
        W.tilt += (tiltTo - W.tilt) * Math.min(1, dt * (rm ? 99 : 2));
        W.lantern.rotation.z = W.tilt;
        // the flame: lit in the opening film, steady afterwards
        const wick = view.wickT ? clamp((now - view.wickT) / 1500, 0, 1) : 1;
        const fl = rm ? 1 : 0.9 + 0.1 * Math.sin(t * 11) * Math.sin(t * 4.3);
        W.flame.material.opacity = 0.5 * wick * fl; W.core.material.opacity = 0.85 * wick; W.flameLight.intensity = 0.8 * wick * fl;
        // the amber beam and where it lands
        const a = view.ringA + rockOff, d = dirOf(a);
        const from = new T.Vector3(d[0] * FACE_R, FACE_Y, d[1] * FACE_R);
        const nb = Math.pow(Math.max(0, Math.cos(a)), 14);
        const rr = R - 0.12 - 0.05 * nb;
        const to = new T.Vector3(d[0] * rr, 2.2 + (DIAL_Y - 2.2) * nb, d[1] * rr);
        W.beamK += ((wick > 0.2 ? 1 : 0) - W.beamK) * Math.min(1, dt * 3);
        aimAt(W.beamMesh, from, to, 0.55);
        W.beamMesh.material.opacity = 0.16 * W.beamK * (north ? 0.45 : 1) * (view.whirlT && !rm ? 0.5 + 0.5 * Math.sin(t * 30) : 1);
        W.wallGlow.position.copy(to).multiplyScalar(0.985); W.wallGlow.material.opacity = 0.5 * W.beamK * (north ? 0.12 : 1);
        W.spot.position.copy(from); W.spot.target.position.copy(to); W.spot.target.updateMatrixWorld(); W.spot.intensity = 2.4 * W.beamK * (north ? 0.3 : 1);
        // the carvings answer the light: the one it lies on glows
        const lit = mod8(Math.round(a / (Math.PI / 4)));
        W.bays.forEach((b, k) => {
          const want = (k === lit ? 1 : 0) * W.beamK + (view.hover && view.hover.kind === 'bay' && view.hover.k === k ? 0.4 : 0) + (k === 0 && view.compassT && now - view.compassT < 6000 ? 0.5 + 0.5 * Math.sin(t * 5) : 0);
          b.glowK += (want - b.glowK) * Math.min(1, dt * 5);
          if (b.emb) b.emb.material.emissiveIntensity = 0.05 + 1.2 * b.glowK;
        });
        W.dialGlow.material.opacity = (lit === 0 && !north ? 0.35 : 0) * W.beamK + (north ? 0.05 : 0);
        // the coloured patches the glass throws round the dome
        W.patches.forEach((p, n) => {
          const pa = p.a - a * 1 + (rm ? 0 : t * 0.02), e = p.e, DR = R - 0.4;
          p.s.position.set(Math.sin(pa) * DR * Math.cos(e), WH + 0.3 + 0.82 * DR * Math.sin(e), -Math.cos(pa) * DR * Math.cos(e));
          p.s.material.opacity = 0.22 * wick * (view.whirlT && !rm ? 1.8 : 1);
        });
        // the five rays, from the prisms to the dial
        const rays = raysOn(), rayK = rays ? 1 : 0, full = aligned() || done;
        for (let i = 0; i < 5; i++) {
          const pm = W.prismMeshes[i];
          const src = new T.Vector3(); pm.q.getWorldPosition(src);
          const tp = trackPos(i, view.prismD[i]);
          const dst = v3(T, tp);
          aimAt(W.rays[i], src, dst, 1);
          W.rays[i].material.opacity = 0.5 * rayK * W.beamK;
          W.spots[i].position.set(tp[0], tp[1], tp[2] + 0.02);
          const onBand = rays && Math.abs(view.prismD[i] - BAND) < 0.12;
          W.spots[i].material.opacity = rayK * (onBand ? 0.6 : 0.75);
          W.spots[i].scale.setScalar(onBand ? 0.17 : 0.13);
          // a ray on the band shows its letter faintly; with all five on it, the five burn
          W.letters[i].material.opacity += ((onBand ? (full ? 1 : 0.3) : 0) - W.letters[i].material.opacity) * Math.min(1, dt * 6);
          // the ghosts of the rays, through the cracked lens: lower, on the six windows of the lintel
          const gs = answerSeen() && rays;
          const wl = W.winLetters[Math.min(5, i + (i >= 2 ? 1 : 0))];
          const gp = new T.Vector3(); wl.getWorldPosition(gp);
          aimAt(W.ghosts[i], src, gp, 0.8);
          const since = view.answerT ? (now - view.answerT) / 1000 : 9;
          W.ghosts[i].material.opacity = gs ? 0.35 * (since < 3 && !rm ? 0.6 + 0.4 * Math.sin(since * 9) : 0.7) * W.beamK : 0;
        }
        W.winLetters.forEach((m, k) => { const want = answerSeen() && rays ? 0.85 : 0; m.material.opacity += (want - m.material.opacity) * Math.min(1, dt * 3); });
        // the win: bolts, the drawer with the fragment, the door, the terrace
        const e = sinceWin(now);
        const boltK = done ? (e >= 99 ? 1 : clamp((e - 0.4) / 2.2, 0, 1)) : 0;
        W.bolts.forEach((b, n) => { const k = clamp(boltK * 5 - n, 0, 1); b.position.x = -k * 0.75; });
        const dr = done ? (e >= 99 ? 1 : clamp((e - 1.2) / 1.6, 0, 1)) : 0;
        W.drawer.position.x = 0.5 + ease(dr) * 0.22;
        // the glint: the moment the fragment, risen, turns its face to us and catches the light
        const GLINT = 5.25, gu = done && e < 99 ? (e - GLINT) / 0.75 : -1, glint = gu > 0 && gu < 1 ? Math.sin(Math.PI * Math.sqrt(gu)) : 0;
        if (W.shard) {
          // out of the drawer first, clear of the brass ring, then up into the light, turning until its glass faces the eye
          const out = ease(clamp((e - 3.3) / 0.7, 0, 1)), up = ease(clamp((e - 3.9) / 1.35, 0, 1));
          W.shard.visible = done && e < 99 && e > 1.2 && e < 10;
          W.shard.position.set(0.5 + ease(dr) * 0.22 + out * 0.4, 1.1 + up * 0.62, 0);
          const cp = W.camera.position, face = Math.atan2(cp.x - W.shard.position.x, cp.z - W.shard.position.z);
          W.shard.rotation.y = rm ? Math.PI / 2 : face + (1 - up) * 1.15 + (e > GLINT ? Math.sin((e - GLINT) * 0.9) * 0.22 : 0);
          W.shard.material.emissiveIntensity = 0.45 + 1.6 * glint;
          W.shardGlow.position.copy(W.shard.position);
          W.shardStar.position.set(W.shard.position.x + 0.05, W.shard.position.y + 0.08, W.shard.position.z + 0.05);
        }
        W.shardGlow.material.opacity = done && e > 1.4 && e < 10 ? 0.3 + 0.45 * glint : 0;
        W.shardStar.material.opacity = glint;
        W.shardStar.material.rotation = gu > 0 && gu < 1 ? 0.3 + gu * 0.6 : 0;
        W.shardStar.scale.setScalar(0.1 + 0.3 * glint);
        if (gu > 0 && gu < 1 && !W.glinted) {
          W.glinted = true;
          cue('shimmer', { deg: 8 });
          if (W.shard) puff({ x: W.shard.position.x, y: W.shard.position.y, z: W.shard.position.z }, 22, 0xfff0c8);
        } else if (gu < 0) W.glinted = false;
        const dk = done ? (e >= 99 ? 1 : clamp((e - 5.6) / 2.2, 0, 1)) : 0;
        W.doorOpen = dk;
        W.leaves[0].rotation.y = ease(dk) * 1.75; W.leaves[1].rotation.y = -ease(dk) * 1.75;
        W.doorLight.intensity = 1.2 * dk;
        W.noteGlow.material.opacity = done ? (0.25 + (rm ? 0 : 0.15 * Math.sin(t * 2))) * dk : 0;
        const outFog = ease(dk);
        if (W.fogIn && W.fogOut) {
          W.scene.fog.color.copy(W.fogIn).lerp(W.fogOut, outFog);
          W.scene.fog.near = 20 + 12 * outFog;
          W.scene.fog.far = 95 + 85 * outFog;
        }
        if (Math.abs(outFog - (W._envDoor == null ? -1 : W._envDoor)) > 0.04) {
          W._envDoor = outFog;
          try {
            if (window.EclipseAmbience) {
              if (window.EclipseAmbience.setEnv) window.EclipseAmbience.setEnv('amb_alpine_wind', outFog * 0.62, 0.8);
              if (window.EclipseAmbience.setRoomProfile) window.EclipseAmbience.setRoomProfile(outFog > 0.45 ? 'exterior' : 'stone_hall');
            }
          } catch (err) {}
        }
        W.torches.forEach((tc) => {
          const flk = rm ? 1 : 0.78 + 0.22 * Math.sin(t * 7 + tc.ph) * Math.sin(t * 3.1 + tc.ph);
          tc.s.material.opacity = 0.90 * flk;
          if (tc.base) tc.s.scale.setScalar(tc.base * (0.94 + 0.08 * flk));
        });
        if (W.obsHalo) W.obsHalo.material.opacity = (0.18 + (rm ? 0 : 0.06 * Math.sin(t * 2.2))) * outFog;
        if (W.obsWin) W.obsWin.material.opacity = (0.85 + (rm ? 0 : 0.12 * Math.sin(t * 5.7) * Math.sin(t * 2.9))) * outFog;
        if (W.gorgeMist) {
          W.gorgeMist.forEach((s) => {
            const u = s.userData;
            if (!rm) s.position.x = u.x + Math.sin(t * u.spd + u.ph) * u.amp;
            s.material.opacity = outFog * u.op * (rm ? 1 : 0.88 + 0.14 * Math.sin(t * 0.22 + u.ph));
          });
        }
        if (W.tSnowMat) {
          W.tSnowMat.opacity = outFog * 0.54;
          if (outFog > 0.05 && !rm && W.tFlakes) {
            const flk = W.tFlakes, posArr = W.tSnowPos, zMax = W.northZ - 1.2, zMin = W.northZ - 34.0;
            for (let i = 0; i < flk.length; i++) {
              const f = flk[i];
              f.y -= f.vy * dt;
              f.x += (f.vx + Math.sin(t * 0.65 + f.ph) * 0.35) * dt;
              f.z += Math.cos(t * 0.45 + f.ph) * 0.18 * dt;
              if (f.y < -3) f.y += 16;
              if (f.x > 18) f.x -= 36; else if (f.x < -18) f.x += 36;
              if (f.z > zMax) f.z = zMin + (f.z - zMax); else if (f.z < zMin) f.z = zMax - (zMin - f.z);
              posArr[i * 3] = f.x; posArr[i * 3 + 1] = f.y; posArr[i * 3 + 2] = f.z;
            }
            W.tSnowGeo.attributes.position.needsUpdate = true;
          }
        }
        if (W.sky && W.sky.uniforms && W.sky.uniforms.uTime) W.sky.uniforms.uTime.value = t;
        // Hermes at the gears, facing the lantern; after the win he walks out onto the terrace behind Aurelia
        if (W.hermes) {
          const h = W.hermes;
          // he sets off while the drawer opens, at a brisk walk (the kit plants his feet at any pace): the long way round the gallery
          // takes him through the north door late in the door shot, and he stands on the terrace when its shot begins
          const HEND = HERMES_END;
          if (done && e >= 1.6 && e < 99 && !W.hWalk) {
            const pts = pathTo([h.position.x, h.position.z], HEND);
            pts.splice(pts.length - 1, 0, [1.7, -R - 2.0]);   // out of the door he keeps to the right of Aurelia, not through her
            W.hWalk = 1; W.hPath = { pts, i: 1 };
          }
          // no walk to see (reduced motion, or the film skipped before he set off): he is simply out there
          if (done && e >= 99 && !W.hPath && Math.hypot(h.position.x - HEND[0], h.position.z - HEND[1]) > 0.05) { h.position.set(HEND[0], 0.02, HEND[1]); h.rotation.y = faceYaw(-4 - HEND[0], -40 - HEND[1]); }
          let walking = false;
          if (W.hPath) {
            const tp = W.hPath.pts[W.hPath.i], dx = tp[0] - h.position.x, dz = tp[1] - h.position.z, d = Math.hypot(dx, dz), st = dt * 2.9;
            if (d <= st) { h.position.x = tp[0]; h.position.z = tp[1]; W.hPath.i++; if (W.hPath.i >= W.hPath.pts.length) W.hPath = null; }
            else { h.position.x += dx / d * st; h.position.z += dz / d * st; }
            if (d > 1e-4) { h.rotation.y += shortTurn(h.rotation.y, faceYaw(dx, dz)) * Math.min(1, dt * 6); walking = true; }
          }
          const want = done && e > 5 ? faceYaw(-4 - h.position.x, -40 - h.position.z) : faceYaw(-h.position.x, -0.2 - h.position.z);
          if (!walking) h.rotation.y += shortTurn(h.rotation.y, want) * Math.min(1, dt * 3);
          const lp = new T.Vector3(0.35, 1.2, -0.25).applyMatrix4(h.matrixWorld);
          W.hermesLight.position.copy(lp);
        }
        if (W.aurelia) {
          steerAurelia(false, now);
          const moving = stepAurelia(dt);
          if (!moving) {
            const lookAt = done && e > 7 ? [0.4, -R - 9] : north ? [0, DIAL_Z] : [0, 0];
            W.aurelia.rotation.y += shortTurn(W.aurelia.rotation.y, faceYaw(lookAt[0] - W.aurelia.position.x, lookAt[1] - W.aurelia.position.z)) * Math.min(1, dt * 3);
          }
          W.aurelia.position.y = 0.02;
          if (W.aurelia.userData.update) W.aurelia.userData.update(t);
          if (W.aurelia.userData.lampAt) W.aurelia.userData.lampAt.getWorldPosition(W.lampLight.position);
        }
        W.ghost.material.opacity = 0.75 + (rm ? 0 : 0.1 * Math.sin(t * 1.3));
        // dust in the amber beam and round the lantern
        if (W.dust && !rm) {
          W.dustAcc += dt * (W.lowPower ? 6 : 12);
          const n = Math.floor(W.dustAcc); W.dustAcc -= n;
          for (let i = 0; i < n; i++) {
            const u = Math.random(), p = from.clone().lerp(to, u);
            W.dust.emit({ x: p.x + (Math.random() - 0.5) * u * 1.4, y: p.y + (Math.random() - 0.5) * u * 1.4, z: p.z + (Math.random() - 0.5) * u * 1.4 }, 1, { color: 0xffe0b0, size: [0.01, 0.026], speed: [0, 0.03], up: [-0.01, 0.02], gravity: 0, drag: 0.2, life: [2.5, 5], alpha: 0.35, fadeIn: 0.6, spread: 0.05 });
          }
        }
        if (W.fx) W.fx.frame(dt, W.camera);
        if (W.dust) W.dust.update(dt, W.camera, W.renderer);
        if (W.sparks) W.sparks.update(dt, W.camera, W.renderer);
        placeCamera(dt, now, false);
        placeMarks();
        if (eyeCovers(now)) return;
        if (W.fx) W.fx.render(W.scene, W.camera, dt); else W.renderer.render(W.scene, W.camera);
        if (W.adapt) W.adapt(dt); else if (P.fitSpeed) W.adapt = P.fitSpeed(W.renderer);
      }
      function frame(ts) {
        if (!W || modal.style.display === 'none') return;
        const dt = lastT ? Math.min(0.1, (ts - lastT) / 1000) : 0.016;   // real time down to 10 fps (springs below are substepped)
        lastT = ts;
        drawFrame(ts, dt);
        raf = requestAnimationFrame(frame);
      }
      function fit() {
        if (!W || !el.stage) return;
        const w = el.stage.clientWidth || 800, h = el.stage.clientHeight || 450;
        W.renderer.setSize(w, h, false);
        W.camera.aspect = w / Math.max(1, h);
        W.camera.updateProjectionMatrix();
      }

      // ---- The moments the scene acts out ----
      const react = (kind) => { if (W && W.fx && W.fx.gait) W.fx.gait.react(kind); };
      const aureliaDoes = (kind) => { if (W && W.aurelia && W.aurelia.userData.react) W.aurelia.userData.react(kind); };
      function subtitle(text, secs, kind) {
        if (!el.subtitle) return;
        el.subtitle.textContent = text;
        el.subtitle.classList.toggle('is-act', kind === 'act');
        el.subtitle.classList.add('is-on');
        clearTimeout(subtitle.t);
        subtitle.t = setTimeout(() => el.subtitle.classList.remove('is-on'), (secs || 4.5) * 1000);
      }
      function puff(pos, n, color) {
        if (!W || !W.sparks || reduced()) return;
        W.sparks.emit(pos, n, { color: color || 0xb8a890, size: [0.015, 0.04], speed: [0.1, 0.4], up: [-0.05, 0.2], gravity: -0.6, drag: 0.6, life: [0.8, 1.8], alpha: 0.6, fadeIn: 0.05, spread: 0.08 });
      }
      function sceneRock(dir) {
        view.rockT = performance.now(); view.rockDir = dir;
        eyeRock(dir);
        react('nod');
        puff({ x: 0.08, y: 1.45, z: 0.92 }, 14);
      }
      function sceneMiss() { react('worry'); aureliaDoes('shake'); if (W && W.fx) W.fx.shake.add(0.01); E.missT = performance.now(); }
      function sceneKey() { react('wonder'); subtitle('Hermes turns the little key. The gears slow down.', 4.2, 'act'); }
      function sceneWhirl() {
        view.whirlFrom = view.ringA; view.whirlT = reduced() ? 0 : performance.now();
        // without WebGL no frame ends the whirl: it ends by the clock
        if (!W && view.whirlT) setTimeout(() => { if (view.whirlT) { view.whirlT = 0; view.ringA = ringIdx * Math.PI / 4; render(); } }, 2700);
        react('flinch');
        puff({ x: 0.08, y: 1.5, z: 0.92 }, 30);
        if (W && W.fx) W.fx.shake.add(0.03);
        subtitle('The pin comes out. The drum spins on its own.', 4.8, 'act');
      }
      function sceneNorth() {
        view.northT = performance.now(); E.pulseT = view.northT;
        react('cheer'); aureliaDoes('nod');
        if (W && W.fx) { W.fx.shake.add(0.02); W.fx.triumph({ x: 0, y: DIAL_Y, z: DIAL_Z + 0.3 }, 0.5); }
        subtitle('The ring locks. The amber light runs out onto the terrace.', 5, 'act');
      }
      function sceneAligned() {
        view.alignT = performance.now(); E.bloomT = view.alignT;
        react('wonder'); aureliaDoes('offer');
        if (W && W.fx) W.fx.triumph({ x: 0, y: DIAL_Y, z: DIAL_Z + 0.3 }, 0.6);
      }
      function sceneWin() {
        view.winT = performance.now(); view.final = false; E.pulseT = view.winT;
        // the door, the drawer and the terrace are for the gallery: she steps back from the glass to see them, once the rose has
        // given its pulse of light (with reduced motion, once she has seen it glow)
        setTimeout(() => eyeClose(true), reduced() ? 700 : 1000);
        react('cheer');
        if (W && W.fx) W.fx.shake.add(0.02);
        view.endTimers.forEach(clearTimeout);
        view.endTimers = [
          setTimeout(() => { if (W && modal.style.display !== 'none' && W.fx) W.fx.triumph({ x: 0, y: 1.4, z: 0.75 }, 0.8); cue('altarOpen'); }, reduced() ? 0 : 2000),
          setTimeout(() => { if (modal.style.display !== 'none') cue('hatchOpen'); }, reduced() ? 0 : 6200)
        ];
      }

      // ---- The eye-piece: she puts her eye to the glass, and the whole window becomes the kaleidoscope ----
      // The pattern is drawn from the real state of the lantern. The ring turns it (and tumbles the coloured glass); each prism
      // owns one ring of eight petals, and the two halves of every petal stand apart by as many notches as its ray stands off
      // the golden band. A twist of the hand anywhere turns the ring (or rocks it, while the pin holds it); a drag on a petal
      // turns its prism. Nothing here spells the word: the passage dial does, as it does in the gallery.
      const TAU = Math.PI * 2, STEP = Math.PI / 4;
      const PETAL_STEP = 6 * Math.PI / 180;        // how far half a petal stands off its seat for one notch
      const HAND_STEP = 12 * Math.PI / 180;        // how far the hand turns for one notch: a fine gear, like a vernier
      const ringAt = (i) => 0.33 + i * 0.125;      // where the petals of prism i sit, as a part of the radius
      const stagger = (i) => (i % 2) * (STEP / 2); // every other ring sits in the gaps of its neighbours, like a rose
      const petalWide = (i) => 0.044 + i * 0.009;  // half the width of a whole petal of ring i, as a part of the radius
      const E = { open: false, openAt: 0, node: null, canvas: null, ctx: null, wedge: null, wctx: null, toggle: null, act: null, cap: null, hideT: 0,
        low: (navigator.hardwareConcurrency || 4) <= 4, w: 0, h: 0, dpr: 1, cx: 0, cy: 0, R: 1, L: 1, wh: 1, ix: 0, iy: 0, ir: 1,
        rot: RING_START * STEP, rv: 0, glide: false, po: [0, 0, 0, 0, 0], pv: [0, 0, 0, 0, 0], la: [0, 0, 0, 0, 0], drift: 0, calm: 0, lit: 0,
        drag: null, raf: 0, last: 0, trueT: [0, 0, 0, 0, 0], missT: 0, bloomT: 0, pulseT: 0, rockT: 0, shrink: 0, dust: [], chips: null, lesson: '', lessonT: 0 };
      const EYE_TEXT = {
        rock: 'Twist the glass one way, then the other.',
        ring: 'Twist the glass, and the ring turns with your hand.',
        petal: 'Drag a petal round until its two halves close.'
      };
      function eyeBuild() {
        if (E.node || !el.stage) return;
        const n = document.createElement('div');
        n.className = 'lantern-eye'; n.id = 'lantern-eye'; n.hidden = true;
        n.setAttribute('role', 'group');
        n.setAttribute('aria-label', 'Looking through the lantern. A twist turns the ring, and a drag on a petal turns its prism. The arrow keys work as they do in the gallery.');
        n.innerHTML = '<canvas class="lantern-eye-canvas" aria-hidden="true"></canvas>'
          + '<button type="button" class="lantern-eye-act" hidden></button>'
          + '<div class="lantern-eye-cap" aria-hidden="true"></div>';
        el.stage.insertBefore(n, el.marks ? el.marks.nextSibling : null);
        E.node = n; E.canvas = n.querySelector('canvas'); E.ctx = E.canvas.getContext('2d');
        E.act = n.querySelector('.lantern-eye-act'); E.cap = n.querySelector('.lantern-eye-cap');
        E.wedge = document.createElement('canvas'); E.wctx = E.wedge.getContext('2d');
        const t = document.createElement('button');
        t.type = 'button'; t.className = 'chasm3d-btn lantern-eye-toggle'; t.id = 'btn-lantern-eye';
        t.setAttribute('aria-pressed', 'false');
        el.stage.appendChild(t);
        E.toggle = t;
        t.addEventListener('click', () => { if (E.open) eyeClose(); else eyeOpen(); });
        E.act.addEventListener('click', () => { const a = E.act.dataset.act; if (a === 'lift') liftPin(false); else if (a === 'rest') rest(); });
        E.canvas.addEventListener('pointerdown', eyeDown);
        E.canvas.addEventListener('pointermove', eyeMove);
        E.canvas.addEventListener('pointerup', eyeUp);
        E.canvas.addEventListener('pointercancel', eyeUp);
        E.canvas.addEventListener('lostpointercapture', eyeUp);
        if ('ResizeObserver' in window) new ResizeObserver(() => { if (E.open) eyeFit(); }).observe(el.stage);
        // the glass: chips of colour, each with its own slow way of tumbling
        let s = 2707;
        const rnd = () => { s = (s + 0x6D2B79F5) | 0; let v = Math.imul(s ^ (s >>> 15), 1 | s); v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v; return ((v ^ (v >>> 14)) >>> 0) / 4294967296; };
        const cols = ['#ff6b5a', '#ffa94d', '#ffe066', '#8ce99a', '#74c0fc', '#b197fc', '#f783ac'];
        E.chips = [];
        for (let k = 0; k < (E.low ? 26 : 38); k++) {
          E.chips.push({ u: Math.pow(rnd(), 0.75), a: rnd(), s: 0.05 + rnd() * 0.1, c: cols[k % cols.length], sp: (rnd() - 0.5) * 2.4, p1: rnd() * TAU, p2: rnd() * TAU,
            k1: 0.5 + rnd(), k2: 0.4 + rnd() * 0.8, n: k % 3 === 0 ? 4 : 3, al: 0.26 + rnd() * 0.3 });
        }
      }
      function eyeFit() {
        if (!E.node || !el.stage) return;
        const w = el.stage.clientWidth || 800, h = el.stage.clientHeight || 450;
        E.w = w; E.h = h; E.dpr = Math.min(window.devicePixelRatio || 1, E.low ? 1 : 1.5);
        E.canvas.width = Math.round(w * E.dpr); E.canvas.height = Math.round(h * E.dpr);
        if (w / h > 1.15) {            // a wide window: the rose in the middle, the place where the light falls in the corner
          E.cx = w / 2; E.cy = h / 2; E.R = Math.max(60, Math.min(w, h) / 2 - 22);
          // deep in the corner, its name under it, and clear of the rose by 16 px: a smaller inset first, a smaller rose last
          E.ir = clamp(E.R * 0.27, 54, 100); E.capBelow = true;
          const clear = () => { E.ix = w - E.ir - 16; E.iy = h - E.ir - 30; return Math.hypot(E.ix - E.cx, E.iy - E.cy) - E.R - E.ir - 7; };
          while (clear() < 16 && E.ir > 54) E.ir -= 2;
          const gap = clear(); if (gap < 16) E.R = Math.max(60, E.R - (16 - gap));
        } else {                       // a tall window: the rose above, the place where the light falls below it
          E.capBelow = false;
          E.ir = clamp(w * 0.175, 48, 78);
          E.R = Math.max(60, Math.min(w / 2 - 8, (h - 8 - 28 - 2 * E.ir - 62) / 2));
          E.cx = w / 2; E.cy = 8 + E.R; E.ix = w / 2; E.iy = h - 62 - E.ir;
        }
        E.L = Math.ceil(Math.max(Math.hypot(E.cx, E.cy), Math.hypot(w - E.cx, E.cy), Math.hypot(E.cx, h - E.cy), Math.hypot(w - E.cx, h - E.cy))) + 4;
        E.rim = clamp(E.R * 0.068, 20, 28);
        E.wh = Math.ceil(E.L * Math.tan(Math.PI / 8)) + 6;
        E.wedge.width = Math.round((E.L + 6) * E.dpr); E.wedge.height = Math.round(E.wh * E.dpr);
        const d = Math.round(clamp(E.R * 0.34, 56, 96));
        E.act.style.left = E.cx + 'px'; E.act.style.top = E.cy + 'px'; E.act.style.setProperty('--d', d + 'px');
        E.node.classList.toggle('is-tall', w / h <= 1.15);
        E.cap.style.top = w / h <= 1.15 ? Math.round(E.cy + E.R * 0.7) + 'px' : '';
      }
      function eyeSnap() {
        E.rot = ringIdx * STEP; E.rv = 0; E.glide = false; E.drag = null;
        for (let i = 0; i < 5; i++) { E.po[i] = prisms[i] - BAND; E.pv[i] = 0; E.la[i] = raysOn() && prisms[i] === BAND ? 1 : 0; }
        E.calm = eyeCalm(); E.dust = [];
      }
      const eyeCovers = (now) => E.open && now - E.openAt > 420;
      const eyeCalm = () => (isDone() ? 1 : raysOn() ? prisms.filter((v) => v === BAND).length / 5 : 0);
      function eyeOpen() {
        eyeBuild();
        if (E.open || !E.node || modal.style.display === 'none' || (cine && cine.active) || (el.howto && !el.howto.hidden) || lessonOn() || rig.open || terr.open) return false;
        E.open = true; E.openAt = performance.now();
        clearTimeout(E.hideT);
        E.node.hidden = false;
        eyeFit(); eyeSnap();
        void E.node.offsetWidth;
        E.node.classList.add('is-open');
        el.stage.classList.add('is-eye');
        if (!snd('lens_slide', { volume: 0.6 })) cue('lens');
        E.last = 0; cancelAnimationFrame(E.raf);
        eyeSync();
        eyeDraw(E.openAt, 0.016);
        E.raf = requestAnimationFrame(eyeFrame);
        return true;
      }
      function eyeClose(quiet) {
        if (!E.open) return false;
        E.open = false; E.drag = null;
        cancelAnimationFrame(E.raf);
        E.node.classList.remove('is-open');
        el.stage.classList.remove('is-eye');
        E.canvas.classList.remove('is-grab');
        clearTimeout(E.hideT);
        E.hideT = setTimeout(() => { if (!E.open && E.node) E.node.hidden = true; }, reduced() ? 0 : 340);
        if (!quiet && !snd('lens_slide', { volume: 0.45, rate: 0.85 })) cue('lens');
        eyeSync();
        return true;
      }
      // what the ghost hand has to teach now, if anything
      function eyeLesson() {
        if (!E.open || isDone() || view.whirlT) return '';
        if (!pinOut()) return get(KEYS.gesture) === 'true' || loose() ? '' : 'rock';
        if (!northSet()) return get(KEYS.gesture) === 'true' ? '' : 'ring';
        return get(KEYS.petal) === 'true' || aligned() || !raysOn() ? '' : 'petal';
      }
      function eyeSync() {
        if (!E.node) return;
        const label = E.open ? '↩ Step back' : '👁 Look through the lantern';
        if (E.toggle.textContent !== label) E.toggle.textContent = label;
        E.toggle.setAttribute('aria-pressed', String(E.open));
        E.toggle.classList.toggle('is-call', !E.open && !isDone() && get(KEYS.gesture) !== 'true');
        const act = E.open && !view.whirlT && !isDone() ? (!pinOut() ? (loose() ? 'lift' : '') : !northSet() ? 'rest' : '') : '';
        if ((E.act.dataset.act || '') !== act) {
          E.act.dataset.act = act;
          E.act.hidden = !act;
          E.act.innerHTML = act === 'lift' ? '<b aria-hidden="true">✋</b><span>Lift the pin</span>' : act === 'rest' ? '<b aria-hidden="true">✦</b><span>Rest here</span>' : '';
          E.act.setAttribute('aria-label', act === 'lift' ? 'Lift out the iron pin' : 'Let the light rest here');
        }
        const lesson = eyeLesson();
        if (lesson !== E.lesson) {
          E.lesson = lesson; E.lessonT = performance.now();
          if (lesson) E.cap.textContent = EYE_TEXT[lesson];
          E.cap.classList.toggle('is-on', !!lesson);
        }
      }
      // she did it with her own hand: the ghost hand has nothing left to show
      function eyeDid(kind) {
        if (kind === 'petal' && get(KEYS.petal) !== 'true') set(KEYS.petal, 'true');
        if (get(KEYS.gesture) !== 'true') set(KEYS.gesture, 'true');
        eyeSync();
      }
      function eyeTrue(i) { E.trueT[i] = performance.now(); }
      function eyeRock(dir) {
        E.rockT = performance.now();
        if (!E.open || reduced()) return;
        if (!E.drag) E.rv += dir * 1.1;
        for (let k = 0; k < 16; k++) E.dust.push({ x: (Math.random() - 0.5) * E.R * 0.3, y: (Math.random() - 0.5) * E.R * 0.12, vx: (Math.random() - 0.5) * 30 + dir * 18, vy: 10 + Math.random() * 50, t: 0, life: 0.9 + Math.random() * 0.9 });
      }

      // ---- the hand on the glass ----
      function eyePoint(e) {
        const r = E.canvas.getBoundingClientRect(), x = e.clientX - r.left - E.cx, y = e.clientY - r.top - E.cy;
        return { x, y, r: Math.hypot(x, y), a: Math.atan2(y, x), px: e.clientX - r.left, py: e.clientY - r.top };
      }
      // where the middle of one half of a petal is: ring i, petal k, half s (+1 the half that leans clockwise, -1 its twin)
      function eyeLobe(i, k, s) {
        const a = E.rot - Math.PI / 2 + k * STEP + stagger(i) + s * (E.po[i] * PETAL_STEP + 0.45 * petalWide(i) / ringAt(i)), r = E.R * ringAt(i);
        return { i, k, s, a, x: Math.cos(a) * r, y: Math.sin(a) * r };
      }
      function eyeHit(p) {
        let best = null, bd = 1e9;
        for (let i = 0; i < 5; i++) for (let k = 0; k < 8; k++) for (let s = -1; s <= 1; s += 2) {
          const l = eyeLobe(i, k, s), d = Math.hypot(l.x - p.x, l.y - p.y);
          if (d < bd) { bd = d; best = l; }
        }
        if (best && bd <= Math.max(24, E.R * 0.085)) {
          const tw = eyeLobe(best.i, (best.k + best.s + 8) % 8, -best.s);
          best.twin = Math.abs(Math.hypot(tw.x - p.x, tw.y - p.y) - bd) < Math.max(10, E.R * 0.04);
          return best;
        }
        // between two petals: the ring of petals at that distance from the heart, by its nearest half
        const gap = E.R * 0.125, f = (p.r / E.R - ringAt(0)) / 0.125, i = Math.round(f);
        if (i < 0 || i > 4 || Math.abs(f - i) * gap > Math.max(gap * 0.5, 16)) return null;
        best = null; bd = 1e9;
        for (let k = 0; k < 8; k++) for (let s = -1; s <= 1; s += 2) {
          const l = eyeLobe(i, k, s), d = Math.hypot(l.x - p.x, l.y - p.y);
          if (d < bd) { bd = d; best = l; }
        }
        return best;
      }
      function eyeDetents() {
        if (!pinOut() || northSet() || view.whirlT) return 0;
        let n = 0;
        while (E.rot - ringIdx * STEP > STEP * 0.56 && n < 16) { turnRing(1); n++; }
        while (ringIdx * STEP - E.rot > STEP * 0.56 && n < 16) { turnRing(-1); n++; }
        return n;
      }
      function eyeDown(e) {
        if (!E.open || E.drag || view.whirlT || (cine && cine.active)) return;
        if (e.button != null && e.button > 0) return;
        const p = eyePoint(e);
        e.preventDefault();
        const d = { id: e.pointerId, kind: isDone() || (northSet() && !raysOn()) ? 'locked' : !pinOut() ? 'rock' : !northSet() ? 'ring' : 'prism', a: p.r >= 14 ? p.a : null, acc: 0, rot0: E.rot, hist: [], fired: 0, ext: 0 };
        if (d.kind === 'prism') {
          const h = eyeHit(p);
          if (h) { d.i = h.i; d.s = h.s; d.twin = !!h.twin; d.o0 = E.po[h.i]; sel = h.i; paintPrisms(); } else d.kind = 'locked';
        }
        E.drag = d; E.glide = false; E.rv = 0;
        try { E.canvas.setPointerCapture(e.pointerId); } catch (err) {}
        E.canvas.classList.add('is-grab');
        if (el.stage) el.stage.focus({ preventScroll: true });
      }
      function eyeMove(e) {
        const d = E.drag;
        if (!d || d.id !== e.pointerId) return;
        const p = eyePoint(e);
        if (p.r < 14) return;                       // too near the heart to say which way the hand turns
        if (d.a == null) { d.a = p.a; return; }
        let da = p.a - d.a;
        while (da > Math.PI) da -= TAU;
        while (da < -Math.PI) da += TAU;
        d.a = p.a; d.acc += da;
        const now = performance.now();
        d.hist.push([now, d.acc]);
        while (d.hist.length > 2 && now - d.hist[0][0] > 90) d.hist.shift();
        if (d.kind === 'ring') {
          E.rot = d.rot0 + d.acc;                   // the glass under her hand, turn for turn
          if (eyeDetents()) eyeDid('ring');
        } else if (d.kind === 'rock') {
          E.rot = d.rot0 + 0.11 * Math.tanh(d.acc / 0.4);   // the pin lets the ring give a finger's width, no more
          if (loose()) return;
          const TH = 0.2;
          if (!d.fired) {
            if (Math.abs(d.acc) > TH) { d.fired = d.acc > 0 ? 1 : -1; d.ext = d.acc; rock(d.fired); eyeDid('ring'); }
          } else if ((d.acc - d.ext) * d.fired > 0) d.ext = d.acc;
          else if ((d.ext - d.acc) * d.fired > TH) { d.fired = -d.fired; d.ext = d.acc; rock(d.fired); }
        } else if (d.kind === 'prism') {
          if (d.twin && Math.abs(d.acc) > 0.03) { d.twin = false; if (Math.abs(d.o0 + d.s * d.acc / HAND_STEP) > BAND) d.s = -d.s; }
          let o = d.o0 + d.s * d.acc / HAND_STEP;
          if (o > BAND) o = BAND + 0.28 * Math.tanh((o - BAND) / 0.6);
          else if (o < -BAND) o = -BAND - 0.28 * Math.tanh((-BAND - o) / 0.6);
          E.po[d.i] = o; E.pv[d.i] = 0;
          let n = 0;
          while (o - (prisms[d.i] - BAND) > 0.56 && n < 7) { turnPrism(d.i, 1); n++; }
          while ((prisms[d.i] - BAND) - o > 0.56 && n < 7) { turnPrism(d.i, -1); n++; }
          if (n) eyeDid('petal');
        } else E.rot = d.rot0 + 0.045 * Math.tanh(d.acc / 0.3);   // locked: it gives a hair and comes back
      }
      function eyeUp(e) {
        const d = E.drag;
        if (!d || d.id !== e.pointerId) return;
        E.drag = null;
        E.canvas.classList.remove('is-grab');
        if (d.kind === 'ring' && !reduced()) {      // a flick carries the ring on, arch after arch, until the brass slows it
          const h = d.hist;
          let v = 0;
          if (h.length >= 2 && performance.now() - h[h.length - 1][0] < 80) { const dt = (h[h.length - 1][0] - h[0][0]) / 1000; if (dt > 0.012) v = (h[h.length - 1][1] - h[0][1]) / dt; }
          E.rv = clamp(v, -11, 11);
          E.glide = Math.abs(E.rv) > 2.6;
        }
      }
      function eyeStep(dt, now) {
        const rm = reduced(), d = E.drag;
        if (view.whirlT) {
          if (!W) { const u = clamp((now - view.whirlT) / 2600, 0, 1); view.ringA = view.whirlFrom + (ringIdx * STEP - view.whirlFrom) * (1 - Math.pow(1 - u, 3)); }
          E.rot = view.ringA; E.rv = 0; E.glide = false;
        } else if (!d || d.kind === 'prism') {
          const target = ringIdx * STEP;
          if (rm) { E.rot = target; E.rv = 0; E.glide = false; }
          else if (E.glide) {
            E.rot += E.rv * dt; E.rv *= Math.exp(-dt * 2.4);
            eyeDetents();
            if (Math.abs(E.rv) < 1.5 || !pinOut() || northSet()) E.glide = false;
          } else for (let k = Math.ceil(dt / 0.016), h = dt / k; k > 0; k--) { E.rv += (-110 * (E.rot - target) - 14 * E.rv) * h; E.rot += E.rv * h; }
        }
        for (let i = 0; i < 5; i++) {
          const target = prisms[i] - BAND;
          if (!(d && d.kind === 'prism' && d.i === i)) {
            if (rm) { E.po[i] = target; E.pv[i] = 0; }
            else for (let k = Math.ceil(dt / 0.016), h = dt / k; k > 0; k--) { E.pv[i] += (-170 * (E.po[i] - target) - 15 * E.pv[i]) * h; E.po[i] += E.pv[i] * h; }
          }
          const on = raysOn() && Math.abs(E.po[i]) < 0.14 && target === 0;
          E.la[i] = rm ? (on ? 1 : 0) : E.la[i] + ((on ? 1 : 0) - E.la[i]) * Math.min(1, dt * 6);
        }
        const calm = eyeCalm();
        E.calm = rm ? calm : E.calm + (calm - E.calm) * Math.min(1, dt * 2.5);
        const litWant = !pinOut() ? 0.55 : northSet() ? 1 : 0.75;
        E.lit += (litWant - E.lit) * Math.min(1, dt * 3);
        if (!rm) E.drift += dt * 0.2 * (1 - E.calm) * (view.whirlT ? 6 : 1);
        if (E.dust.length) {
          E.dust.forEach((p) => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; });
          E.dust = E.dust.filter((p) => p.t < p.life);
        }
      }

      // ---- the picture in the glass ----
      function eyeLeaf(g, r, len, wid, side) {
        // half of a petal: its straight edge lies on the petal's own line, and it bellies out to one side
        g.beginPath();
        g.moveTo(r - len / 2, 0);
        g.bezierCurveTo(r - len / 5, side * wid * 1.3, r + len / 4, side * wid * 1.15, r + len / 2, 0);
        g.closePath();
      }
      function eyeWedge(tum) {
        const g = E.wctx, L = E.L, R = E.R, A = Math.PI / 8;
        g.setTransform(E.dpr, 0, 0, E.dpr, 3 * E.dpr, 3 * E.dpr);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        g.clearRect(-3, -3, L + 6, E.wh);
        g.save();
        g.beginPath(); g.moveTo(-2, -1); g.lineTo(L + 1, -1); g.lineTo(L + 1, (L + 1) * Math.tan(A) + 1); g.lineTo(-2, 1); g.closePath(); g.clip();
        const bg = g.createRadialGradient(0, 0, 0, 0, 0, L);
        bg.addColorStop(0, '#4a2a10'); bg.addColorStop(Math.min(0.9, 0.3 * R / L), '#26142c'); bg.addColorStop(Math.min(0.95, R / L), '#140b20'); bg.addColorStop(1, '#07050d');
        g.fillStyle = bg; g.fillRect(-3, -3, L + 6, E.wh + 3);
        g.globalCompositeOperation = 'lighter';
        const far = L / R - 0.1, gain = E.lit * (northSet() ? 0.62 : 1) * (1 - 0.3 * E.calm);
        E.chips.forEach((c) => {
          const rr = (0.1 + c.u * far + 0.05 * Math.sin(tum * c.k1 + c.p1)) * R, ph = (c.a * 1.3 - 0.15 + 0.3 * Math.sin(tum * c.k2 + c.p2)) * A;
          const x = Math.cos(ph) * rr, y = Math.sin(ph) * rr, sz = c.s * R * (0.8 + 0.5 * rr / R), rot = tum * c.sp + c.p1;
          g.globalAlpha = c.al * gain * (rr > R ? 0.6 : 1);
          g.fillStyle = c.c;
          g.beginPath();
          for (let k = 0; k < c.n; k++) { const a = rot + k * TAU / c.n, q = k % 2 && c.n === 4 ? 0.6 : 1; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * sz * q, y + Math.sin(a) * sz * q); }
          g.closePath(); g.fill();
        });
        g.restore();
      }
      function eyeDraw(now, dt) {
        const g = E.ctx;
        if (!g || !E.w) return;
        const t = now / 1000, rm = reduced(), w = E.w, h = E.h, cx = E.cx, cy = E.cy, R = E.R, done = isDone(), out = pinOut(), north = raysOn(), d = E.drag;   // (the prisms' rays only once the terrace is walked)
        const since = (t0) => (t0 ? (now - t0) / 1000 : 99);
        const miss = since(E.missT), shake = miss < 0.4 && !rm ? Math.sin(miss * 60) * 0.012 * (1 - miss / 0.4) : 0;
        const rot = E.rot + shake - Math.PI / 2;
        eyeWedge(E.rot * 1.7 + E.drift);
        g.setTransform(E.dpr, 0, 0, E.dpr, 0, 0);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        g.fillStyle = '#07050d'; g.fillRect(0, 0, w, h);
        // the glass, sixteen times: eight sides, and each side with its own reflection
        g.save();
        g.translate(cx, cy); g.rotate(rot);
        const ww = E.wedge.width / E.dpr, wh = E.wedge.height / E.dpr;
        for (let k = 0; k < 8; k++) {
          g.drawImage(E.wedge, -3, -3, ww, wh);
          g.scale(1, -1); g.drawImage(E.wedge, -3, -3, ww, wh); g.scale(1, -1);
          g.rotate(STEP);
        }
        // the lines where the mirrors meet
        g.strokeStyle = 'rgba(255,240,210,0.07)'; g.lineWidth = 1;
        g.beginPath();
        for (let k = 0; k < 16; k++) { const a = k * STEP / 2; g.moveTo(Math.cos(a) * R * 0.2, Math.sin(a) * R * 0.2); g.lineTo(Math.cos(a) * E.L, Math.sin(a) * E.L); }
        g.stroke();
        // the amber light: from the flame, through the amber side, toward the arch it lies on
        g.globalCompositeOperation = 'lighter';
        const beam = g.createRadialGradient(0, 0, R * 0.1, 0, 0, R);
        beam.addColorStop(0, 'rgba(255,190,96,0.34)'); beam.addColorStop(1, 'rgba(255,176,80,0.1)');
        g.fillStyle = beam; g.globalAlpha = (north ? 0.5 : 1) * (view.whirlT && !rm ? 0.6 + 0.4 * Math.sin(t * 30) : 1);
        g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R - E.rim - 2, -0.2, 0.2); g.closePath(); g.fill();
        // the five rings of petals, one for each prism: stained glass, each half with its own lead line
        const bloom = since(E.bloomT), pz = since(E.pulseT), PZ = rm ? 1.2 : 0.95;
        // the pulse of the rose, when the light comes to rest on the lily (and again when the dial takes the word): a fast rise, a slow
        // fall; with reduced motion, a still glow
        const pk = pz >= PZ ? 0 : rm ? 0.55 : pz < 0.12 ? pz / 0.12 : Math.pow(1 - (pz - 0.12) / (PZ - 0.12), 1.5);
        for (let i = 0; i < 5; i++) {
          const o = view.whirlT && !rm ? Math.sin(t * (9 + i * 2.3) + i) * 3 : E.po[i];
          const r = R * ringAt(i), len = R * 0.19, wid = R * petalWide(i), isTrue = north && prisms[i] === BAND && Math.abs(o) < 0.2;
          const held = d && d.kind === 'prism' && d.i === i, pulse = since(E.trueT[i]);
          const live = north ? (isTrue ? 1 : held ? 1 : 0.8 + (rm ? 0 : 0.08 * Math.sin(t * (2.3 + i * 0.4) + i))) * (d && d.kind === 'prism' && !held ? 0.55 : 1) : 0.22;
          if (north && !done && !isTrue) {           // the seats: where each petal belongs, drawn in gold
            g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
            g.strokeStyle = 'rgba(255,232,160,' + (held ? 0.95 : 0.6) + ')'; g.lineWidth = held ? 2 : 1.4; g.setLineDash([4, 4]);
            for (let k = 0; k < 8; k++) {
              g.save(); g.rotate(k * STEP + stagger(i));
              g.beginPath(); g.moveTo(r - len / 2, 0);
              g.bezierCurveTo(r - len / 5, wid * 1.3, r + len / 4, wid * 1.15, r + len / 2, 0);
              g.bezierCurveTo(r + len / 4, -wid * 1.15, r - len / 5, -wid * 1.3, r - len / 2, 0);
              g.stroke(); g.restore();
            }
            g.setLineDash([]);
          }
          for (let k = 0; k < 8; k++) {
            const base = k * STEP + stagger(i), jit = !north || isTrue || rm || held ? 0 : 0.014 * Math.sin(t * (1.7 + i * 0.31) + k * 1.9);
            for (let s = -1; s <= 1; s += 2) {
              g.save();
              g.rotate(base + s * (o * PETAL_STEP + jit));
              if (isTrue) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.3; g.fillStyle = COLORS[i]; eyeLeaf(g, r, len * 1.3, wid * 1.6, s); g.fill(); }
              g.globalCompositeOperation = 'source-over';
              g.globalAlpha = live * (isTrue ? 0.96 : 0.74); g.fillStyle = COLORS[i]; eyeLeaf(g, r, len, wid, s); g.fill();
              if (north) { g.globalAlpha = live * (isTrue ? 0.0 : 0.6); g.strokeStyle = '#fff6dc'; g.lineWidth = 1.1; g.stroke(); }
              if (isTrue) { g.globalAlpha = 0.55; g.fillStyle = '#fff6dc'; eyeLeaf(g, r, len * 0.56, wid * 0.36, s); g.fill(); }
              g.restore();
            }
          }
          g.globalCompositeOperation = 'lighter';
          if (pulse < 0.9 && !rm) {                  // a prism sits true: its ring answers
            g.globalAlpha = (1 - pulse / 0.9) * 0.7; g.strokeStyle = COLORS[i]; g.lineWidth = 3 + pulse * 14;
            g.beginPath(); g.arc(0, 0, r + pulse * R * 0.05, 0, TAU); g.stroke();
          }
          if (!held && i === sel && north && !done && document.activeElement === el.stage) {   // the prism the arrow keys hold
            g.globalAlpha = 0.5; g.strokeStyle = COLORS[i]; g.lineWidth = 1; g.setLineDash([3, 5]);
            g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.setLineDash([]);
          }
        }
        // the flame at the heart
        const fl = rm ? 1 : 0.92 + 0.08 * Math.sin(t * 11) * Math.sin(t * 4.3);
        const heart = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.26);
        heart.addColorStop(0, 'rgba(255,244,216,0.95)'); heart.addColorStop(0.28, 'rgba(255,200,120,0.6)'); heart.addColorStop(1, 'rgba(255,170,80,0)');
        g.globalAlpha = fl; g.fillStyle = heart; g.beginPath(); g.arc(0, 0, R * 0.26, 0, TAU); g.fill();
        if (bloom < 1.6 && !rm) {                    // the rose closes: one breath of gold over the whole glass
          const b = g.createRadialGradient(0, 0, 0, 0, 0, R);
          b.addColorStop(0, 'rgba(255,240,200,0.9)'); b.addColorStop(1, 'rgba(255,200,120,0)');
          g.globalAlpha = (1 - bloom / 1.6) * 0.55; g.fillStyle = b; g.beginPath(); g.arc(0, 0, R * (0.5 + bloom * 0.4), 0, TAU); g.fill();
        }
        if (pk > 0) {                                // the rose sits true on the lily and answers with one pulse of light
          const f = g.createRadialGradient(0, 0, 0, 0, 0, R);
          f.addColorStop(0, 'rgba(255,248,222,0.95)'); f.addColorStop(0.45, 'rgba(255,214,140,0.5)'); f.addColorStop(1, 'rgba(255,190,96,0)');
          g.globalAlpha = 0.7 * pk; g.fillStyle = f; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
          g.globalAlpha = 0.85 * pk; g.strokeStyle = '#ffe2a0'; g.lineWidth = 1.6;   // the sixteen seams of the mirrors run with gold
          g.beginPath();
          for (let k = 0; k < 16; k++) { const a = k * STEP / 2; g.moveTo(Math.cos(a) * R * 0.12, Math.sin(a) * R * 0.12); g.lineTo(Math.cos(a) * (R - E.rim), Math.sin(a) * (R - E.rim)); }
          g.stroke();
          if (!rm) {                                 // and a wave of light runs from the heart out to the rim
            const u = pz / PZ;
            g.globalAlpha = 0.75 * (1 - u); g.strokeStyle = '#ffd890'; g.lineWidth = 3 + 9 * (1 - u);
            g.beginPath(); g.arc(0, 0, R * (0.18 + 0.78 * ease(u)), 0, TAU); g.stroke();
          }
        }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        // the toothed brass ring turns with the glass
        g.strokeStyle = '#c99a3b'; g.lineWidth = 2;
        g.beginPath();
        for (let k = 0; k < 72; k++) { const a = k * TAU / 72; g.moveTo(Math.cos(a) * (R + 1), Math.sin(a) * (R + 1)); g.lineTo(Math.cos(a) * (R + 6), Math.sin(a) * (R + 6)); }
        g.stroke();
        g.fillStyle = '#ffe9a8'; g.beginPath(); g.moveTo(R - E.rim - 3, 0); g.lineTo(R - E.rim - 14, -6); g.lineTo(R - E.rim - 14, 6); g.closePath(); g.fill();
        g.restore();

        // Part I: the iron pin lies across the gears, a shadow over the heart
        if (!out || W && W.pinUp < 0.97 && out && !rm) {
          const up = out ? 1 : loose() ? 0.45 : pinStage() * 0.1, rk = since(E.rockT), wob = rk < 0.9 && !rm ? Math.sin(rk * 22) * 0.1 * Math.exp(-rk * 4) : 0;
          g.save(); g.translate(cx, cy - up * R * 0.07); g.rotate(-0.42 + wob + rocks * 0.07);
          g.globalAlpha = out ? 0.4 : 1;
          g.strokeStyle = 'rgba(8,6,8,0.92)'; g.lineCap = 'round'; g.lineWidth = Math.max(5, R * 0.035);
          g.beginPath(); g.moveTo(-R * 0.2, 0); g.lineTo(R * 0.17, 0); g.stroke();
          g.lineWidth = Math.max(3, R * 0.02); g.beginPath(); g.arc(R * 0.215, 0, R * 0.045, 0, TAU); g.stroke();
          if (loose() && !out) { g.strokeStyle = 'rgba(255,224,160,' + (0.5 + (rm ? 0 : 0.3 * Math.sin(t * 4))) + ')'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-R * 0.2, -4); g.lineTo(R * 0.17, -4); g.stroke(); }
          g.restore();
        }
        if (E.dust.length) {
          g.fillStyle = '#d8c8a8';
          E.dust.forEach((p) => { g.globalAlpha = 0.7 * (1 - p.t / p.life); g.beginPath(); g.arc(cx + p.x, cy + p.y, 1.6, 0, TAU); g.fill(); });
          g.globalAlpha = 1;
        }

        // outside the eye-piece the glass goes on, darker; the gallery's eight arches stand round the rim, each with its carving
        g.fillStyle = 'rgba(5,3,9,0.6)';
        g.beginPath(); g.rect(0, 0, w, h); g.arc(cx, cy, R + 7, 0, TAU, true); g.fill('evenodd');
        if (miss < 0.4) { g.fillStyle = 'rgba(60,0,0,' + (0.3 * (1 - miss / 0.4)).toFixed(3) + ')'; g.fillRect(0, 0, w, h); }
        const rim = E.rim, rimR = R - rim / 2 - 1;
        g.lineWidth = rim; g.strokeStyle = 'rgba(22,13,6,0.88)'; g.beginPath(); g.arc(cx, cy, rimR, 0, TAU); g.stroke();
        g.lineWidth = 1.5; g.strokeStyle = '#c99a3b';
        g.beginPath(); g.arc(cx, cy, R - rim - 1, 0, TAU); g.stroke();
        g.beginPath(); g.arc(cx, cy, R - 1, 0, TAU); g.stroke();
        const litBay = mod8(Math.round(E.rot / STEP)), near = 1 - Math.min(1, Math.abs(E.rot / STEP - Math.round(E.rot / STEP)) * 2.4);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        BAYS.forEach((b, k) => {
          const a = -Math.PI / 2 + k * STEP, x = cx + Math.cos(a) * rimR, y = cy + Math.sin(a) * rimR, on = k === litBay && !view.whirlT;
          if (on) {
            const gl = g.createRadialGradient(x, y, 0, x, y, rim);
            gl.addColorStop(0, 'rgba(255,224,150,' + (0.6 + 0.4 * near).toFixed(2) + ')'); gl.addColorStop(0.55, 'rgba(255,200,110,' + (0.45 + 0.4 * near).toFixed(2) + ')'); gl.addColorStop(1, 'rgba(255,190,96,0)');
            g.fillStyle = gl; g.beginPath(); g.arc(x, y, rim, 0, TAU); g.fill();
            if (pk > 0 && k === 0) {                 // the lily itself flares as the light comes to rest on it
              const fl2 = g.createRadialGradient(x, y, 0, x, y, rim * 2.4);
              fl2.addColorStop(0, 'rgba(255,246,214,0.95)'); fl2.addColorStop(1, 'rgba(255,200,110,0)');
              g.globalAlpha = pk; g.fillStyle = fl2; g.beginPath(); g.arc(x, y, rim * 2.4, 0, TAU); g.fill(); g.globalAlpha = 1;
            }
          }
          g.fillStyle = on ? '#2c1a0b' : '#d4b878';
          g.font = Math.round(rim * (b.em === 'stair' ? 0.5 : 0.72)) + 'px Georgia, serif';
          g.fillText(b.mark, x, y + 1);
        });
        // a notice over the foot of the place where the light falls (a phone): the circle draws itself smaller, its top where it was
        let want = 0;
        const tn = el.stage.querySelector('.calm-toast.is-on');
        if (tn) {
          const tr = tn.getBoundingClientRect(), cr = E.canvas.getBoundingClientRect(), top = tr.top - cr.top, foot = E.iy + E.ir + 8;
          if (tr.width && tr.left - cr.left < E.ix + E.ir && tr.right - cr.left > E.ix - E.ir && top < foot && tr.bottom - cr.top > E.iy - E.ir) want = clamp((foot - top) / 2, 0, E.ir - 34);
        }
        E.shrink = rm ? want : E.shrink + (want - E.shrink) * Math.min(1, dt * 9);
        eyeInset(g, t, litBay, near);
        eyeGhost(g, now);
      }
      // the place where the light falls: the arch it lies on, and, once it rests on the north door, the passage dial
      function eyeInset(g, t, litBay, near) {
        const s = E.shrink || 0, x = E.ix, y = E.iy - s, r = E.ir - s, north = raysOn(), rm = reduced();
        g.save();
        g.translate(x, y);
        const lf = Math.max(9, Math.round(E.ir * 0.13));   // its name keeps its size and its place
        g.fillStyle = 'rgba(243,212,138,0.92)'; g.font = '700 ' + lf + 'px Cinzel, Georgia, serif';
        g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.fillText('WHERE THE LIGHT FALLS', 0, E.capBelow ? r + 2 * s + lf + 7 : -r - 9);
        g.beginPath(); g.arc(0, 0, r, 0, TAU); g.save(); g.clip();
        if (!north) {
          const b = BAYS[litBay], st = g.createLinearGradient(0, -r, 0, r);
          st.addColorStop(0, '#4a3e40'); st.addColorStop(1, '#2a2226');
          g.fillStyle = st; g.fillRect(-r, -r, 2 * r, 2 * r);
          g.strokeStyle = 'rgba(20,14,16,0.5)'; g.lineWidth = 1;
          for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(-r, k * r * 0.3); g.lineTo(r, k * r * 0.3); g.stroke(); }
          const aw = r * 0.42, top = -r * 0.12, bot = r * 1.02;
          g.beginPath(); g.moveTo(-aw, bot); g.lineTo(-aw, top); g.arc(0, top, aw, Math.PI, 0); g.lineTo(aw, bot); g.closePath();
          if (b.em === 'stair') { const sg = g.createLinearGradient(0, top - aw, 0, bot); sg.addColorStop(0, '#0a0706'); sg.addColorStop(0.55, '#1a0e08'); sg.addColorStop(1, '#6a3c1a'); g.fillStyle = sg; }
          else g.fillStyle = b.em === 'lily' ? '#3a2416' : '#08060a';
          g.fill(); g.strokeStyle = '#8a7868'; g.lineWidth = Math.max(2, r * 0.05); g.stroke();
          if (b.em === 'stair') {
            g.fillStyle = 'rgba(255,170,90,0.5)';
            for (let k = 0; k < 5; k++) g.fillRect(-aw * 0.8 + k * 2, r * 0.3 + k * r * 0.13, aw * 1.6 - k * 4, 2);
          } else if (b.em === 'lily') {              // the door to the northern terrace, with the bronze dial on it
            g.strokeStyle = '#1a0e06'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, r * 0.2); g.lineTo(0, bot); g.stroke();
            g.fillStyle = '#8a5a2a'; g.strokeStyle = '#d9b060'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, top + r * 0.02, aw * 0.5, 0, TAU); g.fill(); g.stroke();
          }
          if (b.em !== 'stair') {
            g.fillStyle = '#6e5e56'; g.fillRect(-r * 0.17, top - aw - r * 0.36, r * 0.34, r * 0.34);
            g.fillStyle = '#f0d488'; g.font = Math.round(r * 0.28) + 'px Georgia, serif'; g.textBaseline = 'middle';
            g.fillText(b.mark, 0, top - aw - r * 0.18);
          }
          g.globalCompositeOperation = 'lighter';
          const am = g.createRadialGradient(0, r * 0.1, 0, 0, r * 0.1, r * 1.05);
          am.addColorStop(0, 'rgba(255,184,96,' + (0.16 + 0.34 * near).toFixed(2) + ')'); am.addColorStop(1, 'rgba(255,176,80,0)');
          g.fillStyle = am; g.fillRect(-r, -r, 2 * r, 2 * r);
          g.globalCompositeOperation = 'source-over';
        } else {
          const bz = g.createRadialGradient(-r * 0.2, -r * 0.3, 2, 0, 0, r);
          bz.addColorStop(0, '#8a5a2a'); bz.addColorStop(0.7, '#4a2e16'); bz.addColorStop(1, '#2a180a');
          g.fillStyle = bz; g.fillRect(-r, -r, 2 * r, 2 * r);
          g.fillStyle = 'rgba(247,220,140,0.18)'; g.strokeStyle = '#f7dc8c'; g.lineWidth = 1;
          g.fillRect(-r * 0.8, -r * 0.115, r * 1.6, r * 0.23); g.strokeRect(-r * 0.8, -r * 0.115, r * 1.6, r * 0.23);
          g.fillStyle = '#f7dc8c'; g.font = Math.round(r * 0.2) + 'px Georgia, serif'; g.textBaseline = 'middle'; g.fillText('⚜', 0, -r * 0.74);
          for (let i = 0; i < 5; i++) {
            const tx = (i - 2) * r * 0.3, o = E.po[i], sy = -o * r * 0.16, off = Math.min(3.3, Math.abs(o)), la = E.la[i];
            g.strokeStyle = 'rgba(20,10,4,0.85)'; g.lineWidth = Math.max(3, r * 0.06); g.lineCap = 'round';
            g.beginPath(); g.moveTo(tx, -r * 0.52); g.lineTo(tx, r * 0.52); g.stroke();
            g.strokeStyle = 'rgba(201,154,59,0.7)'; g.lineWidth = 1;
            g.beginPath(); for (let j = -3; j <= 3; j++) { g.moveTo(tx - r * 0.05, j * r * 0.16); g.lineTo(tx + r * 0.05, j * r * 0.16); } g.stroke();
            // the ray on its track: a soft blur while it is off the band, a clear point when it sits true
            const rad = r * (0.085 + 0.07 * off * (1 - la)), sp = g.createRadialGradient(tx, sy, 0, tx, sy, rad);
            sp.addColorStop(0, COLORS[i]); sp.addColorStop(la > 0.5 ? 0.7 : 0.25, COLORS[i]); sp.addColorStop(1, 'rgba(0,0,0,0)');
            g.globalAlpha = (la > 0.5 ? 0.4 : 0.85 / (1 + 0.35 * off)); g.fillStyle = sp; g.beginPath(); g.arc(tx, sy, rad, 0, TAU); g.fill();
            if (la > 0.02) {                         // on the band its letter lights, as on the door itself
              g.globalAlpha = la * (aligned() || isDone() ? 1 : 0.3); g.font = '700 ' + Math.round(r * 0.25) + 'px Cinzel, Georgia, serif'; g.textBaseline = 'middle';
              g.lineWidth = 3; g.strokeStyle = '#1a0e06'; g.strokeText(WORD[i], tx, 1); g.fillStyle = COLORS[i]; g.fillText(WORD[i], tx, 1);
            }
            g.globalAlpha = 1;
          }
          const ha = 0.1 + 0.2 * E.calm + (rm || E.calm >= 1 ? 0 : 0.05 * Math.sin(t * 3.1));
          g.globalCompositeOperation = 'lighter';
          const am = g.createRadialGradient(0, 0, r * (0.9 - 0.5 * E.calm), 0, 0, r * 1.05);
          am.addColorStop(0, 'rgba(255,190,100,0)'); am.addColorStop(1, 'rgba(255,190,100,' + ha.toFixed(2) + ')');
          g.fillStyle = am; g.fillRect(-r, -r, 2 * r, 2 * r);
          g.globalCompositeOperation = 'source-over';
        }
        g.restore();
        g.lineWidth = 4; g.strokeStyle = '#2a1708'; g.beginPath(); g.arc(0, 0, r + 1, 0, TAU); g.stroke();
        g.lineWidth = 2; g.strokeStyle = '#d9b060'; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
        g.restore();
      }
      // the ghost hand: it shows the motion once, then waits as a faint arrow of light until she has done it herself
      function eyeGhost(g, now) {
        const lesson = E.lesson;
        if (!lesson || E.drag) return;
        const rm = reduced(), u = clamp((now - E.lessonT - 500) / 2600, 0, 1), playing = !rm && u > 0 && u < 1;
        let r, a0, a1, at;
        if (lesson === 'petal') {
          let i = 4; while (i > 0 && prisms[i] === BAND) i--;
          const o = prisms[i] - BAND, l = eyeLobe(i, i % 2 ? 1 : 2, 1);
          r = E.R * ringAt(i); a0 = l.a; a1 = a0 - o * HAND_STEP;
          at = playing ? a0 + (a1 - a0) * ease(clamp(u * 1.5 - 0.15, 0, 1)) : a0;
        } else if (lesson === 'rock') {
          r = E.R * 0.6; a0 = Math.PI * 0.05 - 0.3; a1 = Math.PI * 0.05 + 0.3;
          at = playing ? Math.PI * 0.05 + 0.3 * Math.sin(u * TAU * 1.5) : Math.PI * 0.05;
        } else {
          r = E.R * 0.6; a0 = -Math.PI * 0.1; a1 = a0 + STEP;
          at = playing ? a0 + (a1 - a0) * ease(clamp(u * 1.4 - 0.1, 0, 1)) : a0;
        }
        const fade = rm ? 0.8 : u <= 0 ? clamp((now - E.lessonT) / 500, 0, 1) : u >= 1 ? 0.5 : 1;
        g.save();
        g.translate(E.cx, E.cy);
        g.globalAlpha = fade; g.lineCap = 'round';
        const lo = Math.min(a0, a1), hi = Math.max(a0, a1), twoWay = lesson === 'rock';
        g.strokeStyle = 'rgba(10,6,3,0.55)'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, r, lo, hi); g.stroke();
        g.strokeStyle = 'rgba(255,240,200,0.95)'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, r, lo, hi); g.stroke();
        const head = (a, dir) => {                  // an arrowhead on the arc, pointing the way the hand goes
          g.save(); g.rotate(a); g.translate(r, 0); g.fillStyle = 'rgba(255,240,200,0.95)';
          g.beginPath(); g.moveTo(0, dir * 11); g.lineTo(-7, -dir * 2); g.lineTo(7, -dir * 2); g.closePath(); g.fill(); g.restore();
        };
        head(a1, a1 >= a0 ? 1 : -1);
        if (twoWay) head(a0, -1);
        // the hand: a fingertip on the glass
        g.translate(Math.cos(at) * r, Math.sin(at) * r);
        g.scale(1.3, 1.3);
        g.fillStyle = 'rgba(255,246,224,0.3)'; g.beginPath(); g.arc(0, 0, 17, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,246,224,0.95)'; g.strokeStyle = 'rgba(40,24,10,0.85)'; g.lineWidth = 1.5;
        const rr = (x, y, w2, h2, q) => { g.beginPath(); g.moveTo(x + q, y); g.arcTo(x + w2, y, x + w2, y + h2, q); g.arcTo(x + w2, y + h2, x, y + h2, q); g.arcTo(x, y + h2, x, y, q); g.arcTo(x, y, x + w2, y, q); g.closePath(); g.fill(); g.stroke(); };
        rr(-13, 20, 9, 15, 4.5);                    // the thumb
        rr(-6, 16, 26, 24, 8);                      // the palm
        rr(5, 10, 7, 14, 3.5); rr(12.5, 12, 7, 13, 3.5);   // two folded fingers
        rr(-5, -3, 10, 30, 5);                      // the finger that points
        g.restore();
      }
      function eyeFrame(ts) {
        if (!E.open || modal.style.display === 'none') return;
        const dt = E.last ? Math.min(0.1, (ts - E.last) / 1000) : 0.016;
        E.last = ts;
        eyeStep(dt, ts);
        eyeDraw(ts, dt);
        E.raf = requestAnimationFrame(eyeFrame);
      }

      // ---- Act II on the scene: the rigging over the lantern, drawn as the page draws it ----
      // Two rope drums on the beam: the big one lets down three ropes, the small one two. Each rope has three hooks (high,
      // halfway, low): fifteen in all, and nothing here says which of them the page marks with a block. Four weights on the catwalk.
      const RIG = { W: 380, H: 336, X: [30, 86, 142, 284, 340], Y: [116, 176, 236], LX: 212, CAT: 318, SEAT: [160, 194, 230, 264] };
      const rig = { open: false, busy: false, node: null, svg: null, hooks: {}, weights: [], lan: null, count: null, hideT: 0 };
      const hookXY = (h) => { const [r, k] = h.split('-').map(Number); return [RIG.X[r], RIG.Y[k] + 36]; };
      function tween(node, a, b, ms, kind, done) {
        const t0 = performance.now();
        const step = (now) => {
          const u = Math.min(1, (now - t0) / ms), e = kind === 'fall' ? u * u : ease(u);
          const x = a[0] + (b[0] - a[0]) * e, y = a[1] + (b[1] - a[1]) * e - (kind === 'arc' ? Math.sin(Math.PI * u) * 46 : 0);
          node.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')');
          if (u < 1) requestAnimationFrame(step); else if (done) done();
        };
        requestAnimationFrame(step);
      }
      function rigBuild() {
        if (rig.node || !el.stage) return;
        const n = document.createElement('div');
        n.className = 'lantern-ov lantern-ov-rig'; n.hidden = true; n.tabIndex = -1;
        n.setAttribute('role', 'group');
        n.setAttribute('aria-label', 'The rigging over the lantern: five ropes with three hooks each. Hang the four weights where your page draws a block.');
        n.innerHTML = '<div class="lantern-ov-cap"><b>The rigging over the lantern</b><span>Tap the hook where your page draws a block. Big drum first, top down; small drum last.</span></div>'
          + '<div class="lantern-ov-art"><figure class="lantern-ov-ref">' + pageCropSvg('lr-ref') + '<figcaption>From your page</figcaption></figure></div>'
          + '<div class="lantern-ov-bar"><span class="lantern-ov-count" aria-live="polite"></span>'
          + '<span class="journal-ref-pill lantern-ov-page" role="button" tabindex="0" data-sheet="25A" data-open="page" aria-haspopup="dialog" title="See the printed page The Kaleidoscope Lantern"><span class="pill-icon">📖</span> The Kaleidoscope Lantern</span>'
          + '<button type="button" class="chasm3d-btn lantern-ov-back">↩ Back to the gallery</button></div>';
        el.stage.appendChild(n);
        rig.node = n; rig.count = n.querySelector('.lantern-ov-count');
        n.querySelector('.lantern-ov-back').addEventListener('click', () => rigClose());
        const svg = mk('svg', { viewBox: '0 0 ' + RIG.W + ' ' + RIG.H, class: 'lantern-rig', preserveAspectRatio: 'xMidYMid meet' }, n.querySelector('.lantern-ov-art'));
        rig.svg = svg;
        const defs = mk('defs', {}, svg);
        const hp = mk('pattern', { id: 'lt-rig-hatch', width: 5, height: 5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(40)' }, defs);
        mk('line', { x1: 0, y1: 0, x2: 0, y2: 5, class: 'lr-hatch' }, hp);
        // the beam across the dome, and the two drums on it, seen from the side, the rope wound round them
        mk('rect', { x: 4, y: 10, width: RIG.W - 8, height: 14, rx: 2, class: 'lr-beam' }, svg);
        mk('rect', { x: 4, y: 10, width: RIG.W - 8, height: 14, rx: 2, fill: 'url(#lt-rig-hatch)' }, svg);
        [[16, 156, 44], [266, 358, 32]].forEach(([x0, x1, hh]) => {
          mk('line', { x1: x0 + 8, y1: 24, x2: x0 + 8, y2: 36, class: 'lr-strap' }, svg);
          mk('line', { x1: x1 - 8, y1: 24, x2: x1 - 8, y2: 36, class: 'lr-strap' }, svg);
          mk('rect', { x: x0, y: 32, width: x1 - x0, height: hh, rx: 9, class: 'lr-drum' }, svg);
          for (let x = x0 + 9; x < x1 - 6; x += 6) mk('line', { x1: x, y1: 34, x2: x + 4, y2: 30 + hh, class: 'lr-coil' }, svg);
          mk('ellipse', { cx: x0, cy: 32 + hh / 2, rx: 5, ry: hh / 2, class: 'lr-drum-end' }, svg);
          mk('ellipse', { cx: x1, cy: 32 + hh / 2, rx: 5, ry: hh / 2, class: 'lr-drum-end' }, svg);
          // (15-12) the two drums named, as on the ringed page beside them
          mk('text', { x: (x0 + x1) / 2, y: 36 + hh / 2, 'text-anchor': 'middle', class: 'lr-drum-name' }, svg).textContent = x0 < 100 ? 'BIG DRUM' : 'SMALL DRUM';
        });
        // the ropes, down to a knot over the catwalk
        RIG.X.forEach((x, r) => {
          const y0 = r < 3 ? 76 : 64;
          mk('line', { x1: x, y1: y0, x2: x, y2: RIG.CAT - 34, class: 'lr-rope' }, svg);
          mk('circle', { cx: x, cy: RIG.CAT - 32, r: 3, class: 'lr-knot' }, svg);
        });
        // the lantern on its chain, between the drums (it hangs crooked until its weights are back)
        const lan = mk('g', { class: 'lr-lantern' }, svg);
        lan.style.transformOrigin = RIG.LX + 'px 24px';
        for (let y = 26; y < 100; y += 7) mk('ellipse', { cx: RIG.LX, cy: y + 3, rx: (y / 7) % 2 ? 2 : 3.2, ry: 3.4, class: 'lr-link' }, lan);
        mk('path', { d: 'M' + (RIG.LX - 14) + ' 112 L' + RIG.LX + ' 98 L' + (RIG.LX + 14) + ' 112 Z', class: 'lr-crown' }, lan);
        const glass = ['#ff6b5a', '#ffa94d', '#e8a33d', '#8ce99a', '#74c0fc'];
        glass.forEach((c, k) => mk('rect', { x: RIG.LX - 30 + k * 12, y: 114, width: 12, height: 74, fill: c, class: 'lr-pane' }, lan));
        mk('rect', { x: RIG.LX - 30, y: 114, width: 60, height: 74, class: 'lr-frame' }, lan);
        mk('rect', { x: RIG.LX - 30, y: 114, width: 60, height: 74, fill: 'url(#lt-rig-hatch)', opacity: 0.4 }, lan);
        mk('rect', { x: RIG.LX - 36, y: 188, width: 72, height: 10, rx: 2, class: 'lr-ring' }, lan);
        mk('path', { d: 'M' + (RIG.LX - 26) + ' 198 L' + (RIG.LX + 26) + ' 198 L' + (RIG.LX + 14) + ' 222 L' + (RIG.LX - 14) + ' 222 Z', class: 'lr-base' }, lan);
        rig.lan = lan;
        // the catwalk
        mk('rect', { x: 4, y: RIG.CAT, width: RIG.W - 8, height: 7, class: 'lr-catwalk' }, svg);
        for (let x = 10; x < RIG.W - 6; x += 18) mk('line', { x1: x, y1: RIG.CAT, x2: x, y2: RIG.CAT + 7, class: 'lr-plank' }, svg);
        // the fifteen hooks: each one a target the size of a fingertip
        RIG.X.forEach((x, r) => RIG.Y.forEach((y, k) => {
          const h = r + '-' + k;
          const g = mk('g', { class: 'lr-hook', role: 'button', tabindex: '0', 'data-hook': h, 'aria-label': 'Hang a weight on ' + ROPES[r] + ', ' + HEIGHTS[k] }, svg);
          mk('circle', { cx: x, cy: y + 10, r: 27, class: 'lr-hit' }, g);
          mk('circle', { cx: x, cy: y, r: 4.5, class: 'lr-eye' }, g);
          mk('path', { d: 'M' + x + ' ' + (y + 4) + ' L' + x + ' ' + (y + 16) + ' Q' + x + ' ' + (y + 24) + ' ' + (x + 7) + ' ' + (y + 22) + ' L' + (x + 8) + ' ' + (y + 17), class: 'lr-iron' }, g);
          g.addEventListener('click', () => hang(h));
          g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hang(h); } });
          rig.hooks[h] = g;
        }));
        // the four iron weights, a ring on each
        for (let k = 0; k < 4; k++) {
          const w = mk('g', { class: 'lr-weight', 'aria-hidden': 'true' }, svg);
          mk('circle', { cx: 0, cy: -31, r: 5, class: 'lr-wring' }, w);
          mk('path', { d: 'M-8 -27 L8 -27 L13 -2 Q0 2 -13 -2 Z', class: 'lr-wbody' }, w);
          mk('path', { d: 'M-8 -27 L8 -27 L13 -2 Q0 2 -13 -2 Z', fill: 'url(#lt-rig-hatch)', opacity: 0.55 }, w);
          rig.weights.push(w);
        }
        n.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); rigClose(); } });
      }
      function rigPaint() {
        if (!rig.node) return;
        const list = hung();
        rig.weights.forEach((w, k) => {
          const p = k < list.length ? hookXY(list[k]) : [RIG.SEAT[k], RIG.CAT];
          w.setAttribute('transform', 'translate(' + p[0] + ' ' + p[1] + ')');
          w.classList.toggle('is-hung', k < list.length);
          w.classList.toggle('is-next', k === list.length && !weightsDone());
        });
        Object.keys(rig.hooks).forEach((h) => { const on = list.includes(h); rig.hooks[h].classList.toggle('is-full', on); rig.hooks[h].setAttribute('aria-disabled', String(on || weightsDone())); });
        rig.lan.style.transform = 'rotate(' + ((HANG.length - list.length) * 2.6).toFixed(1) + 'deg)';
        rig.count.textContent = weightsDone() ? '✓ All four weights hang' : list.length + ' of 4 weights hang';
      }
      // the weight goes up to the hook in a hand's arc; a wrong one slides down the rope and clangs back onto the catwalk
      function rigAnim(h, kind) {
        rigBuild();
        if (!rig.node) return;
        const k = hung().length - (kind === 'hang' ? 1 : 0), w = rig.weights[k];
        if (!w) { rigPaint(); return; }
        rig.node.classList.remove('is-clang');
        if (!rig.open || reduced()) { rigPaint(); if (kind === 'slip') { void rig.node.offsetWidth; rig.node.classList.add('is-clang'); } return; }
        const seat = [RIG.SEAT[k], RIG.CAT], to = hookXY(h);
        w.classList.add('is-moving');
        tween(w, seat, to, 480, 'arc', () => {
          if (kind === 'hang') { w.classList.remove('is-moving'); rigPaint(); return; }
          tween(w, to, [to[0], RIG.CAT], 280, 'fall', () => {
            void rig.node.offsetWidth; rig.node.classList.add('is-clang');
            tween(w, [to[0], RIG.CAT], seat, 380, 'slide', () => { w.classList.remove('is-moving'); rigPaint(); });
          });
        });
      }
      function rigOpen() {
        if (!pinOut() || weightsDone() || modal.style.display === 'none' || (cine && cine.active) || view.whirlT) return false;
        rigBuild();
        if (!rig.node) return false;
        if (terr.open) terraceClose(true);
        eyeClose(true);
        clearTimeout(rig.hideT);
        rig.open = true;
        rig.node.hidden = false;
        void rig.node.offsetWidth;
        rig.node.classList.add('is-open');
        el.stage.classList.add('is-ov');
        rigPaint();
        if (!snd('lens_slide', { volume: 0.4, rate: 0.8 })) cue('whoosh', { dur: 0.5 });
        if (!said.rigSay) { said.rigSay = true; say('Four weights, five ropes. Your page shows where they hung.'); }
        setTimeout(() => { if (rig.open) lessonDue(); }, reduced() ? 0 : 350);
        const first = rig.node.querySelector('.lr-hook:not(.is-full)');
        if (first) first.focus({ preventScroll: true });
        render();
        return true;
      }
      function rigClose(quiet) {
        if (!rig.open) return false;
        rig.open = false;
        rig.node.classList.remove('is-open');
        el.stage.classList.toggle('is-ov', terr.open);
        clearTimeout(rig.hideT);
        rig.hideT = setTimeout(() => { if (!rig.open && rig.node) rig.node.hidden = true; }, reduced() ? 0 : 320);
        if (!quiet && el.stage) el.stage.focus({ preventScroll: true });
        render();
        return true;
      }

      // ---- Act III on the scene: the terrace of 1970, in the amber glass ----
      // Five slabs wide, row 0 at the lily door (at the bottom), the far end at the top. The beam lights one slab at a time;
      // after a moment in clear air it shows whether the stone is cracked. The figures step only onto a lit slab beside them.
      const SMOKE = [[], [{ r: 3.3, p: 10.5, ph: 0.6 }], [{ r: 2.3, p: 9.5, ph: 1.9 }, { r: 5.5, p: 12, ph: 4.1 }]];
      const terr = { open: false, node: null, svg: null, art: null, cap: null, sub: null, count: null, done: null, back: null, btns: {},
        leg: 0, at: START.slice(), beam: [1, 2], broken: [], seen: {}, clear: 0, walking: false, finale: false, t0: 0, raf: 0, last: 0, hideT: 0,
        w: 0, h: 0, cw: 0, ch: 0, ox: 0, oy: 0, r0: 0, rv: 1, pos: [0, 2], tw: null, layer: {}, slabs: {}, timers: [] };
      const legOf = () => LEGS[Math.max(0, Math.min(2, terr.leg))];
      const inside = (p) => Array.isArray(p) && p[0] >= 0 && p[0] < legOf().rows.length && p[1] >= 0 && p[1] < COLS;
      const cracked = (r, c) => legOf().rows[r] && legOf().rows[r][c] === 'x';
      const isBroken = (r, c) => terr.broken.some((b) => b[0] === r && b[1] === c);
      const isGoal = (r, c) => legOf().goal[0] === r && legOf().goal[1] === c;
      const sk = (r, c) => r + '-' + c;
      function smokeAt(r, c, now) {
        const t = ((now || performance.now()) - terr.t0) / 1000;
        let d = 0;
        (SMOKE[terr.leg] || []).forEach((b) => { const x = 2 + 3.3 * Math.sin(2 * Math.PI * t / b.p + b.ph), dx = c - x, dr = r - b.r; d = Math.max(d, Math.exp(-dx * dx / 2.2 - dr * dr / 1.1)); });
        return d;
      }
      function walkLoad() {
        terr.leg = Math.min(2, legsWalked());
        let w = null;
        try { w = JSON.parse(get(KEYS.walk) || 'null'); } catch (e) {}
        if (w && w.leg === terr.leg && inside(w.at) && !cracked(w.at[0], w.at[1])) {
          terr.at = [w.at[0] | 0, w.at[1] | 0];
          terr.broken = (Array.isArray(w.broken) ? w.broken : []).filter((b) => inside(b) && cracked(b[0], b[1])).map((b) => [b[0] | 0, b[1] | 0]);
        } else { terr.at = START.slice(); terr.broken = []; }
        terr.seen = {}; terr.seen[sk(terr.at[0], terr.at[1])] = 'o';
        terr.beam = [Math.min(legOf().rows.length - 1, terr.at[0] + 1), terr.at[1]];
        terr.pos = terr.at.slice(); terr.tw = null; terr.clear = 0; terr.walking = false;
      }
      function walkSave() { set(KEYS.walk, JSON.stringify({ leg: terr.leg, at: terr.at, broken: terr.broken })); }
      function terrMsg(text, kind) { feedbackTo(el.terraceFeedback, text, kind); }
      function terrBuild() {
        if (terr.node || !el.stage) return;
        const n = document.createElement('div');
        n.className = 'lantern-ov lantern-ov-terrace'; n.hidden = true; n.tabIndex = -1;
        n.setAttribute('role', 'group');
        n.setAttribute('aria-label', 'The terrace in 1970, in the amber glass. The arrow keys move the light from slab to slab; Enter walks them onto the lit slab.');
        n.innerHTML = '<div class="lantern-ov-cap"><b></b><span></span></div>'
          + '<div class="lantern-ov-rule" aria-hidden="true">① Light a slab beside them · ② wait for ✓ · ③ ➜ Walk</div>'
          + '<div class="lantern-ov-art"></div>'
          + '<div class="lantern-ov-pad">'
          + '<button type="button" class="chasm3d-btn lt-b" data-b="left" aria-label="Turn the light one slab to the left">⟲</button>'
          + '<button type="button" class="chasm3d-btn lt-b" data-b="far" aria-label="Send the light one slab further">▲</button>'
          + '<button type="button" class="chasm3d-btn is-way lt-b lt-walk" data-b="walk" aria-label="Walk onto the lit slab">➜ Walk</button>'
          + '<button type="button" class="chasm3d-btn lt-b" data-b="near" aria-label="Bring the light one slab nearer">▼</button>'
          + '<button type="button" class="chasm3d-btn lt-b" data-b="right" aria-label="Turn the light one slab to the right">⟳</button></div>'
          + '<div class="lantern-ov-bar"><span class="lantern-ov-count" aria-live="polite"></span>'
          + '<button type="button" class="chasm3d-btn is-way lantern-ov-done" hidden>✦ Back to the lantern</button>'
          + '<button type="button" class="chasm3d-btn lantern-ov-back">↩ Back to the gallery</button></div>';
        el.stage.appendChild(n);
        terr.node = n; terr.art = n.querySelector('.lantern-ov-art');
        terr.cap = n.querySelector('.lantern-ov-cap b'); terr.sub = n.querySelector('.lantern-ov-cap span');
        terr.count = n.querySelector('.lantern-ov-count'); terr.done = n.querySelector('.lantern-ov-done'); terr.back = n.querySelector('.lantern-ov-back');
        terr.back.addEventListener('click', () => terraceClose());
        terr.done.addEventListener('click', () => { terraceClose(); raysLeave(); });
        n.querySelectorAll('.lt-b').forEach((b) => { terr.btns[b.dataset.b] = b; b.addEventListener('click', () => terrPad(b.dataset.b)); });
        terr.svg = mk('svg', { class: 'lantern-terrace' }, terr.art);
        terr.svg.addEventListener('click', (e) => {
          const s = e.target.closest && e.target.closest('[data-slab]');
          if (!s || terr.finale) return;
          const [r, c] = s.dataset.slab.split('-').map(Number);
          if (r === terr.beam[0] && c === terr.beam[1]) advance(); else beamTo(r, c);
        });
        n.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); terraceClose(); return; }
          if (e.target.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
          const k = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'far', ArrowDown: 'near', Enter: 'walk', ' ': 'walk' }[e.key];
          if (k) { e.preventDefault(); terrPad(k); }
        });
        if ('ResizeObserver' in window) new ResizeObserver(() => { if (terr.open) { terrFit(); terrPaint(); } }).observe(terr.art);
      }
      function terrPad(k) {
        if (k === 'walk') { advance(); return; }
        const [r, c] = terr.beam;
        if (k === 'left') beamTo(r, c - 1); else if (k === 'right') beamTo(r, c + 1); else if (k === 'far') beamTo(r + 1, c); else if (k === 'near') beamTo(r - 1, c);
      }
      function terrFit() {
        if (!terr.art) return;
        const w = Math.max(200, terr.art.clientWidth), h = Math.max(200, terr.art.clientHeight), N = legOf().rows.length;
        terr.w = w; terr.h = h;
        terr.svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
        terr.svg.setAttribute('width', w); terr.svg.setAttribute('height', h);
        const top = 28, bot = 30;
        const cw = Math.min((w - 16) / COLS, 118);
        let ch = Math.min((h - top - bot) / N, cw * 0.74);
        terr.rv = N;
        if (ch < 50) { ch = 50; terr.rv = Math.min(N, Math.max(3, Math.floor((h - top - bot) / 50))); }   // a slab (the row less its seam) stays a 44 px target
        terr.cw = cw; terr.ch = ch; terr.ox = (w - cw * COLS) / 2;
        terr.oy = top + Math.max(0, (h - top - bot - ch * terr.rv) / 2);
        terrWindow();
      }
      // with more rows than fit (a small phone), the terrace scrolls to keep the figures and the light in view
      function terrWindow() {
        const N = legOf().rows.length;
        if (terr.rv >= N) { terr.r0 = 0; return; }
        const lo = Math.min(terr.at[0], terr.beam[0]), hi = Math.max(terr.at[0], terr.beam[0]);
        let r0 = terr.r0;
        if (hi > r0 + terr.rv - 2) r0 = hi - terr.rv + 2;
        if (lo < r0 + 1) r0 = lo - 1;
        terr.r0 = Math.max(0, Math.min(N - terr.rv, r0));
      }
      const slabXY = (r, c) => [terr.ox + c * terr.cw, terr.oy + (terr.r0 + terr.rv - 1 - r) * terr.ch];
      const shown = (r) => r >= terr.r0 && r < terr.r0 + terr.rv;
      // a crack across a stone, the same every time for the same stone
      function crackPath(r, c, x, y, w, h) {
        let s = (r * 31 + c * 17 + terr.leg * 7 + 3) | 0;
        const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
        let d = '', px = x + w * (0.15 + 0.2 * rnd()), py = y + h * (0.2 + 0.6 * rnd());
        d += 'M' + px.toFixed(1) + ' ' + py.toFixed(1);
        const pts = [];
        for (let k = 0; k < 8; k++) {   // a jagged line, each leg turning hard, like a crack cut with the burin
          px += w * (0.06 + 0.06 * rnd()); py += h * (k % 2 ? 1 : -1) * (0.08 + 0.2 * rnd());
          py = Math.max(y + 3, Math.min(y + h - 3, py)); pts.push([px, py]);
          d += ' L' + px.toFixed(1) + ' ' + py.toFixed(1);
        }
        [pts[2], pts[5]].forEach((q, i) => {   // two branches off the main crack
          let qx = q[0], qy = q[1];
          d += ' M' + qx.toFixed(1) + ' ' + qy.toFixed(1);
          for (let k = 0; k < 3; k++) { qx += w * (0.03 + 0.04 * rnd()); qy += h * (i ? 1 : -1) * (0.08 + 0.1 * rnd()); d += ' L' + qx.toFixed(1) + ' ' + Math.max(y + 2, Math.min(y + h - 2, qy)).toFixed(1); }
        });
        return d;
      }
      function figure(g, x, y, s, kind) {
        const au = kind === 'aurelia';
        const f = mk('g', { class: 'lt-fig' + (au ? ' is-aurelia' : ''), transform: 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') scale(' + s.toFixed(3) + ')' }, g);
        mk('ellipse', { cx: 0, cy: 14.5, rx: 10, ry: 2.8, class: 'lt-shadow' }, f);
        // the cloak (a hooded traveller) or the gown (Aurelia, her hair loose), cut like a figure in an old engraving
        // Aurelia: shoulders, a waist and a long gown (not a cone), her arms folded in front, her hair loose down her back
        const body = au ? 'M-5.4 -7.4 Q-3.2 -9.6 0 -9.4 Q3.2 -9.6 5.4 -7.4 L4.3 -1.2 C6.6 3 9 8 11.5 14 Q0 16.2 -11.5 14 C-9 8 -6.6 3 -4.3 -1.2 Z'
          : 'M-3.6 -9 C-7 -6 -8.2 2 -9 14 Q0 15.6 9 14 C8.2 2 7 -6 3.6 -9 Q0 -10.4 -3.6 -9 Z';
        mk('path', { d: body, class: 'lt-cloak' }, f);
        mk('path', { d: body, fill: 'url(#lt-fhatch)', class: 'lt-fig-hatch' }, f);
        mk('path', { d: au ? 'M-4.3 -1.2 Q0 0.4 4.3 -1.2 M-6.4 5 Q-2 6.4 -1.4 14.6 M6.4 5 Q2.4 6.6 2.2 14.8' : 'M-1.5 -6 L-2.4 13.6 M2.2 -6 L3.6 13.6', class: 'lt-fold' }, f);   // the folds, a few burin lines
        mk('path', { d: au ? 'M5.4 -7.4 L4.3 -1.2 C6.6 3 9 8 11.5 14' : 'M3.6 -9 C7 -6 8.2 2 9 14', class: 'lt-rim' }, f);              // the edge the amber light catches
        if (au) {
          mk('path', { d: 'M-5.2 -6.8 Q-6.6 -3 -3.2 -2.4 L2.6 -3.4 M5.2 -6.8 Q6.4 -3.6 2.6 -3.4', class: 'lt-arm' }, f);   // the sleeves, the hands together
          mk('circle', { cx: 0, cy: -12.6, r: 4.3, class: 'lt-head' }, f);
          mk('path', { d: 'M-4.6 -13.6 Q-4 -18.6 0 -18.2 Q4.6 -18 4.8 -13 Q5.6 -6 7.4 -2.5 Q4.2 -4.6 3.6 -8.6 M-4.6 -13.6 Q-5.6 -8 -7 -3.6', class: 'lt-hair' }, f);
        } else {
          mk('path', { d: 'M-4.8 -10.6 Q-5.4 -18.4 0 -18.6 Q5.4 -18.4 4.8 -10.6 Q2.6 -8.4 0 -8.6 Q-2.6 -8.4 -4.8 -10.6 Z', class: 'lt-head' }, f);   // the hood
          mk('ellipse', { cx: -0.6, cy: -12.4, rx: 2.5, ry: 3, class: 'lt-face' }, f);   // the face, deep in the hood's shadow
          // the rolled star charts under the arm, tied
          const ch = mk('g', { transform: 'translate(4.6 -3.4) rotate(-26)' }, f);
          mk('rect', { x: 0, y: 0, width: 11.5, height: 4.2, rx: 0.8, class: 'lt-chart' }, ch);
          mk('path', { d: 'M5.8 0.1 L5.8 4.1', class: 'lt-chart-tie' }, ch);   // one dark cord round the middle
          mk('ellipse', { cx: 11.5, cy: 2.1, rx: 1.2, ry: 2.1, class: 'lt-chart-end' }, ch);   // the rolled end of the paper
          mk('path', { d: 'M11.5 2.1 m-0.5 0 a0.5 0.6 0 1 1 0.8 0.5', class: 'lt-chart-curl' }, ch);
        }
      }
      function terrPaint() {
        if (!terr.svg) return;
        const svg = terr.svg, L = legOf(), N = L.rows.length, now = performance.now();
        while (svg.firstChild) svg.removeChild(svg.firstChild);
        terr.slabs = {};
        const defs = mk('defs', {}, svg);
        const hp = mk('pattern', { id: 'lt-stone', width: 5, height: 5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(35)' }, defs);
        mk('line', { x1: 0, y1: 0, x2: 0, y2: 5, class: 'lt-hatch' }, hp);
        const hx = mk('pattern', { id: 'lt-cross', width: 4, height: 4, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(-40)' }, defs);   // graphite crossed over the shaded side
        mk('line', { x1: 0, y1: 0, x2: 0, y2: 4, class: 'lt-hatch is-cross' }, hx);
        const fh = mk('pattern', { id: 'lt-fhatch', width: 2.2, height: 2.2, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(24)' }, defs);
        mk('line', { x1: 0, y1: 0, x2: 0, y2: 2.2, class: 'lt-fhatch' }, fh);
        const sg = mk('linearGradient', { id: 'lt-stone-light', x1: '0', y1: '0', x2: '1', y2: '1' }, defs);
        mk('stop', { offset: '0', 'stop-color': '#5a5049' }, sg);
        mk('stop', { offset: '0.55', 'stop-color': '#3d3530' }, sg);
        mk('stop', { offset: '1', 'stop-color': '#27211d' }, sg);
        const fb = mk('filter', { id: 'lt-blur', x: '-60%', y: '-60%', width: '220%', height: '220%' }, defs);
        mk('feGaussianBlur', { stdDeviation: Math.max(4, Math.round(terr.ch * 0.3)) }, fb);
        const rg = mk('radialGradient', { id: 'lt-glow' }, defs);
        mk('stop', { offset: '0', 'stop-color': '#fff0c0', 'stop-opacity': '0.8' }, rg);
        mk('stop', { offset: '0.35', 'stop-color': '#ffd27a', 'stop-opacity': '0.55' }, rg);
        mk('stop', { offset: '0.7', 'stop-color': '#ff9f3a', 'stop-opacity': '0.18' }, rg);
        mk('stop', { offset: '1', 'stop-color': '#ff8a2a', 'stop-opacity': '0' }, rg);
        const cg = mk('linearGradient', { id: 'lt-cone-light', x1: '0', y1: '1', x2: '0', y2: '0' }, defs);   // bright at the lantern's door, fading toward the slab
        mk('stop', { offset: '0', 'stop-color': '#ffd890', 'stop-opacity': '0.42' }, cg);
        mk('stop', { offset: '0.6', 'stop-color': '#ffb347', 'stop-opacity': '0.16' }, cg);
        mk('stop', { offset: '1', 'stop-color': '#ff9a3c', 'stop-opacity': '0.07' }, cg);
        mk('rect', { x: 0, y: 0, width: terr.w, height: terr.h, class: 'lt-night' }, svg);
        if (terr.finale) { terrFinale(svg); return; }
        // the far end: the stair or the parapet, over the goal
        const [gr, gc] = L.goal;
        if (shown(N - 1)) {
          const [gx, gy] = slabXY(N - 1, gc);
          // off the middle column the name runs inward from the slab's outer edge, so a narrow screen never cuts it
          const edge = gc < (COLS - 1) / 2 ? 'start' : gc > (COLS - 1) / 2 ? 'end' : 'middle';
          const t = mk('text', { x: edge === 'start' ? gx + 2 : edge === 'end' ? gx + terr.cw - 2 : gx + terr.cw / 2, y: gy - 9, 'text-anchor': edge, class: 'lt-goal-name' }, svg);
          t.textContent = (terr.leg === 2 ? '◆ ' : '▲ ') + L.goalName;
          if (terr.leg === 2) mk('rect', { x: terr.ox - 4, y: gy - 5, width: terr.cw * COLS + 8, height: 5, class: 'lt-parapet' }, svg);
        }
        // the slabs
        for (let r = terr.r0; r < Math.min(N, terr.r0 + terr.rv); r++) for (let c = 0; c < COLS; c++) {
          const [x, y] = slabXY(r, c), w = terr.cw, h = terr.ch, key = sk(r, c);
          const g = mk('g', { class: 'lt-slab', 'data-slab': key }, svg);
          terr.slabs[key] = g;
          if (isBroken(r, c)) {
            mk('rect', { x: x + 2, y: y + 2, width: w - 4, height: h - 4, rx: 3, class: 'lt-hole' }, g);
            mk('path', { d: crackPath(r, c, x + 4, y + 4, w - 8, h - 8), class: 'lt-hole-edge' }, g);
            continue;
          }
          const x0 = x + 2.5, y0 = y + 2.5, x1 = x + w - 2.5, y1 = y + h - 2.5;
          mk('rect', { x: x0, y: y0, width: w - 5, height: h - 5, rx: 2, fill: 'url(#lt-stone-light)', class: 'lt-stone' + (isGoal(r, c) ? ' is-goal' : '') }, g);
          mk('rect', { x: x0, y: y0, width: w - 5, height: h - 5, rx: 2, fill: 'url(#lt-stone)', class: 'lt-grain' }, g);
          mk('path', { d: 'M' + x1 + ' ' + (y0 + h * 0.3) + ' L' + x1 + ' ' + y1 + ' L' + (x0 + w * 0.35) + ' ' + y1 + ' Z', fill: 'url(#lt-cross)', class: 'lt-grain is-shade' }, g);
          // the bevel: a lit upper-left edge, a dark lower-right one, as if cut with a chisel
          mk('path', { d: 'M' + (x0 + 1.5) + ' ' + (y1 - 2) + ' L' + (x0 + 1.5) + ' ' + (y0 + 1.5) + ' L' + (x1 - 2) + ' ' + (y0 + 1.5), class: 'lt-bevel-hi' }, g);
          mk('path', { d: 'M' + (x0 + 2) + ' ' + (y1 - 1.5) + ' L' + (x1 - 1.5) + ' ' + (y1 - 1.5) + ' L' + (x1 - 1.5) + ' ' + (y0 + 2), class: 'lt-bevel-lo' }, g);
          const k = (r * 7 + c * 13 + terr.leg * 5) % 4;   // a few tool marks, the same each time for the same stone
          mk('path', { d: 'M' + (x0 + w * (0.18 + k * 0.12)) + ' ' + (y0 + h * 0.22) + ' l' + (w * 0.1) + ' ' + (h * 0.05) + ' M' + (x0 + w * (0.55 - k * 0.06)) + ' ' + (y0 + h * 0.62) + ' l' + (w * 0.12) + ' ' + (-h * 0.04), class: 'lt-tool' }, g);
          const seen = terr.seen[key];
          if (seen === 'o' && !(r === terr.at[0] && c === terr.at[1]) && !(terr.beam && r === terr.beam[0] && c === terr.beam[1])) mk('text', { x: x + w - 9, y: y + 17, 'text-anchor': 'end', class: 'lt-sound' }, g).textContent = '✓';
          if (seen === 'x') {
            const d = crackPath(r, c, x + 5, y + 5, w - 10, h - 10);
            mk('path', { d, class: 'lt-crack-lip', transform: 'translate(1 1.2)' }, g);
            mk('path', { d, class: 'lt-crack' }, g);
          }
        }
        // the door, at the bottom, where the light comes from
        const doorY = slabXY(terr.r0, 0)[1] + terr.ch;
        if (terr.r0 === 0) {
          mk('path', { d: 'M' + (terr.w / 2 - 22) + ' ' + (doorY + 26) + ' L' + (terr.w / 2 - 22) + ' ' + (doorY + 12) + ' Q' + (terr.w / 2) + ' ' + (doorY - 2) + ' ' + (terr.w / 2 + 22) + ' ' + (doorY + 12) + ' L' + (terr.w / 2 + 22) + ' ' + (doorY + 26), class: 'lt-door' }, svg);
          const t = mk('text', { x: terr.w / 2 + 30, y: doorY + 22, class: 'lt-door-name' }, svg); t.textContent = '⚜ the lily door';
        }
        // the beam: from the door to the lit slab
        const [br, bc] = terr.beam;
        const lay = terr.layer;
        lay.beam = mk('g', { class: 'lt-beam' + (shown(br) ? '' : ' is-off') }, svg);
        if (shown(br)) {
          const [bx, by] = slabXY(br, bc), sx = terr.w / 2, sy = terr.h + 4;
          const cy = by + terr.ch * 0.5, cx = bx + terr.cw / 2;
          mk('path', { d: 'M' + (sx - 12) + ' ' + sy + ' L' + (bx + 4) + ' ' + cy + ' L' + (bx + terr.cw - 4) + ' ' + cy + ' L' + (sx + 12) + ' ' + sy + ' Z', fill: 'url(#lt-cone-light)', class: 'lt-cone' }, lay.beam);
          mk('path', { d: 'M' + (sx - 4) + ' ' + sy + ' L' + (cx - terr.cw * 0.16) + ' ' + cy + ' L' + (cx + terr.cw * 0.16) + ' ' + cy + ' L' + (sx + 4) + ' ' + sy + ' Z', fill: 'url(#lt-cone-light)', class: 'lt-cone is-core' }, lay.beam);
          mk('ellipse', { cx, cy, rx: terr.cw * 0.78, ry: terr.ch * 0.8, fill: 'url(#lt-glow)', class: 'lt-pool' }, lay.beam);
          mk('rect', { x: bx + 2.5, y: by + 2.5, width: terr.cw - 5, height: terr.ch - 5, rx: 3, class: 'lt-lit' }, lay.beam);
          const seen = terr.seen[sk(br, bc)];
          if (seen === 'x') mk('path', { d: crackPath(br, bc, bx + 5, by + 5, terr.cw - 10, terr.ch - 10), class: 'lt-crack is-lit' }, lay.beam);
          // (15-12) what the light is doing, made visible: a bar fills while it reads the stone; then a big ✓ on sound stone
          lay.read = null;
          const here = br === terr.at[0] && bc === terr.at[1];
          if (seen === 'o' && !here) mk('text', { x: cx, y: cy + Math.min(14, terr.ch * 0.28), 'text-anchor': 'middle', class: 'lt-sound is-lit' }, lay.beam).textContent = '✓';
          else if (!seen && !isBroken(br, bc) && !here) {
            const rw = terr.cw - 18, ry = by + terr.ch - 13;
            mk('rect', { x: bx + 9, y: ry, width: rw, height: 6, rx: 3, class: 'lt-read' }, lay.beam);
            lay.read = mk('rect', { x: bx + 9, y: ry, width: 0, height: 6, rx: 3, class: 'lt-read is-fill' }, lay.beam);
            lay.readW = rw;
          }
        }
        // the smoke, drawn each frame
        // kept inside the terrace: a bank that drifts past the edge thins out over the last stones instead of floating in the night
        const sc = mk('clipPath', { id: 'lt-smoke-clip' }, defs);
        mk('rect', { x: terr.ox - 3, y: terr.oy - 3, width: terr.cw * COLS + 6, height: terr.ch * terr.rv + 6 }, sc);
        lay.smoke = mk('g', { class: 'lt-smoke', filter: 'url(#lt-blur)' }, mk('g', { 'clip-path': 'url(#lt-smoke-clip)' }, svg));
        lay.puffs = (SMOKE[terr.leg] || []).map(() => [[1.35, 1.0, ''], [0.95, 0.72, ' is-mid'], [0.55, 0.45, ' is-core']]
          .map(([kx, ky, cl]) => mk('ellipse', { cx: 0, cy: 0, rx: terr.cw * kx, ry: terr.ch * ky, class: 'lt-puff' + cl }, lay.smoke)));
        // the figures
        lay.walkers = mk('g', { class: 'lt-walkers' }, svg);
        terrWalkers(now);
        terrSmoke(now);
        terrText();
      }
      function terrWalkers() {
        const lay = terr.layer;
        if (!lay.walkers) return;
        while (lay.walkers.firstChild) lay.walkers.removeChild(lay.walkers.firstChild);
        const [pr, pc] = terr.pos;
        if (pr < terr.r0 - 0.5 || pr > terr.r0 + terr.rv - 0.5) return;
        const x = terr.ox + (pc + 0.5) * terr.cw, y = terr.oy + (terr.r0 + terr.rv - 1 - pr + 0.5) * terr.ch, s = Math.min(terr.ch / 46, terr.cw / 40) * 1.2;   // as tall as the slab allows: the head stays on their own stone
        if (legOf().walkers === 2) { figure(lay.walkers, x - terr.cw * 0.16, y, s, 'comp'); figure(lay.walkers, x + terr.cw * 0.16, y + 2, s * 0.96, 'comp'); }
        else figure(lay.walkers, x, y, s * 1.05, 'aurelia');
      }
      function terrSmoke(now) {
        const lay = terr.layer;
        if (!lay.puffs) return;
        const t = (now - terr.t0) / 1000;
        (SMOKE[terr.leg] || []).forEach((b, i) => {
          const x = 2 + 3.3 * Math.sin(2 * Math.PI * t / b.p + b.ph), p = lay.puffs[i];
          if (!p) return;
          const px = terr.ox + (x + 0.5) * terr.cw, py = terr.oy + (terr.r0 + terr.rv - 1 - b.r + 0.5) * terr.ch;
          p.forEach((e, j) => {   // the layers curl round the heart of the bank (drawn only: where the smoke hides a stone is the same)
            const a = t * (0.5 + j * 0.3) + j * 2.1 + b.ph, k = reduced() ? 0 : 1;
            e.setAttribute('cx', (px + k * Math.cos(a) * terr.cw * 0.16 * (j + 1) * 0.5).toFixed(1));
            e.setAttribute('cy', (py + k * Math.sin(a * 1.3) * terr.ch * 0.1 * (j + 1) * 0.5).toFixed(1));
          });
        });
      }
      function terrText() {
        if (!terr.node) return;
        const L = legOf();
        terr.cap.textContent = terr.finale ? 'The terrace, 1970 · the parapet' : 'The terrace, 1970 · crossing ' + (terr.leg + 1) + ' of 3';
        terr.sub.textContent = terr.finale ? 'Far below, in the gorge, a small lamp looks up at the light.'
          : (L.walkers === 2 ? 'Two of the Order carry the star charts out of the fire. Light their way to ' : 'Aurelia goes out alone. Light her way to ') + L.goalName + '.';
        terr.count.textContent = terr.finale ? '✓ Three crossings lit' : legsWalked() + ' of 3 crossings lit';
        terr.done.hidden = !terr.finale;
        terr.back.hidden = terr.finale;   // at the parapet both would lead back to the lantern: one way out is enough
        terr.node.querySelector('.lantern-ov-pad').hidden = terr.finale;
        terr.node.querySelector('.lantern-ov-rule').hidden = terr.finale;
        terr.node.classList.toggle('is-finale', terr.finale);
        const lock = terr.walking || terr.finale;
        Object.keys(terr.btns).forEach((k) => { terr.btns[k].disabled = lock; });
        if (!lock) {
          const [r, c] = terr.beam, N = L.rows.length;
          terr.btns.left.disabled = c <= 0; terr.btns.right.disabled = c >= COLS - 1; terr.btns.far.disabled = r >= N - 1; terr.btns.near.disabled = r <= 0;
          terr.btns.walk.classList.toggle('is-ready', !!terr.seen[sk(r, c)] && Math.abs(r - terr.at[0]) + Math.abs(c - terr.at[1]) === 1 && !isBroken(r, c));
        }
      }
      // the aurelia at the parapet, and the lamp far below in the gorge: Hermes, who did not climb
      function terrFinale(svg) {
        const w = terr.w, h = terr.h, py = h * 0.5;
        let s = 77;
        const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
        for (let k = 0; k < 46; k++) mk('circle', { cx: (rnd() * w).toFixed(1), cy: (rnd() * py * 0.9).toFixed(1), r: (0.6 + rnd() * 1.3).toFixed(2), class: 'lt-star' }, svg);
        mk('path', { d: 'M0 ' + (py * 0.82) + ' L' + w * 0.18 + ' ' + (py * 0.7) + ' L' + w * 0.3 + ' ' + (py * 0.78) + ' L' + w * 0.48 + ' ' + (py * 0.64) + ' L' + w * 0.66 + ' ' + (py * 0.76) + ' L' + w * 0.84 + ' ' + (py * 0.66) + ' L' + w + ' ' + (py * 0.74) + ' L' + w + ' ' + py + ' L0 ' + py + ' Z', class: 'lt-hills' }, svg);
        mk('path', { d: 'M0 ' + py + ' L' + w * 0.4 + ' ' + py + ' L' + w * 0.47 + ' ' + (h - 4) + ' L' + w * 0.53 + ' ' + (h - 4) + ' L' + w * 0.6 + ' ' + py + ' L' + w + ' ' + py + ' L' + w + ' ' + h + ' L0 ' + h + ' Z', class: 'lt-cliff' }, svg);
        mk('rect', { x: 0, y: py - 10, width: w * 0.42, height: 14, class: 'lt-parapet' }, svg);
        mk('rect', { x: w * 0.58, y: py - 10, width: w * 0.42, height: 14, class: 'lt-parapet' }, svg);
        const lx = w * 0.5, ly = h * 0.86;
        mk('circle', { cx: lx, cy: ly, r: Math.max(14, w * 0.04), fill: 'url(#lt-glow)', class: 'lt-gorge-glow' }, svg);
        mk('circle', { cx: lx, cy: ly, r: 2.6, class: 'lt-gorge-lamp' }, svg);
        mk('path', { d: 'M' + lx + ' ' + (ly - 6) + ' L' + (w * 0.36) + ' ' + (py - 18) + ' L' + (w * 0.4) + ' ' + (py - 18) + ' Z', class: 'lt-look' }, svg);
        figure(svg, w * 0.38, py - 26, Math.max(1.4, Math.min(2.6, h / 150)), 'aurelia');
        terrText();
      }
      function beamTo(r, c) {
        if (!terr.open || terr.walking || terr.finale) return;
        const N = legOf().rows.length;
        if (r < 0 || r >= N || c < 0 || c >= COLS) { cue('tick', { f: 520, v: 0.03 }); return; }
        if (r === terr.beam[0] && c === terr.beam[1]) return;
        terr.beam = [r, c]; terr.clear = 0;
        cue('tick', { f: 760, v: 0.03 });
        terrWindow(); terrPaint();
      }
      function advance() {
        if (!terr.open || terr.walking || terr.finale || terraceDone()) return;
        const [br, bc] = terr.beam, [ar, ac] = terr.at;
        if (Math.abs(br - ar) + Math.abs(bc - ac) !== 1) {
          terrMsg(br === ar && bc === ac ? 'They stand there. Light the next slab.' : 'They only step onto a lit slab right beside them.', '');
          return;
        }
        if (isBroken(br, bc)) { terrMsg('That slab has fallen. Find another.', ''); return; }
        if (!terr.seen[sk(br, bc)]) {
          terrMsg(smokeAt(br, bc) >= 0.4 ? 'Smoke hides that stone. Wait for it to pass, then for ✓.' : 'Wait for the bar to fill: the light is still reading the stone.', '');
          return;
        }
        terr.walking = true;
        const from = terr.at.slice(), to = [br, bc], ms = reduced() ? 0 : WALK_S * 1000;
        cue('step'); setTimeout(() => cue('step'), ms * 0.45);
        if (cracked(br, bc)) {
          // they trust it, it tips, they step back: the slab falls away (a slip, never progress lost)
          terrMove([ar + (br - ar) * 0.42, ac + (bc - ac) * 0.42], ms * 0.4, () => {
            cue('crack', { v: 0.25 });
            const g = terr.slabs[sk(br, bc)]; if (g) g.classList.add('is-tip');
            terrTimer(() => {
              cue('stone', { dur: 0.7 });
              terr.broken.push([br, bc]); walkSave();
              terrMove(from, ms * 0.35, () => {
                terr.walking = false;
                const n = addMiss('slabs');
                if (n % 2 === 0) terraceHints.fail();
                terrMsg('Cracked! It falls away. They stepped back.', 'error');
                if (SLAB_MISS_REACT[n]) talk(SLAB_MISS_REACT[n]);
                terrPaint(); render();
              });
            }, reduced() ? 0 : 520);
          });
          terrText();
          return;
        }
        terrMove(to, ms, () => {
          terr.at = to.slice(); terr.walking = false; walkSave();
          if (el.terraceFeedback && el.terraceFeedback.classList.contains('is-error')) { feedbackTo(el.terraceFeedback, '', ''); dropMissNotice(); }
          if (isGoal(to[0], to[1])) legDone(); else { terrWindow(); terrPaint(); render(); }
        });
        terrText();
      }
      function terrTimer(fn, ms) { terr.timers.push(setTimeout(fn, ms)); }
      // the figures walk from where they stand to a point on the terrace (a slab, or part of the way onto one that gives)
      function terrMove(to, ms, done) {
        terr.tw = { a: terr.pos.slice(), b: to.slice(), t0: performance.now(), ms: Math.max(1, ms), done };
        if (!ms) { terr.pos = to.slice(); terr.tw = null; terrWalkers(); done(); }
      }
      function legDone() {
        const leg = terr.leg, n = leg + 1;
        set(KEYS.terrace, String(n));
        cue('bell', { f: 330 + leg * 70, v: 0.09, len: 2 });
        if (LEG_REACT[leg][1]) talk(LEG_REACT[leg][1]);
        terrMsg(n < 3 ? 'They reach ' + legOf().goalName + '!' : 'She reaches the parapet.', 'ok');
        if (n < 3) {
          set(KEYS.walk, JSON.stringify({ leg: n, at: START, broken: [] }));
          terr.walking = true; terrPaint(); terrText(); render();
          terrTimer(() => { terr.leg = n; walkLoad(); terrFit(); terrPaint(); talk(LEG_REACT[n][0]); render(); }, reduced() ? 300 : 2300);
          return;
        }
        try { localStorage.removeItem(KEYS.walk); } catch (e) {}
        terr.walking = true;
        terrTimer(() => {
          terr.walking = false; terr.finale = true;
          cue('reveal');
          terrPaint(); render();
          terrTimer(() => talk(HERMES('The lamp in the gorge… that was me, all night.')), reduced() ? 200 : 1400);
          terrTimer(() => talk(AURELIA('And now you stand beside this light.')), reduced() ? 400 : 5200);
          if (terr.done) terr.done.focus({ preventScroll: true });
        }, reduced() ? 300 : 1900);
        render();
      }
      // the night in the glass fades, and five thin rays leave the prisms for the passage dial
      function raysLeave() {
        if (!raysOn() || said.rays) return;
        said.rays = true;
        cue('shimmer', { deg: 10 });
        feedbackTo(el.wordFeedback, 'Five thin rays fall on the dial. The prisms make no sound.', 'ok');
        say('Five rays on the dial now. Set them on the gold band.');
        render();
        if (!lessonSeen('prisms')) { setTimeout(lessonDue, reduced() ? 0 : 900); return; }
        if (prismBtns[0] && prismBtns[0].up) prismBtns[0].up.focus({ preventScroll: true });
      }
      function terrFrame(ts) {
        if (!terr.open) return;
        terr.raf = requestAnimationFrame(terrFrame);
        const now = ts || performance.now(), dt = terr.last ? Math.min(0.1, (now - terr.last) / 1000) : 0.016;
        terr.last = now;
        if (terr.finale || lessonOn()) return;
        if (terr.tw) {
          const tw = terr.tw, u = Math.min(1, (now - tw.t0) / tw.ms), e = ease(u);
          terr.pos = [tw.a[0] + (tw.b[0] - tw.a[0]) * e, tw.a[1] + (tw.b[1] - tw.a[1]) * e];
          terrWalkers();
          if (u >= 1) { terr.tw = null; if (tw.done) tw.done(); }
        }
        terrSmoke(now);
        // the light shows the stone once it has rested on it a moment in clear air
        const [br, bc] = terr.beam, key = sk(br, bc);
        const smoky = smokeAt(br, bc, now) >= 0.4;
        if (smoky) terr.clear = 0; else terr.clear += dt;
        if (terr.layer.read) { terr.layer.read.setAttribute('width', (terr.layer.readW * Math.min(1, terr.clear / LOOK_S)).toFixed(1)); terr.layer.read.classList.toggle('is-smoke', smoky); }
        if (!terr.seen[key] && !isBroken(br, bc) && terr.clear >= LOOK_S) {
          terr.seen[key] = cracked(br, bc) ? 'x' : 'o';
          if (cracked(br, bc)) cue('crack', { v: 0.06 }); else cue('tick', { f: 1900, v: 0.02 });
          terrPaint();
        }
      }
      function terraceOpen() {
        if (!northSet() || terraceDone() || modal.style.display === 'none' || (cine && cine.active)) return false;
        terrBuild();
        if (!terr.node) return false;
        if (rig.open) rigClose(true);
        eyeClose(true);
        clearTimeout(terr.hideT);
        walkLoad();
        terr.finale = false;
        terr.open = true; terr.t0 = performance.now(); terr.last = 0;
        terr.node.hidden = false;
        void terr.node.offsetWidth;
        terr.node.classList.add('is-open');
        el.stage.classList.add('is-ov');
        terrFit(); terrPaint();
        if (!snd('lens_slide', { volume: 0.4, rate: 0.7 })) cue('whoosh', { dur: 0.7 });
        if (!said.terrSay) {
          said.terrSay = true;
          say('The terrace, the night of the fire. Light the way, slab by slab.');
          if (legsWalked() === 0 && !get(KEYS.walk)) talkLater(() => talk(LEG_REACT[0][0]), 1200);
        }
        cancelAnimationFrame(terr.raf);
        terr.raf = requestAnimationFrame(terrFrame);
        terr.node.focus({ preventScroll: true });
        render();
        if (!terr.finale) setTimeout(() => { if (terr.open) lessonDue(); }, reduced() ? 0 : 350);
        return true;
      }
      function terraceClose(quiet) {
        if (!terr.open) return false;
        terr.open = false;
        cancelAnimationFrame(terr.raf);
        terr.timers.forEach(clearTimeout); terr.timers = [];
        if (terr.tw) { terr.tw = null; }
        terr.walking = false;
        terr.node.classList.remove('is-open');
        el.stage.classList.toggle('is-ov', rig.open);
        clearTimeout(terr.hideT);
        terr.hideT = setTimeout(() => { if (!terr.open && terr.node) terr.node.hidden = true; }, reduced() ? 0 : 320);
        if (!quiet && el.stage) el.stage.focus({ preventScroll: true });
        render();
        if (raysOn()) setTimeout(raysLeave, 0);
        return true;
      }

      // ---- (15-12, clear instructions) the lesson cards: the first time a rule matters, the room waits on a card that shows her
      //      own situation, labelled, in numbered steps; one button and she plays. Each card is shown once (its key below) ----
      const LESSON_KEY = (id) => 'order_kaleidoscope_lantern_lesson_' + id;
      const PAGE_IMG = './assets/journal_pages/page_25a_kaleidoscope_lantern.webp';
      // the rigging as the printed page draws it: a crop of the page (in page pixels), and its four round blocks on the drum ropes
      const PAGE_CROP = { x: 630, y: 525, w: 180, h: 125 }, PAGE_BLOCKS = [[70, 40], [57.5, 62.5], [41.7, 100.8], [139, 103]];
      const lesson = { node: null, id: '', after: null };
      const lessonOn = () => !!(lesson.node && !lesson.node.hidden);
      const lessonSeen = (id) => get(LESSON_KEY(id)) === 'seen';
      // the crop of the printed page, with its four blocks ringed and the two drums named
      function pageCropSvg(cls) {
        const c = PAGE_CROP;
        return '<svg class="' + cls + '" viewBox="0 0 ' + c.w + ' ' + c.h + '" role="img" aria-label="Your page draws the two rope drums over the lantern. Four round blocks hang on their ropes; they are ringed.">'
          + '<image href="' + PAGE_IMG + '" x="' + (-c.x) + '" y="' + (-c.y) + '" width="1200" height="1703" preserveAspectRatio="none"/>'
          + PAGE_BLOCKS.map(([x, y]) => '<circle class="lr-ref-ring" cx="' + x + '" cy="' + y + '" r="8"/>').join('')
          + '<text class="lr-ref-name" x="48" y="9" text-anchor="middle">big drum</text>'
          + '<text class="lr-ref-name" x="136" y="33" text-anchor="middle">small drum</text></svg>';
      }
      function lessonArt(id) {
        const t = (x, y, s, cl, anchor) => '<text x="' + x + '" y="' + y + '" class="ll-t' + (cl ? ' ' + cl : '') + '" text-anchor="' + (anchor || 'middle') + '">' + s + '</text>';
        const num = (x, y, n) => '<circle cx="' + x + '" cy="' + y + '" r="9" class="ll-num"/>' + t(x, y + 4, n, 'is-num');
        if (id === 'pin') {
          const st = pinStage(), need = pinNeed();
          let beads = '';
          for (let k = 0; k < need; k++) beads += '<circle cx="' + (250 - (need - 1) * 9 + k * 18) + '" cy="112" r="6" class="ll-bead' + (k < 2 ? ' is-on' : '') + '"/>';
          let bars = '';
          for (let k = 0; k < 3; k++) bars += '<rect x="' + (210 + k * 24) + '" y="150" width="20" height="9" rx="4" class="ll-bar' + (k < st ? ' is-on' : '') + '"/>';
          return '<svg class="ll-art" viewBox="0 0 340 178" role="img" aria-label="The little pendulum ticks at each side; press Left on a tick and Right on the next; each push in time lights a bead; full beads raise the pin one of three stages.">'
            + '<path d="M60 22 v6" class="ll-line"/><g class="ll-pend"><line x1="60" y1="26" x2="60" y2="82" class="ll-line is-gold"/><circle cx="60" cy="88" r="9" class="ll-bob"/></g>'
            + '<circle cx="30" cy="80" r="13" class="ll-flash"/><circle cx="90" cy="80" r="13" class="ll-flash is-b"/>'
            + t(60, 14, 'THE PENDULUM', 'is-lab') + t(60, 118, 'a side = a tick', 'is-gold') + num(18, 54, '1')
            + '<rect x="154" y="34" width="82" height="34" rx="17" class="ll-btn is-a"/>' + t(195, 56, '⟲ LEFT', 'is-btn')
            + '<rect x="250" y="34" width="82" height="34" rx="17" class="ll-btn is-b"/>' + t(291, 56, 'RIGHT ⟳', 'is-btn')
            + num(154, 30, '2') + t(195, 86, 'on a tick', 'is-small') + t(291, 86, 'on the next', 'is-small')
            + beads + t(250, 134, 'a bead for each push in time', 'is-small') + num(150, 112, '3')
            + bars + t(166, 158, 'the pin', 'is-small', 'start') + t(282, 158, '→ ✋ Lift', 'is-gold', 'start') + num(150, 154, '4') + '</svg>';
        }
        if (id === 'weights') {
          return '<figure class="ll-fig">' + pageCropSvg('ll-art is-page') + '<figcaption>On your page “The Kaleidoscope Lantern”: the four round blocks, ringed.</figcaption></figure>';
        }
        if (id === 'north') {
          const k0 = mod8(ringIdx);
          let s = '<svg class="ll-art is-plan" viewBox="-132 -128 264 262" role="img" aria-label="The gallery seen from above: the stair you came up is at the bottom, south; the lily arch is at the top, north; the cross arch is on the right, east.">'
            + '<circle r="100" class="ll-wall"/><circle r="48" class="ll-void"/>'
            + '<path d="M0 0 L-17 -88 A90 90 0 0 1 17 -88 Z" class="ll-beam" transform="rotate(' + (k0 * 45) + ')"/>';
          BAYS.forEach((b, k) => {
            const [x, y] = planXY(k, 93);
            s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="12" class="ll-arch' + (k === k0 ? ' is-lit' : '') + '"/>'
              + t(x.toFixed(1), (y + 5).toFixed(1), b.em === 'stair' ? '▼' : b.mark, 'is-mark');
          });
          const [lx, ly] = planXY(k0, 64);   // the label follows the beam to its arch
          return s + '<circle r="11" class="ll-bob"/>' + t(lx.toFixed(1), (ly + 4).toFixed(1), 'the light', 'is-small') + t(0, -112, '⚜ NORTH', 'is-gold')
            + t(0, 120, 'SOUTH · the stair you came up', 'is-lab') + t(131, 46, 'EAST', 'is-lab', 'end') + '</svg>';
        }
        if (id === 'terrace') {
          const sl = (x, y, cl) => '<rect x="' + x + '" y="' + y + '" width="46" height="34" rx="3" class="ll-slab' + (cl ? ' ' + cl : '') + '"/>';
          return '<svg class="ll-art" viewBox="0 0 340 176" role="img" aria-label="A lit slab beside the walkers: a bar fills while the light reads it; a sound slab shows a tick mark, a cracked one a crack; press Walk on a tick mark only.">'
            + sl(20, 30) + sl(70, 30, 'is-lit') + sl(120, 30) + sl(20, 68) + sl(70, 68) + sl(120, 68)
            + '<rect x="78" y="56" width="30" height="5" rx="2" class="ll-read"/><rect x="78" y="56" width="18" height="5" rx="2" class="ll-read is-fill"/>'
            + '<g class="ll-who"><circle cx="93" cy="78" r="4"/><path d="M87 98 q6 -14 12 0 Z"/></g>'
            + num(12, 22, '1') + t(93, 22, 'light a slab beside them', 'is-small') + num(186, 48, '2') + t(198, 52, 'wait: the bar fills', 'is-small', 'start')
            + sl(196, 92, 'is-lit') + t(219, 115, '✓', 'is-ok') + t(219, 140, 'sound:', 'is-small') + t(219, 155, 'Walk', 'is-gold')
            + sl(270, 92) + '<path d="M276 104 l8 4 l-3 6 l9 3 l-2 7 l9 4" class="ll-crack"/>' + t(293, 140, 'cracked:', 'is-small') + t(293, 155, 'never', 'is-gold')
            + num(188, 86, '3') + '<rect x="40" y="128" width="96" height="30" rx="15" class="ll-btn is-a"/>' + t(88, 148, '➜ WALK', 'is-btn') + '</svg>';
        }
        if (id === 'prisms') {
          let s = '<svg class="ll-art is-dial" viewBox="-120 -84 240 200" role="img" aria-label="The passage dial: five coloured dots on five tracks; the gold band across the middle; press the up or down button under a prism to move its dot onto the band.">'
            + '<circle r="80" class="ll-dial"/><rect x="-72" y="-8" width="144" height="16" rx="5" class="ll-band"/>';
          prisms.forEach((v, i) => {
            const x = (i - 2) * 26, y = -(v - BAND) * 12;
            s += '<line x1="' + x + '" y1="-44" x2="' + x + '" y2="44" class="ll-track"/><circle cx="' + x + '" cy="' + y + '" r="6" fill="' + COLORS[i] + '" class="ll-ray"/>'
              + t(x, 57, ROMAN[i], 'is-roman');
          });
          s += t(-100, 4, 'gold', 'is-gold', 'middle') + t(-100, 16, 'band', 'is-gold', 'middle')
            + '<rect x="-86" y="92" width="24" height="20" rx="5" class="ll-btn is-a"/>' + t(-74, 106, '▲', 'is-btn') + '<rect x="-58" y="92" width="24" height="20" rx="5" class="ll-btn is-a"/>' + t(-46, 106, '▼', 'is-btn')
            + t(-26, 106, 'under each prism', 'is-small', 'start') + '</svg>';
          return s;
        }
        return '';
      }
      const LESSONS = {
        pin: { kicker: 'Part I · the iron pin', title: 'Rock in time with the drum', steps: [
          ['Watch the little pendulum', 'It swings beside the buttons. Each time it reaches a side and flashes, that is a tick. You hear a click too.'],
          ['Push on the tick, and change sides', 'On a tick press ⟲ Left. On the next tick press Right ⟳. Then Left again, and so on.'],
          ['Fill the beads', 'Each push in time lights a bead. When all the beads glow, the pin rises one stage, and the ticks get a little quicker.'],
          ['Three stages, then lift', 'After the third stage the pin is loose. Press ✋ Lift out the iron pin.']],
          tip: 'Too early, too late, two pushes on one tick, or the same way twice: the pin sinks one stage. After three slips, help appears.' },
        weights: { kicker: 'Part II · the counterweights', title: 'Hang them where the page draws them', steps: [
          ['Find the four round blocks', 'Your page “The Kaleidoscope Lantern” draws them on the ropes of the two drums. Here they are ringed.'],
          ['Tap the same hook on the rigging', 'Same drum, same rope counted from the left, and the same height: high, halfway or low.'],
          ['Mind the order', 'The big drum first, from its highest block down. The small drum last.']],
          tip: 'A weight in the wrong place falls back onto the catwalk. Nothing is lost: try again. The ringed page stays beside the rigging.' },
        north: { kicker: 'Part II · the northern angle', title: 'Turn the light to the north', steps: [
          ['What the page says', 'Aurelia turned the light “to the northern angle”. So the amber light must rest on the north arch.'],
          ['Find the north', 'The stair you came up is south. On old compass roses a lily ⚜ marks north, and a cross ✚ marks east.'],
          ['Turn, then rest', 'Press ⟲ or ⟳, or tap an arch on the plan. When the light lies on the north, press ✦ Let the light rest here.']],
          tip: 'A wrong arch only stays dark: turn and try again. On a Mac, the arrow keys turn the plan and Enter lets the light rest.' },
        terrace: { kicker: 'Part III · the terrace, 1970', title: 'Light the way, slab by slab', steps: [
          ['Light a slab beside them', 'Use ▲ ▼ ⟲ ⟳, or tap a slab. They only step onto a lit slab right next to them.'],
          ['Wait while the light reads it', 'A bar fills under the light. Then the slab shows ✓ if it is sound, or a crack if it is not.'],
          ['Walk on ✓ only', 'Press ➜ Walk and they step onto it. Lead them to the name at the far end of the terrace.']],
          tip: 'Smoke stops the light from reading: wait for it to drift away. The safe way can turn sideways, or even back.' },
        prisms: { kicker: 'Part III · the passage dial', title: 'Set the five rays on the gold band', steps: [
          ['Each dot is a ray', 'The five prisms, I to V, each throw one coloured dot onto the dial.'],
          ['Move each dot onto the band', 'Press ▲ or ▼ under its prism, or tap its track. On the gold band, its letter shows faintly.'],
          ['Read, then speak', 'With all five on the band, read the letters left to right. Type the word, then press Speak to the dial.']],
          tip: 'No sound tells you when a ray sits true: watch the dots.' }
      };
      function lessonBuild() {
        if (lesson.node) return;
        const host = modal;   // over the whole room, even over the rigging and the terrace that take a phone's whole screen
        const n = document.createElement('div');
        n.className = 'lantern-lesson'; n.hidden = true;
        n.setAttribute('role', 'dialog'); n.setAttribute('aria-modal', 'true'); n.setAttribute('aria-labelledby', 'lantern-lesson-title');
        n.innerHTML = '<div class="lantern-lesson-card cu-guide"><div class="ll-kicker"></div><h3 class="ll-title" id="lantern-lesson-title"></h3>'
          + '<div class="ll-pic"></div><ol class="ll-steps"></ol><p class="ll-tip"></p>'
          + '<button type="button" class="chasm3d-btn is-way ll-go">Got it</button></div>';
        host.appendChild(n);
        lesson.node = n;
        n.querySelector('.ll-go').addEventListener('click', () => lessonClose());
        n.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); lessonClose(); } });
      }
      function lessonShow(id, after) {
        const L = LESSONS[id];
        if (!L || lessonOn() || modal.style.display === 'none') return false;
        lessonBuild();
        const n = lesson.node;
        lesson.id = id; lesson.after = after || null;
        n.querySelector('.ll-kicker').textContent = L.kicker;
        n.querySelector('.ll-title').textContent = L.title;
        n.querySelector('.ll-pic').innerHTML = lessonArt(id);
        n.querySelector('.ll-steps').innerHTML = L.steps.map((s, i) => '<li style="--i:' + i + '"><b><span>' + (i + 1) + '</span>' + s[0] + '</b><em>' + s[1] + '</em></li>').join('');
        n.querySelector('.ll-tip').textContent = L.tip || '';
        n.querySelector('.ll-go').textContent = id === 'pin' ? 'Got it. Start the drum' : 'Got it';
        n.dataset.lesson = id;
        n.hidden = false;
        n.scrollTop = 0;
        void n.offsetWidth; n.classList.add('is-on');
        if (window.ClearUI) window.ClearUI.uncoach(modal);
        eyeClose(true);
        const go = n.querySelector('.ll-go');
        setTimeout(() => { if (lessonOn()) go.focus({ preventScroll: true }); }, 60);
        return true;
      }
      function lessonClose() {
        if (!lessonOn()) return false;
        const id = lesson.id, after = lesson.after;
        set(LESSON_KEY(id), 'seen');
        lesson.node.classList.remove('is-on');
        lesson.node.hidden = true;
        lesson.id = ''; lesson.after = null;
        idleSince = performance.now();
        if (id === 'pin' && !pinOut() && !loose() && !noTimer()) startTicks(700);
        if (id === 'terrace' && terr.open) { terr.t0 = performance.now(); terr.clear = 0; terr.last = 0; }
        if (after) after();
        guideKey = ''; render();
        return true;
      }
      // the card that the room's state asks for now, if she has not seen it; true when one opened
      function lessonDue() {
        if (modal.style.display === 'none' || isDone() || lessonOn() || (cine && cine.active) || (el.howto && !el.howto.hidden)
          || (reward && reward.isOpen()) || (window.RelicUse && window.RelicUse.isOpen()) || view.whirlT) return false;
        const id = !pinOut() ? (loose() ? '' : 'pin')
          : !weightsDone() ? (rig.open ? 'weights' : '')
          : !northSet() ? (rig.open ? '' : 'north')
          : !terraceDone() ? (terr.open && !terr.finale ? 'terrace' : '')
          : !terr.open ? 'prisms' : '';
        if (!id || lessonSeen(id)) return false;
        const focus = { pin: () => el.rockL, weights: () => rig.node && rig.node.querySelector('.lr-hook:not(.is-full)'), north: () => el.turnR,
          terrace: () => terr.node, prisms: () => prismBtns[0] && prismBtns[0].up }[id];
        return lessonShow(id, () => { const f = focus && focus(); if (f && f.focus) f.focus({ preventScroll: true }); });
      }

      // ---- Open / close ----
      const pause = () => (window.EclipseStagePause ? window.EclipseStagePause.remaining(NODE) : 0);
      const sealFace = () => (window.EclipseSheetSeals ? window.EclipseSheetSeals.missing(NODE) : '');
      const stageBefore = () => (window.EclipseStagePause && window.EclipseStagePause.before ? window.EclipseStagePause.before(NODE) : null);
      function canOpen() {
        if (isDone()) return true;
        if (typeof window.isAdminTester === 'function' && window.isAdminTester()) return true;
        return get(PREV) === 'true' && !stageBefore() && !pause() && !sealFace();
      }
      function showHowto(page) {
        if (!el.howto) return;
        howtoPage = page || 0;
        el.howto.hidden = false;
        el.howto.querySelectorAll('.chasm3d-howto-page').forEach((p) => { p.hidden = Number(p.getAttribute('data-page')) !== howtoPage; });
        const pages = el.howto.querySelectorAll('.chasm3d-howto-page').length;
        const count = $('lantern3d-howto-count'); if (count) count.textContent = (howtoPage + 1) + ' of ' + pages;
        const dots = $('lantern3d-howto-dots'); if (dots) dots.querySelectorAll('i').forEach((d, n) => d.classList.toggle('is-on', n === howtoPage));
        const next = $('btn-lantern-howto-next'); if (next) next.textContent = howtoPage === pages - 1 ? 'Begin' : 'Next →';
      }
      const focusTarget = () => (isDone() ? el.done : raysOn() ? (prismBtns[0] && prismBtns[0].up) : northSet() ? el.terraceBtn : pinOut() ? (weightsDone() ? el.turnR : el.rigBtn) : el.rockL);
      function hideHowto() {
        if (el.howto) el.howto.hidden = true;
        set(KEYS.howto, 'seen');
        const target = focusTarget();
        if (target && modal.style.display !== 'none') target.focus({ preventScroll: true });
        resumeAct();
      }
      // back in the room: the act under way takes up where she left it (the drum ticks, the rigging or the terrace opens)
      let resumeT = 0;
      function resumeAct() {
        clearTimeout(resumeT);
        if (modal.style.display === 'none' || isDone() || (cine && cine.active) || (el.howto && !el.howto.hidden)) return;
        if (lessonDue()) return;
        if (!pinOut()) {
          if (!loose() && !(window.ClearUI && window.ClearUI.on(modal))) talkLater(() => once('act1', AURELIA('Hear that? The old drum still ticks. Rock the ring with it, little bird.')), 1400);
        } else if (!weightsDone()) resumeT = setTimeout(() => rigOpen(), reduced() ? 100 : 600);
        else if (northSet() && !terraceDone()) resumeT = setTimeout(() => terraceOpen(), reduced() ? 100 : 600);
      }
      if (el.help) el.help.addEventListener('click', () => { eyeClose(true); showHowto(0); });
      // the How to play gets its line about the eye-piece, and the fragment at the end is its photograph
      const how0 = modal.querySelector('.chasm3d-howto-page[data-page="0"]');
      if (how0 && !how0.querySelector('.lantern-howto-eye')) {
        const p = document.createElement('p');
        p.className = 'lantern-howto-eye';
        p.innerHTML = '<strong>👁 Look through the lantern</strong> to turn it with your own hand: a twist anywhere on the glass turns the ring, and a drag on a petal turns its prism.';
        how0.appendChild(p);
      }
      const HOWTO_TEXT = [
        'Watch the little pendulum: a tick is when it reaches a side. On a tick press <span class="cu-key">⟲ Left</span>, on the next <span class="cu-key">Right ⟳</span>. Each push in time lights a bead; full beads raise the pin. Three stages, then <span class="cu-key">✋ Lift</span>.',
        'Your page “The Kaleidoscope Lantern” draws four round blocks on the drum ropes. Tap the same hooks: big drum first, top down; small drum last. Then turn the light north with <span class="cu-key">⟲</span> <span class="cu-key">⟳</span> and press <span class="cu-key">✦ Let the light rest here</span>.',
        'Move the light onto a slab beside the walkers and wait: it shows ✓ or a crack. On ✓, press <span class="cu-key">➜ Walk</span>. Then press <span class="cu-key">▲</span> <span class="cu-key">▼</span> under each prism until its dot sits on the gold band, and speak the word.'
      ];
      HOWTO_TEXT.forEach((html, i) => {
        const p = modal.querySelector('.chasm3d-howto-page[data-page="' + i + '"] > p:not(.lantern-howto-eye)');
        if (p) p.innerHTML = html;
      });
      const fragImg = modal.querySelector('img.lantern-fragment');
      if (fragImg) fragImg.src = './assets/items/item_mirror_fragment_8.png';
      const hb = $('btn-lantern-howto-back'), hn = $('btn-lantern-howto-next'), hs = $('btn-lantern-howto-skip');
      if (hb) hb.addEventListener('click', () => { if (howtoPage === 0) hideHowto(); else showHowto(howtoPage - 1); });
      if (hn) hn.addEventListener('click', () => { if (howtoPage >= el.howto.querySelectorAll('.chasm3d-howto-page').length - 1) hideHowto(); else showHowto(howtoPage + 1); });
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
        if (e.target.closest && (e.target.closest('.chasm3d-reward') || e.target.closest('.relic-tray'))) return;
        const panel = el.dispatch && el.dispatch.closest('.chasm3d-panel');
        if (panel && panel.contains(e.target) && (panel.scrollHeight > panel.clientHeight + 1 || panel.parentElement.scrollHeight > panel.parentElement.clientHeight + 1)) return;
        if (el.howto && el.howto.contains(e.target)) return;
        e.preventDefault();
      }
      function openLanternModal() {
        if (!canOpen()) {
          const toast = typeof window.showDesertToast === 'function' ? window.showDesertToast : null;
          if (!toast) return;
          const wait = window.EclipseStagePause ? window.EclipseStagePause.opensIn(NODE) : '';
          if (get(PREV) !== 'true') toast('✦ THE DOOR IS SHUT ✦ The Kaleidoscope Lantern opens after the Hall of Mirrors (Station 26).');
          else if (wait) toast('The candles of Tower III are still burning down. The Kaleidoscope Lantern opens in ' + wait + '.');
          else toast('The door of the Kaleidoscope Lantern opens with the seal printed on ' + (window.EclipseSheetSeals && window.EclipseSheetSeals.page ? window.EclipseSheetSeals.page(NODE) : 'the page “The Kaleidoscope Lantern”') + ': scan it with your camera.');
          return;
        }
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        drawPanel();
        buildMarks();
        eyeBuild();
        eyeClose(true);
        modal.style.display = 'flex';
        modal.classList.remove('closing');
        lockHubScroll(true);
        modal.addEventListener('wheel', stopHubScroll, { passive: false });
        modal.addEventListener('touchmove', stopHubScroll, { passive: false });
        returnFocusTo = document.activeElement;
        if (!W && el.stage3d) W = buildWorld();
        if (W) bindPointer();
        if (W && !cine && el.stage && P.cinema) {
          cine = P.cinema(el.stage, {
            reduced,
            onShot: (i, sh) => {
              if (sh.line) subtitle(sh.line, (sh.sub || sh.dur) + 30);
              if (sh.title) cue('whoosh', { dur: 1.8 });
              if (sh.line && /Aurelia lights its wick/.test(sh.line)) { view.wickT = performance.now() + 1200; setTimeout(() => cue('flame', { dur: 1.4 }), 1200); }
              if (sh.shake) setTimeout(() => { if (cine && cine.active) aureliaDoes('shake'); }, 2200);   // what the subtitle says she does, she does
            }
          });
        }
        if (el.stage) el.stage.classList.toggle('is-flat', !W);
        if (W && 'ResizeObserver' in window && !el.stage.__lanternFit) { el.stage.__lanternFit = true; new ResizeObserver(fit).observe(el.stage); }
        fit();
        prisms = loadPrisms();
        ringIdx = northSet() ? 0 : pinOut() ? (parseInt(get(KEYS.ring) || String(RING_AFTER_WHIRL), 10) || 0) : RING_START;
        ringHome = ringIdx;
        rocks = 0; lastRock = 0; slideSaid = false;
        said = {}; talkTimers.forEach(clearTimeout); talkTimers = [];
        if (!pinOut() && !loose() && !noTimer()) startTicks(900); else stopTicks();
        view.snapNext = true; view.phase = ''; view.whirlT = 0; view.winT = 0; view.final = isDone(); view.rockT = 0; view.wickT = 0; view.hover = null; view.drag = null;
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        if (W) { W.cam.p = null; W.cam.dist = W.cam.tDist = 1; W.aSpot = null; W.aPath = null; W._envDoor = null; }   // the Hub cleared the wind of the terrace when the room closed: set it again
        if (el.fade) el.fade.classList.remove('is-on');
        if (el.speaker && window.EclipseMirrorSpeaker) window.EclipseMirrorSpeaker.render(NODE, el.speaker);
        // (11-12, clear game) the Wire greets her by part (game-radio.js OPEN); the panel's line is what to do now
        if (isDone()) applyVictory();
        idleSince = performance.now(); turned = false; prismMoved = false;
        clearInterval(guideTimer); guideTimer = setInterval(guideTick, 250);
        render();
        syncWorld();
        setTimeout(mood, 700);
        const finishOpen = () => {
          if (get(KEYS.howto) !== 'seen' && !isDone()) { showHowto(0); return; }
          const target = focusTarget();
          if (target) setTimeout(() => { if (modal.style.display !== 'none') target.focus({ preventScroll: true }); }, 60);
          resumeAct();
        };
        lastT = 0;
        cancelAnimationFrame(raf);
        if (W) raf = requestAnimationFrame(frame);
        if (W && cine && !reduced() && !isDone() && !pinOut() && get(KEYS.cineIntro) !== 'seen') {
          set(KEYS.cineIntro, 'seen');
          view.wickT = performance.now() + 60000;   // the wick is dark until Aurelia lights it in the second shot
          cine.start(openingShots(), () => { if (view.wickT > performance.now()) view.wickT = performance.now() - 2000; finishOpen(); });
        } else finishOpen();
      }
      function closeLanternModal() {
        if (modal.style.display === 'none') return;
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        if (cine && cine.active) cine.skip();
        if (window.RelicUse && window.RelicUse.isOpen()) window.RelicUse.close();
        eyeClose(true);
        rigClose(true); terraceClose(true);
        if (lesson.node) { lesson.node.hidden = true; lesson.node.classList.remove('is-on'); lesson.id = ''; lesson.after = null; }
        stopTicks(); clearTimeout(slideT); clearTimeout(resumeT); clearInterval(guideTimer); guideTimer = 0;
        if (window.ClearUI) window.ClearUI.uncoach(modal);
        talkTimers.forEach(clearTimeout); talkTimers = [];
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        clearTimeout(rewardTimer);
        if (reward) reward.hide(true);
        if (el.fade) el.fade.classList.remove('is-on');
        modal.classList.add('closing');
        modal.removeEventListener('wheel', stopHubScroll);
        modal.removeEventListener('touchmove', stopHubScroll);
        cancelAnimationFrame(raf);
        setTimeout(() => { modal.style.display = 'none'; modal.classList.remove('closing'); lockHubScroll(false); }, 220);
        if (returnFocusTo && typeof returnFocusTo.focus === 'function' && document.contains(returnFocusTo)) returnFocusTo.focus();
        returnFocusTo = null;
        if (justSet) { justSet = false; showMirror(); }
      }
      function showMirror() {
        if (document.documentElement.dataset.mapPath !== 'stage' && typeof window.switchMapPath === 'function') window.switchMapPath('stage', true);
        else if (window.StageMirror && typeof window.StageMirror.refresh === 'function') window.StageMirror.refresh();
        const wrap = document.getElementById('stage-map-canvas-wrap');
        if (wrap && wrap.offsetParent) setTimeout(() => wrap.scrollIntoView({ behavior: 'smooth', block: 'center' }), 260);
      }
      window.openKaleidoscopeLanternModal = openLanternModal;
      window.closeKaleidoscopeLanternModal = closeLanternModal;
      window.STAGE_OPENERS = window.STAGE_OPENERS || {};
      window.STAGE_OPENERS[NODE] = openLanternModal;
      if (el.close) el.close.addEventListener('click', closeLanternModal);
      if (el.done) el.done.addEventListener('click', showReward);
      modal.addEventListener('click', (e) => { if (e.target === modal) closeLanternModal(); });
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || modal.style.display === 'none') return;
        if (window.RelicUse && window.RelicUse.isOpen()) return;
        if (cine && cine.active) { e.stopImmediatePropagation(); e.preventDefault(); cine.skip(); return; }
        if (el.howto && !el.howto.hidden) { e.stopImmediatePropagation(); hideHowto(); return; }
        if (lessonOn()) { e.stopImmediatePropagation(); lessonClose(); return; }
        if (reward && reward.isOpen()) { if (reward.escape()) e.stopImmediatePropagation(); return; }
        if (E.open) { e.stopImmediatePropagation(); eyeClose(); if (E.toggle) E.toggle.focus({ preventScroll: true }); return; }
        if (rig.open) { e.stopImmediatePropagation(); rigClose(); return; }
        if (terr.open) { e.stopImmediatePropagation(); terraceClose(); return; }
        closeLanternModal();
      }, true);

      // ---- The card of the room on the Quest Map ----
      window.STAGE_CARDS = window.STAGE_CARDS || {};
      window.STAGE_CARDS[NODE] = () => {
        const thumb = './assets/thumbnails/kaleidoscope_lantern_preview.webp';
        if (isDone()) {
          return {
            badge: 'STATION 27 // FRAGMENT VIII', status: 'THE TERRACE IS OPEN ✓', statusClass: 'status-done-badge', phase: 'done',
            title: 'The Kaleidoscope Lantern', thumb,
            lore: 'Silvia freed the jammed lantern ring and aligned its stained-glass prisms, opening the way to the high northern terrace.',
            rewardsTitle: 'REWARDS EARNED',
            rewards: [
              { icon: '🪞', label: 'Fragment VIII', desc: 'Eighth piece of the mirror' },
              { icon: '📍', label: 'Aurelia’s Iron Pin', desc: 'Recovered from the lantern gears' }
            ],
            btnText: 'Revisit the lantern ➔', action: openLanternModal, hideReturnBtn: true
          };
        }
        return {
          badge: 'STATION 27 // STAGE PATH', status: 'THE GALLERY IS OPEN ✦', statusClass: 'status-live-badge', phase: 'open',
          title: 'The Kaleidoscope Lantern', thumb,
          lore: 'Suspended thirty paces above the auditorium hangs a great brass lantern of cut crystal and coloured glass. Climb to the gallery and wake its prism light.',
          rewards: [],
          btnText: '✦ CLIMB TO THE LANTERN ➔', action: openLanternModal, hideReturnBtn: true
        };
      };

      // ---- For the smoke tests and the probe ----
      window.__lantern = {
        state: () => ({ pin: pinOut(), loose: loose(), rocks, stage: pinStage(), ring: mod8(ringIdx), hung: hung(), weights: weightsDone(), north: northSet(), legs: legsWalked(), rays: raysOn(),
          prisms: prisms.slice(), aligned: aligned(), done: isDone(), answer: answerSeen(), whirl: !!view.whirlT, misses: missesOf(), rig: rig.open, terrace: terr.open, noTimer: noTimer(), key: keyMode(), help: pinHelp() }),
        rock, lift: () => liftPin(false), useKey, turnRing, setRing, rest, turnPrism, speak, lookTwice, askTwice, askKey,
        // Act I: when the next tick of the drum falls (ms from now)
        tickIn: () => { const P = pinPeriod(), now = performance.now(); if (now < tickT0) return tickT0 - now; return tickT0 + Math.ceil((now - tickT0) / P) * P - now; },
        period: () => pinPeriod(), toggleNoTimer,
        // Act II: the rigging
        hang, want: () => HANG.slice(), rigOpen: () => rigOpen(), rigClose: () => rigClose(),
        hookAt: (h) => { const g = rig.hooks[h]; if (!g || !rig.open) return null; const b = g.querySelector('.lr-hit').getBoundingClientRect(); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2), Math.round(b.width)]; },
        // Act III: the terrace
        terrace: () => ({ open: terr.open, leg: terr.leg, at: terr.at.slice(), beam: terr.beam.slice(), walking: terr.walking, finale: terr.finale, seen: Object.assign({}, terr.seen),
          broken: terr.broken.map((b) => b.slice()), legs: legsWalked(), rows: legOf().rows.slice(), goal: legOf().goal.slice(), view: [terr.r0, terr.rv] }),
        terraceOpen: () => terraceOpen(), terraceClose: () => terraceClose(), beamTo, advance, pad: terrPad, smoke: (r, c) => smokeAt(r, c),
        slabAt: (r, c) => { const g = terr.slabs[sk(r, c)]; if (!g || !terr.open) return null; const b = g.querySelector('rect').getBoundingClientRect(); return [Math.round(b.left + b.width / 2), Math.round(b.top + b.height / 2), Math.round(b.width), Math.round(b.height)]; },
        padAt: (k) => { const b = terr.btns[k] || (k === 'done' ? terr.done : k === 'back' ? terr.back : null); if (!b || b.hidden || !terr.open) return null; const r = b.getBoundingClientRect(); return [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2), Math.round(r.width), Math.round(r.height)]; },
        word: WORD, second: SECOND, band: BAND,
        gfx: () => W,
        cine: () => !!(cine && cine.active), skipCine: () => { if (cine) cine.skip(); },
        // play one of the two films again (for screenshots of every shot): 'intro' or 'outro'
        film: (which) => {
          if (!cine) return false;
          if (which !== 'outro') view.wickT = performance.now() + 60000;
          else if (isDone()) {
            view.winT = performance.now() - 1400; view.final = false;   // the film starts 1.4 s after the word, as it does in play
            // and the gallery as the word leaves it: Hermes at the gears, Aurelia by the north door
            if (W && W.hermes) { W.hermes.position.set(HERMES_AT[0], 0.02, HERMES_AT[1]); W.hermes.rotation.y = faceYaw(-HERMES_AT[0], -0.2 - HERMES_AT[1]); }
            if (W) { W.hWalk = 0; W.hPath = null; W.glinted = false; steerAurelia(true); }
          }
          cine.start(which === 'outro' ? closingShots() : openingShots(), () => {
            if (view.wickT > performance.now()) view.wickT = performance.now() - 2000;
            if (which === 'outro' && isDone()) view.final = true;
          }, { fade: true });
          return true;
        },
        showReward: () => showReward(), rewardOpen: () => !!(reward && reward.isOpen()),
        world: () => {
          if (!W) return { gl: false };
          const r2 = (v) => +v.toFixed(2);
          return {
            gl: true, phase: view.phase, win: r2(sinceWin()), post: !!(W.fx && W.fx.post), ringA: r2(view.ringA), beam: r2(W.beamK),
            pinUp: r2(W.pinUp), door: r2(W.doorOpen), rays: W.rays.map((m) => r2(m.material.opacity)),
            letters: W.letters.map((m) => r2(m.material.opacity)), answer: W.winLetters.map((m) => r2(m.material.opacity)),
            aurelia: W.aurelia ? [r2(W.aurelia.position.x), r2(W.aurelia.position.z)] : null,
            hermes: W.hermes ? [r2(W.hermes.position.x), r2(W.hermes.position.z)] : null
          };
        },
        screenOf: (x, y, z) => {
          if (!W) return null;
          W.camera.updateMatrixWorld();
          const v = new W.T.Vector3(x, y, z).project(W.camera), r = el.stage.getBoundingClientRect();
          return [Math.round(r.left + (v.x + 1) / 2 * r.width), Math.round(r.top + (1 - v.y) / 2 * r.height)];
        },
        pinAt: () => { if (!W) return null; const p = new W.T.Vector3(); W.pin.getWorldPosition(p); return [p.x, p.y + 0.15, p.z]; },
        trackAt: (i, j) => trackPos(i, j),
        frames: (n) => { for (let i = 0; i < (n || 1); i++) drawFrame(performance.now() + i * 33, 1 / 30); },
        // the eye-piece: its state, and where things are on the page (for real pointer events)
        eyeOpen: () => eyeOpen(), eyeClose: () => eyeClose(),
        eye: () => ({ open: E.open, rot: +E.rot.toFixed(3), po: E.po.map((v) => +v.toFixed(2)), calm: +E.calm.toFixed(2), lesson: E.lesson, act: E.act ? E.act.dataset.act || '' : '',
          glide: E.glide, drag: E.drag ? E.drag.kind : '', R: Math.round(E.R), size: [E.w, E.h], c: [Math.round(E.cx), Math.round(E.cy)], inset: [Math.round(E.ix), Math.round(E.iy), Math.round(E.ir)], shrink: +E.shrink.toFixed(1) }),
        eyeXY: (frac, deg) => { if (!E.canvas) return null; const r = E.canvas.getBoundingClientRect(), a = (deg - 90) * Math.PI / 180; return [Math.round(r.left + E.cx + Math.cos(a) * E.R * frac), Math.round(r.top + E.cy + Math.sin(a) * E.R * frac)]; },
        eyePetal: (i, k, s) => { if (!E.canvas) return null; const r = E.canvas.getBoundingClientRect(), l = eyeLobe(i, k == null ? 2 : k, s || 1); return { x: Math.round(r.left + E.cx + l.x), y: Math.round(r.top + E.cy + l.y), deg: Math.round((l.a + Math.PI / 2) * 180 / Math.PI), frac: ringAt(i) }; },
        settle: () => { view.whirlT = 0; view.winT = 0; view.final = isDone(); view.snapNext = true; syncWorld(); if (W) { W.cam.p = null; W.aPath = null; } }
      };
    })();
