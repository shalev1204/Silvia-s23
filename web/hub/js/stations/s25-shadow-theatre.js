    // =========================================================================
    // STATION 25 · THE SHADOW THEATRE (Tower III, Stage Path · node 45)
    // A little theatre of light and shade: three Venetian oil lamps on an iron rail of seven hooks, a linen screen, and
    // three brass figures in two grooves of the boards (the crescent moon in the back groove, near the lamps; the tower
    // and the masked stranger in the front groove, near the linen). Every burning lamp throws its own shadow of every
    // figure onto the linen, drawn here from the real projection: a figure stands m times bigger on the linen, where
    // m = (lamp to linen) / (lamp to figure), so the moon (m = 2.5) throws a big shadow that runs fast.
    // Part I is the page “The Shadow Theatre” (23A): set the lamps and the figures as the engraving draws them, and the
    // linen comes down. Part II only exists here: the prompter's book holds a play in three scenes; each scene, played
    // right, puts the crescent's shadow exactly over the tower's (the moon halfway between the flame and the tower) and two
    // letters burn there for a few seconds, then go out (she reads them in the shadow, or plays the scene again, at a cost of time).
    // Part III only exists here: three tableaux from Aurelia's memory, shadow pictures drawn faint on the linen that she rebuilds
    // with lamps, figures and, at last, Aurelia's hand candle. Then the six letters, said as one word (ALWAYS, A-19).
    // (Rebuilt longer and harder 7-12-2026, Proposal A: scratch/verifications/longer_games/s25/DESIGN.md.)
    // The paper has no letters; the web makes them. What the page shows against a lamp (with “The Disc and the Vow”) is
    // never drawn here: the last hint explains the gesture only.
    // Reward: Fragment VI of the mirror, the Twin Disc (A-10, A-44), "A. · Autumn 1970" on its back, the glyph L (A-39),
    // and Aurelia's Letter II (aurelia-letters.js, room 5, unlocks from the completed flag).
    // =========================================================================
    (function initShadowTheatre() {
      const modal = document.getElementById('modal-shadow-theatre');
      if (!modal) return;
      const sfx = window.sfx || null;
      const $ = (id) => document.getElementById(id);
      const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
      const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
      const cue = (kind, o) => { const a = window.EclipseAmbience; return !!(a && a.sfx && a.sfx(kind, o)); };
      const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const ease = (u) => u * u * (3 - 2 * u);
      const NODE = 45;
      const PREV = 'order_fly_tower_completed';
      const KEYS = {
        done: 'order_shadow_theatre_completed',
        set: 'order_shadow_theatre_set',
        scenes: 'order_shadow_theatre_scenes',
        stage: 'order_shadow_theatre_stage',
        specs: 'order_shadow_theatre_spectacles',  // 'used:<scene>' once the Servant's spectacles lent their twin (never spent)
        tableaux: 'order_shadow_theatre_tableaux',  // '0'..'3': Aurelia's memories rebuilt in shadow (Part III)
        bell: 'order_shadow_theatre_bell',          // '<part>:1' after a wrong ring in that part (set, scene0..2): the next wrong one puts the flames out
        word: 'order_shadow_theatre_word_misses'    // '0'..'2': wrong words said; the third darkens the linen and memory III is to be drawn again
      };
      const HOWTO_KEY = 'order_shadow_theatre_howto', CINE_INTRO = 'order_shadow_theatre_cine_intro', GESTURE_KEY = 'order_shadow_theatre_gesture_seen';
      // a recorded effect of the Stage Path (stage-frame.js); false while it is not loaded, so the room's synth cue answers instead
      const snd = (name, o) => { try { const f = window.StageFrame; return !!(f && typeof f.sound === 'function' && f.sound(name, o)); } catch (e) { return false; } };
      const WORD = 'ALWAYS', WORD_TRIES = 3;
      const BURN_S = 6.5, REPLAY_REST = 20;   // how long two letters burn before the flame gutters; how long the lamps rest after a replay

      // ---- Live words from the two of them on the radio (game-radio.js): a key makes a line once a visit ----
      function talk(entry, key) {
        if (!entry || modal.style.display === 'none') return;
        try {
          if (key && window.EclipseRadio && window.EclipseRadio.beat) window.EclipseRadio.beat(key, entry, { force: true });
          else if (window.GameRadio && window.GameRadio.say) window.GameRadio.say(entry);
        } catch (e) {}
      }
      const misses = { set: 0, play: 0, word: 0 }, replayed = {};
      // (11-12, clear game: clear-ui.js) every line on the Wire is short: one breath, then the room speaks again
      const MISS_SET = {
        1: { who: 'Hermes', text: 'Not quite. The linen knows your page better than I do.' },
        3: { who: 'Aurelia', text: 'Measure the page with your finger, little bird. Rail, then boards.' },
        6: { who: 'Hermes', text: 'Slowly. One lamp, then one figure.' }
      };
      const MISS_PLAY = {
        1: { who: 'Hermes', text: 'The book stays shut. Read its four lines again.' },
        3: { who: 'Aurelia', text: 'Watch the shadows, not the brass.' },
        6: { who: 'Hermes', text: 'The little drawing in the margin shows where the moon sits.' }
      };
      const SCENE_REACT = [
        { who: 'Aurelia', text: 'Did you catch them, little bird? They do not stay.' },
        { who: 'Aurelia', text: 'I knew those two windows. One scene more.' },
        { who: 'Hermes', text: 'Aurelia is crying, Silvia, and smiling.' }
      ];
      const REPLAY_REACT = [
        { who: 'Hermes', text: 'Once more, for the lady in the first row.' },
        { who: 'Aurelia', text: 'Again? Good. I could watch it a hundred times.' }
      ];
      const TAB_START = [
        { who: 'Aurelia', text: 'Give me back what I saw here. One flame, the tower, the moon.' },
        { who: 'Aurelia', text: 'Two lights now. Count the shadows before you move.' },
        { who: 'Hermes', text: 'Her hand candle burns low. Its shadows will be giants.' }
      ];
      const TAB_TAKEN = [
        { who: 'Hermes', text: 'I remember that moon.' },
        { who: 'Aurelia', text: 'Two discs, one sky. Thank you, little bird.' },
        { who: 'Hermes', text: 'As tall as a tower? I will not argue tonight.' }
      ];
      const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

      // ---- The stage, in metres: x across (left to right as seen from the hall), y up, z toward the hall ----
      const STAGE_Y = 0.5, LAMP_Z = -2.0, FLAME_Y = 2.05, RAIL_Y = 2.62;
      // Hermes stands behind the moon's groove (the moon slides past him into the right wings): a step in from the wing while the
      // stage is seen from above, so the high camera holds all of him; out by the wing when the linen is down, so its right post
      // does not hide him from the house. He walks between the two (the fx kit's gait plants his feet).
      const HERMES_Z = -1.6, HERMES_IN = 2.5, HERMES_OUT = 3.1;
      const hermesSpot = () => ((!isSet() || view.user === 'back') && !isDone() ? HERMES_IN : HERMES_OUT);
      const Z = { moon: -1.2, tower: -0.4, mask: -0.34 };
      const CANDLE_Z = -1.75, CANDLE_Y = 1.05;                          // Aurelia's hand candle on its stand: low, and behind the moon
      const SCR = { x0: -2, x1: 2, y0: 0.55, y1: 3.0, k: 256 };       // the linen (z = 0) and its canvas, 256 px a metre
      const CW = Math.round((SCR.x1 - SCR.x0) * SCR.k), CH = Math.round((SCR.y1 - SCR.y0) * SCR.k);
      const hookX = (h) => -1.8 + 0.6 * h;                              // seven hooks, I to VII
      const notchX = (n) => (n <= 0 ? -3.25 : n >= 14 ? 3.25 : -1.8 + 0.3 * (n - 1));   // notches 1..13 (marks on the odd ones), 0 and 14 are the wings, behind the curtains
      const onStage = (n) => n >= 1 && n <= 13;
      const MOON_Y = [1.668, 1.768, 1.868, 1.962, 2.055];               // the five turns of the moon's winch
      const mOf = (z) => -LAMP_Z / (z - LAMP_Z);                        // how much bigger a figure stands on the linen
      const LAMP_NAMES = ['the left lamp', 'the middle lamp', 'the right lamp'];
      const ITEMS = [
        { id: 'lamp0', icon: '🪔', label: 'Left lamp' }, { id: 'lamp1', icon: '🪔', label: 'Middle lamp' }, { id: 'lamp2', icon: '🪔', label: 'Right lamp' },
        { id: 'moon', icon: '🌙', label: 'Moon' }, { id: 'tower', icon: '🏰', label: 'Tower' }, { id: 'mask', icon: '🎭', label: 'Stranger' },
        { id: 'candle', icon: '🕯', label: 'Candle' }
      ];
      const FIG_NAME = { moon: 'the moon', tower: 'the tower', mask: 'the stranger' };
      const WINCH = ['all the way down', 'low', 'halfway', 'high', 'all the way up'];

      // The play in the prompter's book. The moon always stands halfway between the burning flame and the tower:
      // there, and only there, its shadow falls on the tower's (the moon is twice as far from the linen).
      const SCENES = [
        { roman: 'I', title: 'The Tower Alone', lamp: 0, tower: 7, mask: 'wings', moon: [4, 4], at: 'crown', letters: 'AL',
          lines: ['One flame burns, on the first hook.', 'The tower stands at mid-stage, on the fourth mark.', 'The stranger waits in the wings.', 'The moon climbs over the tower and crowns it.'] },
        { roman: 'II', title: 'The Stranger', lamp: 6, tower: 5, mask: 6, moon: [9, 2], at: 'windows', letters: 'WA',
          lines: ['One flame burns, on the last hook.', 'The tower stands on the third mark.', 'The stranger comes close to the tower, one step toward the flame.', 'The moon looks in at the tower’s windows.'] },
        { roman: 'III', title: 'The Vow', lamp: 3, tower: 11, mask: 'wings', moon: [9, 0], at: 'door', letters: 'YS',
          lines: ['One flame burns, on the middle hook.', 'The tower stands on the sixth mark.', 'The stranger goes back into the wings.', 'The moon comes down to the tower’s door.'] }
      ];

      const el = {
        close: $('btn-close-shadow'), speaker: $('shadow-speaker'), dispatch: $('shadow-dispatch-text'),
        setCard: $('shadow-set-card'), hands: $('shadow-hands'), chips: $('shadow-chips'), readout: $('shadow-readout'),
        left: $('btn-shadow-left'), right: $('btn-shadow-right'), up: $('btn-shadow-up'), down: $('btn-shadow-down'), act: $('btn-shadow-act'),
        check: $('btn-shadow-check'), setFeedback: $('shadow-set-feedback'),
        playGame: $('shadow-play-game'), book: $('shadow-book'), strip: $('shadow-strip'), prompt: $('btn-shadow-prompt'), playFeedback: $('shadow-play-feedback'),
        tabGame: $('shadow-tab-game'), memory: $('shadow-memory'), tabFeedback: $('shadow-tab-feedback'),
        replay: $('shadow-replay'), replayWord: $('shadow-replay-word'),
        wordGame: $('shadow-word-game'), wordStrip: $('shadow-word-strip'), input: $('shadow-word-input'), speak: $('btn-shadow-speak'), wordFeedback: $('shadow-word-feedback'),
        hint: $('shadow-hint'), victory: $('shadow-victory'), victoryText: $('shadow-victory-text'), fragment: $('shadow-fragment-svg'), done: $('btn-shadow-reward'),
        stage: $('shadow3d-stage'), canvas: $('shadow3d-canvas'), marks: $('shadow3d-marks'), hudStrip: $('shadow3d-strip'), viewBtn: $('btn-shadow-view'),
        subtitle: $('shadow3d-subtitle'), fade: $('shadow3d-fade'), status: $('shadow3d-status'), howto: $('shadow3d-howto'), help: $('btn-shadow-howto')
      };

      const isDone = () => get(KEYS.done) === 'true';
      const isSet = () => isDone() || get(KEYS.set) === 'true';
      const scenesDone = () => (isDone() ? 3 : clamp(parseInt(get(KEYS.scenes) || '0', 10) || 0, 0, 3));
      // Part III: how many of Aurelia's tableaux she has rebuilt (an old save at the word starts them from the first)
      const tabsDone = () => (isDone() ? 3 : scenesDone() < 3 ? 0 : clamp(parseInt(get(KEYS.tableaux) || '0', 10) || 0, 0, 3));
      const wordOpen = () => isDone() || (scenesDone() >= 3 && tabsDone() >= 3);
      const wordMisses = () => clamp(parseInt(get(KEYS.word) || '0', 10) || 0, 0, 2);   // wrong words said since memory III was drawn

      // ---- What stands on the stage (saved, so she finds it as she left it) ----
      // (the candle is Aurelia's hand candle, on a little iron stand in the back groove behind the moon: only the last tableau uses it)
      const START = () => ({ lamps: [{ h: 4, lit: false }, { h: 5, lit: false }, { h: 6, lit: false }], moon: { n: 11, up: false, lv: 1 }, tower: { n: 3, up: false }, mask: { n: 9, up: false }, candle: { n: 13, lit: false } });
      const SOLVED = () => ({ lamps: [{ h: 1, lit: true }, { h: 3, lit: true }, { h: 5, lit: true }], moon: { n: 4, up: true, lv: 1 }, tower: { n: 7, up: true }, mask: { n: 10, up: true }, candle: { n: 13, lit: false } });
      function valid(s) {
        if (!s || !Array.isArray(s.lamps) || s.lamps.length !== 3 || !s.moon || !s.tower || !s.mask) return false;
        const h = s.lamps.map((l) => l.h);
        return h.every((v) => Number.isInteger(v) && v >= 0 && v <= 6) && h[0] < h[1] && h[1] < h[2]
          && [s.moon.n, s.tower.n, s.mask.n].every((n) => Number.isInteger(n) && n >= 0 && n <= 14) && s.tower.n < s.mask.n
          && Number.isInteger(s.moon.lv) && s.moon.lv >= 0 && s.moon.lv <= 4;
      }
      function load() {
        try {
          const s = JSON.parse(get(KEYS.stage) || 'null');
          if (s && !(s.candle && Number.isInteger(s.candle.n) && s.candle.n >= 1 && s.candle.n <= 13)) s.candle = { n: 13, lit: false };   // a save from before the candle
          if (valid(s)) { s.candle.lit = !!s.candle.lit; return s; }
        } catch (e) {}
        return isSet() ? SOLVED() : START();
      }
      let S = load();
      const save = () => set(KEYS.stage, JSON.stringify(S));
      let sel = 'lamp0';
      let busy = false;                       // while a scene burns in or the film runs, the stage hands wait

      // ---- Hints (hub/js/hint-ladder.js): one ladder for each part. (11-12, clear game) short: 1 a nudge, 2 the method,
      //      3 near the answer; they arrive on the Wire as gold strips and stay in Notes ----
      const SET_HINT_TEXTS = [
          'Your page “The Shadow Theatre” shows where each lamp hangs and each figure stands.',
          'Measure the page with a finger: seven hooks on the rail, seven marks on the boards. Mind the moon’s height.',
          'Hold the page to a lamp, “The Disc and the Vow” facing you: its openings mark the hooks.'
        ], PLAY_HINT_TEXTS = [
          'Set every line of the scene. Put out each lamp the scene does not want.',
          'The moon’s shadow is big and fast. Watch the linen, not the brass, and use ▲ ▼.',
          'The dotted circle in the book’s margin shows where the moon’s shadow must sit.'
        ], TAB_HINT_TEXTS = [
          'The pale drawing is her memory. Which figures made it? Send the others to the wings.',
          'Count one figure’s shadows: one shadow, one flame. Two shadows, two flames.',
          'Set the tower first, then the moon and its height. The low candle casts tall shadows.'
        ], WORD_HINT_TEXTS = [
          'Two letters from each scene, in the play’s order. Missed one? See that scene again.',
          'Six letters, one word. Hermes once engraved it in a promise to Aurelia.',
          'Put the three pairs one after another, with no spaces, and say them as one word.'
        ];
      const setHints = window.EclipseHints.define({
        id: 's25-set', station: 'Station 25', title: 'how the stage was set', group: 'stage',
        anchor: el.setFeedback, solved: isSet,
        texts: SET_HINT_TEXTS
      });
      const playHints = window.EclipseHints.define({
        id: 's25-play', station: 'Station 25', title: 'the play in three scenes', group: 'stage',
        anchor: el.playFeedback, solved: () => scenesDone() >= 3, active: isSet,
        texts: PLAY_HINT_TEXTS
      });
      const wordHints = window.EclipseHints.define({
        id: 's25-word', station: 'Station 25', title: 'the word of the play', group: 'stage',
        anchor: el.wordFeedback, solved: isDone, active: wordOpen,
        texts: WORD_HINT_TEXTS
      });

      const tabHints = window.EclipseHints.define({
        id: 's25-tableau', station: 'Station 25', title: 'Aurelia’s three memories', group: 'stage',
        anchor: () => el.tabFeedback, solved: () => tabsDone() >= 3, active: () => scenesDone() >= 3 && !isDone(),
        texts: TAB_HINT_TEXTS
      });

      // ---- The figures as silhouettes: brass plates cut in profile. Local x across the plate, y up (metres) ----
      // The tower and the stranger stand on the boards, so their y is the real height; the moon's is from its middle.
      const PATHS = (() => {
        const tower = new Path2D();
        tower.rect(-0.02, 0.5, 0.04, 0.65);                          // the post into the groove
        tower.rect(-0.22, 1.15, 0.44, 0.81);                         // the body
        [-0.22, -0.1, 0.02, 0.14].forEach((x) => tower.rect(x, 1.96, 0.08, 0.1));   // four merlons
        [-0.095, 0.095].forEach((cx) => {                             // two arched windows
          tower.moveTo(cx - 0.065, 1.6); tower.lineTo(cx + 0.065, 1.6); tower.lineTo(cx + 0.065, 1.705);
          tower.arc(cx, 1.705, 0.065, 0, Math.PI, false); tower.closePath();
        });
        tower.moveTo(-0.1, 1.15); tower.lineTo(0.1, 1.15); tower.lineTo(0.1, 1.32); tower.arc(0, 1.32, 0.1, 0, Math.PI, false); tower.closePath();   // the door
        const towerOuter = new Path2D();
        towerOuter.rect(-0.03, 0.5, 0.06, 0.65); towerOuter.rect(-0.22, 1.15, 0.44, 0.91);
        // the masked stranger: on stilts, a cape, a mask with a long nose, a hat with a plume
        const legs = new Path2D(); legs.rect(-0.075, 0.5, 0.026, 0.72); legs.rect(0.05, 0.5, 0.026, 0.72);
        legs.rect(-0.1, 0.5, 0.06, 0.018); legs.rect(0.04, 0.5, 0.06, 0.018);
        const cape = new Path2D();
        cape.moveTo(-0.09, 1.74); cape.quadraticCurveTo(-0.17, 1.52, -0.235, 1.17); cape.lineTo(-0.12, 1.2); cape.lineTo(-0.02, 1.16);
        cape.lineTo(0.08, 1.2); cape.lineTo(0.22, 1.16); cape.quadraticCurveTo(0.17, 1.5, 0.09, 1.74); cape.closePath();
        cape.rect(0.07, 1.42, 0.13, 0.03);                            // an arm, out toward the tower
        const head = new Path2D();
        head.arc(0, 1.805, 0.07, 0, Math.PI * 2);
        head.moveTo(0.055, 1.83); head.lineTo(0.15, 1.8); head.lineTo(0.055, 1.775); head.closePath();   // the long nose of the mask
        head.moveTo(0.032, 1.825); head.arc(0.022, 1.825, 0.012, 0, Math.PI * 2);                        // its eye
        const hat = new Path2D();
        hat.ellipse(0, 1.88, 0.15, 0.022, 0, 0, Math.PI * 2);
        hat.moveTo(-0.075, 1.89); hat.quadraticCurveTo(-0.07, 1.99, 0, 1.995); hat.quadraticCurveTo(0.07, 1.99, 0.075, 1.89); hat.closePath();
        hat.moveTo(0.03, 1.96); hat.bezierCurveTo(0.1, 2.1, 0.23, 2.08, 0.3, 1.98); hat.bezierCurveTo(0.22, 2.03, 0.12, 2.02, 0.05, 1.93); hat.closePath();
        // the moon: a crescent with a face, facing right; and its disc of dark glass
        const R = 0.15, r2 = 0.13, d = 0.07, xo = (R * R - r2 * r2 + d * d) / (2 * d), yo = Math.sqrt(R * R - xo * xo);
        const ao = Math.atan2(yo, xo), ai = Math.atan2(yo, xo - d);
        const crescent = new Path2D();
        crescent.arc(0, 0, R, ao, Math.PI * 2 - ao, false);
        crescent.arc(d, 0, r2, Math.PI * 2 - ai, ai, true);
        crescent.closePath();
        crescent.moveTo(-0.06, 0.012); crescent.lineTo(-0.022, -0.012); crescent.lineTo(-0.063, -0.032); crescent.closePath();   // the nose
        crescent.moveTo(-0.075, 0.045); crescent.arc(-0.088, 0.045, 0.013, 0, Math.PI * 2);                                   // the eye
        const glass = new Path2D(); glass.arc(0, 0, R, 0, Math.PI * 2);
        return {
          tower: [{ p: tower, rule: 'evenodd' }], towerPick: towerOuter,
          mask: [{ p: legs }, { p: cape }, { p: head, rule: 'evenodd' }, { p: hat }],
          // (13-12, Pope-E) the stranger's head turned to the benches: no nose now, and two pinholes of light for eyes
          maskFront: (() => { const f = new Path2D(); f.arc(0, 1.805, 0.07, 0, Math.PI * 2); [-0.024, 0.024].forEach((x) => { f.moveTo(x + 0.011, 1.815); f.arc(x, 1.815, 0.011, 0, Math.PI * 2); }); return f; })(),
          moon: [{ p: crescent, rule: 'evenodd' }], glass, R,
          bounds: { tower: [-0.24, 0.24, 0.49, 2.08], mask: [-0.25, 0.32, 0.49, 2.1], moon: [-0.17, 0.17, -0.17, 0.17] }
        };
      })();

      // ---- The 5×7 letters the light writes ----
      const FONT = {
        A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
        L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
        W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
        Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
        S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.']
      };
      const dotsOf = (ch) => { const out = []; (FONT[ch] || []).forEach((row, j) => row.split('').forEach((c, i) => { if (c === '#') out.push([i - 2, 3 - j]); })); return out; };

      // ---- Animated state: what the eye sees glides toward what the stage is ----
      const A = { lamps: [0, 1, 2].map((i) => ({ x: hookX(S.lamps[i].h), lit: S.lamps[i].lit ? 1 : 0, swing: 0 })),
        moon: { x: notchX(S.moon.n), y: MOON_Y[S.moon.lv], up: S.moon.up ? 1 : 0 }, tower: { x: notchX(S.tower.n), up: S.tower.up ? 1 : 0 },
        mask: { x: notchX(S.mask.n), up: S.mask.up ? 1 : 0 }, candle: { x: notchX(S.candle.n), lit: 0, on: 0 }, c: 0, k: -1, unroll: isSet() ? 1 : 0, gold: 0 };
      function snapAnim() {
        S.lamps.forEach((l, i) => { A.lamps[i].x = hookX(l.h); A.lamps[i].lit = l.lit ? 1 : 0; A.lamps[i].swing = 0; });
        ['moon', 'tower', 'mask'].forEach((k) => { A[k].x = notchX(S[k].n); A[k].up = S[k].up ? 1 : 0; });
        A.moon.y = MOON_Y[S.moon.lv];
        A.candle.x = notchX(S.candle.n); A.candle.lit = S.candle.lit && candleOn() ? 1 : 0; A.candle.on = candleOn() ? 1 : 0;
        A.unroll = isSet() ? 1 : 0;
        const sc = currentScene(); A.k = sc ? SCENES.indexOf(sc) : -1; A.c = 0;
      }
      function stepAnim(dt) {
        const rm = reduced(), k = rm ? 1 : 1 - Math.exp(-dt * 7), kl = rm ? 1 : 1 - Math.exp(-dt * 5);
        let moving = false;
        const go = (o, key, to, kk) => { const d = to - o[key]; if (Math.abs(d) > 1e-4) { o[key] += d * kk; moving = true; } else o[key] = to; };
        S.lamps.forEach((l, i) => {
          const a = A.lamps[i], before = a.x;
          go(a, 'x', hookX(l.h), k); go(a, 'lit', l.lit ? 1 : 0, view.gutter && !rm ? 1 - Math.exp(-dt * 1.9) : kl);   // a guttering flame takes its time to die
          a.swing += (before - a.x) * 2.2; a.swing *= Math.exp(-dt * 2.2);
        });
        ['moon', 'tower', 'mask'].forEach((f) => { go(A[f], 'x', notchX(S[f].n), k); go(A[f], 'up', S[f].up ? 1 : 0, rm ? 1 : 1 - Math.exp(-dt * 4)); });
        go(A.moon, 'y', MOON_Y[S.moon.lv], k);
        go(A.candle, 'x', notchX(S.candle.n), k); go(A.candle, 'lit', S.candle.lit && candleOn() ? 1 : 0, kl); go(A.candle, 'on', candleOn() ? 1 : 0, rm ? 1 : 1 - Math.exp(-dt * 3));
        // Aurelia's memory turns to gold when the shadows lie on it
        go(A, 'gold', view.tabWon ? 1 : 0, rm ? 1 : 1 - Math.exp(-dt * 2.5));
        // the letters on the linen belong to one scene: those of a scene just played scatter away before the next scene's can gather
        // (else the next scene's two letters flashed in their place for a moment as the burning ones faded)
        const sc = currentScene(), ki = sc ? SCENES.indexOf(sc) : -1;
        if (A.k !== ki && A.c <= 0.01) A.k = ki;
        // the twin of the crescent gliding to its place (the Servant's spectacles)
        if (view.specT) { if (performance.now() - view.specT < 1900) moving = true; else view.specT = 0; }
        if (view.gutter) { if (performance.now() - view.gutter < GUTTER_MS) moving = true; else view.gutter = 0; }
        // (the letters burn in only when the whole scene locks: no glow that grows as the moon nears, so it is read off the page,
        // not found notch by notch; the Operator, 3-12)
        const want = A.k !== ki ? 0 : view.lock ? 1 : 0;
        go(A, 'c', want, rm ? 1 : 1 - Math.exp(-dt * 3));
        if (view.unrollT) { const u = clamp((performance.now() - view.unrollT) / 2600, 0, 1); A.unroll = rm ? 1 : ease(u); if (u >= 1) view.unrollT = 0; moving = true; }
        else A.unroll = isSet() ? 1 : 0;
        return moving;
      }

      // ---- The play: which scene is on, which of its lines are set, and how close the moon is ----
      const view = { lock: null, lockT: 0, unrollT: 0, winT: 0, user: 'front', phase: '', endTimers: [], hover: null, flash: 0, specT: 0,
        replay: null, replayNext: 0, tabT: 0, tabWon: null, gutter: 0, ghost: null };
      // The taper (the gesture of this room): inside the scene her pointer is a small flame. Where it is on the screen (cx, cy,
      // in the stage's own pixels), where that puts it in the theatre (x, y, z), which wick it is held to and for how long.
      const TP = { want: false, touch: false, on: 0, cx: 0, cy: 0, clientX: 0, clientY: 0, x: 0, y: 1.8, z: LAMP_Z, hall: false,
        near: -1, dwell: 0, block: -1, lean: 0, leanV: 0, pcx: null, lit: 0, snuffed: 0, openT: 0, catchT: 0, dirty: false,
        el: null, flame: null, ring: null, fill: null, puff: null };
      const GUTTER_MS = 1300;                  // how long the flames sputter as a draught puts them out (a wrong ring too many, a word too many)
      const DWELL = 0.62;                      // seconds the flame must stay at a wick before the lamp takes
      const TAPER_Y = 1.5, TAPER_FRONT = 2.2;  // pointed lower than the lamps, the flame is carried a metre over the boards, and as far forward as the first bench
      const WALL_Z = -4.84;                    // the brick wall at the back of the stage, where the figures' shadows fall when the flame is in front of them
      function currentScene() {
        if (!isSet() || isDone()) return null;
        if (view.lock) return SCENES[view.lock.k];
        const k = scenesDone();
        return k < 3 ? SCENES[k] : null;
      }
      function lineState(sc) {
        const lit = S.lamps.filter((l) => l.lit);
        return [
          lit.length === 1 && lit[0].h === sc.lamp,
          S.tower.up && S.tower.n === sc.tower,
          sc.mask === 'wings' ? !onStage(S.mask.n) : (S.mask.up && S.mask.n === sc.mask),
          S.moon.up && S.moon.n === sc.moon[0] && S.moon.lv === sc.moon[1]
        ];
      }
      function closeness(sc) {
        const st = lineState(sc);
        if (!(st[0] && st[1] && st[2]) || !S.moon.up || !onStage(S.moon.n)) return 0;
        return Math.max(0, 1 - (Math.abs(S.moon.n - sc.moon[0]) + Math.abs(S.moon.lv - sc.moon[1])) / 3);
      }
      // where the two letters of a scene burn on the linen (x, y in metres on the linen, and the pitch of their dots)
      function letterSpots(sc) {
        const lx = hookX(sc.lamp), sx = lx + (notchX(sc.tower) - lx) * mOf(Z.tower);
        if (sc.at === 'crown') return [[sx - 0.078, 2.2, 0.024], [sx + 0.078, 2.2, 0.024]];
        if (sc.at === 'windows') return [[sx - 0.119, 1.6, 0.019], [sx + 0.119, 1.6, 0.019]];
        return [[sx - 0.058, 1.09, 0.018], [sx + 0.058, 1.09, 0.018]];
      }
      // as the engraving draws it (7-12: no longer "the moon somewhere on the left"): the lamps on hooks II, IV and VI, all burning;
      // the tower on mark IV; the crescent between marks II and III, a little to either side, wound low or halfway; the stranger
      // between marks V and VI
      const railRight = () => S.lamps.map((l) => l.h).join() === '1,3,5' && S.lamps.every((l) => l.lit);
      const groovesRight = () => S.moon.up && S.tower.up && S.mask.up && S.tower.n === 7
        && S.moon.n >= 3 && S.moon.n <= 5 && S.moon.lv >= 1 && S.moon.lv <= 2 && S.mask.n >= 10 && S.mask.n <= 11;
      function stageRight() { return railRight() && groovesRight(); }
      // a bell rung too soon trembles a while before it will ring again: a mistake costs time, never progress
      const bellWait = { until: 0, misses: 0, t: 0 };
      const bellCalm = () => performance.now() >= bellWait.until;
      function bellTremble() {
        bellWait.misses++;
        const secs = Math.min(15, 3 + 3 * bellWait.misses);
        bellWait.until = performance.now() + secs * 1000;
        [el.check, el.prompt].forEach((b) => { if (!b) return; b.style.setProperty('--wait', secs + 's'); b.classList.remove('is-waiting'); void b.offsetWidth; b.classList.add('is-waiting'); });
        clearTimeout(bellWait.t);
        bellWait.t = setTimeout(() => { [el.check, el.prompt].forEach((b) => b && b.classList.remove('is-waiting')); render(); }, secs * 1000 + 40);
        render();
      }
      function bellStill() {
        cue('tick', { f: 520, v: 0.04 });
        feedback('The bell still trembles. Wait a moment.', '');
      }
      // (12-12, every failure costs something) a wrong ring warns once; a second wrong ring in the same part (the setting, or one
      // scene) puts every flame out and the stage goes back to how that part began, so she sets it again. Saved, so a reload keeps it.
      const BELL_WARN = ' One more wrong ring and the flames go out.';
      const bellPart = () => (!isSet() ? 'set' : 'scene' + scenesDone());
      const strikes = () => { const m = /^(\w+):(\d)$/.exec(get(KEYS.bell) || ''); return m && m[1] === bellPart() ? +m[2] : 0; };
      const clearStrikes = () => set(KEYS.bell, '');
      // how the part began: Part I as she found it (lamps on V, VI, VII, figures lying down); a scene from the stage the last one
      // left (the engraving's stage for Scene I); every flame dark, the candle where it was
      function partStart() {
        const T = !isSet() ? START() : scenesDone() === 0 ? SOLVED() : SCENE_STAGE(SCENES[scenesDone() - 1], S);
        T.lamps.forEach((l) => { l.lit = false; });
        T.candle = { n: S.candle.n, lit: false };
        return T;
      }
      // the flames gutter (they sputter and shrink as they die), a draught and the snuff, and the figures slide back to their places
      function gutterTo(T) {
        busy = true;
        view.gutter = reduced() ? 0 : performance.now();
        if (TP.near >= 0) TP.block = TP.near;
        if (!snd('candle_snuff', { volume: 0.9 })) cue('drop', { v: 0.06 });
        cue('whoosh', { dur: 1.6, v: 0.05 });
        setTimeout(() => { if (!snd('candle_snuff', { volume: 0.6, rate: 0.85 })) cue('drop', { v: 0.04 }); }, reduced() ? 0 : 380);
        S.lamps = T.lamps; S.moon = T.moon; S.tower = T.tower; S.mask = T.mask; S.candle = T.candle;
        save();
        linenDirty = true;
        setTimeout(() => { busy = false; render(); }, reduced() ? 300 : 1700);
        render();
      }
      function lampsOut() {
        clearStrikes();
        bellWait.until = 0; clearTimeout(bellWait.t); [el.check, el.prompt].forEach((b) => b && b.classList.remove('is-waiting'));
        gutterTo(partStart());
        subtitle('A draught runs through the theatre. The flames gutter and go out.', 4.5, 'act');
        aureliaDoes('nod');
        feedback(!isSet() ? 'The flames go out, and the figures fall. Set the stage again from your page.' : 'The flames go out. Set Scene ' + SCENES[scenesDone()].roman + ' again from the book.', 'error');
        talk(!isSet() ? { who: 'Aurelia', text: 'Too many rings, little bird. The lamps have had enough. Again, from the page.' }
          : { who: 'Hermes', text: 'The draught took every flame. Read the book again before you ring.' });
      }

      // ---- The stage hands ----
      const itemName = (id) => (id === 'candle' ? 'the hand candle' : id.indexOf('lamp') === 0 ? LAMP_NAMES[+id[4]] : FIG_NAME[id]);
      const usable = (id) => id !== 'candle' || candleOn();
      function posText(n) {
        if (n <= 0) return 'in the left wings';
        if (n >= 14) return 'in the right wings';
        return n % 2 ? 'on mark ' + ROMAN[(n - 1) / 2] : 'between marks ' + ROMAN[n / 2 - 1] + ' and ' + ROMAN[n / 2];
      }
      function describe(id) {
        if (id === 'candle') return posText(S.candle.n).replace('mark', 'the back groove’s mark') + (S.candle.lit ? ', burning' : ', dark');
        if (id.indexOf('lamp') === 0) { const l = S.lamps[+id[4]]; return 'on hook ' + ROMAN[l.h] + (l.lit ? ', burning' : ', dark'); }
        const f = S[id];
        if (!f.up) return 'lying on the boards';
        return posText(f.n) + (id === 'moon' ? ', winch ' + WINCH[f.lv] : '');
      }
      function select(id, quiet) {
        if (!ITEMS.some((o) => o.id === id) || !usable(id)) return;
        if (sel !== id && !quiet) cue('tick', { f: 1500, v: 0.05 });
        sel = id;
        if (id in FIG_NAME && !S[id].up && isPlayable()) raise(id);
        paintHands();
        drawMarksText();
      }
      const isPlayable = () => !busy && !isDone() && !(cine && cine.active);
      function bump(text) {
        cue('thud', { v: 0.05 });
        if (W) W.nudge = 1;
        if (text) feedback(text, 'error');
      }
      function moveBy(id, dir) {
        if (!isPlayable()) return false;
        if (id === 'candle') {
          if (!candleOn()) return false;
          const n = S.candle.n + dir;
          if (n < 1 || n > 13) { bump('The candle goes no further.'); return false; }
          S.candle.n = n;
          cue('tick', { f: 1100 + n * 30, v: 0.05 });
          return changed(id);
        }
        if (id.indexOf('lamp') === 0) {
          const i = +id[4], l = S.lamps[i], h = l.h + dir;
          if (h < 0 || h > 6) { bump('The rail ends there.'); return false; }
          if ((i > 0 && h <= S.lamps[i - 1].h) || (i < 2 && h >= S.lamps[i + 1].h)) { bump('Another lamp hangs there. Lamps cannot pass each other.'); return false; }
          l.h = h;
          cue('click', { v: 0.05 });
          return changed(id);
        }
        const f = S[id];
        if (!f.up) { raise(id); return true; }
        const n = f.n + dir;
        if (n < 0 || n > 14) { bump('No further than the wings.'); return false; }
        if ((id === 'tower' && n >= S.mask.n) || (id === 'mask' && n <= S.tower.n)) { bump('The tower and the stranger share a groove. They cannot pass.'); return false; }
        f.n = n;
        cue('tick', { f: 900 + n * 40, v: 0.05 });
        return changed(id);
      }
      function moveTo(id, n) {
        if (id === 'candle') { let k = 0; while (S.candle.n !== n && k++ < 14) { if (!moveBy(id, n > S.candle.n ? 1 : -1)) return false; } return true; }
        if (id.indexOf('lamp') === 0) { const l = S.lamps[+id[4]]; let k = 0; while (l.h !== n && k++ < 7) { if (!moveBy(id, n > l.h ? 1 : -1)) return false; } return true; }
        const f = S[id]; let k = 0;
        if (!f.up) raise(id);
        while (f.n !== n && k++ < 15) { if (!moveBy(id, n > f.n ? 1 : -1)) return false; }
        return true;
      }
      function setLevel(lv) {
        if (!isPlayable()) return false;
        if (!S.moon.up) { raise('moon'); return true; }
        lv = clamp(lv, 0, 4);
        if (lv === S.moon.lv) { bump(lv ? 'The winch will not turn any further.' : 'The moon is already all the way down.'); return false; }
        S.moon.lv = lv;
        cue('tick', { f: 600 + lv * 160, v: 0.06 });
        return changed('moon');
      }
      function light(i, on) {
        if (!isPlayable()) return false;
        const l = S.lamps[i];
        on = on == null ? !l.lit : !!on;
        if (l.lit === on) return false;
        l.lit = on;
        if (on) { if (!snd('lamp_light', { volume: 0.7 })) cue('flame'); } else if (!snd('candle_snuff', { volume: 0.75 })) cue('drop', { v: 0.05 });
        // put out by the keys or the panel while her taper rests at that wick: it must not take again by itself
        if (!on && TP.near === i) TP.block = i;
        if (W) W.flare[i] = on ? 1 : -1;
        return changed('lamp' + i);
      }
      function raise(id) {
        if (!isPlayable() || S[id].up) return false;
        S[id].up = true;
        if (!snd('brass_figure_set', { volume: 0.6 })) cue('stone', { dur: 0.5, v: 0.05 });
        feedback(FIG_NAME[id].charAt(0).toUpperCase() + FIG_NAME[id].slice(1) + ' stands up again.', '');
        return changed(id);
      }
      function lightCandle(on) {
        if (!isPlayable() || !candleOn()) return false;
        on = on == null ? !S.candle.lit : !!on;
        if (S.candle.lit === on) return false;
        S.candle.lit = on;
        if (on) { if (!snd('lamp_light', { volume: 0.5, rate: 1.2 })) cue('flame'); } else if (!snd('candle_snuff', { volume: 0.75 })) cue('drop', { v: 0.05 });
        return changed('candle');
      }
      function act() {
        if (sel === 'candle') return lightCandle();
        if (sel.indexOf('lamp') === 0) return light(+sel[4]);
        if (!S[sel].up) return raise(sel);
        return false;
      }
      function changed(id) {
        save();
        linenDirty = true;
        stepMoves++;
        // (the linen and the scenes wait for the bell; only Aurelia's memories take by themselves, when the shadows lie on them)
        if (isSet() && !isDone() && !view.lock && !view.replay) {
          const sc = currentScene();
          // the moon is the only line left and she has been hunting for it a while: Hermes thinks of the spectacles
          if (sc && id === 'moon' && lineState(sc).slice(0, 3).every(Boolean) && ++specs.moves >= 12) specsLater(700);
          if (!sc && scenesDone() >= 3 && tabsDone() < 3 && tableauMatch()) takeTableau();
        }
        paintHands();
        paintBook();
        statusLine();
        drawMarksText();
        return true;
      }

      // ---- Part I: the stage as the engraving draws it ----
      // Part I: she rings for the linen. It comes down only for the stage the engraving draws; otherwise Aurelia answers from the
      // first bench, in her own words, where the fault lies (the rail, the grooves), never how much of it
      function ringForLinen() {
        if (isSet() || !isPlayable()) return;
        if (!bellCalm()) { bellStill(); return; }
        if (stageRight()) { stageSet(); return; }
        setHints.fail();
        if (!snd('prompter_bell', { volume: 0.5 })) cue('bell', { v: 0.04 });
        if (strikes() >= 1) { lampsOut(); return; }
        set(KEYS.bell, bellPart() + ':1');
        const rail = railRight(), grooves = groovesRight();
        feedback('The linen does not stir. Aurelia: “' + (!rail && !grooves ? 'The rail is wrong, and the grooves too.' : !rail ? 'Something is wrong on the rail.' : 'Something is wrong in the grooves.') + '”' + BELL_WARN, 'error');
        const n = ++misses.set;
        if (MISS_SET[n]) talk(MISS_SET[n]);
        bellTremble();
      }
      function stageSet() {
        clearStrikes();
        set(KEYS.set, 'true');
        busy = true;
        view.unrollT = performance.now();
        if (!snd('linen_roll', { volume: 0.75 })) cue('paper', { dur: 1.6 });
        cue('whoosh', { dur: 2.2, v: 0.05 });
        if (!cue('reveal')) { if (sfx && sfx.playCelestialChime) sfx.playCelestialChime(); }
        if (!snd('prompter_bell', { volume: 0.6 })) cue('bell', { v: 0.05 });
        // the subtitle tells of the linen, so the two never say it twice; (12-12) the line is Part I's own, so the last thing said
        // there is not an old “The tower stands up again.”
        feedback('The bell rings true: the stage is set!', 'ok', el.setFeedback);
        subtitle('The linen unrolls by itself, and the shadows spring onto it.', 4.6, 'act');
        react('wonder');
        aureliaDoes('nod');
        say('The linen came down! Aurelia found a little book: a play in three scenes.');
        talk({ who: 'Aurelia', text: 'The engraving, exactly. Whoever drew it sat right here.' }, 's25-linen');
        setTimeout(() => { busy = false; render(); }, reduced() ? 300 : 2800);
        render();
      }

      // ---- Part II: a scene burns in when every line is set ----
      function lockScene() {
        const k = scenesDone();
        if (k >= 3) return;
        busy = true;
        specs.moves = 0;
        clearStrikes();
        view.lock = { k, t: performance.now() };
        set(KEYS.scenes, String(k + 1));
        if (!snd('prompter_bell', { volume: 0.6, rate: 1.12 })) cue('bell', { deg: 3 });
        setTimeout(() => cue('reveal'), 350);
        const sc = SCENES[k];
        // (the letters are never written in the panel: they burn on the linen for a few seconds, and she reads them there)
        // (11-12, clear game) no notice over the linen while the letters burn: the coach mark rings them instead
        feedback('Scene ' + sc.roman + ' plays! Read the two letters on the linen.', 'ok', null, true);
        react('wonder');
        if (k === 2) aureliaDoes('offer'); else aureliaDoes('nod');
        const lines = [
          'Two letters above the tower. Did you catch them? Scene II next.',
          'One letter in each window. Aurelia has seen this play before.'
        ];
        view.endTimers.push(setTimeout(() => {
          view.lock = null; busy = false;
          if (W) W.cam.p && (W.cam.snapSoft = 1);
          // (the two of them speak once the letters have gone: nothing on the Wire covers the linen while they burn)
          if (k < 2) say(lines[k]);
          talk(SCENE_REACT[k], 's25-scene-' + k);
          if (k < 2) feedback('The letters go out. Next: Scene ' + SCENES[k + 1].roman + ', “' + SCENES[k + 1].title + '”.', '', null, true);   // (the panel line says it already)
          else { set(KEYS.tableaux, get(KEYS.tableaux) || '0'); startTableau(true); }
          render();
        }, (reduced() ? 4 : BURN_S) * 1000));
        render();
      }
      // a scene already played, set again by the stagehands themselves: the figures glide to it, its letters burn once more, and
      // the stage comes back as she left it. It takes its time, and the lamps want a rest before the next one.
      function replayScene(k) {
        if (!(k >= 0 && k < scenesDone()) || isDone() || busy || view.lock || view.replay || (cine && cine.active)) return false;
        const left = Math.ceil((view.replayNext - performance.now()) / 1000);
        if (left > 0) { cue('tick', { f: 520, v: 0.04 }); feedback('The lamps are still warm. Again in ' + left + ' seconds.', ''); return false; }
        const sc = SCENES[k], keep = JSON.parse(JSON.stringify(S)), T = SCENE_STAGE(sc, keep);
        view.replay = { keep, k };
        busy = true; specs.moves = 0;
        S.lamps = T.lamps; S.moon = T.moon; S.tower = T.tower; S.mask = T.mask; S.candle = T.candle;
        linenDirty = true;
        cue('whoosh', { dur: 1.2, v: 0.04 });
        feedback('The stagehands set Scene ' + sc.roman + ' again. Watch the linen.', '');
        if (!replayed[k]) { replayed[k] = true; talk(REPLAY_REACT[k % REPLAY_REACT.length]); }
        render();
        const glide = reduced() ? 300 : 2600;
        view.endTimers.push(setTimeout(() => {
          if (!view.replay) return;
          view.lock = { k, t: performance.now(), replay: true };
          if (!snd('prompter_bell', { volume: 0.45, rate: 1.12 })) cue('bell', { deg: 3 });
          setTimeout(() => cue('reveal'), 350);
          render();
          view.endTimers.push(setTimeout(endReplay, (reduced() ? 4 : BURN_S) * 1000));
        }, glide));
        return true;
      }
      function endReplay() {
        if (!view.replay) return;
        const keep = view.replay.keep;
        view.replay = null; view.lock = null;
        S.lamps = keep.lamps; S.moon = keep.moon; S.tower = keep.tower; S.mask = keep.mask; S.candle = keep.candle;
        save();
        view.replayNext = performance.now() + REPLAY_REST * 1000;
        linenDirty = true;
        setTimeout(() => { busy = false; render(); }, reduced() ? 100 : 1800);
        feedback('The letters go out. Your stage is back as you left it.', '');
        render();
      }
      // the stage of a played scene: its flame alone, the tower and the stranger where it puts them, the moon where it burns its letters
      function SCENE_STAGE(sc, from) {
        const base = clamp(sc.lamp - 1, 0, 4), lamps = [0, 1, 2].map((j) => ({ h: base + j, lit: base + j === sc.lamp }));
        return { lamps, moon: { n: sc.moon[0], up: true, lv: sc.moon[1] }, tower: { n: sc.tower, up: true }, mask: { n: sc.mask === 'wings' ? 14 : sc.mask, up: true }, candle: { n: from.candle.n, lit: false } };
      }
      // Part II: she rings when she thinks the scene is set. Right, it plays; wrong, the prompter only shakes his head (no line named)
      function ringPrompter() {
        const sc = currentScene();
        if (!sc || busy || !isPlayable()) return;
        if (!bellCalm()) { bellStill(); return; }
        const st = lineState(sc);
        if (st.every(Boolean)) { lockScene(); return; }
        playHints.fail();
        if (!snd('prompter_bell', { volume: 0.5, rate: 0.9 })) cue('bell', { v: 0.04, deg: -2 });
        if (strikes() >= 1) { lampsOut(); return; }
        set(KEYS.bell, bellPart() + ':1');
        feedback('Nothing happens: the stage is not yet as Scene ' + sc.roman + ' wants.' + BELL_WARN, 'error');
        const n = ++misses.play;
        if (MISS_PLAY[n]) talk(MISS_PLAY[n]);
        bellTremble();
        if (st.slice(0, 3).every(Boolean)) specsLater(1100);   // only the moon is wrong: the moment for the spectacles
      }

      // ---- Part III: Aurelia's three tableaux (web only) ----
      // A memory of hers is drawn faint on the linen: the shadows as she saw them. She rebuilds it with the lamps, the figures and
      // the moon's height (and at last her hand candle), until the real shadows lie on the drawing; then it takes by itself.
      // A figure the memory does not hold must throw nothing (in the wings, or lying down). Which lamp burns does not matter:
      // only on which hooks the flames burn.
      const TABLEAUX = [
        { title: 'The Moon on the Tower’s Shoulder', when: 'Early 1970', lamps: [4], tower: 5, moon: [8, 4],
          memory: 'The first night I climbed to the Observatory, the young moon sat on the shoulder of the tower, as if it had climbed up to look in.',
          taken: 'Yes. Exactly so. I stood at the door with my hands cold, and he had not even looked up from his charts.' },
        { title: 'Two Lights, Two Towers', when: 'Summer 1970', lamps: [2, 4], tower: 6, moon: [8, 2],
          memory: 'Two candles on his table, and everything stood twice on the wall: two towers, two moons. I thought: one day, two of everything.',
          taken: 'Two of everything. That autumn I cast a twin for his disc. He never knew. Now he does.' },
        { title: 'The Vow', when: 'Autumn 1970', lamps: [6], candle: 4, tower: 7, mask: 9,
          memory: 'He held a candle low so I could read what he had engraved, and his shadow stood as tall as the tower. In my plays the stranger was always there.',
          taken: 'There he is. As tall as the tower, with his little candle. That is how I keep him.' }
      ];
      const tabNow = () => (scenesDone() >= 3 && !isDone() && tabsDone() < 3 ? TABLEAUX[tabsDone()] : null);
      const candleOn = () => !isDone() && scenesDone() >= 3 && tabsDone() >= 2;
      // the lights of a tableau (or of the stage as it is): every burning flame, with where it burns
      function tabLights(tb) {
        const out = tb.lamps.map((h) => ({ x: hookX(h), y: FLAME_Y, z: LAMP_Z }));
        if (tb.candle != null) out.push({ x: notchX(tb.candle), y: CANDLE_Y, z: CANDLE_Z, candle: true });
        return out;
      }
      function tableauMatch() {
        const tb = tabNow();
        if (!tb || view.lock || view.replay) return false;
        const lit = S.lamps.filter((l) => l.lit).map((l) => l.h).sort((a, b) => a - b).join();
        if (lit !== tb.lamps.slice().sort((a, b) => a - b).join()) return false;
        if (tb.candle != null ? !(S.candle.lit && S.candle.n === tb.candle) : (candleOn() && S.candle.lit)) return false;
        const away = (f) => !S[f].up || !onStage(S[f].n);
        if (tb.tower != null ? !(S.tower.up && S.tower.n === tb.tower) : !away('tower')) return false;
        if (tb.mask != null ? !(S.mask.up && S.mask.n === tb.mask) : !away('mask')) return false;
        if (tb.moon ? !(S.moon.up && S.moon.n === tb.moon[0] && S.moon.lv === tb.moon[1]) : !away('moon')) return false;
        return true;
      }
      function startTableau(first) {
        const i = tabsDone();
        if (i >= 3 || isDone()) return;
        const tb = TABLEAUX[i];
        view.tabT = performance.now();
        linenDirty = true;
        if (i === 2 && first !== 'quiet') {
          if (!snd('brass_figure_set', { volume: 0.5 })) cue('stone', { dur: 0.4, v: 0.05 });
          subtitle('Aurelia gives Hermes her hand candle. He sets it low, behind the moon.', 6, 'act');
          if (sel !== 'candle') select('candle', true);
        } else if (first !== 'quiet') subtitle('A pale drawing gathers on the linen: Aurelia’s memory, “' + tb.title + '”.', 5.5, 'act');
        if (!cue('shimmer', { deg: 8 + i * 3 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        if (first !== 'quiet') {
          say(i === 0 ? 'The play is over, but Aurelia wants her memories back.'
            : i === 1 ? 'Another memory. Two of everything: count the shadows first.'
              : 'The last memory. Bring the candle’s tall shadows onto her drawing.');
          talk(TAB_START[i], 's25-tab-' + i);
        }
        // (quiet: the subtitle and the panel's line say it; a notice over the linen hid the pale drawing on a phone, 12-12)
        feedback('Memory ' + ROMAN[i] + ' of III · “' + tb.title + '”. Lay the shadows on the pale drawing.', '', el.tabFeedback, true);
        paintMemory();
      }
      function takeTableau() {
        const i = tabsDone();
        if (i >= 3) return;
        const tb = TABLEAUX[i];
        set(KEYS.tableaux, String(i + 1));
        busy = true;
        view.tabWon = { i, t: performance.now() };
        linenDirty = true;
        if (!cue('reveal') && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        setTimeout(() => cue('shimmer', { deg: 12 }), 400);
        react('wonder'); aureliaDoes(i === 2 ? 'offer' : 'nod');
        feedback('Her memory turns to gold!', 'ok', el.tabFeedback);
        subtitle('Aurelia: “' + tb.taken + '”', 5.5, 'act');
        talk(TAB_TAKEN[i]);
        paintMemory();
        view.endTimers.push(setTimeout(() => {
          view.tabWon = null; busy = false;
          if (i < 2) startTableau(true);
          else {
            S.candle.lit = false; save();
            maskLingers();
            feedback('All three memories are back. Now say the word of the play.', 'ok', el.tabFeedback);
            say('She is holding my hand, Silvia. Now say the six letters as one word.');
            setTimeout(() => { if (el.input && modal.style.display !== 'none') el.input.focus({ preventScroll: true }); }, 120);
          }
          render();
        }, reduced() ? 1200 : 4200));
        render();
      }
      function paintMemory() {
        if (!el.memory) return;
        const i = tabsDone(), tb = i < 3 ? TABLEAUX[i] : null, won = view.tabWon ? TABLEAUX[view.tabWon.i] : null, show = won || tb;
        const pips = TABLEAUX.map((t, j) => '<i class="' + (j < i ? 'is-done' : j === i ? 'is-now' : '') + '" aria-hidden="true"></i>').join('');
        const html = show ? '<div class="shadow-memory-head"><small>Aurelia’s memory · ' + show.when + '</small><b>' + show.title + '</b><span class="shadow-memory-pips">' + pips + '</span></div>'
          + '<p>“' + show.memory + '”</p>' : '<div class="shadow-book-end">✦ Three memories, given back ✦</div>';
        if (el.memory.innerHTML !== html) el.memory.innerHTML = html;
      }

      // ---- The Servant's spectacles (the satchel, approved 4-12; lent, never spent) ----
      // Through the cracked lens every shadow stands twice, and the crescent's twin drifts to where the scene wants the moon and
      // waits there, faint. She still sets every line and brings the moon over its twin herself. One scene only: his eyes will
      // not bear two of everything for long. Hermes asks once a visit (twice a session at most); the Use button works at the same moments.
      const RU = () => window.RelicUse;
      const specsScene = () => { const m = /^used:(\d)$/.exec(get(KEYS.specs) || ''); return m ? +m[1] : -1; };
      const specsUsed = () => /^used/.test(get(KEYS.specs) || '');
      // the scene the twin waits in (it goes when that scene locks), or -1
      const specsGhost = () => { const k = specsScene(); return k >= 0 && isSet() && !isDone() && !view.lock && k === scenesDone() ? k : -1; };
      const specs = { asked: false, asks: 0, moves: 0, timer: 0 };
      const specsFit = () => modal.style.display !== 'none' && isSet() && !isDone() && scenesDone() < 3 && !view.lock && !busy && !(cine && cine.active);
      function wearSpecs() {
        if (!specsFit() || specsUsed()) return false;
        const sc = SCENES[scenesDone()];
        set(KEYS.specs, 'used:' + scenesDone());
        view.specT = reduced() ? 0 : performance.now();
        linenDirty = true;
        if (!cue('shimmer', { deg: 6 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        setTimeout(() => cue('tick', { f: 1700, v: 0.04 }), reduced() ? 0 : 1600);
        react('wonder');
        aureliaDoes('nod');
        subtitle('Through the Servant’s cracked spectacles, a faint twin of the moon’s shadow drifts away, and waits.', 6, 'act');
        say('The moon’s faint twin waits where this scene wants it. Bring ours over it. Only this scene!');
        feedback('👓 A faint twin of the moon’s shadow waits where Scene ' + sc.roman + ' wants it.', 'ok');
        render();
        return true;
      }
      function askSpecs() {
        const ru = RU();
        if (!ru || !ru.ask || ru.isOpen() || specs.asked || specs.asks >= 2 || specsUsed() || !ru.has('servant_spectacles') || !specsFit()) return;
        specs.asked = true; specs.asks++;
        ru.ask({
          who: 'Hermes asks',
          ask: 'The moon will not sit where the play wants it. Have we anything that sees twice?',
          want: 'servant_spectacles',
          wrong: {
            spyglass_lens: 'The lens sees far, Silvia. This is near: I need to see it twice.',
            signal_mirror: 'A mirror would throw another light on the linen and muddle every shadow.',
            surveyor_compass: 'North will not help a moon find its tower.'
          },
          cancel: 'Not now',
          onRight: () => { wearSpecs(); }
        });
      }
      function specsLater(ms) { clearTimeout(specs.timer); specs.timer = setTimeout(askSpecs, reduced() ? 0 : ms); }
      if (window.RelicUse && window.RelicUse.register) window.RelicUse.register('servant_spectacles', () => wearSpecs());
      // the twin on the linen: the crescent's shadow cast from the scene's own flame, from where the scene wants the moon,
      // drawn a hair apart twice over as the cracked lens shows it. It leaves from the crescent's real shadow and glides there.
      function drawTwin(g, sc, t) {
        const rm = reduced(), u = view.specT ? clamp((performance.now() - view.specT) / 1800, 0, 1) : 1, e = rm ? 1 : ease(u);
        const tx = notchX(sc.moon[0]), ty = MOON_Y[sc.moon[1]], tl = hookX(sc.lamp);
        const lit = A.lamps.findIndex((a) => a.lit > 0.5), from = u < 1 && lit >= 0 && A.moon.up > 0.5;
        const fx = from ? A.moon.x + (tx - A.moon.x) * e : tx, fy = from ? A.moon.y + (ty - A.moon.y) * e : ty, lx = from ? A.lamps[lit].x + (tl - A.lamps[lit].x) * e : tl;
        const pulse = rm ? 1 : 0.78 + 0.22 * Math.sin(t * 2.2), a0 = (from ? 1 : e) * pulse, m = mOf(Z.moon);
        g.globalCompositeOperation = 'source-over';
        [[0.012, 'rgba(150,170,215,'], [-0.012, 'rgba(255,214,140,']].forEach(([dx, col], i) => {
          shadowTransform(g, lx, fx + dx, fy, Z.moon);
          if (i) { g.globalAlpha = 0.3 * a0; g.fillStyle = '#1a0f07'; g.fill(PATHS.moon[0].p, 'evenodd'); }
          g.globalAlpha = (i ? 0.85 : 0.45) * a0;
          g.strokeStyle = col + '1)';
          g.lineWidth = 0.011 / m;
          g.setLineDash(i ? [0.026 / m, 0.016 / m] : []);
          g.stroke(PATHS.moon[0].p);
        });
        g.setLineDash([]);
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
      }

      // ---- Part III: the word ----
      function speakWord() {
        if (isDone() || !wordOpen()) return;
        const v = String(el.input && el.input.value || '').toUpperCase().replace(/[^A-Z]/g, '');
        if (!v) { feedback('Type the six letters the shadows gave, as one word.', 'error', el.wordFeedback); return; }
        if (v === WORD) { set(KEYS.word, '0'); completeStation(); return; }
        if (busy) return;
        wordHints.fail();
        cue('wrong');
        if (el.input) { el.input.classList.remove('is-shake'); void el.input.offsetWidth; el.input.classList.add('is-shake'); }
        // (12-12, every failure costs something) three words: a wrong one spends a try; the third darkens the linen
        const n = wordMisses() + 1;
        if (n >= WORD_TRIES) { linenDark(); return; }
        set(KEYS.word, String(n));
        if (n === 1) talk({ who: 'Aurelia', text: 'Not that one. Two from each scene, in the play’s order.' });
        else talk({ who: 'Hermes', text: 'One word left before the linen goes dark. Missed a letter? See that scene again.' });
        feedback('Not that word. ' + (WORD_TRIES - n === 1 ? 'One try left.' : 'Two tries left.'), 'error', el.wordFeedback);
      }
      // the third wrong word: the flames gutter out, the linen goes dark, and her last memory (the candle) fades from it. The stage
      // goes back to her second memory, every flame out, the candle on its stand; she draws memory III again, then has three words.
      function linenDark() {
        set(KEYS.word, '0');
        set(KEYS.tableaux, '2');
        if (el.input) el.input.value = '';
        const tb = TABLEAUX[1];
        gutterTo({ lamps: [{ h: tb.lamps[0], lit: false }, { h: tb.lamps[1], lit: false }, { h: tb.lamps[1] + 1, lit: false }],
          moon: { n: tb.moon[0], up: true, lv: tb.moon[1] }, tower: { n: tb.tower, up: true }, mask: { n: 14, up: true }, candle: { n: 13, lit: false } });
        if (!cue('wrong', { deg: -5 })) cue('drop', { v: 0.05 });
        feedback('Not that word. The flames go out, and the linen goes dark.', 'error', el.wordFeedback);
        subtitle('The flames gutter out. Her last memory fades from the dark linen.', 5, 'act');
        aureliaDoes('nod');
        talk({ who: 'Aurelia', text: 'Gone dark. Draw my candle memory again, little bird, then say it slowly.' });
        view.endTimers.push(setTimeout(() => { if (!isDone() && tabsDone() === 2) startTableau('quiet'); render(); }, reduced() ? 300 : 1800));
        render();
      }

      // ---- Words in the panel, on the scene, in the voice ----
      // (11-12, clear game) Hermes's words go on the Wire over the scene; the panel's line says what to do now (guideTick)
      function say(text) {
        if (window.ClearUI && window.ClearUI.on(modal)) { talk({ who: 'Hermes', text }); return; }
        if (el.dispatch) el.dispatch.textContent = '"' + text + '"';
      }
      // quiet: kept in the panel, not shown over the scene (calm-panel.js, data-calm-quiet)
      function feedback(text, kind, node, quiet) {
        node = node || (wordOpen() ? el.wordFeedback : scenesDone() >= 3 && !view.replay ? el.tabFeedback : isSet() ? el.playFeedback : el.setFeedback);
        if (!node) return;
        if (quiet && node.textContent !== text) node.dataset.calmQuiet = '1';
        node.textContent = text;
        node.classList.toggle('is-ok', kind === 'ok');
        node.classList.toggle('is-error', kind === 'error');
      }
      function subtitle(text, secs, kind) {
        if (!el.subtitle) return;
        el.subtitle.textContent = text;
        el.subtitle.classList.toggle('is-act', kind === 'act');
        el.subtitle.classList.add('is-on');
        clearTimeout(subtitle.t);
        subtitle.t = setTimeout(() => el.subtitle.classList.remove('is-on'), (secs || 4.5) * 1000);
      }
      function statusLine() {
        if (!el.status) return;
        const k = scenesDone();
        const t = tabsDone();
        el.status.textContent = isDone() ? 'The vow is spoken ✦' : !isSet() ? 'Setting the stage · ' + S.lamps.filter((l) => l.lit).length + ' of 3 flames' : view.lock ? 'Scene ' + SCENES[view.lock.k].roman + ' · the letters burn' : view.replay ? 'Scene ' + SCENES[view.replay.k].roman + ' · set again' : k < 3 ? 'Scene ' + SCENES[k].roman + ' of III · “' + SCENES[k].title + '”' : t < 3 ? 'Aurelia’s memory ' + ROMAN[t] + ' of III' : 'The six letters';
      }

      // ---- The panel ----
      function buildChips() {
        if (!el.chips || el.chips.children.length) return;
        ITEMS.forEach((o, i) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'shadow-chip';
          b.dataset.id = o.id;
          b.setAttribute('role', 'radio');
          b.innerHTML = '<span aria-hidden="true">' + o.icon + '</span><span>' + o.label + '</span><kbd aria-hidden="true">' + (i + 1) + '</kbd>';
          b.addEventListener('click', () => { select(o.id); if (W && el.stage) el.stage.focus({ preventScroll: true }); });
          el.chips.appendChild(b);
        });
      }
      function paintHands() {
        if (!el.chips) return;
        Array.prototype.forEach.call(el.chips.children, (b) => {
          const on = b.dataset.id === sel, id = b.dataset.id;
          b.classList.toggle('is-on', on);
          b.setAttribute('aria-checked', String(on));
          b.classList.toggle('is-lit', id.indexOf('lamp') === 0 && S.lamps[+id[4]].lit);
          b.classList.toggle('is-down', id in FIG_NAME && !S[id].up);
          if (id === 'candle') { b.hidden = !candleOn(); b.classList.toggle('is-lit', S.candle.lit); }
          b.title = itemName(id) + ': ' + describe(id);
        });
        if (!usable(sel)) sel = 'lamp0';
        const lamp = sel.indexOf('lamp') === 0 || sel === 'candle', playable = isPlayable();
        if (el.readout) el.readout.innerHTML = '<b>' + ITEMS.find((o) => o.id === sel).icon + ' ' + itemName(sel).replace(/^the /, '').replace(/^./, (c) => c.toUpperCase()) + '</b> · ' + describe(sel);
        if (el.act) {
          const fallen = !lamp && !S[sel].up;
          const burning = sel === 'candle' ? S.candle.lit : lamp && S.lamps[+sel[4]].lit;
          el.act.textContent = lamp ? (burning ? '💨 Put it out' : '🔥 Light it') : fallen ? '⬆ Stand it up' : '✓ Standing';
          el.act.disabled = !playable || (!lamp && !fallen);
        }
        [el.left, el.right].forEach((b) => { if (b) b.disabled = !playable; });
        [el.up, el.down].forEach((b) => { if (b) { b.disabled = !playable || sel !== 'moon'; b.hidden = sel !== 'moon'; } });
        if (el.up) el.up.disabled = el.up.disabled || S.moon.lv >= 4;
        if (el.down) el.down.disabled = el.down.disabled || S.moon.lv <= 0;
      }
      const tick = (ok, fresh) => '<span class="shadow-tick' + (ok ? ' is-ok' : '') + (fresh ? ' is-new' : '') + '" aria-hidden="true">' + (ok ? '✓' : '·') + '</span>';
      // the book keeps its counsel while she tries: no line takes its tick until the whole scene locks, and then all four pop
      // together and the quill scratches them (the Operator, 3-12: the moon must be read off the printed page, not found by trial)
      let bookWas = null;
      function sketch(sc) {
        // a little drawing in the margin of the book: the tower, the flame on its side, and where the moon should sit
        const fx = sc.lamp < 3 ? 14 : sc.lamp > 3 ? 106 : 60, my = sc.at === 'crown' ? 18 : sc.at === 'windows' ? 40 : 66;
        return '<svg class="shadow-sketch" viewBox="0 0 120 92" aria-hidden="true">'
          + '<path d="M44 86 V30 H48 V22 H54 V30 H58 V22 H64 V30 H68 V22 H74 V30 H76 V86 Z" fill="none" stroke="#5a3a18" stroke-width="1.6"/>'
          + '<path d="M51 46 v-6 a4 4 0 0 1 8 0 v6 Z M61 46 v-6 a4 4 0 0 1 8 0 v6 Z" fill="none" stroke="#5a3a18" stroke-width="1.2"/>'
          + '<path d="M54 86 v-10 a6 6 0 0 1 12 0 v10" fill="none" stroke="#5a3a18" stroke-width="1.2"/>'
          + '<circle cx="60" cy="' + my + '" r="13" fill="none" stroke="#8a5a1c" stroke-width="1.3" stroke-dasharray="3 2.5"/>'
          + '<path d="M' + fx + ' 10 q-4 -6 0 -9 q4 3 0 9 Z" fill="#c9862a"/>'
          + '</svg>';
      }
      function paintBook() {
        if (!el.book) return;
        const sc = currentScene(), k = scenesDone();
        if (!sc) {
          bookWas = null; delete el.book.dataset.was;
          const end = k >= 3 ? '<div class="shadow-book-end">✦ The play is over: “The Vow”, in three scenes ✦</div>' : '';
          if (el.book.innerHTML !== end) el.book.innerHTML = end;
          return;
        }
        const locked = !!view.lock, k0 = SCENES.indexOf(sc);
        const ok = sc.lines.map(() => locked), prev = bookWas && bookWas.k === k0 ? bookWas.ok : null;
        const fresh = ok.map((v, i) => v && !!prev && !prev[i]);
        // (a beat after the prompter's bell, so the scratch is heard on its own)
        if (fresh.some(Boolean) && modal.style.display !== 'none') setTimeout(() => { if (modal.style.display !== 'none' && !snd('quill_scratch', { volume: 0.35 })) cue('paper', { dur: 0.3 }); }, reduced() ? 0 : 420);
        bookWas = { k: k0, ok };
        const html = '<div class="shadow-book-head"><small>The prompter’s book · “The Vow”</small><b>Scene ' + sc.roman + ' · ' + sc.title + '</b></div>'
          + '<div class="shadow-book-body"><ol class="shadow-lines">' + sc.lines.map((t, i) => '<li class="' + (ok[i] ? 'is-ok' : '') + '">' + tick(ok[i], fresh[i]) + '<span>' + t + '</span></li>').join('') + '</ol>' + sketch(sc) + '</div>'
          + (locked ? '<div class="shadow-book-done">✦ The shadows align ✦</div>' : '');
        // the same page is not written again (so nothing on it flickers while she moves a figure)
        if (!fresh.some(Boolean) && el.book.dataset.was === html.replace(/ is-new/g, '')) return;
        el.book.dataset.was = html.replace(/ is-new/g, '');
        el.book.innerHTML = html;
      }
      // the letters are kept by her, not by the room: the strip shows a dot for each one the play has burned, and the letters
      // themselves only once the vow is spoken
      function paintStrip() {
        const k = scenesDone(), n = k * 2, done = isDone();
        const html = WORD.split('').map((c, i) => '<span class="shadow-slot' + (i < n ? ' is-on' : '') + (i < n && !done ? ' is-dot' : '') + (i % 2 ? ' is-pair-end' : '') + '">' + (done ? c : i < n ? '•' : '') + '</span>').join('');
        [el.strip, el.wordStrip, el.hudStrip].forEach((nd) => { if (nd && nd.innerHTML !== html) nd.innerHTML = html; });
        const label = done ? 'The word of the play: ' + WORD : n ? n + ' of 6 letters burned on the linen' : 'No letters yet';
        [el.strip, el.wordStrip].forEach((nd) => { if (nd) nd.setAttribute('aria-label', label); });
        if (el.hudStrip) el.hudStrip.classList.toggle('is-on', isSet() && k > 0);
      }
      // ↺ the scenes already played, to be set again by the stagehands (once the lamps have rested)
      function paintReplay() {
        const k = scenesDone(), rest = Math.max(0, Math.ceil((view.replayNext - performance.now()) / 1000)), can = !busy && !view.lock && !view.replay && !isDone() && !(cine && cine.active);
        [el.replay, el.replayWord].forEach((box) => {
          if (!box) return;
          box.hidden = isDone() || k < 1;
          if (box.hidden) return;
          if (!box.__built) {
            box.__built = true;
            box.innerHTML = '<span class="shadow-replay-label">↺ See a scene again</span>' + SCENES.map((sc, i) => '<button type="button" class="chasm3d-btn shadow-replay-btn" data-k="' + i + '" aria-label="See Scene ' + sc.roman + ', ' + sc.title + ', again">' + sc.roman + '</button>').join('');
            box.querySelectorAll('button').forEach((bt) => bt.addEventListener('click', () => replayScene(+bt.dataset.k)));
          }
          box.querySelectorAll('button').forEach((bt) => { const i = +bt.dataset.k; bt.hidden = i >= k; bt.disabled = !can || rest > 0; bt.classList.toggle('is-on', !!(view.replay && view.replay.k === i)); });
        });
        clearTimeout(paintReplay.t);
        if (rest > 0) paintReplay.t = setTimeout(paintReplay, 1000);
      }
      function render() {
        const setOK = isSet(), k = scenesDone(), done = isDone(), word = wordOpen();
        setHints.refresh(); playHints.refresh(); tabHints.refresh(); wordHints.refresh();
        if (el.playGame) el.playGame.classList.toggle('is-locked', !setOK);
        if (el.tabGame) el.tabGame.classList.toggle('is-locked', k < 3);
        if (el.wordGame) el.wordGame.classList.toggle('is-locked', !word);
        // the stage hands go with the part she is playing
        if (el.hands) {
          const home = !setOK ? el.setCard : k < 3 ? el.playGame && el.playGame.querySelector('.monolith-game-inner') : el.tabGame && el.tabGame.querySelector('.monolith-game-inner');
          if (home && el.hands.parentNode !== home && !word) {
            if (!setOK) home.insertBefore(el.hands, el.check);
            else if (k < 3) home.insertBefore(el.hands, el.book ? el.book.nextSibling : null);
            else home.insertBefore(el.hands, el.tabFeedback || null);
          }
          el.hands.style.display = word ? 'none' : '';
        }
        if (el.check) { el.check.style.display = setOK ? 'none' : ''; el.check.disabled = !isPlayable(); }
        if (el.prompt) { el.prompt.style.display = setOK && k < 3 ? '' : 'none'; el.prompt.disabled = !isPlayable() || !!view.replay; }
        if (el.input) el.input.disabled = done || !word;
        if (el.speak) el.speak.disabled = done || !word;
        if (el.hint) {
          const hint = done ? '' : !setOK && setHints.level() >= 2 ? '✦ Aurelia: the rail has seven hooks, and the page shows where the three lamps hang on it.'
            : setOK && k < 3 && playHints.level() >= 2 ? '✦ Aurelia: the little drawing in the book knows where the crescent sits.'
              : k >= 3 && !word && tabHints.level() >= 2 ? '✦ Aurelia: one shadow, one flame. Two shadows, two flames.'
                : word && wordHints.level() >= 2 ? '✦ Aurelia: you were always… I know the rest by heart.' : '';
          // (a clear game keeps its hints in Notes and on the Wire: this line would say it twice)
          el.hint.style.display = hint && !(window.ClearUI && window.ClearUI.on(modal)) ? '' : 'none';
          el.hint.textContent = hint;
        }
        if (el.victory) el.victory.style.display = done ? '' : 'none';
        if (el.viewBtn) {
          el.viewBtn.textContent = view.user === 'back' ? '🎭 The linen' : '🔦 Behind the linen';
          el.viewBtn.setAttribute('aria-pressed', String(view.user === 'back'));
          el.viewBtn.hidden = done;
        }
        paintHands();
        paintBook();
        paintStrip();
        paintReplay();
        paintMemory();
        statusLine();
        drawMarksText();   // the tag over what she has chosen says what it is from the first frame
        linenDirty = true;
        guideKey = ''; guideTick();
      }

      // =========================================================================
      // The linen: every burning lamp lights it, every standing figure takes its shadow out of that light
      // =========================================================================
      let linenDirty = true;
      const LN = { c: null, g: null, layer: null, lg: null, base: null, weave: null, tex: null, last: 0 };
      function linenInit() {
        if (LN.c) return;
        const mkC = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
        LN.c = mkC(CW, CH); LN.g = LN.c.getContext('2d');
        LN.layer = mkC(CW, CH); LN.lg = LN.layer.getContext('2d');
        LN.base = mkC(CW, CH);
        const b = LN.base.getContext('2d');
        const gr = b.createLinearGradient(0, 0, 0, CH); gr.addColorStop(0, '#1c130c'); gr.addColorStop(1, '#0e0906');
        b.fillStyle = gr; b.fillRect(0, 0, CW, CH);
        LN.weave = mkC(CW, CH);
        const w = LN.weave.getContext('2d');
        w.fillStyle = '#f6ead2'; w.fillRect(0, 0, CW, CH);
        let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
        for (let y = 0; y < CH; y += 3) { w.fillStyle = 'rgba(120,96,64,' + (0.08 + rnd() * 0.1).toFixed(3) + ')'; w.fillRect(0, y, CW, 1); }
        for (let x = 0; x < CW; x += 3) { w.fillStyle = 'rgba(120,96,64,' + (0.05 + rnd() * 0.08).toFixed(3) + ')'; w.fillRect(x, 0, 1, CH); }
        for (let i = 0; i < 18; i++) { w.fillStyle = 'rgba(110,80,50,0.035)'; w.beginPath(); w.ellipse(rnd() * CW, rnd() * CH, 60 + rnd() * 160, 40 + rnd() * 90, rnd() * 3, 0, Math.PI * 2); w.fill(); }
        const vg = w.createRadialGradient(CW / 2, CH / 2, CH * 0.3, CW / 2, CH / 2, CW * 0.62);
        vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(60,40,24,0.45)');
        w.fillStyle = vg; w.fillRect(0, 0, CW, CH);
      }
      const toC = (x, y) => [(x - SCR.x0) * SCR.k, (SCR.y1 - y) * SCR.k];
      // the transform that carries a figure's plate (local x, y) through a flame at lx onto the linen's canvas
      // (a lamp burns at FLAME_Y on the rail; the taper in her hand burns wherever she carries it: ly, lz)
      function shadowTransform(g, lx, fx, fy, z, ly, lz) {
        const k = SCR.k;
        if (ly == null) ly = FLAME_Y;
        const m = lz == null ? mOf(z) : Math.min(14, -lz / (z - lz));
        g.setTransform(k * m, 0, 0, -k * m, k * (lx * (1 - m) + fx * m - SCR.x0), k * (SCR.y1 - ly * (1 - m) - fy * m));
      }
      const casting = () => ['moon', 'tower', 'mask'].filter((f) => A[f].up > 0.04 && Math.abs(A[f].x) < 2.3);
      function figPlace(f) { return f === 'moon' ? [A.moon.x, A.moon.y] : [A[f].x, 0]; }
      function drawLinen(t) {
        if (!LN.c) return;
        const g = LN.g, lg = LN.lg, rm = reduced();
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        g.drawImage(LN.base, 0, 0);
        const figs = casting();
        // the eye gets used to the light: three flames light the linen about as brightly as one, so every shadow keeps its edge
        const nLit = A.lamps.reduce((s, a) => s + a.lit, 0) + A.candle.lit * 0.8, expo = 0.9 / Math.max(1, nLit);
        A.lamps.forEach((a, i) => {
          if (a.lit < 0.02) return;
          const flick = rm ? 1 : 0.95 + 0.035 * Math.sin(t * 7.1 + i * 2.3) + 0.02 * Math.sin(t * 17.3 + i);
          lg.setTransform(1, 0, 0, 1, 0, 0);
          lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1;
          lg.clearRect(0, 0, CW, CH);
          const [cx, cy] = toC(a.x, FLAME_Y);
          const gr = lg.createRadialGradient(cx, cy, 0, cx, cy, SCR.k * 4.4);
          gr.addColorStop(0, 'rgba(255,232,184,1)'); gr.addColorStop(0.25, 'rgba(252,214,150,0.94)'); gr.addColorStop(0.6, 'rgba(232,168,96,0.7)'); gr.addColorStop(1, 'rgba(170,100,50,0.42)');
          lg.fillStyle = gr; lg.fillRect(0, 0, CW, CH);
          lg.globalCompositeOperation = 'destination-out';
          figs.forEach((f) => {
            const [fx, fy] = figPlace(f);
            shadowTransform(lg, a.x, fx, fy, Z[f]);
            if (f === 'moon') { lg.globalAlpha = 0.58 * A.moon.up; lg.fill(PATHS.glass); }
            lg.globalAlpha = A[f].up;
            PATHS[f].forEach((pt) => lg.fill(pt.p, pt.rule || 'nonzero'));
          });
          g.globalCompositeOperation = 'lighter';
          g.globalAlpha = Math.min(1, a.lit * flick * expo);
          g.drawImage(LN.layer, 0, 0);
        });
        // Aurelia's hand candle, low in the back groove: a smaller light, and tall shadows that lean away from it
        if (A.candle.lit > 0.02) {
          const flick = rm ? 1 : 0.92 + 0.05 * Math.sin(t * 8.3) + 0.03 * Math.sin(t * 19.7);
          lg.setTransform(1, 0, 0, 1, 0, 0);
          lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1;
          lg.clearRect(0, 0, CW, CH);
          const [cx, cy] = toC(A.candle.x, CANDLE_Y);
          const gr = lg.createRadialGradient(cx, cy, 0, cx, cy, SCR.k * 3.6);
          gr.addColorStop(0, 'rgba(255,226,170,1)'); gr.addColorStop(0.3, 'rgba(250,204,140,0.9)'); gr.addColorStop(0.7, 'rgba(226,156,88,0.55)'); gr.addColorStop(1, 'rgba(160,96,50,0.3)');
          lg.fillStyle = gr; lg.fillRect(0, 0, CW, CH);
          lg.globalCompositeOperation = 'destination-out';
          figs.forEach((f) => {
            const [fx, fy] = figPlace(f);
            shadowTransform(lg, A.candle.x, fx, fy, Z[f], CANDLE_Y, CANDLE_Z);
            if (f === 'moon') { lg.globalAlpha = 0.58 * A.moon.up; lg.fill(PATHS.glass); }
            lg.globalAlpha = A[f].up;
            PATHS[f].forEach((pt) => lg.fill(pt.p, pt.rule || 'nonzero'));
          });
          g.globalCompositeOperation = 'lighter';
          g.globalAlpha = Math.min(1, A.candle.lit * flick * 0.8 * expo);
          g.drawImage(LN.layer, 0, 0);
        }
        // the taper in her hand: a small pool of light that goes where she goes, and a faint shadow of every figure in it.
        // It never writes: the letters below come from the lamps alone.
        if (TP.on > 0.02 && TP.z < -0.2) {
          const flick = rm ? 1 : 0.93 + 0.05 * Math.sin(t * 9.3) + 0.03 * Math.sin(t * 21.1);
          lg.setTransform(1, 0, 0, 1, 0, 0);
          lg.globalCompositeOperation = 'source-over'; lg.globalAlpha = 1;
          lg.clearRect(0, 0, CW, CH);
          const [cx, cy] = toC(TP.x, TP.y);
          const gr = lg.createRadialGradient(cx, cy, 0, cx, cy, SCR.k * 2.7);
          gr.addColorStop(0, 'rgba(255,232,184,1)'); gr.addColorStop(0.28, 'rgba(252,212,150,0.9)'); gr.addColorStop(0.62, 'rgba(232,164,92,0.5)'); gr.addColorStop(1, 'rgba(170,100,50,0.06)');
          lg.fillStyle = gr; lg.fillRect(0, 0, CW, CH);
          lg.globalCompositeOperation = 'destination-out';
          figs.forEach((f) => {
            const soft = clamp((Z[f] - TP.z - 0.1) / 0.4, 0, 1);
            if (soft <= 0) return;                             // the flame has passed in front of it: its shadow falls the other way
            const [fx, fy] = figPlace(f);
            shadowTransform(lg, TP.x, fx, fy, Z[f], TP.y, TP.z);
            if (f === 'moon') { lg.globalAlpha = 0.58 * A.moon.up * soft; lg.fill(PATHS.glass); }
            lg.globalAlpha = A[f].up * soft;
            PATHS[f].forEach((pt) => lg.fill(pt.p, pt.rule || 'nonzero'));
          });
          g.globalCompositeOperation = 'lighter';
          g.globalAlpha = Math.min(1, TP.on * flick * (0.3 + 0.62 * clamp(1 - nLit, 0, 1)));   // alone in the dark it is all the light there is
          g.drawImage(LN.layer, 0, 0);
          // the brass of a cold lamp glints through the cloth when the flame comes near it
          g.setTransform(1, 0, 0, 1, 0, 0);
          A.lamps.forEach((a) => {
            if (a.lit > 0.5) return;
            const near = clamp(1 - Math.hypot(TP.x - a.x, TP.y - FLAME_Y) / 1.3, 0, 1) * TP.on;
            if (near < 0.03) return;
            const [gx, gy] = toC(a.x, FLAME_Y - 0.1), rr = SCR.k * 0.11;
            const gg = g.createRadialGradient(gx, gy, 0, gx, gy, rr);
            gg.addColorStop(0, 'rgba(255,224,150,' + (0.75 * near).toFixed(3) + ')'); gg.addColorStop(0.45, 'rgba(224,160,70,' + (0.3 * near).toFixed(3) + ')'); gg.addColorStop(1, 'rgba(200,130,50,0)');
            g.globalAlpha = 1; g.fillStyle = gg; g.fillRect(gx - rr, gy - rr, rr * 2, rr * 2);
          });
        }
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = 'multiply'; g.globalAlpha = 1;
        g.drawImage(LN.weave, 0, 0);
        // Aurelia's memory: the shadows she remembers, drawn faint on the cloth
        const tb = view.tabWon ? TABLEAUX[view.tabWon.i] : tabNow();
        if (tb && !view.replay && !view.lock) drawMemory(g, tb, t);
        // the Servant's spectacles: the crescent's twin, waiting where the scene wants the moon
        const twin = specsGhost();
        if (twin >= 0) drawTwin(g, SCENES[twin], t);
        if (view.ghost) drawGhost(g);
        // the outline of the shadow she is pointing at, or has chosen
        const first = A.lamps.findIndex((a) => a.lit > 0.5);
        const mark = view.hover && view.hover in FIG_NAME ? view.hover : sel in FIG_NAME ? sel : null;
        if (mark && first >= 0 && figs.indexOf(mark) >= 0 && !isDone() && !view.lock) {
          const [fx, fy] = figPlace(mark);
          g.globalCompositeOperation = 'source-over'; g.globalAlpha = view.hover === mark ? 0.95 : 0.55;
          shadowTransform(g, A.lamps[first].x, fx, fy, Z[mark]);
          g.lineWidth = 0.012 / mOf(Z[mark]);
          g.strokeStyle = '#ffd27a';
          g.setLineDash([0.03 / mOf(Z[mark]), 0.02 / mOf(Z[mark])]);
          if (mark === 'moon') g.stroke(PATHS.glass); else if (mark === 'tower') g.stroke(PATHS.towerPick); else PATHS.mask.forEach((pt) => g.stroke(pt.p));
          g.setLineDash([]);
        }
        // the letters: once the scene locks, dots fly in from the dark, gather, and burn
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = 'lighter';
        if (isDone()) drawWord(g, t);
        else {
          const sc = A.k >= 0 ? SCENES[A.k] : null;
          if (sc && A.c > 0.01) drawLetters(g, sc, A.c, t, !!view.lock && view.lock.k === A.k);
        }
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        if (LN.tex) LN.tex.needsUpdate = true;
      }
      // ---- The stranger stays (13-12, Pope-E, scratch/verifications/pope_e/BRIEF_VILLAIN.md #1) ----
      // When the candle of her last memory goes out, the stranger's tall shadow stays on the linen a beat too long, then turns
      // its head toward the benches, and fades. Nobody stands behind the linen. Backstage, a card of soot waits (the reward).
      const GHOST_S = 4.4;
      function maskLingers() {
        if (view.ghost || modal.style.display === 'none') return;
        const tb = TABLEAUX[2];
        view.ghost = { t: performance.now() - (reduced() ? 2300 : 0), lx: notchX(tb.candle), fx: notchX(tb.mask) };
        if (window.EclipseNotebook && window.EclipseNotebook.clue) window.EclipseNotebook.clue('shadow');
        view.endTimers.push(setTimeout(() => {
          if (modal.style.display === 'none') return;
          cue('tick', { f: 380, v: 0.05 });
          subtitle('The stranger’s shadow stays a beat too long. Then it turns its head toward the benches.', 5.5, 'act');
        }, reduced() ? 0 : 1300));
      }
      function drawGhost(g) {
        const gh = view.ghost, s = (performance.now() - gh.t) / 1000;
        if (s >= GHOST_S) { view.ghost = null; return; }
        const turn = clamp((s - 1.5) / 0.9, 0, 1), a = 0.8 * (1 - clamp((s - 3.4) / 1.0, 0, 1));
        g.globalCompositeOperation = 'source-over'; g.fillStyle = '#1a0f07';
        shadowTransform(g, gh.lx, gh.fx, 0, Z.mask, CANDLE_Y, CANDLE_Z);
        g.globalAlpha = a;
        [PATHS.mask[0], PATHS.mask[1], PATHS.mask[3]].forEach((pt) => g.fill(pt.p));
        if (turn < 1) { g.globalAlpha = a * (1 - turn); g.fill(PATHS.mask[2].p, 'evenodd'); }
        if (turn > 0) { g.globalAlpha = a * turn; g.fill(PATHS.maskFront, 'evenodd'); }
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
      }
      // a memory: every figure it holds, cast from every light it holds, as a pale silverpoint drawing (gold once it is matched)
      function drawMemory(g, tb, t) {
        const rm = reduced(), born = view.tabT ? clamp((performance.now() - view.tabT) / 1600, 0, 1) : 1, gold = A.gold;
        const breathe = rm ? 1 : 0.82 + 0.18 * Math.sin(t * 1.4);
        const figsT = ['moon', 'tower', 'mask'].filter((f) => (f === 'moon' ? !!tb.moon : tb[f] != null));
        tabLights(tb).forEach((L) => {
          figsT.forEach((f) => {
            const fx = f === 'moon' ? notchX(tb.moon[0]) : notchX(tb[f]), fy = f === 'moon' ? MOON_Y[tb.moon[1]] : 0;
            const m = -L.z / (Z[f] - L.z);
            shadowTransform(g, L.x, fx, fy, Z[f], L.y, L.z);
            const paths = f === 'moon' ? [PATHS.glass] : PATHS[f].map((pt) => pt.p);
            g.globalCompositeOperation = 'source-over';
            g.globalAlpha = (0.2 + 0.15 * gold) * born * breathe;
            g.fillStyle = gold > 0.05 ? 'rgba(255,214,120,1)' : 'rgba(150,172,230,1)';
            paths.forEach((p) => g.fill(p, 'nonzero'));
            g.globalAlpha = (0.8 + 0.2 * gold) * born * breathe;
            g.strokeStyle = gold > 0.05 ? '#ffd27a' : '#d4e0ff';
            g.lineWidth = (0.014 + 0.004 * gold) / m;
            g.setLineDash(gold > 0.5 ? [] : [0.022 / m, 0.014 / m]);
            if (f === 'moon') g.stroke(PATHS.moon[0].p); else paths.forEach((p) => g.stroke(p));
          });
        });
        g.setLineDash([]);
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
      }
      function seeded(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
      function drawLetters(g, sc, c, t, burning) {
        const spots = letterSpots(sc), rnd = seeded(31 + SCENES.indexOf(sc) * 97), rm = reduced();
        const gather = Math.pow(c, 1.6);
        spots.forEach((sp, li) => {
          const dots = dotsOf(sc.letters[li]), p = sp[2];
          dots.forEach((d) => {
            const ang = rnd() * Math.PI * 2, rad = 0.12 + rnd() * 0.3, ph = rnd() * 6;
            const ox = Math.cos(ang) * rad * (1 - gather), oy = Math.sin(ang) * rad * (1 - gather);
            const [x, y] = toC(sp[0] + d[0] * p + ox, sp[1] + d[1] * p + oy);
            const tw = rm ? 1 : 0.75 + 0.25 * Math.sin(t * 5 + ph);
            const a = clamp(c * 1.3, 0, 1) * tw;
            const r = (burning ? 0.5 : 0.36 + 0.1 * c) * p * SCR.k;
            g.globalAlpha = a * (burning ? 0.55 : 0.4);
            g.fillStyle = '#ffb347';
            g.beginPath(); g.arc(x, y, r * 2.4, 0, Math.PI * 2); g.fill();
            g.globalAlpha = a;
            g.fillStyle = burning ? '#fff4cf' : '#ffd88a';
            g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
          });
        });
        // a few stray sparks while the dots are still flying in
        if (!burning && c < 0.99) {
          const n = 26;
          for (let i = 0; i < n; i++) {
            const sp = spots[i % 2], ang = rnd() * Math.PI * 2, rad = 0.05 + rnd() * 0.32, ph = rnd() * 6;
            const [x, y] = toC(sp[0] + Math.cos(ang + t * 0.4) * rad, sp[1] + Math.sin(ang + t * 0.4) * rad * 0.8);
            g.globalAlpha = c * (1 - c) * 2.2 * (0.5 + 0.5 * Math.sin(t * 6 + ph));
            g.fillStyle = '#ffcf80';
            g.beginPath(); g.arc(x, y, 1.6, 0, Math.PI * 2); g.fill();
          }
        }
      }
      // once the vow is spoken the six letters stand across the top of the linen
      function drawWord(g, t) {
        const p = 0.03, gap = 0.29, x0 = -gap * 2.5, rm = reduced();
        WORD.split('').forEach((ch, i) => {
          dotsOf(ch).forEach((d, j) => {
            const [x, y] = toC(x0 + i * gap + d[0] * p, 2.55 + d[1] * p);
            const a = rm ? 1 : 0.85 + 0.15 * Math.sin(t * 3 + i + j * 0.3);
            g.globalAlpha = a * 0.5; g.fillStyle = '#ffb347';
            g.beginPath(); g.arc(x, y, p * SCR.k * 1.1, 0, Math.PI * 2); g.fill();
            g.globalAlpha = a; g.fillStyle = '#fff4cf';
            g.beginPath(); g.arc(x, y, p * SCR.k * 0.45, 0, Math.PI * 2); g.fill();
          });
        });
      }

      // =========================================================================
      // The theatre in 3D
      // =========================================================================
      const P = window.EclipsePaint, SC = window.EclipseScenery;
      let W = null, raf = 0, lastT = 0, cine = null, howtoPage = 0;
      const faceYaw = (dx, dz) => Math.atan2(-dx, -dz);

      // a figure's brass plate, drawn from its own silhouette
      function plateCanvas(f, ppu, glowPass) {
        const b = PATHS.bounds[f], pad = glowPass ? 0.07 : 0;
        const x0 = b[0] - pad, x1 = b[1] + pad, y0 = b[2] - pad, y1 = b[3] + pad;
        const c = document.createElement('canvas');
        c.width = Math.ceil((x1 - x0) * ppu); c.height = Math.ceil((y1 - y0) * ppu);
        const g = c.getContext('2d');
        g.setTransform(ppu, 0, 0, -ppu, -x0 * ppu, y1 * ppu);
        const parts = PATHS[f];
        if (glowPass) {
          g.shadowColor = 'rgba(255,214,120,1)'; g.shadowBlur = 0.05 * ppu;
          g.fillStyle = 'rgba(255,214,120,0.9)';
          for (let k = 0; k < 2; k++) parts.forEach((pt) => g.fill(pt.p, pt.rule || 'nonzero'));
          if (f === 'moon') g.fill(PATHS.glass);
          return { c, b: [x0, x1, y0, y1] };
        }
        const gr = g.createLinearGradient(x0, y1, x1, y0);
        gr.addColorStop(0, '#f6dc98'); gr.addColorStop(0.4, '#d0a04a'); gr.addColorStop(0.75, '#9a6c24'); gr.addColorStop(1, '#6a4612');
        parts.forEach((pt) => {
          g.fillStyle = gr; g.fill(pt.p, pt.rule || 'nonzero');
          g.save(); g.clip(pt.p, pt.rule || 'nonzero');
          // the burin's cross-hatching, and the courses of the tower's stones
          g.strokeStyle = 'rgba(70,40,10,0.32)'; g.lineWidth = 1.2 / ppu;
          for (let s = -3; s < 3; s += 0.016) { g.beginPath(); g.moveTo(s, y0); g.lineTo(s + (y1 - y0), y1); g.stroke(); }
          if (f === 'tower') {
            g.strokeStyle = 'rgba(60,34,8,0.55)'; g.lineWidth = 1.6 / ppu;
            for (let y = 1.15, r = 0; y < 1.96; y += 0.054, r++) {
              g.beginPath(); g.moveTo(-0.22, y); g.lineTo(0.22, y); g.stroke();
              for (let x = -0.22 + (r % 2 ? 0.045 : 0); x < 0.22; x += 0.09) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 0.054); g.stroke(); }
            }
          }
          if (f === 'mask') {
            g.fillStyle = 'rgba(80,20,14,0.5)';
            for (let y = 1.2; y < 1.7; y += 0.06) for (let x = -0.2; x < 0.2; x += 0.06) { g.beginPath(); g.arc(x + (Math.round(y * 50) % 2) * 0.03, y, 0.012, 0, Math.PI * 2); g.fill(); }
          }
          if (f === 'moon') {
            g.strokeStyle = 'rgba(60,34,8,0.7)'; g.lineWidth = 2 / ppu;
            g.beginPath(); g.moveTo(-0.11, -0.06); g.quadraticCurveTo(-0.085, -0.075, -0.06, -0.055); g.stroke();   // the smile
            g.beginPath(); g.arc(-0.12, 0.07, 0.02, 0.3, 2.6); g.stroke();
          }
          g.restore();
          g.strokeStyle = '#3e2606'; g.lineWidth = 2.4 / ppu; g.stroke(pt.p);
          g.strokeStyle = 'rgba(255,240,190,0.6)'; g.lineWidth = 1 / ppu;
          g.save(); g.translate(-0.6 / ppu, 0.6 / ppu); g.stroke(pt.p); g.restore();
        });
        return { c, b: [x0, x1, y0, y1] };
      }

      function buildWorld() {
        const T = window.THREE;
        if (!T || !P || !SC || !el.canvas) return null;
        let renderer;
        try { renderer = new T.WebGLRenderer({ canvas: el.canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
        const lowPower = (navigator.hardwareConcurrency || 4) <= 4;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.75));
        renderer.outputEncoding = T.sRGBEncoding;
        if (T.ReinhardToneMapping) { renderer.toneMapping = T.ReinhardToneMapping; renderer.toneMappingExposure = 1.12; }
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        const scene = new T.Scene();
        scene.background = new T.Color(0x050304);
        scene.fog = new T.Fog(0x050304, 11, 24);
        const camera = new T.PerspectiveCamera(42, 16 / 10, 0.05, 60);
        const paint = SC.paint();
        if (SC.env) SC.env(renderer, scene, { mode: 'stage' });
        const glowTex = P.canvasTex(64, 64, (g, w) => {
          const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
          gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
        });
        const glow = (color, op) => new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op == null ? 0 : op, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        const solid = (geo, mat, x, y, z, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; (parent || scene).add(m); return m; };
        const rep = (t, rx, ry) => {
          const c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(rx, ry);
          if (t.userData && t.userData.__pbr) c.userData = { __pbr: t.userData.__pbr };
          return c;
        };
        const rod = (a, b, r, mat, parent) => {
          const A0 = new T.Vector3(a[0], a[1], a[2]), B0 = new T.Vector3(b[0], b[1], b[2]);
          const m = new T.Mesh(new T.CylinderGeometry(r, r, A0.distanceTo(B0), 6), mat);
          m.position.copy(A0).add(B0).multiplyScalar(0.5);
          m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B0.clone().sub(A0).normalize());
          m.castShadow = true; (parent || scene).add(m); return m;
        };

        // ---- Light: the house is dark; a cold breath from a high window, sconces on the walls, the footlights ----
        scene.add(new T.HemisphereLight(0x4a3c5a, 0x140a06, 0.32));
        const moonKey = new T.DirectionalLight(0x9aa6d8, 0.3);
        moonKey.position.set(-5, 9, 7); moonKey.target.position.set(0, 1, -1);
        moonKey.castShadow = true; moonKey.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
        Object.assign(moonKey.shadow.camera, { left: -7, right: 7, top: 7, bottom: -5, near: 1, far: 30 });
        moonKey.shadow.bias = -0.0006; moonKey.shadow.normalBias = 0.03;
        scene.add(moonKey); scene.add(moonKey.target);
        const foot = new T.PointLight(0xffc27a, 0.55, 6, 1.6); foot.position.set(0, 0.95, 1.1); scene.add(foot);
        const linenLight = new T.PointLight(0xffc890, 0, 9, 1.4); linenLight.position.set(0, 1.8, 1.2); scene.add(linenLight);

        // ---- Materials ----
        const wood = SC.tex.wood(0x6a4426, 25), woodDark = SC.tex.wood(0x3e2614, 26);
        const boards = paint({ map: rep(wood, 3, 4), roughness: 0.62, envMapIntensity: 0.55 }, 0xffd8a8, 0.12);
        const darkWood = paint({ map: rep(woodDark, 2, 1), roughness: 0.68 }, 0xffd8a8, 0.1);
        const ash25 = SC.tex.ashlar(25, 6, 3, [144, 130, 116]), mason = SC.tex.masonry(25, 6, 3);
        const stone = paint({ map: rep(ash25, 2, 2), color: 0x948474, roughness: 0.82, envMapIntensity: 0.55 }, 0xffe2b8, 0.12);
        const brick = paint({ map: rep(mason.map, 3, 2), bumpMap: rep(mason.bump, 3, 2), bumpScale: 1.4, color: 0x6e4e3e, roughness: 0.88 }, 0xffd0a0, 0.1);
        const damaskMat = paint({ map: rep(SC.tex.damask(0x4a1620, 0xc09848, 25), 2, 3), color: 0x7e4850, roughness: 0.66 });
        const giltKit = SC.tex.metal('gilt', 25), brassKit = SC.tex.metal('brass', 25), ironKit = SC.tex.metal('iron', 25), bronzeKit = SC.tex.metal('bronze', 25);
        const brass = paint({ map: brassKit.map, color: 0xd0a650, metalness: 0.86, roughness: 0.28, emissive: 0x221404, envMapIntensity: 0.95 }, 0xfff0b0, 0.5);
        const gilt = paint({ map: giltKit.map, color: 0xe2bc6a, metalness: 0.88, roughness: 0.24, emissive: 0x2a1a06, envMapIntensity: 1.0 }, 0xfff0b0, 0.55);
        const iron = paint({ map: ironKit.map, color: 0x322e30, metalness: 0.8, roughness: 0.44, envMapIntensity: 0.8 }, 0x9a90a0, 0.2);
        const velvetTex = rep(SC.tex.velvet(0x781422, 25), 2, 3);
        const velvet = paint({ map: velvetTex, color: 0xb62a3e, side: T.DoubleSide, roughness: 0.9 }, 0xff9a8a, 0.3);
        const cushion = paint({ map: rep(SC.tex.velvet(0x781422, 25), 2, 1), color: 0x9a2030, roughness: 0.9 }, 0xff9a8a, 0.25);

        // ---- The house: boards, three rows of benches either side of the aisle, stone walls with sconces ----
        const HALL_D = 8.6;
        const floor = new T.Mesh(new T.PlaneGeometry(9.2, HALL_D), paint({ map: rep(woodDark, 4, 6) }, 0xffd8a8, 0.1));
        floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 0.3 + HALL_D / 2); floor.receiveShadow = true; scene.add(floor);
        const ceil = new T.Mesh(new T.PlaneGeometry(9.2, HALL_D + 6), paint({ color: 0x120c0a }));
        ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 5.6, 1.5); scene.add(ceil);
        const sconceBody = new T.LatheGeometry([[0.001, -0.09], [0.032, -0.09], [0.02, -0.04], [0.068, 0.02], [0.075, 0.055], [0.032, 0.065], [0.001, 0.065]].map((q) => new T.Vector2(q[0], q[1])), 14);
        [-1, 1].forEach((sd) => {
          const wall = new T.Mesh(new T.PlaneGeometry(HALL_D, 5.6), stone);
          wall.rotation.y = -sd * Math.PI / 2; wall.position.set(sd * 4.6, 2.8, 0.3 + HALL_D / 2); wall.receiveShadow = true; scene.add(wall);
          const panel = new T.Mesh(new T.PlaneGeometry(HALL_D - 0.6, 4.2), damaskMat);
          panel.rotation.y = -sd * Math.PI / 2; panel.position.set(sd * 4.585, 2.75, 0.3 + HALL_D / 2); panel.receiveShadow = true; scene.add(panel);
          for (let z = 1.3; z < 8.5; z += 2.2) {
            solid(new T.BoxGeometry(0.22, 5.6, 0.42), stone, sd * 4.5, 2.8, z);
            // a turned brass sconce between the pilasters, its candle low
            const sx = sd * 4.42, sz = z + 1.1;
            if (sz < 8.4) {
              solid(sconceBody, brass, sx, 2.24, sz);
              solid(new T.CylinderGeometry(0.018, 0.02, 0.11, 8), paint({ color: 0xf0e4ce }), sx - sd * 0.01, 2.34, sz).castShadow = false;
              const f = glow(0xffb060, 0.75); f.scale.set(0.42, 0.42, 1); f.position.set(sx - sd * 0.04, 2.46, sz); scene.add(f);
            }
          }
        });
        const sconce = [-1, 1].map((sd) => { const l = new T.PointLight(0xffa860, lowPower ? 0 : 0.45, 5.5, 1.8); l.position.set(sd * 4.1, 2.5, 3.5); scene.add(l); return l; });
        const benchGeo = { seat: new T.BoxGeometry(3.0, 0.07, 0.42), back: new T.BoxGeometry(3.0, 0.46, 0.05), cush: new T.BoxGeometry(2.9, 0.06, 0.38), leg: new T.BoxGeometry(0.07, 0.42, 0.36) };
        [2.5, 3.7, 4.9].forEach((z) => [-1, 1].forEach((sd) => {
          const x = sd * 2.15;
          solid(benchGeo.seat, darkWood, x, 0.43, z);
          solid(benchGeo.cush, cushion, x, 0.49, z);
          solid(benchGeo.back, darkWood, x, 0.72, z + 0.2);
          [-1.35, 0, 1.35].forEach((dx) => solid(benchGeo.leg, darkWood, x + dx, 0.21, z));
        }));

        // ---- The stage: boards on a raised floor, two grooves with their brass studs, the machinery under the apron ----
        const stageBox = new T.Mesh(new T.BoxGeometry(7.4, STAGE_Y, 5.2), [darkWood, darkWood, boards, darkWood, darkWood, darkWood]);
        stageBox.position.set(0, STAGE_Y / 2, -2.3 + 0.05); stageBox.receiveShadow = true; scene.add(stageBox);
        // the apron (z from 0.35 to 0.62), its face with a grille onto the turning gears
        solid(new T.BoxGeometry(7.4, 0.06, 0.28), boards, 0, STAGE_Y - 0.03, 0.48);
        solid(new T.BoxGeometry(7.4, 0.04, 0.3), gilt, 0, STAGE_Y - 0.065, 0.49);
        [[-2.6, 4.4], [2.6, 4.4]].forEach(([x, w]) => solid(new T.BoxGeometry(w * 0.5, STAGE_Y - 0.08, 0.05), darkWood, x, (STAGE_Y - 0.08) / 2, 0.6));
        solid(new T.BoxGeometry(2.8, 0.08, 0.05), darkWood, 0, 0.04, 0.6);
        const pit = solid(new T.BoxGeometry(2.8, STAGE_Y - 0.1, 0.02), paint({ color: 0x080504 }), 0, 0.26, 0.38);
        pit.receiveShadow = false;
        const gearMat = paint({ map: brassKit.map, color: 0xa67e38, metalness: 0.85, roughness: 0.28, emissive: 0x120a02, envMapIntensity: 0.95 }, 0xffe0a0, 0.4);
        function gearGeo(r, teeth) {
          const sh = new T.Shape();
          for (let i = 0; i <= teeth * 4; i++) {
            const a = i / (teeth * 4) * Math.PI * 2, rr = (i % 4 === 1 || i % 4 === 2) ? r : r * 0.84;
            if (i === 0) sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          const hole = new T.Path(); hole.absarc(0, 0, r * 0.18, 0, Math.PI * 2, true); sh.holes.push(hole);
          return new T.ExtrudeGeometry(sh, { depth: 0.025, bevelEnabled: false });
        }
        const gears = [[-0.85, 0.24, 0.15, 14, 1], [-0.42, 0.3, 0.1, 10, -1.5], [0.2, 0.22, 0.17, 16, 0.9], [0.75, 0.29, 0.11, 10, -1.4]].map(([x, y, r, n, sp]) => {
          const g = new T.Mesh(gearGeo(r, n), gearMat); g.position.set(x, y, 0.45); scene.add(g); return { g, sp };
        });
        for (let i = 0; i < 15; i++) solid(new T.BoxGeometry(0.018, STAGE_Y - 0.1, 0.02), iron, -1.35 + i * 0.193, 0.26, 0.6);
        // the grooves
        const slotMat = paint({ color: 0x0a0605 });
        const studGeo = new T.CylinderGeometry(0.018, 0.022, 0.012, 10), markGeo = new T.CylinderGeometry(0.03, 0.034, 0.014, 14);
        const studs = new T.InstancedMesh(studGeo, brass, 26), marks = new T.InstancedMesh(markGeo, gilt, 14);
        let si = 0, mi = 0;
        const mtx = new T.Matrix4();
        [Z.tower, Z.moon].forEach((gz) => {
          solid(new T.BoxGeometry(5.0, 0.006, 0.05), slotMat, 0, STAGE_Y + 0.002, gz);
          [-1, 1].forEach((s) => solid(new T.BoxGeometry(5.0, 0.01, 0.012), brass, 0, STAGE_Y + 0.004, gz + s * 0.033));
          for (let n = 1; n <= 13; n++) {
            mtx.makeTranslation(notchX(n), STAGE_Y + 0.006, gz + 0.075);
            if (n % 2) marks.setMatrixAt(mi++, mtx); else studs.setMatrixAt(si++, mtx);
          }
        });
        scene.add(studs); scene.add(marks);
        // the back of the stage: a brick wall, its sides, a ladder, crates and sacks, ropes down from the fly
        const back = new T.Mesh(new T.PlaneGeometry(7.4, 5.4), brick); back.position.set(0, 2.7 + STAGE_Y - 0.5, -4.85); back.receiveShadow = true; scene.add(back);
        [-1, 1].forEach((sd) => { const w = new T.Mesh(new T.PlaneGeometry(5.2, 5.4), brick); w.rotation.y = -sd * Math.PI / 2; w.position.set(sd * 3.7, 2.7, -2.25); w.receiveShadow = true; scene.add(w); });
        const place = (o, x, z, ry) => { o.position.set(x, STAGE_Y, z); o.rotation.y = ry || 0; scene.add(o); return o; };
        try {
          place(SC.props.crate(paint), -2.9, -3.9, 0.3);
          place(SC.props.crate(paint, { w: 0.5, h: 0.4, d: 0.5 }), -2.85, -3.95, 0.1).position.y += 0.46;
          place(SC.props.sack(paint), -2.3, -4.2, 0.5);
          place(SC.props.crate(paint, { w: 0.8, h: 0.5, d: 0.5 }), 2.7, -4.1, -0.2);
          place(SC.props.sack(paint, { color: 0xb8a070 }), 3.1, -3.4, 1.2);
        } catch (e) { /* the props are scenery only */ }
        const ladder = new T.Group(); ladder.position.set(3.4, STAGE_Y, -2.8); ladder.rotation.z = 0.12; scene.add(ladder);
        [-0.2, 0.2].forEach((x) => solid(new T.BoxGeometry(0.05, 3.4, 0.05), darkWood, x, 1.7, 0, ladder));
        for (let y = 0.3; y < 3.3; y += 0.32) solid(new T.BoxGeometry(0.4, 0.035, 0.035), darkWood, 0, y, 0, ladder);
        const ropeMat = paint({ color: 0x8a7050 });
        [[-3.2, -1.6], [-3.3, -2.4], [3.25, -0.9], [-1.0, -4.3], [1.4, -4.4]].forEach(([x, z]) => rod([x, STAGE_Y, z], [x, 5.4, z], 0.012, ropeMat));

        // ---- The proscenium: two fluted Corinthian columns, the entablature with its dentils, red velvet drawn back ----
        const marbleCol = SC.tex.marble(0xd8cbb0, 0x8d7e6c, 25);
        const colMat = paint({ map: marbleCol, color: 0xe2d5bc, roughness: 0.46, envMapIntensity: 0.7 }, 0xffe2b8, 0.2);
        const capTex = P.canvasTex(128, 64, (g, w, h) => {
          g.fillStyle = '#b8924a'; g.fillRect(0, 0, w, h);
          g.fillStyle = '#e6c47a';
          for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(i * w / 8 + w / 16, h * 0.7, w / 20, h * 0.36, 0, 0, Math.PI * 2); g.fill(); }
          g.strokeStyle = '#5a3a12'; g.lineWidth = 1.5;
          for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * w / 8 + w / 16, h); g.lineTo(i * w / 8 + w / 16, h * 0.4); g.stroke(); }
        });
        const capMat = paint({ map: capTex }, 0xfff0b0, 0.4);
        const COL_X = 3.08, COL_Z = 0.62, COL_H = 4.1;
        [-1, 1].forEach((sd) => {
          const x = sd * COL_X;
          solid(new T.BoxGeometry(0.62, 0.5, 0.62), stone, x, 0.25, COL_Z);
          solid(new T.LatheGeometry([[0.24, 0], [0.26, 0.04], [0.22, 0.09], [0.21, 0.14], [0.19, 0.16]].map((p) => new T.Vector2(p[0], p[1])), 28), colMat, x, 0.5, COL_Z);
          solid(new T.CylinderGeometry(0.17, 0.19, COL_H - 1.15, 40, 1, true), colMat, x, 0.66 + (COL_H - 1.15) / 2, COL_Z);
          solid(new T.LatheGeometry([[0.17, 0], [0.19, 0.12], [0.24, 0.3], [0.29, 0.42], [0.3, 0.46]].map((p) => new T.Vector2(p[0], p[1])), 28), capMat, x, COL_H - 0.49, COL_Z);
          solid(new T.BoxGeometry(0.66, 0.08, 0.66), stone, x, COL_H, COL_Z);
          // the wall either side of the opening
          solid(new T.BoxGeometry(1.4, 5.6, 0.3), stone, sd * 3.9, 2.8, 0.2);
        });
        solid(new T.BoxGeometry(7.0, 0.42, 0.5), stone, 0, COL_H + 0.25, COL_Z - 0.05);
        solid(new T.BoxGeometry(7.0, 0.06, 0.52), gilt, 0, COL_H + 0.05, COL_Z - 0.04);
        solid(new T.BoxGeometry(7.3, 0.14, 0.62), stone, 0, COL_H + 0.54, COL_Z - 0.02);
        solid(new T.BoxGeometry(7.0, 1.2, 0.3), stone, 0, COL_H + 1.2, 0.2);
        const dent = new T.InstancedMesh(new T.BoxGeometry(0.06, 0.07, 0.05), stone, 70);
        for (let i = 0; i < 70; i++) { mtx.makeTranslation(-3.45 + i * 0.1, COL_H + 0.43, COL_Z + 0.24); dent.setMatrixAt(i, mtx); }
        scene.add(dent);
        // the Order's sign in the middle of the frieze
        const signTex = P.canvasTex(128, 128, (g, w) => {
          g.fillStyle = '#d8b060'; g.beginPath(); g.arc(w / 2, w / 2, w * 0.42, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#1a1008'; g.beginPath(); g.arc(w / 2, w / 2, w * 0.36, Math.PI / 2, Math.PI * 1.5); g.fill();
          g.strokeStyle = '#1a1008'; g.lineWidth = 4; g.beginPath(); g.arc(w / 2, w / 2, w * 0.36, 0, Math.PI * 2); g.stroke();
        });
        const sign = new T.Mesh(new T.CircleGeometry(0.17, 32), paint({ map: signTex, transparent: true }, 0xfff0b0, 0.4));
        sign.position.set(0, COL_H + 0.25, COL_Z + 0.205); scene.add(sign);
        // the curtains, drawn back and tied
        function drape(sd) {
          const geo = new T.PlaneGeometry(0.95, 3.75, 22, 26), pos = geo.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i), y = pos.getY(i) + 1.875;                  // 0 at the floor, 3.75 at the top
            const tie = 1.55, pinch = 1 - 0.58 * Math.exp(-Math.pow((y - tie) / 0.9, 2)) * (y > tie ? 1 : 0.85);
            const u = (x + 0.475) / 0.95;                                    // 0 at the inner edge, 1 at the column
            const nx = sd * (2.08 + (1 - (1 - u) * pinch) * 0.95);
            pos.setXYZ(i, nx, y + STAGE_Y - 0.02, 0.38 + 0.05 * Math.sin(u * Math.PI * 9 + y * 0.6) * (0.4 + 0.6 * pinch));
          }
          geo.computeVertexNormals();
          const m = new T.Mesh(geo, velvet); m.castShadow = true; m.receiveShadow = true; scene.add(m);
          const tieX = sd * (2.08 + 0.95 * 0.62);
          solid(new T.TorusGeometry(0.1, 0.022, 8, 18), gilt, tieX, 1.55 + STAGE_Y, 0.42).rotation.x = Math.PI / 2;
          solid(new T.ConeGeometry(0.05, 0.22, 10), gilt, tieX + sd * 0.05, 1.3 + STAGE_Y, 0.46);
          return m;
        }
        drape(-1); drape(1);
        // the valance: three swags under the entablature, with tassels between them
        for (let s = 0; s < 3; s++) {
          const xa = -2.95 + s * 1.966, xb = xa + 1.966, pts = [];
          for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push(new T.Vector3(xa + (xb - xa) * u, COL_H - 0.06 - Math.sin(u * Math.PI) * 0.34, 0.42)); }
          solid(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 30, 0.09, 10, false), velvet, 0, 0, 0);
          if (s < 2) { solid(new T.ConeGeometry(0.045, 0.24, 10), gilt, xb, COL_H - 0.2, 0.48); solid(new T.SphereGeometry(0.05, 10, 8), gilt, xb, COL_H - 0.06, 0.48); }
        }
        solid(new T.BoxGeometry(6.2, 0.22, 0.2), velvet, 0, COL_H - 0.08, 0.4);

        // ---- The linen on its roller, and its frame ----
        linenInit();
        const ltex = new T.CanvasTexture(LN.c);
        ltex.encoding = T.sRGBEncoding; ltex.anisotropy = 4;
        LN.tex = ltex;
        const linenGeo = new T.PlaneGeometry(SCR.x1 - SCR.x0, SCR.y1 - SCR.y0);
        linenGeo.translate(0, -(SCR.y1 - SCR.y0) / 2, 0);
        const linen = new T.Mesh(linenGeo, new T.MeshBasicMaterial({ map: ltex, side: T.DoubleSide, toneMapped: false }));
        linen.position.set(0, SCR.y1, 0); scene.add(linen);
        const roller = solid(new T.CylinderGeometry(0.075, 0.075, 4.3, 20), paint({ color: 0xcdbb98 }), 0, SCR.y1 + 0.06, 0); roller.rotation.z = Math.PI / 2;
        const batten = solid(new T.CylinderGeometry(0.03, 0.03, 4.16, 12), darkWood, 0, SCR.y0, 0.01); batten.rotation.z = Math.PI / 2;
        [-1, 1].forEach((sd) => { solid(new T.BoxGeometry(0.06, SCR.y1 - STAGE_Y + 0.12, 0.06), darkWood, sd * 2.06, (SCR.y1 + STAGE_Y) / 2 + 0.06, 0); solid(new T.SphereGeometry(0.05, 10, 8), gilt, sd * 2.06, SCR.y1 + 0.2, 0); });

        // ---- The iron rail with its seven hooks, and the three Venetian lamps ----
        const railRod = solid(new T.CylinderGeometry(0.022, 0.022, 4.5, 10), iron, 0, RAIL_Y, LAMP_Z); railRod.rotation.z = Math.PI / 2;
        [-1, 1].forEach((sd) => {
          solid(new T.SphereGeometry(0.045, 12, 10), brass, sd * 2.27, RAIL_Y, LAMP_Z);
          const fin = solid(new T.ConeGeometry(0.035, 0.1, 10), brass, sd * 2.36, RAIL_Y, LAMP_Z); fin.rotation.z = -sd * Math.PI / 2;
          rod([sd * 2.0, RAIL_Y, LAMP_Z], [sd * 2.0, 5.4, LAMP_Z], 0.014, iron);
        });
        const hookGeo = new T.TorusGeometry(0.03, 0.006, 6, 14);
        for (let h = 0; h < 7; h++) { const r = solid(hookGeo, iron, hookX(h), RAIL_Y - 0.035, LAMP_Z); r.castShadow = false; }
        const flameTex = SC.tex.flame ? SC.tex.flame() : glowTex;
        const lampBowl = new T.LatheGeometry([[0, -0.2], [0.014, -0.18], [0.018, -0.15], [0.03, -0.12], [0.065, -0.085], [0.094, -0.045], [0.102, -0.01], [0.092, 0.02], [0.06, 0.04], [0.036, 0.05], [0.032, 0.07], [0.046, 0.085], [0.03, 0.1], [0, 0.1]].map((p) => new T.Vector2(p[0], p[1])), 24);
        const bowlTex = P.canvasTex(128, 64, (g, w, h) => {
          g.fillStyle = '#b8903e'; g.fillRect(0, 0, w, h);
          g.strokeStyle = '#5a3a12'; g.lineWidth = 1.4;
          for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(i * w / 12, h * 0.15); g.quadraticCurveTo(i * w / 12 + w / 24, h * 0.9, (i + 1) * w / 12, h * 0.15); g.stroke(); }
          g.fillStyle = 'rgba(255,240,190,0.35)'; g.fillRect(0, h * 0.45, w, 3);
        });
        const bowlMat = paint({ map: bowlTex, normalMap: bronzeKit.normal, roughnessMap: bronzeKit.rough, color: 0xdab064, metalness: 0.84, roughness: 0.28, emissive: 0x2a1404, envMapIntensity: 0.95 }, 0xfff0b0, 0.55);
        const LAMP_Y = FLAME_Y - 0.13;
        const lamps = [0, 1, 2].map((i) => {
          const g = new T.Group(); g.position.set(hookX(S.lamps[i].h), 0, LAMP_Z); scene.add(g);
          const swing = new T.Group(); swing.position.y = RAIL_Y - 0.06; g.add(swing);   // it swings from its hook
          const body = new T.Group(); body.position.y = LAMP_Y - (RAIL_Y - 0.06); swing.add(body);
          const bowl = solid(lampBowl, bowlMat, 0, 0, 0, body);
          [0, 2.094, 4.189].forEach((a) => rod([Math.cos(a) * 0.09, 0.0, Math.sin(a) * 0.09], [0, (RAIL_Y - 0.06) - LAMP_Y, 0], 0.004, iron, body));
          solid(new T.TorusGeometry(0.095, 0.008, 6, 20), brass, 0, 0, 0, body).rotation.x = Math.PI / 2;
          const flame = new T.Sprite(new T.SpriteMaterial({ map: flameTex, color: 0xffd8a0, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
          flame.scale.set(0.07, 0.15, 1); flame.position.y = 0.17; body.add(flame);
          const halo = glow(0xffa850, 0); halo.scale.set(0.75, 0.75, 1); halo.position.y = 0.16; body.add(halo);
          const ring = glow(0xfff0c0, 0); ring.scale.set(0.5, 0.5, 1); ring.position.y = 0.02; body.add(ring);   // her pointer on it
          const light = new T.PointLight(0xffb060, 0, 5.5, 1.7); light.position.y = 0.16; body.add(light);
          return { g, swing, body, bowl, flame, halo, ring, light };
        });

        // ---- Aurelia's hand candle on its iron stand, in the back groove behind the moon (Part III, the last memory) ----
        const candle = (() => {
          const g = new T.Group(); g.position.set(notchX(S.candle.n), 0, CANDLE_Z); g.visible = false; scene.add(g);
          rod([0, STAGE_Y, 0], [0, CANDLE_Y - 0.13, 0], 0.009, iron, g);
          solid(new T.CylinderGeometry(0.07, 0.085, 0.018, 16), iron, 0, STAGE_Y + 0.009, 0, g);
          solid(new T.CylinderGeometry(0.055, 0.035, 0.025, 16), brass, 0, CANDLE_Y - 0.12, 0, g);
          const wax = solid(new T.CylinderGeometry(0.022, 0.024, 0.1, 12), new T.MeshStandardMaterial({ color: 0xf4ead2, roughness: 0.6, emissive: 0x3a2410, emissiveIntensity: 0.3 }), 0, CANDLE_Y - 0.06, 0, g);
          wax.castShadow = false;
          const flame = new T.Sprite(new T.SpriteMaterial({ map: flameTex, color: 0xffd8a0, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
          flame.scale.set(0.045, 0.1, 1); flame.position.y = CANDLE_Y + 0.02; g.add(flame);
          const halo = glow(0xffa850, 0); halo.scale.set(0.5, 0.5, 1); halo.position.y = CANDLE_Y + 0.01; g.add(halo);
          const ring = glow(0xfff0c0, 0); ring.scale.set(0.36, 0.36, 1); ring.position.y = CANDLE_Y - 0.06; g.add(ring);
          const light = lowPower ? null : new T.PointLight(0xffb060, 0, 4, 1.7);
          if (light) { light.position.y = CANDLE_Y + 0.02; g.add(light); }
          return { g, flame, halo, ring, light };
        })();

        // ---- The brass figures ----
        function plate(f) {
          const pc = plateCanvas(f, 420, false), gc = plateCanvas(f, 160, true);
          const tex = new T.CanvasTexture(pc.c); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
          const gtex = new T.CanvasTexture(gc.c); gtex.encoding = T.sRGBEncoding;
          const [x0, x1, y0, y1] = pc.b, [gx0, gx1, gy0, gy1] = gc.b;
          const mat = new T.MeshStandardMaterial({ map: tex, alphaTest: 0.5, metalness: 0.55, roughness: 0.42, side: T.DoubleSide, emissive: 0x3a2408, emissiveMap: tex, emissiveIntensity: 0.35 });
          const mesh = new T.Mesh(new T.PlaneGeometry(x1 - x0, y1 - y0), mat);
          mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); mesh.castShadow = true;
          mesh.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: tex, alphaTest: 0.5 });
          const halo = new T.Mesh(new T.PlaneGeometry(gx1 - gx0, gy1 - gy0), new T.MeshBasicMaterial({ map: gtex, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide }));
          halo.position.set((gx0 + gx1) / 2, (gy0 + gy1) / 2, -0.012);
          return { mesh, halo };
        }
        const figs = {};
        const poolTex = P.canvasTex(128, 128, (g, w) => {
          const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
          gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
        });
        ['tower', 'mask', 'moon'].forEach((f) => {
          const g = new T.Group(); g.position.set(notchX(S[f].n), 0, Z[f]); scene.add(g);
          const pivot = new T.Group(); pivot.position.y = STAGE_Y; g.add(pivot);      // it falls over from the foot of its rod
          const holder = new T.Group(); holder.position.y = -STAGE_Y; pivot.add(holder);
          const pl = plate(f);
          const lift = new T.Group(); holder.add(lift);
          lift.add(pl.mesh); lift.add(pl.halo);
          let glassMesh = null, rodMesh = null;
          if (f === 'moon') {
            glassMesh = new T.Mesh(new T.CircleGeometry(PATHS.R, 40), new T.MeshStandardMaterial({ color: 0x1c2440, transparent: true, opacity: 0.55, roughness: 0.12, metalness: 0.4, side: T.DoubleSide, depthWrite: false }));
            glassMesh.position.z = -0.004; lift.add(glassMesh);
            const rim = new T.Mesh(new T.TorusGeometry(PATHS.R, 0.004, 6, 40), brass); lift.add(rim);
            rodMesh = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 1, 8), iron); rodMesh.castShadow = true; holder.add(rodMesh);
            solid(new T.SphereGeometry(0.014, 8, 6), brass, 0, -PATHS.R - 0.005, 0, lift);
          } else {
            const foot = solid(new T.BoxGeometry(0.1, 0.03, 0.07), iron, 0, STAGE_Y + 0.015, 0, holder);
            foot.castShadow = false;
          }
          // a warm pool of light on the boards where the figure lies, so from the high camera it reads as a figure and not a stain
          const b = PATHS.bounds[f], len = f === 'moon' ? 0.34 : b[3] - STAGE_Y;
          const pool = new T.Mesh(new T.PlaneGeometry(b[1] - b[0] + 0.5, len + 0.5), new T.MeshBasicMaterial({ map: poolTex, color: 0xffb870, transparent: true, opacity: 0,
            depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
          pool.rotation.x = -Math.PI / 2; pool.renderOrder = 1; pool.visible = false; scene.add(pool);
          figs[f] = { g, pivot, holder, lift, mesh: pl.mesh, halo: pl.halo, pool, glass: glassMesh, rod: rodMesh, tilt: (f === 'tower' ? 0.18 : f === 'mask' ? -0.25 : 0.1) };
        });

        // ---- The prompter's box at the front of the stage, Aurelia's bronze disc set in its lid, Fragment VI waiting inside ----
        const box = new T.Group(); box.position.set(0, STAGE_Y, 0.42); scene.add(box);
        solid(new T.BoxGeometry(0.78, 0.1, 0.42), darkWood, 0, 0.05, 0, box);
        // the hood: a quarter of a dome, its round back to the house and its open side to the stage; it hinges on that open edge
        const HOOD_R = 0.3;
        const hoodPivot = new T.Group(); hoodPivot.position.set(0, 0.1, -0.1); box.add(hoodPivot);
        const hood = solid(new T.SphereGeometry(HOOD_R, 28, 12, 0, Math.PI, 0, Math.PI / 2), paint({ map: rep(woodDark, 1, 1), side: T.DoubleSide }, 0xffd8a8, 0.15), 0, 0, 0, hoodPivot);
        hood.scale.set(1, 0.92, 1);
        solid(new T.TorusGeometry(HOOD_R, 0.016, 8, 28, Math.PI), gilt, 0, 0, 0, hoodPivot);
        const discTex = P.canvasTex(256, 256, (g, w) => {
          const c = w / 2;
          const gr = g.createRadialGradient(c * 0.8, c * 0.7, 4, c, c, c);
          gr.addColorStop(0, '#e0b06a'); gr.addColorStop(0.6, '#a8722e'); gr.addColorStop(1, '#5a3612');
          g.fillStyle = gr; g.beginPath(); g.arc(c, c, c - 2, 0, Math.PI * 2); g.fill();
          g.strokeStyle = 'rgba(40,20,4,0.8)'; g.lineWidth = 2;
          for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.2, c + Math.sin(a) * c * 0.2); g.lineTo(c + Math.cos(a) * c * 0.9, c + Math.sin(a) * c * 0.9); g.stroke(); }
          [0.2, 0.62, 0.9].forEach((r) => { g.beginPath(); g.arc(c, c, c * r, 0, Math.PI * 2); g.stroke(); });
          g.globalCompositeOperation = 'destination-out';
          [[c, c], [c - c * 0.45, c + c * 0.42], [c + c * 0.45, c + c * 0.42]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, c * 0.07, 0, Math.PI * 2); g.fill(); });
        });
        const discBackTex = P.canvasTex(256, 256, (g, w) => {
          const c = w / 2;
          g.fillStyle = '#8a5a24'; g.beginPath(); g.arc(c, c, c - 2, 0, Math.PI * 2); g.fill();
          g.fillStyle = 'rgba(40,20,4,0.85)'; g.font = 'italic 34px Georgia, serif'; g.textAlign = 'center';
          g.fillText('A.', c, c - 28); g.font = 'italic 26px Georgia, serif'; g.fillText('Autumn 1970', c, c + 22);
          g.globalCompositeOperation = 'destination-out';
          [[c, c], [c - c * 0.45, c + c * 0.42], [c + c * 0.45, c + c * 0.42]].forEach(([x, y]) => { g.beginPath(); g.arc(w - x, y, c * 0.07, 0, Math.PI * 2); g.fill(); });
        });
        const disc = new T.Group(); disc.position.set(0, HOOD_R * 0.92 * 0.66, HOOD_R * 0.76); disc.rotation.x = -0.72; hoodPivot.add(disc);
        const discFront = solid(new T.CircleGeometry(0.13, 40), new T.MeshStandardMaterial({ map: discTex, normalMap: bronzeKit.normal, alphaTest: 0.5, metalness: 0.82, roughness: 0.3, emissive: 0x2a1404, envMapIntensity: 0.95 }), 0, 0, 0.004, disc);
        const discBack = solid(new T.CircleGeometry(0.13, 40), new T.MeshStandardMaterial({ map: discBackTex, normalMap: bronzeKit.normal, alphaTest: 0.5, metalness: 0.76, roughness: 0.36, envMapIntensity: 0.9 }), 0, 0, -0.004, disc);
        discBack.rotation.y = Math.PI;
        const discRim = solid(new T.TorusGeometry(0.13, 0.008, 8, 40), gilt, 0, 0, 0, disc);
        discFront.castShadow = discBack.castShadow = discRim.castShadow = false;
        // a slow glint on the disc once it is in Aurelia's hands, so it reads even when she holds it edge-on to the camera
        const discGlint = glow(0xffe2a0, 0); discGlint.scale.set(0.42, 0.42, 1); discGlint.position.set(0, 0, 0.02); disc.add(discGlint);
        const boxGlow = glow(0xfff0c0, 0); boxGlow.scale.set(0.9, 0.9, 1); boxGlow.position.set(0, 0.3, 0); box.add(boxGlow);
        const boxLight = new T.PointLight(0xffe0a0, 0, 2.6, 1.8); boxLight.position.set(0, 0.45, 0.2); box.add(boxLight);
        let shard = null;
        const D = window.STAGE_MIRROR;
        if (D && D.shards && D.shards[5]) {
          const pts = D.shards[5].points, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
          const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, sc = 0.3 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
          const shape = new T.Shape(pts.map((p) => new T.Vector2((p[0] - cx) * sc, -(p[1] - cy) * sc)));
          const shardTex = P.canvasTex(256, 256, (c, w) => fountainArt(c, w));
          const geo = new T.ShapeGeometry(shape), pos = geo.attributes.position, uv = new Float32Array(pos.count * 2);
          for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i) / 0.3 + 0.5; uv[i * 2 + 1] = pos.getY(i) / 0.3 + 0.5; }
          geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
          // the shard shows its own piece of the mirror's photograph, as the reward card and the mirror on the map do (as in Station 24);
          // the drawn fountain stays as the fallback
          let shardMap = shardTex;
          try {
            const ph = window.StageMirror && typeof window.StageMirror.photo === 'function' ? window.StageMirror.photo(5, false) : null;
            if (ph && ph.href && ph.width && ph.height) {
              for (let i = 0; i < pos.count; i++) { uv[i * 2] = (pos.getX(i) / sc + cx - ph.x) / ph.width; uv[i * 2 + 1] = 1 - (-pos.getY(i) / sc + cy - ph.y) / ph.height; }
              geo.attributes.uv.needsUpdate = true;
              shardMap = new T.TextureLoader().load(ph.href);
              shardMap.encoding = T.sRGBEncoding;
            }
          } catch (e) { shardMap = shardTex; }
          shard = new T.Mesh(geo, new T.MeshStandardMaterial({ map: shardMap, roughness: 0.1, metalness: 0.3, emissive: 0xffffff, emissiveMap: shardMap, emissiveIntensity: 0.4, side: T.DoubleSide }));
          shard.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(shape.getPoints().map((v) => new T.Vector3(v.x, v.y, 0.002))), new T.LineBasicMaterial({ color: 0xf7dc8c, toneMapped: false })));
          shard.position.set(0, 0.16, 0.02); shard.rotation.x = -1.2; shard.visible = false; box.add(shard);
          const cloth = solid(new T.PlaneGeometry(0.4, 0.26), paint({ color: 0x9a8a70, side: T.DoubleSide }), 0, 0.105, 0.0, box); cloth.rotation.x = -Math.PI / 2;
        }

        // ---- Hermes backstage in the right wing with his lantern; Aurelia in the house, by the first bench ----
        let HM = null;
        try {
          HM = P.buildHermes(T, glowTex);
          HM.hermes.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          // (a step in from the wing, so the stage's high camera holds the whole of him and not half; and behind the moon's
          // groove, so the moon slides past him into the right wings without going through him)
          HM.hermes.position.set(HERMES_IN, STAGE_Y + 0.02, HERMES_Z);
          HM.hermes.rotation.y = faceYaw(-1, 0.15);
          scene.add(HM.hermes);
        } catch (e) { HM = null; }
        const hermesLight = new T.PointLight(0xffc27a, 0.9, 4.5, 1.6); hermesLight.position.set(HERMES_IN - 0.1, 1.7, HERMES_Z + 0.05); scene.add(hermesLight);
        let aurelia = null;
        const lampLight = new T.PointLight(0xffc27a, 0.5, 4, 1.6); scene.add(lampLight);
        try {
          aurelia = SC.chars.oracle(paint, { scale: 1.12 });
          aurelia.userData.lift(1);
          aurelia.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          const lamp = new T.Group();
          solid(new T.CylinderGeometry(0.05, 0.07, 0.1, 12), brass, 0, 0, 0, lamp);
          const lf = glow(0xffc070, 0.7); lf.scale.set(0.3, 0.3, 1); lf.position.y = 0.09; lamp.add(lf);
          lamp.position.set(0, -0.02, 0.06);
          if (aurelia.userData.hold) aurelia.userData.hold.add(lamp);
          aurelia.userData.lampAt = lf; aurelia.userData.lampGroup = lamp;
          aurelia.position.set(-3.35, 0.02, 1.55);
          aurelia.rotation.y = faceYaw(3.35, -1.55);
          scene.add(aurelia);
        } catch (e) { aurelia = null; }

        let fx = null, dust = null;
        try {
          if (window.EclipseFX) {
            fx = window.EclipseFX.kit(renderer, scene, HM, {
              look: { bloom: 0.8, threshold: 0.86, knee: 0.2, vignette: 0.6, grain: 0.045, ca: 0.08, sat: 1.0, contrast: 1.06, gain: [1.04, 0.99, 0.94], shade: 0.36, shadeColor: [0.32, 0.26, 0.36] },
              sandColor: 0x5a4a40, printsOn: false, scale: 1, wind: [0, 0, 0], ambient: null, sparkColor: 0xffd890
            });
            dust = window.EclipseFX.particles(scene, { max: lowPower ? 120 : 220, additive: true, wind: [0.01, 0.02, 0] });
          }
        } catch (e) { fx = null; }
        let air = null, shafts = null;
        try {
          const n0 = scene.children.length;
          air = SC.air(scene, { dust: lowPower ? 40 : 80, sand: 1, birds: 0, seed: 25, cz: 1.5 });
          scene.children.slice(n0).forEach((o, i) => { if (!o.isPoints) return; if (i) { o.visible = false; return; } o.material.color.set(0xffe0b0); o.material.opacity *= 0.45; o.scale.set(0.38, 1, 0.5); });
          shafts = SC.beams(scene, { count: 3, x0: -3.6, dx: 2.4, y: 4.6, z: 4.2, tilt: -0.5, opacity: 0.06, seed: 25 });
        } catch (e) { air = null; }

        // ---- The taper she carries: a small light of its own, and the shadow every standing figure throws on the boards in it ----
        // (on a slow machine the wall sconces are dark, so one of them is lent to the taper: no light is added to the scene)
        const taperLight = lowPower ? sconce[0] : new T.PointLight(0xffb868, 0, 9, 1.3);
        if (!lowPower) scene.add(taperLight);
        taperLight.color.set(0xffb868); taperLight.intensity = 0; taperLight.distance = 9; taperLight.decay = 1.3;
        const taperGlow = glow(0xffb060, 0); taperGlow.scale.set(0.55, 0.55, 1); scene.add(taperGlow);
        // a plate's shadow is the plate itself seen from the flame: each corner slides along its ray, down to the boards (uWall 0)
        // or back to the brick wall (uWall 1). The corners above the flame, or in front of it, have no shadow there: the card clips them.
        const shadeUni = { uL: { value: new T.Vector3(0, 2, LAMP_Z) }, uH: { value: STAGE_Y + 0.004 }, uC: { value: WALL_Z },
          uFloor: { value: new T.Vector4(-3.68, 3.68, -4.83, 0.61) }, uBack: { value: new T.Vector4(-3.68, 3.68, STAGE_Y, 5.9) } };
        const white = P.canvasTex(4, 4, (g, w) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, w); });
        const cast = (geo, map, strength, wall) => {
          const m = new T.Mesh(geo, new T.ShaderMaterial({
            uniforms: { uL: shadeUni.uL, uH: shadeUni.uH, uC: shadeUni.uC, uRect: wall ? shadeUni.uBack : shadeUni.uFloor, map: { value: map }, uOp: { value: 0 } },
            vertexShader: 'uniform vec3 uL; uniform float uH; uniform float uC; varying vec2 vUv; varying vec3 vS;\n'
              + 'void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vUv = uv;\n'
              + (wall
                ? '  float w = uL.z - wp.z; float k = uL.z - uC; vec3 s = vec3(wp.x * k - uL.x * (wp.z - uC), wp.y * k - uL.y * (wp.z - uC), uC * w); vS = vec3(s.x, s.y, w);\n'
                : '  float w = uL.y - wp.y; float k = uL.y - uH; vec3 s = vec3(wp.x * k - uL.x * (wp.y - uH), uH * w, wp.z * k - uL.z * (wp.y - uH)); vS = vec3(s.x, s.z, w);\n')
              + '  gl_Position = projectionMatrix * viewMatrix * vec4(s, w); }',
            fragmentShader: 'uniform sampler2D map; uniform float uOp; uniform vec3 uL; uniform vec4 uRect; varying vec2 vUv; varying vec3 vS;\n'
              + 'void main() { if (vS.z <= 0.0) discard; vec2 p = vS.xy / vS.z;\n'
              + '  if (p.x < uRect.x || p.x > uRect.y || p.y < uRect.z || p.y > uRect.w) discard;\n'
              + '  float a = texture2D(map, vUv).a; if (a < 0.04) discard;\n'
              + (wall
                ? '  float fall = clamp(1.0 - distance(p, uL.xy) / 6.5, 0.0, 1.0);\n'
                : '  float fall = clamp(1.0 - distance(p, uL.xz) / 4.6, 0.0, 1.0) * smoothstep(uRect.w, uRect.w - 0.1, p.y);\n')
              + '  gl_FragColor = vec4(0.035, 0.016, 0.004, a * uOp * fall); }',
            transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
          }));
          m.frustumCulled = false; m.renderOrder = 2; m.visible = false;
          return { m, strength, wall: !!wall };
        };
        // the wash of its light on the brick wall, so the shadows have something to be dark against
        const wallWash = new T.Mesh(new T.PlaneGeometry(7.36, 5.4), new T.ShaderMaterial({
          uniforms: { uL: shadeUni.uL, uC: shadeUni.uC, uOn: { value: 0 } },
          vertexShader: 'varying vec2 vW; void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xy; gl_Position = projectionMatrix * viewMatrix * wp; }',
          fragmentShader: 'uniform vec3 uL; uniform float uC; uniform float uOn; varying vec2 vW;\n'
            + 'void main() { float dz = max(0.3, uL.z - uC); float sg = 1.0 + 0.3 * dz; float d = distance(vW, uL.xy);\n'
            + '  float i = uOn * exp(-d * d / (2.0 * sg * sg)); gl_FragColor = vec4(vec3(1.0, 0.64, 0.32) * i, 1.0); }',
          transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
        }));
        wallWash.position.set(0, STAGE_Y + 2.7, WALL_Z - 0.004); wallWash.renderOrder = 1; wallWash.visible = false; scene.add(wallWash);
        const taperShadows = [];
        ['tower', 'mask', 'moon'].forEach((f) => {
          const F = figs[f];
          [0, 1].forEach((wall) => {
            const sh = cast(F.mesh.geometry, F.mesh.material.map, 1, wall);
            sh.f = f; sh.m.position.copy(F.mesh.position); F.lift.add(sh.m); taperShadows.push(sh);
            if (F.glass) { const gs = cast(F.glass.geometry, white, 0.58, wall); gs.f = f; gs.m.position.copy(F.glass.position); F.lift.add(gs.m); taperShadows.push(gs); }
          });
        });

        const discHome = { p: disc.position.clone(), r: disc.rotation.clone() };
        return { T, renderer, scene, camera, lowPower, lamps, candle, figs, linen, roller, batten, linenLight, foot, gears, box, hoodPivot, disc, discHome, discGlint, boxGlow, boxLight, shard, sconce,
          taperLight, taperGlow, shadeUni, taperShadows, wallWash,
          H: HM, hermes: HM && HM.hermes, hermesLight, aurelia, lampLight, fx, dust, air, shafts, flare: [0, 0, 0], nudge: 0, lid: 0, spin: 0,
          ray: new T.Raycaster(), cam: { p: null, l: null } };
      }
      // the drawing in Fragment VI: a fountain with snow on its rim
      function fountainArt(c, w) {
        const gr = c.createLinearGradient(0, 0, w, w); gr.addColorStop(0, '#f4f6f8'); gr.addColorStop(0.35, '#b9c2cb'); gr.addColorStop(0.6, '#e8edf1'); gr.addColorStop(1, '#b3a6bf');
        c.fillStyle = gr; c.fillRect(0, 0, w, w);
        c.strokeStyle = '#2f3b48'; c.lineWidth = w * 0.022; c.lineCap = 'round';
        c.beginPath(); c.ellipse(w * 0.5, w * 0.72, w * 0.34, w * 0.08, 0, 0, Math.PI * 2); c.stroke();       // the basin
        c.beginPath(); c.moveTo(w * 0.16, w * 0.72); c.lineTo(w * 0.2, w * 0.86); c.lineTo(w * 0.8, w * 0.86); c.lineTo(w * 0.84, w * 0.72); c.stroke();
        c.beginPath(); c.moveTo(w * 0.47, w * 0.7); c.lineTo(w * 0.47, w * 0.42); c.moveTo(w * 0.53, w * 0.7); c.lineTo(w * 0.53, w * 0.42); c.stroke();   // the column
        c.beginPath(); c.ellipse(w * 0.5, w * 0.42, w * 0.15, w * 0.04, 0, 0, Math.PI * 2); c.stroke();      // the upper bowl
        c.lineWidth = w * 0.014;
        [[-1, 0.18], [1, 0.18]].forEach(([s]) => { c.beginPath(); c.moveTo(w * 0.5, w * 0.3); c.quadraticCurveTo(w * (0.5 + s * 0.16), w * 0.2, w * (0.5 + s * 0.2), w * 0.42); c.stroke(); });
        c.fillStyle = '#ffffff'; c.strokeStyle = '#8a96a4'; c.lineWidth = w * 0.006;   // the snow on the rims
        c.beginPath(); c.ellipse(w * 0.5, w * 0.655, w * 0.34, w * 0.035, 0, Math.PI, Math.PI * 2); c.fill(); c.stroke();
        c.beginPath(); c.ellipse(w * 0.5, w * 0.395, w * 0.15, w * 0.022, 0, Math.PI, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#7a8898';
        for (let i = 0; i < 40; i++) { c.globalAlpha = 0.6; c.beginPath(); c.arc((i * 73) % w, (i * 131) % (w * 0.6), w * 0.006, 0, Math.PI * 2); c.fill(); }
        c.globalAlpha = 1;
      }

      // ---- The camera ----
      function cameraPhase(now) {
        if (view.winT) { const e = (now - view.winT) / 1000; if (e >= 0 && e < 9) return 'box'; }
        if (view.lock && now - view.lock.t < BURN_S * 1000) return 'close';   // the camera stays on the letters for as long as they burn
        if (isDone()) return 'rest';
        if (view.user === 'back') return 'behind';
        return isSet() ? 'hall' : 'stage';
      }
      function shotFor(ph) {
        const asp = W.camera.aspect || 1.6, tv = Math.tan(W.camera.fov * Math.PI / 360);
        const fitTo = (p, l, halfW, halfH) => {
          const d = Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]);
          const f = clamp(Math.max(halfW / (tv * asp * d), halfH / (tv * d)), 1, 2.2);
          return { p: [l[0] + (p[0] - l[0]) * f, l[1] + (p[1] - l[1]) * f, l[2] + (p[2] - l[2]) * f], l };
        };
        if (ph === 'stage') return fitTo([0, 3.05, 4.9], [0, 1.45, -1.1], 3.0, 1.55);
        if (ph === 'hall') return fitTo([0, 1.9, 5.6], [0, 1.78, 0], 2.3, 1.35);
        if (ph === 'behind') return fitTo([0, 2.9, 4.4], [0, 1.4, -1.0], 2.9, 1.5);
        if (ph === 'rest') {
          // the won room: Aurelia in the house with the disc in her hands; on a wide screen the linen burns ALWAYS beside her and the
          // prompter's box glows open, on an upright phone the shot comes round to her face and the disc. It breathes in and out slowly.
          const s = asp >= 1.2 ? { p: [1.7, 1.78, 5.5], l: [-1.4, 1.48, 0.55] } : { p: [-0.5, 1.72, 4.2], l: [-3.15, 1.25, 1.4] };
          const k = reduced() ? 0 : 0.05 * Math.sin(performance.now() / 1000 * 0.09);
          return { p: s.p.map((v, i) => v + (s.l[i] - v) * k), l: s.l };
        }
        if (ph === 'close') {
          // the whole shadow of the tower, with the crescent on it, filling the screen
          // the letters a little above the middle of the screen, clear of the words at the bottom
          const sc = SCENES[view.lock.k], lx = hookX(sc.lamp), x = lx + (notchX(sc.tower) - lx) * mOf(Z.tower), y = letterSpots(sc)[0][1] - 0.12;
          return fitTo([x * 0.9, y + 0.1, 3.0], [x, y, 0], 0.95, 0.8);
        }
        return { p: [0.45, 1.3, 1.75], l: [0, 0.74, 0.36] };
      }
      function placeCamera(dt, now, snap) {
        const cam = W.camera, c = W.cam;
        let p, l;
        const cf = cine && cine.active ? cine.frame(dt) : null;
        if (cf) { p = cf.p; l = cf.l; snap = true; }
        else {
          const ph = cameraPhase(now);
          view.phase = ph;
          const s = shotFor(ph);
          p = s.p.slice(); l = s.l.slice();
          if (!reduced()) { const t = now / 1000; p[0] += Math.sin(t * 0.19) * 0.04; p[1] += Math.sin(t * 0.23) * 0.025; }
        }
        if (!c.p || snap || reduced()) { c.p = p.slice(); c.l = l.slice(); }
        else {
          const k = 1 - Math.exp(-dt * 2.4);
          for (let i = 0; i < 3; i++) { c.p[i] += (p[i] - c.p[i]) * k; c.l[i] += (l[i] - c.l[i]) * k; }
        }
        cam.position.set(c.p[0], c.p[1], c.p[2]);
        cam.lookAt(c.l[0], c.l[1], c.l[2]);
      }

      // ---- Labels over the scene: the hooks of the rail, the marks of the boards, and what she has chosen ----
      let marksBuilt = false;
      const MK = { hooks: [], marks: [], ticks: [], wings: [], tag: null };
      function buildMarks() {
        if (marksBuilt || !el.marks) return;
        marksBuilt = true;
        const mk = (cls, text) => { const s = document.createElement('span'); s.className = cls; s.textContent = text; el.marks.appendChild(s); return s; };
        for (let h = 0; h < 7; h++) MK.hooks.push(mk('sm-n sm-hook', ROMAN[h]));
        for (let n = 1; n <= 13; n += 2) MK.marks.push(mk('sm-n sm-mark', ROMAN[(n - 1) / 2]));
        for (let n = 2; n <= 12; n += 2) MK.ticks.push(mk('sm-tick', ''));
        MK.wings = [mk('sm-wing', '◂ wings'), mk('sm-wing', 'wings ▸')];
        MK.tag = mk('sm-tag', '');
        MK.hookCap = mk('sm-cap', 'hooks');
      }
      function drawMarksText() {
        if (!MK.tag) return;
        const it = ITEMS.find((o) => o.id === sel);
        const html = '<b>' + it.icon + ' ' + it.label + '</b><i>' + describe(sel) + '</i>';
        if (MK.tag.innerHTML !== html) { MK.tag.innerHTML = html; MK.tag.__w = 0; MK.tag.__h = 0; }   // its width is measured again once, as it now reads
      }
      const proj = (x, y, z, r) => {
        const v = new W.T.Vector3(x, y, z).project(W.camera);
        return { x: (v.x + 1) / 2 * r.width, y: (1 - v.y) / 2 * r.height, ok: v.z < 1 && v.z > -1 };
      };
      function placeMarks() {
        if (!W || !el.marks || !marksBuilt) return;
        const show = !(cine && cine.active) && !isDone() && (!isSet() || !wordOpen() || !!view.lock) && view.phase !== 'close' && view.phase !== 'box';
        el.marks.classList.toggle('is-on', show);
        if (!show) return;
        const r = { width: el.stage.clientWidth, height: el.stage.clientHeight };
        // (each label keeps where it was put and, measured once, its size: so two labels on each other are found without reading the page)
        const put = (s, p, dx, dy) => {
          s.__x = Math.round(p.x + (dx || 0)); s.__y = Math.round(p.y + (dy || 0)); s.__ok = p.ok;
          s.style.transform = 'translate(' + s.__x + 'px,' + s.__y + 'px) translate(-50%,-50%)'; s.style.visibility = p.ok ? '' : 'hidden';
        };
        const size = (s) => { if (!s.__w) { s.__w = s.offsetWidth; s.__h = s.offsetHeight; } return s; };
        const meet = (a, b, pad) => a.__ok && b.__ok && Math.abs(a.__x - b.__x) * 2 < (a.__w || 0) + (b.__w || 0) + (pad || 0) && Math.abs(a.__y - b.__y) * 2 < (a.__h || 0) + (b.__h || 0) + (pad || 0);
        const front = view.phase === 'hall' || view.phase === 'stage';
        const linenDown = A.unroll > 0.9 && front;   // 'behind': the linen thins to gauze and the figures are named where they stand
        el.marks.classList.toggle('is-behind', linenDown);
        // with the linen down the rail is behind it: its hooks are named along the top of the linen, over the roller
        const hookAt = (h) => (linenDown ? proj(hookX(h), SCR.y1 + 0.2, 0, r) : proj(hookX(h), RAIL_Y + 0.17, LAMP_Z, r));
        MK.hooks.forEach((s, h) => { put(s, hookAt(h)); s.classList.toggle('is-hot', S.lamps.some((l) => l.h === h && l.lit)); s.classList.toggle('has-lamp', S.lamps.some((l) => l.h === h && !l.lit)); });
        const gz = linenDown ? 0.05 : Z.tower + 0.2;
        const at = (n) => [S.tower.n, S.mask.n, S.moon.n].indexOf(n) >= 0;
        MK.marks.forEach((s, i) => { put(s, proj(notchX(i * 2 + 1), STAGE_Y + 0.01, gz, r), 0, 14); s.classList.toggle('is-hot', at(i * 2 + 1)); });
        MK.ticks.forEach((s, i) => { put(s, proj(notchX(i * 2 + 2), STAGE_Y + 0.01, gz, r), 0, 14); s.classList.toggle('is-hot', at(i * 2 + 2)); });
        // a word near the edge of a narrow screen is pulled in, so it is never cut by the frame
        const inside = (s, p) => { size(s); const hw = (s.__w || 60) / 2 + 4; p.x = clamp(p.x, hw, Math.max(hw, r.width - hw)); return p; };
        MK.wings.forEach((s, i) => {
          put(s, inside(s, proj(i ? 2.45 : -2.45, STAGE_Y + 0.01, gz, r)), 0, 14);
          // pulled in on a narrow screen it would sit on mark I or VII: there the word gives way to the number
          const end = MK.marks[i ? MK.marks.length - 1 : 0];
          s.classList.toggle('is-under', meet(s, size(end), 2));
        });
        put(MK.hookCap, linenDown ? proj(-2.2, SCR.y1 + 0.2, 0, r) : proj(-2.25, RAIL_Y + 0.17, LAMP_Z, r), -26, 0);
        // the tag over what she has chosen: over the thing itself, or over its shadow when the linen hides it
        let tp;
        if (sel === 'candle') tp = linenDown ? proj(A.candle.x, SCR.y0 + 0.25, 0, r) : proj(A.candle.x, CANDLE_Y + 0.25, CANDLE_Z, r);
        else if (sel.indexOf('lamp') === 0) tp = proj(A.lamps[+sel[4]].x, LAMP_Y_TOP, LAMP_Z, r);
        else {
          const f = sel, top = f === 'moon' ? A.moon.y + 0.2 : f === 'tower' ? 2.12 : 2.15;
          const first = A.lamps.findIndex((a) => a.lit > 0.5);
          if (linenDown && first >= 0 && A[f].up > 0.5) { const lx = A.lamps[first].x, m = mOf(Z[f]); tp = proj(lx + (A[f].x - lx) * m, Math.min(2.85, FLAME_Y + (top - FLAME_Y) * m), 0, r); }
          else tp = proj(A[f].x, A[f].up > 0.5 ? top : STAGE_Y + 0.2, Z[f], r);
        }
        put(MK.tag, inside(MK.tag, tp), 0, -22);
        // the tag is read first: a number of the rail or the boards it lies on fades under it
        MK.hooks.concat(MK.marks).forEach((s) => s.classList.toggle('is-under', meet(size(s), MK.tag, 4)));
      }
      const LAMP_Y_TOP = FLAME_Y + 0.28;

      // ---- Each frame ----
      let linenAcc = 0;
      function drawFrame(now, dt) {
        if (!W) return;
        const t = now / 1000, rm = reduced();
        const moving = stepAnim(dt);
        // the lamps: on their hooks, swinging a little when moved, their flames
        W.lamps.forEach((L, i) => {
          const a = A.lamps[i];
          L.g.position.x = a.x;
          L.swing.rotation.z = rm ? 0 : clamp(a.swing * 0.6, -0.4, 0.4) + Math.sin(t * 0.9 + i) * 0.01;
          // (guttering: the flame sputters, bows and shrinks as it dies)
          const gu = view.gutter && !rm ? clamp((now - view.gutter) / GUTTER_MS, 0, 1) : 1, gut = gu < 1 ? (0.3 + 0.7 * Math.abs(Math.sin(t * 29 + i * 5) * Math.sin(t * 11 + i))) * (1 - 0.6 * gu) : 1;
          const fl = (rm ? 1 : 0.9 + 0.07 * Math.sin(t * 7.3 + i * 2) + 0.05 * Math.sin(t * 17 + i)) * gut;
          L.flame.material.opacity = a.lit; L.flame.visible = a.lit > 0.02;
          L.flame.scale.set(0.07 * (gu < 1 ? 1.25 - 0.25 * gut : 1), 0.15 * (0.92 + 0.08 * fl) * (gu < 1 ? 0.55 + 0.45 * gut : 1), 1);
          W.flare[i] *= Math.exp(-dt * 3);
          L.halo.material.opacity = a.lit * 0.7 * fl + Math.max(0, W.flare[i]) * 0.5;
          L.light.intensity = a.lit * 1.0 * fl;
          const hot = view.hover === 'lamp' + i, chosen = sel === 'lamp' + i;
          L.ring.material.opacity += ((hot ? 0.9 : chosen ? 0.45 : 0) - L.ring.material.opacity) * Math.min(1, dt * 10);
          const s = 0.42 + (hot ? 0.06 * Math.sin(t * 6) : 0); L.ring.scale.set(s, s, 1);
        });
        // Aurelia's hand candle: there only for her last memory
        if (W.candle) {
          const C = W.candle, a = A.candle, fl = rm ? 1 : 0.88 + 0.08 * Math.sin(t * 9.1) + 0.05 * Math.sin(t * 21);
          C.g.visible = a.on > 0.02; C.g.position.x = a.x; C.g.scale.setScalar(Math.max(0.001, a.on));
          C.flame.material.opacity = a.lit; C.flame.visible = a.lit > 0.02;
          C.halo.material.opacity = a.lit * 0.6 * fl;
          if (C.light) C.light.intensity = a.lit * 0.8 * fl;
          const hot = view.hover === 'candle', chosen = sel === 'candle';
          C.ring.material.opacity += ((hot ? 0.9 : chosen ? 0.45 : 0) - C.ring.material.opacity) * Math.min(1, dt * 10);
        }
        // the figures: in their grooves, upright or lying where the raiders left them
        ['tower', 'mask', 'moon'].forEach((f) => {
          const F = W.figs[f], a = A[f];
          F.g.position.x = a.x;
          const fall = 1 - a.up;
          F.pivot.rotation.x = -fall * (Math.PI / 2 - 0.06);
          F.pivot.rotation.z = fall * F.tilt;
          if (f === 'moon') {
            F.lift.position.y = a.y;
            if (F.rod) { const len = a.y - PATHS.R - 0.3; F.rod.scale.y = len; F.rod.position.y = 0.3 + len / 2; }
          }
          const hot = view.hover === f, chosen = sel === f;
          // lying on the boards, a figure keeps a faint warm rim and a pool of light under it, breathing slowly, until it stands
          const lying = fall > 0.02 ? fall * (rm ? 0.42 : 0.38 + 0.08 * Math.sin(t * 1.6 + F.tilt * 9)) : 0;
          const want = Math.max(hot ? 0.95 : chosen ? 0.5 : 0, lying) * (A.unroll > 0.9 && view.phase === 'hall' ? 0 : 1);
          F.halo.material.opacity += (want - F.halo.material.opacity) * Math.min(1, dt * 10);
          F.pool.visible = lying > 0.01;
          if (F.pool.visible) {
            F.g.updateMatrixWorld(true); F.mesh.getWorldPosition(F.pool.position); F.pool.position.y = STAGE_Y + 0.006;
            F.pool.rotation.z = -F.pivot.rotation.z;
            F.pool.material.opacity = lying * 0.55;
          }
        });
        stepTaper(dt, now);
        // the linen comes down from its roller
        const u = Math.max(0.001, A.unroll);
        W.linen.scale.y = u; W.linen.visible = A.unroll > 0.002;
        const gauze = view.user === 'back' && !isDone() ? 0.2 : 1;
        W.linen.material.opacity += (gauze - W.linen.material.opacity) * (rm ? 1 : Math.min(1, dt * 5));
        W.linen.material.transparent = W.linen.material.opacity < 0.99; W.linen.material.depthWrite = !W.linen.material.transparent;
        LN.tex.repeat.set(1, u); LN.tex.offset.set(0, 1 - u);
        W.batten.position.y = SCR.y1 - (SCR.y1 - SCR.y0) * A.unroll;
        W.roller.rotation.x = A.unroll * 18;
        const nLit = A.lamps.reduce((s, a) => s + a.lit, 0);
        W.linenLight.intensity = A.unroll * nLit * 0.35;
        // the gears under the apron turn while anything moves
        W.gearSpin = (W.gearSpin || 0) * Math.exp(-dt * 2) + (moving ? 1 : 0) * dt * 3;
        if (!rm) W.gears.forEach((g) => { g.g.rotation.z += g.sp * W.gearSpin * dt * 3; });
        // the finale: the disc turns once, the lid lifts, Fragment VI rises in its light
        const e = view.winT ? (now - view.winT) / 1000 : (isDone() ? 99 : -1);
        if (e >= 0) {
          const spin = rm ? 1 : clamp((e - 0.6) / 2.2, 0, 1), lid = rm ? 1 : clamp((e - 2.6) / 1.6, 0, 1);
          W.disc.rotation.z = -ease(spin) * Math.PI * 2;
          W.hoodPivot.rotation.x = -ease(lid) * 1.62;   // right back on its hinge (a little past upright), so Fragment VI rises clear of the dome
          W.boxGlow.material.opacity = lid * (0.55 + (rm ? 0 : 0.1 * Math.sin(t * 3)));
          W.boxLight.intensity = lid * 1.2;
          if (W.shard) { W.shard.visible = lid > 0.05; W.shard.position.y = 0.14 + ease(lid) * 0.16; W.shard.rotation.x = -1.2 + ease(lid) * 0.75; W.shard.rotation.z = rm ? 0 : Math.sin(t * 0.8) * 0.12; }
        } else {
          W.disc.rotation.z = 0; W.hoodPivot.rotation.x = 0; W.boxGlow.material.opacity = 0; W.boxLight.intensity = 0;
          if (W.shard) W.shard.visible = false;
        }
        // the two of them
        if (W.hermes && W.H) {
          const to = hermesSpot(), dx = to - W.hermes.position.x;
          if (W.hermesSnap || rm) { W.hermes.position.x = to; W.hermesSnap = false; }
          else if (Math.abs(dx) > 0.002) W.hermes.position.x += Math.sign(dx) * Math.min(Math.abs(dx), dt * 0.55);
          W.hermesLight.position.x = W.hermes.position.x - 0.1;
          const hx = W.hermes.position.x, sx = sel in FIG_NAME ? A[sel].x : sel === 'candle' ? A.candle.x : A.lamps[+sel[4]].x;
          W.hermes.rotation.y += (faceYaw(sx - hx, (sel in FIG_NAME ? Z[sel] : sel === 'candle' ? CANDLE_Z : LAMP_Z) - W.hermes.position.z) - W.hermes.rotation.y) * Math.min(1, dt * 2);
        }
        if (W.discGlint) W.discGlint.material.opacity = W.disc.parent === W.hoodPivot ? 0 : rm ? 0.42 : 0.34 + 0.14 * Math.sin(t * 1.3);
        if (W.aurelia) {
          if (W.aurelia.userData.update) W.aurelia.userData.update(t);
          if (W.aurelia.userData.lampAt) W.aurelia.userData.lampAt.getWorldPosition(W.lampLight.position);
        }
        if (W.air) W.air.update(t, dt, rm);
        if (W.shafts) W.shafts.update(rm ? 0 : t);
        if (W.fx) W.fx.frame(dt, W.camera);
        if (W.dust) W.dust.update(dt, W.camera, W.renderer);
        // the linen is drawn again only while something on it changes, flickers or burns
        linenAcc += dt;
        const live = (nLit > 0.02 || A.candle.lit > 0.02 || TP.on > 0.02) && A.unroll > 0.002;
        const step = W.lowPower ? 1 / 20 : 1 / 30;
        if (linenDirty || moving || view.ghost || (TP.dirty && (!W.lowPower || linenAcc >= step)) || (live && linenAcc >= step)) { drawLinen(t); linenDirty = false; TP.dirty = false; linenAcc = 0; }
        placeCamera(dt, now, false);
        placeMarks();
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
      // without WebGL the linen itself is the scene
      function flatLinen(t) {
        if (W || !LN.c || modal.style.display === 'none') return;
        stepAnim(1 / 30);
        drawLinen((t || performance.now()) / 1000);
        flatLinen.raf = requestAnimationFrame(flatLinen);
      }

      // ---- The moments the scene acts out ----
      const react = (kind) => { if (W && W.fx && W.fx.gait) W.fx.gait.react(kind); };
      const aureliaDoes = (kind) => { if (W && W.aurelia && W.aurelia.userData.react) W.aurelia.userData.react(kind); };
      // once the vow is spoken the disc comes free of the hood and stays in Aurelia's hands (her little lamp goes out of them)
      function handDisc(on) {
        if (!W || !W.disc) return;
        const hold = W.aurelia && W.aurelia.userData.hold, lamp = W.aurelia && W.aurelia.userData.lampGroup;
        if (on && hold) {
          if (W.disc.parent !== hold) { hold.add(W.disc); W.disc.position.set(0, -0.055, 0.0); W.disc.rotation.set(0.18, Math.PI, 0); W.disc.scale.setScalar(0.92); }
          if (lamp) lamp.visible = false;
        } else if (!on && W.disc.parent !== W.hoodPivot) {
          W.hoodPivot.add(W.disc); W.disc.position.copy(W.discHome.p); W.disc.rotation.copy(W.discHome.r); W.disc.scale.setScalar(1);
          if (lamp) lamp.visible = true;
        }
      }

      // ---- Pointing: exact picking of the plate she sees, of its shadow on the linen, or of a lamp ----
      const pickCtx = document.createElement('canvas').getContext('2d');
      function inFigure(f, u, v, slack) {
        pickCtx.setTransform(1, 0, 0, 1, 0, 0);
        if (f === 'moon') return Math.hypot(u, v) <= PATHS.R + slack;
        if (f === 'tower') { pickCtx.lineWidth = slack * 2; return pickCtx.isPointInPath(PATHS.towerPick, u, v) || pickCtx.isPointInStroke(PATHS.towerPick, u, v); }
        pickCtx.lineWidth = slack * 2;
        return PATHS.mask.some((pt) => pickCtx.isPointInPath(pt.p, u, v) || pickCtx.isPointInStroke(pt.p, u, v));
      }
      function rayOf(e) {
        const r = el.canvas.getBoundingClientRect(), T = W.T;
        const ndc = new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        W.ray.setFromCamera(ndc, W.camera);
        return W.ray.ray;
      }
      const atZ = (ray, z) => { const d = ray.direction; if (Math.abs(d.z) < 1e-6) return null; const s = (z - ray.origin.z) / d.z; if (s <= 0) return null; return [ray.origin.x + d.x * s, ray.origin.y + d.y * s, s]; };
      function pickAt(e) {
        if (!W) return null;
        const ray = rayOf(e), r = el.canvas.getBoundingClientRect();
        const camFront = W.camera.position.z > 0.05;
        if (A.unroll > 0.9 && camFront && view.user !== 'back') {
          // the linen is down and she looks at it from the house: she points at shadows
          const hit = atZ(ray, 0);
          if (!hit || hit[0] < SCR.x0 || hit[0] > SCR.x1 || hit[1] < SCR.y0 || hit[1] > SCR.y1) return null;
          const lit = A.lamps.map((a, i) => i).filter((i) => A.lamps[i].lit > 0.5);
          for (const f of ['moon', 'tower', 'mask']) {
            if (A[f].up < 0.5) continue;
            for (const i of lit) {
              const lx = A.lamps[i].x, m = mOf(Z[f]);
              const px = lx + (hit[0] - lx) / m, py = FLAME_Y + (hit[1] - FLAME_Y) / m;
              const [fx, fy] = figPlace(f);
              if (inFigure(f, px - fx, py - fy, 0.03 / m)) return { id: f, via: 'shadow', lamp: i };
            }
          }
          return null;
        }
        // Aurelia's candle flame first: the bright point she aims at, even where a figure stands behind it on the screen
        if (candleOn()) {
          const f = proj(A.candle.x, CANDLE_Y + 0.05, CANDLE_Z, r);
          if (Math.hypot(e.clientX - r.left - f.x, e.clientY - r.top - f.y) < 16) return { id: 'candle', via: 'plate' };
        }
        // the figures, front to back: the plate itself where it stands, or where it lies
        const order = ['mask', 'tower', 'moon'].sort((a, b) => Z[b] - Z[a]);
        let best = null;
        order.forEach((f) => {
          if (best) return;
          const a = A[f];
          if (a.up > 0.5) {
            const hit = atZ(ray, Z[f]);
            if (!hit) return;
            const [fx, fy] = figPlace(f);
            if (inFigure(f, hit[0] - fx, hit[1] - fy, 0.025)) best = { id: f, via: 'plate' };
            else if (f === 'moon' && Math.abs(hit[0] - fx) < 0.03 && hit[1] > STAGE_Y && hit[1] < fy) best = { id: f, via: 'plate' };   // its rod
          } else {
            const hits = W.ray.intersectObject(W.figs[f].mesh, false);
            if (hits.length) best = { id: f, via: 'plate' };
          }
        });
        if (best) return best;
        // a lamp: its bowl or its flame, within a finger's width on the screen
        let li = -1, bd = 1e9;
        A.lamps.forEach((a, i) => {
          const p = proj(a.x, FLAME_Y - 0.05, LAMP_Z, r), d = Math.hypot(p.x - (e.clientX - r.left), p.y - (e.clientY - r.top));
          if (d < bd) { bd = d; li = i; }
        });
        if (li >= 0 && bd < Math.max(26, r.width * 0.022)) return { id: 'lamp' + li, via: 'plate' };
        // Aurelia's candle: its flame, its cup or its stand
        if (candleOn()) {
          const ex = e.clientX - r.left, ey = e.clientY - r.top, top = proj(A.candle.x, CANDLE_Y + 0.05, CANDLE_Z, r), foot = proj(A.candle.x, STAGE_Y, CANDLE_Z, r);
          const half = Math.max(18, Math.abs(proj(A.candle.x + 0.06, CANDLE_Y, CANDLE_Z, r).x - top.x));
          if (Math.abs(ex - top.x) < half && ey > top.y - half && ey < foot.y + 8) return { id: 'candle', via: 'plate' };
        }
        return null;
      }
      function dragTo(e, d) {
        const ray = rayOf(e);
        if (d.id === 'candle') {
          const hit = atZ(ray, CANDLE_Z); if (!hit) return;
          let best = 1, bd = 1e9; for (let n = 1; n <= 13; n++) { const dd = Math.abs(notchX(n) - (hit[0] - d.dx)); if (dd < bd) { bd = dd; best = n; } }
          follow(d, best, S.candle.n);
          return;
        }
        if (d.id.indexOf('lamp') === 0) {
          const hit = atZ(ray, LAMP_Z); if (!hit) return;
          let best = 0, bd = 1e9; for (let h = 0; h < 7; h++) { const dd = Math.abs(hookX(h) - (hit[0] - d.dx)); if (dd < bd) { bd = dd; best = h; } }
          const l = S.lamps[+d.id[4]];
          follow(d, best, l.h);
          return;
        }
        let x, y;
        if (d.via === 'shadow') {
          const hit = atZ(ray, 0); if (!hit) return;
          const lx = A.lamps[d.lamp].x, m = mOf(Z[d.id]);
          x = lx + (hit[0] - lx) / m; y = FLAME_Y + (hit[1] - FLAME_Y) / m;
        } else {
          const hit = atZ(ray, Z[d.id]); if (!hit) return;
          x = hit[0]; y = hit[1];
        }
        x -= d.dx; y -= d.dy;
        let best = 0, bd = 1e9;
        for (let n = 0; n <= 14; n++) { const dd = Math.abs(notchX(n) - x); if (dd < bd) { bd = dd; best = n; } }
        follow(d, best, S[d.id].n);
        if (d.id === 'moon') {
          let lv = 0, ld = 1e9; MOON_Y.forEach((my, i) => { const dd = Math.abs(my - y); if (dd < ld) { ld = dd; lv = i; } });
          let k = 0;
          while (ld < 0.09 && lv !== S.moon.lv && k++ < 5) { if (!setLevel(S.moon.lv + (lv > S.moon.lv ? 1 : -1))) break; }
        }
      }
      // all the way to the notch (or hook) under her hand, a notch at a time, in one pointer move: a quick hand, or a slow machine
      // that sends few moves, left the figure short of the pointer, one notch per move. Blocked by the rail or the groove, it waits
      // there, and the thud is heard once, not on every move while she presses on.
      function follow(d, best, at) {
        if (best === at) { d.stop = null; return; }
        if (d.stop === best) return;
        d.stop = moveTo(d.id, best) || !isPlayable() ? null : best;   // (while a scene burns in it only waits)
      }

      // =========================================================================
      // The gesture of the room: CARRY THE FLAME. Inside the scene her pointer is a lit taper. Held to a wick for a moment it
      // lights the lamp; a quick press on a burning lamp pinches it out; and its own small light falls on the stage, so every
      // standing figure throws a faint shadow that follows her hand (on the boards, and on the linen once it is down).
      // =========================================================================
      let drag = null;                        // what her hand is on: a lamp or a figure being moved, or a press on a wick
      const GH = { el: null, ring: null, fill: null, t0: 0, plays: 0, lamp: -1, next: 0 };   // the ghost taper that shows the motion once
      // (while the camera is close on the burning letters, or on the prompter's box, the flame at her pointer steps aside)
      const taperShown = () => !!W && !isDone() && !(cine && cine.active) && !(el.howto && !el.howto.hidden) && modal.style.display !== 'none' && view.phase !== 'close' && view.phase !== 'box';
      const hallNow = () => !!W && A.unroll > 0.9 && W.camera.position.z > 0.05 && view.user !== 'back';
      const stageSize = () => ({ width: el.stage.clientWidth, height: el.stage.clientHeight });
      function buildTaper() {
        if (TP.el || !el.stage) return;
        const mk = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.setAttribute('aria-hidden', 'true'); d.innerHTML = html; el.stage.appendChild(d); return d; };
        const flame = (id) => '<svg class="st-flame" viewBox="0 0 24 36"><defs><radialGradient id="' + id + '" cx="50%" cy="74%" r="62%"><stop offset="0" stop-color="#fffbe8"/><stop offset="0.3" stop-color="#ffe08a"/><stop offset="0.68" stop-color="#ff9d3a"/><stop offset="1" stop-color="#e2531c" stop-opacity="0.85"/></radialGradient></defs>'
          + '<path d="M12 1 C13 9 21 14 21 23 A9 9 0 0 1 3 23 C3 15 10 11 12 1 Z" fill="url(#' + id + ')"/><path d="M12 15 C13 19 16 21 16 25 A4 4 0 0 1 8 25 C8 21 11 19 12 15 Z" fill="#fffdf2" opacity="0.9"/></svg>';
        const ring = '<svg viewBox="0 0 60 60"><circle class="sw-track" cx="30" cy="30" r="25"/><circle class="sw-fill" cx="30" cy="30" r="25" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" transform="rotate(-90 30 30)"/></svg>';
        TP.ring = mk('shadow-wick', ring); TP.fill = TP.ring.querySelector('.sw-fill');
        GH.ring = mk('shadow-wick is-ghost', ring + '<span>Hold the flame to a wick</span>'); GH.fill = GH.ring.querySelector('.sw-fill');
        GH.el = mk('shadow-taper is-ghost', '<i class="st-glow"></i><i class="st-stick"></i>' + flame('shadow-ghost-g'));
        TP.puff = mk('shadow-puff', '<i></i><i></i>');
        TP.el = mk('shadow-taper', '<i class="st-glow"></i><i class="st-grip"></i><i class="st-stick"></i>' + flame('shadow-taper-g'));
        TP.flame = TP.el.querySelector('.st-flame');
      }
      function taperAt(e) {
        const r = el.stage.getBoundingClientRect();
        TP.clientX = e.clientX; TP.clientY = e.clientY; TP.cx = e.clientX - r.left; TP.cy = e.clientY - r.top;
        TP.touch = e.pointerType === 'touch';
        TP.want = true;
      }
      // where the pointer puts the flame in the theatre. From the house, with the linen down, it burns straight behind the cloth
      // she points at, in the plane of the lamps. With the linen up (or thinned) it is on the ray of her eye: in the plane of the
      // lamps where she points high, and lower down carried over the boards, so it can walk in front of a figure or behind it.
      function taperPlace() {
        const ray = rayOf(TP);
        TP.hall = hallNow();
        if (TP.hall) {
          const q = atZ(ray, 0); if (!q) return;
          TP.x = clamp(q[0], -3.3, 3.3); TP.y = clamp(q[1], 0.72, 3.6); TP.z = LAMP_Z;
          return;
        }
        const p = atZ(ray, LAMP_Z), o = ray.origin, d = ray.direction;
        if (p && p[1] >= TAPER_Y) { TP.x = clamp(p[0], -3.5, 3.5); TP.y = Math.min(p[1], 4.8); TP.z = LAMP_Z; return; }
        if (d.y > -1e-4 || Math.abs(d.z) < 1e-6) return;
        let k = (TAPER_Y - o.y) / d.y, z = o.z + d.z * k;
        if (z > TAPER_FRONT) { k = (TAPER_FRONT - o.z) / d.z; z = TAPER_FRONT; }
        TP.x = clamp(o.x + d.x * k, -3.5, 3.5); TP.y = clamp(o.y + d.y * k, 1.3, TAPER_Y); TP.z = z;
      }
      // the wick of a lamp as her eye finds it: on the rail, or through the linen when the linen hangs between them
      const wickPoint = (i) => [A.lamps[i].x, FLAME_Y, TP.hall ? 0 : LAMP_Z];
      function nearWick(r) {
        r = r || stageSize();
        let best = -1, bd = 1e9;
        for (let i = 0; i < 3; i++) {
          const w = wickPoint(i), a = proj(w[0], w[1], w[2], r);
          if (!a.ok) continue;
          const d = Math.hypot(a.x - TP.cx, a.y - TP.cy);
          if (d < bd) { bd = d; best = i; }
        }
        if (best < 0) return -1;
        const w = wickPoint(best), a = proj(w[0], w[1], w[2], r), b = proj(w[0] + 0.13, w[1], w[2], r);
        return bd <= Math.max(TP.touch ? 30 : 20, Math.abs(b.x - a.x)) ? best : -1;
      }
      function taperLights(i, now) {
        TP.dwell = 0; TP.block = i; TP.catchT = now;
        if (drag && drag.id === 'lamp' + i) drag.byTaper = true;
        if (sel !== 'lamp' + i) select('lamp' + i, true);
        if (!light(i, true)) return;
        TP.lit++;
        if (get(GESTURE_KEY) !== 'seen') set(GESTURE_KEY, 'seen');
        ghostHide();
        if (TP.ring) { TP.ring.classList.remove('is-caught'); void TP.ring.offsetWidth; TP.ring.classList.add('is-caught'); }
        try { if (TP.touch && navigator.vibrate) navigator.vibrate(14); } catch (e) {}
      }
      // pinched between two fingers: the flame goes out, and a wisp of smoke stands where it was
      function pinch(i) {
        if (performance.now() - TP.catchT < 600 || !light(i, false)) return false;
        TP.block = i; TP.snuffed++;
        if (TP.puff && W && !reduced()) {
          TP.hall = hallNow();
          const w = wickPoint(i), a = proj(w[0], w[1], w[2], stageSize());
          TP.puff.style.transform = 'translate(' + a.x.toFixed(1) + 'px,' + a.y.toFixed(1) + 'px)';
          TP.puff.classList.remove('is-on'); void TP.puff.offsetWidth; TP.puff.classList.add('is-on');
        }
        return true;
      }
      function ghostHide() {
        GH.t0 = 0;
        if (GH.el) { GH.el.classList.remove('is-on'); GH.el.style.opacity = ''; }
        if (GH.ring) GH.ring.classList.remove('is-on', 'is-arrived');
      }
      // the first time, a ghost of the taper shows the motion once on the scene: it glides to a cold wick and waits there until the
      // lamp would take. It comes back twice at most while she has not done it herself, and never again once she has.
      function stepGhost(now, r) {
        if (!GH.el) return;
        const cold = S.lamps.findIndex((l) => !l.lit);
        const can = taperShown() && isPlayable() && get(GESTURE_KEY) !== 'seen' && cold >= 0 && now - TP.openT > 3600 && view.phase !== 'close' && view.phase !== 'box' && !wordOpen();   // no lamp is lit in the word phase
        if (!GH.t0) {
          if (!can) { if (!GH.plays) GH.next = now + 900; return; }
          if (GH.plays >= 3 || now < GH.next || TP.near >= 0 || (drag && drag.moved)) return;
          GH.t0 = now; GH.lamp = cold; GH.plays++;
        }
        const e = (now - GH.t0) / 1000, rm = reduced(), total = rm ? 6 : 3.7;
        if (!can || S.lamps[GH.lamp].lit || e > total) { ghostHide(); GH.next = now + 9000; return; }
        const w = wickPoint(GH.lamp), a = proj(w[0], w[1], w[2], r);
        if (!a.ok) { ghostHide(); return; }
        const u = rm ? 1 : ease(clamp(e / 1.3, 0, 1)), hold = rm ? 1 : clamp((e - 1.3) / 1.25, 0, 1);
        const sx = a.x - Math.min(150, r.width * 0.24), sy = a.y + Math.min(120, r.height * 0.2);
        GH.el.style.transform = 'translate(' + (sx + (a.x - sx) * u).toFixed(1) + 'px,' + (sy + (a.y + 9 - sy) * u).toFixed(1) + 'px)';
        GH.el.style.opacity = rm ? '1' : (clamp(e / 0.35, 0, 1) * clamp((total - e) / 0.5, 0, 1)).toFixed(2);
        GH.el.classList.add('is-on');
        GH.el.classList.toggle('is-caught', hold >= 1);
        GH.ring.style.transform = 'translate(' + a.x.toFixed(1) + 'px,' + a.y.toFixed(1) + 'px)';
        GH.ring.classList.add('is-on');
        GH.ring.classList.toggle('is-caught', hold >= 1 && !rm);
        GH.ring.classList.toggle('is-arrived', u >= 1);   // the four words show once the ghost stands at the wick, so the taper never crosses them
        GH.fill.setAttribute('stroke-dashoffset', (100 * (1 - hold)).toFixed(1));
      }
      function stepTaper(dt, now) {
        if (!W) return;
        const t = now / 1000, rm = reduced(), shown = taperShown() && TP.want, r = stageSize();
        TP.on += ((shown ? 1 : 0) - TP.on) * (rm ? 1 : Math.min(1, dt * (shown ? 10 : 6)));
        if (TP.on < 0.004) TP.on = 0;
        const ox = TP.x, oy = TP.y, oz = TP.z, oon = TP.on0 || 0;
        if (shown) taperPlace();
        if (A.unroll > 0.002 && (Math.abs(TP.on - oon) > 0.002 || (TP.on > 0.02 && (Math.abs(TP.x - ox) + Math.abs(TP.y - oy) + Math.abs(TP.z - oz) > 0.0015)))) TP.dirty = true;
        TP.on0 = TP.on;
        // the wick it is held to; a lamp she has just lit or pinched waits until the flame has gone away and come back
        const moving = !!(drag && drag.moved);
        const near = shown && !moving ? nearWick(r) : -1;
        if (near !== TP.near) { TP.near = near; TP.dwell = 0; }
        if (TP.block >= 0 && near !== TP.block) TP.block = -1;
        // (through the linen a cold lamp cannot be seen: while her hand rests on a shadow there, the flame leaves the wick behind it alone)
        const onShadow = TP.hall && !TP.touch && !drag && !!view.hover && view.hover in FIG_NAME;
        const cold = near >= 0 && !S.lamps[near].lit && TP.block !== near && !onShadow && isPlayable();
        if (cold) { TP.dwell += dt; if (TP.dwell >= DWELL) taperLights(near, now); } else TP.dwell = 0;
        const part = cold ? clamp(TP.dwell / DWELL, 0, 1) : 0;
        if (part > 0) {                                           // the wick begins to glow before it takes
          const L = W.lamps[near];
          L.halo.material.opacity = Math.max(L.halo.material.opacity, part * 0.6);
          L.ring.material.opacity = Math.max(L.ring.material.opacity, 0.35 + part * 0.5);
        }
        // its light in the theatre, and the shadows of the standing figures on the boards
        const fl = rm ? 1 : 0.9 + 0.07 * Math.sin(t * 9.1) + 0.04 * Math.sin(t * 23.3);
        W.taperLight.position.set(TP.x, TP.y + 0.05, TP.z + 0.02);
        W.taperLight.intensity = TP.on * 1.25 * fl;
        W.taperGlow.position.set(TP.x, TP.y + 0.05, TP.z);
        W.taperGlow.material.opacity = TP.on * 0.42 * fl * (1 - clamp((TP.z - LAMP_Z) / 3, 0, 0.7));
        W.shadeUni.uL.value.set(TP.x, TP.y + 0.05, TP.z);
        // (in the plane of the lamps its own light reaches the bricks; carried forward, the wash stands in for it)
        const wash = TP.on * (0.1 + 0.2 * clamp((TP.z - LAMP_Z) / 1.6, 0, 1)) * fl;
        W.wallWash.visible = wash > 0.004; W.wallWash.material.uniforms.uOn.value = wash;
        W.taperShadows.forEach((o) => {
          // on the wall only the figures the flame stands in front of, and fainter as it comes right up to them (a flame is not a point)
          const ahead = TP.z - Z[o.f], near = o.wall ? clamp((ahead - 0.08) / 0.5, 0, 1) : 1;
          const op = TP.on * A[o.f].up * (Math.abs(A[o.f].x) < 2.6 ? 1 : 0) * (o.wall ? 0.72 : 0.5) * near * o.strength;
          o.m.visible = op > 0.01; o.m.material.uniforms.uOp.value = op;
        });
        // the flame on the screen: at her pointer, drawn to the wick it is held to, leaning back when her hand is quick
        if (TP.el) {
          const mouse = shown && !TP.touch;
          el.canvas.classList.toggle('is-taper', mouse);
          TP.el.classList.toggle('is-on', shown);
          TP.el.classList.toggle('is-touch', TP.touch);
          TP.el.classList.toggle('is-grab', !!(view.hover && view.hover in FIG_NAME) && !drag);
          TP.el.classList.toggle('is-drag', !!drag && drag.via !== 'wick');
          let fx = TP.cx, fy = TP.cy;
          if (near >= 0 && (cold || part > 0)) {
            const w = wickPoint(near), a = proj(w[0], w[1], w[2], r);
            fx += (a.x - fx) * 0.6; fy += (a.y + 9 - fy) * 0.6;
          }
          // (the speed of her hand over the real time of the frame: dt stops at 50 ms, so on a slow machine it read five times too fast)
          const real = TP.pt ? Math.max(0.008, (now - TP.pt) / 1000) : dt;
          const vx = real > 0 ? (TP.cx - (TP.pcx == null ? TP.cx : TP.pcx)) / real : 0;
          TP.pcx = TP.cx; TP.pt = now;
          if (rm || !shown) { TP.lean = 0; TP.leanV = 0; }
          else {
            const want = clamp(-vx * 0.045, -40, 40);
            for (let k = Math.ceil(dt / 0.016), h = dt / k; k > 0; k--) {
              TP.leanV += ((want - TP.lean) * 120 - TP.leanV * 13) * h;
              TP.lean = clamp(TP.lean + TP.leanV * h, -55, 55);
            }
          }
          TP.el.style.transform = 'translate(' + fx.toFixed(1) + 'px,' + fy.toFixed(1) + 'px)';
          if (TP.flame) TP.flame.style.transform = 'rotate(' + TP.lean.toFixed(1) + 'deg) scaleY(' + (1 + Math.min(0.35, Math.abs(TP.lean) / 120) + part * 0.25).toFixed(3) + ')';
          // the ring round the wick: it fills while the flame is held there
          const caught = now - TP.catchT < 600;
          if (near >= 0 && !caught) {
            const w = wickPoint(near), a = proj(w[0], w[1], w[2], r);
            TP.ring.style.transform = 'translate(' + a.x.toFixed(1) + 'px,' + a.y.toFixed(1) + 'px)';
          }
          TP.ring.classList.toggle('is-on', (cold && near >= 0) || caught);
          TP.ring.classList.toggle('is-touch', TP.touch);
          if (!caught) { TP.ring.classList.remove('is-caught'); TP.fill.setAttribute('stroke-dashoffset', (100 * (1 - part)).toFixed(1)); }
          else TP.fill.setAttribute('stroke-dashoffset', '0');
        }
        stepGhost(now, r);
      }

      function bindPointer() {
        const c = el.canvas;
        if (!c || c.__shadowPointer) return;
        c.__shadowPointer = true;
        c.addEventListener('pointerdown', (e) => {
          if (!W || (cine && cine.active)) return;
          if (!e.isPrimary || (drag && drag.pid !== e.pointerId)) return;   // one hand at a time: a second finger does not steal the first one's figure
          taperAt(e);
          const p = pickAt(e);
          if (!p) {
            // nothing under her hand but, perhaps, a wick (behind the linen, or a finger's width off the lamp): the press is for that lamp
            if (!taperShown()) return;
            taperPlace();
            const i = nearWick();
            if (i < 0) return;
            select('lamp' + i);
            drag = { id: 'lamp' + i, via: 'wick', pid: e.pointerId, x: e.clientX, y: e.clientY, moved: false, was: '', dx: 0, dy: 0 };
            // (captured like every other press: let go over the panel, the lift still comes here, or the taper stayed 'moving' and lit nothing)
            try { c.setPointerCapture(e.pointerId); } catch (err) {}
            return;
          }
          e.preventDefault();
          const was = sel;
          select(p.id);
          let dx = 0, dy = 0;
          const ray = rayOf(e);
          if (p.id === 'candle') { const hit = atZ(ray, CANDLE_Z); if (hit) dx = hit[0] - A.candle.x; }
          else if (p.id.indexOf('lamp') === 0) { const hit = atZ(ray, LAMP_Z); if (hit) dx = hit[0] - A.lamps[+p.id[4]].x; }
          else if (p.via === 'shadow') { const hit = atZ(ray, 0); if (hit) { const lx = A.lamps[p.lamp].x, m = mOf(Z[p.id]); dx = lx + (hit[0] - lx) / m - A[p.id].x; dy = FLAME_Y + (hit[1] - FLAME_Y) / m - (p.id === 'moon' ? A.moon.y : 0); } }
          else { const hit = atZ(ray, Z[p.id]); if (hit) { dx = hit[0] - A[p.id].x; dy = hit[1] - (p.id === 'moon' ? A.moon.y : 0); } }
          if (p.id !== 'moon') dy = 0;
          drag = { id: p.id, via: p.via, lamp: p.lamp, pid: e.pointerId, x: e.clientX, y: e.clientY, moved: false, was, dx, dy };
          // a shadow may lie over a burning wick (the tower's crown under its own lamp): a press that does not move is for the flame
          if (p.via === 'shadow' && taperShown()) { taperPlace(); const i = nearWick(); if (i >= 0 && S.lamps[i].lit) drag.wick = i; }
          try { c.setPointerCapture(e.pointerId); } catch (err) {}
          c.style.cursor = 'grabbing';
        });
        c.addEventListener('pointermove', (e) => {
          if (!W) return;
          taperAt(e);
          if (drag && drag.pid === e.pointerId && e.pointerType === 'mouse' && !e.buttons) { end(e); return; }   // the button came up where we never heard it
          if (drag && drag.pid === e.pointerId) {
            if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true;
            if (drag.moved && drag.via !== 'wick' && isPlayable()) dragTo(e, drag);
            return;
          }
          if (cine && cine.active) return;
          const p = e.pointerType === 'mouse' && !isDone() ? pickAt(e) : null;   // (the won room is to be looked at: nothing to grab)
          const id = p ? p.id : null;
          if (id !== view.hover) { view.hover = id; linenDirty = true; }
          c.style.cursor = id ? 'grab' : '';
        });
        const end = (e) => {
          if (e.pointerType !== 'mouse') TP.want = false;        // on glass the flame burns only under her finger
          if (!drag || drag.pid !== e.pointerId) return;
          const d = drag; drag = null;
          c.style.cursor = view.hover ? 'grab' : '';
          if (d.moved) { if (d.id in FIG_NAME && d.via !== 'wick') snd('brass_figure_set', { volume: 0.3, rate: 1.18 }); return; }
          if (e.type !== 'pointerup' || d.byTaper) return;   // (a cancel, a lost capture or a lift we never heard is not a press)
          // a quick press on a burning lamp pinches it out (but not in the breath after the taper lit it: that press was on its way)
          if (d.id === 'candle') { if (S.candle.lit || d.was === 'candle') lightCandle(); return; }   // a tap on its flame pinches it; a second tap on the cold wick lights it
          if (d.id.indexOf('lamp') !== 0) { if (d.wick >= 0 && S.lamps[d.wick].lit) pinch(d.wick); return; }
          const i = +d.id[4];
          if (S.lamps[i].lit) pinch(i);
          else if (d.was === d.id) light(i, true);               // the old way stays: a second tap on a cold lamp lights it
        };
        c.addEventListener('pointerup', end);
        c.addEventListener('pointercancel', end);
        c.addEventListener('lostpointercapture', (e) => { if (drag && drag.pid === e.pointerId) end(e); });
        c.addEventListener('pointerleave', () => { TP.want = false; if (view.hover) { view.hover = null; linenDirty = true; } });
      }
      function onKey(e) {
        if (modal.style.display === 'none' || (cine && cine.active) || (el.howto && !el.howto.hidden)) return;
        if (e.target !== el.stage) return;
        const k = e.key;
        if (/^[1-7]$/.test(k)) { e.preventDefault(); select(ITEMS[+k - 1].id); return; }
        if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); moveBy(sel, k === 'ArrowLeft' ? -1 : 1); }
        else if (k === 'ArrowUp' || k === 'ArrowDown') {
          e.preventDefault();
          if (sel === 'moon') setLevel(S.moon.lv + (k === 'ArrowUp' ? 1 : -1));
          else { const list = ITEMS.filter((o) => usable(o.id)), i = list.findIndex((o) => o.id === sel); select(list[(i + (k === 'ArrowUp' ? list.length - 1 : 1)) % list.length].id); }
        } else if (k === 'Enter' || k === ' ') { e.preventDefault(); act(); }
      }

      // ---- The films ----
      function openingShots() {
        return [
          { from: { p: [0, 2.3, 7.8], l: [0, 2.0, 0] }, to: { p: [0, 2.0, 5.4], l: [0, 1.7, -0.5] }, dur: 5.5, kicker: 'STATION 25', title: 'THE SHADOW THEATRE', line: 'Behind the heavy curtain lies a small theatre of light and shade.' },
          // along the front of the stage, over the fallen tower, the stranger and the moon, up to the three cold lamps on the rail
          { from: { p: [-2.3, 1.5, 1.5], l: [-1.0, 0.72, -0.6] }, to: { p: [1.3, 1.6, 1.5], l: [1.05, 1.3, -1.4] }, dur: 5.5, line: 'The raiders fled through here. They left the brass figures lying on the boards, and the lamps cold.' },
          { from: { p: [-1.45, 1.6, -0.05], l: [-3.35, 1.55, 1.55] }, to: { p: [-1.75, 1.62, 0.25], l: [-3.35, 1.58, 1.55] }, dur: 5.5, line: 'Aurelia stops by the first bench and looks at the stage for a long time. She has sat in this hall before.' }
        ];
      }
      // on a narrow screen (a phone held upright) every shot steps back along its own line of sight, so what it shows on a Mac
      // stays in the frame and above the subtitle; never further back than the last benches of the house
      function fitShots(shots) {
        const asp = (W && W.camera.aspect) || 1.6;
        if (asp >= 1.2) return shots;
        const f = clamp(Math.pow(1.25 / asp, 0.7), 1, 1.6);
        const back = (v) => { const p = v.l.map((l, i) => l + (v.p[i] - l) * f); p[2] = Math.min(p[2], Math.max(v.p[2], 8.2)); return { p, l: v.l.slice() }; };
        return shots.map((s) => Object.assign({}, s, { from: back(s.from), to: back(s.to) }));
      }
      function closingShots() {
        return [
          { from: { p: [1.0, 1.35, 2.7], l: [0, 0.78, 0.4] }, to: { p: [0.55, 1.15, 2.05], l: [0, 0.76, 0.4] }, dur: 5, kicker: 'ALWAYS', title: 'THE VOW IS SPOKEN', line: 'In the hood of the prompter’s box, the bronze disc turns once, all the way round, and the hood lifts.' },
          { from: { p: [0.25, 1.45, 1.6], l: [0, 0.7, 0.36] }, to: { p: [0.1, 1.32, 1.3], l: [0, 0.74, 0.36] }, dur: 5, line: 'Inside, on a fold of old linen, lies Fragment VI. In it there is a fountain, with snow on its rim.' },
          // (the disc passes into Aurelia's hands while the camera is on the linen, so the last shot finds it there)
          { from: { p: [0, 2.1, 7.2], l: [0, 1.9, 0] }, to: { p: [0, 1.95, 5.9], l: [0, 1.88, 0] }, dur: 4.6, disc: true, line: 'Across the linen the six letters burn together.' },
          { from: { p: [-1.45, 1.64, 1.0], l: [-3.2, 1.52, 1.42] }, to: { p: [-1.75, 1.6, 1.1], l: [-3.2, 1.52, 1.42] }, dur: 5.2, line: 'In the house, Aurelia holds the disc in both hands and does not let go of it.' }
        ];
      }

      // ---- The win ----
      let justWon = false, justSet = false, rewardTimer = 0;
      const FRAG = { id: 'mirror_fragment_6', name: 'Fragment VI of the Mirror · The Shadow Theatre', category: 'Mirror Fragment', image: 'assets/items/item_mirror_fragment_6.png',
        origin: 'The Shadow Theatre · Tower III · Station 25', summary: 'A shard of silvered glass with a fountain in it, and snow on its rim.',
        lore: 'It lay in the prompter’s box under a disc that only a vow could turn. Six of nine.' };
      const DISC = { id: 'twin_disc', name: 'The Twin Disc', category: 'Relic', image: 'assets/items/item_twin_disc.png',
        origin: 'The Shadow Theatre · Tower III · Station 25', summary: 'A disc of bronze with twenty-four spokes and three small openings. On its back: “A. · Autumn 1970”.',
        lore: 'Hermes engraved the first disc for Aurelia. She cast this one in bronze, its twin, and pierced it where the lamps of the theatre burn.' };
      const reward = window.EclipseReward ? window.EclipseReward.create({
        modal, label: 'Your reward for the Shadow Theatre', className: 'shadow-reward',
        back: () => el.done, onRelic: () => { justWon = false; },
        cue: () => { if (!cue('shimmer', { deg: 25 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime(); },
        onWire: () => leaveForWire()
      }) : null;
      function completeStation() {
        set(KEYS.done, 'true');
        if (window.EclipseNotebook && window.EclipseNotebook.clue) window.EclipseNotebook.clue('shadow');   // the card backstage
        busy = true;
        view.winT = performance.now();
        view.user = 'front';
        cue('stone', { dur: 1.4 });
        setTimeout(() => { if (!cue('win') && sfx && sfx.playCelestialChime) sfx.playCelestialChime(); }, 600);
        feedback('ALWAYS! The six letters burn, and the disc in the prompter’s box turns.', 'ok', el.wordFeedback);
        react('wonder');
        aureliaDoes('offer');
        if (W && W.fx) setTimeout(() => { if (W && modal.style.display !== 'none') W.fx.triumph({ x: 0, y: STAGE_Y + 0.35, z: 0.42 }, 0.6); }, reduced() ? 0 : 3200);
        if (window.EclipseGlyphCard && typeof window.EclipseGlyphCard.grant === 'function') { try { window.EclipseGlyphCard.grant('L', 's25'); } catch (e) {} }
        applyVictory();
        say('The disc turned! Fragment VI was inside. And the disc is the twin of mine.');
        render();
        if (typeof window.updatePathTabsUI === 'function') window.updatePathTabsUI();
        justWon = true;
        if (modal.style.display !== 'none') {
          justSet = true;
          const after = () => { busy = false; view.winT = 0; handDisc(true); render(); if (el.done) el.done.focus({ preventScroll: true }); clearTimeout(rewardTimer); rewardTimer = setTimeout(rewardOrBonus, 700); };
          if (W && cine && !reduced()) {
            const shots = fitShots(closingShots());
            view.endTimers.push(setTimeout(() => { if (modal.style.display !== 'none') cine.start(shots, after); }, 400));
          } else setTimeout(after, 1200);
        } else showMirror();
      }
      function rewardMap() {
        const panel = (x, sc) => {
          const my = sc.at === 'crown' ? 24 : sc.at === 'windows' ? 46 : 70;
          return '<g transform="translate(' + x + ' 0)">'
            + '<rect x="0" y="4" width="50" height="84" rx="4" fill="#2a1a0c" stroke="#a8875a" stroke-width="0.8"/>'
            + '<path d="M15 84 V36 H17 V30 H22 V36 H27 V30 H32 V36 H35 V84 Z" fill="#0c0604"/>'
            + '<circle cx="25" cy="' + my + '" r="11" fill="rgba(40,50,80,0.55)"/>'
            + '<text x="25" y="' + (my + 3.5) + '" text-anchor="middle" font-size="9" font-family="Cinzel, serif" fill="#ffe7a8" letter-spacing="2">' + sc.letters + '</text>'
            + '<text x="25" y="100" text-anchor="middle" font-size="6.5" font-family="Cinzel, serif" fill="currentColor" opacity="0.72">SCENE ' + sc.roman + '</text></g>';
        };
        return '<svg class="shadow-rw-scenes" viewBox="0 0 170 124" style="width:100%;max-width:340px;display:block;margin:0 auto" role="img" aria-label="The three scenes of the play: A L above the tower, W A in its windows, Y S in its door. Together: ALWAYS.">'
          + SCENES.map((sc, i) => panel(6 + i * 56, sc)).join('')
          + '<text x="85" y="119" text-anchor="middle" font-size="10" font-family="Cinzel, serif" font-weight="700" fill="currentColor" letter-spacing="4">ALWAYS</text></svg>';
      }
      // after the win: the bonus game of the QR on the page “The Shadow Theatre” (a card in the window; the reward waits behind it)
      function rewardOrBonus() {
        const go = () => {
          if (modal.style.display === 'none') return;
          const api = window.EclipseS25Chase;
          if (!api || api.isDone()) { showReward(); return; }
          api.showBridge({ modal, onSkip: showReward, onDone: showReward });
        };
        if (window.EclipseS25Chase) { go(); return; }
        const sc = document.createElement('script');
        sc.src = './hub/js/stations/s25-backstage-chase.js';
        sc.onload = go; sc.onerror = showReward;
        (document.body || document.head).appendChild(sc);
      }
      function showReward() {
        clearTimeout(rewardTimer);
        if (!reward || !isDone() || modal.style.display === 'none') return;
        const num = (k) => parseInt(get(k) || '0', 10) || 0;
        const rings = num('order_hint_s25-set_fails'), bells = num('order_hint_s25-play_fails'), words = num('order_hint_s25-word_fails');
        const notes = setHints.level() + playHints.level() + tabHints.level() + wordHints.level();
        reward.show({
          kicker: 'Station 25 · The Shadow Theatre', title: 'The Vow Is Spoken',
          sub: 'Silvia set the stage as the engraving drew it, played “The Vow” scene by scene until the shadows of the tower and the crescent aligned, gave Aurelia back three memories in shadow, and said the word the play gave.',
          mapLabel: 'The play, scene by scene', map: rewardMap(),
          stats: [[rings + bells, 'bell rung too soon', 'bells rung too soon'], [words, 'word the linen did not take', 'words the linen did not take'], [notes, 'note from Aurelia', 'notes from Aurelia']],
          flawless: rings + bells + words === 0 && notes === 0 ? '✦ The stage set and the play played without a single bell ✦' : '',
          glyph: 'L',
          relics: [
            { id: 'mirror_fragment_6', img: './assets/items/item_mirror_fragment_6.png', name: 'Fragment VI', desc: 'Six ninths of the mirror of Tower III', isNew: justWon },
            { id: 'twin_disc', img: './assets/items/item_twin_disc.png', name: 'The Twin Disc', desc: 'Bronze, twenty-four spokes, three small openings', isNew: justWon }
          ].concat(get('order_s25_chase_completed') === 'true' ? [{ id: 'runaway_half_mask', img: './assets/items/item_runaway_half_mask.svg', name: 'The Runaway’s Brass Half-Mask', desc: 'Bonus relic · won in The Backstage Chase', isNew: justWon }] : []),
          blocks: [
            { label: 'In the prompter’s box', lines: ['On a fold of old linen, a piece of mirror with a fountain in it, and snow on its rim.', 'Nothing in this tower looks like it.'] },
            { label: 'On the back of the disc, scratched small', lines: ['“A. · Autumn 1970”', 'The twin of the disc Hermes engraved for her. Her second letter is waiting, sealed, in the Chronicles.'] },
            { label: 'Backstage, sealed ⊖ in soot', lines: ['A card on the prompter’s stool, still warm from a hand: “The key plays every part tonight.”', 'The stranger’s shadow had turned to look at the benches. Nobody stood behind the linen.'] }
          ].concat(specsScene() >= 0 ? [{ label: 'The satchel lent', lines: ['The Servant’s spectacles, still in the satchel: for Scene ' + SCENES[specsScene()].roman + ' the cracked lens showed Hermes the twin of the crescent’s shadow.'] }] : []),
          next: 'Next · Hermes on the Field Wire', stay: 'Stay in the theatre'
        });
      }
      function leaveForWire() {
        justSet = false;
        closeShadowModal();
        const go = () => {
          if (typeof window.switchMapPath === 'function') window.switchMapPath('stage', true);
          else if (window.StageMirror && typeof window.StageMirror.refresh === 'function') window.StageMirror.refresh();
          const wireTab = document.querySelector('[data-view="view-field-wire"]');
          if (wireTab) wireTab.click();
          if (typeof window.showDesertToast === 'function') window.showDesertToast('✦ Fragment VI is in the mirror of Tower III ✦ Hermes is waiting for you on the Field Wire.');
        };
        if (justWon && typeof window.openItemAcquiredModal === 'function') {
          justWon = false;
          setTimeout(() => window.openItemAcquiredModal(FRAG, () => setTimeout(() => window.openItemAcquiredModal(DISC, go), 200)), 260);
        } else go();
      }
      const NS = 'http://www.w3.org/2000/svg';
      const mkSvg = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); Object.keys(attrs).forEach((k) => n.setAttribute(k, attrs[k])); if (parent) parent.appendChild(n); return n; };
      function drawFragment() {
        const D = window.STAGE_MIRROR;
        if (!el.fragment || !D || el.fragment.childNodes.length) return;
        const pts = D.shards[5].points;
        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
        const x0 = Math.min(...xs), y0 = Math.min(...ys), s = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0);
        el.fragment.setAttribute('viewBox', (x0 - 6) + ' ' + (y0 - 6) + ' ' + (s + 12) + ' ' + (s + 12));
        const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ') + ' Z';
        const defs = mkSvg('defs', {}, el.fragment);
        mkSvg('path', { d }, mkSvg('clipPath', { id: 'shadow-frag-clip' }, defs));
        const grad = mkSvg('linearGradient', { id: 'shadow-frag-glass', x1: '0', y1: '0', x2: '1', y2: '1' }, defs);
        mkSvg('stop', { offset: '0', 'stop-color': '#24304a' }, grad);
        mkSvg('stop', { offset: '0.6', 'stop-color': '#2a1d38' }, grad);
        mkSvg('stop', { offset: '1', 'stop-color': '#100a1c' }, grad);
        mkSvg('path', { d, fill: 'url(#shadow-frag-glass)' }, el.fragment);
        // the fountain, drawn small inside the shard
        const cx = x0 + s * 0.48, cy = y0 + s * 0.62, k = s / 200;
        const g = mkSvg('g', { 'clip-path': 'url(#shadow-frag-clip)', fill: 'none', stroke: '#f6e3b0', 'stroke-width': 3, 'stroke-linecap': 'round' }, el.fragment);
        mkSvg('ellipse', { cx, cy: cy + 30 * k, rx: 62 * k, ry: 14 * k }, g);
        mkSvg('path', { d: 'M' + (cx - 6 * k) + ' ' + (cy + 28 * k) + ' V' + (cy - 20 * k) + ' M' + (cx + 6 * k) + ' ' + (cy + 28 * k) + ' V' + (cy - 20 * k) }, g);
        mkSvg('ellipse', { cx, cy: cy - 20 * k, rx: 28 * k, ry: 7 * k }, g);
        mkSvg('path', { d: 'M' + cx + ' ' + (cy - 40 * k) + ' q' + (-30 * k) + ' ' + (-8 * k) + ' ' + (-38 * k) + ' ' + (20 * k) + ' M' + cx + ' ' + (cy - 40 * k) + ' q' + (30 * k) + ' ' + (-8 * k) + ' ' + (38 * k) + ' ' + (20 * k), 'stroke-width': 2 }, g);
        mkSvg('path', { d: 'M' + (cx - 62 * k) + ' ' + (cy + 28 * k) + ' a' + (62 * k) + ' ' + (10 * k) + ' 0 0 1 ' + (124 * k) + ' 0', stroke: '#ffffff', 'stroke-width': 5 }, g);
        mkSvg('path', { d, fill: 'none', stroke: '#f7dc8c', 'stroke-width': 3 }, el.fragment);
      }
      function applyVictory() {
        if (el.victoryText) el.victoryText.textContent = 'The stage set, the three scenes played, three memories given back, and the word said: ALWAYS. The disc turned, and Fragment VI was hers.';
        drawFragment();
        if (window.EclipseAureliaLetters && typeof window.EclipseAureliaLetters.render === 'function') { try { window.EclipseAureliaLetters.render(); } catch (e) {} }
      }

      // ---- (11-12, clear game: clear-ui.js) what to do now: one line in the panel and in Notes, and a coach mark on the real
      //      thing to touch while that is what she has to do (or after a while with nothing done) ----
      const GOAL = 'Set the little stage, play its three scenes, give Aurelia her memories, and say the word.';
      const fallen = () => ['moon', 'tower', 'mask'].filter((f) => !S[f].up);
      function nowLine() {
        if (isDone()) return 'Done! The vow is spoken.';
        if (!isSet()) {
          if (!S.lamps.some((l) => l.lit)) return 'Light a lamp: hold your flame on its wick.';
          if (fallen().length) return 'Stand the fallen figures up: tap each one.';
          if (!bellCalm()) return 'The bell still trembles. Check your page, then ring again.';
          return strikes() ? 'Check your page well: one more wrong ring puts the flames out.' : 'Set lamps and figures as your page “The Shadow Theatre” draws them. Then ring 🔔.';
        }
        if (view.lock) return 'Read the two letters on the linen, now!';
        if (view.replay) return 'The stagehands set the scene again. Watch the linen.';
        const k = scenesDone();
        if (k < 3) return 'Scene ' + SCENES[k].roman + ': set the stage as the book’s four lines say. ' + (strikes() ? 'One more wrong ring puts the flames out.' : 'Then ring 🔔.');
        if (!wordOpen()) {
          if (view.tabWon) return 'Her memory turns to gold!';
          const i = tabsDone();
          if (i === 2 && !S.candle.lit) return 'Light Aurelia’s candle 🕯, then lay the shadows on her drawing.';
          return 'Memory ' + ROMAN[i] + ' of III: lay the shadows on her pale drawing.';
        }
        const left = WORD_TRIES - wordMisses();
        return left < WORD_TRIES ? 'Type the six letters as one word. ' + (left === 1 ? 'One try left' : 'Two tries left') + ' before the linen goes dark.' : 'Type the six letters as one word, then ✦ Speak the word. You have three tries.';
      }
      function guideHints() {
        if (isDone()) return [];
        if (!isSet()) return SET_HINT_TEXTS.slice(0, setHints.level());
        if (scenesDone() < 3) return PLAY_HINT_TEXTS.slice(0, playHints.level());
        if (!wordOpen()) return TAB_HINT_TEXTS.slice(0, tabHints.level());
        return WORD_HINT_TEXTS.slice(0, wordHints.level());
      }
      // where a point of the theatre is on the page (viewport pixels)
      const vp = (x, y, z) => {
        if (!W || !el.stage) return null;
        const b = el.stage.getBoundingClientRect(), p = proj(x, y, z, { width: b.width, height: b.height });
        return p.ok ? { x: b.left + p.x, y: b.top + p.y } : null;
      };
      const wickRect = (i) => { const p = vp(A.lamps[i].x, FLAME_Y, hallNow() ? 0 : LAMP_Z); return p && { x: p.x, y: p.y, w: 46, h: 46 }; };
      const figRect = (f) => {
        if (!W) return null;
        let v;
        if (A[f].up < 0.5) { const q = W.figs[f].mesh.getWorldPosition(new W.T.Vector3()); v = [q.x, q.y, q.z]; }
        else v = f === 'moon' ? [A.moon.x, A.moon.y, Z.moon] : [A[f].x, 1.3, Z[f]];
        const p = vp(v[0], v[1], v[2]);
        return p && { x: p.x, y: p.y, w: 72, h: 60 };
      };
      // the two letters burning on the linen
      const lettersRect = () => {
        if (!view.lock) return null;
        const sp = letterSpots(SCENES[view.lock.k]), a = vp(sp[0][0], sp[0][1], 0), b = vp(sp[1][0], sp[1][1], 0);
        if (!a || !b) return null;
        const d = Math.abs(b.x - a.x);
        return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: d * 2 + 30, h: d * 1.4 + 30 };
      };
      const linenRect = () => {
        const a = vp(SCR.x0, SCR.y1, 0), b = vp(SCR.x1, SCR.y0, 0);
        return a && b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: Math.abs(b.x - a.x) * 0.92, h: Math.abs(b.y - a.y) * 0.9 } : null;
      };
      const shownBtn = (b) => !!b && !b.hidden && b.getClientRects().length > 0;
      // (12-12, phone) a coach mark on a thing in the panel: only while that thing is in sight (else the mark sat at the foot of
      // the screen over the wrong buttons), and above it on a narrow screen (beside it, it was pushed back over the button itself;
      // the candle's Light it always: beside it the words covered the ◀ ▶ pad)
      const PANEL_SIDE = () => (window.innerWidth < 700 ? 'top' : 'left');
      const inSight = (b) => () => {
        if (!shownBtn(b)) return null;
        const r = b.getBoundingClientRect(), pn = b.closest('.chasm3d-panel'), pr = pn ? pn.getBoundingClientRect() : null;
        const top = Math.max(0, pr ? pr.top : 0), bottom = Math.min(window.innerHeight, pr ? pr.bottom : window.innerHeight);
        return r.width > 0 && r.top >= top - 2 && r.bottom <= bottom + 2 ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height } : null;
      };
      // (15-12, phone) the words of a coach mark never lie on the Wire over the scene, on the numbers of the rail and the boards, or
      //      on Hermes's line in the panel: they go to the other side; failing that, the ring takes in what lay under them (the
      //      marks of the boards under the linen) and the words go past it. Each place is tried as clear-ui.js would lay it.
      const tipSizes = new Map();
      function tipSize(text) {
        if (tipSizes.has(text)) return tipSizes.get(text);
        const win = modal.querySelector('.chasm3d-window');
        if (!win) return null;
        const t = document.createElement('span');
        t.className = 'cu-tip'; t.style.cssText = 'visibility:hidden;left:0;top:0;animation:none'; t.textContent = text;
        win.appendChild(t);
        const s = { w: t.offsetWidth, h: t.offsetHeight };
        t.remove();
        if (s.w) tipSizes.set(text, s);
        return s.w ? s : null;
      }
      function coachRect(target) {
        const t = typeof target === 'function' ? target() : target;
        if (t && t.getBoundingClientRect) { const b = t.getBoundingClientRect(); return b.width ? { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height } : null; }
        return t && t.x != null ? { x: t.x, y: t.y, w: t.w || (t.r || 30) * 2, h: t.h || (t.r || 30) * 2 } : null;
      }
      function tipBox(r, side, ts, wb) {
        const w = r.w + 16, h = r.h + 16, gap = 16;
        if (side === 'top' && r.y - h / 2 - ts.h - gap < wb.top + 6) side = 'bottom';
        if (side === 'left' && r.x - w / 2 - ts.w - gap < wb.left + 6) side = 'right';
        let x, y;
        if (side === 'top') { x = r.x - ts.w / 2; y = r.y - h / 2 - ts.h - gap; }
        else if (side === 'bottom') { x = r.x - ts.w / 2; y = r.y + h / 2 + gap; }
        else if (side === 'left') { x = r.x - w / 2 - ts.w - gap; y = r.y - ts.h / 2; }
        else { x = r.x + w / 2 + gap; y = r.y - ts.h / 2; }
        x = Math.max(wb.left + 6, Math.min(wb.right - ts.w - 6, x)); y = Math.max(wb.top + 6, Math.min(wb.bottom - ts.h - 6, y));
        return { left: x, top: y, right: x + ts.w, bottom: y + ts.h };
      }
      function coachObstacles() {
        const out = [];
        const add = (n, label) => {
          if (!n || !n.getClientRects().length) return;
          const cs = getComputedStyle(n);
          if (cs.visibility === 'hidden' || +cs.opacity < 0.3) return;
          const b = n.getBoundingClientRect();
          if (b.width) out.push({ left: b.left, right: b.right, top: b.top, bottom: b.bottom, label: !!label });
        };
        const f = el.stage && el.stage.querySelector(':scope > .cu-wire');
        const fb = f && f.getBoundingClientRect();
        if (fb && fb.width) out.push({ left: fb.left, right: fb.right, top: fb.top, bottom: Math.max(fb.bottom, fb.top + 80) + 8 });   // room for a line of three rows
        if (el.marks && el.marks.classList.contains('is-on')) Array.prototype.forEach.call(el.marks.querySelectorAll('.sm-hook, .sm-mark'), (n) => add(n, true));
        add(el.dispatch);
        return out;
      }
      const meets = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      let clearPick = null;
      function clearOf(c) {
        if (!c || window.innerWidth >= 700) return c;
        const r0 = coachRect(c.target), ts = tipSize(c.text), win = modal.querySelector('.chasm3d-window');
        if (!r0 || !ts || !win) return c;
        const wb = win.getBoundingClientRect(), obs = coachObstacles();
        const grown = (r, side, ext) => (side === 'bottom' ? { x: r.x, y: r.y + ext / 2, w: r.w, h: r.h + ext } : side === 'top' ? { x: r.x, y: r.y - ext / 2, w: r.w, h: r.h + ext } : r);
        const clean = (p) => { const b = tipBox(grown(r0, p.side, p.ext), p.side, ts, wb); return obs.every((o) => !meets(b, o)) ? b : null; };
        const want = c.side || 'top', other = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' }[want];
        let pick = clearPick && clearPick.id === c.id && clean(clearPick) ? clearPick : null;   // what was chosen stays while it is still clear
        if (!pick) {
          for (const side of [want, other]) { if (clean({ side, ext: 0 })) { pick = { id: c.id, side, ext: 0 }; break; } }
        }
        if (!pick) {
          for (const side of [want, other].filter((s) => s === 'top' || s === 'bottom')) {
            let ext = 0;
            for (let k = 0; k < 4 && !pick; k++) {
              const b = tipBox(grown(r0, side, ext), side, ts, wb), hit = obs.filter((o) => meets(b, o));
              if (!hit.length) { pick = { id: c.id, side, ext }; break; }
              if (hit.some((o) => !o.label)) break;   // only the numbers of the scene are taken into the ring, never the Wire or the panel
              const edge = side === 'bottom' ? Math.max.apply(null, hit.map((o) => o.bottom)) - (r0.y + r0.h / 2) : (r0.y - r0.h / 2) - Math.min.apply(null, hit.map((o) => o.top));
              if (!(edge > ext)) break;
              ext = edge + 2;
            }
            if (pick) break;
          }
        }
        if (!pick) return c;
        clearPick = pick;
        if (pick.side === want && !pick.ext) return c;
        const raw = c.target, ext = pick.ext, side = pick.side;
        return Object.assign({}, c, { id: c.id + '@' + side + (ext ? '+' : ''), side, target: ext ? () => { const r = coachRect(raw); return r && grown(r, side, ext); } : raw });
      }
      let guideKey = '', partKey = '', idleSince = performance.now(), stepMoves = 0;
      function guideTick() {
        const CU = window.ClearUI;
        if (!CU || !CU.on(modal) || modal.style.display === 'none') return;
        const part = isDone() ? 'done' : !isSet() ? 'set' : scenesDone() < 3 ? 'play' + scenesDone() : !wordOpen() ? 'tab' + tabsDone() : 'word';
        if (part !== partKey) { partKey = part; stepMoves = 0; idleSince = performance.now(); }
        const line = nowLine(), hints = guideHints(), key = line + '|' + hints.length;
        if (key !== guideKey) {
          guideKey = key;
          if (el.dispatch) el.dispatch.textContent = line;
          CU.notes(modal, { goal: GOAL, now: line, hints });
        }
        const long = performance.now() - idleSince > 12000;
        let c = null;
        if (isDone() || (cine && cine.active) || view.winT || drag || GH.t0) c = null;
        else if (!isSet()) {
          const down = fallen(), pill = el.setCard && el.setCard.querySelector('.journal-ref-pill');
          if (busy) c = null;
          else if (!S.lamps.some((l) => l.lit)) { if (W) c = { id: 'wick', text: 'Hold your flame on this wick', side: 'bottom', target: () => wickRect(0) }; }
          else if (down.length && W) c = { id: 'stand-' + down[0], text: 'Tap it to stand it up', side: 'top', target: () => figRect(down[0]) };
          else if (long && S.lamps.every((l) => l.lit) && bellCalm() && shownBtn(el.check) && !el.check.disabled) c = { id: 'ring', text: 'Ring when it matches your page', side: PANEL_SIDE(), target: inSight(el.check) };
          else if (long && shownBtn(pill)) c = { id: 'page', text: 'Your page draws the stage', side: PANEL_SIDE(), target: inSight(pill) };
        } else if (view.lock) c = { id: 'letters' + view.lock.k, text: 'Read these two letters!', side: 'top', target: lettersRect };
        else if (view.replay || busy) c = null;
        else if (scenesDone() < 3) {
          if (stepMoves === 0 && shownBtn(el.book)) c = { id: 'book', text: 'Set the stage as these lines say', side: PANEL_SIDE(), target: inSight(el.book) };
          else if (long && bellCalm() && shownBtn(el.prompt) && !el.prompt.disabled) c = { id: 'prompt', text: 'Ring when the scene is set', side: PANEL_SIDE(), target: inSight(el.prompt) };
        } else if (!wordOpen()) {
          const chip = el.chips && el.chips.querySelector('[data-id="candle"]');
          if (tabsDone() === 2 && !S.candle.lit && candleOn()) c = sel === 'candle' && shownBtn(el.act) ? { id: 'candle-act', text: 'Light Aurelia’s candle', side: 'top', target: inSight(el.act) } : { id: 'candle', text: 'Choose Aurelia’s candle', side: PANEL_SIDE(), target: inSight(chip) };
          else if ((stepMoves === 0 || long) && W) c = { id: 'memory' + tabsDone(), text: 'Lay the shadows on this pale drawing', side: 'bottom', target: linenRect };
        } else {
          const typed = !!(el.input && el.input.value.trim());
          if (!typed) c = { id: 'type', text: 'Type the six letters here', side: PANEL_SIDE(), target: inSight(el.input) };
          else if (long) c = { id: 'speak', text: 'Then speak the word', side: PANEL_SIDE(), target: inSight(el.speak) };
        }
        if (c) CU.coach(modal, clearOf(c)); else if (CU.coachId(modal)) CU.uncoach(modal);
      }
      ['pointerdown', 'keydown'].forEach((ev) => modal.addEventListener(ev, () => { idleSince = performance.now(); }, { passive: true }));
      setInterval(guideTick, 250);

      // ---- Open / close ----
      const pause = () => (window.EclipseStagePause ? window.EclipseStagePause.remaining(NODE) : 0);
      const sealFace = () => (window.EclipseSheetSeals ? window.EclipseSheetSeals.missing(NODE) : '');
      const stageBefore = () => (window.EclipseStagePause && window.EclipseStagePause.before ? window.EclipseStagePause.before(NODE) : null);
      function canOpen() {
        if (isDone()) return true;
        if (typeof window.isAdminTester === 'function' && window.isAdminTester()) return true;
        return get(PREV) === 'true' && !stageBefore() && !pause() && !sealFace();
      }
      const howtoPages = () => (el.howto ? el.howto.querySelectorAll('.chasm3d-howto-page').length : 4);
      // (12-12) the cost of a failure, told where the rules are told: the last page of How to play and the room's laws
      (function tellTheCost() {
        const last = el.howto && el.howto.querySelector('.chasm3d-howto-page[data-page="2"]');
        if (last && !last.querySelector('.shadow-howto-cost')) {
          const p = document.createElement('p'); p.className = 'shadow-howto-cost';
          p.textContent = 'Careful: a wrong ring warns you once; the next puts the flames out. The word has three tries.';
          last.appendChild(p);
        }
        const laws = modal.querySelector('.chasm3d-laws .laby-rules');
        if (laws && !laws.querySelector('.shadow-law-cost')) {
          const li = document.createElement('li'); li.className = 'shadow-law-cost';
          li.textContent = 'Ring wrong twice in the same scene and a draught puts every flame out: that scene is set again. Three wrong words darken the linen, and her last memory must be drawn again.';
          laws.appendChild(li);
        }
      })();
      function showHowto(page) {
        if (!el.howto) return;
        howtoPage = page || 0;
        el.howto.hidden = false;
        el.howto.querySelectorAll('.chasm3d-howto-page').forEach((p) => { p.hidden = Number(p.getAttribute('data-page')) !== howtoPage; });
        const count = $('shadow3d-howto-count'); if (count) count.textContent = (howtoPage + 1) + ' of ' + howtoPages();
        const dots = $('shadow3d-howto-dots'); if (dots) dots.querySelectorAll('i').forEach((d, n) => d.classList.toggle('is-on', n === howtoPage));
        const next = $('btn-shadow-howto-next'); if (next) { next.textContent = howtoPage === howtoPages() - 1 ? 'Begin' : 'Next →'; next.focus({ preventScroll: true }); }
      }
      const focusTarget = () => (isDone() ? el.done : wordOpen() ? el.input : (W ? el.stage : el.chips && el.chips.children[0]));
      function hideHowto() {
        if (el.howto) el.howto.hidden = true;
        set(HOWTO_KEY, 'seen');
        const target = focusTarget();
        if (target && modal.style.display !== 'none') target.focus({ preventScroll: true });
      }
      if (el.help) el.help.addEventListener('click', () => showHowto(0));
      const hb = $('btn-shadow-howto-back'), hn = $('btn-shadow-howto-next'), hs = $('btn-shadow-howto-skip');
      if (hb) hb.addEventListener('click', () => { if (howtoPage === 0) hideHowto(); else showHowto(howtoPage - 1); });
      if (hn) hn.addEventListener('click', () => { if (howtoPage >= howtoPages() - 1) hideHowto(); else showHowto(howtoPage + 1); });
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
        if (e.target.closest && e.target.closest('.chasm3d-reward')) return;
        const panel = el.dispatch && el.dispatch.closest('.chasm3d-panel');
        if (panel && panel.contains(e.target) && (panel.scrollHeight > panel.clientHeight + 1 || panel.parentElement.scrollHeight > panel.parentElement.clientHeight + 1)) return;
        if (el.howto && el.howto.contains(e.target)) return;
        e.preventDefault();
      }
      function openShadowModal() {
        if (!canOpen()) {
          const toast = typeof window.showDesertToast === 'function' ? window.showDesertToast : null;
          if (!toast) return;
          const wait = window.EclipseStagePause ? window.EclipseStagePause.opensIn(NODE) : '';
          if (get(PREV) !== 'true') toast('✦ THE DOOR IS SHUT ✦ The Shadow Theatre opens after the Fly Tower (Station 24).');
          else if (wait) toast('The candles of Tower III are still burning down. The Shadow Theatre opens in ' + wait + '.');
          else toast('The door of the Shadow Theatre opens with the seal printed on ' + (window.EclipseSheetSeals && window.EclipseSheetSeals.page ? window.EclipseSheetSeals.page(NODE) : 'the page “The Shadow Theatre”') + ': scan it with your camera.');
          return;
        }
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        buildChips();
        S = load();
        busy = false;
        view.lock = null; view.winT = 0; view.unrollT = 0; view.hover = null; view.user = 'front'; view.specT = 0; view.replay = null; view.tabWon = null; view.tabT = 0; view.gutter = 0; view.ghost = null;
        misses.set = misses.play = misses.word = 0;
        specs.asked = false; specs.moves = 0; clearTimeout(specs.timer);
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        snapAnim();
        modal.style.display = 'flex';
        modal.classList.remove('closing');
        lockHubScroll(true);
        modal.addEventListener('wheel', stopHubScroll, { passive: false });
        modal.addEventListener('touchmove', stopHubScroll, { passive: false });
        returnFocusTo = document.activeElement;
        linenInit();
        if (!W && el.canvas) W = buildWorld();
        if (W) { bindPointer(); buildMarks(); buildTaper(); }
        TP.want = false; TP.on = 0; TP.near = -1; TP.dwell = 0; TP.block = -1; TP.openT = performance.now(); TP.catchT = 0; drag = null;
        GH.plays = 0; GH.next = 0; ghostHide();
        if (W && !cine && el.stage && P.cinema) {
          cine = P.cinema(el.stage, {
            reduced,
            onShot: (i, sh) => { if (sh.line) subtitle(sh.line, sh.dur + 30); if (sh.disc) handDisc(true); if (i === 0) cue(isDone() ? 'reveal' : 'whoosh', { dur: 1.8 }); }
          });
        }
        if (el.stage) el.stage.classList.toggle('is-flat', !W);
        if (!W && el.stage && LN.c && !LN.c.parentNode) { LN.c.className = 'shadow-flat-linen'; el.stage.appendChild(LN.c); }
        if (W && 'ResizeObserver' in window && !el.stage.__shadowFit) { el.stage.__shadowFit = true; new ResizeObserver(fit).observe(el.stage); }
        fit();
        if (W) { W.cam.p = null; W.hermesSnap = true; handDisc(isDone()); }
        if (el.fade) el.fade.classList.remove('is-on');
        if (el.speaker && window.EclipseMirrorSpeaker) window.EclipseMirrorSpeaker.render(NODE, el.speaker);
        // (11-12, clear game) the greeting, for the part she is in, comes from the Wire (game-radio.js OPEN)
        const k = scenesDone();
        if (isDone()) applyVictory();
        else if (k >= 3 && !wordOpen()) startTableau('quiet');
        partKey = ''; idleSince = performance.now();
        render();
        drawLinen(performance.now() / 1000);
        const amb = window.EclipseAmbience;
        setTimeout(() => { if (amb && amb.intensity) amb.intensity(isDone() ? 0.6 : 0.35); }, 700);
        const finishOpen = () => {
          if (get(HOWTO_KEY) !== 'seen' && !isDone()) { showHowto(0); return; }
          const target = focusTarget();
          if (target) setTimeout(() => { if (modal.style.display !== 'none') target.focus({ preventScroll: true }); }, 60);
        };
        lastT = 0;
        cancelAnimationFrame(raf);
        if (W) raf = requestAnimationFrame(frame); else flatLinen();
        if (W && cine && !reduced() && !isDone() && !isSet() && get(CINE_INTRO) !== 'seen') {
          set(CINE_INTRO, 'seen');
          cine.start(fitShots(openingShots()), finishOpen);
        } else finishOpen();
      }
      function closeShadowModal() {
        if (modal.style.display === 'none') return;
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        if (cine && cine.active) cine.skip();
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        if (view.replay) endReplay();   // the stage she left, not the scene set again for her
        if (view.lock) { view.lock = null; }
        view.tabWon = null;
        busy = false; view.winT = 0;
        clearTimeout(specs.timer);
        TP.want = false; drag = null; ghostHide();
        if (TP.el) { TP.el.classList.remove('is-on'); TP.ring.classList.remove('is-on'); TP.puff.classList.remove('is-on'); el.canvas.classList.remove('is-taper'); }
        clearTimeout(rewardTimer);
        if (reward) reward.hide(true);
        if (el.fade) el.fade.classList.remove('is-on');
        modal.classList.add('closing');
        modal.removeEventListener('wheel', stopHubScroll);
        modal.removeEventListener('touchmove', stopHubScroll);
        cancelAnimationFrame(raf); cancelAnimationFrame(flatLinen.raf);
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
      window.openShadowTheatreModal = openShadowModal;
      window.closeShadowTheatreModal = closeShadowModal;
      window.STAGE_OPENERS = window.STAGE_OPENERS || {};
      window.STAGE_OPENERS[NODE] = openShadowModal;
      if (el.close) el.close.addEventListener('click', closeShadowModal);
      if (el.done) el.done.addEventListener('click', showReward);
      if (el.left) el.left.addEventListener('click', () => moveBy(sel, -1));
      if (el.right) el.right.addEventListener('click', () => moveBy(sel, 1));
      if (el.up) el.up.addEventListener('click', () => setLevel(S.moon.lv + 1));
      if (el.down) el.down.addEventListener('click', () => setLevel(S.moon.lv - 1));
      if (el.act) el.act.addEventListener('click', act);
      if (el.check) el.check.addEventListener('click', ringForLinen);
      if (el.prompt) el.prompt.addEventListener('click', ringPrompter);
      if (el.speak) el.speak.addEventListener('click', speakWord);
      if (el.input) el.input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); speakWord(); } });
      if (el.viewBtn) el.viewBtn.addEventListener('click', () => { view.user = view.user === 'back' ? 'front' : 'back'; cue('whoosh', { dur: 0.8, v: 0.04 }); render(); });
      if (el.stage) el.stage.addEventListener('keydown', onKey);
      modal.addEventListener('click', (e) => { if (e.target === modal) closeShadowModal(); });
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || modal.style.display === 'none') return;
        if (cine && cine.active) { e.stopImmediatePropagation(); e.preventDefault(); cine.skip(); return; }
        if (el.howto && !el.howto.hidden) { e.stopImmediatePropagation(); hideHowto(); return; }
        if (reward && reward.isOpen()) { if (reward.escape()) e.stopImmediatePropagation(); return; }
        closeShadowModal();
      }, true);

      // ---- The card of the room on the Quest Map ----
      window.STAGE_CARDS = window.STAGE_CARDS || {};
      window.STAGE_CARDS[NODE] = () => {
        const thumb = './assets/thumbnails/shadow_theatre_preview.webp';
        if (isDone()) {
          return {
            badge: 'STATION 25 // FRAGMENT VI', status: 'THE VOW IS SPOKEN ✓', statusClass: 'status-done-badge', phase: 'done',
            title: 'The Shadow Theatre', thumb,
            lore: 'Silvia staged the shadow play across the glowing linen until light and silhouette aligned, revealing a hidden keepsake from 1970.',
            rewardsTitle: 'REWARDS EARNED',
            rewards: [
              { icon: '🪞', label: 'Fragment VI', desc: 'Sixth piece of the mirror' },
              { icon: '◎', label: 'The Twin Disc', desc: 'Engraved “A. · Autumn 1970”' }
            ],
            btnText: 'Revisit the theatre ➔', action: openShadowModal, hideReturnBtn: true
          };
        }
        return {
          badge: 'STATION 25 // STAGE PATH', status: 'THE THEATRE IS OPEN ✦', statusClass: 'status-live-badge', phase: 'open',
          title: 'The Shadow Theatre', thumb,
          lore: 'A stretched linen screen, warm oil lamps, and small brass figures wait on a quiet miniature stage. Step into the playhouse and bring the shadow play to life.',
          rewards: [],
          btnText: '✦ ENTER THE THEATRE ➔', action: openShadowModal, hideReturnBtn: true
        };
      };

      // For the smoke tests and the probe: the stage, a way to drive every part without the mouse, and the scene
      window.__shadow = {
        state: () => ({ stage: JSON.parse(JSON.stringify(S)), set: isSet(), scenes: scenesDone(), tabs: tabsDone(), word: wordOpen(), done: isDone(), sel, busy, lock: view.lock ? view.lock.k : -1,
          replay: view.replay ? view.replay.k : -1, tabWon: view.tabWon ? view.tabWon.i : -1, ghost: !!view.ghost, bellCalm: bellCalm(), bellMisses: bellWait.misses, strikes: strikes(), wordMisses: wordMisses() }),
        select, moveBy, moveTo, level: setLevel, light, raise, act, ring: ringForLinen, prompt: ringPrompter, candle: lightCandle, replay: replayScene,
        // the tableaux: the one on the linen, whether the stage matches it, and Carles's solution of each
        tableau: () => { const tb = tabNow(); return tb ? { i: tabsDone(), title: tb.title, match: tableauMatch() } : null; },
        tableaux: () => TABLEAUX.map((t) => ({ lamps: t.lamps.slice(), candle: t.candle == null ? null : t.candle, tower: t.tower == null ? null : t.tower, mask: t.mask == null ? null : t.mask, moon: t.moon ? t.moon.slice() : null, title: t.title })),
        calmBell: () => { bellWait.until = 0; view.replayNext = 0; [el.check, el.prompt].forEach((b) => b && b.classList.remove('is-waiting')); render(); },
        candleOn,
        speak: (w) => { if (el.input) el.input.value = w; speakWord(); },
        scene: () => { const sc = currentScene(); return sc ? { roman: sc.roman, lines: lineState(sc), c: closeness(sc) } : null; },
        solution: () => SCENES.map((s) => ({ lamp: s.lamp, tower: s.tower, mask: s.mask, moon: s.moon.slice(), letters: s.letters })),
        view: (v) => { view.user = v === 'back' ? 'back' : 'front'; render(); },
        specs: () => ({ used: specsUsed(), scene: specsScene(), twin: specsGhost(), asked: specs.asked, asks: specs.asks, moves: specs.moves }),
        phase: () => view.phase, hover: () => view.hover,
        // the taper: where it burns, the wick it is held to, what it has lit and pinched, the ghost that teaches it
        taper: () => ({ on: +TP.on.toFixed(2), want: TP.want, touch: TP.touch, at: [+TP.x.toFixed(3), +TP.y.toFixed(3), +TP.z.toFixed(3)], hall: TP.hall, near: TP.near, dwell: +TP.dwell.toFixed(2),
          lit: TP.lit, snuffed: TP.snuffed, seen: get(GESTURE_KEY) === 'seen', ghost: !!GH.t0, ghostPlays: GH.plays, lean: +TP.lean.toFixed(1),
          light: W ? +W.taperLight.intensity.toFixed(2) : 0, floor: W ? W.taperShadows.filter((o) => o.m.visible && !o.wall).length : 0, wall: W ? W.taperShadows.filter((o) => o.m.visible && o.wall).length : 0,
          flame: !!(TP.el && TP.el.classList.contains('is-on')), ring: !!(TP.ring && TP.ring.classList.contains('is-on')) }),
        // where the wick of lamp i is on the page (client pixels), as the pointer must find it now
        wickOf: (i) => {
          if (!W) return null;
          TP.hall = hallNow();
          W.camera.updateMatrixWorld();
          const w = wickPoint(i), a = proj(w[0], w[1], w[2], stageSize()), r = el.stage.getBoundingClientRect();
          return [Math.round(r.left + a.x), Math.round(r.top + a.y)];
        },
        gfx: () => W,
        cine: () => !!(cine && cine.active), skipCine: () => { if (cine) cine.skip(); },
        showReward: () => showReward(), rewardOpen: () => !!(reward && reward.isOpen()),
        world: () => {
          if (!W) return { gl: false };
          const r2 = (v) => +v.toFixed(2);
          return { gl: true, phase: view.phase, post: !!(W.fx && W.fx.post), hermes: !!W.hermes, aurelia: !!W.aurelia, figures: Object.keys(W.figs).length, lamps: W.lamps.length,
            unroll: r2(A.unroll), lit: A.lamps.map((a) => r2(a.lit)), lid: r2(-W.hoodPivot.rotation.x), shard: !!(W.shard && W.shard.visible), c: r2(A.c), k: A.k };
        },
        // where a 3D point lies on the screen; where a thing stands (to click it)
        screenOf: (x, y, z) => {
          if (!W) return null;
          W.camera.updateMatrixWorld();
          const v = new W.T.Vector3(x, y, z).project(W.camera), r = el.stage.getBoundingClientRect();
          return [Math.round(r.left + (v.x + 1) / 2 * r.width), Math.round(r.top + (1 - v.y) / 2 * r.height)];
        },
        posOf: (id) => {
          if (id.indexOf('lamp') === 0) return [A.lamps[+id[4]].x, FLAME_Y - 0.05, LAMP_Z];
          if (W && A[id].up < 0.5) { W.scene.updateMatrixWorld(); const v = W.figs[id].mesh.getWorldPosition(new W.T.Vector3()); return [v.x, v.y, v.z]; }
          if (id === 'moon') return [A.moon.x - 0.11, A.moon.y, Z.moon];
          return [A[id].x, id === 'tower' ? 1.3 : 1.45, Z[id]];
        },
        shadowOf: (id, lamp) => { const lx = A.lamps[lamp].x, m = mOf(Z[id]), fx = id === 'moon' ? A.moon.x - 0.11 : A[id].x, fy = id === 'moon' ? A.moon.y : id === 'tower' ? 1.8 : 1.45; return [lx + (fx - lx) * m, FLAME_Y + (fy - FLAME_Y) * m, 0]; },
        frames: (n) => { for (let i = 0; i < (n || 1); i++) drawFrame(performance.now() + i * 33, 1 / 30); },
        settle: () => { snapAnim(); linenDirty = true; if (W) W.cam.p = null; }
      };
    })();
