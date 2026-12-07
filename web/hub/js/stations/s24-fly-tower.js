    // =========================================================================
    // STATION 24 · THE FLY TOWER (Tower III, Stage Path · node 44)
    // The stage of Tower III under its fly tower. The Ashes have cut the iron curtain loose: it hangs low across the
    // proscenium, and up on the east fly gallery they cut its last lines one by one (one every 20 to 30 seconds; each
    // cut drops it a hand's width and jolts the beam). The page “The Fly Tower” (22A) holds the double lock of Serlio
    // and Sabbatini. Three acts since 7-12-2026 (scratch/verifications/longer_games/s24/DESIGN.md):
    //  I. the live beam: the hanging curtain drags the arc; the plumb-bob must hang still on the page's mark for two seconds;
    //  II. fly the scenery: two fallen pieces (the clouds, plate VIII; the painted sky, plate XI) lie across the foot of the
    //      west cradle; load the cradle to each plate (sandbags III, ingots V, no live sum) and haul the hauling rope; each
    //      piece flown binds the curtain to a west line the knives cannot reach;
    //  III. load the cradle to the curtain's plate (XIV), then hoist it by hand in three stages, the bob steady.
    // The knives cut from the moment the room opens. A mode without the clock is one button away.
    // Hermes can face their chief (showing him the raiders' own survey if she still carries it), and the knives slow.
    // Reward: Fragment V of the mirror of Tower III, the brass plumb-bob, the glyph Y.
    // =========================================================================
    (function initFlyTower() {
      const modal = document.getElementById('modal-fly-tower');
      if (!modal || !window.EclipseHints) return;
      const sfx = window.sfx || null;
      const $ = (id) => document.getElementById(id);
      const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
      const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
      const num = (k) => parseInt(get(k) || '0', 10) || 0;
      const cue = (kind, o) => { const a = window.EclipseAmbience; return !!(a && a.sfx && a.sfx(kind, o)); };
      const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const NODE = 44;
      const PREV = 'order_automaton_orchestra_completed';
      const KEYS = {
        done: 'order_fly_tower_completed', calm: 'order_fly_tower_calm', chief: 'order_fly_tower_chief',
        falls: 'order_fly_tower_falls', time: 'order_fly_tower_time',
        act: 'order_fly_tower_act',        // '2' flying the scenery, '3' raising the curtain (act I is "no key yet")
        flown: 'order_fly_tower_flown',    // '0'..'2': pieces of scenery flown (Act II)
        stage: 'order_fly_tower_stage'     // '0'..'3': notches of the curtain reached (Act III)
      };
      const HOWTO_KEY = 'order_fly_tower_howto', CINE_INTRO = 'order_fly_tower_cine_intro';
      const GESTURE_KEY = 'order_fly_tower_gesture_seen';   // 'line' or 'hoist' once she has hauled that herself, 'seen' after both: no ghost hand again
      // the recorded effects of the Stage Path (stage-frame.js): snd() is false while one is not loaded, so every call falls back on a synth cue
      const snd = (name, o) => { const f = window.StageFrame; try { return !!(f && f.sound && f.sound(name, o)); } catch (e) { return false; } };

      // ---- the numbers of the lock (the page prints the mark in words; the masses are only stamps) ----
      const MARK = 38, TOL = 2;                 // the bob must settle within two degrees: 37, 38 or 39
      const REST0 = 64, REST_MIN = 6, REST_MAX = 84;
      const SACK = 3, INGOT = 5, CURTAIN = 14, N_SACKS = 7, N_INGOTS = 4, CRADLE_MAX = 6;
      const LINES = 6, BOTTOM0 = 1.5, DROP = 0.25, TOP = 5.7;
      const GAPS = [24, 21, 28, 22, 26, 20, 29, 23, 27, 25];
      const JOLTS = [3, -3, 4, -3, 3, -4];
      const WARN = 4, CHIEF_SLOW = 1.8, STILL_S = 2.0;
      // Act I · the live beam: every few seconds the hanging curtain drags the arc a degree or three
      const DRIFTS = [4.2, 3.1, 5.6, 2.8, 6.4, 3.7, 4.9, 3.3, 5.2, 6.8];
      // Act II · the two fallen pieces of scenery, each with its own plate (the only loads: III+V, and III+III+V)
      const PIECES = [
        { id: 'clouds', name: 'the clouds', Name: 'The clouds', plate: 8, spend: { s: 1, i: 1 } },
        { id: 'sky', name: 'the painted sky', Name: 'The painted sky', plate: 11, spend: { s: 2, i: 1 } }
      ];
      const FLY_S = 2.4;                        // seconds of hauling to fly a balanced piece
      // Act III · the curtain hoisted by hand: three notches; the longer a pull, the more it shakes the beam
      const STAGES = [2.9, 4.3, TOP], RISE = 0.11, SHAKE = [8, 10, 12], BITE_AT = 2.2, BITE_STILL = 0.8;
      const ROMAN = (n) => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV', 'XXV', 'XXVI', 'XXVII', 'XXVIII', 'XXIX', 'XXX', 'XXXI', 'XXXII', 'XXXIII', 'XXXIV', 'XXXV', 'XXXVI', 'XXXVII', 'XXXVIII', 'XXXIX', 'XL', 'XLI'][n] || String(n);

      const FRAG = {
        id: 'mirror_fragment_5', name: 'Fragment V of the Mirror · The Fly Tower', category: 'Mirror Fragment',
        image: 'assets/items/item_mirror_fragment_5.png', origin: 'The Fly Tower · Tower III · Station 24',
        lore: 'It lay in the sill under the iron curtain, wrapped in grey velvet: a stair of white stone, and a lamp above it. Five of nine.'
      };
      const BOB = {
        id: 'brass_plumb_bob', name: 'The Brass Plumb-Bob', category: 'Instrument of the Order',
        image: 'assets/items/item_brass_plumb_bob.png', origin: 'The clinometer of the Fly Tower · Tower III · Station 24',
        lore: 'It hung from the star of the clinometer and found the true vertical while the knives worked above. Hermes unhooked it: a tower that has lost its line will need one.'
      };

      const el = {
        close: $('btn-close-fly'), speaker: $('fly-speaker'), dispatch: $('fly-dispatch-text'),
        clockCard: $('fly-clock-card'), clockText: $('fly-clock-text'), calm: $('btn-fly-calm'), chief: $('btn-fly-chief'),
        levelCard: $('fly-level-card'), readNum: $('fly-reading-num'), readState: $('fly-reading-state'),
        down: $('btn-fly-down'), up: $('btn-fly-up'), levelFeedback: $('fly-level-feedback'),
        weighCard: $('fly-weigh-card'), load: $('fly-load'), sack: $('btn-fly-sack'), ingot: $('btn-fly-ingot'), take: $('btn-fly-take'),
        weighFeedback: $('fly-weigh-feedback'), hint: $('fly-hint'),
        weighWhere: $('fly-weigh-where'), plates: $('fly-plates'), haulBtn: $('btn-fly-haul'),
        relevel: $('fly-relevel'), relevelNum: $('fly-relevel-num'), down3: $('btn-fly-down3'), up3: $('btn-fly-up3'),
        victory: $('fly-victory'), victoryText: $('fly-victory-text'), fragment: $('fly-fragment-svg'), done: $('btn-fly-reward'),
        stage: $('fly3d-stage'), canvas: $('fly3d-canvas'), subtitle: $('fly3d-subtitle'), fade: $('fly3d-fade'),
        status: $('fly3d-status'), hudClock: $('fly3d-clock'), hudLabel: $('fly3d-clock-label'), hudLines: $('fly3d-lines'), hudBar: $('fly3d-next-bar'),
        howto: $('fly3d-howto'), help: $('btn-fly-howto')
      };

      const isDone = () => get(KEYS.done) === 'true';
      const calmMode = () => get(KEYS.calm) === 'true';
      const isOpen = () => modal.style.display !== 'none';
      const keyInt = (k, lo, hi) => Math.max(lo, Math.min(hi, parseInt(get(k) || '0', 10) || 0));
      // the act she is in (1 the beam, 2 the scenery, 3 the curtain; 3 once won), the pieces flown, the notches reached
      const act = () => (isDone() ? 3 : get(KEYS.act) === '3' ? 3 : get(KEYS.act) === '2' ? 2 : 1);
      const flown = () => (isDone() || act() === 3 ? 2 : act() === 2 ? keyInt(KEYS.flown, 0, 1) : 0);
      const stage = () => (isDone() ? 3 : act() === 3 ? keyInt(KEYS.stage, 0, 2) : 0);

      // ---- the state of the room (what is saved is the act, the pieces flown and the notches; the rest is fresh each visit) ----
      const S = {
        rest: REST0, arc: REST0, arcV: 0, swing: 0, swingV: 0, still: 0, judged: false, lastInput: -9, lastFail: null,
        brakeOff: false, load: [], lines: LINES, bottom: BOTTOM0, started: false, next: GAPS[0], gap: 0, cuts: 0,
        warn: false, slam: 0, t: 0, played: 0, touched: false, steps: 0,
        drift: DRIFTS[0], driftN: 0, knocks: 0, herLast: false,
        pull: false, pullDead: false, pullOk: false, flyK: 0, holdT: 0, balanced: false, H: BOTTOM0, bite: false, biteStill: 0, bites: 0, tries: 0
      };
      const sum = () => S.load.reduce((a, k) => a + (k === 's' ? SACK : INGOT), 0);
      const count = (k) => S.load.filter((x) => x === k).length;
      // weights gone up with a flown piece, and weights still on the floor
      const spent = (k) => PIECES.slice(0, flown()).reduce((a, p) => a + p.spend[k], 0);
      const avail = (k) => (k === 's' ? N_SACKS : N_INGOTS) - spent(k) - count(k);
      const piece = () => PIECES[Math.min(flown(), PIECES.length - 1)];
      const target = () => (act() === 2 ? piece().plate : CURTAIN);
      const flying = () => act() === 2 && S.flyK > 0;
      const canPull = () => !isDone() && act() >= 2;
      const canLoad = () => !isDone() && act() >= 2 && !flying() && !(act() === 3 && S.balanced) && S.slam <= 0;
      const notchFloor = () => (stage() > 0 ? STAGES[stage() - 1] : 0.3);
      const reading = () => S.arc + S.swing;
      const onMark = () => Math.abs(S.rest - MARK) < TOL;

      // Hints climb three levels (hub/js/hint-ladder.js): one ladder for the balance, one for the weight
      const levelHints = window.EclipseHints.define({
        id: 's24-level', station: 'Station 24', title: 'where the bob must settle', group: 'stage',
        anchor: el.levelFeedback, solved: () => isDone() || act() >= 2,
        texts: [
          'Open the page “The Fly Tower”, Silvia, and read the first box, the one about the clinometer and the safety brake. It says on which mark of the bronze arc the plumb-bob must come to rest.',
          'The hanging curtain drags the beam now and then. Bring the arc to the mark, let go, and watch: if the beam pulls it away, haul it straight back. The ring round the brass star must fill all the way.',
          'The mark is written out in words in that first box, not in figures, and the field note at the bottom of the page says it again. If a cut jolts the arc, the number over it shows how far it moved: turn back the same number of steps.'
        ]
      });
      // the plates of Acts II and III (each wrong try of the hauling rope is a slip)
      // (7-12-2026: the old third note said to copy the cradle drawn on the page; the drawing holds three sacks and two small iron
      // bobs, an old load that is not ours and would not make the plate. The note now says so, and shows how the old numbers read.)
      const weighHints = window.EclipseHints.define({
        id: 's24-weigh', station: 'Station 24', title: 'the plates of the scenery and the curtain', group: 'stage',
        anchor: el.weighFeedback, solved: isDone, active: () => act() >= 2 && !(act() === 3 && S.balanced),
        texts: [
          'Each fallen piece and the curtain carry a bronze plate with their weight in the old numbers. The cradle must weigh exactly that before the hauling rope will run: no more, and no less.',
          'Every sandbag is stamped III and every iron ingot V. Write the plate’s number on paper and make it from those two stamps before you load. If the rope will not run, the cradle is too light; if it runs away, too heavy.',
          'Do not copy the cradle drawn on the page “The Fly Tower”: it holds an old load, three sacks and two little iron bobs, not our ingots. Read the old numbers like this: V is five and X is ten; a smaller numeral after a bigger one is added to it (VIII is V and three more), one before it is taken away (IV).'
        ]
      });
      const hoistHints = window.EclipseHints.define({
        id: 's24-hoist', station: 'Station 24', title: 'hoisting the curtain', group: 'stage',
        anchor: el.weighFeedback, solved: isDone, active: () => act() === 3 && S.balanced,
        texts: [
          'Hauling the curtain shakes the beam, and the longer you haul, the harder it shakes. Haul in short pulls, and let go before the number over the arc leaves its mark.',
          'When the teeth bite, take your hand off the rope and wait: the bob must hang still on its mark again before the rope will run. Higher up, the pulls must be shorter.',
          'If a cut knocks the arc itself off its mark, haul the hand-line first, as at the very start, until the bob reads true again. Then the hauling rope, a little at a time.'
        ]
      });

      function say(text) { if (el.dispatch) el.dispatch.textContent = '"' + text + '"'; }
      function feedbackTo(node, text, kind) {
        if (!node) return;
        node.textContent = text;
        node.classList.toggle('is-error', kind === 'error');
        node.classList.toggle('is-ok', kind === 'ok');
      }
      const levelFeedback = (t, k) => feedbackTo(el.levelFeedback, t, k);
      const weighFeedback = (t, k) => feedbackTo(el.weighFeedback, t, k);
      function subtitle(text, secs, kind) {
        if (!el.subtitle) return;
        el.subtitle.textContent = text;
        el.subtitle.classList.toggle('is-act', kind === 'act');
        el.subtitle.classList.add('is-on');
        clearTimeout(subtitle.t);
        subtitle.t = setTimeout(() => el.subtitle.classList.remove('is-on'), (secs || 4.5) * 1000);
      }

      // ---- live words from the two of them in the room's chat strip (game-radio.js): a key makes a line once a visit ----
      function talk(entry, key) {
        if (!entry || !isOpen()) return;
        try {
          if (key && window.EclipseRadio && window.EclipseRadio.beat) window.EclipseRadio.beat(key, entry, { force: true });
          else if (window.GameRadio && window.GameRadio.say) window.GameRadio.say(entry);
        } catch (e) {}
      }
      const R = {
        drift: { who: 'Hermes', text: 'The beam moved by itself! The curtain swings on its lines and drags the arc. Catch it, Silvia.' },
        near: { who: 'Aurelia', text: 'Close, little bird. The page names one mark, and the bob must hang on it a long breath.' },
        act2: { who: 'Aurelia', text: 'The clouds and the painted sky. This tower used to balance them every night. Each one wears its own plate.' },
        light: { who: 'Hermes', text: 'The rope will not budge. The cloth is heavier than the cradle, Silvia.' },
        heavy: { who: 'Aurelia', text: 'Too much! It ran away from me. Something has to come out of that cradle.' },
        clouds: { who: 'Hermes', text: 'The clouds are flying! And the curtain is tied to their line now, where no knife can reach.' },
        sky: { who: 'Aurelia', text: 'My painted sky, up where it belongs. Two lines the knives cannot touch.' },
        act3: { who: 'Hermes', text: 'Now the curtain itself. Read its plate, load the cradle, and we haul it up together.' },
        bite: { who: 'Aurelia', text: 'Gently! Short pulls. The bob must stay on its mark while the iron climbs.' },
        offMark: { who: 'Hermes', text: 'That cut knocked the arc off its mark. The hand-line first, Silvia, then the curtain.' },
        notch: [
          { who: 'Hermes', text: 'Clack! The first notch. Whatever they cut now, it will not fall below this.' },
          { who: 'Aurelia', text: 'The second notch. Higher up it shakes more. Shorter pulls, little bird.' }
        ]
      };

      // ---- I · the clinometer, on a live beam ----
      let lastTick = 0;
      function turn(d) {
        if (isDone() || (cine && cine.active) || S.slam > 0) return;
        const r = Math.max(REST_MIN, Math.min(REST_MAX, S.rest + d));
        if (r === S.rest) { cue('thud'); return; }
        S.rest = r;
        S.lastInput = S.t; S.judged = false; S.still = 0; S.touched = true; S.steps += 1; S.herLast = true;
        if (W) W.wheelTo -= d * 12 * Math.PI / 180;
        const now = performance.now();
        if (now - lastTick > 45) { lastTick = now; if (!cue('tick', { f: 1500 + (r % 5) * 90, v: 0.05 }) && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick(); }
        if (!S.started) startClock();
        if (el.levelFeedback && el.levelFeedback.classList.contains('is-error') && act() === 1) levelFeedback('', '');
      }
      function startClock() {
        S.started = true;
        S.next = GAPS[0]; S.gap = 0;
        render();
      }
      // the hanging curtain drags the beam: away from the mark when the bob is on it, a nudge either way when it is not
      function beamDrift() {
        S.driftN += 1;
        let d;
        if (onMark()) {
          const away = S.rest > MARK ? 1 : S.rest < MARK ? -1 : (S.driftN % 2 ? 1 : -1);
          d = away * (S.driftN % 3 === 0 ? 3 : 2);
          S.knocks += 1;
        } else d = S.driftN % 2 ? 1 : -1;
        S.drift = DRIFTS[S.driftN % DRIFTS.length] + Math.min(3, S.knocks * 0.5);   // the more it has spoilt her hold, the calmer it grows
        S.rest = Math.max(REST_MIN, Math.min(REST_MAX, S.rest + d));
        S.swingV += -d * 2.5; S.judged = false; S.still = 0; S.herLast = false;
        if (W) { W.sway = 1; W.wheelTo -= d * 12 * Math.PI / 180; }
        cue('groan', { v: 0.35 });
        if (S.driftN === 1) {
          if (!reduced()) subtitle('The iron curtain swings on its lines, and the beam above it lurches: the arc slides away under the bob.', 4.5, 'act');
          talk(R.drift, 's24-drift');
        }
      }
      function release() {
        S.brakeOff = true;
        set(KEYS.act, '2'); set(KEYS.flown, '0');
        cue('archLock');
        setTimeout(() => cue('brassTurn'), 220);
        react('cheer'); aureliaDoes('nod');
        if (W) { W.pawlGlow = 1.4; if (W.fx) W.fx.shake.add(0.012); }
        levelFeedback('The bob hung still on its mark. With a clack the pawl lifts off the drum: the brake is off, and Hermes wedges it there.', 'ok');
        say('There, Silvia. The pawl jumped off the drum like a cricket, and I have wedged it. But look at the foot of the west cradle: two pieces of old scenery came down with the curtain, the clouds and the painted sky. Their battens lie across it. Each has its own bronze plate. Load the cradle to a plate, and haul the rope.');
        try { window.EclipseRadio && window.EclipseRadio.beat('s24-brake', { who: 'Aurelia', text: 'Pawl free! Now the scenery: each fallen piece wants its own weight in the cradle.' }); } catch (e) {}
        if (!reduced()) subtitle('The brass star glows. Inside the drum the iron teeth let go, one after another.', 4, 'act');
        setTimeout(() => { if (isOpen() && act() === 2 && !flown()) talk(R.act2, 's24-act2'); }, 5200);
        weighFeedback('', '');
        render();
      }
      // the bob has hung still for a moment: it lets go, or the teeth hold
      function judge() {
        S.judged = true;
        if (onMark()) { if (act() === 1) release(); return; }
        const r = S.rest;
        if (W) W.biteFlash = 1;
        if (!S.herLast) { levelFeedback('The beam has dragged the bob to ' + r + '°. The iron teeth hold the drum. Bring it back.', 'error'); render(); return; }
        cue('wrong');
        levelFeedback('The bob hangs still on ' + r + '°. The iron teeth hold the drum.', 'error');
        if (Math.abs(r - MARK) <= 8 && S.lastFail !== r) {
          S.lastFail = r; levelHints.fail(); react('worry'); aureliaDoes('shake');
          if (Math.abs(r - MARK) <= 4) talk(R.near, 's24-near');
        }
        render();
      }

      // ---- the knives ----
      function cut() {
        S.lines -= 1; S.cuts += 1;
        const a = act();
        S.bottom = Math.max(0, BOTTOM0 - (LINES - S.lines) * DROP);
        S.next = GAPS[(++S.gap) % GAPS.length];
        S.warn = false;
        const j = JOLTS[(S.cuts - 1) % JOLTS.length];
        // the jolt: in Act I it moves the arc; in Act II Hermes's wedge holds it (only the bob swings); in Act III it moves the arc
        // again (the pawl is free there), and the curtain drops a hand, never below the notch it has reached
        if (a !== 2) { S.rest = Math.max(REST_MIN, Math.min(REST_MAX, S.rest + j)); S.herLast = false; }
        if (a === 3) {
          S.H = Math.max(notchFloor(), S.H - DROP);
          if (S.pull) { S.pullDead = true; heldSound.stop(); }
        }
        S.swingV += j > 0 ? -9 : 9;
        S.judged = false; S.still = 0;
        if (!snd('rope_cut', { volume: 0.85, pan: (((LINES - S.lines) % 5) - 2) * 0.28 })) cue('crack', { v: 0.5 });
        setTimeout(() => cue('thud'), 180);
        if (W) { W.cutAt[LINES - S.lines - 1] = performance.now(); W.dropKick = 1; if (W.fx) W.fx.shake.add(0.03); W.dustBurst = 1; }
        react('flinch'); aureliaDoes('startle');
        if (S.lines <= 0) { if (!flown() && a < 3) slam(); else lurch(); return; }
        subtitle('A knife flashes up in the grid. Another line parts, and the iron curtain drops a hand’s width. ' + S.lines + (S.lines === 1 ? ' line holds it.' : ' lines hold it.') + (flown() ? ' The west line holds too.' : ''), 4.2, 'act');
        if (a === 3 && !onMark()) {
          weighFeedback('The cut knocked the arc off its mark. The rope will not run until the bob reads true again: the hand-line first (or ⟲ and ⟳ under the rope).', 'error');
          talk(R.offMark, 's24-offmark');
        }
        render();
      }
      // all six east lines are gone, but a flown piece holds the curtain on its west line: it lurches, and the Ashes splice anew
      function lurch() {
        S.lines = LINES; S.bottom = BOTTOM0;
        S.next = GAPS[(++S.gap) % GAPS.length];
        S.swingV += 8;
        cue('groan');
        if (W) { W.cutAt = W.cutAt.map(() => 0); W.chiefHand = performance.now(); if (W.fx) W.fx.shake.add(0.04); }
        subtitle('The last east line parts, but the west line holds: the curtain lurches and hangs. High in the grid their chief lifts a hand, and the Ashes splice new lines, to begin again.', 6, 'act');
        render();
      }
      function slam() {
        const a = act();
        S.slam = 5.0; S.bottom = 0;
        if (a === 1) S.brakeOff = false;
        if (S.pull) { S.pull = false; S.pullDead = true; heldSound.stop(); }
        cue('stone', { dur: 1.4 }); setTimeout(() => cue('thud'), 120);
        if (W && W.fx) W.fx.shake.add(0.06);
        set(KEYS.falls, String(num(KEYS.falls) + 1));
        (a === 1 ? levelHints : weighHints).fail();
        subtitle('The last line goes. The iron curtain comes down to the boards with a roar, a stride from Hermes. Nobody is hurt.', 5, 'act');
        say('It came down, Silvia, all the way, with a noise like the end of the world. We are not hurt. Wait. Up in the grid, someone is looking down at us.');
        render();
      }
      function afterSlam() {
        const a = act();
        S.lines = LINES; S.bottom = BOTTOM0; S.judged = false; S.still = 0; S.swingV += 6;
        if (a === 1) { S.rest = REST0; S.touched = false; }
        S.next = GAPS[(++S.gap) % GAPS.length];
        if (W) { W.cutAt = W.cutAt.map(() => 0); W.chiefHand = performance.now(); }
        cue('groan');
        subtitle('High in the grid, a masked figure raises one hand. The Ashes haul the curtain back up to where it hung, and splice the lines. They want to watch you try again.', 6, 'act');
        if (a === 1) {
          say('Their chief lifted a hand, Silvia, and they hauled it up again and tied new lines, as if it were a game. The beam is knocked back where it started. Again, then.');
          levelFeedback('The curtain hangs where it hung before, and the beam has swung back. Level it again.', '');
        } else {
          say('Their chief lifted a hand, Silvia, and they hauled it up again and tied new lines, as if it were a game. My wedge held: the brake is still off, and the cradle is as you left it.');
          weighFeedback('The curtain hangs where it hung before. The cradle is as you left it.', '');
        }
        render();
      }
      function setCalm(on) {
        set(KEYS.calm, on ? 'true' : 'false');
        S.warn = false;
        cue('click');
        if (on) say('Aurelia called up into the grid, and the knives went still. Take your time, Silvia: they will wait.');
        else say('The knives are moving again up there. Quickly and calmly, Silvia.');
        render();
      }

      // ---- the chief and the raiders' own survey (side quest A-56) ----
      const RU = () => window.RelicUse;
      function chiefShown() { return get(KEYS.chief) === 'shown'; }
      // The Operator's choice of 4 Dec 2026: the quest never depends on the survey (Silvia may have left it with the Servant).
      // With it, Hermes holds it up; without it, he looks the chief in the eye. Either way the knives slow.
      const hasSurvey = () => { const ru = RU(); return !!(ru && ru.has && ru.has('raiders_survey')); };
      function canShowChief() { return !chiefShown() && !isDone() && S.started && !calmMode(); }
      function showChief() {
        if (chiefShown() || isDone()) return false;
        set(KEYS.chief, 'shown');
        cue('paper'); setTimeout(() => cue('bell', { f: 330, v: 0.05, len: 1.6 }), 500);
        if (W) W.chiefHand = performance.now();
        react('wonder');
        if (hasSurvey()) {
          subtitle('Hermes holds the raiders’ own survey up to the light. On the gallery their chief goes still, then slowly lifts one hand: the knives slow.', 6, 'act');
          say('I held up their own map, Silvia, the one they lost in the desert. Their chief stopped, looked at it a long time, and lifted a hand: the knives are slower now. And the way he walks along that gallery... I would know that walk anywhere. I cannot think where from.');
        } else {
          subtitle('Hermes stops hauling and looks straight up at the man in the soot mask. On the gallery the chief goes still, holds his gaze, then slowly lifts one hand: the knives slow.', 6, 'act');
          say('I looked up at their chief, Silvia, only looked, and he looked back. Then he lifted a hand, and the knives are slower now. And the way he walks along that gallery... I would know that walk anywhere. I cannot think where from.');
        }
        if (window.EclipseNotebook && typeof window.EclipseNotebook.clue === 'function') { try { window.EclipseNotebook.clue('chief_walk'); } catch (e) {} }
        try { window.EclipseRadio && window.EclipseRadio.beat('s24-chief', { who: 'Aurelia', text: 'Look at that hand on the iron rail... Even Hermes stopped breathing for a beat.' }); } catch (e) {}
        render();
        return true;
      }
      function askChief() {
        const ru = RU();
        if (!hasSurvey()) { showChief(); return; }   // nothing of theirs in the satchel: Hermes simply looks up at him
        if (!ru || ru.isOpen()) return;
        ru.ask({
          who: 'Hermes asks',
          ask: 'Their chief is watching us from the gallery, Silvia. If we show him something of theirs, he might call off the knives. What do we have?',
          want: 'raiders_survey',
          wrong: {
            gilded_feather: 'A feather? He would laugh. Something of theirs, Silvia.',
            order_wax_seal: 'The Order’s seal would only make him cut faster.',
            surveyor_compass: 'My compass is ours. I need something that is theirs.'
          },
          cancel: 'Not now',
          onRight: () => { showChief(); }
        });
      }
      if (window.RelicUse) {
        window.RelicUse.register('raiders_survey', () => {
          if (!isOpen() || isDone() || chiefShown() || !S.started) return false;
          return showChief();
        });
      }

      // ---- II and III · the west cradle (no live sum: the chips show only their stamps) ----
      function addWeight(kind, from) {
        if (isDone() || (cine && cine.active) || S.slam > 0) return false;
        if (act() === 1) {
          cue('wrong');
          weighFeedback('Not with the brake on: the hemp would snap. Let the plumb-bob settle on its mark first.', 'error');
          levelFeedback('Not with the brake on: the hemp would snap. Let the plumb-bob settle on its mark first.', 'error');
          react('worry');
          return false;
        }
        if (flying()) { cue('thud'); weighFeedback(piece().Name + ' hangs half-flown on the ratchet. Haul the rope to fly it home first.', ''); return false; }
        if (act() === 3 && S.balanced) { cue('thud'); weighFeedback('The cradle is balanced against the curtain: leave the load as it is, and haul.', ''); return false; }
        if (avail(kind) <= 0) { cue('thud'); weighFeedback(kind === 's' ? 'There are no sandbags left on the floor.' : 'There are no iron ingots left on the floor.', ''); return false; }
        if (S.load.length >= CRADLE_MAX) { cue('thud'); weighFeedback('The cradle is full. Take something out first.', ''); return false; }
        S.load.push(kind);
        if (W) flyWeight(kind, from);
        aureliaDoes('offer');
        if (!snd('counterweight_thud', kind === 's' ? { volume: 0.5, rate: 1.2, pan: -0.42 } : { volume: 0.8, rate: 0.9, pan: -0.32 })) cue(kind === 's' ? 'thud' : 'stone', { dur: 0.25 });
        setTimeout(() => cue('scaleChime'), 260);
        weighFeedback(kind === 's' ? 'A sandbag thumps into the cradle.' : 'An iron ingot clanks into the cradle.', '');
        render();
        return true;
      }
      function takeOut(index) {
        if (isDone() || !S.load.length || S.slam > 0) return false;
        if (act() === 1) { cue('wrong'); weighFeedback('Not with the brake on. Level the curtain first.', 'error'); return false; }
        if (!canLoad()) { cue('thud'); weighFeedback(flying() ? piece().Name + ' hangs on the ratchet. Haul it home first.' : 'The cradle is balanced against the curtain: leave the load as it is.', ''); return false; }
        const i = index == null ? S.load.length - 1 : index;
        const kind = S.load.splice(i, 1)[0];
        if (W) unloadWeight(kind, i);
        cue('step');
        weighFeedback(S.load.length ? 'Out it comes, back to the floor.' : 'The cradle is empty again.', '');
        render();
        return true;
      }

      // ---- the hauling rope by the cradle (press and hold): it tries the balance, then flies a piece or hoists the curtain ----
      function pullDown() {
        if (isDone() || (cine && cine.active) || S.slam > 0 || S.pull) return false;
        if (act() === 1) {
          cue('wrong');
          levelFeedback('The hauling rope is locked while the brake holds. Settle the bob on its mark first.', 'error');
          return false;
        }
        S.pull = true; S.pullDead = false; S.holdT = 0;
        heldSound.wake();
        if (act() === 3 && S.balanced) {
          if (S.bite || !onMark() || Math.abs(reading() - MARK) > BITE_AT) { bite(!onMark() ? 'arc' : 'swing'); return true; }
          startHaulSound(0.7);
          return true;
        }
        if (act() === 2 && S.flyK > 0) { startHaulSound(0.9); return true; }   // half-flown on the ratchet: on it goes
        const n = sum(), want = target();
        S.tries += 1;
        if (n < want) { tooLight(); return true; }
        if (n > want) { tooHeavy(); return true; }
        // balanced: the rope runs
        startHaulSound(act() === 2 ? 0.9 : 0.7);
        cue('brassTurn');
        if (act() === 3) {
          S.balanced = true;
          weighFeedback('The rope runs: the cradle and the curtain balance. Now haul it up in short pulls, and keep the bob on its mark.', 'ok');
          subtitle('The cradle answers the curtain: the iron wall stirs in its guides. Hermes takes the rope with Silvia.', 4, 'act');
          aureliaDoes('nod');
        } else weighFeedback('The rope runs: the cradle balances ' + piece().name + '. Hold on, and it flies.', 'ok');
        render();
        return true;
      }
      function pullUp() {
        if (!S.pull) return;
        S.pull = false; S.holdT = 0;
        heldSound.stop();
        if (!S.pullDead) pawlDrop(true);
        if (act() === 2 && S.flyK > 0 && S.flyK < 1 && !S.pullDead) weighFeedback('The ratchet holds ' + piece().name + ' in the air. Press and hold the rope again to fly it home.', '');
        S.pullDead = false;
        render();
      }
      function tooLight() {
        S.pullDead = true;
        cue('thud'); setTimeout(() => cue('wrong'), 120);
        weighHints.fail();
        react('worry');
        if (W) W.strain = 1;
        const what = act() === 3 ? 'the curtain is' : piece().id === 'clouds' ? 'the clouds are' : 'the painted sky is';
        weighFeedback('The rope will not run: ' + what + ' heavier than the cradle. Nothing moves.', 'error');
        talk(R.light, 's24-light');
        render();
      }
      function tooHeavy() {
        S.pullDead = true;
        cue('groan'); setTimeout(() => cue('thud'), 380);
        weighHints.fail();
        react('worry'); aureliaDoes('shake');
        if (W) { W.overKick = 1; if (act() === 2 && W.pieces) W.pieces[flown()].jerk = 1; else W.curtJump = 1; if (W.fx) W.fx.shake.add(0.02); }
        if (act() === 3) S.swingV += 8;
        const jump = act() === 3 ? 'the curtain jumps in its guides and drops back' : piece().id === 'clouds' ? 'the clouds leap a stride into the air and fall back' : 'the painted sky leaps a stride into the air and falls back';
        weighFeedback('Too heavy: the cradle runs away with the rope, ' + jump + '. Aurelia catches the line.', 'error');
        talk(R.heavy, 's24-heavy');
        render();
      }
      // Act II: a piece flies while she holds; Act III: the curtain climbs while the bob stays on its mark
      function pullStep(dt) {
        if (!S.pull || S.pullDead || isDone() || S.slam > 0) return;
        if (act() === 2) {
          S.flyK = Math.min(1, S.flyK + dt / FLY_S);
          heldSound.load(0.6, true);
          if (W) W.purchRun += dt * 1.2;
          if (S.flyK >= 1) pieceFlown();
          return;
        }
        if (act() !== 3 || !S.balanced) return;
        if (S.bite) { S.pullDead = true; heldSound.stop(); return; }
        if (!onMark()) { bite('arc'); return; }
        S.holdT += dt;
        S.H = Math.min(STAGES[stage()], S.H + RISE * dt);
        heldSound.load(0.45 + 0.18 * stage(), true);
        if (W) W.purchRun += dt * RISE * 3;
        if (Math.abs(reading() - MARK) > BITE_AT) { bite('swing'); return; }
        if (S.H >= STAGES[stage()] - 1e-6) notch();
      }
      function pieceFlown() {
        const i = flown();
        S.pull = false; S.pullDead = false; S.flyK = 0; S.tries = 0;
        heldSound.stop();
        set(KEYS.flown, String(i + 1));
        // the weights go up with it, lashed to its batten as its ballast
        if (W) {
          const p = W.pieces[i];
          p.upAt = performance.now(); p.from = p.lift || 0;
          W.weights.filter((w) => w.slot >= 0).forEach((w, k) => { w.slot = -1; w.fly = null; w.spent = i; w.spentK = k; w.spentAt = performance.now(); w.spentFrom = w.g.position.toArray(); });
          if (W.fx) W.fx.shake.add(0.012);
        }
        S.load = [];
        cue('whoosh', { dur: 1.6 }); setTimeout(() => cue('archLock'), 900); setTimeout(() => cue('scaleChime'), 1300);
        react('cheer'); aureliaDoes('nod');
        if (i === 0) {
          set(KEYS.flown, '1');
          subtitle('The clouds rise off the boards and climb into the dark of the tower. Hermes ties their line off on the west side, and binds the curtain to it.', 5, 'act');
          weighFeedback('The clouds are flown, and the curtain is bound to their west line, out of the knives’ reach. Under them lay the painted sky, with a plate of its own.', 'ok');
          talk(R.clouds, 's24-clouds');
        } else {
          subtitle('The painted sky goes up after the clouds, stars and all. A second west line holds the curtain now.', 5, 'act');
          // (the last word of Act II, "…it flies", must not stay over the start of Act III)
          weighFeedback('The painted sky is flown, and a second west line holds the curtain. Now the curtain itself.', 'ok');
          talk(R.sky, 's24-sky');
          enterAct3();
        }
        render();
      }
      function enterAct3() {
        set(KEYS.act, '3'); set(KEYS.stage, '0');
        S.balanced = false; S.H = Math.max(0.3, S.bottom); S.bite = false; S.biteStill = 0; S.tries = 0;
        // the act turns at once (no window where the painted sky could be flown twice); the words wait for it to reach the dark
        setTimeout(() => { if (isOpen() && act() === 3 && !stage() && !isDone()) act3Words(); }, reduced() ? 300 : 2600);
        render();
      }
      function act3Words() {
        say('Both pieces are flown, Silvia, and two west lines hold the curtain now: it cannot fall all the way. Now the curtain itself. Read its plate, load the cradle, then we haul it up together, a notch at a time. The beam will shake as it climbs: keep the bob on its mark.');
        if (!S.load.length) weighFeedback('Load the cradle to the curtain’s plate, then haul the rope.', '');
        talk(R.act3, 's24-act3');
        render();
      }
      // the teeth bite: the rope stops and slips back a little (never below the notch reached)
      function bite(why) {
        S.bite = true; S.pullDead = true; S.biteStill = 0; S.bites += 1;
        S.H = Math.max(notchFloor(), S.H - 0.12);
        heldSound.stop();
        cue('archLock'); setTimeout(() => cue('wrong'), 140);
        if (W) { W.biteFlash = 1; W.curtJump = -0.6; }
        if (S.bites % 2 === 0) hoistHints.fail();
        react('worry');
        weighFeedback(why === 'arc' ? 'The arc is off its mark: the iron teeth will not let the rope run. Put it right with the hand-line first (or ⟲ and ⟳ under the rope).'
          : 'The bob swung off its mark and the iron teeth bit the drum. The rope slips back a little. Let go, and let the bob hang still.', 'error');
        if (why === 'arc') talk(R.offMark, 's24-offmark'); else talk(R.bite, 's24-bite');
        render();
      }
      function notch() {
        const k = stage() + 1;
        S.H = STAGES[k - 1];
        set(KEYS.stage, String(k));
        S.pullDead = true; S.holdT = 0;
        heldSound.stop();
        cue('archLock'); setTimeout(() => cue('scaleChime'), 200);
        if (W) { W.notchAt[k - 1] = performance.now(); if (W.fx) W.fx.shake.add(0.01); }
        if (k >= STAGES.length) { completeStation(); return; }
        S.swingV += 4;
        weighFeedback('Clack: the pawl drops into the ' + (k === 1 ? 'first' : 'second') + ' notch. Whatever they cut now, the curtain will not fall below it.', 'ok');
        talk(R.notch[k - 1], 's24-notch' + k);
        if (!calmMode() && S.next > 4) S.next = 3 + k;   // the knives answer: a cut comes soon after each notch
        render();
      }

      // ---- THE HAUL: the gesture of this room is press and hold ----
      // While her hand holds a rope, it runs; when she lets go, the pawl of the ratchet drops and nothing is lost.
      //  · the hand-line of the drum (an endless loop with two legs): one leg turns the arc back, the other turns it on, a tooth at a
      //    time, slowly at first and faster as the weight comes on. A short press is one tooth.
      //  · the whip by the west cradle: holding a sandbag or an ingot hauls it off the floor and swings it into the cradle; an ingot
      //    (V) is slower in the hand than a sandbag (III). Let go halfway and it hangs on the ratchet until she hauls again.
      // The levelling wheel, the buttons and the keys still do both jobs, and the mark, the masses and the tolerance are untouched.
      const HAUL_WAIT = 0.3, HAUL_RATE = [4, 9], HAUL_REACH = 27;       // seconds before the rope runs; teeth a second, first and full; half-width of a rope's grip in px
      const HOIST_S = { s: 1.0, i: 1.65 };                              // seconds of hauling for a sandbag and for an ingot
      const ROPE_TILE = 1.4, ROPE_PER_DEG = 0.07;
      const haul = { line: 0, t: 0, acc: 0, load: 0, grabY: 2.7, blocked: false, hoist: null, openedAt: 0 };
      const knows = (what) => { const v = get(GESTURE_KEY); return v === 'seen' || v === what; };
      function learnt(what) { const v = get(GESTURE_KEY); if (v !== 'seen' && v !== what) set(GESTURE_KEY, v ? 'seen' : what); }
      // the creak of the hemp and the run of the pulley last exactly as long as the hand holds, so they are looped here
      // (StageFrame.sound can only fire a whole effect); while they are not loaded, one recorded creak or a synth cue answers instead
      const heldSound = (() => {
        const DIR = './assets/audio/stage/sfx/';
        let ac = null, out = null, asked = false, live = null;
        const bufs = {};
        const muted = () => { try { const a = window.EclipseAmbience; return !!(a && a.state && a.state().muted); } catch (e) { return false; } };
        function wake() {
          if (asked) return;
          asked = true;
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC || !window.fetch) return;
          try { ac = new AC(); out = ac.createGain(); out.gain.value = 0.9; out.connect(ac.destination); } catch (e) { ac = null; return; }
          ['rope_creak', 'pulley_run'].forEach((n) => {
            fetch(DIR + n + '.mp3').then((r) => { if (!r.ok) throw new Error('no sound'); return r.arrayBuffer(); })
              .then((b) => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).then((buf) => { bufs[n] = buf; }).catch(() => {});
          });
        }
        function stop() {
          if (!live) return;
          const l = live, t = ac.currentTime;
          live = null;
          [l.creak, l.run].forEach((x) => { try { x.g.gain.cancelScheduledValues(t); x.g.gain.setTargetAtTime(0, t, 0.03); x.src.stop(t + 0.25); } catch (e) {} });
        }
        function start(rate) {
          stop();
          if (!ac || muted() || !bufs.rope_creak || !bufs.pulley_run) return false;
          if (ac.state !== 'running') { try { ac.resume(); } catch (e) {} if (ac.state !== 'running') return false; }
          try {
            const mk = (name, r) => { const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = bufs[name]; src.loop = true; src.playbackRate.value = r; g.gain.value = 0; src.connect(g); g.connect(out); src.start(); return { src, g }; };
            live = { creak: mk('rope_creak', rate || 1), run: mk('pulley_run', (rate || 1) * 1.1) };
          } catch (e) { live = null; return false; }
          return true;
        }
        // k = how much weight is on the rope (0..1): the creak grows with it; the pulley is heard only while the rope runs
        function load(k, running) {
          if (!live) return;
          const t = ac.currentTime;
          try { live.creak.g.gain.setTargetAtTime(0.1 + 0.6 * k, t, 0.09); live.run.g.gain.setTargetAtTime(running ? 0.22 + 0.2 * k : 0, t, 0.06); } catch (e) {}
        }
        return { wake, start, load, stop, on: () => !!live, ready: () => !!(bufs.rope_creak && bufs.pulley_run) };
      })();
      function startHaulSound(rate) {
        if (heldSound.start(rate)) return;
        if (!snd('rope_creak', { volume: 0.45, rate: (rate || 1) * 1.25, pan: haul.line ? 0.32 : -0.32 })) cue('brassTurn');
      }
      const pawlDrop = (heavy) => { cue('tick', { f: heavy ? 360 : 430, v: 0.1 }); if (W) { W.toothKick = 1; if (heavy && W.fx && !reduced()) W.fx.shake.add(0.004); } };

      // the hand-line: dir -1 is the leg that turns the arc back, +1 the leg that turns it on
      function lineDown(dir, y) {
        if (isDone() || (cine && cine.active) || S.slam > 0) return false;
        haul.line = dir; haul.t = 0; haul.acc = 0; haul.load = 0; haul.blocked = false;
        if (y != null) haul.grabY = y;
        turn(dir);                         // the first tooth answers at once: a short press is one degree
        if (W) W.toothKick = 1;
        startHaulSound(1);
        return true;
      }
      function lineStep(dt) {
        if (!haul.line) return;
        if (isDone() || (cine && cine.active) || S.slam > 0) { lineUp(); return; }
        haul.t += dt;
        haul.load = clamp((haul.t - HAUL_WAIT) / 1.2, 0, 1);
        const lim = haul.line < 0 ? S.rest <= REST_MIN : S.rest >= REST_MAX;
        heldSound.load(haul.load, haul.t >= HAUL_WAIT && !lim);
        if (haul.t < HAUL_WAIT) return;
        if (haul.t > 0.5) learnt('line');
        if (lim) { if (!haul.blocked) { haul.blocked = true; cue('thud'); } return; }
        haul.acc += dt * (HAUL_RATE[0] + (HAUL_RATE[1] - HAUL_RATE[0]) * haul.load);
        while (haul.acc >= 1) { haul.acc -= 1; turn(haul.line); if (W) W.toothKick = 1; }
      }
      function lineUp() {
        if (!haul.line) return;
        haul.line = 0; haul.load = 0;
        heldSound.stop();
        pawlDrop(false);
      }

      // the whip by the cradle: one hook, one weight at a time
      function hoistPos(h, w) {
        const to = slotPos(S.load.length, w.kind), from = w.home;
        const k = ease(clamp((h.u - 0.1) / 0.9, 0, 1));          // the first tenth only takes up the slack
        const arc = Math.sin(k * Math.PI);
        return [from[0] + (to[0] - from[0]) * k + h.th * 0.5 * arc, from[1] + (to[1] - from[1]) * k + arc * 1.0, from[2] + (to[2] - from[2]) * k + h.th * 0.25 * arc];
      }
      function hoistLower() {
        const h = haul.hoist;
        if (!h || !W) { haul.hoist = null; return; }
        const w = W.weights[h.i];
        haul.hoist = null;
        w.hung = false; w.g.rotation.z = 0;
        if (w.slot < 0) w.fly = { from: w.g.position.toArray(), t: 0, dur: reduced() ? 0.01 : 0.4, to: 'home', lift: 0.05 };
      }
      function hoistDown(w) {
        if (!W || isDone() || (cine && cine.active) || S.slam > 0) return false;
        if (!canLoad() || (!w.hung && S.load.length >= CRADLE_MAX)) { addWeight(w.kind); return false; }   // the room says why
        if (w.kind === 'i' && !w.hung) w = W.weights.filter((x) => x.kind === 'i' && x.slot < 0 && x.spent == null).sort((a, b) => b.home[1] - a.home[1])[0] || w;   // off the top of the pile
        if (haul.hoist && haul.hoist.i !== w.i) hoistLower();     // the hook lets the other one down first
        if (!haul.hoist) haul.hoist = { i: w.i, u: 0, th: 0, thV: 0 };
        const h = haul.hoist;
        h.hold = true; h.t = 0;
        h.thV += reduced() ? 0 : -1.6;
        w.fly = null; w.hung = true;
        startHaulSound(w.kind === 's' ? 1.05 : 0.8);
        return true;
      }
      function hoistStep(dt) {
        const h = haul.hoist;
        if (!h || !W) return;
        const w = W.weights[h.i];
        // the weight swings on its line: a damped pendulum, pushed when the rope starts and when the pawl catches it
        const a = -30 * h.th - 3.2 * h.thV;
        h.thV += a * dt; h.th += h.thV * dt;
        if (!h.hold) return;
        if (!canLoad() || isDone() || (cine && cine.active)) { hoistUp(true); return; }   // the brake bit: it hangs, and the room says why elsewhere
        h.t += dt;
        const du = dt * clamp(0.3 + h.t / 0.35, 0.3, 1) / HOIST_S[w.kind];
        h.u = Math.min(1, h.u + du);
        W.hoistRun += du * 3;
        heldSound.load(clamp((h.u - 0.04) / 0.12, 0.15, 1) * (w.kind === 'i' ? 1 : 0.7), true);
        if (h.t > 0.5) learnt('hoist');
        if (h.u >= 1) {
          // home: the cradle takes it (and judges the load, as with every other way of loading)
          haul.hoist = null; w.hung = false; w.g.rotation.z = 0;
          heldSound.stop();
          if (view.drag && view.drag.kind === 'hoist') view.drag = null;
          landing = true;
          const ok = addWeight(w.kind, w.i);
          landing = false;
          if (!ok) w.fly = { from: w.g.position.toArray(), t: 0, dur: 0.4, to: 'home', lift: 0.05 };
        }
      }
      function hoistUp(quiet) {
        const h = haul.hoist;
        if (!h || !h.hold) return;
        h.hold = false;
        h.thV += reduced() ? 0 : 1.1;
        heldSound.stop();
        pawlDrop(true);
        if (quiet === true) return;
        if (h.u < 0.1) { hoistLower(); weighFeedback('The line only came taut. Press and hold: the rope runs for as long as you hold.', ''); }
        else weighFeedback('The ratchet holds it in the air. Press and hold again to haul it home.', '');
      }
      let landing = false;
      function haulStep(dt) { lineStep(dt); hoistStep(dt); }
      function haulStop() { lineUp(); if (haul.hoist && haul.hoist.hold) hoistUp(); }

      // ---- The end: the curtain rises ----
      let justWon = false, justSet = false, rewardTimer = 0;
      function completeStation() {
        if (isDone()) return;
        set(KEYS.done, 'true'); set(KEYS.stage, '3');
        S.pull = false; S.pullDead = false; S.bite = false; S.H = TOP;
        set(KEYS.time, String(Math.round(num(KEYS.time) + S.played)));
        if (typeof window.addRelicToInventory === 'function') { window.addRelicToInventory('mirror_fragment_5'); window.addRelicToInventory('brass_plumb_bob'); }
        cue('win');
        setTimeout(() => cue('stone', { dur: 3 }), 300);
        weighFeedback('The last notch. The pawl drops home, the ropes sigh, and the iron curtain stands up in the tower.', 'ok');
        justWon = true; justSet = true;
        haulStop(); hoistLower();
        sceneWin();
        applyVictory();
        render();
        if (typeof window.updatePathTabsUI === 'function') window.updatePathTabsUI();
        if (isOpen()) {
          if (el.done) setTimeout(() => el.done.focus({ preventScroll: true }), 60);
          clearTimeout(rewardTimer);
          const film = W && cine && !reduced();
          rewardTimer = setTimeout(() => {
            if (!isOpen()) return;
            if (film) cine.start(closingShots(), () => { view.bobTaken = true; clearTimeout(rewardTimer); rewardTimer = setTimeout(showReward, 450); }, { fade: true });
            else showReward();
          }, film ? 7600 : 900);
        } else showMirror();
        say('It is up, Silvia, all the way, and your bob never left its mark. The cradle sank into its well as soft as a sigh. Under the sill a slot opened in the stone, and in it, wrapped in grey velvet, lay Fragment V: a stair of white stone, and a lamp above it. And on the oak of the cradle, in chalk gone pale, a tally. Aurelia touched it and said, ‘Nineteen seventy. I counted them out myself.’');
      }
      const reward = window.EclipseReward ? window.EclipseReward.create({
        modal, label: 'Your reward for the Fly Tower', className: 'fly-reward',
        back: () => el.done, onRelic: () => { justWon = false; },
        cue: () => { if (!cue('shimmer', { deg: 24 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime(); },
        onWire: () => leaveForWire()
      }) : null;
      function rewardMap() {
        const sack = (x, t) => '<g class="fly-rw-item" style="--t:' + t + 's"><path d="M' + (x - 13) + ' 70 q0 -24 13 -26 q13 2 13 26 z" fill="#c8b283" stroke="#5a4020" stroke-width="1.2"/><text x="' + x + '" y="64" text-anchor="middle" font-size="9" font-family="Cinzel, serif" fill="#3a2410">III</text></g>';
        const ingot = (x, t) => '<g class="fly-rw-item" style="--t:' + t + 's"><path d="M' + (x - 16) + ' 70 l4 -14 h24 l4 14 z" fill="#4a4c54" stroke="#9aa0aa" stroke-width="1.2"/><text x="' + x + '" y="67" text-anchor="middle" font-size="9" font-family="Cinzel, serif" fill="#e8e6e0">V</text></g>';
        const glyph = window.EclipseGlyphCard && window.EclipseGlyphCard.html ? window.EclipseGlyphCard.html('Y') : '';
        return '<svg class="fly-rw-balance" viewBox="0 0 172 104" style="width:100%;max-width:340px;display:block;margin:0 auto" role="img" aria-label="The plumb-bob on its mark, and the west cradle loaded with three sandbags and one iron ingot: the weight of the curtain">'
          + '<text x="86" y="14" text-anchor="middle" font-size="7" fill="#6a4a1c" font-family="Cinzel, serif" letter-spacing="0.8">THE WEST CRADLE, IN BALANCE</text>'
          + '<rect x="14" y="24" width="144" height="52" rx="3" fill="none" stroke="#a8803a" stroke-width="2"/>'
          + sack(36, 1.2) + sack(66, 1.4) + sack(96, 1.6) + ingot(128, 1.8)
          + '<text x="86" y="96" text-anchor="middle" font-size="10" font-family="Cinzel, serif" font-weight="700" fill="#5a3a12" class="fly-rw-item" style="--t:2.2s">III · III · III · V  =  XIV</text></svg>'
          + glyph;
      }
      function clock(sec) { const s = Math.max(0, Math.round(sec)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
      function showReward() {
        clearTimeout(rewardTimer);
        if (!reward || !isDone() || !isOpen()) return;
        if (cine && cine.active) return;
        const bites = num('order_hint_s24-level_fails') + num('order_hint_s24-hoist_fails'), overs = num('order_hint_s24-weigh_fails'), falls = num(KEYS.falls);
        const notes = levelHints.level() + weighHints.level() + hoistHints.level();
        if (window.EclipseGlyphCard && window.EclipseGlyphCard.grant && !(window.EclipseGlyphCard.has && window.EclipseGlyphCard.has('Y'))) {
          setTimeout(() => { try { window.EclipseGlyphCard.grant('Y', 's24'); } catch (e) {} }, 2600);
        }
        reward.show({
          kicker: 'Station 24 · The Fly Tower', title: 'The Curtain Rises',
          sub: 'Silvia read the arc on the page “The Fly Tower”, held the plumb-bob on its mark on a swaying beam, flew the fallen clouds and painted sky, and hauled the iron curtain up by hand, notch by notch, under the knives of the Ashes.',
          mapLabel: 'The balance and the weight', map: rewardMap(),
          stats: [[bites + overs, 'slip', 'slips'], [falls, 'curtain that fell', 'curtains that fell'], [notes, 'note from Aurelia', 'notes from Aurelia'], [clock(num(KEYS.time)), calmMode() ? 'on the stage' : 'under the knives', calmMode() ? 'on the stage' : 'under the knives']],
          flawless: bites + overs + falls + notes === 0 ? '✦ The balance, the scenery and the curtain at the first try ✦' : '',
          relics: [
            { id: 'mirror_fragment_5', img: './assets/items/item_mirror_fragment_5.png', name: 'Fragment V', desc: 'Five ninths of the mirror of Tower III', isNew: justWon },
            { id: 'brass_plumb_bob', img: './assets/items/item_brass_plumb_bob.png', name: 'The Brass Plumb-Bob', desc: 'A true vertical, kept for later', isNew: justWon }
          ],
          blocks: [
            { label: 'In the sill, under the curtain', lines: ['Wrapped in grey velvet, a piece of mirror with a stair of white stone in it, and a lamp above the stair.', 'Five of nine.'] },
            { label: 'Chalked on the oak of the cradle', lines: ['III · III · III · V', '“A. 1970.” Aurelia counted out this load once before.'] },
            { label: 'A new glyph of the Order', lines: ['The glyph of the letter Y, for the Cipher Ledger.'] }
          ],
          next: 'Next · Hermes on the Field Wire', stay: 'Stay on the stage'
        });
      }
      function leaveForWire() {
        justSet = false;
        closeFlyTowerModal();
        const go = () => {
          if (typeof window.switchMapPath === 'function') window.switchMapPath('stage', true);
          else if (window.StageMirror && typeof window.StageMirror.refresh === 'function') window.StageMirror.refresh();
          const wireTab = document.querySelector('[data-view="view-field-wire"]');
          if (wireTab) wireTab.click();
          if (typeof window.showDesertToast === 'function') window.showDesertToast('✦ Fragment V is in the mirror of Tower III ✦ Hermes is waiting for you on the Field Wire.');
        };
        if (justWon && typeof window.openItemAcquiredModal === 'function') {
          justWon = false;
          setTimeout(() => window.openItemAcquiredModal(FRAG, () => setTimeout(() => window.openItemAcquiredModal(BOB, go), 220)), 260);
        } else go();
      }
      function showMirror() {
        if (document.documentElement.dataset.mapPath !== 'stage' && typeof window.switchMapPath === 'function') window.switchMapPath('stage', true);
        else if (window.StageMirror && typeof window.StageMirror.refresh === 'function') window.StageMirror.refresh();
      }
      const NS = 'http://www.w3.org/2000/svg';
      const mk = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); Object.keys(attrs).forEach((k) => n.setAttribute(k, attrs[k])); if (parent) parent.appendChild(n); return n; };
      function drawFragment() {
        if (!el.fragment || el.fragment.childNodes.length) return;
        // the fragments are photographs now: the picture of the piece, as in the satchel; the gold drawing only if it will not load
        el.fragment.setAttribute('viewBox', '0 0 100 100');
        mk('rect', { x: 0, y: 0, width: 100, height: 100, rx: 8, fill: '#050407' }, el.fragment);
        const pic = mk('image', { x: 2, y: 2, width: 96, height: 96, preserveAspectRatio: 'xMidYMid meet' }, el.fragment);
        mk('rect', { x: 1, y: 1, width: 98, height: 98, rx: 8, fill: 'none', stroke: 'rgba(247,220,140,0.55)', 'stroke-width': 1.5 }, el.fragment);
        pic.addEventListener('error', () => { el.fragment.textContent = ''; drawFragmentLines(); });
        pic.setAttribute('href', './' + FRAG.image);
      }
      function drawFragmentLines() {
        const D = window.STAGE_MIRROR;
        if (!el.fragment || !D || !D.shards || !D.shards[4] || el.fragment.childNodes.length) return;
        const pts = D.shards[4].points;
        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
        const x0 = Math.min(...xs), y0 = Math.min(...ys), s = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0);
        el.fragment.setAttribute('viewBox', (x0 - 6 - (s - (Math.max(...xs) - x0)) / 2) + ' ' + (y0 - 6) + ' ' + (s + 12) + ' ' + (s + 12));
        const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ') + ' Z';
        const defs = mk('defs', {}, el.fragment);
        mk('path', { d }, mk('clipPath', { id: 'fly-frag-clip' }, defs));
        const grad = mk('linearGradient', { id: 'fly-frag-glass', x1: '0', y1: '0', x2: '1', y2: '1' }, defs);
        mk('stop', { offset: '0', 'stop-color': '#4a2a18' }, grad);
        mk('stop', { offset: '0.6', 'stop-color': '#2a1430' }, grad);
        mk('stop', { offset: '1', 'stop-color': '#120a1c' }, grad);
        mk('path', { d, fill: 'url(#fly-frag-glass)' }, el.fragment);
        const lines = mk('g', { 'clip-path': 'url(#fly-frag-clip)', fill: 'none', stroke: '#f6e3b0', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, el.fragment);
        if (D.facade) D.facade.forEach((pl) => mk('path', { d: pl.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ') }, lines));
        mk('path', { d, fill: 'none', stroke: '#f7dc8c', 'stroke-width': 3 }, el.fragment);
      }
      function applyVictory() {
        if (el.victoryText) el.victoryText.textContent = 'Silvia read on the page “The Fly Tower” where the plumb-bob of the clinometer had to rest and held it there on a swaying beam. She flew the fallen clouds and the painted sky, each to its own plate, then loaded the west cradle with three sandbags and an iron ingot and hauled the iron curtain up, notch by notch, the bob steady. The fifth piece of the mirror of Tower III was hers.';
        drawFragment();
      }

      // ---- the panel ----
      let shown = {};
      function txt(node, value) { if (node && shown[node.id] !== value) { shown[node.id] = value; node.textContent = value; } }
      function paintLoad() {
        if (!el.load) return;
        const key = S.load.join('') + '|' + act() + flown() + stage() + (S.balanced ? 'b' : '');
        if (paintLoad.k === key) return;
        paintLoad.k = key;
        el.load.textContent = '';
        const row = document.createElement('div'); row.className = 'fly-load-row';
        const fixed = !canLoad();
        S.load.forEach((k, i) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'fly-chip ' + (k === 's' ? 'is-sack' : 'is-ingot');
          b.innerHTML = '<span aria-hidden="true">' + (k === 's' ? 'III' : 'V') + '</span>';
          b.setAttribute('aria-label', (k === 's' ? 'A sandbag, stamped III' : 'An iron ingot, stamped V') + (fixed ? '' : ': take it out'));
          if (fixed) b.disabled = true;
          b.addEventListener('click', () => takeOut(i));
          row.appendChild(b);
        });
        if (!S.load.length) { const e = document.createElement('span'); e.className = 'fly-load-empty'; e.textContent = 'The cradle is empty.'; row.appendChild(e); }
        // no sum: only what lies in it, by its stamps
        const left = document.createElement('div'); left.className = 'fly-load-total';
        left.textContent = act() >= 2 && !isDone() ? 'On the floor: ' + avail('s') + ' sandbag' + (avail('s') === 1 ? '' : 's') + ', ' + avail('i') + ' iron ingot' + (avail('i') === 1 ? '' : 's') + '.' : '';
        el.load.appendChild(row); el.load.appendChild(left);
        el.load.setAttribute('aria-label', S.load.length ? 'In the cradle: ' + count('s') + ' sandbags and ' + count('i') + ' iron ingots' : 'The cradle is empty');
        paintPlates();
      }
      // the three plates: the clouds, the painted sky (hidden under the clouds until they fly), the curtain with its three notches
      function paintPlates() {
        if (!el.plates) return;
        const a = act(), f = flown(), st = stage(), done = isDone();
        const item = (label, plate, state) => '<li class="fly-plate is-' + state + '"><span class="fp-name">' + label + '</span><b class="fp-num">' + plate + '</b></li>';
        let html = '';
        PIECES.forEach((p, i) => {
          const state = f > i || a === 3 ? 'flown' : a === 2 && f === i ? 'now' : 'wait';
          const plate = state === 'wait' && i > 0 ? '<i>under the clouds</i>' : ROMAN(p.plate);
          html += item(p.Name + (state === 'flown' ? ' · flown ✓' : ''), plate, state);
        });
        const pips = [0, 1, 2].map((k) => '<i class="' + (done || st > k ? 'is-on' : '') + '" aria-hidden="true"></i>').join('');
        html += item('The iron curtain' + (a === 3 ? ' <span class="fp-pips" role="img" aria-label="' + (done ? 3 : st) + ' of 3 notches">' + pips + '</span>' : ''), ROMAN(CURTAIN), done ? 'flown' : a === 3 ? 'now' : 'wait');
        if (el.plates.dataset.k !== html) { el.plates.dataset.k = html; el.plates.innerHTML = html; }
        if (el.weighWhere) {
          // the card serves Acts II and III; the calm panel turned its line into a head (kicker, title, words): only the texts change
          const n = done || a === 3 ? 'III' : 'II';
          const title = done ? 'The curtain is up' : a === 3 ? 'Raise the curtain' : 'Fly the scenery';
          const desc = done ? '' : a === 3 ? (S.balanced ? 'Hold the hauling rope in short pulls, three notches, the bob on its mark' : 'Load the cradle to the curtain’s plate, then haul the rope')
            : 'Piece ' + (f + 1) + ' of 2: load the cradle to the plate of ' + piece().name + ', then haul the rope';
          const head = el.weighWhere, kick = head.querySelector('.calm-kicker'), tt = head.querySelector('.calm-head-title'), ds = head.querySelector('.calm-head-desc');
          const setT = (node, t) => { if (node && node.textContent !== t) node.textContent = t; };
          if (tt) { setT(kick, 'Part ' + n + ' of III'); setT(tt, title); setT(ds, desc); }
          else setT(head, n + ' · ' + title + (desc ? ': ' + desc : ''));
          const lk = el.levelCard && el.levelCard.querySelector('.calm-kicker');
          setT(lk, 'Part I of III');
          const chips = modal.querySelectorAll('.calm-track .calm-chip');
          if (chips[1]) { setT(chips[1].querySelector('.calm-chip-num'), n); setT(chips[1].querySelector('.calm-chip-name'), title === 'The curtain is up' ? 'Raise the curtain' : title); }
        }
      }
      function paintHud() {
        const done = isDone(), calm = calmMode();
        if (el.hudLines) {
          const key = S.lines;
          if (paintHud.k !== key) {
            paintHud.k = key;
            el.hudLines.innerHTML = '';
            for (let i = 0; i < LINES; i++) { const s = document.createElement('i'); s.className = i < S.lines ? 'is-on' : 'is-cut'; el.hudLines.appendChild(s); }
            paintHud.n = null;
          }
          // the same line the scene shows smouldering: the next one the knives go for
          const n = nextFuse().n;
          if (paintHud.n !== n) { paintHud.n = n; [...el.hudLines.children].forEach((s, i) => s.classList.toggle('is-next', i === n)); }
        }
        const live = S.started && !calm && !done && S.slam <= 0;
        if (el.hudClock) {
          el.hudClock.classList.toggle('is-on', !done && !(cine && cine.active));
          el.hudClock.classList.toggle('is-warn', live && S.warn);
          el.hudClock.classList.toggle('is-calm', calm);
        }
        const west = flown() ? (flown() === 1 ? ' · 1 west line' : ' · 2 west lines') : '';
        const label = done ? 'The curtain is up' : calm ? '⏸ No clock · the knives wait' : S.slam > 0 ? 'The curtain is down' : !S.started ? '✂ The Ashes wait' : S.warn ? '✂ A knife is at a line!' : '✂ ' + S.lines + (S.lines === 1 ? ' line left' : ' lines left') + west;
        txt(el.hudLabel, label);
        if (el.hudBar) {
          const gap = GAPS[S.gap % GAPS.length];
          const k = live ? Math.max(0, Math.min(1, 1 - S.next / gap)) : 0;
          el.hudBar.style.transform = 'scaleX(' + k.toFixed(3) + ')';
        }
        const r = Math.round(reading());
        txt(el.readNum, (done ? MARK : r) + '°');
        txt(el.relevelNum, r + '°');
        const a = act();
        const state = done ? 'the brake is off' : a === 3 && S.bite ? 'the teeth bite' : a >= 2 && S.pull && !S.pullDead ? 'the rope runs…' : S.still > 0.05 && a === 1 ? 'hanging still…'
          : Math.abs(S.swing) > 0.6 || Math.abs(S.arcV) > 0.8 ? 'swinging' : a >= 2 ? 'the bob hangs still · the brake is off' : 'the bob hangs still';
        txt(el.readState, state);
        if (el.levelCard) el.levelCard.classList.toggle('is-settling', (S.still > 0.05 && a === 1) || (a === 3 && S.bite && S.biteStill > 0.05));
        txt(el.status, done ? '✦ The curtain is up · Fragment V' : a === 1 ? 'The brake is on · the bob reads ' + r + '°'
          : a === 2 ? 'The brake is off · scenery flown ' + flown() + ' of 2' : 'The curtain · ' + stage() + ' of 3 notches · the bob reads ' + r + '°');
      }
      function render() {
        const done = isDone(), a = act();
        levelHints.refresh();
        weighHints.refresh();
        hoistHints.refresh();
        if (el.weighCard) el.weighCard.classList.toggle('is-locked', !done && a === 1);
        if (el.levelCard) el.levelCard.classList.toggle('is-past', !done && a === 2);
        [el.down, el.up].forEach((b) => { if (b) b.disabled = done; });
        const load = canLoad();
        if (el.sack) el.sack.disabled = !load || avail('s') <= 0 || S.load.length >= CRADLE_MAX;
        if (el.ingot) el.ingot.disabled = !load || avail('i') <= 0 || S.load.length >= CRADLE_MAX;
        if (el.take) el.take.disabled = !load || !S.load.length;
        if (el.relevel) el.relevel.hidden = done || a !== 3;
        if (el.haulBtn) {
          el.haulBtn.disabled = done || a === 1;
          el.haulBtn.classList.toggle('is-hot', S.pull && !S.pullDead);
        }
        if (el.calm) { el.calm.setAttribute('aria-pressed', calmMode() ? 'true' : 'false'); el.calm.textContent = calmMode() ? '▶ Play with the clock' : '⏸ Without the clock'; }
        if (el.clockCard) el.clockCard.style.display = done ? 'none' : '';
        if (el.clockText) el.clockText.textContent = calmMode() ? 'No clock: the knives wait up in the grid while you play.'
          : !S.started ? 'Up in the grid the Ashes wait with their knives.'
          : 'Every twenty or thirty seconds a line is cut, and the curtain drops a little lower.' + (flown() ? ' Each piece of scenery flown binds it to a west line the knives cannot reach.' : '');
        if (el.chief) {
          el.chief.hidden = !canShowChief();
          const label = hasSurvey() ? '🎒 Show their chief something from the satchel' : '👁 Look up at their chief';
          if (el.chief.textContent !== label) el.chief.textContent = label;
        }
        if (el.hint) {
          const h = done ? '' : a === 1 && levelHints.level() >= 2 ? '✦ Aurelia: the bob does not lie, Silvia, but it needs a long moment of stillness to speak.'
            : a === 3 && S.balanced && hoistHints.level() >= 2 ? '✦ Aurelia: short pulls, little bird. Let the bob breathe between them.'
            : a >= 2 && weighHints.level() >= 2 ? '✦ Aurelia: count in the old numbers. The plates and the stamps speak the same tongue.' : '';
          el.hint.style.display = h ? '' : 'none';
          el.hint.textContent = h;
        }
        if (el.victory) el.victory.style.display = done ? '' : 'none';
        paintLoad();
        paintPlates();
        paintHud();
        mood();
      }
      function mood() {
        const amb = window.EclipseAmbience;
        if (!amb || !isOpen()) return;
        if (amb.intensity) amb.intensity(isDone() ? 0.65 : calmMode() || !S.started ? 0.3 : 0.32 + 0.4 * (LINES - S.lines) / LINES);
        if (amb.hush) amb.hush(false);
      }

      // ---- the simulation: the arc springs to where the wheel sets it, the bob swings on its line ----
      // the satchel opened over the stage (its 🎒 button, or its Use for the chief): the knives wait, as they do for the relic tray
      const satchelOver = () => { const s = document.getElementById('modal-satchel-inventory'); return !!s && s.style.display !== 'none' && s.style.display !== ''; };
      function sim(dt) {
        if (!isOpen()) return;
        const busy = (cine && cine.active) || (el.howto && !el.howto.hidden) || (reward && reward.isOpen()) || (window.RelicUse && window.RelicUse.isOpen && window.RelicUse.isOpen()) || satchelOver();
        S.t += dt;
        if (!isDone() && !busy) S.played += dt;
        // the arc: a damped spring toward the wheel's setting
        const w = 3.2, z = 0.42;
        const a = w * w * (S.rest - S.arc) - 2 * z * w * S.arcV;
        S.arcV += a * dt; S.arc += S.arcV * dt;
        // the bob: a pendulum, pushed by the arc's jerks
        const wb = 2.7, zb = 0.42;
        // Act III: hauling the curtain shakes the beam, the harder the longer the pull (and higher up)
        const hauling = act() === 3 && S.balanced && S.pull && !S.pullDead && !S.bite && !isDone();
        const push = hauling ? SHAKE[Math.min(2, stage())] * Math.min(S.holdT, 3) * (1 + (reduced() ? 0 : 0.25 * Math.sin(S.t * 9))) : 0;
        const sa = -wb * wb * S.swing - 2 * zb * wb * S.swingV - clamp(a, -60, 60) * 0.12 + push;
        S.swingV += sa * dt; S.swing += S.swingV * dt;
        if (isDone()) return;
        if (!busy) pullStep(dt);
        // stillness
        const calmNow = Math.abs(S.arcV) < 0.5 && Math.abs(S.swing) < 0.35 && Math.abs(S.swingV) < 0.9 && S.t - S.lastInput > 0.25 && S.slam <= 0;
        if (act() === 1) {
          if (calmNow && !S.judged && S.touched) { S.still = Math.min(1, S.still + dt / STILL_S); if (S.still >= 1) judge(); }
          else if (!calmNow) S.still = Math.max(0, S.still - dt * 3);
          // the live beam: the hanging curtain drags the arc every few seconds
          if (!busy && S.slam <= 0 && S.started) { S.drift -= dt; if (S.drift <= 0) beamDrift(); }
        } else S.still = 0;
        // Act III: after a bite, the pawl lifts again once the bob hangs still on its mark
        if (act() === 3 && S.bite) {
          if (calmNow && onMark() && Math.abs(reading() - MARK) < 1.6 && !S.pull) {
            S.biteStill = Math.min(1, S.biteStill + dt / BITE_STILL);
            if (S.biteStill >= 1) {
              S.bite = false; S.biteStill = 0;
              cue('tick', { f: 1700, v: 0.07 });
              if (W) W.pawlGlow = 0.8;
              weighFeedback('The bob hangs still on its mark. The pawl lifts: haul again.', 'ok');
              render();
            }
          } else S.biteStill = Math.max(0, S.biteStill - dt * 2);
        }
        // the curtain on the boards: the raiders haul it back
        if (S.slam > 0) { S.slam -= dt; if (S.slam <= 0) afterSlam(); return; }
        // the knives
        if (S.started && !calmMode() && !busy) {
          S.next -= dt / (chiefShown() ? CHIEF_SLOW : 1);
          if (!S.warn && S.next <= WARN) { S.warn = true; cue('chalkScratch'); subtitle('Up on the east gallery a raider sets his knife to a line.', 3, 'act'); }
          if (S.warn && W && !reduced()) W.saw = 1;
          if (S.next <= 0) cut();
        }
      }

      // ---- The stage in 3D. x runs east (+), y up, z from the proscenium (0) back toward the camera ----
      const P = window.EclipsePaint, SC = window.EclipseScenery;
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const ease = (u) => u * u * (3 - 2 * u);
      const faceYaw = (dx, dz) => Math.atan2(-dx, -dz);
      function shortTurn(a, b) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
      const OPEN = 3.0, OPEN_H = 5.4, CURT_H = 5.8, CURT_Z = 0.22;
      const BEAM_Y = 6.3, BEAM_Z = 1.05, PIVOT = [0, 6.05, 1.25], BOB_L = 0.74, DIAL_R = 0.89, DIAL_K = 1.7;
      const WHEEL = [1.45, 1.05, 2.5], DRUM = [0.95, 6.02, 1.05];
      const CRADLE = [-4.1, 0.62, 1.0], CRADLE_DROP = 0.55;
      const SACK_HOME = [[-2.95, 2.25], [-2.6, 2.55], [-2.25, 2.25], [-2.9, 2.9], [-2.5, 3.05], [-2.1, 2.75], [-3.3, 2.6]];
      const INGOT_HOME = [[-1.6, 0, 2.75], [-1.6, 0.15, 2.75], [-1.6, 0.3, 2.75], [-1.15, 0, 2.85]];
      // Act II: where the two fallen pieces lie (their battens across the foot of the cradle), and the hauling rope beside it
      const PIECE_AT = [{ x: -4.05, y: 0.44, z: 1.62, rx: -1.28, ry: 0.14 }, { x: -4.4, y: 0.26, z: 1.48, rx: -1.4, ry: -0.1 }];
      const PIECE_UP = 10.6;
      const PURCH = { x: -4.88, z: 1.05, top: 5.6, bot: 0.25, grab: 1.9 };
      const GALLERY = { x0: 3.75, x1: 5.75, y: 5.05, z0: -0.3, z1: 4.6 };
      const HLINE = { x: [2.72, 3.5], z: 1.5, top: 5.9, bot: 0.26, r: 0.13, grab: 2.75 };   // the two legs of the hand-line of the drum
      const HOIST = [-3.5, 3.3, 1.75];                                                     // the block of the whip by the west cradle
      const PIN = { x: 3.95, y: 6.05 };
      const LADDER = { x: -0.62, z0: 2.2, z1: 1.3, top: 6.2 };                              // the ladder of the closing film, foot on the boards, top on the beam
      const CLIMB = { start: 1.55, high: 3.35, up: 2.6, reach: 2.75, take: 3.45 };          // its last shot: feet from 1.55 up to 3.35, the hand goes out, the bob is his
      let W = null, raf = 0, lastT = 0, cine = null, howtoPage = 0, idle = 0;
      const view = { snapNext: true, phase: '', winT: 0, endTimers: [], hover: null, drag: null, aim: null, climbT: 0, bobTaken: false };

      function buildWorld() {
        const T = window.THREE;
        if (!T || !P || !SC || !el.canvas) return null;
        let renderer;
        try { renderer = new T.WebGLRenderer({ canvas: el.canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
        const lowPower = (navigator.hardwareConcurrency || 4) <= 4;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.75));
        renderer.outputEncoding = T.sRGBEncoding;
        if (T.ReinhardToneMapping) { renderer.toneMapping = T.ReinhardToneMapping; renderer.toneMappingExposure = 1.0; }
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        const scene = new T.Scene();
        scene.background = new T.Color(0x050407);
        scene.fog = new T.Fog(0x050407, 16, 36);
        const camera = new T.PerspectiveCamera(45, 16 / 10, 0.05, 120);
        const paint = SC.paint();
        if (SC.env) SC.env(renderer, scene, { mode: 'stage' });
        const glowTex = P.canvasTex(64, 64, (g, w) => {
          const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
          gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
        });
        const glow = (color, op) => new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op == null ? 0 : op, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        const solid = (geo, mat, x, y, z, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; (parent || scene).add(m); return m; };
        const statics = new T.Group(); scene.add(statics);
        const rep = (src, rx, ry) => {
          const t = src.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry);
          if (src.userData && src.userData.__pbr) t.userData = { __pbr: src.userData.__pbr };
          return t;
        };

        // ---- light: moonlight from a high window, a work lamp on the beam, the raiders' brazier, the lanterns of the two ----
        scene.add(new T.HemisphereLight(0x4a5480, 0x140c08, 0.2));
        scene.add(new T.AmbientLight(0x3a3040, 0.12));
        const moon = new T.DirectionalLight(0x8a9ad0, 0.36);
        moon.position.set(6, 14, 8); moon.target.position.set(-1, 0, 1.5);
        moon.castShadow = true; moon.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
        Object.assign(moon.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
        moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03;
        scene.add(moon, moon.target);
        const work = new T.PointLight(0xffc888, 1.15, 7.5, 1.6); work.position.set(-0.7, 5.6, 2.0); scene.add(work);
        const pileLamp = new T.PointLight(0xffb070, 1.0, 6.5, 1.6); pileLamp.position.set(-2.9, 2.4, 2.6); scene.add(pileLamp);
        const cradleLamp = new T.PointLight(0xffc080, 0.8, 4.5, 1.6); cradleLamp.position.set(-3.3, 2.3, 1.9); scene.add(cradleLamp);

        // ---- materials ----
        const ash24 = SC.tex.ashlar(24, 7, 4, [118, 106, 102]);
        const wallMat = paint({ map: rep(ash24, 3, 3), color: 0x5c504c, roughness: 0.84, envMapIntensity: 0.55 });
        const sideMat = paint({ map: rep(ash24, 4, 5), color: 0x3a3332, roughness: 0.88, envMapIntensity: 0.45 });
        const oakTex = SC.tex.wood(0x6a4426, 41), boardTex = SC.tex.wood(0x5a3a22, 43);
        const oak = paint({ map: oakTex, color: 0xa47850, roughness: 0.62, envMapIntensity: 0.65 }, 0xffd8a0, 0.18);
        const darkWood = paint({ map: oakTex, color: 0x5a3c26, roughness: 0.68 });
        const giltKit = SC.tex.metal('gilt', 24), brassKit = SC.tex.metal('brass', 24), bronzeKit = SC.tex.metal('bronze', 24), ironKit = SC.tex.metal('iron', 24);
        const brass = paint({ map: brassKit.map, color: 0xc29848, metalness: 0.86, roughness: 0.28, emissive: 0x1a0e02, envMapIntensity: 0.95 }, 0xffe0a0, 0.4);
        const gold = paint({ map: giltKit.map, color: 0xe2bc6a, metalness: 0.88, roughness: 0.24, emissive: 0x2a1804, envMapIntensity: 1.0 }, 0xfff0c0, 0.45);
        const iron = paint({ map: ironKit.map, color: 0x32323a, metalness: 0.8, roughness: 0.44, envMapIntensity: 0.85 }, 0xc0c8ff, 0.14);
        const hemp = paint({ color: 0x8a7450, roughness: 0.9 }, 0xfff0d0, 0.08);

        // ---- the stage floor: boards, traps, the apron beyond the proscenium ----
        const boards = new T.Mesh(new T.PlaneGeometry(11.6, 16), paint({ map: rep(boardTex, 6, 9), color: 0x8a6444 }, 0xffe0b0, 0.08));
        boards.rotation.x = -Math.PI / 2; boards.position.set(0, 0, 7.4); boards.receiveShadow = true; statics.add(boards);
        const seam = paint({ color: 0x1a100a, polygonOffset: true, polygonOffsetFactor: -2 });
        [[0, 3.6, 2.4, 1.2], [0, 6.4, 2.4, 1.2]].forEach(([x, z, w, d]) => {
          [[x, z - d / 2, w, 0.03], [x, z + d / 2, w, 0.03]].forEach(([a, b, ww, dd]) => solid(new T.BoxGeometry(ww, 0.004, dd), seam, a, 0.002, b, statics).castShadow = false);
          [[x - w / 2, z], [x + w / 2, z]].forEach(([a, b]) => solid(new T.BoxGeometry(0.03, 0.004, d), seam, a, 0.002, b, statics).castShadow = false);
        });
        const apron = new T.Mesh(new T.PlaneGeometry(9, 2.2), paint({ map: rep(boardTex, 5, 1.2), color: 0x6a4a34 }));
        apron.rotation.x = -Math.PI / 2; apron.position.set(0, 0, -1.7); statics.add(apron);

        // ---- the proscenium: a wall of dressed stone with a gilded frame round the opening, engaged columns, a pediment ----
        const PZ = -0.3;
        solid(new T.BoxGeometry(3.2, 13, 0.6), wallMat, -(OPEN + 1.6), 6.5, PZ, statics);
        solid(new T.BoxGeometry(3.2, 13, 0.6), wallMat, OPEN + 1.6, 6.5, PZ, statics);
        solid(new T.BoxGeometry(OPEN * 2, 13 - OPEN_H, 0.6), wallMat, 0, OPEN_H + (13 - OPEN_H) / 2, PZ, statics);
        [[-OPEN - 0.09, OPEN_H / 2, 0.18, OPEN_H + 0.18], [OPEN + 0.09, OPEN_H / 2, 0.18, OPEN_H + 0.18], [0, OPEN_H + 0.09, OPEN * 2 + 0.36, 0.18]].forEach(([x, y, w, h]) => solid(new T.BoxGeometry(w, h, 0.16), gold, x, y, 0.02, statics));
        [-1, 1].forEach((sd) => {
          try {
            const col = SC.props.column(paint, wallMat, { height: OPEN_H + 0.3, seed: 7 + sd });
            col.position.set(sd * (OPEN + 0.55), 0, 0.15); col.scale.setScalar(0.75); statics.add(col);
          } catch (e) {
            solid(new T.CylinderGeometry(0.22, 0.26, OPEN_H + 0.3, 16), wallMat, sd * (OPEN + 0.55), (OPEN_H + 0.3) / 2, 0.15, statics);
          }
        });
        // a carved band of the Order over the opening: eclipse discs in gold on dark stone
        const band = P.canvasTex(1024, 96, (c, w, h) => {
          c.fillStyle = '#2a201c'; c.fillRect(0, 0, w, h);
          c.strokeStyle = '#c9a050'; c.lineWidth = 4; c.strokeRect(6, 6, w - 12, h - 12);
          for (let i = 0; i < 9; i++) {
            const x = 60 + i * 113, y = h / 2;
            c.beginPath(); c.arc(x, y, 26, 0, Math.PI * 2); c.stroke();
            c.fillStyle = '#c9a050'; c.beginPath(); c.arc(x, y, 26, -Math.PI / 2, Math.PI / 2); c.fill();
            if (i < 8) { c.beginPath(); c.moveTo(x + 40, y); c.lineTo(x + 73, y); c.stroke(); }
          }
        });
        solid(new T.PlaneGeometry(OPEN * 2 + 0.4, 0.38), paint({ map: band, color: 0xffffff }, 0xffe0a0, 0.2), 0, OPEN_H + 0.5, 0.0, statics).castShadow = false;

        // ---- the fly tower: side walls, back wall, the gridiron, ropes and painted skies in the dark above ----
        solid(new T.BoxGeometry(0.5, 14, 16), sideMat, -6.05, 7, 7.4, statics);
        solid(new T.BoxGeometry(0.5, 14, 16), sideMat, 6.05, 7, 7.4, statics);
        solid(new T.BoxGeometry(12.6, 14, 0.5), sideMat, 0, 7, 15.4, statics);
        // a high window in the east wall: the moon comes through it
        const win = solid(new T.PlaneGeometry(1.2, 2.4), new T.MeshBasicMaterial({ color: 0x6a80b8, toneMapped: false }), 5.79, 10.2, 5.5, statics);
        win.rotation.y = -Math.PI / 2; win.castShadow = false;
        const beams = SC.beams ? SC.beams(scene, { count: 3, opacity: 0.07, x0: 1.5, dx: 1.6, y: 7.5, z: 5.5, tilt: 0.55 }) : null;
        const gridGeo = new T.BoxGeometry(11.6, 0.16, 0.12);
        const grid = new T.InstancedMesh(gridGeo, darkWood, 15);
        const m4 = new T.Matrix4();
        for (let i = 0; i < 15; i++) { m4.makeTranslation(0, 11.7, 0.3 + i * 0.75); grid.setMatrixAt(i, m4); }
        grid.castShadow = true; scene.add(grid);
        // painted drops hung high: a sky of clouds, and a sky of stars
        const cloudsTex = P.canvasTex(1024, 384, (c, w, h) => {
          const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a4a6a'); gr.addColorStop(1, '#7a7a90'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
          const r = P.rng(5);
          for (let i = 0; i < 26; i++) { const x = r() * w, y = h * (0.3 + r() * 0.6), s = 40 + r() * 90; const g2 = c.createRadialGradient(x, y, 0, x, y, s); g2.addColorStop(0, 'rgba(235,225,215,0.75)'); g2.addColorStop(1, 'rgba(235,225,215,0)'); c.fillStyle = g2; c.fillRect(x - s, y - s, s * 2, s * 2); }
          c.fillStyle = 'rgba(40,30,20,0.35)'; c.fillRect(0, h - 16, w, 16);
        });
        const starsTex = P.canvasTex(1024, 384, (c, w, h) => {
          c.fillStyle = '#141a34'; c.fillRect(0, 0, w, h);
          const r = P.rng(9);
          for (let i = 0; i < 220; i++) { c.fillStyle = 'rgba(255,240,200,' + (0.4 + r() * 0.6).toFixed(2) + ')'; c.beginPath(); c.arc(r() * w, r() * h, 0.8 + r() * 2.2, 0, Math.PI * 2); c.fill(); }
          c.strokeStyle = 'rgba(230,200,120,0.8)'; c.lineWidth = 3; c.beginPath(); c.arc(w * 0.72, h * 0.35, 46, 0, Math.PI * 2); c.stroke();
          c.fillStyle = 'rgba(230,200,120,0.85)'; c.beginPath(); c.arc(w * 0.72, h * 0.35, 46, -Math.PI / 2, Math.PI / 2); c.fill();
        });
        const drops = [[cloudsTex, 4.0, 8.4], [starsTex, 6.7, 9.0]].map(([tx, z, y]) => {
          const g = new T.Group(); g.position.set(0, y, z); scene.add(g);
          const cloth = solid(new T.PlaneGeometry(10.4, 3.9), paint({ map: tx, color: 0xffffff, side: T.DoubleSide }, 0xc0d0ff, 0.1), 0, 1.95, 0, g);
          cloth.castShadow = false;
          solid(new T.BoxGeometry(10.6, 0.1, 0.1), darkWood, 0, 0, 0, g);
          return g;
        });
        // the hanging ropes of the old scenery: still, mostly; they sway when the curtain jolts
        const decor = [];
        [[-5.2, 1.6], [-4.7, 3.4], [-5.4, 5.0], [4.9, 5.6], [5.3, 7.2], [-5.0, 7.8], [2.6, 8.6]].forEach(([x, z], i) => {
          const top = [x, 11.6, z], bot = [x + (i % 2 ? 0.25 : -0.2), 1.1 + (i % 3) * 0.6, z + 0.3];
          const r = SC.rope(hemp, top, bot, { segments: 10, radius: 0.016, slack: 1.03 });
          scene.add(r); decor.push(r);
        });
        // sandbags tied off on old lines, high up, like birds asleep
        [[-5.3, 7.2, 3.4], [5.2, 8.0, 6.0]].forEach(([x, y, z]) => { const s = SC.props.sack(paint); s.position.set(x, y, z); s.scale.setScalar(0.6); scene.add(s); });

        // ---- the auditorium beyond the curtain: crimson Venetian velvet seats, damask box tiers, a gilded chandelier ----
        const hall = new T.Group(); scene.add(hall);
        const seatMat = paint({ map: rep(SC.tex.velvet(0x66121e, 24), 1, 1), color: 0x9e2436, roughness: 0.9 }, 0xffc0a0, 0.1);
        const seats = new T.InstancedMesh(new T.BoxGeometry(0.46, 0.55, 0.12), seatMat, 14 * 9);
        let si = 0;
        for (let row = 0; row < 9; row++) for (let c = 0; c < 14; c++) {
          m4.makeTranslation(-3.6 + c * 0.55 + (row % 2) * 0.27, -0.55 + row * 0.24, -3.4 - row * 0.9); seats.setMatrixAt(si++, m4);
        }
        hall.add(seats);
        const rake = new T.Mesh(new T.PlaneGeometry(10, 9.5), paint({ color: 0x241818 }));
        rake.rotation.x = -Math.PI / 2 + Math.atan(0.24 / 0.9); rake.position.set(0, -0.2, -7.3); hall.add(rake);
        const tierMat = paint({ map: rep(SC.tex.damask(0x46121a, 0xc8a050, 24), 4, 1), color: 0x7a3a40, roughness: 0.65 }, 0xffc890, 0.12);
        [-1, 1].forEach((sd) => [2.2, 3.8].forEach((y) => {
          solid(new T.BoxGeometry(0.5, 0.9, 9), tierMat, sd * 5.6, y, -8, hall).castShadow = false;
          solid(new T.BoxGeometry(0.08, 0.08, 9), gold, sd * 5.33, y + 0.45, -8, hall).castShadow = false;
        }));
        solid(new T.BoxGeometry(12, 9, 0.4), paint({ color: 0x1a1214 }), 0, 3.5, -12.6, hall).castShadow = false;
        const chand = new T.Group(); chand.position.set(0, 6.4, -7.5); hall.add(chand);
        solid(new T.TorusGeometry(0.9, 0.045, 10, 36), gold, 0, 0, 0, chand).rotation.x = Math.PI / 2;
        solid(new T.TorusGeometry(0.45, 0.03, 8, 28), gold, 0, 0.35, 0, chand).rotation.x = Math.PI / 2;
        solid(new T.LatheGeometry([[0.01, -0.45], [0.12, -0.22], [0.06, 0.0], [0.18, 0.25], [0.05, 0.52], [0.001, 0.62]].map((q) => new T.Vector2(q[0], q[1])), 16), gold, 0, 0.1, 0, chand);
        solid(new T.CylinderGeometry(0.014, 0.014, 5, 6), iron, 0, 2.5, 0, chand);
        const candles = [];
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const s = glow(0xffd090, 0); s.scale.set(0.35, 0.35, 1); s.position.set(Math.cos(a) * 0.9, 0.12, Math.sin(a) * 0.9); chand.add(s); candles.push(s); }
        const hallLight = new T.PointLight(0xffc890, 0, 18, 1.4); hallLight.position.set(0, 5.6, -6.5); hall.add(hallLight);
        const hallGlow = new T.PointLight(0x5060a0, 0.35, 12, 1.6); hallGlow.position.set(0, 2.5, -4); hall.add(hallGlow);

        // ---- the iron curtain: riveted plates, ribs, the bronze plate of its weight; it slides in iron guides ----
        const ironTex = P.canvasTex(1024, 1024, (c, w, h) => {
          // dark iron plates, rust in the seams, a faded painted border and the eclipse of the Order in the middle
          c.fillStyle = '#26221f'; c.fillRect(0, 0, w, h);
          const r = P.rng(21);
          for (let i = 0; i < 220; i++) { const x = r() * w, y = r() * h, s = 20 + r() * 80; const g2 = c.createRadialGradient(x, y, 0, x, y, s); g2.addColorStop(0, r() < 0.5 ? 'rgba(96,52,30,0.32)' : 'rgba(12,12,14,0.4)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(x - s, y - s, s * 2, s * 2); }
          for (let i = 0; i < 60; i++) { const x = r() * w; c.strokeStyle = 'rgba(110,58,28,0.22)'; c.lineWidth = 2 + r() * 5; c.beginPath(); c.moveTo(x, r() * h * 0.6); c.lineTo(x + (r() - 0.5) * 8, h); c.stroke(); }
          c.strokeStyle = 'rgba(6,6,8,0.85)'; c.lineWidth = 6;
          for (let k = 1; k < 3; k++) { c.beginPath(); c.moveTo(k * w / 3, 0); c.lineTo(k * w / 3, h); c.stroke(); }
          for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(0, k * h / 4); c.lineTo(w, k * h / 4); c.stroke(); }
          c.fillStyle = 'rgba(120,108,96,0.45)';
          for (let k = 0; k <= 3; k++) for (let q = 0; q < 16; q++) { c.beginPath(); c.arc(k * w / 3 + (k ? -10 : 10), q * h / 16 + 16, 3.2, 0, Math.PI * 2); c.fill(); }
          for (let k = 0; k <= 4; k++) for (let q = 0; q < 20; q++) { c.beginPath(); c.arc(q * w / 20 + 18, k * h / 4 + (k ? -10 : 10), 3.2, 0, Math.PI * 2); c.fill(); }
          c.strokeStyle = 'rgba(176,132,60,0.55)'; c.lineWidth = 10; c.strokeRect(34, 34, w - 68, h - 68);
          c.strokeStyle = 'rgba(176,132,60,0.3)'; c.lineWidth = 3; c.strokeRect(58, 58, w - 116, h - 116);
          const cx = w / 2, cy = h * 0.6, R0 = 130;
          c.strokeStyle = 'rgba(190,146,70,0.6)'; c.lineWidth = 9; c.beginPath(); c.arc(cx, cy, R0, 0, Math.PI * 2); c.stroke();
          c.fillStyle = 'rgba(190,146,70,0.42)'; c.beginPath(); c.arc(cx, cy, R0 - 18, -Math.PI / 2, Math.PI / 2); c.fill();
          c.lineWidth = 3; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; c.beginPath(); c.moveTo(cx + Math.cos(a) * (R0 + 16), cy + Math.sin(a) * (R0 + 16)); c.lineTo(cx + Math.cos(a) * (R0 + (i % 2 ? 34 : 52)), cy + Math.sin(a) * (R0 + (i % 2 ? 34 : 52))); c.stroke(); }
        });
        
        const curtain = new T.Group(); curtain.position.set(0, BOTTOM0, CURT_Z); scene.add(curtain);
        const curtMat = paint({ map: ironTex, normalMap: ironKit.normal, roughnessMap: ironKit.rough, color: 0xd8d0c8, metalness: 0.62, roughness: 0.48, envMapIntensity: 0.85 }, 0xffd8a0, 0.12);
        const ribMat = paint({ map: ironKit.map, color: 0x32302e, metalness: 0.78, roughness: 0.46, envMapIntensity: 0.8 }, 0xffd8a0, 0.14);
        solid(new T.BoxGeometry(OPEN * 2 + 0.3, CURT_H, 0.12), curtMat, 0, CURT_H / 2, 0, curtain);
        const ribs = new T.InstancedMesh(new T.BoxGeometry(OPEN * 2 + 0.34, 0.09, 0.07), ribMat, 3);
        [0.05, 2.92, 5.72].forEach((y, i) => { m4.makeTranslation(0, y, 0.08); ribs.setMatrixAt(i, m4); });
        ribs.castShadow = true; curtain.add(ribs);
        solid(new T.BoxGeometry(OPEN * 2 + 0.4, 0.14, 0.18), iron, 0, CURT_H + 0.05, 0, curtain);
        const plateTex = P.canvasTex(512, 320, (c, w, h) => {
          const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#8a6430'); gr.addColorStop(0.5, '#c8a050'); gr.addColorStop(1, '#7a5428');
          c.fillStyle = gr; c.fillRect(0, 0, w, h);
          c.strokeStyle = '#4a3014'; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, h - 28);
          c.strokeStyle = '#f0d890'; c.lineWidth = 3; c.strokeRect(30, 30, w - 60, h - 60);
          c.font = '700 160px Cinzel, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillStyle = '#f8e4a8'; c.fillText('XIV', w / 2 + 3, h / 2 + 12);
          c.fillStyle = '#3a240c'; c.fillText('XIV', w / 2, h / 2 + 8);
          c.fillStyle = '#3a240c'; [[40, 40], [w - 40, 40], [40, h - 40], [w - 40, h - 40]].forEach(([x, y]) => { c.beginPath(); c.arc(x, y, 8, 0, Math.PI * 2); c.fill(); });
        });
        const plateMat = new T.MeshStandardMaterial({ map: plateTex, normalMap: bronzeKit.normal, roughnessMap: bronzeKit.rough, metalness: 0.8, roughness: 0.3, emissive: 0xffffff, emissiveMap: plateTex, emissiveIntensity: 0.24, envMapIntensity: 0.95 });
        const plate = solid(new T.BoxGeometry(0.96, 0.6, 0.04), [iron, iron, iron, iron, plateMat, iron], 0, 0.78, 0.09, curtain);
        const plateGlow = glow(0xffd890, 0); plateGlow.scale.set(1.25, 0.8, 1); plateGlow.position.set(0, 0.78, 0.2); curtain.add(plateGlow);
        [-1, 1].forEach((sd) => solid(new T.BoxGeometry(0.14, OPEN_H + 0.4, 0.34), iron, sd * (OPEN + 0.2), (OPEN_H + 0.4) / 2, CURT_Z, statics));
        // the sill under the curtain: a stone threshold, and a slot hidden in it
        solid(new T.BoxGeometry(OPEN * 2 + 0.6, 0.06, 0.5), paint({ color: 0x4e4842 }, 0xffe8c0, 0.06), 0, 0.03, CURT_Z + 0.05, statics);
        const slot = new T.Group(); slot.position.set(0, 0.061, CURT_Z + 0.52); scene.add(slot);
        const lid = solid(new T.BoxGeometry(0.7, 0.03, 0.34), paint({ color: 0x5a544c }), 0, 0, 0, slot);
        const velvet = solid(new T.BoxGeometry(0.62, 0.02, 0.28), paint({ color: 0x3a3840 }, 0xe0e0ff, 0.12), 0, -0.005, 0, slot);
        velvet.visible = false;
        let shard = null;
        const D = window.STAGE_MIRROR;
        if (D && D.shards && D.shards[4]) {
          const pts = D.shards[4].points, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
          const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, sc = 0.4 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
          const shape = new T.Shape(pts.map((p) => new T.Vector2((p[0] - cx) * sc, -(p[1] - cy) * sc)));
          const shardTex = P.canvasTex(256, 256, (c, w) => {
            const gr = c.createLinearGradient(0, 0, w, w); gr.addColorStop(0, '#4a2a18'); gr.addColorStop(0.6, '#2a1430'); gr.addColorStop(1, '#120a1c');
            c.fillStyle = gr; c.fillRect(0, 0, w, w);
            c.fillStyle = '#f4eee2';
            for (let k = 0; k < 5; k++) c.fillRect(w * (0.28 + k * 0.04), w * (0.86 - k * 0.1), w * (0.44 - k * 0.08), w * 0.08);
            const g2 = c.createRadialGradient(w * 0.5, w * 0.2, 0, w * 0.5, w * 0.2, w * 0.2); g2.addColorStop(0, 'rgba(255,230,160,1)'); g2.addColorStop(1, 'rgba(255,230,160,0)');
            c.fillStyle = g2; c.fillRect(0, 0, w, w * 0.5);
            c.strokeStyle = '#f6e3b0'; c.lineWidth = 4; c.beginPath(); c.moveTo(w * 0.5, 0); c.lineTo(w * 0.5, w * 0.14); c.stroke();
          });
          const geo = new T.ShapeGeometry(shape);
          const pa = geo.attributes.position, uv = new Float32Array(pa.count * 2);
          for (let i = 0; i < pa.count; i++) { uv[i * 2] = pa.getX(i) / 0.4 + 0.5; uv[i * 2 + 1] = pa.getY(i) / 0.4 + 0.5; }
          geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
          let shardMap = shardTex;
          try {
            const ph = window.StageMirror && typeof window.StageMirror.photo === 'function' ? window.StageMirror.photo(4, false) : null;
            if (ph && ph.href && ph.width && ph.height) {
              for (let i = 0; i < pa.count; i++) { uv[i * 2] = (pa.getX(i) / sc + cx - ph.x) / ph.width; uv[i * 2 + 1] = 1 - (-pa.getY(i) / sc + cy - ph.y) / ph.height; }
              geo.attributes.uv.needsUpdate = true;
              shardMap = new T.TextureLoader().load(ph.href);
              shardMap.encoding = T.sRGBEncoding;
            }
          } catch (e) { shardMap = shardTex; }
          shard = new T.Mesh(geo, new T.MeshStandardMaterial({ map: shardMap, roughness: 0.1, metalness: 0.3, emissive: 0xffffff, emissiveMap: shardMap, emissiveIntensity: 0.4, side: T.DoubleSide }));
          shard.rotation.x = -Math.PI / 2 + 0.7; shard.position.set(0, 0.12, 0);
          shard.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(shape.getPoints().map((v) => new T.Vector3(v.x, v.y, 0.002))), new T.LineBasicMaterial({ color: 0xf7dc8c, toneMapped: false })));
          shard.visible = false; slot.add(shard);
        }
        const slotGlow = glow(0xf7dc8c, 0); slotGlow.scale.set(0.8, 0.6, 1); slotGlow.position.set(0, 0.16, -0.08); slot.add(slotGlow);

        // ---- the tie-beam across the stage with its four boxwood pulleys; the work lamp; the drum and its pawl ----
        solid(new T.BoxGeometry(OPEN * 2 + 1.6, 0.34, 0.4), oak, 0, BEAM_Y, BEAM_Z, statics);
        const box = paint({ color: 0x4a3420 }, 0xffe0b0, 0.05);
        const beamSheaveGeo = new T.LatheGeometry([[0.02, -0.036], [0.145, -0.036], [0.145, -0.018], [0.115, 0], [0.145, 0.018], [0.145, 0.036], [0.02, 0.036]].map((q) => new T.Vector2(q[0], q[1])), 24);
        beamSheaveGeo.rotateX(Math.PI / 2);
        const sheaves = [-2.4, -0.8, 0.8, 2.4].map((x) => {
          const s = solid(beamSheaveGeo, box, x, BEAM_Y + 0.3, BEAM_Z, scene);
          solid(new T.CylinderGeometry(0.022, 0.022, 0.1, 10), brass, x, BEAM_Y + 0.3, BEAM_Z, statics).rotation.x = Math.PI / 2;
          [-1, 1].forEach((sd) => solid(new T.BoxGeometry(0.04, 0.4, 0.04), iron, x + sd * 0.12, BEAM_Y + 0.3, BEAM_Z, statics));
          return s;
        });
        [-1, 1].forEach((sd) => solid(new T.BoxGeometry(0.2, 0.2, 2.2), oak, sd * (OPEN + 0.6), BEAM_Y, BEAM_Z - 0.8, statics));
        const lamp = new T.Group(); lamp.position.set(-0.7, 5.75, 1.75); scene.add(lamp);
        solid(new T.CylinderGeometry(0.005, 0.005, 0.4, 6), iron, 0, 0.32, -0.3, lamp).rotation.x = 0.9;
        const lampGlass = new T.Mesh(new T.CylinderGeometry(0.085, 0.098, 0.18, 16, 1, true), new T.MeshPhysicalMaterial({ color: 0xffe8c0, transparent: true, opacity: 0.42, roughness: 0.08, clearcoat: 1, side: T.DoubleSide }));
        lamp.add(lampGlass);
        solid(new T.LatheGeometry([[0.001, -0.13], [0.07, -0.13], [0.105, -0.09], [0.1, -0.07], [0.001, -0.07]].map((q) => new T.Vector2(q[0], q[1])), 16), brass, 0, 0, 0, lamp);
        solid(new T.LatheGeometry([[0.13, 0.08], [0.09, 0.12], [0.035, 0.19], [0.015, 0.22], [0.001, 0.23]].map((q) => new T.Vector2(q[0], q[1])), 16), brass, 0, 0, 0, lamp);
        const lampFlame = glow(0xffc070, 0.85); lampFlame.scale.set(0.35, 0.35, 1); lamp.add(lampFlame);
        const drum = new T.Group(); drum.position.set(DRUM[0], DRUM[1], DRUM[2] + 0.2); scene.add(drum);
        const drumBody = solid(new T.CylinderGeometry(0.2, 0.2, 0.28, 24), iron, 0, 0, 0, drum); drumBody.rotation.x = Math.PI / 2;
        const teeth = new T.InstancedMesh(new T.BoxGeometry(0.05, 0.06, 0.26), iron, 16);
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; m4.makeRotationZ(a); m4.setPosition(Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0); teeth.setMatrixAt(i, m4); }
        drum.add(teeth);
        const pawlPivot = new T.Group(); pawlPivot.position.set(DRUM[0] + 0.36, DRUM[1] + 0.26, DRUM[2] + 0.2); scene.add(pawlPivot);
        const pawlMat = paint({ map: ironKit.map, color: 0x62626c, metalness: 0.78, roughness: 0.38, emissive: 0x000000, envMapIntensity: 0.9 }, 0xc0c8ff, 0.2);
        solid(new T.BoxGeometry(0.34, 0.06, 0.08), pawlMat, -0.15, -0.05, 0, pawlPivot).rotation.z = 0.5;
        solid(new T.SphereGeometry(0.04, 10, 8), brass, 0, 0, 0, pawlPivot);
        const drumGlow = glow(0xffd890, 0); drumGlow.scale.set(0.9, 0.9, 1); drumGlow.position.z = 0.2; drum.add(drumGlow);

        // ---- the clinometer: a graduated bronze arc on a star pivot, turned by the drum; the plumb-bob hangs on its line ----
        const dialTex = P.canvasTex(1024, 560, (c, w, h) => {
          const cx = w / 2, cy = 40, R = 480;
          c.clearRect(0, 0, w, h);
          // a bronze sector from a little before 0 to a little past 90: the graduated arc of the clinometer, darker inside
          const A0 = -10 * Math.PI / 180, A1 = 100 * Math.PI / 180;
          const sector = () => { c.beginPath(); c.moveTo(cx, cy); for (let k = 0; k <= 60; k++) { const a = A0 + (A1 - A0) * k / 60; c.lineTo(cx + Math.sin(a) * R, cy + Math.cos(a) * R); } c.closePath(); };
          const gr = c.createRadialGradient(cx, cy, 40, cx, cy, R);
          gr.addColorStop(0, 'rgba(58,38,18,0.96)'); gr.addColorStop(0.66, 'rgba(78,52,24,0.96)'); gr.addColorStop(0.67, 'rgba(176,130,60,1)'); gr.addColorStop(1, 'rgba(214,168,90,1)');
          c.fillStyle = gr; sector(); c.fill();
          c.strokeStyle = '#3a2410'; c.lineWidth = 7; c.stroke();
          // engraved spokes and rings inside, for the look of a graver's tool
          c.strokeStyle = 'rgba(232,196,120,0.35)'; c.lineWidth = 2.5;
          [150, 230].forEach((rr) => { c.beginPath(); for (let k = 0; k <= 40; k++) { const a = A0 + (A1 - A0) * k / 40; (k ? c.lineTo : c.moveTo).call(c, cx + Math.sin(a) * rr, cy + Math.cos(a) * rr); } c.stroke(); });
          for (let v = 0; v <= 90; v += 30) { const a = v * Math.PI / 180; c.beginPath(); c.moveTo(cx + Math.sin(a) * 60, cy + Math.cos(a) * 60); c.lineTo(cx + Math.sin(a) * 300, cy + Math.cos(a) * 300); c.stroke(); }
          // degrees: a mark every two, a long one every ten, a number every twenty
          c.lineCap = 'round';
          for (let v = 0; v <= 90; v += 2) {
            const a = v * Math.PI / 180, long = v % 10 === 0, r0 = long ? R - 86 : R - 46;
            c.strokeStyle = long ? '#1c1008' : 'rgba(32,18,10,0.85)'; c.lineWidth = long ? 8 : 4;
            c.beginPath(); c.moveTo(cx + Math.sin(a) * (R - 10), cy + Math.cos(a) * (R - 10)); c.lineTo(cx + Math.sin(a) * r0, cy + Math.cos(a) * r0); c.stroke();
            if (v % 20 === 0) {
              c.save(); c.translate(cx + Math.sin(a) * (R - 126), cy + Math.cos(a) * (R - 126)); c.rotate(-a);
              c.font = '700 56px Cinzel, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
              c.fillStyle = '#f6dfa0'; c.fillText(String(v), 0, 0); c.restore();
            }
          }
        });
        const dial = new T.Group(); dial.position.set(PIVOT[0], PIVOT[1], PIVOT[2]); dial.scale.setScalar(DIAL_K); scene.add(dial);
        const dialFace = new T.Mesh(new T.PlaneGeometry(1.9, 1.04), new T.MeshStandardMaterial({ map: dialTex, transparent: true, alphaTest: 0.05, metalness: 0.45, roughness: 0.4, emissive: 0xffffff, emissiveMap: dialTex, emissiveIntensity: 0.32, side: T.DoubleSide }));
        dialFace.position.y = -(0.52 - 40 / 560 * 1.04); dial.add(dialFace);
        const rim = solid(new T.TorusGeometry(DIAL_R * 0.94, 0.026, 8, 40, Math.PI * 110 / 180), brass, 0, 0, -0.01, dial); rim.rotation.z = -Math.PI / 2 - 10 * Math.PI / 180;
        const star = new T.Shape();
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 0.045 : 0.11; (i ? star.lineTo : star.moveTo).call(star, Math.cos(a) * r, Math.sin(a) * r); }
        const rosette = solid(new T.ExtrudeGeometry(star, { depth: 0.03, bevelEnabled: false }), gold, PIVOT[0], PIVOT[1], PIVOT[2] + 0.03, scene); rosette.scale.setScalar(DIAL_K);
        rosette.castShadow = false;
        const stillGeo = new T.RingGeometry(0.13, 0.17, 48, 1);
        const stillMat = new T.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0.95, toneMapped: false, side: T.DoubleSide });
        const stillRing = new T.Mesh(stillGeo, stillMat); stillRing.scale.setScalar(DIAL_K); stillRing.position.set(PIVOT[0], PIVOT[1], PIVOT[2] + 0.07); stillRing.rotation.z = Math.PI / 2; scene.add(stillRing);
        const starGlow = glow(0xffd890, 0); starGlow.scale.set(0.8, 0.8, 1); starGlow.position.set(PIVOT[0], PIVOT[1], PIVOT[2] + 0.1); scene.add(starGlow);
        const bob = new T.Group(); bob.position.set(PIVOT[0], PIVOT[1], PIVOT[2] + 0.06); bob.scale.setScalar(DIAL_K); scene.add(bob);
        const lineMat = new T.MeshBasicMaterial({ color: 0x1a1410 });
        solid(new T.CylinderGeometry(0.006, 0.006, BOB_L, 5), lineMat, 0, -BOB_L / 2, 0, bob).castShadow = false;
        const bobBody = new T.Group(); bobBody.position.y = -BOB_L; bob.add(bobBody);
        solid(new T.ConeGeometry(0.055, 0.14, 16), brass, 0, -0.07, 0, bobBody).rotation.x = Math.PI;
        solid(new T.SphereGeometry(0.056, 16, 10), brass, 0, 0, 0, bobBody);
        solid(new T.CylinderGeometry(0.02, 0.03, 0.04, 10), brass, 0, 0.05, 0, bobBody);
        // the shaft from the levelling wheel up to the drum
        const shaftA = new T.Vector3(WHEEL[0] + 0.2, WHEEL[1] + 0.3, WHEEL[2] - 0.15), shaftB = new T.Vector3(DRUM[0] + 0.05, DRUM[1] - 0.2, DRUM[2] + 0.2);
        const shaft = solid(new T.CylinderGeometry(0.025, 0.025, shaftA.distanceTo(shaftB), 8), iron, 0, 0, 0, statics);
        shaft.position.copy(shaftA).add(shaftB).multiplyScalar(0.5);
        shaft.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), shaftB.clone().sub(shaftA).normalize());

        // ---- the levelling wheel: an iron handwheel with brass grips on a capstan post ----
        const wheelPost = new T.Group(); wheelPost.position.set(WHEEL[0], 0, WHEEL[2]); scene.add(wheelPost);
        solid(new T.BoxGeometry(0.22, WHEEL[1], 0.22), oak, 0, WHEEL[1] / 2, -0.12, wheelPost);
        solid(new T.BoxGeometry(0.42, 0.08, 0.42), oak, 0, 0.04, -0.12, wheelPost);
        const wheel = new T.Group(); wheel.position.set(0, WHEEL[1], 0.02); wheelPost.add(wheel);
        const wheelMat = paint({ map: ironKit.map, color: 0x464652, metalness: 0.78, roughness: 0.4, emissive: 0x000000, envMapIntensity: 0.85 }, 0xd0d8ff, 0.24);
        solid(new T.TorusGeometry(0.42, 0.036, 12, 44), wheelMat, 0, 0, 0, wheel);
        for (let i = 0; i < 6; i++) { const s = solid(new T.BoxGeometry(0.03, 0.82, 0.03), wheelMat, 0, 0, 0, wheel); s.rotation.z = i * Math.PI / 6; }
        solid(new T.LatheGeometry([[0.001, -0.07], [0.065, -0.07], [0.085, -0.02], [0.085, 0.02], [0.055, 0.07], [0.001, 0.085]].map((q) => new T.Vector2(q[0], q[1])), 16), brass, 0, 0, 0, wheel).rotation.x = Math.PI / 2;
        const gripGeo = new T.LatheGeometry([[0.001, -0.08], [0.018, -0.08], [0.028, 0.0], [0.022, 0.07], [0.001, 0.08]].map((q) => new T.Vector2(q[0], q[1])), 12); gripGeo.rotateX(Math.PI / 2);
        for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; solid(gripGeo, oak, Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.08, wheel); }
        const wheelHit = new T.Mesh(new T.CircleGeometry(0.5, 20), new T.MeshBasicMaterial({ visible: false }));
        wheelHit.position.z = 0.05; wheel.add(wheelHit);

        // ---- the west cradle: an oak frame on iron rails over its well; ropes up over the west head block ----
        [-0.5, 0.5].forEach((dx) => solid(new T.BoxGeometry(0.07, 11.4, 0.07), iron, CRADLE[0] + dx, 5.7, CRADLE[2] - 0.32, statics));
        const well = solid(new T.BoxGeometry(1.2, 0.01, 0.8), new T.MeshBasicMaterial({ color: 0x050304 }), CRADLE[0], 0.006, CRADLE[2], statics); well.castShadow = false;
        const cradle = new T.Group(); cradle.position.set(CRADLE[0], CRADLE[1], CRADLE[2]); scene.add(cradle);
        const cradleMat = paint({ map: oakTex, color: 0xa07850, emissive: 0x000000 }, 0xffd8a0, 0.2);
        [-0.46, 0.46].forEach((dx) => solid(new T.BoxGeometry(0.08, 1.4, 0.08), cradleMat, dx, 0.7, 0, cradle));
        solid(new T.BoxGeometry(1.0, 0.08, 0.5), cradleMat, 0, 0.0, 0, cradle);
        solid(new T.BoxGeometry(1.0, 0.26, 0.1), cradleMat, 0, 1.4, 0, cradle);
        solid(new T.BoxGeometry(1.0, 0.06, 0.06), cradleMat, 0, 0.72, -0.22, cradle);
        const chalkTex = P.canvasTex(512, 128, (c, w, h) => {
          c.clearRect(0, 0, w, h);
          c.fillStyle = 'rgba(245,240,228,0.92)'; c.font = '600 54px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('III · III · III · V', w / 2, h * 0.38);
          c.font = 'italic 34px Georgia, serif'; c.fillText('A. 1970', w / 2, h * 0.8);
        });
        const chalk = new T.Mesh(new T.PlaneGeometry(0.9, 0.225), new T.MeshBasicMaterial({ map: chalkTex, transparent: true, opacity: 0, depthWrite: false }));
        chalk.position.set(0, 1.4, 0.052); cradle.add(chalk);
        const cradleGlow = glow(0xffd890, 0); cradleGlow.scale.set(1.8, 2.2, 1); cradleGlow.position.set(0, 0.7, 0.1); cradle.add(cradleGlow);
        const cradleHit = new T.Mesh(new T.BoxGeometry(1.1, 1.5, 0.7), new T.MeshBasicMaterial({ visible: false })); cradleHit.position.y = 0.7; cradle.add(cradleHit);
        const headBlock = solid(new T.CylinderGeometry(0.22, 0.22, 0.12, 20), box, CRADLE[0] + 0.4, 11.3, CRADLE[2] - 0.2, scene); headBlock.rotation.x = Math.PI / 2;
        const loftBlock = solid(new T.CylinderGeometry(0.16, 0.16, 0.1, 16), box, -1.6, 11.3, CURT_Z, scene); loftBlock.rotation.x = Math.PI / 2;
        // straight lines between moving points (the west lines and the six east lines)
        const unitY = new T.Vector3(0, 1, 0), va = new T.Vector3(), vb = new T.Vector3();
        const lineGeo = new T.CylinderGeometry(0.018, 0.018, 1, 6); lineGeo.translate(0, 0.5, 0);
        function span(mesh, a, b) {
          va.set(a[0], a[1], a[2]); vb.set(b[0], b[1], b[2]).sub(va);
          const L = vb.length(); mesh.position.copy(va); mesh.scale.set(1, Math.max(0.001, L), 1);
          mesh.quaternion.setFromUnitVectors(unitY, vb.normalize());
        }
        const westLines = [0, 1, 2].map(() => { const m = new T.Mesh(lineGeo, hemp); m.castShadow = true; scene.add(m); return m; });

        // ---- the east fly gallery: a timber balcony on the east wall, a pin rail, the six east lines, the Ashes ----
        const gal = new T.Group(); scene.add(gal);
        solid(new T.BoxGeometry(GALLERY.x1 - GALLERY.x0 + 0.3, 0.16, GALLERY.z1 - GALLERY.z0), darkWood, (GALLERY.x0 + GALLERY.x1) / 2 + 0.15, GALLERY.y - 0.08, (GALLERY.z0 + GALLERY.z1) / 2, gal);
        const balusters = new T.InstancedMesh(new T.CylinderGeometry(0.025, 0.03, 0.9, 6), darkWood, 18);
        for (let i = 0; i < 18; i++) { m4.makeTranslation(GALLERY.x0, GALLERY.y + 0.45, GALLERY.z0 + 0.15 + i * (GALLERY.z1 - GALLERY.z0 - 0.3) / 17); balusters.setMatrixAt(i, m4); }
        balusters.castShadow = true; gal.add(balusters);
        solid(new T.BoxGeometry(0.12, 0.1, GALLERY.z1 - GALLERY.z0), oak, GALLERY.x0, GALLERY.y + 0.92, (GALLERY.z0 + GALLERY.z1) / 2, gal);
        solid(new T.BoxGeometry(0.16, 0.16, 2.0), oak, PIN.x, PIN.y, 1.2, gal);
        [[GALLERY.x0 + 0.1, 0.1], [GALLERY.x0 + 0.1, 4.3]].forEach(([x, z]) => solid(new T.BoxGeometry(0.16, GALLERY.y, 0.16), darkWood, x, GALLERY.y / 2, z, gal));
        const pins = new T.InstancedMesh(new T.CylinderGeometry(0.018, 0.022, 0.3, 6), brass, 6);
        const EAST = [];
        for (let i = 0; i < 6; i++) {
          const z = 0.45 + i * 0.27;
          m4.makeTranslation(PIN.x, PIN.y + 0.05, z); pins.setMatrixAt(i, m4);
          EAST.push({ bottom: [PIN.x - 0.02, PIN.y + 0.12, z], top: [3.3 - i * 0.12, 11.5, 0.3 + i * 0.05] });
        }
        gal.add(pins);
        // each east line has its own hemp, so only the next one to go can smoulder like a fuse while the knife comes to it
        const eastLines = EAST.map(() => { const m = new T.Mesh(lineGeo, paint({ color: 0x8a7450, emissive: 0x000000 }, 0xfff0d0, 0.08)); m.castShadow = true; scene.add(m); return m; });
        const nextGlow = glow(0xff7a3a, 0); nextGlow.scale.set(0.55, 0.55, 1); scene.add(nextGlow);
        const eastStubs = EAST.map((e) => { const m = new T.Mesh(lineGeo, hemp); span(m, e.bottom, [e.bottom[0] + 0.03, e.bottom[1] + 0.25, e.bottom[2]]); m.visible = false; scene.add(m); return m; });
        let ashFire = null;
        try { ashFire = SC.props.brazier(paint, { height: 0.85, intensity: 1.4, range: 7 }); ashFire.position.set(5.2, GALLERY.y, 3.9); ashFire.scale.setScalar(0.8); scene.add(ashFire); } catch (e) { ashFire = null; }
        const raiders = [[4.35, 0.9, 61, 0x3a3634], [4.9, 2.15, 67, 0x2a2624], [4.5, 3.3, 73, 0x4a4440]].map(([x, z, seed, robe], n) => {
          let g = null;
          try { g = SC.chars.raider(paint, { robe, wrap: 0x1c1a1a, sash: n === 1 ? 0x2a2a2a : 0x5a1e14, seed }); } catch (e) { g = null; }
          if (!g) g = new T.Group();
          g.position.set(x, GALLERY.y, z);
          g.rotation.y = faceYaw(-1, 0.15);
          g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          scene.add(g);
          return { g, home: [x, z], ph: n * 1.9 };
        });
        raiders.forEach((r) => r.g.traverse((o) => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.transparent = true; } }));
        // the cutter's knife; the chief's mask of soot, the circle cut by a line
        const knife = new T.Group();
        solid(new T.BoxGeometry(0.02, 0.2, 0.05), paint({ color: 0xd0d4dc, metalness: 0.8, roughness: 0.2 }, 0xffffff, 0.5), 0, 0.12, 0, knife).castShadow = false;
        if (raiders[0].g.userData && raiders[0].g.userData.hold) raiders[0].g.userData.hold.add(knife);
        const maskTex = P.canvasTex(128, 128, (c, w) => {
          c.fillStyle = '#1e1a18'; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 2, 0, Math.PI * 2); c.fill();
          c.strokeStyle = '#d8d0c0'; c.lineWidth = 5; c.beginPath(); c.arc(w / 2, w * 0.52, w * 0.26, 0, Math.PI * 2); c.stroke();
          c.beginPath(); c.moveTo(w * 0.18, w * 0.52); c.lineTo(w * 0.82, w * 0.52); c.stroke();
          c.fillStyle = '#000'; c.fillRect(w * 0.3, w * 0.34, w * 0.13, w * 0.06); c.fillRect(w * 0.57, w * 0.34, w * 0.13, w * 0.06);
        });
        const chiefHead = raiders[1].g.userData && raiders[1].g.userData.head;
        if (chiefHead) {
          const mask = new T.Mesh(new T.CircleGeometry(0.12, 24), new T.MeshBasicMaterial({ map: maskTex, transparent: true }));
          mask.position.set(0, 0.0, -0.135); mask.rotation.y = Math.PI; chiefHead.add(mask);
        }

        // ---- the weights: five sandbags stamped III, three iron ingots stamped V ----
        const stamp = (t) => P.canvasTex(128, 96, (c, w, h) => { c.clearRect(0, 0, w, h); c.font = '700 70px Cinzel, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(40,24,10,0.95)'; c.fillText(t, w / 2, h / 2 + 4); });
        const stampIII = stamp('III'), stampV = P.canvasTex(128, 96, (c, w, h) => { c.clearRect(0, 0, w, h); c.font = '700 74px Cinzel, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = 'rgba(236,232,222,0.95)'; c.fillText('V', w / 2, h / 2 + 4); });
        const burlap = P.canvasTex(128, 128, (c, w, h) => {
          c.fillStyle = '#8c7048'; c.fillRect(0, 0, w, h);
          for (let k = 0; k < w; k += 4) { c.fillStyle = k % 8 ? 'rgba(60,40,20,0.18)' : 'rgba(220,190,140,0.14)'; c.fillRect(k, 0, 2, h); c.fillRect(0, k, w, 2); }
          for (let k = 0; k < 220; k++) { c.fillStyle = 'rgba(40,26,12,' + (0.05 + Math.random() * 0.12).toFixed(2) + ')'; c.fillRect(Math.random() * w, Math.random() * h, 3, 1); }
        });
        burlap.wrapS = burlap.wrapT = T.RepeatWrapping; burlap.repeat.set(3, 2);
        const burlapMat = paint({ map: burlap, color: 0xb09670 }, 0xfff0d0, 0.08), cordMat = paint({ color: 0x4a2e16 });
        const weights = [];
        SACK_HOME.forEach(([x, z], i) => {
          // a squat canvas pillow with a tied neck: fine weave, no stripes, so it reads as a sandbag and not a bulb
          const g = new T.Group();
          const pillow = new T.SphereGeometry(0.2, 22, 14), pp = pillow.attributes.position;
          for (let k = 0; k < pp.count; k++) { const y = pp.getY(k); if (y < -0.12) pp.setY(k, -0.12 + (y + 0.12) * 0.25); }
          pillow.computeVertexNormals();
          const bag = new T.Mesh(pillow, burlapMat); bag.scale.set(1, 0.7, 0.8); bag.position.y = 0.105; bag.castShadow = true; bag.receiveShadow = true; g.add(bag);
          const neck = new T.Mesh(new T.CylinderGeometry(0.022, 0.04, 0.06, 10), burlapMat); neck.position.y = 0.255; g.add(neck);
          const tuft = new T.Mesh(new T.ConeGeometry(0.045, 0.05, 10), burlapMat); tuft.rotation.x = Math.PI; tuft.position.y = 0.3; g.add(tuft);
          const tie = new T.Mesh(new T.TorusGeometry(0.026, 0.008, 6, 14), cordMat); tie.rotation.x = Math.PI / 2; tie.position.y = 0.262; g.add(tie);
          const st = new T.Mesh(new T.PlaneGeometry(0.34, 0.25), new T.MeshBasicMaterial({ map: stampIII, transparent: true, depthWrite: false }));
          st.position.set(0, 0.12, 0.163); st.scale.set(0.62, 0.62, 1); g.add(st);
          g.position.set(x, 0, z); g.rotation.y = (i - 2) * 0.35;
          scene.add(g);
          weights.push({ kind: 's', g, home: [x, 0, z], homeRy: g.rotation.y, slot: -1, fly: null });
        });
        const ingotMat = paint({ map: ironKit.map, color: 0x383a42, metalness: 0.78, roughness: 0.42, emissive: 0x000000, envMapIntensity: 0.85 }, 0xd0d8ff, 0.2);
        INGOT_HOME.forEach(([x, y, z], i) => {
          const g = new T.Group();
          const body = new T.Mesh(new T.BoxGeometry(0.38, 0.13, 0.18), ingotMat.clone()); body.position.y = 0.065; body.castShadow = true; body.receiveShadow = true; g.add(body);
          const st = new T.Mesh(new T.PlaneGeometry(0.16, 0.12), new T.MeshBasicMaterial({ map: stampV, transparent: true, depthWrite: false }));
          st.rotation.x = -Math.PI / 2; st.position.y = 0.132; g.add(st);
          const st2 = st.clone(); st2.rotation.set(0, 0, 0); st2.position.set(0, 0.065, 0.091); g.add(st2);
          g.position.set(x, y, z); g.rotation.y = i % 2 ? 0.25 : -0.1;
          scene.add(g);
          weights.push({ kind: 'i', g, home: [x, y, z], homeRy: g.rotation.y, slot: -1, fly: null });
        });
        weights.forEach((w, i) => { w.i = i; w.g.traverse((o) => { if (o.isMesh) o.userData.weight = i; }); });

        // ---- the hand-line of the drum: an endless hemp loop over two sheaves under the beam and round two blocks on the boards.
        // She hauls on it with her own hand: one leg turns the drum back, the other turns it on (see THE HAUL above)
        const ropeTex = P.canvasTex(32, 256, (c, w, h) => {
          c.fillStyle = '#a58e60'; c.fillRect(0, 0, w, h);
          c.strokeStyle = 'rgba(52,36,16,0.62)'; c.lineWidth = 5;
          for (let y = -w; y < h + w; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + w); c.stroke(); }
          c.fillStyle = '#9a2c20'; c.fillRect(0, 104, w, 26);      // a rag of red cloth tied on the rope: the old flymen's trim mark
          c.fillStyle = 'rgba(255,214,170,0.3)'; c.fillRect(0, 104, w, 5);
        });
        const handGeo = new T.CylinderGeometry(0.03, 0.03, 1, 8); handGeo.translate(0, 0.5, 0);
        const sheaveGeo = new T.CylinderGeometry(HLINE.r, HLINE.r, 0.08, 18), pegGeo = new T.SphereGeometry(0.022, 8, 6);
        const turning = (x, y, z) => {
          const g = new T.Group(); g.position.set(x, y, z); scene.add(g);
          const disc = new T.Mesh(sheaveGeo, box); disc.rotation.x = Math.PI / 2; disc.castShadow = true; g.add(disc);
          [0, 2.1, 4.2].forEach((a) => { const peg = new T.Mesh(pegGeo, brass); peg.position.set(Math.cos(a) * HLINE.r * 0.62, Math.sin(a) * HLINE.r * 0.62, 0.045); g.add(peg); });
          return g;
        };
        const hand = HLINE.x.map((x, n) => {
          const sd = n ? -1 : 1, cx = x + sd * HLINE.r;       // the sheaves sit inside the loop, the legs hang on their outer sides
          const map = rep(ropeTex, 1, (HLINE.top - HLINE.bot) / ROPE_TILE);
          const mat = paint({ map, color: 0xffffff, emissive: 0x000000 }, 0xfff0d0, 0.14);
          const m = new T.Mesh(handGeo, mat); m.castShadow = true; scene.add(m);
          span(m, [x, HLINE.bot, HLINE.z], [x, HLINE.top, HLINE.z]);
          const top = turning(cx, HLINE.top, HLINE.z), foot = turning(cx, HLINE.bot, HLINE.z);
          solid(new T.BoxGeometry(0.05, 0.36, 0.05), iron, cx, HLINE.top + 0.2, HLINE.z - 0.07, statics);
          solid(new T.BoxGeometry(0.06, 0.2, 0.34), iron, cx, HLINE.top + 0.3, HLINE.z - 0.18, statics);
          solid(new T.BoxGeometry(0.34, 0.06, 0.3), oak, cx, 0.03, HLINE.z, statics);
          [-1, 1].forEach((k) => solid(new T.BoxGeometry(0.05, HLINE.bot + 0.14, 0.03), iron, cx, (HLINE.bot + 0.14) / 2, HLINE.z + k * 0.065, statics));
          return { m, mat, map, x, top, foot };
        });
        const loopTop = new T.Mesh(lineGeo, hemp), loopFoot = new T.Mesh(lineGeo, hemp), drive = new T.Mesh(lineGeo, hemp);
        span(loopTop, [HLINE.x[0] + HLINE.r, HLINE.top + HLINE.r, HLINE.z], [HLINE.x[1] - HLINE.r, HLINE.top + HLINE.r, HLINE.z]);
        span(loopFoot, [HLINE.x[0] + HLINE.r, HLINE.bot - HLINE.r, HLINE.z], [HLINE.x[1] - HLINE.r, HLINE.bot - HLINE.r, HLINE.z]);
        span(drive, [HLINE.x[0] + HLINE.r, HLINE.top + 0.02, HLINE.z - 0.07], [DRUM[0] + 0.2, DRUM[1] + 0.05, DRUM[2] + 0.34]);
        scene.add(loopTop, loopFoot, drive);
        const grabGlow = glow(0xffd890, 0); grabGlow.scale.set(0.5, 0.5, 1); scene.add(grabGlow);

        // ---- the whip by the west cradle: a jib on the guide rail, one block, a hook. Holding a weight hauls it up on this line
        solid(new T.BoxGeometry(0.1, 0.1, 1.3), oak, HOIST[0] - 0.06, HOIST[1] + 0.34, CRADLE[2] - 0.32 + 0.6, statics);
        solid(new T.BoxGeometry(0.06, 0.06, 0.85), oak, HOIST[0] - 0.06, HOIST[1] + 0.02, CRADLE[2] - 0.32 + 0.3, statics).rotation.x = 0.82;
        solid(new T.BoxGeometry(0.03, 0.3, 0.03), iron, HOIST[0], HOIST[1] + 0.16, HOIST[2], statics);
        const hoistSheave = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 0.07, 16), box); hoistSheave.rotation.z = Math.PI / 2; hoistSheave.position.set(HOIST[0], HOIST[1], HOIST[2]); hoistSheave.castShadow = true; scene.add(hoistSheave);
        const hookLine = new T.Mesh(lineGeo, hemp); hookLine.castShadow = true; scene.add(hookLine);
        const cleat = [CRADLE[0] + 0.5, 1.15, CRADLE[2] - 0.26];
        const hoistMap = rep(ropeTex, 1, Math.hypot(HOIST[1] - cleat[1], HOIST[2] - cleat[2]) / ROPE_TILE);
        const standing = new T.Mesh(lineGeo, paint({ map: hoistMap, color: 0xffffff }, 0xfff0d0, 0.1)); scene.add(standing);
        span(standing, cleat, HOIST);
        solid(new T.BoxGeometry(0.05, 0.05, 0.22), iron, cleat[0], cleat[1], cleat[2] + 0.02, statics);
        const hookMat = paint({ color: 0x6a6a72, metalness: 0.6, roughness: 0.4, emissive: 0x000000 }, 0xd0d8ff, 0.3);
        const hook = new T.Group(); scene.add(hook);
        const hookRing = new T.Mesh(new T.TorusGeometry(0.05, 0.014, 6, 14, Math.PI * 1.5), hookMat); hookRing.position.y = -0.05; hookRing.rotation.z = Math.PI * 0.75; hookRing.castShadow = true; hook.add(hookRing);

        // ---- Act II: the two fallen pieces of scenery, the clouds and the painted sky: a painted cloth on an oak batten, with a
        // bronze plate of its weight on the batten. They lie across the foot of the cradle until flown; then they hang high in the dark
        const piecePlate = (n) => P.canvasTex(256, 150, (c, w, h) => {
          const gr = c.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#8a6430'); gr.addColorStop(0.5, '#d0a858'); gr.addColorStop(1, '#7a5428');
          c.fillStyle = gr; c.fillRect(0, 0, w, h);
          c.strokeStyle = '#4a3014'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16);
          c.font = '700 92px Cinzel, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillStyle = '#f8e4a8'; c.fillText(ROMAN(n), w / 2 + 2, h / 2 + 8);
          c.fillStyle = '#2e1c08'; c.fillText(ROMAN(n), w / 2, h / 2 + 5);
        });
        const pieces = PIECES.map((pc, i) => {
          const at = PIECE_AT[i];
          const g = new T.Group(); g.position.set(at.x, at.y, at.z); g.rotation.set(at.rx, at.ry, 0, 'YXZ'); scene.add(g);
          const clothGeo = new T.PlaneGeometry(2.5, 1.05, 12, 4), cp = clothGeo.attributes.position;
          for (let k = 0; k < cp.count; k++) cp.setZ(k, Math.sin(cp.getX(k) * 2.3 + i) * 0.035 + Math.sin(cp.getY(k) * 5) * 0.02);   // a cloth, not a board
          clothGeo.computeVertexNormals();
          const cloth = new T.Mesh(clothGeo, paint({ map: i ? starsTex : cloudsTex, color: 0xffffff, side: T.DoubleSide, emissive: 0x000000 }, 0xc0d0ff, 0.14));
          cloth.position.y = -0.55; cloth.castShadow = true; cloth.receiveShadow = true; g.add(cloth);
          solid(new T.BoxGeometry(2.7, 0.08, 0.08), darkWood, 0, 0, 0, g);
          const pm = new T.MeshStandardMaterial({ map: piecePlate(pc.plate), metalness: 0.75, roughness: 0.32, emissive: 0xffffff, emissiveMap: piecePlate(pc.plate), emissiveIntensity: 0.3 });
          const plateM = new T.Mesh(new T.BoxGeometry(0.44, 0.26, 0.025), [iron, iron, iron, iron, pm, iron]);
          plateM.position.set(0.55 - i * 0.9, -0.17, 0.05); g.add(plateM);
          const pg = glow(0xffd890, 0); pg.scale.set(0.8, 0.55, 1); pg.position.set(plateM.position.x, -0.17, 0.12); g.add(pg);
          const lift = new T.Mesh(lineGeo, hemp); lift.visible = false; scene.add(lift);     // its line up into the grid, once it rises
          return { g, cloth, plate: plateM, glow: pg, lift, at, up: 0, upAt: 0, jerk: 0, lifted: 0 };
        });
        // the hauling rope by the cradle: its operating line, a block high on the rail and a cleat on the boards
        const purchMap = rep(ropeTex, 1, (PURCH.top - PURCH.bot) / ROPE_TILE);
        const purchMat = paint({ map: purchMap, color: 0xffffff, emissive: 0x000000 }, 0xfff0d0, 0.16);
        const purch = new T.Mesh(new T.CylinderGeometry(0.036, 0.036, 1, 8).translate(0, 0.5, 0), purchMat); purch.castShadow = true; scene.add(purch);
        span(purch, [PURCH.x, PURCH.bot, PURCH.z], [PURCH.x, PURCH.top, PURCH.z]);
        const purchBlock = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 0.07, 16), box); purchBlock.rotation.x = Math.PI / 2; purchBlock.position.set(PURCH.x + 0.11, PURCH.top + 0.05, PURCH.z); scene.add(purchBlock);
        solid(new T.BoxGeometry(0.3, 0.06, 0.26), oak, PURCH.x, 0.03, PURCH.z, statics);
        solid(new T.BoxGeometry(0.05, PURCH.bot + 0.1, 0.05), iron, PURCH.x, (PURCH.bot + 0.1) / 2, PURCH.z - 0.05, statics);
        const purchGlow = glow(0xffd890, 0); purchGlow.scale.set(0.5, 0.5, 1); scene.add(purchGlow);
        // the west lines that bind the curtain to the flown pieces (out of the knives' reach), and the three notches on the west guide
        const westBind = [0, 1].map(() => { const m = new T.Mesh(lineGeo, paint({ color: 0xb09060, emissive: 0x2a1a04 }, 0xfff0d0, 0.12)); m.visible = false; scene.add(m); return m; });
        const notches = STAGES.map((y) => {
          const n = solid(new T.BoxGeometry(0.26, 0.06, 0.08), brass, -(OPEN + 0.2), y, CURT_Z + 0.2, scene); n.castShadow = false;
          const ng = glow(0xffd890, 0); ng.scale.set(0.55, 0.55, 1); ng.position.set(-(OPEN + 0.2), y, CURT_Z + 0.3); scene.add(ng);
          return { n, ng };
        });

        // ---- the stagehands' ladder, set against the beam only for the end: Hermes climbs it to take the plumb-bob down ----
        const ladder = new T.Group(); ladder.visible = false; scene.add(ladder);
        {
          const foot = new T.Vector3(LADDER.x, 0, LADDER.z0), top = new T.Vector3(LADDER.x, LADDER.top, LADDER.z1);
          const len = foot.distanceTo(top), tilt = Math.atan2(LADDER.z0 - LADDER.z1, LADDER.top);
          const frame = new T.Group(); frame.position.copy(foot); frame.rotation.x = -tilt; ladder.add(frame);
          [-0.21, 0.21].forEach((dx) => solid(new T.BoxGeometry(0.06, len, 0.07), oak, dx, len / 2, 0, frame));
          for (let y = 0.3; y < len - 0.1; y += 0.32) solid(new T.CylinderGeometry(0.022, 0.022, 0.42, 6), oak, 0, y, 0, frame).rotation.z = Math.PI / 2;
        }

        // ---- Hermes with his lantern, Aurelia with her lamp ----
        let HM = null;
        try { HM = P.buildHermes(T, glowTex); HM.hermes.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(HM.hermes); } catch (e) { HM = null; }
        const hermesLight = new T.PointLight(0xffc27a, 0.9, 5, 1.6); scene.add(hermesLight);
        let aurelia = null;
        const auLight = new T.PointLight(0xffc27a, 0.7, 4.5, 1.6); scene.add(auLight);
        try {
          aurelia = SC.chars.oracle(paint, { scale: 1.12 });
          aurelia.userData.lift(1);
          aurelia.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          const al = new T.Group();
          solid(new T.CylinderGeometry(0.05, 0.07, 0.1, 12), brass, 0, 0, 0, al);
          const lf = glow(0xffc070, 0.7); lf.scale.set(0.3, 0.3, 1); lf.position.y = 0.09; al.add(lf);
          al.position.set(0, -0.02, 0.06);
          if (aurelia.userData.hold) aurelia.userData.hold.add(al);
          aurelia.userData.lampAt = lf;
          scene.add(aurelia);
        } catch (e) { aurelia = null; }

        try { SC.bake(statics); } catch (e) {}
        let fx = null, motes = null;
        try {
          if (window.EclipseFX) {
            fx = window.EclipseFX.kit(renderer, scene, HM, {
              look: { bloom: 0.75, threshold: 0.78, knee: 0.22, vignette: 0.5, grain: 0.04, ca: 0.08, sat: 1.0, contrast: 1.05, gain: [1.02, 1.0, 0.98], shade: 0.34, shadeColor: [0.32, 0.3, 0.48] },
              sandColor: 0x6a5a4a, printsOn: false, scale: 1, wind: [0, 0, 0], ambient: null, sparkColor: 0xffe0a0
            });
            motes = window.EclipseFX.particles(scene, { max: lowPower ? 160 : 320, additive: true, wind: [0.01, 0, 0] });
          }
        } catch (e) { fx = null; }

        return {
          T, renderer, scene, camera, lowPower, curtain, plate, plateGlow, slot, lid, velvet, shard, slotGlow, dial, bob, bobBody, stillRing, stillGeo, starGlow, rosette,
          drum, drumGlow, pawlPivot, pawlMat, wheel, wheelHit, wheelMat, cradle, cradleMat, cradleGlow, cradleHit, chalk, westLines, eastLines, eastStubs, EAST, span,
          weights, raiders, knife, ashFire, decor, drops, sheaves, beams, lampFlame, work, pileLamp, candles, hallLight, hallGlow, chand, nextGlow, ladder, cutterZ: null,
          H: HM, hermes: HM && HM.hermes, hermesLight, aurelia, auLight, fx, motes, moteAcc: 0,
          pieces, purch, purchMat, purchMap, purchGlow, purchRun: 0, westBind, notches, notchAt: [0, 0, 0], sway: 0, swayK: 0, strain: 0, curtJump: 0,
          hand, grabGlow, toothKick: 0, hook, hookLine, hookMat, hookAt: [HOIST[0], 1.55, HOIST[2]], hoistMap, hoistSheave, hoistRun: 0,
          curtY: BOTTOM0, curtV: 0, cradleY: CRADLE[1], wheelAng: 0, wheelTo: 0, pawl: 0, pawlGlow: 0, biteFlash: 0, dropKick: 0, overKick: 0, overK: 0, dustBurst: 0, saw: 0,
          cutAt: [0, 0, 0, 0, 0, 0], chiefHand: 0, hMove: null, aMove: null, hSpot: null, aSpot: null, decorT: 0,
          cam: { p: null, l: null, dist: 1, tDist: 1 }
        };
      }

      // ---- weights between the floor and the cradle ----
      function slotPos(k, kind) {
        const row = Math.floor(k / 2), col = k % 2;
        return [CRADLE[0] - 0.21 + col * 0.42, (W ? W.cradleY : CRADLE[1]) + 0.05 + row * 0.3 + (kind === 'i' ? 0.02 : 0), CRADLE[2] + 0.02];
      }
      function relayout() {
        if (!W) return;
        const inCradle = W.weights.filter((w) => w.slot >= 0).sort((a, b) => a.slot - b.slot);
        inCradle.forEach((w, k) => { w.slot = k; });
      }
      function flyWeight(kind, from) {
        let w = from != null ? W.weights[from] : null;
        if (!w || w.slot >= 0 || w.kind !== kind || w.spent != null) w = W.weights.find((x) => x.kind === kind && x.slot < 0 && x.spent == null && x.hung);
        if (!w) w = W.weights.find((x) => x.kind === kind && x.slot < 0 && x.spent == null && !x.fly);
        if (!w) w = W.weights.find((x) => x.kind === kind && x.slot < 0 && x.spent == null);
        if (!w) return;
        if (w.hung) { haul.hoist = null; w.hung = false; w.g.rotation.z = 0; heldSound.stop(); }
        w.slot = S.load.length - 1;
        w.fly = landing ? { from: w.g.position.toArray(), t: 0, dur: reduced() ? 0.01 : 0.16, to: 'slot', lift: 0 } : { from: w.g.position.toArray(), t: 0, dur: reduced() ? 0.01 : 0.5, to: 'slot' };
      }
      function unloadWeight(kind, index) {
        const list = W.weights.filter((w) => w.slot >= 0).sort((a, b) => a.slot - b.slot);
        const w = list[index] && list[index].kind === kind ? list[index] : list.filter((x) => x.kind === kind).pop();
        if (!w) return;
        w.slot = -1;
        w.fly = { from: w.g.position.toArray(), t: 0, dur: reduced() ? 0.01 : 0.55, to: 'home' };
        relayout();
      }
      function syncWeights() {
        if (!W) return;
        // after a reopen: the cradle holds exactly what S.load says
        haul.hoist = null;
        W.weights.forEach((w) => { w.slot = -1; w.fly = null; w.hung = false; w.g.rotation.z = 0; w.spent = null; w.spentAt = 0; w.g.visible = true; });
        // the weights gone up with the flown pieces, lashed to their battens (taken from the back of the pile)
        PIECES.slice(0, flown()).forEach((pc, i) => {
          let k = 0;
          ['s', 'i'].forEach((kind) => { for (let n = 0; n < pc.spend[kind]; n++) { const w = W.weights.slice().reverse().find((x) => x.kind === kind && x.spent == null); if (w) { w.spent = i; w.spentK = k++; } } });
        });
        S.load.forEach((k, idx) => { const w = W.weights.find((x) => x.kind === k && x.slot < 0 && x.spent == null); if (w) w.slot = idx; });
        W.weights.forEach((w) => { const p = w.slot >= 0 ? slotPos(w.slot, w.kind) : w.spent != null ? spentPos(w) : w.home; w.g.position.set(p[0], p[1], p[2]); w.g.rotation.y = w.slot >= 0 || w.spent != null ? 0 : w.homeRy; });
        W.pieces.forEach((p, i) => { p.up = flown() > i ? 1 : 0; p.upAt = 0; p.jerk = 0; p.lifted = 0; placePiece(p, i, 0); });
      }
      // a weight lashed under the batten of a flown piece
      function spentPos(w) {
        const p = W.pieces[w.spent].g.position;
        return [p.x - 0.55 + w.spentK * 0.42, p.y - 0.42, p.z + 0.14];
      }
      // a piece of scenery: fallen across the cradle (0), lifting while she hauls (S.flyK), flown up into the dark (up = 1)
      function placePiece(p, i, dt) {
        const at = p.at, rm = reduced();
        let lift = act() === 2 && flown() === i ? S.flyK : 0;
        if (p.upAt) { const k = rm ? 1 : clamp((performance.now() - p.upAt) / 3200, 0, 1); p.up = k; if (k >= 1) p.upAt = 0; }
        p.lifted += (lift - p.lifted) * Math.min(1, (dt || 1) * 6);
        const k = ease(p.up), hang = Math.max(clamp(p.lifted * 1.4, 0, 1), k);    // a piece being hauled swings up to hang from its batten
        const y0 = at.y + p.lifted * 1.6 + (rm ? 0 : Math.sin(clamp(p.jerk, 0, 1) * Math.PI) * 0.6);
        p.g.position.set(at.x, y0 + (PIECE_UP - y0) * k, at.z - 0.6 * hang);
        p.g.rotation.set(at.rx * (1 - hang), at.ry * (1 - hang), 0, 'YXZ');
        p.jerk = Math.max(0, p.jerk - (dt || 0) * 1.2);
        p.lift.visible = p.lifted > 0.02 || (p.up > 0 && p.up < 1);
        if (p.lift.visible) W.span(p.lift, [p.g.position.x, p.g.position.y, p.g.position.z], [p.g.position.x, 11.5, p.g.position.z]);
      }

      // ---- the scene in step with the game ----
      const sinceWin = (now) => (view.winT && !reduced() ? ((now || performance.now()) - view.winT) / 1000 : (isDone() ? 99 : -1));
      // the camera's and the labels' part: the beam, loading the cradle (Act II, and Act III before it balances), hoisting
      const part = () => (isDone() ? 'done' : act() === 1 ? 'level' : act() === 3 && S.balanced ? 'hoist' : 'weigh');
      // his hand stays on the levelling wheel while the bob is set AND while they load (“My hand is on the wheel”): that is why a cut that
      // jolts the beam can lift it off its mark and set the brake again. Once the curtain is up he steps aside to the west of the opening:
      // the closing film looks through the middle of it, past where he stood
      function hermesSpot() { const p = part(); return p === 'done' ? [-1.75, 1.25] : [2.2, 2.75]; }
      // the line the knives go for next, and how near the cut is (0 just after a cut, 1 at it); n = -1 while nothing threatens
      function nextFuse() {
        const live = S.started && !calmMode() && !isDone() && S.slam <= 0 && S.lines > 0;
        return live ? { n: S.lines - 1, k: clamp(1 - S.next / GAPS[S.gap % GAPS.length], 0, 1) } : { n: -1, k: 0 };
      }
      // the closing film's last shot (its shot carries climb: true): Hermes on the ladder, feet rising rung by rung, then his hand goes
      // out to the plumb-bob and it is his. When the film ends, or is skipped, he is back on the boards and the bob is gone from the star
      function climbing(now) {
        if (!view.climbT || !W || !W.hermes) return null;
        if (!(cine && cine.active)) { view.climbT = 0; view.bobTaken = true; return null; }
        return Math.max(0, (now - view.climbT) / 1000);
      }
      function placeClimb(h, c) {
        if (!W.climbed) {
          W.climbed = true; W.ladder.visible = true; W.hMove = null; W.hSpot = null; W.onWheel = null; W.reached = false;
          if (W.fx && W.fx.gait) W.fx.gait.hold(null);
        }
        const y = CLIMB.start + (CLIMB.high - CLIMB.start) * ease(clamp(c / CLIMB.up, 0, 1));
        const zl = LADDER.z0 + (LADDER.z1 - LADDER.z0) * (y / LADDER.top);   // the ladder where his feet are
        h.position.set(LADDER.x, y + 0.02, zl + 0.24);
        h.rotation.y = faceYaw(PIVOT[0] - LADDER.x, PIVOT[2] - (zl + 0.24));
        if (c >= CLIMB.reach && !W.reached) { W.reached = true; react('offer'); }
        // the bob comes off its line into his hand, and is gone
        const k = clamp((c - (CLIMB.take - 0.55)) / 0.55, 0, 1);
        if (k > 0 && W.H && W.H.handR) {
          const v = new W.T.Vector3(); W.H.handR.getWorldPosition(v); W.bob.worldToLocal(v);
          W.bobBody.position.set(v.x * ease(k), -BOB_L + (v.y + BOB_L) * ease(k), v.z * ease(k));
        }
        if (c >= CLIMB.take && !view.bobTaken) { view.bobTaken = true; cue('tick', { f: 1900, v: 0.06 }); }
      }
      function aureliaSpot(now) {
        const e = sinceWin(now);
        if (isDone() && (e >= 99 || e > 6)) return [-3.3, 1.5];
        return part() === 'weigh' || part() === 'hoist' ? [-1.45, 1.15] : [-2.0, 3.45];   // beside the pile, out of the line from the eye to the cradle: the weights swing past her on the hook
      }
      function steer(fig, key, spot, snap) {
        if (!W || !W[fig]) return;
        const k = spot.join();
        if (!snap && W[key] === k) return;
        W[key] = k;
        const f = W[fig], mv = fig === 'hermes' ? 'hMove' : 'aMove';
        if (snap || reduced()) { f.position.set(spot[0], 0.02, spot[1]); W[mv] = null; return; }
        const d = Math.hypot(spot[0] - f.position.x, spot[1] - f.position.z);
        W[mv] = d < 0.01 ? null : { fx: f.position.x, fz: f.position.z, tx: spot[0], tz: spot[1], t: 0, dur: Math.min(4, d / 1.4), ry1: faceYaw(spot[0] - f.position.x, spot[1] - f.position.z) };
      }
      function stepFig(fig, mvKey, dt) {
        const mv = W[mvKey], f = W[fig];
        if (!mv || !f) return false;
        mv.t += dt;
        const u = Math.min(1, mv.t / mv.dur), e = ease(u);
        f.position.x = mv.fx + (mv.tx - mv.fx) * e; f.position.z = mv.fz + (mv.tz - mv.fz) * e;
        f.rotation.y += shortTurn(f.rotation.y, mv.ry1) * Math.min(1, dt * 8);
        if (u >= 1) W[mvKey] = null;
        return true;
      }
      function syncWorld() {
        if (!W) return;
        const snap = view.snapNext;
        steer('hermes', 'hSpot', hermesSpot(), snap);
        steer('aurelia', 'aSpot', aureliaSpot(), snap);
        if (snap) {
          W.curtY = isDone() ? TOP : S.bottom; W.curtV = 0; W.cradleY = isDone() ? CRADLE[1] - CRADLE_DROP : CRADLE[1];
          W.pawl = S.brakeOff || isDone() ? 1 : 0;
          syncWeights();
        }
        view.snapNext = false;
      }

      // ---- the camera ----
      function shotFor(ph) {
        const k = 1;   // narrow screens get a wider lens (fit) and a closer camera (placeCamera), not a longer pull-back
        // (the eye looks a little down: the pile she hauls from stays clear of the subtitles at the foot of the scene, the cradle and the plate in view)
        if (ph === 'weigh') return (W.camera.aspect || 1.6) < 1 ? { p: [-1.9, 3.0, 8.0], l: [-3.2, 1.05, 1.4] } : { p: [-1.15, 3.15, 8.45], l: [-2.5, 1.0, 1.2] };
        if (ph === 'hoist') return (W.camera.aspect || 1.6) < 1 ? { p: [-0.9, 4.2, 13.4], l: [-0.9, 3.4, 0.8] } : { p: [-0.75, 3.9, 13.0], l: [-0.75, 3.3, 0.8] };
        if (ph === 'win') return { p: [0, 2.4, 11.3 + (k - 1) * 4], l: [0, 3.0, -3] };
        if (ph === 'slot') return { p: [0.9, 1.5, 2.6], l: [0, 0.1, CURT_Z + 0.5] };
        return { p: [1.55, 3.7 + (k - 1) * 0.6, 12.4 + (k - 1) * 5], l: [1.0 - (k - 1) * 0.9, 3.5, 0.8] };
      }
      function cameraPhase(now) {
        const e = sinceWin(now);
        if (isDone()) return e >= 0 && e < 99 && e > 5.2 && e < 7.6 ? 'slot' : 'win';
        return part();
      }
      function placeCamera(dt, now, snap) {
        const cam = W.camera, c = W.cam;
        let p, l;
        const cf = cine && cine.active ? cine.frame(dt) : null;
        if (cf) { p = cf.p; l = cf.l; snap = true; }
        else {
          const ph = cameraPhase(now);
          view.phase = ph;
          if (el.stage && el.stage.dataset.phase !== ph) el.stage.dataset.phase = ph;   // (the CSS keeps the notices off the arc in Act III)
          c.dist += (c.tDist - c.dist) * Math.min(1, dt * 4);
          const s = shotFor(ph);
          p = s.p.slice(); l = s.l.slice();
          // (a phone's tall stage keeps the hoist's full width: both ropes and the hand-line's grips stay inside it)
          const near = (W.camera.aspect || 1.6) < 1 && !(ph === 'hoist' && (W.camera.aspect || 1.6) < 0.8) ? 0.84 : 1;
          for (let i = 0; i < 3; i++) p[i] = l[i] + (p[i] - l[i]) * c.dist * near;
          if (!reduced()) { const t = now / 1000; p[0] += Math.sin(t * 0.19) * 0.05; p[1] += Math.sin(t * 0.23) * 0.03; }
        }
        if (!c.p || snap) { c.p = p.slice(); c.l = l.slice(); }
        else { const k = 1 - Math.exp(-dt * 2.2); for (let i = 0; i < 3; i++) { c.p[i] += (p[i] - c.p[i]) * k; c.l[i] += (l[i] - c.l[i]) * k; } }
        cam.position.set(clamp(c.p[0], -5.6, 5.6), c.p[1], Math.min(c.p[2], 14.8));
        cam.lookAt(c.l[0], c.l[1], c.l[2]);
      }
      function openingShots() {
        return [
          { from: { p: [0.6, 1.8, 11.0], l: [0, 6.5, 2] }, to: { p: [0.2, 2.6, 10.2], l: [0, 9.2, 3.5] }, dur: 5.5, kicker: 'STATION 24', title: 'THE FLY TOWER', line: 'Above the stage of Tower III the fly tower climbs into the dark: a forest of ropes and pulleys, and old painted skies.' },
          { from: { p: [1.6, 5.2, 4.8], l: [4.6, 5.8, 1.6] }, to: { p: [2.3, 5.5, 4.1], l: [4.6, 6.0, 1.9] }, dur: 5.5, line: 'Up on the east gallery the Ashes have cut the iron curtain loose. It hangs low across the stage, and their knives are on its last lines.' },
          { from: { p: [-1.6, 3.2, 6.4], l: [0, 5.2, 1.0] }, to: { p: [-2.6, 2.6, 6.0], l: [-3.6, 1.6, 1.0] }, dur: 6, line: 'Serlio and Sabbatini left a double lock: a bronze arc and a plumb-bob for the balance, and a west cradle for the weight.' }
        ];
      }
      function closingShots() {
        return [
          { from: { p: [0, 1.4, 4.5], l: [0, 2.6, -6] }, to: { p: [0, 1.6, 2.6], l: [0, 3.4, -8] }, dur: 5, line: 'The iron curtain rises into the tower. Beyond it, rows of empty seats wait in the dark, and a cold chandelier comes alight.' },
          { from: { p: [0.7, 1.2, 2.2], l: [0, 0.05, CURT_Z + 0.52] }, to: { p: [0.35, 0.9, 1.6], l: [0, 0.05, CURT_Z + 0.52] }, dur: 4.5, line: 'Under the sill a slot opens in the stone. Wrapped in grey velvet lies Fragment V: a stair of white stone, and a lamp above it.' },
          { from: { p: [-4.75, 1.85, 3.15], l: [CRADLE[0], CRADLE[1] - CRADLE_DROP + 1.38, CRADLE[2]] }, to: { p: [-4.45, 1.65, 2.4], l: [CRADLE[0], CRADLE[1] - CRADLE_DROP + 1.4, CRADLE[2]] }, dur: 5, line: 'On the oak of the cradle, in chalk gone pale, a tally and two letters. Aurelia lays her hand on them. “Nineteen seventy,” she says.' },
          { from: { p: [2.1, 4.3, 6.6], l: [-0.3, 4.6, 1.4] }, to: { p: [1.7, 4.7, 5.8], l: [-0.25, 4.85, 1.4] }, dur: 5.4, climb: true, line: 'Hermes sets a ladder to the beam and climbs to the brass plumb-bob, still on its mark. “A true vertical,” he says, and lifts it off. “We will need one again.”' }
        ];
      }

      // ---- the numbers over the scene, following the camera ----
      let marks = null;
      function buildMarks() {
        if (marks || !el.stage) return marks;
        const hud = el.stage.querySelector('.chasm3d-hud') || el.stage;
        const boxEl = document.createElement('div');
        boxEl.className = 'fly-marks'; boxEl.setAttribute('aria-hidden', 'true');
        const mkm = (cls, html) => { const s = document.createElement('span'); s.className = 'fm ' + cls; s.innerHTML = html; boxEl.appendChild(s); return s; };
        marks = {
          box: boxEl, v: null,
          dial: mkm('fm-dial', '<b>64°</b><i>the bob</i>'),
          wheel: mkm('fm-tag', '⟳ The levelling wheel'),
          plate: mkm('fm-tag fm-plate', 'Bronze plate · the curtain’s weight'),
          cradle: mkm('fm-tag fm-cradle', 'West cradle'),
          sack: mkm('fm-tag fm-small', 'Sandbag · III'),
          ingot: mkm('fm-tag fm-small', 'Iron ingot · V'),
          aim: mkm('fm-aim', ''),
          line: mkm('fm-tag fm-line', 'The hand-line'),
          pull: [mkm('fm-pull', '⟲'), mkm('fm-pull', '⟳')],
          purch: mkm('fm-tag fm-line', 'The hauling rope'), purchPull: mkm('fm-pull', '⇡'),
          piece: mkm('fm-tag fm-plate', ''),
          ghost: mkm('fm-ghost', '<svg class="fg-ring" viewBox="0 0 48 48"><circle cx="24" cy="24" r="20"/><circle class="fg-fill" cx="24" cy="24" r="20" pathLength="100"/></svg>'
            + '<svg class="fg-hand" viewBox="0 0 48 60"><path d="M17 31V9a4.2 4.2 0 0 1 8.4 0v14.5a3.7 3.7 0 0 1 7.2 1 3.7 3.7 0 0 1 7 1.6 3.5 3.5 0 0 1 6.4 2V41c0 10-6.2 17-15.4 17h-3c-6 0-9.2-3-12.2-8L4.6 38.4c-2.2-4 3-7.4 6-3.4l3.2 4.2z"/></svg><em>Press and hold to haul</em>')
        };
        marks.fill = marks.ghost.querySelector('.fg-fill'); marks.handSvg = marks.ghost.querySelector('.fg-hand'); marks.ghostT0 = 0;
        hud.insertBefore(boxEl, hud.firstChild);
        return marks;
      }
      function placeMarks() {
        const m = buildMarks();
        if (!m || !W) return;
        const on = !(cine && cine.active) && !isDone();
        m.box.classList.toggle('is-on', on);
        if (!on) return;
        const c = el.canvas, w = c.clientWidth, h = c.clientHeight, ox = c.offsetLeft, oy = c.offsetTop;
        const v = m.v || (m.v = new W.T.Vector3());
        const at = (x, y, z) => { v.set(x, y, z).project(W.camera); return { x: ox + (v.x + 1) / 2 * w, y: oy + (1 - v.y) / 2 * h, ok: v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02 }; };
        const put = (node, p, show, shift) => {
          node.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) ' + (shift || 'translate(-50%,-100%)');
          node.style.visibility = p.ok && show ? '' : 'hidden';
        };
        const lv = part() === 'level', wg = part() === 'weigh', hs = part() === 'hoist', a2 = act() === 2;
        const r = Math.round(reading());
        const dt = r + '°|' + (S.still > 0.05 ? 1 : 0);
        if (m.dial.dataset.t !== dt) { m.dial.dataset.t = dt; m.dial.innerHTML = '<b>' + r + '°</b><i>' + (S.still > 0.05 ? 'hanging still…' : Math.abs(S.swing) > 0.6 ? 'swinging' : 'the bob') + '</i>'; }
        m.dial.classList.toggle('is-still', S.still > 0.05);
        W.bobBody.getWorldPosition(v); put(m.dial, at(v.x + 0.5, v.y - 0.25, v.z), true, 'translate(0,-50%)');
        put(m.wheel, at(WHEEL[0], WHEEL[1] + 0.6, WHEEL[2]), lv);
        put(m.plate, at(0, W.curtY + 1.18, CURT_Z + 0.1), lv || (act() === 3 && !hs));
        m.plate.classList.toggle('is-dim', lv);
        const ct = 'West cradle';
        if (m.cradle.textContent !== ct) m.cradle.textContent = ct;
        m.cradle.classList.toggle('is-hot', !!(haul.hoist && haul.hoist.u > 0.55));
        put(m.cradle, at(CRADLE[0], W.cradleY + 1.62, CRADLE[2]), wg);
        put(m.sack, at(-2.55, 0.72, 2.6), wg && canLoad() && avail('s') > 0);
        put(m.ingot, at(-1.6, 0.62, 2.75), wg && canLoad() && avail('i') > 0);
        // the piece whose turn it is: its name and plate over its batten; the hauling rope and its grip
        if (a2) {
          const pc = W.pieces[flown()], pt = pc.plate.getWorldPosition(new W.T.Vector3());
          const tt = piece().Name + ' · plate ' + ROMAN(piece().plate);
          if (m.piece.textContent !== tt) m.piece.textContent = tt;
          put(m.piece, at(pt.x, pt.y + 0.32, pt.z), !pc.upAt && S.flyK < 0.5);
        } else put(m.piece, { x: 0, y: 0, ok: false }, false);
        put(m.purch, at(PURCH.x, PURCH.top - 1.2, PURCH.z), (wg || hs) && !lv);
        put(m.purchPull, at(PURCH.x, PURCH.grab, PURCH.z), (wg || hs) && !lv, 'translate(-50%,-50%)');
        const ph = S.pull && !S.pullDead;
        if (m.purchPull.__hot !== ph) { m.purchPull.__hot = ph; m.purchPull.classList.toggle('is-hot', ph); }
        // the hand-line: a name over it, a mark on each leg where a hand would take hold
        put(m.line, at((HLINE.x[0] + HLINE.x[1]) / 2, HLINE.grab + 1.45, HLINE.z), lv || hs);
        m.pull.forEach((node, k) => {
          put(node, at(HLINE.x[k], HLINE.grab, HLINE.z), lv || hs, 'translate(-50%,-50%)');
          const hot = haul.line === (k ? 1 : -1);
          if (node.__hot !== hot) { node.__hot = hot; node.classList.toggle('is-hot', hot); }
        });
        placeGhost(m, at, lv, wg);
        if (view.aim) { m.aim.textContent = view.aim.text; m.aim.classList.add('is-on'); put(m.aim, { x: view.aim.x, y: view.aim.y - 18, ok: true }, true); }
        else m.aim.classList.remove('is-on');
      }

      // the ghost hand: until she has hauled by herself, a pale hand shows the gesture on the scene: it takes hold, the ring fills
      // while it holds, it lets go. On the hand-line it tries one leg, then the other (it never stops on a mark). Reduced motion: it stands still.
      const GHOST_S = 4.6;
      function placeGhost(m, at, lv, wg) {
        const now = performance.now();
        const what = lv ? 'line' : wg ? 'hoist' : '';
        const holding = !!haul.line || !!(haul.hoist && haul.hoist.hold) || !!view.drag || !!(view.hover && view.hover.kind !== 'wheel' && now - (view.hoverAt || 0) < 1500);   // her pointer is on a rope already: no hand over it
        const waiting = (el.howto && !el.howto.hidden) || (reward && reward.isOpen()) || (window.RelicUse && window.RelicUse.isOpen && window.RelicUse.isOpen());
        if (m.ghostPart !== what) { m.ghostPart = what; m.ghostSince = now; }      // a new part: let its first words be read, then show the hand
        // (and never over a part she is already playing another way: four steps of the wheel or the buttons, or a weight in the cradle)
        const busyHand = what === 'line' ? S.steps >= 4 : S.load.length > 0;
        const show = !!what && !knows(what) && !holding && !waiting && !busyHand && S.slam <= 0 && now - haul.openedAt > 3600 && now - m.ghostSince > 4500 && !(what === 'hoist' && haul.hoist);
        if (!show) { if (m.ghostOn) { m.ghostOn = false; m.ghost.style.visibility = 'hidden'; } m.ghostT0 = 0; return; }
        if (!m.ghostT0) m.ghostT0 = now;
        const rm = reduced(), e = (now - m.ghostT0) / 1000, cycle = Math.floor(e / GHOST_S), p = rm ? 0.45 : (e % GHOST_S) / GHOST_S;
        let pt;
        if (what === 'line') pt = at(HLINE.x[rm ? 0 : cycle % 2], HLINE.grab, HLINE.z);
        else { const w = W.weights.find((x) => x.kind === 's' && x.slot < 0); if (!w) { m.ghost.style.visibility = 'hidden'; m.ghostOn = false; return; } pt = at(w.g.position.x, w.g.position.y + 0.2, w.g.position.z); }
        m.ghostOn = true;
        const come = clamp(p / 0.14, 0, 1), press = clamp((p - 0.14) / 0.06, 0, 1) - clamp((p - 0.74) / 0.06, 0, 1), fillK = clamp((p - 0.2) / 0.54, 0, 1), go = clamp((p - 0.82) / 0.12, 0, 1);
        m.ghost.style.transform = 'translate(' + pt.x.toFixed(1) + 'px,' + pt.y.toFixed(1) + 'px)';
        m.ghost.style.visibility = pt.ok ? '' : 'hidden';
        m.ghost.style.opacity = (rm ? 1 : Math.min(come, 1 - go)).toFixed(2);
        // its caption stays inside the scene: by the hand-line, near the right edge of a phone, it slides in instead of being cut off
        const cap = m.cap || (m.cap = m.ghost.querySelector('em'));
        if (cap) {
          const half = (m.capW || (m.capW = cap.offsetWidth)) / 2, lo = el.canvas.offsetLeft + 6, hi = el.canvas.offsetLeft + el.canvas.clientWidth - 6;
          cap.style.marginLeft = (Math.min(0, hi - (pt.x + half)) + Math.max(0, lo - (pt.x - half))).toFixed(0) + 'px';
        }
        const dx = (1 - ease(come)) * 22, dy = (1 - ease(come)) * 26 + (what === 'line' ? fillK * 12 : -fillK * 10);
        m.handSvg.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + (1 - 0.1 * press).toFixed(3) + ')';
        m.fill.style.strokeDashoffset = (100 * (1 - (rm ? 0.6 : fillK))).toFixed(1);
        m.fill.style.opacity = rm ? 1 : press.toFixed(2);
      }

      // ---- pointing: the wheel, the hand-line, the weights ----
      function bindPointer() {
        const c = el.canvas;
        if (!c || c.__flyPointer) return;
        c.__flyPointer = true;
        const ray = () => new W.T.Raycaster();
        const cast = (e, objs) => {
          const r = c.getBoundingClientRect(), rc = ray();
          rc.setFromCamera(new W.T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), W.camera);
          return { hit: rc.intersectObjects(objs, true)[0] || null, rc };
        };
        const weightMeshes = () => W.weights.filter((w) => w.spent == null).map((w) => w.g);
        const pv = new W.T.Vector3();
        const onScreen = (x, y, z, r) => { pv.set(x, y, z).project(W.camera); return pv.z > 1 ? null : [(pv.x + 1) / 2 * r.width, (1 - pv.y) / 2 * r.height]; };
        // a leg of the hand-line: a band round each rope, wide enough for a thumb (the nearer rope wins where they are close)
        function legAt(e) {
          const r = c.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
          let best = null;
          HLINE.x.forEach((x, n) => {
            const a = onScreen(x, HLINE.top - 0.3, HLINE.z, r), b = a && onScreen(x, HLINE.bot + 0.2, HLINE.z, r);
            if (!b) return;
            const L2 = (b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]) || 1;
            const k = clamp(((px - a[0]) * (b[0] - a[0]) + (py - a[1]) * (b[1] - a[1])) / L2, 0, 1);
            const d = Math.hypot(px - (a[0] + (b[0] - a[0]) * k), py - (a[1] + (b[1] - a[1]) * k));
            if (d <= HAUL_REACH && (!best || d < best.d)) best = { kind: 'line', dir: n ? 1 : -1, d, y: HLINE.top - 0.3 + (HLINE.bot + 0.5 - HLINE.top) * k };
          });
          return best;
        }
        // a weight a little beside the pointer still answers: a finger is wider than a sandbag on a small screen
        function nearWeight(e) {
          const r = c.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
          let best = null;
          W.weights.forEach((w) => {
            if (w.spent != null) return;
            const p = w.g.position, q = onScreen(p.x, p.y + (w.kind === 's' ? 0.16 : 0.07), p.z, r);
            if (!q) return;
            const d = Math.hypot(px - q[0], py - q[1]);
            if (d <= 30 && (!best || d < best.d)) best = { kind: 'weight', i: w.i, d };
          });
          return best;
        }
        // the hauling rope by the cradle (Acts II and III): a band round it, wide enough for a thumb
        function purchAt(e) {
          if (!canPull()) return null;
          const r = c.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
          const a = onScreen(PURCH.x, PURCH.top - 0.2, PURCH.z, r), b = a && onScreen(PURCH.x, PURCH.bot + 0.1, PURCH.z, r);
          if (!b) return null;
          const L2 = (b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]) || 1;
          const k = clamp(((px - a[0]) * (b[0] - a[0]) + (py - a[1]) * (b[1] - a[1])) / L2, 0, 1);
          const d = Math.hypot(px - (a[0] + (b[0] - a[0]) * k), py - (a[1] + (b[1] - a[1]) * k));
          return d <= HAUL_REACH ? { kind: 'purch', d } : null;
        }
        function pick(e) {
          const { hit } = cast(e, [W.wheelHit].concat(weightMeshes()));
          if (hit && hit.object === W.wheelHit) return { kind: 'wheel' };
          let o = hit ? hit.object : null;
          while (o && o.userData.weight == null) o = o.parent;
          // from Act II on, a weight answers only while the cradle can be loaded (a balanced or flying cradle lets the rope be taken through it)
          if (o && (act() < 2 || canLoad())) return { kind: 'weight', i: o.userData.weight };
          return (part() === 'weigh' && canLoad() ? nearWeight(e) : null) || purchAt(e) || legAt(e);
        }
        function setHover(hv, e) {
          view.hover = hv; view.hoverAt = performance.now();
          const r = c.getBoundingClientRect();
          W.weights.forEach((w) => w.g.traverse((o) => { if (o.isMesh && o.material && o.material.emissive) o.material.emissive.setHex(hv && hv.kind === 'weight' && hv.i === w.i ? 0x5a3a10 : 0x000000); }));
          W.wheelMat.emissive.setHex(hv && hv.kind === 'wheel' ? 0x3a2a10 : 0x000000);
          c.style.cursor = hv ? (view.drag ? 'grabbing' : 'grab') : '';
          if (!hv || !e) { view.aim = null; return; }
          let text = '';
          if (hv.kind === 'wheel') text = '⟳ Drag round to turn the wheel';
          else if (hv.kind === 'line') text = hv.dir < 0 ? '⟲ Press and hold to haul back' : 'Press and hold to haul on ⟳';
          else if (hv.kind === 'purch') text = act() === 3 && S.balanced ? '⇡ Press and hold to hoist the curtain' : act() === 2 && S.flyK > 0 ? '⇡ Press and hold to fly it home' : '⇡ Press and hold the hauling rope';
          else { const w = W.weights[hv.i]; text = w.slot >= 0 ? '↶ Take this ' + (w.kind === 's' ? 'sandbag' : 'ingot') + ' out' : w.hung ? 'Press and hold to haul it home' : '↑ Press and hold to haul it up'; }
          view.aim = { text, x: e.clientX - r.left + c.offsetLeft, y: e.clientY - r.top + c.offsetTop };
        }
        view.pick = pick;
        c.addEventListener('pointerdown', (e) => {
          if (!W || (cine && cine.active) || isDone()) return;
          // one hand at a time: a second finger (a thumb on the wheel while the first holds a rope) took the drag over, and the
          // first finger's lift was then ignored, so its rope ran on by itself to the end of the arc
          if (!e.isPrimary || (view.drag && view.drag.id !== e.pointerId)) return;
          const hv = pick(e);
          if (!hv) return;
          e.preventDefault();
          try { c.setPointerCapture(e.pointerId); } catch (err) {}
          if (el.stage) el.stage.focus({ preventScroll: true });
          heldSound.wake();
          if (hv.kind === 'purch') {
            if (pullDown()) { view.drag = { id: e.pointerId, kind: 'purch' }; view.aim = null; c.style.cursor = 'grabbing'; }
            return;
          }
          if (hv.kind === 'line') {
            if (lineDown(hv.dir, hv.y)) { view.drag = { id: e.pointerId, kind: 'line' }; view.aim = null; c.style.cursor = 'grabbing'; }
            return;
          }
          if (hv.kind === 'wheel') {
            const r = c.getBoundingClientRect();
            const p = new W.T.Vector3(WHEEL[0], WHEEL[1], WHEEL[2]).project(W.camera);
            const cx = r.left + (p.x + 1) / 2 * r.width, cy = r.top + (1 - p.y) / 2 * r.height;
            view.drag = { id: e.pointerId, kind: 'wheel', cx, cy, ang: Math.atan2(e.clientY - cy, e.clientX - cx), acc: 0 };
            cue('brassTurn');
            return;
          }
          const w = W.weights[hv.i];
          if (act() === 1) { addWeight(w.kind); return; }
          if (w.slot >= 0) { view.drag = { id: e.pointerId, kind: 'weight', i: hv.i }; return; }     // in the cradle: letting go of it takes it out
          if (hoistDown(w)) { view.drag = { id: e.pointerId, kind: 'hoist' }; view.aim = null; c.style.cursor = 'grabbing'; }
        });
        c.addEventListener('contextmenu', (e) => e.preventDefault());   // a long press is a haul here, never a menu
        c.addEventListener('pointermove', (e) => {
          if (!W) return;
          const d = view.drag;
          if (!d) { if (!(cine && cine.active) && !isDone()) setHover(pick(e), e); return; }
          if (d.id !== e.pointerId) return;
          if (d.kind === 'wheel') {
            // every sample of the hand since the last frame: on a slow machine one move a frame can be more than half a turn
            // away from the last, and the shortest way round then read a quick turn backward
            const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
            (list && list.length > 1 ? list : [e]).forEach((q) => {
              const a = Math.atan2(q.clientY - d.cy, q.clientX - d.cx);
              let da = a - d.ang; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
              d.ang = a; d.acc += da * 180 / Math.PI;
            });
            while (d.acc >= 12) { d.acc -= 12; turn(1); }
            while (d.acc <= -12) { d.acc += 12; turn(-1); }
          }
          // a haul does not follow the pointer: the rope runs for as long as the hand holds, wherever it wanders
        });
        const end = (e) => {
          const d = view.drag;
          if (!d || d.id !== e.pointerId) return;
          view.drag = null;
          c.style.cursor = '';
          view.aim = null;
          if (d.kind === 'line') { lineUp(); return; }
          if (d.kind === 'purch') { pullUp(); return; }
          if (d.kind === 'hoist') { hoistUp(); return; }
          if (d.kind !== 'weight') return;
          const w = W.weights[d.i];
          if (w.slot >= 0) { const list = W.weights.filter((x) => x.slot >= 0).sort((a, b) => a.slot - b.slot); takeOut(list.indexOf(w)); }
        };
        window.addEventListener('blur', () => { view.drag = null; haulStop(); pullUp(); });
        c.addEventListener('pointerup', end);
        c.addEventListener('pointercancel', end);
        c.addEventListener('pointerleave', () => { if (!view.drag) setHover(null); });
        c.addEventListener('wheel', (e) => { if (!W || (el.howto && el.howto.contains(e.target))) return; e.preventDefault(); W.cam.tDist = clamp(W.cam.tDist * Math.exp(e.deltaY * 0.001), 0.72, 1.2); }, { passive: false });
      }
      if (el.stage) el.stage.addEventListener('keydown', (e) => {
        if (e.target !== el.stage || (cine && cine.active) || isDone()) return;
        const step = e.shiftKey ? 5 : 1;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); turn(-step); }
        else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); turn(step); }
        else if (e.key === '1') { e.preventDefault(); addWeight('s'); }
        else if (e.key === '2') { e.preventDefault(); addWeight('i'); }
        else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); takeOut(); }
        else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) pullDown(); }   // held: the hauling rope
      });
      if (el.stage) el.stage.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); pullUp(); } });

      // ---- the frame ----
      function drawFrame(now, dt) {
        if (!W) return;
        const t = now / 1000, rm = reduced(), done = isDone(), e = sinceWin(now);
        // the curtain: falls hard when a line is cut, rises slowly once the cradle balances it
        const a3 = act() === 3 && !done;
        let target = done ? TOP : a3 ? S.H : S.bottom;
        W.overK += ((W.overKick > 0 ? 1 : 0) - W.overK) * Math.min(1, dt * 4); W.overKick = Math.max(0, W.overKick - dt * 0.8);
        // too heavy in Act III: the curtain jumps in its guides; a bite: it slips; the live beam (Act I): it swings a little
        if (!rm && W.curtJump > 0) { target += 0.45 * Math.sin((1 - W.curtJump) * Math.PI); W.curtJump = Math.max(0, W.curtJump - dt * 1.4); }
        else if (!rm && W.curtJump < 0) { target += 0.1 * W.curtJump; W.curtJump = Math.min(0, W.curtJump + dt * 2.5); }
        W.swayK = W.sway > 0 && !rm ? W.swayK + dt * 5 : 0; W.sway = Math.max(0, W.sway - dt * 0.6);
        W.curtain.rotation.z = rm ? 0 : Math.sin(W.swayK) * 0.012 * W.sway;
        if (rm) { W.curtY = target; W.curtV = 0; }
        else if (done) { const k = e >= 99 ? 1 : clamp(e / 7, 0, 1); W.curtY = W.curtYWin == null ? target : W.curtYWin + (TOP - W.curtYWin) * ease(k); }
        else if (W.curtY > target) { W.curtV -= 9.8 * dt; W.curtY += W.curtV * dt; if (W.curtY <= target) { W.curtY = target; W.curtV = Math.abs(W.curtV) > 1 ? -W.curtV * 0.18 : 0; } }
        else { W.curtV = 0; W.curtY += (target - W.curtY) * Math.min(1, dt * (a3 ? 5 : 1.2)); }
        W.curtain.position.y = W.curtY;
        W.plateGlow.material.opacity = a3 && !S.balanced ? 0.12 + (rm ? 0 : 0.06 * Math.sin(t * 2.4)) : 0;
        // the cradle sinks as the curtain rises
        const cTarget = done ? CRADLE[1] - CRADLE_DROP : CRADLE[1] - 0.1 * W.overK - (a3 ? CRADLE_DROP * clamp((W.curtY - BOTTOM0) / (TOP - BOTTOM0), 0, 1) : act() === 2 ? 0.25 * S.flyK : 0);
        W.cradleY += (cTarget - W.cradleY) * Math.min(1, dt * (done ? 0.45 : 3));
        W.cradle.position.y = W.cradleY;
        const dragOver = !!(haul.hoist && haul.hoist.u > 0.55);   // a weight is swinging in on the hook
        W.cradleGlow.material.opacity = part() === 'weigh' && canLoad() ? (dragOver ? 0.55 : 0.16 + (rm ? 0 : 0.08 * Math.sin(t * 2))) : 0;
        W.cradleMat.emissive.setHex(dragOver ? 0x3a2408 : 0x000000);
        W.chalk.material.opacity = done ? (e >= 99 ? 0.9 : clamp((e - 8.5) / 2, 0, 0.9)) : 0;
        // the lines: west lines from the curtain over the loft block and head block to the cradle; the six east lines
        const ct = [-1.6, W.curtY + CURT_H + 0.08, CURT_Z], lb = [-1.6, 11.22, CURT_Z], hb = [CRADLE[0] + 0.4, 11.22, CRADLE[2] - 0.2], cr = [CRADLE[0], W.cradleY + 1.44, CRADLE[2]];
        W.span(W.westLines[0], ct, lb); W.span(W.westLines[1], lb, hb); W.span(W.westLines[2], hb, cr);
        // the next line to go (always the last one still standing) smoulders like a fuse: faint when the knives have just cut, hot and
        // throbbing when the knife is at it; an ember glows on its pin. In calm mode, or before her first turn, nothing burns
        const fuse = nextFuse();
        W.EAST.forEach((ln, i) => {
          const cutT = W.cutAt[i], cutNow = i >= S.lines && S.slam <= 0 ? true : i >= S.lines;
          const m = W.eastLines[i];
          const hot = i !== fuse.n ? 0 : S.warn ? 0.95 + (rm ? 0 : 0.35 * Math.sin(t * 16)) : 0.14 + 0.5 * fuse.k * fuse.k;
          m.material.emissive.setRGB(0.9 * hot, 0.3 * hot, 0.08 * hot);
          if (!cutNow) { m.visible = true; W.eastStubs[i].visible = false; const fray = S.warn && i === S.lines - 1 && !rm ? Math.sin(t * 40) * 0.01 : 0; W.span(m, [ln.bottom[0] + fray, ln.bottom[1], ln.bottom[2]], ln.top); return; }
          W.eastStubs[i].visible = true;
          const a = cutT ? (now - cutT) / 1000 : 9;
          if (a > 0.7 || rm) { m.visible = false; return; }
          m.visible = true;
          const u = ease(a / 0.7), b = [ln.bottom[0] + Math.sin(a * 20) * 0.15 * (1 - u), ln.bottom[1] + (ln.top[1] - ln.bottom[1]) * u, ln.bottom[2]];
          W.span(m, b, ln.top);
        });
        if (fuse.n >= 0) { const pb = W.EAST[fuse.n].bottom; W.nextGlow.position.set(pb[0] - 0.04, pb[1] + 0.16, pb[2]); }
        const emberTo = fuse.n >= 0 ? 0.12 + 0.45 * fuse.k + (S.warn && !rm ? 0.25 * (0.5 + 0.5 * Math.sin(t * 16)) : 0) : 0;
        W.nextGlow.material.opacity += (emberTo - W.nextGlow.material.opacity) * Math.min(1, dt * (fuse.n >= 0 ? 6 : 3));
        W.nextGlow.scale.setScalar(0.45 + 0.25 * fuse.k);
        // the scenery: the pieces, their plates glowing while it is their turn; the hauling rope; the west lines; the notches
        W.pieces.forEach((p, i) => {
          placePiece(p, i, dt);
          p.glow.material.opacity = !done && act() === 2 && flown() === i && !p.upAt ? 0.22 + (rm ? 0 : 0.1 * Math.sin(t * 2.4)) : 0;
          p.cloth.material.emissive.setHex(!done && act() === 2 && flown() === i && view.hover && view.hover.kind === 'purch' ? 0x1a1408 : 0x000000);
        });
        const pullOn = S.pull && !S.pullDead, purchHov = !S.pull && view.hover && view.hover.kind === 'purch';
        W.purchMap.offset.y = -W.purchRun / ROPE_TILE;
        W.purchMat.emissive.setHex(pullOn ? 0x6a4a14 : purchHov ? 0x3a280a : act() >= 2 && !done && canPull() ? 0x1a1206 : 0x000000);
        W.purch.position.x = PURCH.x + (pullOn && !rm ? Math.sin(t * 41) * 0.004 : 0);
        if (pullOn) { W.purchGlow.position.set(PURCH.x, PURCH.grab - (rm ? 0 : ((t * 2.2) % 1) * 0.4), PURCH.z + 0.06); W.purchGlow.material.opacity = 0.6; }
        else W.purchGlow.material.opacity = Math.max(0, W.purchGlow.material.opacity - dt * 5);
        W.westBind.forEach((m, k) => {
          m.visible = flown() > k && !(W.pieces[k].upAt);
          if (m.visible) W.span(m, [-2.35 - k * 0.32, W.curtY + CURT_H + 0.06, CURT_Z], [-2.35 - k * 0.32, 11.5, CURT_Z + 0.1]);
        });
        W.notches.forEach((nn, k) => {
          const reached = done || stage() > k, since = W.notchAt[k] ? (now - W.notchAt[k]) / 1000 : 9;
          const next = a3 && S.balanced && stage() === k;
          nn.ng.material.opacity = (reached ? 0.35 : next ? 0.14 + (rm ? 0 : 0.1 * Math.sin(t * 3)) : 0) + (since < 1.2 && !rm ? 0.8 * (1 - since / 1.2) : 0);
          nn.n.visible = act() === 3 || done;
        });
        // the clinometer: the dial turns with the arc; the bob hangs on its line and swings
        W.dial.rotation.z = -S.arc * Math.PI / 180;
        W.bob.rotation.z = S.swing * Math.PI / 180;
        const bit = !done && act() === 3 && S.bite;
        const fill = done ? 1 : bit ? S.biteStill : S.brakeOff ? 1 : S.still;
        W.stillGeo.setDrawRange(0, Math.floor(fill * 48) * 6);
        W.biteFlash = Math.max(0, W.biteFlash - dt * 1.5);
        W.stillRing.material.color.setHex(W.biteFlash > 0.05 ? 0xff6a4a : bit ? 0xe8c870 : S.brakeOff || done ? 0xffe08a : 0xe8c870);
        if (W.biteFlash > 0.05) W.stillGeo.setDrawRange(0, 48 * 6);
        W.stillRing.material.opacity = W.biteFlash > 0.05 ? W.biteFlash : 0.95;
        W.pawlGlow = Math.max(0, W.pawlGlow - dt * 0.6);
        W.starGlow.material.opacity = (S.brakeOff || done ? 0.35 : 0) + 0.5 * W.pawlGlow + 0.4 * W.biteFlash;
        W.starGlow.material.color.setHex(W.biteFlash > 0.05 ? 0xff7050 : 0xffd890);
        W.pawl += (((S.brakeOff && !bit) || done ? 1 : 0) - W.pawl) * Math.min(1, dt * (rm ? 30 : 8));
        // the ratchet: the pawl jumps over a tooth with every degree hauled, and drops when the hand lets go
        W.toothKick = Math.max(0, W.toothKick - dt * (rm ? 30 : 9));
        W.pawlPivot.rotation.z = -0.65 * W.pawl - 0.24 * W.toothKick * (1 - W.pawl);
        // the hand-line runs with the drum, whatever turned it; the leg in her hand glows, tightens and shivers
        const run = S.arc * ROPE_PER_DEG;
        W.hand.forEach((leg, n) => {
          const dir = n ? 1 : -1, on = haul.line === dir, hov = !haul.line && view.hover && view.hover.kind === 'line' && view.hover.dir === dir;
          leg.map.offset.y = dir * run / ROPE_TILE;
          leg.mat.emissive.setHex(on ? 0x6a4a14 : hov ? 0x3a280a : 0x000000);
          leg.m.position.x = leg.x + (on && !rm ? Math.sin(t * 41) * 0.004 * (0.4 + haul.load) : 0);
          leg.top.rotation.z = -dir * run / HLINE.r; leg.foot.rotation.z = dir * run / HLINE.r;
        });
        const gg = W.grabGlow;
        if (haul.line) {
          const stroke = rm ? 0 : (haul.t * 2.2) % 1;     // hand over hand: the grip travels down the rope and takes a new hold
          gg.position.set(HLINE.x[haul.line > 0 ? 1 : 0], haul.grabY - 0.4 * stroke, HLINE.z + 0.06);
          gg.material.opacity = 0.55 + 0.35 * W.toothKick;
        } else gg.material.opacity = Math.max(0, gg.material.opacity - dt * 5);
        W.pawlMat.emissive.setHex(S.brakeOff || done ? 0x3a2808 : 0x000000);
        W.drumGlow.material.opacity = 0.5 * W.pawlGlow;
        W.drum.rotation.z = -S.arc * Math.PI / 90;
        // the wheel turns with every step
        W.wheelAng += (W.wheelTo - W.wheelAng) * Math.min(1, dt * (rm ? 30 : 10));
        W.wheel.rotation.z = W.wheelAng;
        // the bob is gone once Hermes has taken it down (in the closing film; at once when the room opens already won)
        W.bob.visible = !(done && (view.bobTaken || e >= 99));
        if (!done && W.bobBody.position.y !== -BOB_L) W.bobBody.position.set(0, -BOB_L, 0);
        // the sill: a slot opens under the risen curtain, Fragment V on its velvet
        const open = done ? (e >= 99 ? 1 : clamp((e - 6.0) / 1.2, 0, 1)) : 0;
        W.lid.position.z = -0.42 * ease(open); W.lid.position.y = -0.0 - 0.01 * open;
        W.velvet.visible = open > 0.02; if (W.shard) { W.shard.visible = open > 0.3; W.shard.rotation.z = rm ? 0 : Math.sin(t * 0.7) * 0.15 * open; }
        W.slotGlow.material.opacity = 0.32 * open * (rm ? 1 : 0.85 + 0.15 * Math.sin(t * 2.2));
        // the hall beyond lights up
        const hallK = done ? (e >= 99 ? 1 : clamp((e - 3) / 3, 0, 1)) : 0;
        W.hallLight.intensity = 2.2 * hallK;
        W.candles.forEach((s, i) => { s.material.opacity = hallK * (0.75 + (rm ? 0 : 0.2 * Math.sin(t * 7 + i))); });
        // Hermes and Aurelia
        steer('hermes', 'hSpot', hermesSpot(), false);
        steer('aurelia', 'aSpot', aureliaSpot(now), false);
        if (W.hermes) {
          const climb = climbing(now), h = W.hermes;
          if (climb != null) placeClimb(h, climb);
          else {
            if (W.climbed) { W.climbed = false; W.ladder.visible = false; steer('hermes', 'hSpot', hermesSpot(), true); }
            if (!stepFig('hermes', 'hMove', dt)) {
              const look = part() === 'done' ? [0, -2] : [WHEEL[0], WHEEL[2]];
              h.rotation.y += shortTurn(h.rotation.y, faceYaw(look[0] - h.position.x, look[1] - h.position.z)) * Math.min(1, dt * 3);
            }
            h.position.y = 0.02;
            // at the wheel his right hand rests on a grip (a held gesture: a flinch or a cheer still plays over it, then the hand goes back)
            const onWheel = !isDone() && !W.hMove && S.slam <= 0;
            if (W.fx && W.fx.gait && W.onWheel !== onWheel) { W.onWheel = onWheel; W.fx.gait.hold(onWheel ? 'offer' : null); }
          }
          W.hermesLight.position.copy(new W.T.Vector3(0.35, 1.2, -0.25).applyMatrix4(h.matrixWorld));
        }
        if (W.aurelia) {
          const a = W.aurelia;
          if (!stepFig('aurelia', 'aMove', dt)) {
            const look = done && (e > 6 || e >= 99) ? [CRADLE[0], CRADLE[2]] : part() === 'weigh' || part() === 'hoist' ? [CRADLE[0], CRADLE[2]] : W.hermes ? [W.hermes.position.x, W.hermes.position.z] : [0, 0];
            a.rotation.y += shortTurn(a.rotation.y, faceYaw(look[0] - a.position.x, look[1] - a.position.z)) * Math.min(1, dt * 3);
          }
          a.position.y = 0.02;
          if (a.userData.update) a.userData.update(t);
          if (a.userData.lampAt) a.userData.lampAt.getWorldPosition(W.auLight.position);
        }
        // the weights: flying between the floor and the cradle, then resting where they belong
        W.weights.forEach((w) => {
          if (w.hung) return;   // on the hook of the whip: placed with the hook, below
          if (w.spent != null) {   // lashed under the batten of a flown piece: they go up with it
            const goal = spentPos(w), k = w.spentAt && !rm ? clamp((now - w.spentAt) / 700, 0, 1) : 1, f = w.spentFrom || goal;
            if (k >= 1) w.spentAt = 0;
            w.g.position.set(f[0] + (goal[0] - f[0]) * ease(k), f[1] + (goal[1] - f[1]) * ease(k), f[2] + (goal[2] - f[2]) * ease(k));
            w.g.rotation.y = 0;
            w.g.visible = w.g.position.y < 10;
            return;
          }
          const goal = w.slot >= 0 ? slotPos(w.slot, w.kind) : w.home;
          if (w.fly) {
            w.fly.t += dt;
            const u = Math.min(1, w.fly.t / w.fly.dur), k = ease(u), f = w.fly.from;
            w.g.position.set(f[0] + (goal[0] - f[0]) * k, f[1] + (goal[1] - f[1]) * k + Math.sin(u * Math.PI) * (w.fly.lift == null ? 0.7 : w.fly.lift), f[2] + (goal[2] - f[2]) * k);
            w.g.rotation.y += shortTurn(w.g.rotation.y, w.slot >= 0 ? 0 : w.homeRy) * Math.min(1, dt * 8);
            if (u >= 1) { w.fly = null; if (w.slot >= 0 && W.fx && !rm) W.fx.shake.add(0.006); }
          } else w.g.position.set(goal[0], goal[1], goal[2]);
        });
        // the whip by the cradle: the weight on the hook rises along its path and swings; the free hook hangs and waits
        const hh = haul.hoist;
        let hookTo;
        if (hh) {
          const w = W.weights[hh.i], hp = hoistPos(hh, w);
          w.g.position.set(hp[0], hp[1], hp[2]);
          w.g.rotation.z = rm ? 0 : hh.th * 0.45;
          w.g.rotation.y += shortTurn(w.g.rotation.y, 0) * Math.min(1, dt * 4) * clamp(hh.u * 2, 0, 1);
          hookTo = [hp[0], hp[1] + (w.kind === 's' ? 0.33 : 0.15), hp[2]];
        } else hookTo = [HOIST[0], 1.55 + (rm ? 0 : Math.sin(t * 1.3) * 0.015), HOIST[2]];
        const hk = rm ? 1 : Math.min(1, dt * (hh ? 22 : 7));
        for (let i = 0; i < 3; i++) W.hookAt[i] += (hookTo[i] - W.hookAt[i]) * hk;
        W.hook.position.set(W.hookAt[0], W.hookAt[1], W.hookAt[2]);
        W.span(W.hookLine, HOIST, W.hookAt);
        W.hoistMap.offset.y = W.hoistRun / ROPE_TILE;
        W.hoistSheave.rotation.x = -W.hoistRun / 0.12;
        W.hookMat.emissive.setHex(hh && hh.hold ? 0x6a4a14 : 0x000000);
        // the raiders: the cutter saws when a cut is near; the chief lifts a hand; they leave at the end
        W.saw = Math.max(0, W.saw - dt * 2);
        const gone = done ? (e >= 99 ? 1 : clamp((e - 3.5) / 2.5, 0, 1)) : 0;
        // the cutter walks the gallery to the pin of the next line to go and waits there, knife ready: she can see which line falls next
        const cutterHome = W.raiders[0].home[1];
        if (W.cutterZ == null) W.cutterZ = cutterHome;
        const cutterTo = fuse.n >= 0 ? W.EAST[fuse.n].bottom[2] - 0.22 : cutterHome;
        const cutterStep = (cutterTo - W.cutterZ) * Math.min(1, dt * (rm ? 30 : 1.6));
        W.cutterZ += cutterStep;
        const striding = !rm && Math.abs(cutterStep) / Math.max(dt, 0.001) > 0.08;
        W.raiders.forEach((r, i) => {
          const g = r.g, ud = g.userData || {};
          g.visible = gone < 0.999;
          if (!g.visible) return;
          const homeZ = i === 0 ? W.cutterZ : r.home[1];
          g.position.x = r.home[0] + 1.2 * gone; g.position.z = homeZ + 0.6 * gone;
          if (i === 0) g.position.y = GALLERY.y + (striding ? Math.abs(Math.sin(t * 9)) * 0.035 : 0);
          if (gone > 0) {
            g.traverse((o) => { if (o.isMesh && o.material) o.material.opacity = 1 - gone; });
          }
          if (ud.arm) {
            let want = 0.3;
            if (i === 0) want = S.warn && !calmMode() ? 1.2 + (rm ? 0 : Math.sin(t * 14) * 0.25) : 0.4;
            if (i === 1) { const ch = W.chiefHand ? (now - W.chiefHand) / 1000 : 9; want = ch < 3.5 || (done && e > 1 && e < 5) ? 1.9 : 0.3; }
            ud.arm.rotation.x += (want - ud.arm.rotation.x) * Math.min(1, dt * 6);
          }
          if (ud.update) ud.update(t + r.ph);
        });
        W.knife.visible = !done;
        if (W.ashFire && W.ashFire.userData.update) W.ashFire.userData.update(t, 0, 1);
        if (W.beams) W.beams.update(t);
        W.lampFlame.material.opacity = 0.8 + (rm ? 0 : 0.12 * Math.sin(t * 9) * Math.sin(t * 3.3));
        W.work.intensity = 1.15 + (rm ? 0 : 0.1 * Math.sin(t * 8.7));
        // the old ropes sway a little; the painted skies breathe
        W.decorT += dt;
        if (!rm && W.decorT > 1 / 15) { const tt = t; W.decor.forEach((r) => r.userData.update && r.userData.update(tt)); W.decorT = 0; }
        if (!rm) W.drops.forEach((d, i) => { d.rotation.x = Math.sin(t * 0.4 + i) * 0.01; });
        // dust: motes in the lamplight; a puff where the curtain lands
        if (W.motes && !rm) {
          W.moteAcc += dt * (W.lowPower ? 5 : 10);
          const n = Math.floor(W.moteAcc); W.moteAcc -= n;
          for (let i = 0; i < n; i++) W.motes.emit({ x: (Math.random() - 0.5) * 9, y: 0.4 + Math.random() * 6, z: 0.5 + Math.random() * 6 }, 1, { color: 0xe8d8c0, size: [0.01, 0.028], speed: [0, 0.03], up: [-0.01, 0.02], gravity: 0, drag: 0.2, life: [3, 6], alpha: 0.3, fadeIn: 0.6, spread: 0.05 });
          if (W.dustBurst > 0) {
            W.dustBurst = 0;
            for (let i = 0; i < 6; i++) W.motes.emit({ x: (Math.random() - 0.5) * 5.5, y: Math.max(0.05, W.curtY), z: CURT_Z + 0.2 }, 6, { color: 0xc8b8a0, size: [0.03, 0.08], speed: [0.3, 0.9], up: [0.1, 0.5], gravity: -0.3, drag: 1.2, life: [1, 2.2], alpha: 0.5, fadeIn: 0.05, spread: 0.2 });
          }
        }
        if (W.fx) W.fx.frame(dt, W.camera);
        if (W.motes) W.motes.update(dt, W.camera, W.renderer);
        placeCamera(dt, now, false);
        placeMarks();
        if (W.fx) W.fx.render(W.scene, W.camera, dt); else W.renderer.render(W.scene, W.camera);
        if (W.adapt) W.adapt(dt); else if (P.fitSpeed) W.adapt = P.fitSpeed(W.renderer);
      }
      function frame(ts) {
        if (!W || !isOpen()) return;
        const dt = lastT ? Math.min(0.1, (ts - lastT) / 1000) : 0.016;   // real time down to 10 fps (springs below are substepped)
        lastT = ts;
        haulStep(dt);
        sim(dt);
        paintHud();
        drawFrame(ts, dt);
        raf = requestAnimationFrame(frame);
      }
      function fit() {
        if (!W || !el.stage) return;
        const w = el.stage.clientWidth || 800, h = el.stage.clientHeight || 450;
        W.renderer.setSize(w, h, false);
        W.camera.aspect = w / Math.max(1, h);
        // on a tall screen the lens widens so the stage keeps its width (the fly tower has a back wall to stay in front of)
        // (a phone's tall stage keeps a little more width: at 360–390 px the hand-line's grips and the ingots fell off the right edge)
        const asp = W.camera.aspect, t = Math.tan(22.5 * Math.PI / 180) * clamp(asp, 0.9, 1.25) * (asp < 0.8 ? 1.2 : 1);
        W.camera.fov = asp >= 1.25 ? 45 : Math.min(70, 2 * Math.atan(t / asp) * 180 / Math.PI);
        W.camera.updateProjectionMatrix();
      }
      const react = (kind) => { if (W && W.fx && W.fx.gait) W.fx.gait.react(kind); };
      const aureliaDoes = (kind) => { if (W && W.aurelia && W.aurelia.userData.react) W.aurelia.userData.react(kind); };
      function sceneWin() {
        view.winT = performance.now();
        if (W) { W.curtYWin = W.curtY; if (W.fx) { W.fx.shake.add(0.02); setTimeout(() => { if (W && isOpen()) W.fx.triumph({ x: 0, y: 0.4, z: CURT_Z + 0.6 }, 0.8); }, reduced() ? 0 : 6200); } }
        react('wonder'); aureliaDoes('nod');
        subtitle('The cradle sinks into its well, and the iron curtain rises into the tower like a breath.', 5, 'act');
        view.endTimers.forEach(clearTimeout);
        view.endTimers = [setTimeout(() => { if (isOpen() && !(cine && cine.active)) subtitle('Up on the gallery their chief lifts one hand, and the Ashes melt back into the dark of the grid.', 4.4, 'act'); }, reduced() ? 1500 : 3000)];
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
        const c = $('fly3d-howto-count'); if (c) c.textContent = (howtoPage + 1) + ' of 4';
        const dots = $('fly3d-howto-dots'); if (dots) dots.querySelectorAll('i').forEach((d, n) => d.classList.toggle('is-on', n === howtoPage));
        const next = $('btn-fly-howto-next'); if (next) next.textContent = howtoPage === 3 ? 'Begin' : 'Next →';
      }
      const focusTarget = () => (isDone() ? el.done : el.stage);
      function hideHowto() {
        if (el.howto) el.howto.hidden = true;
        set(HOWTO_KEY, 'seen');
        const target = focusTarget();
        if (target && isOpen()) target.focus({ preventScroll: true });
      }
      if (el.help) el.help.addEventListener('click', () => showHowto(0));
      const hb = $('btn-fly-howto-back'), hn = $('btn-fly-howto-next'), hs = $('btn-fly-howto-skip');
      if (hb) hb.addEventListener('click', () => { if (howtoPage === 0) hideHowto(); else showHowto(howtoPage - 1); });
      if (hn) hn.addEventListener('click', () => { if (howtoPage >= 3) hideHowto(); else showHowto(howtoPage + 1); });
      if (hs) hs.addEventListener('click', hideHowto);

      // the turning buttons repeat while held
      function holdable(btn, d) {
        if (!btn) return;
        let tm = 0, iv = 0;
        const stop = () => { clearTimeout(tm); clearInterval(iv); tm = iv = 0; };
        btn.addEventListener('pointerdown', (e) => { if (btn.disabled) return; e.preventDefault(); turn(d); stop(); tm = setTimeout(() => { iv = setInterval(() => turn(d), 110); }, 380); });
        ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((k) => btn.addEventListener(k, stop));
        btn.addEventListener('click', (e) => { if (e.detail === 0) turn(d); });
      }
      holdable(el.down, -1);
      holdable(el.up, 1);
      // Act III: the clinometer's card is folded away, so the cradle's card carries its own pair of turns (a cut knocks the arc off)
      holdable(el.down3, -1);
      holdable(el.up3, 1);
      if (el.sack) el.sack.addEventListener('click', () => addWeight('s'));
      if (el.ingot) el.ingot.addEventListener('click', () => addWeight('i'));
      if (el.take) el.take.addEventListener('click', () => takeOut());
      if (el.haulBtn) {
        // the hauling rope from the panel: it runs while the button is held (pointer, or Space / Enter held on it)
        const hb2 = el.haulBtn;
        hb2.addEventListener('pointerdown', (e) => { if (hb2.disabled) return; e.preventDefault(); try { hb2.setPointerCapture(e.pointerId); } catch (err) {} pullDown(); });
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((k) => hb2.addEventListener(k, () => pullUp()));
        hb2.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) pullDown(); } });
        hb2.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); pullUp(); } });
        hb2.addEventListener('click', (e) => e.preventDefault());
        hb2.addEventListener('contextmenu', (e) => e.preventDefault());
      }
      if (el.calm) el.calm.addEventListener('click', () => setCalm(!calmMode()));
      if (el.chief) el.chief.addEventListener('click', askChief);

      let returnFocusTo = null, scrollLockY = 0, flatTimer = 0;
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
      function openFlyTowerModal() {
        if (!canOpen()) {
          const toast = typeof window.showDesertToast === 'function' ? window.showDesertToast : null;
          if (!toast) return;
          const wait = window.EclipseStagePause ? window.EclipseStagePause.opensIn(NODE) : '';
          if (get(PREV) !== 'true') toast('✦ THE DOOR IS SHUT ✦ The Fly Tower opens after the Automaton Orchestra (Station 23).');
          else if (wait) toast('The candles of Tower III are still burning down. The Fly Tower opens in ' + wait + '.');
          else toast('The door of the Fly Tower opens with the seal printed on ' + (window.EclipseSheetSeals && window.EclipseSheetSeals.page ? window.EclipseSheetSeals.page(NODE) : 'the page “The Fly Tower”') + ': scan it with your camera.');
          return;
        }
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        modal.style.display = 'flex';
        modal.classList.remove('closing');
        lockHubScroll(true);
        modal.addEventListener('wheel', stopHubScroll, { passive: false });
        modal.addEventListener('touchmove', stopHubScroll, { passive: false });
        returnFocusTo = document.activeElement;
        // a fresh attempt each visit: the curtain where the Ashes left it, the beam knocked off, the cradle empty
        // (the clock starts as the room opens: it only runs while no film, How to play, reward or relic tray is on the screen)
        if (!isDone()) {
          Object.assign(S, { rest: REST0, arc: REST0, arcV: 0, swing: 0, swingV: 0, still: 0, judged: false, lastInput: -9, lastFail: null, brakeOff: false, load: [], lines: LINES, bottom: BOTTOM0, started: true, next: GAPS[0], gap: 0, cuts: 0, warn: false, slam: 0, played: 0, touched: false, steps: 0,
            drift: DRIFTS[0], driftN: 0, knocks: 0, herLast: false, pull: false, pullDead: false, pullOk: false, flyK: 0, holdT: 0, balanced: false, H: BOTTOM0, bite: false, biteStill: 0, bites: 0, tries: 0 });
          const a = act();
          if (a >= 2) { S.rest = S.arc = MARK; S.brakeOff = true; }
          // a reload in Act III: at the notch reached; once a notch is reached the cradle stays balanced (III · III · III · V)
          if (a === 3) { const k = stage(); S.balanced = k >= 1; S.load = k >= 1 ? ['s', 's', 's', 'i'] : []; S.H = k >= 1 ? STAGES[k - 1] : BOTTOM0; }
        } else { S.rest = S.arc = MARK; S.brakeOff = true; S.load = ['s', 's', 's', 'i']; S.lines = LINES; S.swing = S.swingV = S.arcV = 0; S.H = TOP; S.pull = false; S.bite = false; }
        if (!W && el.canvas) W = buildWorld();
        if (W) bindPointer();
        if (W && !cine && el.stage && P.cinema) {
          cine = P.cinema(el.stage, {
            reduced,
            onShot: (i, sh) => { if (sh.line) subtitle(sh.line, sh.dur - 0.4); if (i === 0) cue('whoosh', { dur: 1.8 }); if (sh.climb) view.climbT = performance.now(); }
          });
        }
        if (el.stage) el.stage.classList.toggle('is-flat', !W);
        if (W && 'ResizeObserver' in window && !el.stage.__flyFit) { el.stage.__flyFit = true; new ResizeObserver(fit).observe(el.stage); }
        fit();
        view.snapNext = true; view.phase = ''; view.winT = 0; view.drag = null; view.aim = null; view.climbT = 0; view.bobTaken = false;
        haul.line = 0; haul.hoist = null; haul.openedAt = performance.now(); heldSound.stop();
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        if (W) { W.cam.p = null; W.cam.dist = W.cam.tDist = 1; W.hSpot = W.aSpot = null; W.hMove = W.aMove = null; W.curtYWin = null; W.cutAt = [0, 0, 0, 0, 0, 0]; W.wheelTo = W.wheelAng = 0; }
        if (el.fade) el.fade.classList.remove('is-on');
        if (el.speaker && window.EclipseMirrorSpeaker) window.EclipseMirrorSpeaker.render(NODE, el.speaker);
        levelFeedback('', ''); weighFeedback('', '');
        shown = {}; paintLoad.k = null; paintHud.k = null;
        if (isDone()) { applyVictory(); say('The curtain stays up tonight, Silvia. Aurelia sat a long while on the edge of the cradle with her hand on the chalk. Up in the grid the ropes still sway a little, though nobody is up there any more.'); }
        else if (act() === 2) say('The brake is still off, Silvia, wedged as I left it. ' + (flown() ? 'The clouds hang high now; the painted sky still lies across the cradle. Its plate was under the clouds.' : 'The clouds and the painted sky still lie across the foot of the cradle, each with its plate.') + ' Load the cradle, and haul the rope.');
        else if (act() === 3) say(stage() ? 'The curtain hangs on its notch, Silvia, the cradle balanced. On with the hoist: short pulls, and the bob on its mark.' : 'The scenery is flown, Silvia, and two west lines hold the curtain. Now load the cradle to the curtain’s plate, and we haul it up.');
        else if (num(KEYS.falls) || get(HOWTO_KEY) === 'seen') say('The curtain hangs where they left it, Silvia, and the knives are still up there in the grid. My hand is on the wheel. Tell me where the bob must settle.');
        else say('Silvia, we are on the stage of Tower III, under the fly tower. The Ashes have dropped the iron curtain low across the stage, and they are up in the grid with their knives, cutting its last lines one by one. Aurelia says Serlio and Sabbatini built a double lock: the balance first, then the weight. Open the page “The Fly Tower”, please. Tell me where the bob must settle.');
        render();
        syncWorld();
        setTimeout(mood, 700);
        const finishOpen = () => {
          if (get(HOWTO_KEY) !== 'seen' && !isDone()) { showHowto(0); return; }
          const target = focusTarget();
          if (target) setTimeout(() => { if (isOpen()) target.focus({ preventScroll: true }); }, 60);
        };
        lastT = 0;
        cancelAnimationFrame(raf); clearInterval(flatTimer);
        if (W) raf = requestAnimationFrame(frame);
        else flatTimer = setInterval(() => { if (!isOpen()) { clearInterval(flatTimer); return; } sim(0.05); paintHud(); }, 50);
        if (W && cine && !reduced() && !isDone() && get(CINE_INTRO) !== 'seen') {
          set(CINE_INTRO, 'seen');
          cine.start(openingShots(), finishOpen);
        } else finishOpen();
      }
      function closeFlyTowerModal() {
        if (!isOpen()) return;
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        if (cine && cine.active) cine.skip();
        view.drag = null; haul.line = 0; if (haul.hoist) haul.hoist.hold = false; S.pull = false; S.pullDead = false; heldSound.stop();
        if (!isDone() && S.played > 0) set(KEYS.time, String(Math.round(num(KEYS.time) + S.played)));
        S.played = 0;
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        clearTimeout(rewardTimer);
        if (reward) reward.hide(true);
        if (window.RelicUse && window.RelicUse.isOpen && window.RelicUse.isOpen()) window.RelicUse.close();
        if (el.fade) el.fade.classList.remove('is-on');
        modal.classList.add('closing');
        modal.removeEventListener('wheel', stopHubScroll);
        modal.removeEventListener('touchmove', stopHubScroll);
        cancelAnimationFrame(raf); clearInterval(flatTimer);
        setTimeout(() => { modal.style.display = 'none'; modal.classList.remove('closing'); lockHubScroll(false); }, 220);
        if (returnFocusTo && typeof returnFocusTo.focus === 'function' && document.contains(returnFocusTo)) returnFocusTo.focus();
        returnFocusTo = null;
        if (justSet) { justSet = false; showMirror(); }
      }
      window.openFlyTowerModal = openFlyTowerModal;
      window.closeFlyTowerModal = closeFlyTowerModal;
      window.STAGE_OPENERS = window.STAGE_OPENERS || {};
      window.STAGE_OPENERS[NODE] = openFlyTowerModal;
      if (el.close) el.close.addEventListener('click', closeFlyTowerModal);
      if (el.done) el.done.addEventListener('click', showReward);
      modal.addEventListener('click', (e) => { if (e.target === modal) closeFlyTowerModal(); });
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || !isOpen()) return;
        if (window.RelicUse && window.RelicUse.isOpen && window.RelicUse.isOpen()) return;
        if (cine && cine.active) { e.stopImmediatePropagation(); e.preventDefault(); cine.skip(); return; }
        if (el.howto && !el.howto.hidden) { e.stopImmediatePropagation(); hideHowto(); return; }
        if (reward && reward.isOpen()) { if (reward.escape()) e.stopImmediatePropagation(); return; }
        closeFlyTowerModal();
      }, true);

      // ---- The card of the room on the Quest Map ----
      window.STAGE_CARDS = window.STAGE_CARDS || {};
      window.STAGE_CARDS[NODE] = () => {
        const thumb = './assets/thumbnails/fly_tower_preview.webp';
        if (isDone()) {
          return {
            badge: 'STATION 24 // FRAGMENT V', status: 'THE CURTAIN IS UP ✓', statusClass: 'status-done-badge', phase: 'done',
            title: 'The Fly Tower', thumb,
            lore: 'Silvia balanced the rigging above the stage and raised the iron curtain clear of the boards, securing the fifth mirror shard.',
            rewardsTitle: 'REWARDS EARNED',
            rewards: [
              { icon: '🪞', label: 'Fragment V', desc: 'Fifth piece of the mirror' },
              { icon: '⚖', label: 'Brass Plumb-Bob', desc: 'Kept from the rigging loft' }
            ],
            btnText: 'Revisit the stage ➔', action: openFlyTowerModal, hideReturnBtn: true
          };
        }
        return {
          badge: 'STATION 24 // STAGE PATH', status: 'THE STAGE IS OPEN ✦', statusClass: 'status-live-badge', phase: 'open',
          title: 'The Fly Tower', thumb,
          lore: 'High above the wooden boards, hempen rigging lines and heavy counterweights hold the great iron curtain over the stage. Step up to the loft before the curtain falls.',
          rewards: [],
          btnText: '✦ ENTER THE FLY TOWER ➔', action: openFlyTowerModal, hideReturnBtn: true
        };
      };

      // For the smoke tests and the probe
      window.__flytower = {
        camShots: () => ({ open: openingShots(), close: closingShots(), phases: { level: shotFor('level'), weigh: shotFor('weigh'), hoist: shotFor('hoist'), win: shotFor('win'), slot: shotFor('slot') } }),
        state: () => ({ rest: S.rest, reading: +reading().toFixed(2), still: +S.still.toFixed(2), brakeOff: S.brakeOff, load: S.load.slice(), sum: sum(), lines: S.lines, bottom: S.bottom, started: S.started, next: +S.next.toFixed(2), warn: S.warn, slam: S.slam > 0, calm: calmMode(), chief: chiefShown(), done: isDone(), part: part(),
          act: act(), flown: flown(), stage: stage(), H: +S.H.toFixed(3), bite: S.bite, balanced: S.balanced, flyK: +S.flyK.toFixed(3), pull: S.pull && !S.pullDead, drift: +S.drift.toFixed(2), drifts: S.driftN, avail: { s: avail('s'), i: avail('i') }, target: target() }),
        turn, add: (k) => addWeight(k === 'ingot' || k === 'i' ? 'i' : 's'), take: (i) => takeOut(i), calm: (on) => setCalm(!!on),
        level: (v) => { S.rest = Math.max(REST_MIN, Math.min(REST_MAX, v)); S.lastInput = S.t; S.judged = false; S.still = 0; S.touched = true; S.herLast = true; if (!S.started) startClock(); render(); },
        // the acts (7-12): the hauling rope, held or let go; the plates; a drift of the beam now; one act driven to its end (tests only)
        pull: (on) => (on === false ? pullUp() : pullDown()), drift: () => beamDrift(), driftIn: (sec) => { S.drift = +sec || 0; }, plates: () => PIECES.map((p) => p.plate).concat([CURTAIN]),
        solveAct: () => {
          const a = act();
          if (isDone()) return 3;
          if (a === 1) { S.rest = MARK; release(); }
          else if (a === 2) { const want = piece().spend; S.load = []; if (W) syncWeights(); for (let n = 0; n < want.s; n++) addWeight('s'); for (let n = 0; n < want.i; n++) addWeight('i'); S.flyK = 0.999; S.pull = true; S.pullDead = false; pullStep(0.1); S.pull = false; }
          else { S.rest = MARK; S.load = ['s', 's', 's', 'i']; if (W) syncWeights(); S.balanced = true; S.H = STAGES[stage()]; notch(); }
          render(); return act();
        },
        purchAt: () => [PURCH.x, PURCH.grab, PURCH.z],
        pickAt: (x, y) => (view.pick ? view.pick({ clientX: x, clientY: y }) : null),
        pieceAt: (i) => { if (!W) return null; const v = W.pieces[i == null ? flown() : i].cloth.getWorldPosition(new W.T.Vector3()); return [v.x, v.y, v.z]; },
        notchAt: (k) => [-(OPEN + 0.2), STAGES[k], CURT_Z + 0.2],
        advance: (sec) => { const n = Math.round((sec || 1) * 30); for (let i = 0; i < n; i++) sim(1 / 30); render(); return window.__flytower.state(); },
        cutNow: () => { S.next = 0.001; S.warn = true; sim(1 / 30); render(); },
        chiefReady: canShowChief, askChief,
        // the haul: what is in her hand, where a leg of the hand-line can be taken (dir -1 back, +1 on), and the hook of the whip
        haul: () => ({ line: haul.line, hoist: haul.hoist ? { i: haul.hoist.i, kind: W ? W.weights[haul.hoist.i].kind : '', u: +haul.hoist.u.toFixed(3), hold: !!haul.hoist.hold } : null, seen: get(GESTURE_KEY), ghost: !!(marks && marks.ghostOn), loop: heldSound.on(), loopReady: heldSound.ready() }),
        lineAt: (dir) => [HLINE.x[dir > 0 ? 1 : 0], HLINE.grab, HLINE.z],
        gfx: () => W,
        cine: () => !!(cine && cine.active), skipCine: () => { if (cine) cine.skip(); },
        showReward: () => showReward(), rewardOpen: () => !!(reward && reward.isOpen()),
        world: () => {
          if (!W) return { gl: false };
          const r2 = (v) => +v.toFixed(2);
          return { gl: true, phase: view.phase, post: !!(W.fx && W.fx.post), curtain: r2(W.curtY), cradle: r2(W.cradleY), dial: r2(S.arc), pawl: r2(W.pawl),
            hermes: W.hermes ? [r2(W.hermes.position.x), r2(W.hermes.position.z)] : null, aurelia: W.aurelia ? [r2(W.aurelia.position.x), r2(W.aurelia.position.z)] : null,
            inCradle: W.weights.filter((w) => w.slot >= 0).length, raiders: W.raiders.filter((r) => r.g.visible).length, calls: W.renderer.info.render.calls };
        },
        screenOf: (x, y, z) => {
          if (!W) return null;
          W.camera.updateMatrixWorld();
          const v = new W.T.Vector3(x, y, z).project(W.camera), r = el.canvas.getBoundingClientRect();
          return [Math.round(r.left + (v.x + 1) / 2 * r.width), Math.round(r.top + (1 - v.y) / 2 * r.height)];
        },
        wheelAt: () => [WHEEL[0], WHEEL[1], WHEEL[2]],
        weightAt: (kind) => { if (!W) return null; const w = W.weights.find((x) => x.kind === (kind === 'i' || kind === 'ingot' ? 'i' : 's') && x.slot < 0 && x.spent == null); if (!w) return null; const p = w.g.position; return [p.x, p.y + (w.kind === 's' ? 0.18 : 0.07), p.z]; },
        cradleAt: () => [CRADLE[0], (W ? W.cradleY : CRADLE[1]) + 0.7, CRADLE[2]],
        frames: (n) => { for (let i = 0; i < (n || 1); i++) drawFrame(performance.now() + i * 33, 1 / 30); },
        settle: () => { view.winT = 0; view.snapNext = true; syncWorld(); if (W) { W.cam.p = null; W.hMove = W.aMove = null; } }
      };
    })();
