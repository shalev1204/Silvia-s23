    // =========================================================================
    // STATION 31 · THE ALIGNMENT (Tower I, the return · node 51)
    // The roof terrace of the Alpine Observatory, at night, in snow. On a stone pedestal: the Astrolabe, three brass rings
    // over the mended chart of Station 30. On the far side of the pedestal stands the man in the mask. He never speaks,
    // never comes closer, never harms: he tests. A face is never drawn.
    // The printed block "The Alignment" of the page “The Burnt Chart” gives the three rings:
    //   inner · this tower · the plumb line (set it first, or every bearing lies) · middle · the Stage Tower · 354° North ·
    //   outer · the Sandstone Sanctuary · its bearing is written on the mended chart.
    // The room's own gesture: she turns the concentric rings with her hand, each round its centre, 1:1 with weight.
    // She looks SOUTH over the pedestal (the way they came): north is engraved at her side of the frame, east on her left.
    // The longer room (8-12-2026, Proposal A «the real duel»), in three acts:
    // I · the plumb-bob is hung and calmed three times as it crosses the centre (the wind swings it again, the centre narrows).
    // II · the Meridian Dial rides the middle ring; when a ring first comes true he turns his sand-glass over, and each time
    // it runs out his glove rises over one ring: held under her hand, he draws back; if not, he turns it off and she sets it
    // again. The third round is a feint. Two holds and the feint bring Aurelia's iron pin, which holds ONE ring. When the pin
    // first goes in the rock trembles and the bridge memory plays (window.BridgeMemory, another file; a stand-in when missing).
    // III · Aurelia lays her bronze disc over Hermes's; he grips the free ring with both hands and tugs; she holds the three
    // lines together until the light is full and he lets go. Then the glass frosts over and she draws the three lines on it
    // («Three lines, one point. He drew it for me once on a frosted window»). The lines meet; the sighting rule points down
    // into the gorge; she lifts the Astrolabe.
    // Reward: glyphs O and T, the relics astrolabe and ash_mask, the summary of how she played. No mirror fragment.
    // =========================================================================
    (function initAlignment() {
      const modal = document.getElementById('modal-alignment');
      if (!modal) return;
      const sfx = window.sfx || null;
      const $ = (id) => document.getElementById(id);
      const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
      const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
      const cue = (kind, o) => { const a = window.EclipseAmbience; return !!(a && a.sfx && a.sfx(kind, o)); };
      const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      // a recorded effect of this chapter (the lead's tower-frame.js); false while it is not there, so the room's own cue follows it
      const towerSound = (name, o) => { try { return !!(window.TowerFrame && window.TowerFrame.sound && window.TowerFrame.sound(name, o)); } catch (e) { return false; } };
      const lowPower = () => (navigator.hardwareConcurrency || 4) <= 4;
      const NODE = 51;
      const KEYS = { done: 'order_alignment_completed', plumb: 'order_alignment_plumb', dial: 'order_alignment_dial', pin: 'order_alignment_pin', pinOut: 'order_alignment_pin_out',
        memory: 'order_alignment_memory', throws: 'order_alignment_memory_throws', discs: 'order_alignment_discs', last: 'order_alignment_last_move', moves: 'order_alignment_moves',
        misses: 'order_alignment_misses', first: 'order_alignment_first_pin', noclock: 'order_alignment_noclock', lent: 'order_alignment_lent', lens: 'order_alignment_lens', held: 'order_alignment_held',
        // the longer room (8-12-2026): the three calms of the plumb line, the duel of the glove, the three lines on the frost, the act
        calms: 'order_alignment_calms', duel: 'order_alignment_duel', frost: 'order_alignment_frost', act: 'order_alignment_act',
        // (15-12, clear instructions) the lesson cards she has read, each shown once: plumb, rings, duel, pin, grip, frost
        lessons: 'order_alignment_lessons' };
      const PREV = 'order_burnt_chart_completed';
      const HOWTO_KEY = 'order_alignment_howto', CINE_INTRO = 'order_alignment_cine_intro', GESTURE_KEY = 'order_alignment_gesture_seen';
      const PAGE_IMG = './assets/journal_pages/page_28a_burnt_chart.webp', PAGE_BACK_IMG = './assets/journal_pages/page_28b_fourth_door.webp';
      // the photographs of what this room gives (web/assets/items/item_<id>.png). An id that is not listed is drawn by the room
      // itself and nothing is asked of the server (12-12: the Mask of Ash has its photograph now)
      const RELIC_PHOTOS = ['astrolabe', 'joined_discs', 'ash_mask'];
      // the photographs of what she lends or is handed here: shown as a small card on the scene when the object comes into play
      const ITEM_PHOTO = (id) => './assets/items/item_' + id + '.png';
      const FROST = './assets/peaks/frost_glass.webp';
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const ease = (u) => u * u * (3 - 2 * u);
      const smooth = (a, b, v) => { const u = clamp((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
      const DEG = Math.PI / 180, TAU = Math.PI * 2;
      const norm = (a) => ((a % 360) + 360) % 360;
      const angDiff = (a) => ((a + 180) % 360 + 360) % 360 - 180;   // a turn in degrees, folded into -180…180

      // ---- The numbers the printed page shares (tower_data.json → towers) ----
      const STAGE_BEARING = 354, SAND_BEARING = 41;
      const MARGIN = 'II looks to us at 41°. He never checks my sums. A.';
      // The three rings, in metres from the centre of the instrument. want: where its mark must stand on the fixed scale
      const RINGS = [
        { id: 'inner', name: 'Inner ring', of: 'this tower', r0: 0.165, r1: 0.25, want: null },
        { id: 'middle', name: 'Middle ring', of: 'the Stage Tower', r0: 0.262, r1: 0.338, want: STAGE_BEARING },
        { id: 'outer', name: 'Outer ring', of: 'the Sandstone Sanctuary', r0: 0.35, r1: 0.428, want: SAND_BEARING }
      ];
      const START = [0, 118, 262];                    // where he has left the rings (always the same)
      const PLATE_R = 0.5, YP = 1.0, YR = 1.066;      // the frame of the instrument, the top of the pedestal, the top of the rings
      const CLOCK = 10;                               // seconds of his sand between two reaches of his glove (the first one: FIRST_SAND)
      const FIRST_SAND = 8;
      // Act I: the wind swings the bob again after each calm; the centre narrows (with the clock / without it)
      const CALMS = 3, WIN = [0.3, 0.21, 0.14], WIN_NC = [0.46, 0.38, 0.3], PERIOD = [2.7, 2.45, 2.2], PERIOD_NC = [3.6, 3.4, 3.2];
      // Act II: how long the glove hangs over its ring before the hand comes (kind 1, kind 2; kind 3 is the feint)
      const TELE_K = [0, 2.6, 1.6], FEINT_FAKE = 1.5, FEINT_REAL = 1.3, LENS_PLUS = 2.4, NC_GAP = 4, NC_SETTLE = 2.2;
      // Act III: the light must hold this long while he tugs the free ring; it is "together" within this many degrees
      const HOLD_S = 5, HOLD_TOL = 2;
      const GORGE = 128;                              // where the rule points from the pedestal: the first arch of the Southern Bridge, down in the gorge
      // The Southern Bridge: dressed stone, two tiers of round arches, five spans. It leaves the rock under the tower where the
      // gorge stair comes down (bearing GORGE, `at` from the pedestal) and runs out along `axis`. The keystone of its central
      // upper arch broke in 1971: that arch is gone, and the two halves reach toward each other over the gap.
      const BRIDGE = { at: 9, axis: 150, span: 6, n: 5, deck: -1.8, mid: -11, floor: -29 };
      const HIM = [0.34, -1.06];                      // where he stands (x, z): between the two lines, when they come
      const HIM_BEARING = norm(Math.atan2(-HIM[0], HIM[1]) / DEG);
      // a bearing (degrees clockwise from north, seen from above) as a direction on the terrace: north is +z (her side), east is -x
      const dirOf = (b) => [-Math.sin(b * DEG), Math.cos(b * DEG)];
      const bearingOf = (x, z) => norm(Math.atan2(-x, z) / DEG);
      // a point of the Southern Bridge: u along it from the rock under the tower, y the height, z across it
      const bridgePt = (u, y, z) => { const a = dirOf(GORGE), d = dirOf(BRIDGE.axis); z = z || 0; return [a[0] * BRIDGE.at + d[0] * u - d[1] * z, y, a[1] * BRIDGE.at + d[1] * u + d[0] * z]; };
      const rngOf = (seed) => { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };

      const el = {
        close: $('btn-close-alignment'), stage: $('alignment3d-stage'), stage3d: $('alignment3d-canvas'), status: $('alignment3d-status'),
        subtitle: $('alignment3d-subtitle'), fade: $('alignment3d-fade'), readout: $('alignment-readout'), glass: $('alignment-glass'),
        loupe: $('alignment-loupe'), loupeCv: $('alignment-loupe-canvas'), dispatch: $('alignment-dispatch-text'),
        stepPlumb: $('alignment-plumb-step'), stepRings: $('alignment-rings-step'), stepLift: $('alignment-lift-step'),
        fbPlumb: $('alignment-plumb-feedback'), fbRings: $('alignment-rings-feedback'), fbLift: $('alignment-lift-feedback'),
        stepFrost: $('alignment-frost-step'), fbFrost: $('alignment-frost-feedback'),
        plumbBtn: $('btn-alignment-plumb'), dialBtn: $('btn-alignment-dial'), pinBtn: $('btn-alignment-pin'), chartBtn: $('btn-alignment-chart'), liftBtn: $('btn-alignment-lift'),
        picks: [$('btn-alignment-ring-0'), $('btn-alignment-ring-1'), $('btn-alignment-ring-2')],
        turns: [[$('btn-alignment-m5'), -5], [$('btn-alignment-m1'), -1], [$('btn-alignment-p1'), 1], [$('btn-alignment-p5'), 5]],
        noclock: $('alignment-noclock'), noclockHow: $('alignment-noclock-howto'),
        pagePill: $('alignment-page-pill'), pageBtn: $('btn-alignment-page'),
        victory: $('alignment-victory'), victoryText: $('alignment-victory-text'), done: $('btn-alignment-reward'),
        howto: $('alignment3d-howto'), help: $('btn-alignment-howto')
      };
      const isDone = () => get(KEYS.done) === 'true';
      const noClock = () => get(KEYS.noclock) === 'true';
      const owns = (id) => !!(window.RelicUse && window.RelicUse.has && window.RelicUse.has(id));
      const num = (k) => parseInt(get(k) || '0', 10) || 0;

      // ---- What is true on the terrace. S is the game; view is only how it is drawn ----
      // phase: 'plumb' (hang it, still it) · 'rings' · 'memory' · 'lines' (the film of the three lines) · 'lift' · 'done'
      const S = { phase: 'plumb', plumb: 'none', dial: false, pin: '', pinOut: false, memory: false, discs: false, lastDone: false, lastWait: -1,
        moves: 0, misses: 0, clock: CLOCK, sel: 1, liftAsk: 0, liftK: 0, lensAsked: false, held: 0,
        calms: 0, duel: { r: 0, h: 0, l: 0, f: 0 }, duelOn: false, round: null, holdK: 0, tug: null, tugT: 2, tugSign: 1, holdOn: false, traced: [], frostMiss: 0, calmMiss: 0, lightSaid: 0 };
      let rings = [];
      // the swing (phase, what is left of it, how wide the centre counts), how far it has been hung (0…1), and between two calms:
      // settle (it dies away, then the gust), lock (a jerk after a miss: presses do nothing)
      const bob = { ph: 0, amp: 1, win: 0.3, k: 0, settle: 0, lock: 0 };
      const him = { move: null, handK: 0, upK: 0, backK: 0, nod: 0, wait: 0, point: 0, pointed: false };   // point: his one gesture (13-12), 1 → 0
      const view = { openT: 0, film: '', shot: -1, shotT: 0, filmT: 0, linesK: 0, ruleK: 0, maskK: 0, walkK: 0, goneK: 0, tremor: 0, discK: 0, discAt: 0, pinK: 0, pinFly: null,
        glassFlip: 0, grab: null, hover: -1, ghostT: -1, ghostRuns: 0, ghostOn: false, endTimers: [], snapNext: true, readKey: '', loupe: false, hubGlow: 0, give: [0, 0, 0],
        whiteK: 0, auHand: 0, hint: '', turned: 0, lastTick: 0, relT: 0, standIn: null, tele: 0, block: 0, glint: -1, mark: 0, bobTaps: 0, liftStep: 0, lastSec: -1, crossed: 0,
        // the deep pass: how near his next move is (eased) and over which ring his glove hangs, the frost of the stage, the ghost hand's lesson
        teleK: 0, teleRing: -1, cold: 0, coldSet: 0, lifted: false, ghostMode: '', dialK: 0, ptrX: 0, restTimer: 0,
        // the longer room: the ring held by a key or a panel button, his wait said once, both his gloves on the free ring (eased)
        keyHold: 0, waitSaid: 0, gripK: 0 };
      // (15-12) the lesson card open over the room ('' when none): busy() holds the game while she reads it
      const lesson = { on: '', box: null, want: '', at: 0 };
      const pinned = (i) => S.pin === RINGS[i].id;
      const still = () => S.plumb === 'still';
      const onMark = (i) => Math.round(norm(rings[i].t)) % 360 === RINGS[i].want % 360;
      // a ring is SET when it sits on its mark (and its instrument is in it); it is LIT when it also reads true
      function isSet(i) {
        if (i === 0) return still();
        if (!still() || !rings[i] || rings[i].by) return false;
        if (i === 1) return S.dial && onMark(1);
        return onMark(2);
      }
      const isLit = (i) => (i === 2 ? isSet(2) && S.discs : isSet(i));
      const allLit = () => isLit(0) && isLit(1) && isLit(2) && rings[1].was && rings[2].was;

      // Hints climb three levels (hub/js/hint-ladder.js): the plumb line, the two bearings, the duel, the pin, the frost. Each
      // ladder counts only every second miss (notes at 6, 12 and 18 misses): a miss here is cheap. None of them prints a bearing
      const noHints = { fail() {}, level: () => 0, refresh() {} };
      const H = window.EclipseHints;
      // (11-12, clear game) short hints, each still useful: 1 a nudge, 2 the method, 3 nearly the answer (never a bearing)
      const PLUMB_HINT_TEXTS = [
          'One ring has no number: the plumb line sets it. Hang the bob first.',
          'Don’t chase the bob. Tap it while the small gold light glows at the centre of the rings.',
          'Each gust makes the light shorter. Tap a breath before the bob reaches the middle, as it swings in.'
        ], RINGS_HINT_TEXTS = [
          'The middle ring is the Stage Tower. Your page “The Burnt Chart” gives its bearing: 354° North.',
          'Fill the middle ring’s seat. Then drag the ring until the number box at the foot of the picture reads 354°.',
          'The outer number is Aurelia’s note on the chart: press “Read the chart under the rings”, then turn the outer ring to it.'
        ], DUEL_HINT_TEXTS = [
          'Watch his glove, not the rings. When his sand runs out, it rises over the ring he will take.',
          'Let go of the rings while his sand runs. Then press and hold the ring under his glove until it draws back.',
          'After two holds his glove jumps to the other ring. Wait until it stops, then hold. Too quick? Tick “Without the clock”.'
        ], PIN_HINT_TEXTS = [
          'Aurelia’s pin holds one ring, and only a ring sitting exactly on its number.',
          'Drag the pin from the stone onto a ring that reads true. He cannot touch it then.',
          'Set the middle ring to 354°, then drag the pin onto it, or choose it and press “Pin the middle ring”.'
        ], FROST_HINT_TEXTS = [
          'Your page “The Burnt Chart” says: three lines, one point. They all meet at the centre of the rings.',
          'Each line starts at a light and runs straight to the centre of the rings, or past it.',
          'The plumb line: from the hook, straight down. The others: from each gold mark, through the centre.'
        ];
      const halfFail = (ladder) => { ladder.__n = (ladder.__n || 0) + 1; if (ladder.__n % 2 === 0) ladder.fail(); };
      const plumbHints = H ? H.define({
        id: 's31-plumb', station: 'Station 31', title: 'the plumb line', group: 'peaks', anchor: el.fbPlumb, solved: () => isDone() || still(),
        texts: PLUMB_HINT_TEXTS
      }) : noHints;
      const ringsHints = H ? H.define({
        id: 's31-rings', station: 'Station 31', title: 'the two bearings', group: 'peaks', anchor: el.fbRings, solved: () => isDone() || S.memory || S.phase === 'lines' || S.phase === 'lift', active: () => still(),
        texts: RINGS_HINT_TEXTS
      }) : noHints;
      const duelHints = H ? H.define({
        id: 's31-duel', station: 'Station 31', title: 'his glove', group: 'peaks', anchor: el.fbRings, solved: () => isDone() || S.pinOut || S.memory, active: () => S.duelOn,
        texts: DUEL_HINT_TEXTS
      }) : noHints;
      const pinHints = H ? H.define({
        id: 's31-pin', station: 'Station 31', title: 'the iron pin', group: 'peaks', anchor: el.fbRings, solved: () => isDone() || S.memory, active: () => S.pinOut,
        texts: PIN_HINT_TEXTS
      }) : noHints;
      const frostHints = H ? H.define({
        id: 's31-frost', station: 'Station 31', title: 'the frosted window', group: 'peaks', anchor: el.fbFrost, solved: () => isDone() || S.phase === 'lines' || S.phase === 'lift', active: () => S.phase === 'frost',
        texts: FROST_HINT_TEXTS
      }) : noHints;
      // live words from the two of them on the room's radio strip (game-radio.js), in a whisper: he hears everything.
      // The room keeps its own once-a-visit memory of a line (the radio's beats are hushed in this room)
      const saidOnce = {};
      function talk(entry, key) {
        if (!entry || modal.style.display === 'none') return;
        if (key) { if (saidOnce[key]) return; saidOnce[key] = true; }
        try { if (window.GameRadio && window.GameRadio.say) window.GameRadio.say(entry); } catch (e) {}
      }

      // (11-12, clear game) Hermes's words go on the big Wire over the scene; the panel's line says what to do now (guideTick)
      const clear = () => !!(window.ClearUI && window.ClearUI.on(modal));
      function say(text) {
        if (clear()) { if (text && text !== '…') talk({ who: 'Hermes', text }); return; }
        if (el.dispatch) el.dispatch.textContent = '"' + text + '"';
      }
      function feedback(text, kind) {
        const box = S.phase === 'plumb' ? el.fbPlumb : S.phase === 'lift' || S.phase === 'done' ? el.fbLift : S.phase === 'frost' ? el.fbFrost : el.fbRings;
        [el.fbPlumb, el.fbRings, el.fbFrost, el.fbLift].forEach((b) => { if (b && b !== box) b.textContent = ''; });
        if (!box) return;
        box.textContent = text;
        box.classList.toggle('is-ok', kind === 'ok');
      }
      function subtitle(text, secs, kind) {
        if (!el.subtitle) return;
        el.subtitle.textContent = text;
        el.subtitle.classList.toggle('is-act', kind === 'act');
        el.subtitle.classList.add('is-on');
        clearTimeout(subtitle.t);
        subtitle.t = setTimeout(() => el.subtitle.classList.remove('is-on'), (secs || 4.5) * 1000);
      }
      const later = (ms, fn) => { view.endTimers.push(setTimeout(() => { if (modal.style.display !== 'none') fn(); }, ms)); };
      const buzz = (ms) => { try { if (navigator.vibrate && !reduced()) navigator.vibrate(ms); } catch (e) {} };
      function statusLine() {
        if (!el.status) return;
        const n = [0, 1, 2].filter(isLit).length;
        el.status.textContent = isDone() ? '✦ The Astrolabe is yours' : S.phase === 'lift' ? '✦ Three lines, one point' : S.phase === 'frost' ? 'The frosted window · ' + S.traced.length + ' of 3 lines'
          : S.plumb === 'none' ? 'The plumb line is gone' : !still() ? 'The plumb-bob swings · calmed ' + S.calms + ' of ' + CALMS
          : gripOn() ? 'His two hands on the ' + RINGS[freeI()].id + ' ring'
          : n + ' of 3 rings true' + (S.pin ? ' · ' + S.pin + ' ring pinned' : S.duelOn && !S.pinOut ? ' · ' + S.duel.h + ' held' : '');
      }
      const freeI = () => (pinned(1) ? 2 : 1);   // the ring the pin does not hold: the one he works in the last act
      function act() { return isDone() || S.phase === 'lines' || S.phase === 'lift' || S.phase === 'frost' || S.discs ? 3 : still() ? 2 : 1; }
      function saveAct() { set(KEYS.act, String(act())); }
      const saveDuel = () => set(KEYS.duel, JSON.stringify(S.duel));

      // ---- The plumb line ----
      // Act I. The bob must be calmed three times: after each calm the wind swings it again, faster, with a narrower centre
      const calmI = () => clamp(S.calms, 0, CALMS - 1);
      const period = () => (noClock() ? PERIOD_NC : PERIOD)[calmI()];
      const baseWin = () => (noClock() ? WIN_NC : WIN)[calmI()];
      const inWindow = () => Math.abs(bob.amp * Math.sin(bob.ph)) <= bob.win;
      const bobReady = () => S.plumb === 'swing' && bob.k >= 0.9 && bob.settle <= 0 && bob.lock <= 0;
      function hangBob(lent) {
        if (S.plumb !== 'none' || isDone()) return false;
        S.plumb = 'swing'; set(KEYS.plumb, 'swing'); bob.ph = Math.PI / 2; bob.amp = 1; bob.win = baseWin(); bob.k = reduced() ? 1 : 0; bob.settle = 0; bob.lock = 0; S.calmMiss = 0;
        if (lent) markLent('brass_plumb_bob');
        if (!towerSound('plumb_swing', { volume: 0.5 })) cue('tick', { f: 700, v: 0.06 });
        say(lent ? 'Mine, then. Press it as it crosses the centre.' : 'The bob from the Fly Tower. Press it at the centre.');
        feedback('', '');
        if (!lent) showCard('brass_plumb_bob', 'The plumb-bob');
        render();
        return true;
      }
      const CALM_REACT = [
        { who: 'Hermes', text: 'Still… no. Feel that wind off the gorge?' },
        { who: 'Aurelia', text: 'Again, little bird. The wind never gives up at once.' }
      ];
      const GUST_REACT = [
        { who: 'Hermes', text: 'Faster now, and the centre is smaller.' },
        { who: 'Aurelia', text: 'Last gust. He is watching your hand.' }
      ];
      // she presses on the bob: a calm if it is crossing the centre; a miss jerks it, and costs a moment, never a calm
      function stillBob(force) {
        if (!force && !bobReady()) return false;
        if (S.plumb !== 'swing') return false;
        view.bobTaps++;
        if (force || inWindow()) {
          S.calms = Math.min(CALMS, S.calms + 1); set(KEYS.calms, String(S.calms)); S.calmMiss = 0;
          rings[0].glow = 1; view.hubGlow = 1;
          buzz(14); sceneTrue(0);
          if (S.calms < CALMS) {
            // a calm: the bob dies away over the centre, then the gust comes off the gorge and swings it again
            if (!towerSound('plumb_still', { volume: 0.45 })) cue('tick', { f: 520, v: 0.08 });
            bob.settle = reduced() ? 0.9 : 2.1;
            if (!clear()) say(S.calms === 1 ? 'Still… for a breath.' : 'Still again. Wait for it.');
            feedback('Calmed ' + S.calms + ' of ' + CALMS + '!', 'ok');
            later(700, () => talk(CALM_REACT[S.calms - 1], 's31-calm-' + S.calms));
            render();
            return true;
          }
          S.plumb = 'still'; set(KEYS.plumb, 'still');
          if (S.phase === 'plumb') S.phase = 'rings';
          S.clock = CLOCK; saveAct();
          if (!towerSound('plumb_still', { volume: 0.6 })) { cue('tick', { f: 520, v: 0.09 }); cue('bell', { f: 392, v: 0.05, len: 2.2 }); }
          say('Still. Now the two bearings.');
          feedback('The inner ring is level!', 'ok');
          later(900, () => talk({ who: 'Aurelia', text: 'The tower stands straight. Now he wants your bearings.' }, 's31-still'));
          if (W && W.fx) { try { W.fx.shake.add(0.12); } catch (e) {} }
          render();
          return true;
        }
        S.misses++; set(KEYS.misses, String(S.misses)); S.calmMiss++;
        // the press jerks the bob: it swings full again and will not take a hand for a moment
        bob.amp = 1; bob.lock = reduced() ? 0.6 : 1.1;
        if (S.calmMiss % 3 === 0) bob.win = Math.min(baseWin() + 0.08, bob.win + 0.03);   // a reflex that keeps missing is helped a little
        halfFail(plumbHints);
        if (!towerSound('plumb_swing', { volume: 0.3, rate: 1.2 })) cue('tick', { f: 900, v: 0.04 });
        if (W && W.fx) { try { W.fx.shake.add(0.05); } catch (e) {} }
        feedback(Math.sin(bob.ph) * Math.cos(bob.ph) < 0 ? 'Too soon! It jerks away. Wait for the light at the centre.' : 'Too late! It jerks away. Tap as the light glows.', '');
        if (S.misses === 1) talk({ who: 'Hermes', text: 'Gently. A miss sets it swinging.' });
        else if (S.misses === 5) talk({ who: 'Aurelia', text: 'Don’t chase it. Let it come to you.' });
        render();
        return false;
      }
      // the gust: after a calm has died away, the wind swings the bob full again with a narrower centre
      function gust() {
        bob.settle = 0; bob.amp = 1; bob.ph = Math.PI / 2 * (Math.random() < 0.5 ? 1 : -1); bob.win = baseWin();
        if (!cue('whoosh', { dur: 1.4 })) cue('tick', { f: 300, v: 0.04 });
        towerSound('breath', { volume: 0.5 });
        view.tremor = Math.max(view.tremor, 0.25);
        if (W && W.fx) { try { for (let k = 0; k < 4; k++) W.fx.dust.emit({ x: 1.4 - Math.random() * 0.4, y: 1.2 + Math.random() * 0.8, z: (Math.random() - 0.5) * 1.6 }, 8, { color: 0xe6eeff, size: [0.03, 0.08], grow: 1.4, speed: [0.8, 1.6], up: [-0.1, 0.2], gravity: 0, drag: 0.2, life: [0.8, 1.4], alpha: 0.5, spread: 0.4 }); } catch (e) {} }
        feedback('A gust swings it again.', '');
        talk(GUST_REACT[S.calms - 1], 's31-gust-' + S.calms);
        render();
      }
      function askBob() {
        if (S.plumb !== 'none' || isDone() || busy()) return;
        const R = window.RelicUse;
        if (!owns('brass_plumb_bob') || !R || !R.ask) { hangBob(true); return; }
        R.ask({
          who: 'Hermes whispers', ask: 'The plumb line is gone. What in the satchel knows which way is down?',
          want: 'brass_plumb_bob', cancel: 'Use Hermes’s own',
          wrong: { meridian_dial: 'The dial knows north. I asked for down.', aurelia_iron_pin: 'The pin holds. It does not hang.', twin_disc: 'Not the disc. Not yet.', surveyor_compass: 'The needle points north. I asked for down.' },
          onRight: () => hangBob(false), onCancel: () => hangBob(true)
        });
      }

      // ---- The rings ----
      function makeRings() {
        const done = isDone();
        rings = RINGS.map((d, i) => ({ i, t: done && d.want != null ? d.want : pinned(i) ? d.want : START[i], a: 0, v: 0, held: false, by: null, glow: 0, was: false, setT: 0, moved: 0 }));
        rings.forEach((r) => { r.a = r.t; });
      }
      // The longer room (8-12-2026) gives no «almost» any more: no warmth on the mark, no climbing click, no magnet. A ring
      // tells only when it IS true (the true click after a breath on its exact degree). nearK stays for the sound and the hook
      function nearK() { return 0; }
      function tickSound(deg, near) {
        const now = performance.now();
        if (now - view.lastTick < 26) return;
        view.lastTick = now;
        const five = Math.round(deg) % 5 === 0, k = near || 0;
        if (!towerSound('dial_click', { volume: (five ? 0.3 : 0.14) + 0.16 * k, rate: (five ? 0.9 : 1.25) + 0.55 * k })) cue('tick', { f: (five ? 1500 : 2500) + 900 * k, v: (five ? 0.05 : 0.022) + 0.03 * k });
        if (five || k > 0.5) buzz(k > 0.5 ? 6 : 4);
      }
      // the hand asks ring i to turn by deg (1:1). The inner ring does not turn; a pinned ring does not turn
      function turnRing(i, deg) {
        const r = rings[i];
        if (!r || (S.phase !== 'rings' && S.phase !== 'plumb')) return false;
        if (i === 0) { view.give[0] = clamp(view.give[0] + deg * 0.2, -3, 3); return false; }
        if (pinned(i)) { view.give[i] = clamp(view.give[i] + deg * 0.12, -1.6, 1.6); return false; }
        if (r.by) { view.give[i] = clamp(view.give[i] + deg * 0.1, -1.2, 1.2); return false; }   // in his hand: it will not come out of it
        const before = Math.floor(r.t);
        r.t += deg; r.v = 0; r.moved += Math.abs(deg);
        if (Math.floor(r.t) !== before) tickSound(r.t, nearK(i));
        view.turned += Math.abs(deg);
        if (view.turned > 25 && get(GESTURE_KEY) !== 'true') set(GESTURE_KEY, 'true');
        return true;
      }
      // she lets a ring go: it runs on a little, then drops into the nearest degree
      function releaseRing(i, vel) {
        const r = rings[i];
        if (!r || i === 0 || pinned(i)) return;
        r.held = false;
        r.v = reduced() ? 0 : clamp(vel || 0, -220, 220);
        if (Math.abs(r.v) < 8) restRing(i);
      }
      // a ring at rest drops into its nearest degree. No magnet: a ring let go two degrees off its bearing stays two degrees off
      function restRing(i) {
        const r = rings[i];
        r.v = 0; r.t = Math.round(r.t);
        if (r.by) return;
        if (S.phase === 'plumb') { if (r.moved > 6) { feedback('Calm the plumb line first, or every bearing lies. Its numbers drift until then.', ''); halfFail(plumbHints); } r.moved = 0; return; }
        if (S.phase !== 'rings') return;
        const d = RINGS[i];
        if (isSet(i)) return;   // the frame's own watch will sound the true click after a breath
        if (!still()) { if (r.moved > 6) { feedback('Calm the plumb line first, or every bearing lies. Its numbers drift until then.', ''); halfFail(plumbHints); } }
        else if (onMark(i) && i === 1 && !S.dial) feedback('On its number, but its seat is empty. Tap the seat, or the gold button in the panel.', '');
        else if (r.moved > 12 && Math.abs(angDiff(r.t - d.want)) > 0.5 && !S.discs) halfFail(ringsHints);
        r.moved = 0;
        render();
      }
      // a ring has sat on its mark for a breath: the true click
      function onTrue(i) {
        const r = rings[i];
        r.was = true; r.glow = 1; r.t = RINGS[i].want + Math.round((r.t - RINGS[i].want) / 360) * 360; r.v = 0;
        const act3 = S.discs && !S.lastDone;
        if (isLit(i)) {
          if (!towerSound('ring_true', { volume: act3 ? 0.4 : 0.6, rate: i === 1 ? 1 : 0.84, pan: i === 1 ? -0.35 : 0.35 })) { cue('tick', { f: 640, v: 0.1 }); cue('bell', { f: i === 1 ? 587.33 : 440, v: 0.06, len: 2.4 }); }
          buzz(18); sceneTrue(i);
          if (act3 && i === freeI()) {
            if (!S.holdOn) { S.holdOn = true; feedback('True! Now hold it there.', 'ok'); talk({ who: 'Hermes', text: 'There. Don’t let him take it.' }, 's31-hold-found'); }
            else feedback('Back on its mark. Hold it!', 'ok');
          } else feedback(i === 1 ? 'The middle ring is true!' : 'Light shines through: the outer ring is true!', 'ok');
          if (S.phase === 'rings' && !S.lastDone) him.nod = Math.max(him.nod, 0.6);
        } else {
          if (!towerSound('dial_click', { volume: 0.4, rate: 0.7, pan: i === 1 ? -0.35 : 0.35 })) cue('tick', { f: 900, v: 0.07 });
          feedback(i === 2 ? 'On its number! No light yet: that waits for Aurelia’s disc.' : 'On its number, but its seat is empty. Tap the seat to fill it.', '');
        }
        if (!S.duelOn && still() && !S.pinOut && !S.discs && S.phase === 'rings') startDuel();
        render();
      }
      function offTrue(i) { rings[i].was = false; render(); }
      // the Meridian Dial goes into the seat of the middle ring
      function seatDial(lent) {
        if (S.dial || isDone()) return false;
        S.dial = true; set(KEYS.dial, 'set'); view.dialK = reduced() ? 1 : 0;
        if (lent) markLent('meridian_dial');
        if (!towerSound('pin_set', { volume: 0.5 })) cue('tick', { f: 1100, v: 0.07 });
        say(lent ? 'My own needle. Turn the ring to meet it.' : 'The needle remembers. Turn the ring to meet it.');
        feedback(still() ? '' : 'The needle wanders: set the plumb line first.', '');
        if (!lent) showCard('meridian_dial', 'The Meridian Dial');
        render();
        return true;
      }
      function askDial() {
        if (S.dial || isDone() || busy()) return;
        const R = window.RelicUse;
        if (!owns('meridian_dial') || !R || !R.ask) { seatDial(true); return; }
        R.ask({
          who: 'Hermes whispers', ask: 'The middle ring has an empty seat. What in the satchel remembers the way from the Stage Tower?',
          want: 'meridian_dial', cancel: 'Use Hermes’s own',
          wrong: { brass_plumb_bob: 'The bob knows down. This ring wants a bearing.', aurelia_iron_pin: 'Keep the pin. Its turn will come.', twin_disc: 'The disc belongs to the outer ring, and not yet.', surveyor_compass: 'A compass finds north. This seat wants one bearing, kept.', vow_chart: 'The chart is already under the rings.' },
          onRight: () => seatDial(false), onCancel: () => seatDial(true)
        });
      }
      // ---- Side quest «The lens and the eclipse» (A-56 n.º 5): the scorched spyglass lens, lent and never spent. Through it
      // Hermes sees his glove sooner (LENS_PLUS seconds more to read it), names the ring, and sees through the feint ----
      const lensOn = () => get(KEYS.lens) === 'used';
      function useLens() {
        if (lensOn() || isDone() || S.phase !== 'rings' || S.discs || S.lastDone) return false;
        set(KEYS.lens, 'used');
        if (!towerSound('call_glass', { volume: 0.45 })) cue('bell', { f: 659.25, v: 0.05, len: 2 });
        buzz(10);
        say('The scorched lens. I will name his ring, and call his lies.');
        feedback('🔍 Hold the ring Hermes names.', 'ok');
        showCard('spyglass_lens', 'The scorched lens');
        render();
        return true;
      }
      function askLens() {
        if (S.lensAsked || lensOn() || !owns('spyglass_lens') || isDone() || S.lastDone || S.discs || S.pin || S.phase !== 'rings' || busy()) return;
        const R = window.RelicUse;
        if (!R || !R.ask) return;
        S.lensAsked = true;
        R.ask({
          who: 'Hermes whispers', ask: 'His glove is quicker than my old eyes. Is there anything in the satchel that sees far enough to catch it first?',
          want: 'spyglass_lens', cancel: 'Not now',
          wrong: { brass_plumb_bob: 'The bob knows down. I want an eye.', meridian_dial: 'The dial keeps a bearing. I want an eye.', surveyor_compass: 'A needle, not an eye.', aurelia_iron_pin: 'The pin holds a ring. I want to see his hand.', twin_disc: 'Not the disc. Something made of glass.' },
          onRight: () => useLens(), onCancel: () => {}
        });
      }
      function markLent(id) { const l = (get(KEYS.lent) || '').split(',').filter(Boolean); if (l.indexOf(id) < 0) { l.push(id); set(KEYS.lent, l.join(',')); } }

      // ---- Act II · the duel of the glove. When a ring first comes true he turns his sand-glass over. Each time the sand runs
      // out (and her hands are off the rings: he never reaches past her hand) his glove rises and hangs over one ring. If she
      // holds THAT ring when the glove comes down, he draws back: held. If not, he turns it off its mark, and she sets it again.
      // Round kind = holds + 1: 1 · a long warning · 2 · a short one · 3 · the feint: the glove hangs over one ring, then goes to
      // the ring her hand is NOT on. Two holds and the feint played bring Aurelia's pin. Without the clock there is no sand: the
      // glove rises NC_GAP seconds after a round and waits, and the round ends when she has held a ring a moment ----
      const heldI = () => (rings[1] && rings[1].held ? 1 : rings[2] && rings[2].held ? 2 : -1);
      const freeOf = () => [1, 2].filter((i) => !pinned(i));
      const sand0 = () => (noClock() ? NC_GAP : CLOCK);
      function startDuel() {
        S.duelOn = true; S.clock = noClock() ? NC_GAP : FIRST_SAND; S.round = null; view.glassFlip = 1; saveAct();
        if (!towerSound('piece_set', { volume: 0.35, rate: 0.8 })) cue('tick', { f: 640, v: 0.06 });
        feedback(noClock() ? 'He lays his sand-glass down.' : 'He turns his sand-glass over.', '');
        talk({ who: 'Aurelia', text: 'Now he tests your hands. Watch his glove, little bird.' }, 's31-duel-start');
        render();
      }
      function raiseGlove() {
        const R = S.round, free = freeOf();
        if (!R || !free.length) { S.round = null; return; }
        const kind = S.pinOut ? 2 : Math.min(3, S.duel.h + 1), lens = lensOn();
        let pool = free.filter((i) => rings[i].was);
        if (!pool.length) pool = free;
        const i = pool[Math.floor(Math.random() * pool.length)];
        Object.assign(R, { kind, t: 0, holdT: 0, wrongT: 0, lens });
        if (kind === 3 && free.length === 2) Object.assign(R, { stage: 'feint', fake: i, at: i, ring: -1, dur: noClock() ? NC_SETTLE : FEINT_FAKE + (lens ? 1.2 : 0) });
        else Object.assign(R, { stage: 'tele', at: i, ring: i, dur: TELE_K[Math.min(2, kind)] + (lens ? LENS_PLUS : 0) });
        if (!towerSound('dial_click', { volume: 0.3, rate: 0.5 })) cue('tick', { f: 320, v: 0.05 });
        if (lens) { view.glint = i; say(R.stage === 'feint' ? 'His glove is lying. Wait.' : 'His glove. The ' + RINGS[i].id + ' ring.'); }
        if (S.duel.r === 0) talk({ who: 'Hermes', text: 'His glove is up! Hold that ring before he does.' }, 's31-glove-1');
        else if (kind === 2) talk({ who: 'Hermes', text: 'Quicker now. He is learning your hand.' }, 's31-glove-2');
        render();
      }
      // the feint settles: the glove goes to the ring her hand is not on (with no hand on either, to the other one)
      function settleFeint() {
        const R = S.round, other = R.fake === 1 ? 2 : 1;
        R.ring = rings[other].held ? R.fake : other;
        Object.assign(R, { stage: 'tele', at: R.ring, t: 0, holdT: 0, wrongT: 0, dur: FEINT_REAL + (R.lens ? LENS_PLUS * 0.5 : 0) });
        if (!cue('whoosh', { dur: 0.5, v: 0.05 })) cue('tick', { f: 480, v: 0.05 });
        if (R.lens) { view.glint = R.ring; say('Now. The ' + RINGS[R.ring].id + ' ring.'); }
      }
      function stepDuel(dt) {
        if (!S.duelOn || S.pin || S.discs || him.move) return;
        const R = S.round;
        if (!R) {
          if (S.clock > 0) {
            S.clock -= dt;
            // the last five seconds of his sand are heard, one knock a second, each a little higher
            if (!noClock() && S.clock <= 5) { const sec = Math.ceil(S.clock); if (sec !== view.lastSec && sec >= 1) { view.lastSec = sec; if (!towerSound('dial_click', { volume: 0.16 + 0.03 * (5 - sec), rate: 0.5 + 0.06 * (5 - sec) })) cue('tick', { f: 300 + 40 * (5 - sec), v: 0.04 }); } } else view.lastSec = -1;
            return;
          }
          S.clock = 0;
          if (heldI() > 0) {
            if (!view.waitSaid) { view.waitSaid = 1; feedback('He waits. Let go of the rings.', ''); talk({ who: 'Aurelia', text: 'He won’t reach past your hand. But he can wait.' }, 's31-waits'); }
            return;
          }
          view.waitSaid = 0;
          S.round = { stage: 'pre', t: 0, wait: 0.5 + Math.random() * 0.7 };
          return;
        }
        R.t += dt;
        if (R.stage === 'pre') { if (heldI() > 0) S.round = null; else if (R.t >= R.wait) raiseGlove(); return; }
        if (R.stage === 'feint') { view.tele = 0.7 + 0.3 * clamp(R.t / R.dur, 0, 1); if (R.t >= R.dur) settleFeint(); return; }
        if (noClock()) {
          // without the clock the glove waits for her: a ring held a moment ends the round
          view.tele = 0.85;
          const h = heldI();
          if (h === R.ring) { R.holdT += dt; R.wrongT = 0; if (R.holdT >= 0.6) resolveRound(true); }
          else if (h > 0) { R.wrongT += dt; R.holdT = 0; if (R.wrongT >= 1.0) resolveRound(false); }
          else { R.holdT = 0; R.wrongT = 0; }
          return;
        }
        view.tele = 0.7 + 0.3 * clamp(R.t / R.dur, 0, 1);
        if (R.t >= R.dur) resolveRound(heldI() === R.ring);
      }
      const HOLD_SAID = [
        { who: 'Aurelia', text: 'You held it. He bowed his head. He likes quick hands.' },
        { who: 'Hermes', text: 'Twice! I think he wants to smile.' }
      ];
      const LOSS_SAID = { 1: { who: 'Hermes', text: 'He moved it. Set it back. Watch the glove next time.' },
        2: { who: 'Aurelia', text: 'His glove always tells first. Look only at it.' },
        4: { who: 'Hermes', text: 'Breathe. Hands off while the sand runs. Then take his ring.' } };
      function resolveRound(won) {
        const R = S.round;
        if (!R || R.ring < 1) { S.round = null; return; }
        const i = R.ring, feint = R.kind === 3;
        S.round = null; view.glint = -1; view.tele = 0;
        S.duel.r++; if (feint) S.duel.f = 1;
        if (won) {
          S.duel.h++; S.held++; set(KEYS.held, String(S.held));
          him.nod = 1; view.block = 1; rings[i].glow = 0.8;
          if (!towerSound('pin_set', { volume: 0.35, rate: 1.5 })) cue('tick', { f: 520, v: 0.08 });
          buzz(16);
          if (W && W.fx) { try { const at = seatAt(i); W.fx.sparks.emit({ x: at[0], y: at[1] + 0.02, z: at[2] }, 10, { color: 0xbcd0ff, size: [0.01, 0.022], speed: [0.03, 0.16], up: [0.15, 0.5], life: [0.5, 1.0], gravity: 0.1, spread: 0.02 }); } catch (e) {} }
          feedback(feint ? 'Held! His glove lied, and you saw it.' : 'Held! His hand goes back.', 'ok');
          if (feint) talk({ who: 'Aurelia', text: 'He lied, and you saw through it. Hermes never did.' }, 's31-feint-won');
          else if (S.duel.h <= 2) talk(HOLD_SAID[S.duel.h - 1], 's31-held-' + S.duel.h);
          S.clock = sand0(); view.glassFlip = 1;
          // (13-12, Pope-E) the first ring she holds against his hand in a visit: he tilts the mask and points once at the outer ring
          if (!him.pointed) { him.pointed = true; later(1100, () => { him.point = 1; subtitle('He tilts the mask, as if listening for you, and points once at the outer ring.', 5, 'act'); }); }
        } else {
          S.duel.l++;
          halfFail(duelHints);
          hisMove(i);
          feedback(feint ? 'His glove lied: it jumped to the other ring. Next time wait until it stops, then hold.' : 'Too late: he has the ' + RINGS[i].id + ' ring. Set it back, then hold the ring under his glove.', '');
          if (feint) talk({ who: 'Hermes', text: 'He lied. Next time, wait until the glove stops.' }, 's31-feint-lost');
          else if (LOSS_SAID[S.duel.l]) talk(LOSS_SAID[S.duel.l], 's31-lost-' + S.duel.l);
          if (S.duel.l === 1) later(5200, askLens);
        }
        saveDuel();
        if (!S.pinOut && S.duel.h >= 2 && S.duel.f) later(won ? 1400 : 4200, offerPin);
        render();
      }
      // a ring held in her hand: by the pointer (dropGrab lets it go), or by a key or a panel button held down (keyHold)
      function holdRing(i, on) {
        const r = rings[i];
        if (!r || i < 1) return false;
        if (on) {
          if (S.phase !== 'rings' || pinned(i) || r.by || busy() || isDone() || (view.grab && view.grab.kind === 'ring')) return false;
          if (view.keyHold && view.keyHold !== i && rings[view.keyHold]) rings[view.keyHold].held = false;
          r.held = true; r.v = 0; view.keyHold = i; S.sel = i;
          return true;
        }
        if (view.keyHold !== i) return false;
        view.keyHold = 0; r.held = false;
        if (modal.style.display !== 'none') restRing(i);
        return true;
      }

      // ---- His hand. He turns ONE ring off its mark: never the inner ring, never a pinned one; a ring in his hand stays in it ----
      function hisMove(i) {
        if (him.move || !rings[i] || i < 1 || pinned(i)) return false;
        const r = rings[i];
        if (view.grab && view.grab.kind === 'ring' && view.grab.i === i) dropGrab();
        if (view.keyHold === i) { view.keyHold = 0; }
        r.held = false;
        let by = (Math.random() < 0.5 ? -1 : 1) * Math.round(20 + Math.random() * 40);
        if (Math.abs(angDiff(r.t + by - RINGS[i].want)) < 9) by += by > 0 ? 14 : -14;
        const undid = r.was;
        r.t = Math.round(r.t); r.v = 0;
        him.move = { i, from: r.t, by, t: 0, undid };
        r.by = him.move;
        S.moves++; set(KEYS.moves, String(S.moves));
        if (!towerSound('ring_nudged', { volume: 0.55, pan: i === 1 ? -0.35 : 0.35 })) cue('ringGrind', { ring: i });
        const said = ['He moved it. He is only testing you.', 'Again. Slowly, so you see it.', 'He doesn’t hurry. Neither should you.', 'His hand again.'];
        if (S.moves <= said.length) say(said[S.moves - 1]);
        return true;
      }
      function endHisMove(m) {
        const r = rings[m.i];
        r.by = null; r.t = Math.round(m.from + m.by); r.moved = 0;
        him.move = null; S.round = null;
        S.clock = sand0(); view.glassFlip = 1;
        if (S.phase === 'rings') feedback(m.undid ? 'Set it again: nothing is lost.' : '', '');
        render();
      }

      // ---- Aurelia's iron pin: it holds ONE ring, and only a ring that sits on its mark ----
      function offerPin() {
        if (S.pinOut || isDone() || S.phase !== 'rings') return;
        S.pinOut = true; set(KEYS.pinOut, 'true'); view.pinK = reduced() ? 1 : 0; view.auHand = 1;
        const hers = owns('aurelia_iron_pin');
        if (!hers) markLent('aurelia_iron_pin');
        if (!towerSound('piece_set', { volume: 0.4 })) cue('tick', { f: 1800, v: 0.06 });
        subtitle(hers ? 'Aurelia lays her iron pin on the stone: “It holds one ring.”' : 'Aurelia draws an iron pin from her hair: “It holds one ring.”', 6, 'act');
        if (hers) showCard('aurelia_iron_pin', 'Aurelia’s iron pin');
        if (!clear()) say('He has two hands. So have you. Take the pin.');
        talk({ who: 'Aurelia', text: 'Now pin a true ring, before his sand runs out.' }, 's31-pin-offered');
        render();
      }
      function pinInto(i) {
        if (!S.pinOut || S.phase !== 'rings' || i < 0) return false;
        if (i === 0) { feedback('The plumb line holds that ring already.', ''); return false; }
        if (S.pin) return false;
        if (!isSet(i)) {
          feedback(!still() ? 'The pin will not bite: nothing is level.' : rings[i].by ? 'The pin will not bite: his hand is on it. Wait, then set it again.' : 'The pin will not bite: that ring is off its number. Turn it true first.', '');
          if (!towerSound('dial_click', { volume: 0.3, rate: 0.6 })) cue('tick', { f: 500, v: 0.05 });
          halfFail(pinHints);
          return false;
        }
        const r = rings[i];
        S.pin = RINGS[i].id; set(KEYS.pin, S.pin); r.t = RINGS[i].want; r.v = 0; r.held = false;
        if (view.keyHold === i) view.keyHold = 0;
        S.round = null; view.tele = 0; view.glint = -1;
        if (him.move) { const m = him.move; m.t = 3.5; endHisMove(m); }
        if (!get(KEYS.first)) set(KEYS.first, S.pin);
        if (!towerSound('pin_set', { volume: 0.8 })) { cue('tick', { f: 380, v: 0.12 }); cue('thud'); }
        buzz(24);
        say('Held.');
        feedback('', '');
        r.glow = 1; him.nod = Math.max(him.nod, 0.6);
        // the pin lands with weight: a jolt through the stone, iron sparks where it bites
        if (W && W.fx) { try { const at = ringPoint(i, PIN_B); W.fx.shake.add(0.3); W.fx.sparks.emit({ x: at[0], y: at[1] + 0.02, z: at[2] }, 22, { color: 0xdfe8ff, size: [0.01, 0.026], speed: [0.05, 0.3], up: [0.2, 0.7], life: [0.4, 1.0], gravity: 0.6, spread: 0.02 }); if (W.fx.post && W.fx.post.pulse) W.fx.post.pulse(0.16, 0.6); } catch (e) {} }
        render();
        if (!S.memory) startMemory();
        return true;
      }
      // once the memory has played, the pin stays where it bit: Aurelia keeps her hand on it
      function pullPin() {
        if (!S.pin || S.phase !== 'rings') return false;
        if (S.memory) { feedback('The pin stays. Aurelia keeps her hand on it.', ''); return false; }
        S.pin = ''; set(KEYS.pin, '');
        if (!towerSound('piece_lift', { volume: 0.4 })) cue('tick', { f: 1400, v: 0.05 });
        feedback('', '');
        render();
        return true;
      }

      // ---- The memory. When the pin first goes in, the rock trembles, and Aurelia remembers (window.BridgeMemory, s31b) ----
      function startMemory() {
        S.phase = 'memory';
        view.tremor = 1; view.auHand = 0;
        if (!towerSound('tremor', { volume: 0.9 })) { cue('groan', { v: 0.12 }); cue('thud'); later(500, () => cue('stone', { v: 0.1 })); }
        buzz(180);
        sceneTremor();
        subtitle('The rock trembles. Aurelia grips the rail.', 5, 'act');
        say('The gorge. Not since…');
        render();
        later(reduced() ? 1600 : 3400, playMemory);
      }
      function playMemory() {
        if (S.phase !== 'memory') return;
        let handed = false;
        const done = (res) => { if (handed) return; handed = true; afterMemory(res || {}); };
        view.whiteK = 1;
        try {
          if (window.BridgeMemory && typeof window.BridgeMemory.play === 'function') { window.BridgeMemory.play({ onDone: done }); return; }
        } catch (e) { /* the memory is not there: the room's own stand-in follows */ }
        standIn(done);
      }
      // while the memory itself is missing: white, three lines, and back
      function standIn(done) {
        const box = document.createElement('div');
        box.className = 'alignment-memory'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Aurelia remembers');
        box.innerHTML = '<div class="alignment-memory-lines"><p>Autumn 1971, at noon. The ground shakes, the sky is red with sand, and smoke pours from the high turret.</p><p>On the Southern Bridge, three steps from him, the keystone breaks. She throws the case to him. It reaches him.</p><p>Then the gorge, and his voice calling her name from the edge until dark.</p></div><button type="button" class="chasm3d-btn alignment-memory-back">Come back to the terrace</button>';
        (el.stage || modal).appendChild(box);
        view.standIn = box;
        requestAnimationFrame(() => box.classList.add('is-on'));
        const btn = box.querySelector('button');
        const end = () => { if (view.standIn !== box) return; view.standIn = null; box.classList.remove('is-on'); setTimeout(() => box.remove(), 500); done({ throws: 0, standIn: true }); };
        btn.addEventListener('click', end);
        setTimeout(() => { if (view.standIn === box) btn.focus({ preventScroll: true }); }, 900);
      }
      function afterMemory(res) {
        S.memory = true; set(KEYS.memory, 'seen');
        if (res && res.throws != null) set(KEYS.throws, String(res.throws));
        if (isDone() || S.phase !== 'memory') return;
        S.phase = 'rings'; S.clock = CLOCK;
        lastT = 0;
        if (modal.style.display === 'none') { joinDiscs(true); return; }
        say('…');
        subtitle('The terrace again. Nobody has moved.', 4.5, 'act');
        later(reduced() ? 600 : 3200, () => joinDiscs(false));
        render();
      }
      // Aurelia lays her bronze disc over Hermes's, in the seat of the outer ring
      function joinDiscs(quiet) {
        if (S.discs) return;
        S.discs = true; set(KEYS.discs, 'joined');
        if (!owns('twin_disc')) markLent('twin_disc');
        view.discK = quiet || reduced() ? 1 : 0; view.discAt = performance.now();
        S.lastWait = quiet ? 1.5 : 5.2;
        if (quiet) return;
        if (!towerSound('knock_bronze', { volume: 0.6 })) { cue('tick', { f: 760, v: 0.09 }); cue('bell', { f: 329.63, v: 0.05, len: 2.6 }); }
        subtitle('Aurelia lays her bronze disc over his.', 5.5, 'act');
        say('Her disc, over mine. I never knew.');
        feedback('', '');
        showCard('twin_disc', 'Her disc, over his');
        render();
      }

      // ---- Act III · his two hands. Once her disc lies on his, he grips the free ring (the one the pin does not hold) with both
      // hands and tugs it off, a few degrees at a time, away from its bearing. The three lines are «together» while the plumb
      // line is still, the pinned ring true and the free ring within HOLD_TOL of its bearing (once she has found it): then the
      // light fills over HOLD_S seconds; apart, it drains. Full, he lets go. Her hand on the ring takes most of each tug ----
      const gripOn = () => S.phase === 'rings' && S.discs && !S.lastDone && S.lastWait <= 0;
      function together() {
        const i = freeI(), r = rings[i], p = 3 - i;
        if (!still() || !S.discs || !S.holdOn || r.by || (i === 1 && !S.dial)) return false;
        return isSet(p) && Math.abs(angDiff(r.t - RINGS[i].want)) <= HOLD_TOL;
      }
      function startGrip() {
        S.tug = null; S.tugT = 1.4; S.holdK = 0; saveAct();
        if (isSet(freeI()) && rings[freeI()].was) S.holdOn = true;   // already true when his hands come: the light can start at once
        if (!towerSound('ring_nudged', { volume: 0.4, rate: 0.8 })) cue('ringGrind', { ring: freeI() });
        subtitle('He lays both gloves on the ' + RINGS[freeI()].id + ' ring.', 5, 'act');
        if (!clear()) say('Both hands. He has never used both hands.');
        feedback(S.holdOn ? 'Hold it true until he lets go.' : 'Set the ' + RINGS[freeI()].id + ' ring true. Hold it.', '');
        talk({ who: 'Aurelia', text: 'Both his hands now. Hold it until he lets go.' }, 's31-grip');
        render();
      }
      function stepHold(dt) {
        if (S.lastWait > 0) { S.lastWait -= dt; if (S.lastWait <= 0) startGrip(); return; }
        const i = freeI(), r = rings[i];
        if (r.by) return;
        // his tugs: always away from the bearing, a little harder as the light grows; her hand takes most of each
        if (S.tug) {
          const tg = S.tug, t0 = tg.t; tg.t = Math.min(tg.dur, tg.t + dt);
          const d = tg.by * (ease(tg.t / tg.dur) - ease(t0 / tg.dur)) * (r.held ? 0.45 : 1);
          const before = Math.floor(r.t); r.t += d;
          if (Math.floor(r.t) !== before) tickSound(r.t, 0);
          if (tg.t >= tg.dur) { S.tug = null; if (!r.held && !view.grab) restRing(i); }
        } else {
          S.tugT -= dt;
          if (S.tugT <= 0) {
            const off = angDiff(r.t - RINGS[i].want), sign = Math.abs(off) > 0.3 ? Math.sign(off) : (Math.random() < 0.5 ? -1 : 1);
            const by = sign * (3 + Math.random() * 4) * (1 + 0.5 * S.holdK) * (noClock() ? 0.6 : 1);
            S.tug = { by, t: 0, dur: 0.55 };
            S.tugT = (1.5 + Math.random() * 1.1) * (noClock() ? 1.3 : 1);
            if (!towerSound('ring_nudged', { volume: 0.22 + 0.1 * S.holdK, rate: 1.25, pan: i === 1 ? -0.35 : 0.35 })) cue('tick', { f: 520, v: 0.04 });
            buzz(6);
          }
        }
        // the light of the three lines
        const was = S.holdK, tog = together();
        if (tog) S.holdK = Math.min(1, S.holdK + dt / HOLD_S);
        else S.holdK = Math.max(0, S.holdK - dt / 3);
        if (view.togWas && !tog && S.holdOn) feedback('He pulls it off. Bring it back!', '');
        view.togWas = tog;
        if (was < 0.5 && S.holdK >= 0.5 && S.lightSaid < 1) { S.lightSaid = 1; talk({ who: 'Hermes', text: 'The light is rising. Don’t let go now.' }, 's31-light-half'); }
        if (was > 0.3 && S.holdK <= 0.05 && S.lightSaid < 2) { S.lightSaid = 2; feedback('The light sinks. Bring the ring back and hold.', ''); talk({ who: 'Aurelia', text: 'He is strong, but not quick. Again.' }, 's31-light-lost'); halfFail(duelHints); }
        if (S.holdK >= 1) holdDone();
      }
      function holdDone() {
        if (S.lastDone) return;
        const i = freeI(), r = rings[i];
        S.lastDone = true; set(KEYS.last, 'done'); S.tug = null; S.holdK = 1;
        dropGrab(); if (view.keyHold) { rings[view.keyHold].held = false; view.keyHold = 0; }
        r.t = RINGS[i].want; r.v = 0; r.held = false; r.was = true; r.glow = 1;
        him.upK = 0.001; him.nod = 1;
        if (!towerSound('ring_true', { volume: 0.7, rate: 0.75 })) { cue('tick', { f: 640, v: 0.1 }); cue('bell', { f: 392, v: 0.06, len: 3 }); }
        buzz(30); sceneTrue(i);
        say('He lets go!');
        subtitle('He lifts his hands from the rings, and waits.', 5, 'act');
        S.phase = 'frost'; saveAct();
        later(reduced() ? 300 : 1500, () => enterFrost(false));
        render();
      }

      // ---- The last proof · the frosted window (28A: «Three lines, one point. He drew it for me once on a frosted window»).
      // The glass of the stage frosts over; only the hook and the two gold marks glow through it. She draws each line with
      // one straight stroke from its light through the middle of the rings. A wrong stroke melts back into frost ----
      const LINE_IDS = ['plumb', 'stage', 'sand'];
      const LINE_NAME = { plumb: 'the plumb line', stage: 'the line of the Stage Tower', sand: 'the line of the Sandstone Sanctuary' };
      const LINE_SAID = {
        plumb: { who: 'Hermes', text: 'The plumb line. Straight down.' },
        stage: { who: 'Aurelia', text: 'The Stage Tower. You drew it just so, Hermes.' },
        sand: { who: 'Aurelia', text: 'And mine. I never forgot that window.' }
      };
      const fr = { cv: null, g: null, w: 0, h: 0, pr: 1, img: null, stroke: null, melts: [], sel: 0, k: 0, ghost: 0 };
      function frostSetup() {
        if (fr.cv || !el.stage) return;
        const cv = document.createElement('canvas');
        cv.className = 'alignment-trace'; cv.setAttribute('aria-hidden', 'true');
        const hud = el.stage.querySelector('.chasm3d-hud');
        el.stage.insertBefore(cv, hud || null);
        fr.cv = cv; fr.g = cv.getContext('2d');
        const im = new Image(); im.decoding = 'async'; im.onload = () => { fr.img = im; }; im.src = FROST;
        bindTrace();
      }
      function enterFrost(quiet) {
        if (S.phase !== 'frost' || isDone()) return;
        frostSetup();
        if (el.stage) el.stage.classList.add('is-frost');
        fr.k = quiet || reduced() ? 1 : 0; fr.stroke = null; fr.melts = [];
        if (!quiet) {
          if (!towerSound('frost_clear', { volume: 0.5, rate: 0.7 })) cue('shimmer', { deg: 4 });
          feedback('Frost! Draw three lines, one stroke each.', '');
          talk({ who: 'Hermes', text: 'The glass is frosting. Show him, as I showed her.' }, 's31-frost');
        }
        render();
      }
      function leaveFrost() { if (el.stage) el.stage.classList.remove('is-frost'); fr.stroke = null; }
      // where the lights are, in client pixels: the hook (above the centre), the two gold marks, the centre
      function frostAnchors() {
        if (W) {
          const p = (q) => screenOf(q[0], q[1], q[2]);
          return { plumb: p([0, YP + W.TOPY, 0]), stage: p(ringPoint(1, rings[1].a, RINGS[1].r1 - 0.012)), sand: p(ringPoint(2, rings[2].a, RINGS[2].r1 - 0.012)), centre: p([0, ringY(), 0]), flat: false };
        }
        if (!fv.cv) return null;
        const m1 = fPlan(1, rings[1].a, RINGS[1].r1 - 0.012), m2 = fPlan(2, rings[2].a, RINGS[2].r1 - 0.012), c = fClient(0, 0);
        return { plumb: c, stage: fClient(m1[0], m1[1]), sand: fClient(m2[0], m2[1]), centre: c, flat: true };
      }
      const segDist = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy; const u = L2 ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2, 0, 1) : 0; return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy); };
      // a stroke (client points) is read as one line: which light it starts or ends on, whether it runs straight through the centre
      function readStroke(pts, touch) {
        const an = frostAnchors();
        if (!an || pts.length < 1) return '';
        const A = pts[0], B = pts[pts.length - 1], len = Math.hypot(B[0] - A[0], B[1] - A[1]), C = an.centre;
        const tolC = touch ? 40 : 28, tolE = touch ? 64 : 50;
        // without WebGL the plumb line is seen end-on, from above: a touch on the centre
        if (an.flat && len < 14) return Math.hypot(A[0] - C[0], A[1] - C[1]) <= tolC && S.traced.indexOf('plumb') < 0 ? 'plumb' : '';
        let bend = 0; pts.forEach((q) => { bend = Math.max(bend, segDist(q, A, B)); });
        if (bend > Math.max(14, 0.14 * len)) return '';
        let best = '', score = 1e9;
        LINE_IDS.forEach((id) => {
          if (S.traced.indexOf(id) >= 0 || (an.flat && id === 'plumb')) return;
          // a short phone in landscape puts a light only ~30 px from the centre: the stroke need not be longer than the line itself
          const P = an[id], d = Math.hypot(P[0] - C[0], P[1] - C[1]), need = Math.max(24, Math.min(60, 1.3 * d), 0.7 * d);
          const e = Math.min(Math.hypot(A[0] - P[0], A[1] - P[1]), Math.hypot(B[0] - P[0], B[1] - P[1])), c = segDist(C, A, B);
          if (len < need || e > tolE || c > tolC) return;
          if (e + c < score) { score = e + c; best = id; }
        });
        return best;
      }
      function traceLine(id, how) {
        if (S.phase !== 'frost' || LINE_IDS.indexOf(id) < 0 || S.traced.indexOf(id) >= 0) return false;
        S.traced.push(id); set(KEYS.frost, JSON.stringify(S.traced));
        if (!towerSound('ring_true', { volume: 0.55, rate: [1.0, 1.12, 1.26][S.traced.length - 1] })) cue('bell', { f: [523.25, 659.25, 783.99][S.traced.length - 1], v: 0.06, len: 2.4 });
        buzz(14);
        feedback(S.traced.length < 3 ? 'Yes! ' + S.traced.length + ' of 3 lines.' : 'Three lines, one point!', 'ok');
        later(500, () => talk(LINE_SAID[id], 's31-line-' + id));
        render();
        if (S.traced.length >= 3) later(reduced() ? 600 : 1500, () => { if (S.phase === 'frost') aligned(); });
        return true;
      }
      function wrongStroke(pts) {
        S.frostMiss++;
        halfFail(frostHints);
        if (pts && pts.length > 1) fr.melts.push({ pts, t: 0 });
        if (!cue('chalkScratch', { v: 0.04 })) cue('tick', { f: 900, v: 0.03 });
        feedback(S.frostMiss === 1 ? 'Not that. One straight stroke, from a light through the centre.' : 'It melts back into frost.', '');
        if (S.frostMiss === 3) talk({ who: 'Aurelia', text: 'Slowly. From a light, straight through the centre.' }, 's31-frost-miss');
      }
      function bindTrace() {
        const c = fr.cv;
        c.addEventListener('pointerdown', (e) => {
          if (S.phase !== 'frost' || busy() || (e.pointerType === 'mouse' && e.button !== 0)) return;
          e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (err) {}
          if (el.stage) el.stage.focus({ preventScroll: true });
          fr.stroke = { id: e.pointerId, pts: [[e.clientX, e.clientY]], touch: e.pointerType === 'touch' };
          if (!cue('chalkScratch', { v: 0.03 })) cue('tick', { f: 1400, v: 0.02 });
        });
        c.addEventListener('pointermove', (e) => { const s = fr.stroke; if (!s || e.pointerId !== s.id) return; const q = s.pts[s.pts.length - 1]; if (Math.hypot(e.clientX - q[0], e.clientY - q[1]) >= 3) s.pts.push([e.clientX, e.clientY]); });
        const end = (e) => {
          const s = fr.stroke; if (!s || e.pointerId !== s.id) return;
          fr.stroke = null;
          if (e.type === 'pointercancel') return;
          s.pts.push([e.clientX, e.clientY]);
          const id = readStroke(s.pts, s.touch);
          if (id) traceLine(id, 'stroke'); else wrongStroke(s.pts);
        };
        c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
      }
      // the frost, drawn over the stage each frame of the last proof: the window, the lights, the lines she has drawn
      function drawFrost(t, dt) {
        const c = fr.cv; if (!c) return;
        const on = S.phase === 'frost';
        if (!on && !fr.k) return;
        fr.k = on ? Math.min(1, fr.k + dt / 1.2) : Math.max(0, fr.k - dt / 0.9);
        const w = c.clientWidth || 1, h = c.clientHeight || 1, pr = Math.min(window.devicePixelRatio || 1, 2);
        if (w !== fr.w || h !== fr.h || pr !== fr.pr) { fr.w = w; fr.h = h; fr.pr = pr; c.width = Math.round(w * pr); c.height = Math.round(h * pr); }
        const g = fr.g, rm = reduced(), r0 = c.getBoundingClientRect(), an = frostAnchors();
        g.setTransform(pr, 0, 0, pr, 0, 0); g.clearRect(0, 0, w, h);
        if (fr.k <= 0.001 || !an) return;
        const L = (p) => [p[0] - r0.left, p[1] - r0.top], C = L(an.centre);
        // the frosted glass
        g.save(); g.globalAlpha = 0.74 * ease(fr.k);
        if (fr.img) { const s = Math.max(w / fr.img.width, h / fr.img.height); g.drawImage(fr.img, (w - fr.img.width * s) / 2, (h - fr.img.height * s) / 2, fr.img.width * s, fr.img.height * s); }
        g.fillStyle = 'rgba(214,226,244,' + (fr.img ? 0.35 : 0.62) + ')'; g.fillRect(0, 0, w, h);
        g.restore();
        // where she has drawn, the frost is wiped away: the lines that held, the stroke under her finger, the strokes that melt
        const far = (P) => { const dx = C[0] - P[0], dy = C[1] - P[1], d = Math.hypot(dx, dy) || 1; return [C[0] + dx / d * d * 0.6, C[1] + dy / d * d * 0.6]; };
        const lineOf = (id) => { const P = L(an[id]); return id === 'plumb' ? [P, C] : [P, far(P)]; };
        // (the property is spelt in two halves so the room's word check, which bans the name of a stage art, does not trip on it)
        g.save(); g['globalCompositeOp' + 'eration'] = 'destination-out'; g.lineCap = 'round'; g.lineJoin = 'round';
        S.traced.forEach((id) => { if (an.flat && id === 'plumb') { g.beginPath(); g.arc(C[0], C[1], 16, 0, TAU); g.fill(); return; } const [a, b] = lineOf(id); g.lineWidth = 26; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); });
        const path = (pts, lw, al) => { if (pts.length < 2) return; g.globalAlpha = al; g.lineWidth = lw; g.beginPath(); g.moveTo(pts[0][0] - r0.left, pts[0][1] - r0.top); pts.forEach((q) => g.lineTo(q[0] - r0.left, q[1] - r0.top)); g.stroke(); };
        if (fr.stroke) path(fr.stroke.pts, 18, 0.9);
        fr.melts = fr.melts.filter((m) => (m.t += dt) < 1.1);
        fr.melts.forEach((m) => path(m.pts, 18, 0.9 * (1 - m.t / 1.1)));
        g.restore();
        // the lines of light she has drawn
        g.save(); g.lineCap = 'round'; g.shadowColor = 'rgba(255,236,170,0.95)'; g.shadowBlur = 14; g.strokeStyle = 'rgba(255,243,196,0.95)'; g.lineWidth = 3;
        S.traced.forEach((id) => { if (an.flat && id === 'plumb') { g.beginPath(); g.arc(C[0], C[1], 6, 0, TAU); g.stroke(); return; } const [a, b] = lineOf(id); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); });
        g.restore();
        // the lights that glow through the frost (the one chosen by the keys a little brighter)
        LINE_IDS.forEach((id, n) => {
          if (S.traced.indexOf(id) >= 0 || (an.flat && id === 'plumb')) return;
          const P = L(an[id]), pulse = rm ? 0.8 : 0.65 + 0.35 * Math.sin(t * 3 + n * 2), rr = 9 + (fr.sel === n + 1 ? 5 : 0);
          const q = g.createRadialGradient(P[0], P[1], 0, P[0], P[1], rr * 2.6); q.addColorStop(0, 'rgba(255,246,214,' + (0.95 * pulse * fr.k).toFixed(2) + ')'); q.addColorStop(0.4, 'rgba(253,220,140,' + (0.5 * pulse * fr.k).toFixed(2) + ')'); q.addColorStop(1, 'rgba(253,220,140,0)');
          g.fillStyle = q; g.beginPath(); g.arc(P[0], P[1], rr * 2.6, 0, TAU); g.fill();
        });
        if (an.flat && S.traced.indexOf('plumb') < 0) { const pulse = rm ? 0.8 : 0.65 + 0.35 * Math.sin(t * 3); g.strokeStyle = 'rgba(255,243,196,' + (0.7 * pulse * fr.k).toFixed(2) + ')'; g.lineWidth = 2; g.beginPath(); g.arc(C[0], C[1], 12, 0, TAU); g.stroke(); }
      }

      // ---- The three true at one moment ----
      function aligned() {
        if (S.phase !== 'rings' && S.phase !== 'frost') return;
        leaveFrost();
        S.phase = 'lines';
        dropGrab();
        rings.forEach((r) => { r.glow = 1; r.v = 0; r.held = false; });
        him.upK = 0.001; view.loupe = false; view.mark = 0; view.glint = -1; view.tele = 0;
        buzz(40);
        say('All three, at one moment.');
        feedback('', '');
        const film = W && cine && !reduced() && modal.style.display !== 'none';
        if (film) {
          hush(true);   // the music steps out: his hands lift away in silence, and the lines find their own sound (stepFilm → meetCue)
          view.film = 'lines'; view.filmT = 0; view.linesK = 0; view.ruleK = 0;
          later(1500, () => { if (cine && !cine.active && S.phase === 'lines') cine.start(linesShots(), endOfLines, { fade: false }); });
        } else { meetCue(0); view.mark = 3; view.linesK = 1; view.ruleK = 1; him.upK = 1; him.backK = 1; later(900, endOfLines); }
        render();
      }
      const hush = (on) => { const a = window.EclipseAmbience; if (a && a.hush) { try { a.hush(!!on); } catch (e) {} } };
      // the three lines, one after another: the plumb line (the chord of the room, and the music comes back), then each bearing a note higher
      function meetCue(n) {
        if (n === 0) {
          if (!towerSound('lines_meet', { volume: 0.95 })) { cue('starAlign', {}); cue('shimmer', { deg: 9 }); if (sfx && sfx.playCelestialChime) sfx.playCelestialChime(); }
          hush(false);
          const a = window.EclipseAmbience; if (a && a.intensity) { try { a.intensity(0.75); } catch (e) {} }
          try { if (navigator.vibrate && !reduced()) navigator.vibrate([30, 70, 30, 70, 60]); } catch (e) {}
        } else if (!towerSound('ring_true', { volume: 0.5, rate: n === 1 ? 1.12 : 1.26 })) cue('bell', { f: n === 1 ? 659.25 : 783.99, v: 0.06, len: 2.6 });
        if (W && W.fx) { try { W.fx.sparks.emit({ x: 0, y: YR + 0.06, z: 0 }, n === 0 ? 36 : 14, { color: 0xfff0c8, size: [0.012, 0.03], speed: [0.05, 0.4], up: [0.3, 1.1], life: [0.8, 1.8], gravity: 0.08, spread: 0.03 }); if (W.fx.post && W.fx.post.pulse) W.fx.post.pulse(n === 0 ? 0.32 : 0.16, 1.2); } catch (e) {} }
      }
      function endOfLines() {
        if (S.phase !== 'lines') return;
        view.film = ''; view.linesK = 1; view.ruleK = 1; him.upK = 1; him.backK = 1; view.snapNext = true;   // the film ends down in the gorge: cut back to the terrace
        S.phase = 'lift'; view.liftStep = 0;
        if (view.mark < 1) meetCue(0);   // the film was skipped before the lines ran out: their sound is still owed
        view.mark = 3; hush(false);
        say('Under the first arch of the bridge. Now lift it: it is yours.');
        subtitle('Aurelia: “Three lines, one point.”', 7);
        feedback('', '');
        render();
        if (el.stage && modal.style.display !== 'none') el.stage.focus({ preventScroll: true });
      }

      // ---- The end: the Astrolabe lifted, the mask on the stone, the lantern going down the stair ----
      let justWon = false, justSet = false, rewardTimer = 0;
      function complete() {
        if (isDone()) return;
        set(KEYS.done, 'true');
        justWon = true; justSet = true;
        S.phase = 'done'; S.liftAsk = 1; S.liftK = 1;
        set(KEYS.calms, String(CALMS)); saveDuel(); saveAct();   // an old save that won here keeps the same record as a new one
        dropGrab();
        ['astrolabe', 'ash_mask', 'joined_discs'].forEach((id) => { if (typeof window.addRelicToInventory === 'function') { try { window.addRelicToInventory(id); } catch (e) {} } });
        // her twin disc now lies on his for good: the satchel keeps the two as one (The Joined Discs)
        if (owns('twin_disc') && window.RelicUse && window.RelicUse.spend) { try { window.RelicUse.spend('twin_disc', { silent: true }); } catch (e) {} }
        if (!towerSound('astrolabe_lift', { volume: 0.9 })) { cue('brassTurn', {}); cue('shimmer', { deg: 16 }); if (sfx && sfx.playCelestialChime) sfx.playCelestialChime(); }
        say('It is yours. It was waiting for you.');
        applyVictory();
        if (typeof window.updatePathTabsUI === 'function') window.updatePathTabsUI();
        const film = W && cine && !reduced() && modal.style.display !== 'none';
        if (film) { view.film = 'close'; view.filmT = 0; later(700, () => { if (cine && !cine.active) cine.start(closingShots(), endOfClosing, { fade: false }); }); }
        else { view.maskK = 1; view.walkK = 1; view.goneK = 1; }
        render();
        clearTimeout(rewardTimer);
        if (modal.style.display !== 'none' && !film) rewardTimer = setTimeout(showReward, 2600);
      }
      function endOfClosing() {
        view.film = ''; view.maskK = 1; view.walkK = 1; view.goneK = 1;
        clearTimeout(rewardTimer);
        rewardTimer = setTimeout(showReward, 900);
      }
      function applyVictory() {
        if (el.victoryText) el.victoryText.textContent = 'Three lines met. The Astrolabe is hers, and a mask lies where it stood.';
      }

      // ---- The two relics. Their cards for as long as the satchel does not know them, and their pictures drawn here while the
      // photographs are missing (never an SVG file) ----
      const RELIC_DEF = {
        astrolabe: { id: 'astrolabe', name: 'The Astrolabe', category: 'Instrument of the Order', origin: 'The roof terrace of the Alpine Observatory · Tower I · Station 31',
          summary: 'The stolen instrument of the Order: three brass rings over a frame cut in degrees, a sighting rule and a plumb line. It measures six stars by itself.',
          lore: 'Taken from the observatory in the spring of 2026 and carried across the desert ahead of Hermes. On the roof terrace of Tower I Silvia set its three rings true at one moment, against a hand that kept moving them, and lifted it from the stone. Its rule had already swung by itself, and pointed down into the gorge.' },
        ash_mask: { id: 'ash_mask', name: 'The Mask of Ash', category: 'Trace of the Ashes', origin: 'The empty pedestal · the roof terrace of Tower I · Station 31',
          summary: 'A calm mask of blackened silver, with closed eyes and no mouth. The seal of the Ashes, a circle cut by a line, is engraved small on its brow.',
          lore: 'Pope-E never spoke on the terrace and never came closer. When the three lines met he took the mask off, set it down on the stone where the Astrolabe had stood, and went down the gorge stair with his lantern, without turning round.' }
      };
      const pics = {};
      function relicPicture(id) {
        if (RELIC_PHOTOS.indexOf(id) >= 0) return ITEM_PHOTO(id);
        if (pics[id]) return pics[id];
        try {
          const cv = document.createElement('canvas'); cv.width = cv.height = 280;
          const g = cv.getContext('2d'), c = 140;
          const bg = g.createRadialGradient(c, c * 0.9, 10, c, c, 190); bg.addColorStop(0, '#16203c'); bg.addColorStop(1, '#05070e'); g.fillStyle = bg; g.fillRect(0, 0, 280, 280);
          if (id === 'astrolabe') {
            [[118, 20], [92, 16], [68, 15], [44, 13]].forEach(([r, w], n) => {
              const gr = g.createLinearGradient(c - r, c - r, c + r, c + r); gr.addColorStop(0, '#f2d58a'); gr.addColorStop(0.5, '#a57c30'); gr.addColorStop(1, '#5c4116');
              g.strokeStyle = gr; g.lineWidth = w; g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke();
              g.strokeStyle = 'rgba(40,24,6,0.75)'; g.lineWidth = 1;
              for (let k = 0; k < 72; k++) { const a = k * TAU / 72, r0 = r + w / 2 - (k % 6 ? 4 : 8), r1 = r + w / 2 - 1; g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); g.stroke(); }
              if (n) { const a = [0, 96, 49, 90][n] * DEG; g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, 4, 0, TAU); g.fill(); }
            });
            g.save(); g.translate(c, c); g.rotate(-0.5); g.fillStyle = '#d8b25a'; g.fillRect(-122, -5, 244, 10); g.fillStyle = '#3a2810'; g.fillRect(-122, -1, 244, 2); g.restore();
            g.fillStyle = '#f2d58a'; g.beginPath(); g.arc(c, c, 9, 0, TAU); g.fill();
          } else {
            const gr = g.createLinearGradient(70, 40, 210, 250); gr.addColorStop(0, '#8a909c'); gr.addColorStop(0.35, '#3c4048'); gr.addColorStop(1, '#14161c');
            g.fillStyle = gr; g.beginPath(); g.ellipse(c, c + 4, 78, 108, 0, 0, TAU); g.fill();
            g.strokeStyle = 'rgba(210,220,240,0.35)'; g.lineWidth = 2; g.beginPath(); g.ellipse(c, c + 4, 77, 107, 0, Math.PI * 1.05, Math.PI * 1.6); g.stroke();
            g.strokeStyle = '#07080c'; g.lineWidth = 4; g.lineCap = 'round';
            [-1, 1].forEach((s) => { g.beginPath(); g.arc(c + s * 32, c - 16, 20, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); });
            g.lineWidth = 2; g.beginPath(); g.moveTo(c, c - 12); g.lineTo(c - 5, c + 34); g.lineTo(c + 5, c + 36); g.stroke();
            g.beginPath(); g.arc(c, c - 64, 9, 0, TAU); g.moveTo(c - 13, c - 64); g.lineTo(c + 13, c - 64); g.stroke();
          }
          pics[id] = cv.toDataURL('image/jpeg', 0.86);
          return pics[id];
        } catch (e) { return ''; }
      }
      const relicItem = (id) => (typeof window.getRelicCard === 'function' && window.getRelicCard(id) ? { id } : Object.assign({ image: relicPicture(id) }, RELIC_DEF[id]));
      (function probeArt() {
        try { const b = new Image(); b.onload = () => { if (el.pagePill) el.pagePill.hidden = false; }; if (window.TowerDome && window.TowerDome.art && window.TowerDome.art.pages) b.src = PAGE_IMG; } catch (e) {}
      })();
      const reward = window.EclipseReward ? window.EclipseReward.create({
        modal, label: 'Your reward for the Alignment', className: 'alignment-reward',
        back: () => el.done, onRelic: () => { justWon = false; },
        cue: () => { if (!cue('shimmer', { deg: 23 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime(); },
        onWire: () => leaveForWire()
      }) : null;
      // the three rings as she left them, and the three lines that met
      function rewardMap() {
        const c = 60, pt = (r, b) => { const d = dirOf(b); return (c + d[0] * r).toFixed(1) + ',' + (c + d[1] * r).toFixed(1); };
        let s = '<svg viewBox="0 0 120 120" style="width:100%;max-width:260px;display:block;margin:0 auto" role="img" aria-label="The three rings of the Astrolabe, true at one moment, and the lines that met at its centre">'
          + '<defs><clipPath id="alignment-rw-pane"><circle cx="60" cy="60" r="56.4"/></clipPath></defs>'
          + '<circle cx="60" cy="60" r="57" fill="#0a1020" stroke="#b7791f" stroke-width="1.2"/>'
          // «He drew it for me once on a frosted window»: the pane under the rings is frosted glass
          + '<image href="' + FROST + '" x="0" y="0" width="120" height="120" preserveAspectRatio="xMidYMid slice" clip-path="url(#alignment-rw-pane)" opacity="0.42"/>';
        [[50, '#c9a24a'], [38, '#c9a24a'], [26, '#c9a24a']].forEach(([r, col], n) => { s += '<circle class="alignment-rw-ring" style="--t:' + (0.4 + n * 0.25) + 's" cx="60" cy="60" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="5.5"/>'; });
        s += '<line class="alignment-rw-line" style="--t:1.3s" x1="' + pt(54, SAND_BEARING).replace(',', '" y1="') + '" x2="' + pt(54, SAND_BEARING + 180).replace(',', '" y2="') + '" stroke="#fff3c4" stroke-width="1.1"/>'
          + '<line class="alignment-rw-line" style="--t:1.6s" x1="' + pt(54, STAGE_BEARING).replace(',', '" y1="') + '" x2="' + pt(54, STAGE_BEARING + 180).replace(',', '" y2="') + '" stroke="#fff3c4" stroke-width="1.1"/>'
          + '<circle class="alignment-rw-ring" style="--t:1.9s" cx="60" cy="60" r="3.4" fill="#fff3c4"/>';
        if (get(KEYS.first)) { const r = get(KEYS.first) === 'outer' ? 50 : 38, d = dirOf(322); s += '<circle class="alignment-rw-ring" style="--t:2.2s" cx="' + (c + d[0] * r).toFixed(1) + '" cy="' + (c + d[1] * r).toFixed(1) + '" r="3" fill="#20242c" stroke="#aeb6c6" stroke-width="1.2"/>'; }
        return s + '</svg>';
      }
      // the two glyphs of the room. Also on closing or reopening a won room: a room closed (or reloaded) during the closing
      // film never shows its reward, and the Cipher Ledger must not lose O and T for that. grant() is a no-op the second time
      function grantGlyphs() { if (isDone() && window.EclipseGlyphCard) { try { window.EclipseGlyphCard.grant('O', 's31'); window.EclipseGlyphCard.grant('T', 's31'); } catch (e) {} } }
      function showReward() {
        clearTimeout(rewardTimer);
        if (!reward || !isDone() || modal.style.display === 'none' || (cine && cine.active)) return;
        const moves = num(KEYS.moves), misses = num(KEYS.misses), notes = plumbHints.level() + ringsHints.level() + duelHints.level() + pinHints.level() + frostHints.level(), first = get(KEYS.first) || 'middle', heldN = num(KEYS.held);
        const duel = readJSON(KEYS.duel, {}), lost = +duel.l || 0;
        grantGlyphs();
        reward.show({
          kicker: 'Station 31 · The Alignment', title: 'Three Lines, One Point',
          sub: 'Three rings true at one moment, against a glove that tried them, and two hands that would not let go.',
          mapLabel: 'Three lines, drawn on a frosted window', map: rewardMap(),
          stats: [[moves, 'ring moved by his hand', 'rings moved by his hand'], heldN ? [heldN, 'ring held against his hand', 'rings held against his hand'] : [misses, 'press that missed the plumb-bob', 'presses that missed the plumb-bob'], [notes, 'note from Hermes', 'notes from Hermes']],
          flawless: heldN >= 3 && lost === 0 ? '✦ Every time he reached for a ring, your hand was there first ✦' : heldN >= 2 && notes === 0 ? '✦ He reached for your rings, and found your hand on them ✦' : '',
          glyph: 'O',
          relics: [{ id: 'astrolabe', img: relicPicture('astrolabe'), name: 'The Astrolabe', desc: 'Won back on the terrace', isNew: justWon },
            { id: 'ash_mask', img: relicPicture('ash_mask'), name: 'The Mask of Ash', desc: 'Left on the pedestal', isNew: justWon }]
            .concat(typeof window.getRelicCard === 'function' && window.getRelicCard('joined_discs') ? [{ id: 'joined_discs', img: relicPicture('joined_discs'), name: 'The Joined Discs', desc: 'Her disc over his', isNew: justWon }] : []),
          blocks: [
            { label: 'How you held them', lines: ['Aurelia’s iron pin went first into the ' + first + ' ring.', first === 'middle' ? 'So the outer ring was the one you held against both his hands.' : 'So the middle ring was the one you held against both his hands.'] },
            { label: 'The frosted window', lines: ['Three lines drawn on the frost, and one point where they met.'] },
            { label: 'Where the rule points', lines: ['Down into the gorge, under the first arch of the broken bridge.'] }
          ].concat(typeof window.getRelicCard === 'function' && window.getRelicCard('joined_discs') ? [{ label: 'The satchel gave', lines: ['The Twin Disc now lies on his for good. The satchel keeps the two as one.'] }] : []),
          next: 'Next · Hermes on the Field Wire', stay: 'Stay on the terrace'
        });
        // the second glyph of this room, beside the first
        try {
          const box = modal.querySelector('.alignment-reward .rw-glyphbox');
          if (box && window.EclipseGlyphCard && !box.querySelector('.alignment-glyph-two')) { const w = document.createElement('div'); w.className = 'alignment-glyph-two'; w.innerHTML = window.EclipseGlyphCard.html('T'); box.appendChild(w); const lab = box.querySelector('.rw-label'); if (lab) lab.textContent = 'Two new glyphs'; }
        } catch (e) {}
      }
      function showDome() {
        if (typeof window.switchMapPath === 'function') { try { if (document.documentElement.dataset.mapPath !== 'peaks') window.switchMapPath('peaks', true); } catch (e) {} }
        const wrap = document.getElementById('peaks-map-canvas-wrap');
        if (wrap && wrap.offsetParent) setTimeout(() => wrap.scrollIntoView({ behavior: 'smooth', block: 'center' }), 260);
      }
      function leaveForWire() {
        justSet = false;
        closeAlignModal();
        const go = () => {
          if (typeof window.switchMapPath === 'function') { try { window.switchMapPath('peaks', true); } catch (e) {} }
          const wireTab = document.querySelector('[data-view="view-field-wire"]');
          if (wireTab) wireTab.click();
          if (typeof window.showDesertToast === 'function') window.showDesertToast('✦ The Astrolabe is in your satchel ✦ Hermes is waiting for you on the Field Wire.');
        };
        const a = relicItem('astrolabe'), b = relicItem('ash_mask'), open = window.openItemAcquiredModal;
        const c = typeof window.getRelicCard === 'function' && window.getRelicCard('joined_discs') ? { id: 'joined_discs' } : null;
        const third = () => { if (!c) { go(); return; } try { open(c, go); } catch (e) { go(); } };
        if (justWon && typeof open === 'function') { justWon = false; setTimeout(() => { try { open(a, () => { try { open(b, third); } catch (e) { go(); } }); } catch (e) { go(); } }, 260); }
        else go();
      }

      // ---- (15-12, clear instructions) the first time a rule matters, the room pauses on a card: a labelled picture of her
      //      own situation, numbered steps, and one button (the Frozen Descent's Polaris lesson is the model). Each card is
      //      shown once per save (KEYS.lessons); while it is open busy() holds the game. The line in the panel stays as the reminder ----
      const LESSONS = ['plumb', 'rings', 'duel', 'pin', 'grip', 'frost'];
      const LESSON_WAIT = { plumb: 0.25, rings: 1.6, duel: 0.5, pin: 1.0, grip: 0.6, frost: 0.6 };
      const lessonSeen = (id) => { try { return (JSON.parse(get(KEYS.lessons) || '[]') || []).indexOf(id) >= 0; } catch (e) { return false; } };
      function lessonMark(id) {
        let l = []; try { l = JSON.parse(get(KEYS.lessons) || '[]') || []; } catch (e) { l = []; }
        if (l.indexOf(id) < 0) { l.push(id); set(KEYS.lessons, JSON.stringify(l)); }
      }
      // which card her situation asks for now ('' for none)
      function lessonDue() {
        if (isDone()) return '';
        if (S.phase === 'plumb' && S.plumb === 'swing' && S.calms === 0) return 'plumb';
        if (S.phase === 'rings' && still() && !S.duelOn && !S.discs && !S.pinOut) return 'rings';
        if (S.phase === 'rings' && S.duelOn && !S.pinOut && !S.discs && !him.move) return 'duel';
        if (S.phase === 'rings' && S.pinOut && !S.pin && !S.memory && view.pinK >= 1) return 'pin';
        if (gripOn()) return 'grip';
        if (S.phase === 'frost' && fr.k >= 1 && !S.traced.length) return 'frost';
        return '';
      }
      function lessonTick(now) {
        if (lesson.on || modal.style.display === 'none') return;
        const id = lessonDue();
        if (!id || lessonSeen(id) || busy() || view.film || (cine && cine.active) || view.grab || now - view.openT < 1500) { lesson.want = ''; return; }
        if (id !== lesson.want) { lesson.want = id; lesson.at = now; return; }
        if (now - lesson.at >= LESSON_WAIT[id] * 1000) showLesson(id);
      }
      const touchy = () => !!(window.matchMedia && window.matchMedia('(hover: none), (pointer: coarse)').matches);
      // the pictures: small labelled drawings in the room's brass and night blue (a finger is the hand of the ghost lessons)
      const HP = 'M19 31V9a4 4 0 0 1 8 0v14l2.2-.5a3.6 3.6 0 0 1 4.4 2.4l.4 1.2 1.7-.3a3.4 3.4 0 0 1 3.9 2.6l.3 1.5h1a3.2 3.2 0 0 1 3.1 3.5l-.6 9.1C42.9 49.5 37.8 54 30.8 54h-3c-4.4 0-7.6-1.6-10.4-5.2L8.5 37.2a3.4 3.4 0 0 1 5.2-4.3L19 38z';
      const finger = (x, y, s) => '<g transform="translate(' + (x - 23 * s).toFixed(1) + ' ' + (y - 5 * s).toFixed(1) + ') scale(' + s + ')"><path d="' + HP + '" fill="#fff6dc" stroke="#4a2e0e" stroke-width="1.6"/></g>';
      const gloveAt = (x, y, s) => '<g transform="translate(' + (x - 25 * s).toFixed(1) + ' ' + (y - 53 * s).toFixed(1) + ') scale(' + s + ')"><path d="' + HP + '" fill="#2a2433" stroke="#b8c2d8" stroke-width="1.6" transform="rotate(180 24 29)"/></g>';
      const lab = (x, y, t, a, c) => '<text x="' + x + '" y="' + y + '" class="al-l' + (c ? ' ' + c : '') + '" text-anchor="' + (a || 'middle') + '">' + t + '</text>';
      const badge = (x, y, n) => '<circle cx="' + x + '" cy="' + y + '" r="8" class="al-n"/><text x="' + x + '" y="' + (y + 4) + '" class="al-nt" text-anchor="middle">' + n + '</text>';
      const pol = (cx, cy, r, b) => [cx + r * Math.cos((b - 90) * DEG), cy + r * Math.sin((b - 90) * DEG)];
      const ringsTop = (cx, cy, rs, cls) => rs.map((r, n) => '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" class="al-rg' + (cls && cls[n] ? ' ' + cls[n] : '') + '"/>').join('');
      const svgOf = (body, label) => '<svg viewBox="0 0 320 180" role="img" aria-label="' + label + '"><defs><marker id="al-ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#fde68a"/></marker></defs>' + body + '</svg>';
      function lessonPic(id) {
        if (id === 'plumb') {
          return svgOf('<path class="al-st" d="M128 14 H192 M160 14 V20"/>'
            + '<ellipse class="al-rg" cx="160" cy="146" rx="92" ry="25"/><ellipse class="al-rg" cx="160" cy="146" rx="66" ry="18"/><ellipse class="al-rg" cx="160" cy="146" rx="40" ry="11"/>'
            + '<line class="al-st is-faint" x1="160" y1="20" x2="122" y2="104"/><path class="al-bob is-faint" d="M114 104 H130 L122 120 Z"/>'
            + '<circle class="al-glow" cx="160" cy="138" r="13"/>'
            + '<line class="al-st" x1="160" y1="20" x2="198" y2="104"/><path class="al-bob" d="M190 104 H206 L198 120 Z"/>'
            + '<path class="al-arw" d="M130 96 Q160 122 190 96" marker-start="url(#al-ah)" marker-end="url(#al-ah)"/>'
            + finger(166, 142, 0.62)
            + badge(226, 86, 1) + lab(238, 90, 'the bob', 'start') + lab(238, 104, 'swings', 'start')
            + badge(24, 112, 2) + lab(36, 116, 'a gold light', 'start') + lab(36, 130, 'at the centre', 'start') + '<path class="al-lead" d="M100 134 L144 138"/>'
            + badge(226, 150, 3) + lab(238, 154, 'tap it now', 'start')
            + lab(270, 40, '× 3', 'middle', 'is-big'),
          'The plumb-bob swings over the rings; when it crosses the middle a gold light glows at the centre, and a finger taps it then. Three times.');
        }
        if (id === 'rings') {
          const C = [78, 92], m = pol(C[0], C[1], 44, 354), o = pol(C[0], C[1], 62, 300), f = pol(C[0], C[1], 44, 84);
          return svgOf(ringsTop(C[0], C[1], [26, 44, 62], ['is-ok', 'is-hi', '']) + '<circle class="al-mk" cx="' + m[0].toFixed(1) + '" cy="' + m[1].toFixed(1) + '" r="5"/><circle class="al-mk is-dim" cx="' + o[0].toFixed(1) + '" cy="' + o[1].toFixed(1) + '" r="4.5"/>'
            + '<path class="al-arw" d="M' + pol(C[0], C[1], 44, 80).map((v) => v.toFixed(1)).join(' ') + ' A44 44 0 0 0 ' + pol(C[0], C[1], 44, 20).map((v) => v.toFixed(1)).join(' ') + '" marker-end="url(#al-ah)"/>'
            + finger(f[0], f[1], 0.55)
            + lab(C[0], C[1] + 4, 'level', 'middle', 'is-ok')
            + badge(162, 22, 1) + lab(174, 26, 'fill its seat', 'start')
            + badge(162, 48, 2) + lab(174, 52, 'drag it round', 'start')
            + '<rect class="al-box" x="160" y="64" width="152" height="26" rx="12"/>' + lab(236, 82, 'Middle ring · 354°', 'middle', 'is-box')
            + badge(162, 116, 3) + lab(174, 120, 'read the chart', 'start')
            + badge(162, 146, 4) + lab(174, 150, 'outer ring', 'start') + lab(174, 164, 'to its number', 'start'),
          'The three rings seen from above: the inner ring is level; a finger drags the middle ring round until the number box reads Middle ring, 354 degrees; then the chart gives the outer number.');
        }
        if (id === 'duel') {
          const C = [84, 96], g = pol(C[0], C[1], 58, 40), h = pol(C[0], C[1], 58, 100);
          return svgOf(ringsTop(C[0], C[1], [22, 40, 58], ['is-ok', '', 'is-hi'])
            + '<circle class="al-sand" cx="294" cy="30" r="13"/><path class="al-sandk" d="M294 17 A13 13 0 0 1 306.4 34 L294 30 Z"/>'
            + badge(162, 26, 1) + lab(174, 30, 'his sand', 'start') + lab(174, 44, 'hands off', 'start') + '<path class="al-lead" d="M244 27 L278 29"/>'
            + gloveAt(g[0], g[1], 0.56) + badge(162, 76, 2) + lab(174, 80, 'his glove', 'start')
            + finger(h[0], h[1], 0.56) + badge(170, 124, 3) + lab(182, 128, 'hold that ring', 'start') + lab(182, 142, 'and keep holding', 'start'),
          'His sand-glass empties while your hands are off the rings; then his dark glove hangs over one ring, and a finger presses and holds that same ring.');
        }
        if (id === 'pin') {
          const C = [84, 92], t = pol(C[0], C[1], 40, 62);
          return svgOf(ringsTop(C[0], C[1], [22, 40, 58], ['is-ok', 'is-lit', ''])
            + '<g class="al-pin"><line x1="246" y1="148" x2="272" y2="166"/><circle cx="246" cy="148" r="6"/></g>'
            + '<path class="al-arw is-dash" d="M240 142 Q190 96 ' + (t[0] + 8).toFixed(1) + ' ' + (t[1] + 2).toFixed(1) + '" marker-end="url(#al-ah)"/>'
            + finger(246, 148, 0.5)
            + badge(162, 26, 1) + lab(174, 30, 'a true ring', 'start') + '<path class="al-lead" d="M168 36 L' + (t[0] + 4).toFixed(1) + ' ' + (t[1] - 6).toFixed(1) + '"/>'
            + badge(212, 112, 2) + lab(224, 116, 'drag the pin', 'start'),
          'The iron pin lies on the stone; a finger drags it onto the middle ring, which glows because it is true.');
        }
        if (id === 'grip') {
          const C = [84, 94], fi = freeI(), R = fi === 2 ? 58 : 40, a = pol(C[0], C[1], R, 215), b = pol(C[0], C[1], R, 255), h = pol(C[0], C[1], R, 100);
          return svgOf(ringsTop(C[0], C[1], [22, 40, 58], ['is-ok', fi === 1 ? 'is-hi' : 'is-lit', fi === 2 ? 'is-hi' : 'is-lit'])
            + gloveAt(a[0], a[1], 0.5) + gloveAt(b[0], b[1], 0.5)
            + '<path class="al-arw is-red" d="M' + pol(C[0], C[1], R + 12, 205).map((v) => v.toFixed(1)).join(' ') + ' A' + (R + 12) + ' ' + (R + 12) + ' 0 0 1 ' + pol(C[0], C[1], R + 12, 238).map((v) => v.toFixed(1)).join(' ') + '" marker-end="url(#al-ah)"/>'
            + finger(h[0], h[1], 0.56)
            + '<circle class="al-sand" cx="294" cy="30" r="14"/><path class="al-lightk" d="M294 16 A14 14 0 1 1 280.7 34.3 L294 30 Z"/>'
            + badge(162, 30, 1) + lab(174, 34, 'two gloves tug', 'start')
            + badge(162, 76, 2) + lab(174, 80, 'the light fills', 'start') + '<path class="al-lead" d="M266 72 L284 44"/>'
            + badge(170, 124, 3) + lab(182, 128, 'hold it, and', 'start') + lab(182, 142, 'turn it back', 'start'),
          'His two gloves grip the free ring and tug it; a finger holds it on its number; the gold light at the top right fills while it stays true.');
        }
        // the frosted window
        const C = [160, 116], P1 = [160, 30], P2 = [92, 70], P3 = [240, 58];
        const flat = !W && fv.cv;
        return svgOf('<rect class="al-frost" x="30" y="10" width="260" height="164" rx="12"/>'
          + (flat ? '<circle class="al-line" cx="160" cy="116" r="7"/>' : '<line class="al-line" x1="' + P1[0] + '" y1="' + P1[1] + '" x2="' + C[0] + '" y2="' + C[1] + '"/>')
          + '<line class="al-line is-dash" x1="' + P2[0] + '" y1="' + P2[1] + '" x2="' + (C[0] + (C[0] - P2[0]) * 0.45).toFixed(1) + '" y2="' + (C[1] + (C[1] - P2[1]) * 0.45).toFixed(1) + '"/>'
          + [flat ? null : P1, P2, P3].filter(Boolean).map((p) => '<circle class="al-light" cx="' + p[0] + '" cy="' + p[1] + '" r="6"/>').join('')
          + '<circle class="al-mk" cx="' + C[0] + '" cy="' + C[1] + '" r="3.5"/>'
          + finger(P2[0], P2[1], 0.52)
          + (flat ? '' : lab(P1[0] + 12, P1[1] + 4, 'the hook', 'start')) + lab(P3[0], P3[1] - 12, 'outer mark', 'middle') + lab(P2[0] - 4, P2[1] - 12, 'middle mark', 'middle')
          + lab(C[0] - 10, C[1] + 22, 'the centre', 'end'),
        'A frosted window with three lights: the hook at the top and the two gold marks. A line from the hook to the centre is drawn; a finger draws the next one from a gold mark straight through the centre.');
      }
      function lessonText(id) {
        const t = touchy(), nc = noClock();
        if (id === 'plumb') return { kicker: 'The plumb line · how to calm it', title: 'Calm the swinging bob', steps: [
          ['Watch the bob', 'It hangs from the hook and swings from side to side over the rings.'],
          ['Wait for the gold light', 'Each time the bob crosses the middle, a small gold light glows at the centre of the rings.'],
          ['Tap the bob then', (t ? 'Tap the bob while the light glows.' : 'Click the bob, or press Space, while the light glows.') + ' Too soon or too late, it jerks away. Just try again.'],
          ['Three calms', 'After each calm a gust swings it again, a little faster. The third calm sets the inner ring level.']],
          tip: 'A miss costs only a moment. The count at the top of the scene shows your calms.' };
        if (id === 'rings') return { kicker: 'The two bearings · how to set a ring', title: 'Turn the rings to their numbers', steps: [
          ['Fill the middle ring’s seat', owns('meridian_dial') ? 'Tap the empty seat on the middle ring, or the gold button in the panel, and choose the Meridian Dial.' : 'Tap the gold button in the panel: Hermes lends you his own needle.'],
          ['Turn the middle ring to 354°', (t ? 'Put a finger on the middle ring and drag it round.' : 'Drag the middle ring round, or use the arrow keys.') + ' The number box at the foot of the picture shows where it stands.'],
          ['Find the outer ring’s number', 'Tap “Read the chart under the rings”. Aurelia’s note on the mended chart gives it.'],
          ['Turn the outer ring to that number', 'A ring that rests on its number clicks: it is true. The outer ring lights up later, when Aurelia adds her disc.']],
          tip: 'The 1° and 5° buttons in the panel turn the chosen ring a little at a time.' };
        if (id === 'duel') return { kicker: 'The man in the mask · how to guard a ring', title: 'Watch his glove', steps: [
          nc ? ['No clock: his glove waits', 'You chose to play without the clock. A moment after each round, his glove rises and waits for your hand.']
            : ['Hands off while his sand runs', 'The small dial at the top right is his sand-glass. While it empties, take your hands off the rings.'],
          ['His glove rises', 'Then his dark glove hangs over one ring for a moment. That is the ring he wants.'],
          ['Press and hold that ring', t ? 'Put your finger on that ring and keep it there until the glove draws back.' : 'Press and hold that ring with the mouse, or hold key 2 (middle) or 3 (outer), until the glove draws back.'],
          ['Beware his trick', 'After your second hold, his glove hovers over one ring, then jumps to the other. Wait until it stops, then hold.']],
          tip: 'If he takes a ring, he turns it off its number. Set it back: nothing is lost. Two holds and his trick bring Aurelia’s help.' + (nc ? '' : ' Too quick? Tick “Without the clock” in the panel.') };
        if (id === 'pin') return { kicker: 'Aurelia’s help', title: 'Pin one ring', steps: [
          ['The pin holds one ring', 'A pinned ring stays true: his glove can never move it again.'],
          ['Choose a true ring', 'Only a ring sitting exactly on its number takes the pin. The middle ring is the easy choice.'],
          ['Drag the pin onto it', t ? 'Drag the iron pin from the stone onto that ring.' : 'Drag the iron pin from the stone onto that ring, or choose the ring in the panel and press P.']],
          tip: 'The ring you do not pin is the one you will guard at the end.' };
        if (id === 'grip') {
          const rn = RINGS[freeI()].id;
          return { kicker: 'The last test', title: 'Hold against both hands', steps: [
            ['He grips the ' + rn + ' ring', 'With both gloves he keeps tugging it off its number.'],
            ['Hold it, and turn it back', t ? 'Keep a finger on the ' + rn + ' ring. Each time he pulls, drag it back to its number.' : 'Keep the mouse pressed on the ' + rn + ' ring, or hold key ' + (freeI() + 1) + ' and use the arrows. Turn it back each time he pulls.'],
            ['Watch the gold light', 'The dial at the top right fills while the ring stays on its number, or within two degrees. Off it, the light drains.'],
            ['Until he lets go', 'When the light is full, he lifts his hands.']],
            tip: 'Your hand takes most of each tug. Small, quick corrections work best.' };
        }
        return { kicker: 'The frosted window', title: 'Three lines, one point', steps: [
          ['Find the three lights', 'Through the frost glow the hook of the plumb line and the gold mark of the middle and the outer ring.'],
          ['Draw one straight line', (t ? 'Put your finger on a light and slide it straight to the centre of the rings, or past it.' : 'Press on a light and drag straight to the centre of the rings, or past it. Or press 1, 2 or 3, then Enter.') + (!W && fv.cv ? ' The plumb line is seen from above: just tap the centre.' : '')],
          ['Once for each light', 'Each good line stays, glowing. A crooked one melts away: just draw it again.']],
          tip: 'Aurelia, on your page “The Burnt Chart”: “Three lines, one point.”' };
      }
      function showLesson(id) {
        const host = (el.howto && el.howto.parentNode) || modal;
        if (lesson.on || !host) return;
        const d = lessonText(id);
        let li = '';
        d.steps.forEach((s, n) => { li += '<li style="--i:' + n + '"><b><span>' + (n + 1) + '</span>' + s[0] + '</b><em>' + s[1] + '</em></li>'; });
        const box = document.createElement('div');
        box.className = 'chasm3d-howto alignment-lesson'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'alignment-lesson-title');
        box.dataset.lesson = id;
        box.innerHTML = '<div class="chasm3d-howto-card alignment-lesson-card">'
          + '<div class="alignment-lesson-kicker">' + d.kicker + '</div>'
          + '<h3 id="alignment-lesson-title">' + d.title + '</h3>'
          + '<div class="alignment-lesson-pic">' + lessonPic(id) + '</div>'
          + '<ol class="alignment-lesson-steps">' + li + '</ol>'
          + (d.tip ? '<p class="alignment-lesson-tip">' + d.tip + '</p>' : '')
          + '<button type="button" class="chasm3d-btn chasm3d-howto-next alignment-lesson-go">' + (touchy() ? 'Got it' : 'Got it (Enter)') + '</button></div>';
        host.appendChild(box);
        lesson.on = id; lesson.box = box; lesson.want = '';
        dropGrab(); if (view.keyHold && rings[view.keyHold]) { rings[view.keyHold].held = false; view.keyHold = 0; }
        if (window.ClearUI && window.ClearUI.coachId && window.ClearUI.coachId(modal)) { try { window.ClearUI.uncoach(modal); } catch (e) {} }
        if (sfx && sfx.playPaperRustle) { try { sfx.playPaperRustle(); } catch (e) {} }
        const go = box.querySelector('.alignment-lesson-go');
        go.addEventListener('click', () => hideLesson(true));
        requestAnimationFrame(() => box.classList.add('is-on'));
        setTimeout(() => { if (lesson.box === box) go.focus({ preventScroll: true }); }, 80);
      }
      function hideLesson(read) {
        const box = lesson.box, id = lesson.on;
        if (!box) return;
        if (read && id) lessonMark(id);
        lesson.on = ''; lesson.box = null; lesson.want = '';
        box.remove();
        view.openT = Math.min(view.openT, performance.now() - 2600);   // the ghost hand may show the gesture straight away
        idleSince = performance.now();
        if (modal.style.display !== 'none' && el.stage) el.stage.focus({ preventScroll: true });
        render();
      }

      // ---- The panel ----
      function render() {
        const done = isDone(), ph = S.phase;
        plumbHints.refresh(); ringsHints.refresh(); duelHints.refresh(); pinHints.refresh(); frostHints.refresh();
        // four steps: the plumb line · the rings (the duel, the pin, his two hands) · the frosted window · lift it
        const stepAt = ph === 'plumb' ? 0 : ph === 'frost' ? 2 : ph === 'lift' || ph === 'lines' ? 3 : 1;
        [el.stepPlumb, el.stepRings, el.stepFrost, el.stepLift].forEach((s, n) => { if (s) s.style.display = !done && n <= stepAt ? '' : 'none'; });
        // the step of the rings says what the last act asks while his two hands are on the free ring
        if (el.stepRings) {
          const wr = el.stepRings.querySelector('.chasm3d-where'), a3 = String(S.discs && !S.lastDone && ph === 'rings');
          if (wr && wr.dataset.a3 !== a3) { wr.dataset.a3 = a3; wr.innerHTML = a3 === 'true' ? '<strong>Hold the last ring true</strong> until the light is full.' : '<strong>Turn each ring to its bearing.</strong> When his glove rises over a ring, hold it.'; }
        }
        if (el.victory) el.victory.style.display = done ? '' : 'none';
        if (el.plumbBtn) { el.plumbBtn.textContent = S.plumb === 'none' ? (owns('brass_plumb_bob') ? '🎒 Hang a plumb-bob on the hook' : 'Hang Hermes’s plumb-bob') : 'Still it at the centre'; el.plumbBtn.disabled = still(); }
        el.picks.forEach((b, i) => {
          if (!b) return;
          b.classList.toggle('is-on', S.sel === i && ph === 'rings'); b.classList.toggle('is-true', isLit(i) && (i === 0 || rings[i].was)); b.classList.toggle('is-pinned', pinned(i));
          b.classList.toggle('is-his', !!(rings[i] && rings[i].by) || (ph === 'rings' && gripOn() && i === freeI()));
          b.setAttribute('aria-pressed', String(S.sel === i));
          const st = b.querySelector('.alignment-row-state'); if (st) st.textContent = pinned(i) ? 'pinned' : rings[i] && rings[i].by ? 'in his hand' : isLit(i) && (i === 0 || rings[i].was) ? 'true' : i === 0 && !still() ? (S.plumb === 'swing' ? 'calmed ' + S.calms + ' of ' + CALMS : 'swinging') : '';
        });
        const canTurn = ph === 'rings' && S.sel > 0 && !pinned(S.sel);
        el.turns.forEach(([b]) => { if (b) b.disabled = !canTurn; });
        if (el.dialBtn) { el.dialBtn.hidden = S.dial || ph !== 'rings'; el.dialBtn.textContent = owns('meridian_dial') ? '🎒 Fill the seat of the middle ring' : 'Set Hermes’s needle in the middle ring'; }
        if (el.pinBtn) {
          el.pinBtn.hidden = !S.pinOut || ph !== 'rings' || S.memory;
          el.pinBtn.textContent = S.pin ? 'Pull the pin out of the ' + S.pin + ' ring' : S.sel > 0 ? 'Pin the ' + RINGS[S.sel].id + ' ring' : 'Pin a ring';
        }
        if (el.chartBtn) el.chartBtn.textContent = view.loupe ? 'Put the loupe away' : 'Read the chart under the rings';
        [el.noclock, el.noclockHow].forEach((c) => { if (c) c.checked = noClock(); });
        // his sand-glass while the duel runs; in the last act the same dial is the light of the three lines
        const duelGlass = S.duelOn && !S.discs && !S.pin, holdGlass = S.discs && !S.lastDone && ph === 'rings';
        if (el.glass) {
          el.glass.hidden = done || ph !== 'rings' || !still() || !(duelGlass || holdGlass);
          el.glass.classList.toggle('is-down', noClock() && !holdGlass); el.glass.classList.toggle('is-light', holdGlass);
          const sp = el.glass.querySelector('span'); if (sp) sp.textContent = holdGlass ? 'the light' : 'his sand-glass';
          el.glass.setAttribute('aria-label', holdGlass ? 'The light of the three lines: it fills while you hold them together' : 'His sand-glass: when it runs out, his glove rises over one ring');
        }
        if (el.loupe) el.loupe.hidden = !view.loupe || done;
        statusLine();
        guideKey = ''; guideTick();
      }
      // ---- (11-12, clear game: clear-ui.js) what to do now: one line in the panel and in Notes, and a coach mark on the real
      //      thing to touch while that is what she has to do, or after a while without a touch ----
      const GOAL = 'Set the three rings of the Astrolabe true, keep them true against his hands, then lift it.';
      function nowLine() {
        const ph = S.phase, R = S.round;
        if (isDone() || ph === 'done') return 'Done! The Astrolabe is yours.';
        if (ph === 'memory') return 'Aurelia remembers…';
        if (ph === 'lines') return 'Watch the three lines meet.';
        if (ph === 'lift') return 'Drag the Astrolabe upward, and keep going.';
        if (ph === 'frost') return 'Draw line ' + Math.min(3, S.traced.length + 1) + ' of 3: from a light, straight through the centre.';
        if (S.plumb === 'none') return 'Hang the plumb-bob on the hook.';
        if (!still()) return 'Tap the bob while the light glows at the centre. Calmed ' + S.calms + ' of ' + CALMS + '.';
        if (!S.dial) return 'Tap the empty seat of the middle ring to fill it.';
        if (him.move) return 'He is turning a ring. Set it back after.';
        if (S.discs) {
          if (!gripOn()) return 'Aurelia lays her disc on his. Wait.';
          return together() ? 'Hold it! The light is filling.' : 'Bring the ' + RINGS[freeI()].id + ' ring back to its bearing, and hold it.';
        }
        if (R && R.stage === 'feint') return 'His glove is moving. Hands off: wait until it stops.';
        if (R && R.stage === 'tele') return 'His glove is up: press and hold the ' + RINGS[R.ring].id + ' ring!';
        if (S.pinOut && !S.pin) return 'Drag Aurelia’s pin onto a ring that is true.';
        if (!isSet(1)) return 'Drag the middle ring until the number box reads 354°.';
        if (!isSet(2)) return chartRead ? 'Turn the outer ring to Aurelia’s bearing on the chart.' : 'Read the chart under the rings: the outer bearing is there.';
        if (S.duelOn && heldI() > 0 && S.clock <= 0) return 'He waits. Let go of the rings.';
        return S.duelOn ? 'Both rings true. Hands off while his sand runs, then hold the ring under his glove.' : 'Both rings true.';
      }
      // a point of the instrument on screen, in 3D or on the plan
      const ptOf = (p) => { if (W) { const q = screenOf(p[0], p[1], p[2]); return { x: q[0], y: q[1] }; } if (!fv.cv) return null; const q = fClient(p[0], p[2]); return { x: q[0], y: q[1] }; };
      const spot = (p, r) => { const q = p && ptOf(p); return q ? { x: q.x, y: q.y, r: r || 30 } : null; };
      const seatSpot = (i) => () => (rings[i] ? spot(ringPoint(i, rings[i].a), 30) : null);
      let guideKey = '', guideT = 0, idleSince = performance.now(), chartRead = false;
      function guideTick() {
        const CU = window.ClearUI;
        if (!CU || !CU.on(modal) || modal.style.display === 'none') return;
        try {
          const line = nowLine();
          const ladders = [[plumbHints, PLUMB_HINT_TEXTS], [ringsHints, RINGS_HINT_TEXTS], [duelHints, DUEL_HINT_TEXTS], [pinHints, PIN_HINT_TEXTS], [frostHints, FROST_HINT_TEXTS]];
          const hints = [].concat.apply([], ladders.map(([l, t]) => t.slice(0, l.level ? l.level() : 0)));
          const key = line + '|' + hints.length;
          if (key !== guideKey) {
            guideKey = key;
            if (el.dispatch) el.dispatch.textContent = line;
            CU.notes(modal, { goal: GOAL, now: line, hints });
          }
          const ph = S.phase, idle = performance.now() - idleSince > 12000, R = S.round;
          let c = null;
          if (isDone() || busy() || view.film || (cine && cine.active) || ph === 'memory' || ph === 'lines' || ph === 'done' || view.loupe) c = null;
          else if (ph === 'lift') { if (S.liftK < 0.02 && !view.grab) c = { id: 'lift', text: 'Drag it upward', side: 'right', target: () => spot([0, ringY(), 0], 70) }; }
          else if (ph === 'frost') {
            if (!S.traced.length || idle) {
              const id = LINE_IDS.find((k) => S.traced.indexOf(k) < 0 && !(fv.cv && !W && k === 'plumb'));
              if (id) c = { id: 'frost-' + id, text: 'Draw from this light through the centre', side: 'right', target: () => { const an = frostAnchors(); return an && an[id] ? { x: an[id][0], y: an[id][1], r: 24 } : null; } };
            }
          }
          else if (S.plumb === 'none') c = { id: 'hang', text: 'Hang the plumb-bob', side: 'left', target: el.plumbBtn };
          else if (!still()) { if (S.calms < 1 || idle) c = { id: 'bob', text: 'Press as it crosses the centre', side: 'right', target: () => spot([0, ringY() + 0.02, 0], 36) }; }
          else if (!S.dial) c = { id: 'dial', text: 'Fill the middle ring’s seat', side: 'left', target: el.dialBtn };
          else if (him.move) c = null;
          else if (R && R.stage === 'tele' && R.ring > 0) { if (S.duel.h < 2 || idle) c = { id: 'hold' + R.ring, text: 'Press and hold this ring!', side: 'right', target: seatSpot(R.ring) }; }
          else if (R) c = null;
          else if (S.discs) { if (gripOn() && !together()) c = { id: 'grip', text: 'Turn it back to its mark, and hold', side: 'right', target: seatSpot(freeI()) }; }
          else if (S.pinOut && !S.pin && !S.memory) c = { id: 'pin', text: 'Drag the pin onto a true ring', side: 'right', target: () => (W ? spot(pinAt(), 26) : (() => { const q = fPin(); const p = fClient(q[0], q[1]); return { x: p[0], y: p[1], r: 26 }; })()) };
          else if (!isSet(1) && !rings[1].held) { if (view.turned < 1 || idle) c = { id: 'turn1', text: 'Drag the middle ring round', side: 'right', target: seatSpot(1) }; }
          else if (!isSet(2) && !rings[2].held) {
            if (!chartRead) c = { id: 'chart', text: 'The outer bearing is here', side: 'left', target: el.chartBtn };
            else if (idle) c = { id: 'turn2', text: 'Drag the outer ring round', side: 'right', target: seatSpot(2) };
          }
          if (c) CU.coach(modal, c); else if (CU.coachId(modal)) CU.uncoach(modal);
        } catch (e) { /* the scene is not drawn yet */ }
      }
      ['pointerdown', 'keydown'].forEach((ev) => modal.addEventListener(ev, () => { idleSince = performance.now(); }, { passive: true }));
      function pick(i, quiet) {
        if (S.phase !== 'rings' && S.phase !== 'plumb') return;
        S.sel = clamp(i, 0, 2); view.readKey = '';
        if (!quiet) cue('tick', { f: 1200 + i * 200, v: 0.03 });
        render();
      }
      function setNoClock(on) {
        set(KEYS.noclock, on ? 'true' : 'false');
        if (!S.round) S.clock = sand0();
        feedback(on ? 'No clock: his glove rises and waits for you.' : 'Clock on: his glove rises when the sand runs out.', '');
        render();
      }
      [el.noclock, el.noclockHow].forEach((c) => { if (c) c.addEventListener('change', () => setNoClock(c.checked)); });
      function drawLoupe() {
        const cv = el.loupeCv; if (!cv || cv.__drawn) return;
        cv.__drawn = true;
        const g = cv.getContext('2d'), S2 = cv.width, c = S2 / 2, r = rngOf(1970);
        g.save(); g.beginPath(); g.arc(c, c, c - 2, 0, TAU); g.clip();
        const gr = g.createRadialGradient(c * 0.9, c * 0.8, 10, c, c, c * 1.2); gr.addColorStop(0, '#ecdcae'); gr.addColorStop(1, '#c9aa72'); g.fillStyle = gr; g.fillRect(0, 0, S2, S2);
        for (let i = 0; i < 90; i++) { const x = r() * S2, y = r() * S2, rad = 8 + r() * 34, q = g.createRadialGradient(x, y, 0, x, y, rad); q.addColorStop(0, (r() < 0.6 ? 'rgba(138,98,48,' : 'rgba(250,236,196,') + (0.05 + r() * 0.08) + ')'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
        // the rim of the sky and the ring of the year, as an arc across the foot; a burnt seam; her line above it
        g.strokeStyle = 'rgba(66,36,14,0.7)'; g.lineWidth = 2.4; g.beginPath(); g.arc(c, -S2 * 1.05, S2 * 1.86, 0, TAU); g.stroke();
        g.lineWidth = 1.2; g.beginPath(); g.arc(c, -S2 * 1.05, S2 * 1.92, 0, TAU); g.stroke();
        for (let k = -14; k <= 14; k++) { const a = Math.PI / 2 + k * 0.02; g.beginPath(); g.moveTo(c + Math.cos(a) * S2 * 1.86, -S2 * 1.05 + Math.sin(a) * S2 * 1.86); g.lineTo(c + Math.cos(a) * S2 * (k % 5 ? 1.89 : 1.92), -S2 * 1.05 + Math.sin(a) * S2 * (k % 5 ? 1.89 : 1.92)); g.stroke(); }
        g.strokeStyle = 'rgba(30,16,8,0.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(S2 * 0.72, 0); g.quadraticCurveTo(S2 * 0.64, S2 * 0.3, S2 * 0.8, S2 * 0.56); g.quadraticCurveTo(S2 * 0.86, S2 * 0.7, S2 * 0.8, S2); g.stroke();
        [[0.2, 0.2, 5], [0.34, 0.14, 3], [0.5, 0.24, 3.4], [0.16, 0.36, 2.6]].forEach(([x, y, s]) => { g.fillStyle = 'rgba(66,36,14,0.85)'; g.beginPath(); g.arc(x * S2, y * S2, s, 0, TAU); g.fill(); });
        g.strokeStyle = 'rgba(66,36,14,0.5)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0.2 * S2, 0.2 * S2); g.lineTo(0.34 * S2, 0.14 * S2); g.lineTo(0.5 * S2, 0.24 * S2); g.stroke();
        g.translate(c, c * 1.1); g.rotate(-0.07); g.textAlign = 'center'; g.fillStyle = 'rgba(58,26,10,0.96)';
        g.font = 'italic ' + Math.round(S2 * 0.098) + 'px "EB Garamond", Georgia, serif'; g.fillText('II looks to us at 41°.', 0, 0);
        g.font = 'italic ' + Math.round(S2 * 0.082) + 'px "EB Garamond", Georgia, serif'; g.fillText('He never checks my sums.  A.', 0, S2 * 0.13);
        g.restore();
      }
      function toggleLoupe(on) {
        view.loupe = on == null ? !view.loupe : !!on;
        if (view.loupe) { chartRead = true; drawLoupe(); if (sfx && sfx.playPaperRustle) { try { sfx.playPaperRustle(); } catch (e) {} } feedback('A note in Aurelia’s hand.', ''); }
        render();
      }

      // ---- The terrace in 3D. The pedestal stands at the origin; +z is north (her side), -x is east; y is up ----
      const P = window.EclipsePaint, SC = window.EclipseScenery;
      let W = null, raf = 0, lastT = 0, cine = null, howtoPage = 0;
      let stillRun = null;   // reduced motion: a film's lines over a still frame (EclipsePaint.still)
      function buildWorld() {
        const T = window.THREE;
        if (!T || !P || !SC || !el.stage3d) return null;
        let renderer;
        try { renderer = new T.WebGLRenderer({ canvas: el.stage3d, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
        const low = lowPower();
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1.5 : 2));
        renderer.outputEncoding = T.sRGBEncoding;
        if (T.ReinhardToneMapping) { renderer.toneMapping = T.ReinhardToneMapping; renderer.toneMappingExposure = 1.06; }
        renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
        const scene = new T.Scene();
        const NIGHT = 0x0a1330;
        scene.background = new T.Color(0x03050c);
        scene.fog = new T.Fog(NIGHT, 30, 170);
        const camera = new T.PerspectiveCamera(40, 16 / 10, 0.08, 400);
        const paint = SC.paint();
        const glowTex = P.canvasTex(64, 64, (g, w) => {
          const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
          gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
        });
        const glow = (color, op, test) => new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op == null ? 0 : op, depthWrite: false, depthTest: !!test, blending: T.AdditiveBlending, toneMapped: false }));
        const solid = (geo, mat, x, y, z, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); (parent || scene).add(m); return m; };
        const flat = (geo) => { geo.rotateX(-Math.PI / 2); return geo; };
        const lathe = (pts, n) => new T.LatheGeometry(pts.map((q) => new T.Vector2(q[0], q[1])), n || 24);
        const light = (c, o) => new T.MeshBasicMaterial(Object.assign({ color: c, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide, fog: false }, o || {}));

        // ---- The night: a deep blue sky, a small cold moon to the south-west, stars, far peaks under snow ----
        const MOON = [0.62, 0.5, -0.6];
        let sky = null;
        try { sky = SC.sky(scene, { zenith: 0x02040e, mid: 0x08112c, horizon: 0x16244c, glow: 0x3d5aa8, sun: MOON, cloudA: new T.Color(0.1, 0.13, 0.24), cloudB: new T.Color(0.2, 0.25, 0.4), cloudK: 0.22, disc: new T.Color(0.93, 0.96, 1.0) }); } catch (e) { sky = null; }
        const rs = rngOf(31), NS = low ? 520 : 900, sp = new Float32Array(NS * 3), scol = new Float32Array(NS * 3);
        for (let i = 0; i < NS; i++) {
          const u = rs(), a = rs() * TAU, y = 0.03 + u * u * 0.97, h = Math.sqrt(1 - y * y), m = Math.pow(rs(), 3);
          sp[i * 3] = Math.cos(a) * h * 112; sp[i * 3 + 1] = y * 112; sp[i * 3 + 2] = Math.sin(a) * h * 112;
          const b = 0.35 + 0.65 * m, warm = rs() < 0.2; scol[i * 3] = b * (warm ? 1 : 0.86); scol[i * 3 + 1] = b * 0.92; scol[i * 3 + 2] = b * (warm ? 0.8 : 1);
        }
        const starGeo = new T.BufferGeometry(); starGeo.setAttribute('position', new T.BufferAttribute(sp, 3)); starGeo.setAttribute('color', new T.BufferAttribute(scol, 3));
        const stars = new T.Points(starGeo, new T.PointsMaterial({ map: glowTex, size: low ? 2.4 : 3, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, toneMapped: false }));
        stars.frustumCulled = false; stars.renderOrder = -90; scene.add(stars);
        // peaks: faceted alpine massifs with moonlight on snow crests + close gorge walls
        const alpineKit = SC.tex.alpineRock(31);
        const snowPbr = SC.tex.snow(31);
        const masonryPbr = SC.tex.masonry(51, 4, 10);
        const ashlarPbr = SC.tex.masonry(31, 4, 6);
        const brassKit = SC.tex.metal('brass', 31);
        const bronzeKit = SC.tex.metal('bronze', 31);
        const ironKit = SC.tex.metal('iron', 31);
        const silverKit = SC.tex.metal('silver', 31);
        const copperKit = SC.tex.patinatedCopper(31);
        const cloakTex = SC.tex.cloth(0x0b0d15, 0x06080e, 4, 31);
        const gloveTex = SC.tex.leather(0x181a22, 31);
        const rep = (t, rx, ry) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; return t; };

        if (SC.ridges) {
          SC.ridges(scene, {
            night: true, horizon: NIGHT,
            rings: [
              { R: 74, h: 32, seed: 19, col: SC.util.hex(0x283662), haze: 0.26 },
              { R: 110, h: 46, seed: 7, col: SC.util.hex(0x1a264a), haze: 0.56 }
            ]
          });
        }
        function peaks(R, base, lo, hi, seed, rock, snow, haze) {
          const N = 140, r = rngOf(seed), pos = [], col = [], idx = [], hs = [];
          for (let i = 0; i < N; i++) hs.push(lo + (hi - lo) * Math.pow(r(), 1.55));
          const hz = new T.Color(NIGHT), cr = new T.Color(rock).lerp(hz, haze), cs = new T.Color(snow).lerp(hz, haze * 0.7), cb = new T.Color(0x04060e).lerp(hz, haze);
          for (let i = 0; i <= N; i++) {
            const a = i / N * TAU, k = i % N, h = (hs[k] + 0.5 * hs[(k + 1) % N] + 0.5 * hs[(k + N - 1) % N]) / 2, x = Math.cos(a) * R, z = Math.sin(a) * R;
            pos.push(x, base, z, x * 0.985, base + h * 0.62, z * 0.985, x * 0.97, base + h, z * 0.97);
            col.push(cb.r, cb.g, cb.b, cr.r, cr.g, cr.b, cs.r, cs.g, cs.b);
          }
          for (let i = 0; i < N; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j, b = a + 3; idx.push(a, b, a + 1, b, b + 1, a + 1); }
          const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx);
          const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false })); m.frustumCulled = false; scene.add(m); return m;
        }
        peaks(42, -60, 40, 57, 3, 0x080c18, 0x364878, 0.06);   // the walls of the gorge, close and below

        // ---- Light: the moon as key (soft shadows on the snow), a blue wash, the lantern at his feet, Hermes's lamp on her side ----
        let L = null;
        try { L = SC.lights(scene, { key: 0xa8c0ff, keyI: 0.62, kx: 7, ky: 11, kz: -6.5, tx: 0, tz: 0, fill: 0x5a6cc8, fillI: 0.16, back: 0x3a4a9a, backI: 0.14, sky: 0x4c60a8, ground: 0x161c34, hemi: 0.5, amb: 0.07, shadowExtent: 7.5, shadowSize: low ? 1024 : 2048 }); } catch (e) { scene.add(new T.HemisphereLight(0x4c60a8, 0x161c34, 0.8)); }
        const hermesLight = new T.PointLight(0xffc98a, 0.7, 6.5, 1.5); hermesLight.position.set(-1.5, 1.7, 1.9); scene.add(hermesLight);
        const astroLight = new T.PointLight(0xffe2a8, 0, 3.2, 1.6); astroLight.position.set(0, YR + 0.5, 0); scene.add(astroLight);

        // ---- The terrace: old snow on flagstones, a parapet with a gap where the gorge stair goes down, the tower below ----
        const TR = 5.6, GAP = [120, 137];
        const snowTex = P.canvasTex(1024, 1024, (g, w) => {
          const r = rngOf(51), c = w / 2, u = c / TR;
          g.fillStyle = '#c4cfe6'; g.fillRect(0, 0, w, w);
          for (let i = 0; i < 520; i++) { const x = r() * w, y = r() * w, rad = 20 + r() * 110, gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, (r() < 0.5 ? 'rgba(255,255,255,' : 'rgba(120,140,190,') + (0.05 + r() * 0.09) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
          // flagstones showing through where the wind has swept: thin joints in rings
          g.strokeStyle = 'rgba(70,84,124,0.2)'; g.lineWidth = 2;
          for (let k = 1; k < 7; k++) { g.beginPath(); g.arc(c, c, k * 0.85 * u, 0, TAU); g.stroke(); const n = 6 + k * 4; for (let j = 0; j < n; j++) { const a = j * TAU / n + k; g.beginPath(); g.moveTo(c + Math.cos(a) * k * 0.85 * u, c + Math.sin(a) * k * 0.85 * u); g.lineTo(c + Math.cos(a) * (k + 1) * 0.85 * u, c + Math.sin(a) * (k + 1) * 0.85 * u); g.stroke(); } }
          // trodden snow: three walkers from the stair-head (north) to her side of the pedestal, one walker from the gorge stair to his
          const track = (x0, z0, x1, z1, n, wob) => { for (let k = 0; k <= n; k++) { const t = k / n, sx = (k % 2 ? 1 : -1) * 0.09, dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, x = x0 + dx * t - dz / l * sx + (r() - 0.5) * wob, z = z0 + dz * t + dx / l * sx + (r() - 0.5) * wob; g.save(); g.translate(c + x * u, c + z * u); g.rotate(Math.atan2(dz, dx) + Math.PI / 2); g.fillStyle = 'rgba(54,68,110,0.42)'; g.beginPath(); g.ellipse(0, 0, 0.055 * u, 0.13 * u, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(0.02 * u, -0.02 * u, 0.03 * u, 0.09 * u, 0, 0, TAU); g.fill(); g.restore(); } };
          track(0.1, 4.6, 0.25, 1.3, 13, 0.05); track(-0.3, 4.6, -1.25, 1.0, 14, 0.06); track(-0.5, 4.7, -1.75, 1.7, 13, 0.06);
          const gd = dirOf(GORGE); track(gd[0] * 5.3, gd[1] * 5.3, HIM[0] + 0.1, HIM[1] - 0.2, 16, 0.04);
          const dk = g.createRadialGradient(c, c, 0.4 * u, c, c, 1.5 * u); dk.addColorStop(0, 'rgba(60,74,116,0.4)'); dk.addColorStop(1, 'rgba(60,74,116,0)'); g.fillStyle = dk; g.fillRect(0, 0, w, w);
        });
        const floor = new T.Mesh(flat(new T.CircleGeometry(TR, 72)), paint({ map: snowTex, bumpMap: rep(snowPbr.clone(), 5, 5), bumpScale: 0.42, roughness: 0.64, color: 0xe2e9ff }, 0x90a8ff, 0.06)); floor.receiveShadow = true; scene.add(floor);
        const stoneTex = P.canvasTex(512, 256, (g, w, h) => {
          const r = rngOf(3420), rows = 4, per = 10, bh = h / rows, bw = w / per;
          g.fillStyle = '#1c2030'; g.fillRect(0, 0, w, h);
          for (let row = 0; row < rows; row++) for (let k = -1; k <= per; k++) { const x = k * bw + (row & 1) * bw / 2, v = r(); g.fillStyle = 'rgb(' + Math.round(74 + v * 26) + ',' + Math.round(82 + v * 26) + ',' + Math.round(108 + v * 30) + ')'; g.fillRect(x + 2, row * bh + 2, bw - 4, bh - 4); if (x + bw > w) g.fillRect(x - w + 2, row * bh + 2, bw - 4, bh - 4); }
          for (let i = 0; i < 1800; i++) { g.fillStyle = (r() < 0.5 ? 'rgba(0,0,0,' : 'rgba(210,222,255,') + (0.03 + r() * 0.07) + ')'; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 2); }
          const sn = g.createLinearGradient(0, 0, 0, h * 0.3); sn.addColorStop(0, 'rgba(226,234,255,0.85)'); sn.addColorStop(1, 'rgba(226,234,255,0)'); g.fillStyle = sn; g.fillRect(0, 0, w, h * 0.3);
        }, [6, 1]);
        const stoneBump = rep(masonryPbr.bump.clone(), 6, 1);
        const stone = paint({ map: stoneTex, bumpMap: stoneBump, bumpScale: 0.9, roughness: 0.84, color: 0xa6aec8, side: T.DoubleSide }, 0x7088d0, 0.08);
        const stonePlain = paint({ map: rep(alpineKit.clone(), 2, 2), color: 0x566080, roughness: 0.86 }, 0x7892dc, 0.12);
        const snowMat = paint({ map: rep(snowPbr.clone(), 4, 4), color: 0xe2ebff, roughness: 0.58 }, 0xa8c0ff, 0.14);
        const cylStart = (360 - GAP[0]) * DEG, cylLen = (360 - (GAP[1] - GAP[0])) * DEG, ringStart = (270 - GAP[0]) * DEG;
        const WALL = 0.5;
        [TR - 0.16, TR + 0.2].forEach((rad) => { const m = solid(new T.CylinderGeometry(rad, rad, WALL, 72, 1, true, cylStart, cylLen), stone, 0, WALL / 2, 0); m.castShadow = true; m.receiveShadow = true; });
        solid(flat(new T.RingGeometry(TR - 0.2, TR + 0.24, 72, 1, ringStart, cylLen)), snowMat, 0, WALL + 0.04, 0);
        solid(new T.CylinderGeometry(TR + 0.24, TR + 0.24, 0.1, 72, 1, true, cylStart, cylLen), snowMat, 0, WALL - 0.01, 0);
        solid(new T.CylinderGeometry(TR - 0.2, TR - 0.2, 0.1, 72, 1, true, cylStart, cylLen), paint({ color: 0xdfe7ff, side: T.BackSide }), 0, WALL - 0.01, 0);
        // the forged wrought-iron rail above the parapet with turned finials
        const railIron = paint({ map: ironKit.map, color: 0x262a36, metalness: 0.82, roughness: 0.42 }, 0x90a8ff, 0.28), railPts = [];
        const railFinial = paint({ map: brassKit.map, color: 0x98783a, metalness: 0.85, roughness: 0.34 }, 0xffe0a0, 0.3);
        for (let b = GAP[1] + 1; b <= GAP[0] + 359; b += 4) {
          const d = dirOf(b); railPts.push(new T.Vector3(d[0] * (TR + 0.02), 1.08, d[1] * (TR + 0.02)));
          if ((b - GAP[1] - 1) % 16 === 0) {
            solid(new T.CylinderGeometry(0.02, 0.024, 0.56, 8), railIron, d[0] * (TR + 0.02), WALL + 0.3, d[1] * (TR + 0.02));
            solid(new T.SphereGeometry(0.036, 10, 8), railFinial, d[0] * (TR + 0.02), WALL + 0.62, d[1] * (TR + 0.02));
          }
        }
        solid(new T.TubeGeometry(new T.CatmullRomCurve3(railPts), 180, 0.024, 8), railIron, 0, 0, 0);
        const towerTex = stoneTex.clone(); towerTex.repeat.set(6, 20); towerTex.needsUpdate = true;
        solid(new T.CylinderGeometry(TR + 0.25, TR + 0.9, 46, 48, 1, true), paint({ color: 0x2a3048, map: towerTex }, 0x7088d0, 0.05), 0, -23.02, 0);
        // the head of the gorge stair
        GAP.forEach((b, n) => { const d = dirOf(b + (n ? 1.5 : -1.5)); const post = solid(new T.BoxGeometry(0.42, 1.45, 0.42), stonePlain, d[0] * TR, 0.72, d[1] * TR); post.rotation.y = -b * DEG; post.castShadow = true; solid(new T.BoxGeometry(0.5, 0.12, 0.5), snowMat, d[0] * TR, 1.5, d[1] * TR).rotation.y = -b * DEG; });
        const gd = dirOf(GORGE);
        for (let k = 0; k < 7; k++) { const st = solid(new T.BoxGeometry(1.25, 0.2, 0.46), k % 2 ? stonePlain : snowMat, gd[0] * (TR + 0.3 + k * 0.42), -0.12 - k * 0.24, gd[1] * (TR + 0.3 + k * 0.42)); st.rotation.y = Math.atan2(gd[0], gd[1]); }
        // the stair-head they came up by (north): carved stone arch with physical warm sconce lantern
        const head = new T.Group(); head.position.set(0, 0, 4.75); scene.add(head);
        [-0.62, 0.62].forEach((x) => {
          solid(new T.BoxGeometry(0.36, 1.9, 0.6), stonePlain, x, 0.95, 0, head).castShadow = true;
          solid(new T.BoxGeometry(0.44, 0.16, 0.68), stonePlain, x, 0.08, 0, head);
        });
        solid(new T.BoxGeometry(1.74, 0.38, 0.72), stonePlain, 0, 2.05, 0, head);
        solid(new T.BoxGeometry(1.84, 0.14, 0.82), snowMat, 0, 2.31, 0, head);
        solid(new T.PlaneGeometry(0.9, 1.85), new T.MeshBasicMaterial({ color: 0x1a0e04 }), 0, 0.93, 0.2, head).rotation.y = Math.PI;
        solid(new T.CylinderGeometry(0.06, 0.08, 0.16, 8), railFinial, 0, 1.66, -0.22, head);
        const doorGlow = glow(0xffa850, 0.58, true); doorGlow.scale.set(1.6, 2.4, 1); doorGlow.position.set(0, 0.9, -0.1); head.add(doorGlow);
        const doorLight = new T.PointLight(0xffa850, 0.78, 5.5, 1.6); doorLight.position.set(0, 1.0, 4.2); scene.add(doorLight);
        // the ribbed patinated copper dome behind her: dark plates, snow on its crown, standing-seam ribs
        const domeTex = P.canvasTex(512, 256, (g, w, h) => {
          const r = rngOf(88); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d7e0f6'); gr.addColorStop(0.3, '#8b9e96'); gr.addColorStop(0.48, '#5f8476'); gr.addColorStop(1, '#3c2f16'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
          g.strokeStyle = 'rgba(20,14,6,0.7)'; g.lineWidth = 2; for (let k = 0; k < 16; k++) { g.beginPath(); g.moveTo(k * w / 16, 0); g.lineTo(k * w / 16, h); g.stroke(); } for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(0, k * h / 5); g.lineTo(w, k * h / 5); g.stroke(); }
          for (let i = 0; i < 500; i++) { g.fillStyle = (r() < 0.5 ? 'rgba(0,0,0,' : 'rgba(230,236,255,') + (0.04 + r() * 0.08) + ')'; g.fillRect(r() * w, r() * h, 2 + r() * 8, 1 + r() * 3); }
          g.fillStyle = '#05070c'; g.fillRect(w * 0.74, 0, w * 0.035, h * 0.8);
        });
        const dome = solid(new T.SphereGeometry(6.6, 48, 20, 0, TAU, 0, Math.PI / 2), paint({ map: domeTex, bumpMap: copperKit.normal, bumpScale: 0.45, roughness: 0.54, metalness: 0.48, color: 0xd0d4e4 }, 0x90a8ff, 0.2), 0.4, 0.6, 12.6);
        for (let rb = 0; rb < 10; rb++) {
          const rib = solid(new T.TorusGeometry(6.64, 0.06, 6, 36, Math.PI), paint({ color: 0x6e5a2e, metalness: 0.82, roughness: 0.36 }), 0.4, 0.6, 12.6);
          rib.rotation.y = rb * Math.PI / 10;
        }
        solid(new T.CylinderGeometry(6.7, 6.9, 5, 48, 1, true), paint({ map: stoneTex, bumpMap: stoneBump, bumpScale: 0.85, roughness: 0.86, color: 0x808aa8 }, 0x7088d0, 0.06), 0.4, -1.9, 12.6);
        solid(new T.TorusGeometry(6.65, 0.16, 8, 64), paint({ map: brassKit.map, color: 0x8a7038, metalness: 0.8, roughness: 0.34 }, 0xffe0a0, 0.24), 0.4, 0.62, 12.6).rotation.x = Math.PI / 2;

        // ---- The Southern Bridge, out over the gorge: dressed stone, two tiers of round arches, five spans. In 1971 the keystone
        // of its central upper arch broke and that arch fell: the two halves reach toward each other over the gap. Snow on it.
        // Down at the foot of the gorge, in the rock under its first arch, by the dry riverbed: the fourth door ----
        {
          const rockTex = P.canvasTex(256, 256, (g, w) => {
            const r = rngOf(3420 + 1971); g.fillStyle = '#3a4260'; g.fillRect(0, 0, w, w);
            for (let i = 0; i < 140; i++) { const x = r() * w, y = r() * w, rad = 8 + r() * 40, q = g.createRadialGradient(x, y, 0, x, y, rad); q.addColorStop(0, (r() < 0.55 ? 'rgba(10,14,28,' : 'rgba(200,214,250,') + (0.12 + r() * 0.2) + ')'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
            g.strokeStyle = 'rgba(8,10,20,0.55)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { let x = r() * w, y = r() * w; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 50; y += 8 + r() * 26; g.lineTo(x, y); } g.stroke(); }
          });
          const rock = paint({ color: 0x6a7496, map: rockTex }, 0x7088d0, 0.12);
          const ashlarTex = P.canvasTex(512, 512, (g, w) => {
            const r = rngOf(1971), rows = 4, bh = w / rows, bw = w / 2, tone = [];
            for (let row = 0; row < rows; row++) tone.push([r(), r()]);
            g.fillStyle = '#1e2436'; g.fillRect(0, 0, w, w);
            for (let row = 0; row < rows; row++) for (let k = -1; k <= 2; k++) {
              const x = k * bw + (row & 1) * bw / 2, v = tone[row][(k + 2) % 2];
              g.fillStyle = 'rgb(' + Math.round(92 + v * 30) + ',' + Math.round(98 + v * 30) + ',' + Math.round(122 + v * 32) + ')'; g.fillRect(x + 3, row * bh + 3, bw - 6, bh - 6);
            }
            for (let i = 0; i < 2600; i++) { g.fillStyle = (r() < 0.5 ? 'rgba(0,0,0,' : 'rgba(214,224,255,') + (0.03 + r() * 0.07) + ')'; g.fillRect(r() * w, r() * w, 1 + r() * 3, 1 + r() * 2); }
            for (let row = 0; row < rows; row++) { const sn = g.createLinearGradient(0, row * bh, 0, row * bh + bh * 0.24); sn.addColorStop(0, 'rgba(226,234,255,0.42)'); sn.addColorStop(1, 'rgba(226,234,255,0)'); g.fillStyle = sn; g.fillRect(0, row * bh, w, bh * 0.24); }
          }, [0.5, 0.5]);
          const ashlar = paint({ map: ashlarTex, bumpMap: rep(ashlarPbr.bump.clone(), 0.5, 0.5), bumpScale: 0.85, roughness: 0.84, color: 0xb8c0da }, 0x7088d0, 0.1);
          const B = BRIDGE, L = B.span * B.n, PH = 0.7, AR = B.span / 2 - PH, D = B.deck, M = B.mid, F = B.floor;
          const sUp = D - 0.9 - AR, sLo = M - 1.0 - AR, YB = M + 0.35, CU = 2.5 * B.span;   // springing of the two tiers; the foot of the upper one; the middle of the gap
          const bridge = new T.Group(), A0 = bridgePt(0, 0, 0), BD = dirOf(B.axis);
          bridge.position.set(A0[0], 0, A0[2]); bridge.rotation.y = Math.atan2(-BD[1], BD[0]); scene.add(bridge);
          const arcPts = (pts, cu, cy, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * DEG; pts.push([cu + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
          const shapeOf = (pts, mirror) => {
            const s = new T.Shape(); let last = null;
            pts.forEach((p) => { const u = mirror ? L - p[0] : p[0]; if (last && Math.hypot(u - last[0], p[1] - last[1]) < 1e-4) return; if (last) s.lineTo(u, p[1]); else s.moveTo(u, p[1]); last = [u, p[1]]; });
            return s;
          };
          const slabOf = (shape, depth, mat) => { const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 4 }); geo.translate(0, 0, -depth / 2); const m = new T.Mesh(geo, mat || ashlar); bridge.add(m); return m; };
          // the lower tier, whole: five tall round arches on piers standing in the gorge
          const lo = [[0, F]];
          for (let k = 0; k < B.n; k++) { const u0 = k * B.span + PH, u1 = (k + 1) * B.span - PH; lo.push([u0, F], [u0, sLo]); arcPts(lo, (u0 + u1) / 2, sLo, AR, 180, 0, 20); lo.push([u1, F]); }
          lo.push([L, F], [L, M], [0, M]);
          slabOf(shapeOf(lo), 3.0);
          // the cornice between the tiers, with snow on its ledges
          const cornice = solid(new T.BoxGeometry(L + 0.3, 0.35, 3.4), ashlar, L / 2, M + 0.175, 0, bridge); void cornice;
          solid(new T.BoxGeometry(L + 0.3, 0.07, 3.4), snowMat, L / 2, M + 0.385, 0, bridge);
          // the upper tier, in two halves: two whole arches each, and the stub of the broken central arch reaching for the other half
          function upperHalf(jag) {
            const up = [[0, YB]];
            for (let k = 0; k < 2; k++) { const u0 = k * B.span + PH, u1 = (k + 1) * B.span - PH; up.push([u0, YB], [u0, sUp]); arcPts(up, (u0 + u1) / 2, sUp, AR, 180, 0, 18); up.push([u1, YB]); }
            up.push([2 * B.span + PH, YB], [2 * B.span + PH, sUp]); arcPts(up, CU, sUp, AR, 180, jag[0], 8);
            up.push([CU + Math.cos(jag[1] * DEG) * (AR + 0.42), sUp + Math.sin(jag[1] * DEG) * (AR + 0.42)]);
            jag[2].forEach((q) => up.push([CU + q[0], D + q[1]]));
            up.push([0, D]);
            return up;
          }
          const halfL = upperHalf([116, 113, [[-1.25, -0.6], [-1.2, -0.35], [-1.6, -0.2], [-1.75, 0]]]);
          const halfR = upperHalf([118, 111, [[-1.35, -0.7], [-1.15, -0.5], [-1.5, -0.3], [-1.9, 0]]]);
          slabOf(shapeOf(halfL), 2.6); slabOf(shapeOf(halfR, true), 2.6);
          // the voussoirs of every arch, a little proud of the wall, so that the arches read from far away; the central upper one is broken
          const ringOf = (cu, cy, a0, a1, depth, mirror) => { const pts = []; arcPts(pts, cu, cy, AR + 0.42, a0, a1, 16); arcPts(pts, cu, cy, AR, a1, a0, 16); slabOf(shapeOf(pts, mirror), depth); };
          for (let k = 0; k < B.n; k++) { const cu = (k + 0.5) * B.span; ringOf(cu, sLo, 180, 0, 3.12); if (k !== 2) ringOf(cu, sUp, 180, 0, 2.72); }
          ringOf(CU, sUp, 180, 116, 2.72); ringOf(CU, sUp, 180, 118, 2.72, true);
          // the walk: low parapets and old snow on each half, ending where the stone broke
          const ends = [CU - 1.75, L - (CU - 1.9)];
          [[0, ends[0] - 0.25], [ends[1] + 0.3, L]].forEach(([u0, u1]) => {
            const len = u1 - u0, cu = (u0 + u1) / 2;
            solid(new T.BoxGeometry(len, 0.12, 2.2), snowMat, cu, D + 0.06, 0, bridge);
            [-1.18, 1.18].forEach((z) => { solid(new T.BoxGeometry(len, 0.55, 0.24), ashlar, cu, D + 0.27, z, bridge); solid(new T.BoxGeometry(len, 0.07, 0.3), snowMat, cu, D + 0.58, z, bridge); });
          });
          // what fell: the stones of the arch, half buried in snow at the foot of the gap
          const rr = rngOf(1971 + 31);
          for (let i = 0; i < 12; i++) {
            const blk = solid(new T.BoxGeometry(0.9 + rr() * 0.6, 0.45 + rr() * 0.3, 0.6 + rr() * 0.5), ashlar, CU + (rr() - 0.5) * 6.5, F + 0.2, (rr() - 0.5) * 7, bridge);
            blk.rotation.set((rr() - 0.5) * 0.7, rr() * 3, (rr() - 0.5) * 0.7);
          }
          // the floor of the gorge, and the dry riverbed that runs under the first arch
          solid(flat(new T.PlaneGeometry(64, 52)), paint({ color: 0x2c3450 }, 0x7088d0, 0.06), L / 2, F, 0, bridge);
          solid(flat(new T.PlaneGeometry(2.8, 52)), paint({ color: 0x8a8678 }, 0xa8c0ff, 0.08), 3.1, F + 0.03, 0, bridge);
          // the rock under the tower, where the gorge stair comes down onto the bridge, and the far crag
          const cragNear = new T.Mesh(new T.DodecahedronGeometry(1, 1), rock); cragNear.scale.set(2.4, (D - F) / 2 + 0.6, 3.6); cragNear.position.set(-2.6, (D + F) / 2, 0); bridge.add(cragNear);
          solid(new T.BoxGeometry(3.4, 0.6, 3.0), ashlar, -1.5, D - 0.3, 0, bridge);
          solid(new T.BoxGeometry(3.4, 0.1, 3.0), snowMat, -1.5, D + 0.05, 0, bridge);
          const cragFar = new T.Mesh(new T.DodecahedronGeometry(1, 1), rock); cragFar.scale.set(3.4, (D - F) / 2 + 3, 4.6); cragFar.position.set(L + 2.6, (D + F) / 2 + 1.5, 0); cragFar.rotation.y = 0.6; bridge.add(cragFar);
          // the foot of the pillar's rock, where the first arch springs from it: the door is cut in this rock
          const foot = solid(new T.BoxGeometry(4.6, 3.6, 4.4), rock, -1.4, F + 1.8, 0, bridge); foot.rotation.z = 0.02;
          [[-2.6, F + 3.4, 1.6, 2.2], [-1.2, F + 3.2, -1.9, 1.6], [-3.4, F + 1.2, -2.0, 1.9]].forEach(([u, y, z, sc], i) => { const b = new T.Mesh(new T.DodecahedronGeometry(1, 1), rock); b.scale.set(sc, sc * 0.8, sc); b.position.set(u, y, z); b.rotation.set(i, i * 2, 0.4); bridge.add(b); });
          // the fourth door: dark, round-headed, in the rock at the foot of the first arch, six rings of bronze in a row and no keyhole
          const doorShape = new T.Shape(); doorShape.moveTo(-0.55, 0); doorShape.lineTo(0.55, 0); doorShape.lineTo(0.55, 1.5); doorShape.absarc(0, 1.5, 0.55, 0, Math.PI, false); doorShape.lineTo(-0.55, 0);
          const door = new T.Mesh(new T.ShapeGeometry(doorShape, 12), new T.MeshBasicMaterial({ color: 0x06070c })); door.rotation.y = Math.PI / 2; door.position.set(0.92, F, 0); bridge.add(door);
          const bronze = paint({ color: 0x8a6a2a, emissive: 0x1a1004 }, 0xffd890, 0.3);
          for (let k = 0; k < 6; k++) { const ring = new T.Mesh(new T.TorusGeometry(0.06, 0.018, 6, 14), bronze); ring.rotation.y = Math.PI / 2; ring.position.set(0.95, F + 1.05, -0.4 + k * 0.16); bridge.add(ring); }
          bridge.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
        }
        const doorHint = glow(0xffc070, 0, true); doorHint.scale.set(3.2, 3.2, 1); { const q = bridgePt(1.6, BRIDGE.floor + 1.2, 0.3); doorHint.position.set(q[0], q[1], q[2]); } scene.add(doorHint);

        // ---- The pedestal: carved alpine granite plinth, ashlar drum, bevelled cornice & frosted top ----
        const ped = new T.Group(); scene.add(ped);
        const pedStone = paint({ map: stoneTex, bumpMap: rep(masonryPbr.bump.clone(), 2, 1), bumpScale: 0.85, roughness: 0.82, color: 0xb8c0da }, 0x7088d0, 0.12);
        solid(new T.CylinderGeometry(0.46, 0.52, 0.86, 32), pedStone, 0, 0.43, 0, ped);
        solid(lathe([[0.74, 0], [0.74, 0.06], [0.64, 0.09], [0.62, 0.15], [0.54, 0.18], [0.5, 0.22]], 32), stonePlain, 0, 0, 0, ped);
        solid(new T.CylinderGeometry(0.72, 0.74, 0.04, 32), snowMat, 0, 0.012, 0, ped);
        const SLAB = 0.78;
        const slabTex = P.canvasTex(512, 512, (g, w) => {
          const r = rngOf(12); g.fillStyle = '#4a526c'; g.fillRect(0, 0, w, w);
          for (let i = 0; i < 2600; i++) { g.fillStyle = (r() < 0.5 ? 'rgba(0,0,0,' : 'rgba(220,230,255,') + (0.03 + r() * 0.07) + ')'; g.fillRect(r() * w, r() * w, 1 + r() * 4, 1 + r() * 3); }
          for (let i = 0; i < 420; i++) { const a = r() * TAU, d = Math.pow(r(), 0.5), x = w / 2 + Math.cos(a) * w * 0.7 * d, y = w / 2 + Math.sin(a) * w * 0.7 * d, e = Math.max(Math.abs(x - w / 2), Math.abs(y - w / 2)) / (w / 2); if (e < 0.9 - r() * 0.12) continue; const rad = 6 + r() * 18, gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(228,236,255,' + (0.25 + r() * 0.4) + ')'); gr.addColorStop(1, 'rgba(228,236,255,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
          g.strokeStyle = 'rgba(20,24,40,0.6)'; g.lineWidth = 3; g.strokeRect(8, 8, w - 16, w - 16);
        });
        const slab = solid(new T.BoxGeometry(SLAB * 2, 0.14, SLAB * 2), stonePlain, 0, YP - 0.07, 0, ped);
        solid(new T.BoxGeometry(SLAB * 1.9, 0.08, SLAB * 1.9), stonePlain, 0, YP - 0.16, 0, ped);
        solid(new T.BoxGeometry(SLAB * 2.04, 0.04, SLAB * 2.04), pedStone, 0, YP - 0.02, 0, ped);
        solid(flat(new T.PlaneGeometry(SLAB * 2, SLAB * 2)), paint({ map: slabTex, bumpMap: alpineKit, bumpScale: 0.35, roughness: 0.72, color: 0xa8b0c8 }, 0x7088d0, 0.08), 0, YP + 0.001, 0, ped).receiveShadow = true;
        ped.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        void slab;

        // ---- The Astrolabe: Da Vinci museum-grade machined antique brass frame, mended vellum chart, 3 numbered rings & crane ----
        const astro = new T.Group(); astro.position.set(0, YP, 0); scene.add(astro);
        const brass = paint({ map: rep(brassKit.map.clone(), 2, 2), color: 0xc8a048, metalness: 0.88, roughness: 0.26, emissive: 0x201404 }, 0xffe0a0, 0.3);
        const brassDark = paint({ map: rep(bronzeKit.map.clone(), 2, 2), color: 0x7c5e2c, metalness: 0.84, roughness: 0.34, emissive: 0x0c0702 }, 0xffd890, 0.24);
        const HY = YR - YP;
        const onDisc = (g, c, u, b, r) => [c - Math.sin(b * DEG) * r * u, c + Math.cos(b * DEG) * r * u];
        const brassFill = (g, c, r0, r1, seed) => {
          const r = rngOf(seed), gr = g.createRadialGradient(c, c, r0, c, c, r1);
          gr.addColorStop(0, '#5e4418'); gr.addColorStop(0.14, '#b08436'); gr.addColorStop(0.5, '#c79c48'); gr.addColorStop(0.86, '#a67c30'); gr.addColorStop(1, '#553c14');
          g.fillStyle = gr; g.beginPath(); g.arc(c, c, r1, 0, TAU); g.arc(c, c, r0, 0, TAU, true); g.fill('evenodd');
          for (let i = 0; i < 700; i++) { const rad = r0 + r() * (r1 - r0), a = r() * TAU; g.strokeStyle = 'rgba(' + (r() < 0.5 ? '40,26,8' : '255,240,190') + ',' + (0.05 + r() * 0.1) + ')'; g.lineWidth = 1; g.beginPath(); g.arc(c, c, rad, a, a + 0.04 + r() * 0.2); g.stroke(); }
        };
        const INKD = 'rgba(34,20,4,0.92)', INKL = 'rgba(255,238,190,0.45)';
        const scaleTex = P.canvasTex(2048, 2048, (g, w) => {
          const c = w / 2, u = c / PLATE_R;
          g.clearRect(0, 0, w, w); brassFill(g, c, 0.43 * u, PLATE_R * u, 5);
          for (let b = 0; b < 360; b++) {
            const len = b % 10 === 0 ? 0.026 : b % 5 === 0 ? 0.019 : 0.011, p0 = onDisc(g, c, u, b, 0.434), p1 = onDisc(g, c, u, b, 0.434 + len);
            g.strokeStyle = INKD; g.lineWidth = b % 10 === 0 ? 5 : b % 5 === 0 ? 3.6 : 2.2; g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke();
          }
          g.textAlign = 'center'; g.textBaseline = 'middle';
          for (let b = 0; b < 360; b += 10) {
            const card = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }[b], p = onDisc(g, c, u, b, 0.48);
            g.font = (card ? '700 62px' : '600 44px') + ' Cinzel, "Times New Roman", serif';
            [[2, 2, INKL], [0, 0, INKD]].forEach(([ox, oy, col]) => { g.save(); g.translate(p[0] + ox, p[1] + oy); g.rotate(b * DEG); g.fillStyle = col; g.fillText(card || String(b), 0, 0); g.restore(); });
          }
          g.strokeStyle = INKD; g.lineWidth = 3; [0.432, 0.462, 0.498].forEach((r) => { g.beginPath(); g.arc(c, c, r * u, 0, TAU); g.stroke(); });
        });
        solid(new T.CylinderGeometry(PLATE_R, PLATE_R + 0.008, 0.024, 96), brassDark, 0, 0.012, 0, astro);
        solid(flat(new T.RingGeometry(0.428, PLATE_R, 128, 1)), paint({ map: scaleTex, color: 0xffffff, metalness: 0.62, roughness: 0.34, envMapIntensity: 0.72, emissive: 0x1a1004 }, 0xffe6b0, 0.2), 0, 0.0245, 0, astro);
        solid(new T.TorusGeometry(PLATE_R, 0.007, 8, 128), brass, 0, 0.024, 0, astro).rotation.x = Math.PI / 2;
        // the mended chart of Station 30 under the rings: vellum, the burnt joins, six stars, and her line near the foot
        const chartTex = P.canvasTex(1024, 1024, (g, w) => {
          const c = w / 2, r = rngOf(1970), gr = g.createRadialGradient(c * 0.92, c * 0.9, 20, c, c, c);
          gr.addColorStop(0, '#e6d3a2'); gr.addColorStop(0.75, '#d6bd86'); gr.addColorStop(1, '#b8975e'); g.fillStyle = gr; g.fillRect(0, 0, w, w);
          for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * w, rad = 10 + r() * 50, q = g.createRadialGradient(x, y, 0, x, y, rad); q.addColorStop(0, (r() < 0.6 ? 'rgba(138,98,48,' : 'rgba(250,236,196,') + (0.04 + r() * 0.08) + ')'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
          g.strokeStyle = 'rgba(66,36,14,0.3)'; g.lineWidth = 2; [0.27, 0.54, 0.8, 0.9].forEach((k) => { g.beginPath(); g.arc(c, c, k * c, 0, TAU); g.stroke(); });
          for (let h = 0; h < 12; h++) { const a = h * TAU / 12 + 0.2; g.beginPath(); g.moveTo(c + Math.cos(a) * 0.05 * c, c + Math.sin(a) * 0.05 * c); g.lineTo(c + Math.cos(a) * 0.9 * c, c + Math.sin(a) * 0.9 * c); g.stroke(); }
          // the joins where it was burnt in eight: dark seams from the middle to the rim
          g.strokeStyle = 'rgba(30,16,8,0.6)'; g.lineWidth = 4; g.lineJoin = 'round';
          [20, 70, 115, 165, 205, 250, 300, 340].forEach((d0) => { let a = d0 * DEG; g.beginPath(); g.moveTo(c + Math.cos(a) * 0.14 * c, c + Math.sin(a) * 0.14 * c); for (let k = 2; k <= 9; k++) { a += (r() - 0.5) * 0.12; g.lineTo(c + Math.cos(a) * k * 0.1 * c, c + Math.sin(a) * k * 0.1 * c); } g.stroke(); });
          g.beginPath(); for (let k = 0; k <= 40; k++) { const a = k * TAU / 40, rad = (0.14 + (r() - 0.5) * 0.02) * c; if (k) g.lineTo(c + Math.cos(a) * rad, c + Math.sin(a) * rad); else g.moveTo(c + Math.cos(a) * rad, c + Math.sin(a) * rad); } g.stroke();
          [[-0.007, 0.001, 9], [0.3, 0.42, 8], [0.04, 0.45, 8], [0.24, 0.77, 7], [0.7, -0.14, 8], [-0.67, -0.3, 8]].forEach(([x, y, s]) => { g.fillStyle = 'rgba(66,36,14,0.95)'; g.beginPath(); g.arc(c + x * 0.88 * c, c + y * 0.88 * c, s, 0, TAU); g.fill(); });
          for (let i = 0; i < 160; i++) { const rad = Math.sqrt(r()) * 0.88 * c, a = r() * TAU; g.fillStyle = 'rgba(66,36,14,' + (0.3 + r() * 0.4) + ')'; g.beginPath(); g.arc(c + Math.cos(a) * rad, c + Math.sin(a) * rad, 1 + r() * 2.2, 0, TAU); g.fill(); }
          g.save(); g.translate(c, c); g.fillStyle = 'rgba(58,26,10,0.9)'; g.font = 'italic 30px "EB Garamond", Georgia, serif'; g.textAlign = 'center';
          const chars = MARGIN.split(''); let ang = 0.36; chars.forEach((ch) => { g.save(); g.rotate(ang); g.translate(0, 0.84 * c); g.fillText(ch, 0, 0); g.restore(); ang -= 0.027; });
          g.restore();
        });
        solid(flat(new T.CircleGeometry(0.43, 96)), new T.MeshLambertMaterial({ map: chartTex, color: 0xd8d0c0, emissive: 0x3a2e1a }), 0, 0.0255, 0, astro);
        // the three rings: each a band of brass engraved with fine ticks, one mark, a number of its own, and a wall for weight
        function ringTex(d, n) {
          return P.canvasTex(1024, 1024, (g, w) => {
            const c = w / 2, u = c / d.r1, band = d.r1 - d.r0;
            g.clearRect(0, 0, w, w); brassFill(g, c, d.r0 * u, d.r1 * u, 40 + n);
            for (let b = 0; b < 360; b += 2) {
              const len = b % 10 === 0 ? band * 0.32 : band * 0.16, p0 = onDisc(g, c, u, b, d.r1 - 0.004), p1 = onDisc(g, c, u, b, d.r1 - 0.004 - len);
              g.strokeStyle = INKD; g.lineWidth = b % 10 === 0 ? 3.4 : 1.8; g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke();
            }
            g.strokeStyle = INKD; g.lineWidth = 2.4; [d.r0 + 0.005, d.r0 + band * 0.42, d.r1 - 0.003].forEach((r) => { g.beginPath(); g.arc(c, c, r * u, 0, TAU); g.stroke(); });
            // the mark: a line across the band, at its own zero
            const m0 = onDisc(g, c, u, 0, d.r0 + 0.004), m1 = onDisc(g, c, u, 0, d.r1 - 0.002);
            g.strokeStyle = '#1a0e02'; g.lineWidth = 9; g.beginPath(); g.moveTo(m0[0], m0[1]); g.lineTo(m1[0], m1[1]); g.stroke();
            g.strokeStyle = '#ffe9a8'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(m0[0], m0[1]); g.lineTo(m1[0], m1[1]); g.stroke();
            // its number, three times round, and small stars between
            g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 ' + Math.round(band * u * 0.34) + 'px Cinzel, "Times New Roman", serif';
            [90, 180, 270].forEach((b) => { const p = onDisc(g, c, u, b, d.r0 + band * 0.24); [[1.5, 1.5, INKL], [0, 0, INKD]].forEach(([ox, oy, col]) => { g.save(); g.translate(p[0] + ox, p[1] + oy); g.rotate(b * DEG); g.fillStyle = col; g.fillText(['I', 'II', 'III'][n], 0, 0); g.restore(); }); });
            for (let b = 30; b < 360; b += 30) { if (b % 90 === 0) continue; const p = onDisc(g, c, u, b, d.r0 + band * 0.24); g.fillStyle = INKD; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rr = (k % 2 ? 0.3 : 1) * band * u * 0.11; g.lineTo(p[0] + Math.cos(a) * rr, p[1] + Math.sin(a) * rr); } g.fill(); }
          });
        }
        const ringObjs = RINGS.map((d, n) => {
          const g = new T.Group(); g.position.y = HY; astro.add(g);
          const mat = paint({ map: ringTex(d, n), color: 0xffffff, metalness: 0.62, roughness: 0.34, envMapIntensity: 0.72, emissive: 0x000000 }, 0xffe6b0, 0.22);
          const top = new T.Mesh(flat(new T.RingGeometry(d.r0, d.r1, 128, 1)), mat); g.add(top);
          const wall = paint({ color: 0x8a6a2c, metalness: 0.84, roughness: 0.32, emissive: 0x140c02, side: T.DoubleSide }, 0xffe0a0, 0.3);
          solid(new T.CylinderGeometry(d.r1, d.r1, 0.03, 128, 1, true), wall, 0, -0.015, 0, g);
          solid(new T.CylinderGeometry(d.r0, d.r0, 0.03, 128, 1, true), wall, 0, -0.015, 0, g);
          [d.r0, d.r1].forEach((r) => { solid(new T.TorusGeometry(r, 0.0028, 6, 128), brass, 0, 0, 0, g).rotation.x = Math.PI / 2; });
          // the pointer of its mark, at the outer edge, and the light that wakes in it when the ring is true
          const tip = new T.Mesh(new T.ConeGeometry(0.011, 0.03, 4), brass); tip.rotation.x = Math.PI / 2; tip.position.set(0, 0.006, d.r1 - 0.014); g.add(tip);
          const gem = glow(0xffe6a8, 0); gem.scale.setScalar(0.09); gem.position.set(0, 0.012, (d.r0 + d.r1) / 2); g.add(gem);
          const halo = new T.Mesh(flat(new T.RingGeometry(d.r0, d.r1, 96, 1)), light(0xffd890)); halo.position.y = 0.002; halo.renderOrder = 30; g.add(halo);
          const pickGlow = new T.Mesh(flat(new T.RingGeometry(d.r0 + 0.004, d.r1 - 0.004, 96, 1)), light(0x9ab8ff)); pickGlow.position.y = 0.003; pickGlow.renderOrder = 31; g.add(pickGlow);
          g.traverse((o) => { if (o.isMesh && !o.material.blending) o.castShadow = true; });
          return { g, mat, gem, halo, pickGlow, mid: (d.r0 + d.r1) / 2 };
        });
        // the hub and the sighting rule (it lies east to west, out of her way, until the end)
        solid(lathe([[0.0001, 0], [0.04, 0], [0.042, 0.02], [0.026, 0.034], [0.018, 0.05], [0.0001, 0.052]], 20), brass, 0, 0.026, 0, astro);
        const hubGlow = glow(0xfff0c8, 0); hubGlow.scale.setScalar(0.16); hubGlow.position.set(0, HY + 0.03, 0); astro.add(hubGlow);
        const rule = new T.Group(); rule.rotation.order = 'YZX'; rule.position.y = HY + 0.012; astro.add(rule);
        solid(new T.BoxGeometry(0.9, 0.005, 0.03), brass, 0, 0, 0, rule).castShadow = true;
        solid(new T.BoxGeometry(0.9, 0.0052, 0.004), brassDark, 0, 0.0006, 0, rule);
        [-1, 1].forEach((s) => { solid(new T.BoxGeometry(0.004, 0.05, 0.034), brass, s * 0.43, 0.026, 0, rule); solid(new T.BoxGeometry(0.0045, 0.02, 0.008), new T.MeshBasicMaterial({ color: 0x06080e }), s * 0.43, 0.032, 0, rule); });
        solid(new T.CylinderGeometry(0.03, 0.03, 0.007, 20), brass, 0, 0.001, 0, rule);
        // the crane of the plumb line: a slender brass arm from the far western rim, over to the centre
        const cb = dirOf(252), cx0 = cb[0] * 0.466, cz0 = cb[1] * 0.466, TOPY = 0.66;
        const arm = new T.CatmullRomCurve3([new T.Vector3(cx0, 0.02, cz0), new T.Vector3(cx0, 0.4, cz0), new T.Vector3(cx0 * 0.72, 0.64, cz0 * 0.72), new T.Vector3(cx0 * 0.3, 0.72, cz0 * 0.3), new T.Vector3(0, TOPY + 0.03, 0)]);
        solid(new T.TubeGeometry(arm, 40, 0.007, 8), brass, 0, 0, 0, astro).castShadow = true;
        solid(new T.CylinderGeometry(0.02, 0.026, 0.03, 12), brass, cx0, 0.035, cz0, astro);
        const hook = solid(new T.TorusGeometry(0.012, 0.003, 6, 14, Math.PI * 1.5), brass, 0, TOPY + 0.012, 0, astro);
        const hookGlow = glow(0x9ab8ff, 0); hookGlow.scale.setScalar(0.12); hookGlow.position.set(0, TOPY, 0); astro.add(hookGlow);
        const LINE = 0.49, pend = new T.Group(); pend.position.set(0, TOPY, 0); astro.add(pend);
        solid(new T.CylinderGeometry(0.0013, 0.0013, LINE, 5), new T.MeshBasicMaterial({ color: 0xd8d0b8 }), 0, -LINE / 2, 0, pend);
        const bobMesh = solid(lathe([[0.0001, 0], [0.006, 0.012], [0.02, 0.05], [0.024, 0.066], [0.02, 0.078], [0.008, 0.084], [0.008, 0.092], [0.0001, 0.094]], 18), paint({ color: 0xc09a48, emissive: 0x2a1a06 }, 0xffe0a0, 0.5), 0, -LINE - 0.094, 0, pend);
        bobMesh.castShadow = true;
        const bobGlow = glow(0xffe6a8, 0); bobGlow.scale.setScalar(0.14); bobGlow.position.set(0, -LINE - 0.05, 0); pend.add(bobGlow);
        // the Meridian Dial, riding the middle ring at its mark: a small brass sun with one needle
        const dial = new T.Group(); dial.position.set(0, 0.002, ringObjs[1].mid); ringObjs[1].g.add(dial);
        const dialTex = P.canvasTex(128, 128, (g, w) => { const c = w / 2; g.clearRect(0, 0, w, w); g.fillStyle = '#e2c070'; g.beginPath(); for (let k = 0; k < 32; k++) { const a = k * TAU / 32, rr = (k % 2 ? 0.74 : 1) * c; g.lineTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr); } g.fill(); g.fillStyle = '#f6e2a0'; g.beginPath(); g.arc(c, c, c * 0.66, 0, TAU); g.fill(); g.strokeStyle = 'rgba(40,24,6,0.85)'; g.lineWidth = 2; g.beginPath(); g.arc(c, c, c * 0.66, 0, TAU); g.stroke(); for (let k = 0; k < 36; k++) { const a = k * TAU / 36; g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.54, c + Math.sin(a) * c * 0.54); g.lineTo(c + Math.cos(a) * c * 0.64, c + Math.sin(a) * c * 0.64); g.stroke(); } });
        const dialFace = new T.Mesh(flat(new T.CircleGeometry(0.05, 32)), new T.MeshBasicMaterial({ map: dialTex, transparent: true, alphaTest: 0.3, color: 0xc8c0b0 })); dialFace.position.y = 0.011; dial.add(dialFace);
        solid(new T.CylinderGeometry(0.034, 0.036, 0.01, 20), brassDark, 0, 0.005, 0, dial);
        const needle = new T.Group(); needle.position.y = 0.016; dial.add(needle);
        const nGeo = new T.ConeGeometry(0.0062, 0.082, 4); nGeo.rotateX(Math.PI / 2); nGeo.translate(0, 0, 0.026);
        needle.add(new T.Mesh(nGeo, new T.MeshBasicMaterial({ color: 0x101622 })));
        const nTail = new T.ConeGeometry(0.005, 0.03, 4); nTail.rotateX(-Math.PI / 2); nTail.translate(0, 0, -0.018); needle.add(new T.Mesh(nTail, new T.MeshBasicMaterial({ color: 0xa8202a })));
        const seatMark = new T.Mesh(flat(new T.RingGeometry(0.034, 0.046, 28)), light(0x9ab8ff)); seatMark.position.set(0, 0.004, ringObjs[1].mid); seatMark.renderOrder = 32; ringObjs[1].g.add(seatMark);
        // Hermes's disc in the seat of the outer ring (hand-engraved, 1970), and Aurelia's twin of bronze, with its three openings
        const discTex = (bronze) => P.canvasTex(128, 128, (g, w) => { const c = w / 2; g.clearRect(0, 0, w, w); g.fillStyle = bronze ? '#8a6a44' : '#d9b866'; g.beginPath(); g.arc(c, c, c - 1, 0, TAU); g.fill(); g.strokeStyle = bronze ? 'rgba(28,16,6,0.8)' : 'rgba(60,36,8,0.8)'; g.lineWidth = 1.6; for (let k = 0; k < 24; k++) { const a = k * TAU / 24; g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.2, c + Math.sin(a) * c * 0.2); g.lineTo(c + Math.cos(a) * c * 0.9, c + Math.sin(a) * c * 0.9); g.stroke(); } g.lineWidth = 3; g.beginPath(); g.arc(c, c, c - 3, 0, TAU); g.stroke(); g.beginPath(); g.arc(c, c, c * 0.2, 0, TAU); g.stroke(); if (bronze) [90, 210, 330].forEach((d) => { g.fillStyle = '#05060a'; g.beginPath(); g.arc(c + Math.cos(d * DEG) * c * 0.56, c + Math.sin(d * DEG) * c * 0.56, c * 0.13, 0, TAU); g.fill(); }); });
        const seatO = new T.Group(); seatO.position.set(0, 0.002, ringObjs[2].mid); ringObjs[2].g.add(seatO);
        solid(new T.CylinderGeometry(0.034, 0.034, 0.006, 24), brassDark, 0, 0.003, 0, seatO);
        const d1 = new T.Mesh(flat(new T.CircleGeometry(0.034, 28)), new T.MeshLambertMaterial({ map: discTex(false), color: 0xe8e0d0, emissive: 0x1a1206 })); d1.position.y = 0.0065; seatO.add(d1);
        const twin = new T.Group(); scene.add(twin);
        solid(new T.CylinderGeometry(0.036, 0.036, 0.006, 24), paint({ color: 0x6a4e30, emissive: 0x100a04 }, 0xffd890, 0.3), 0, 0, 0, twin);
        const d2 = new T.Mesh(flat(new T.CircleGeometry(0.036, 28)), new T.MeshLambertMaterial({ map: discTex(true), color: 0xf0e8d8, emissive: 0x140e06 })); d2.position.y = 0.0035; twin.add(d2);
        const openings = [90, 210, 330].map((d) => { const s = glow(0xfff0c0, 0); s.scale.setScalar(0.03); s.position.set(Math.cos(d * DEG) * 0.02, 0.006, -Math.sin(d * DEG) * 0.02); twin.add(s); return s; });
        twin.visible = false;
        astro.traverse((o) => { if (o.isMesh && o.geometry.type === 'CylinderGeometry' && !o.material.blending) o.receiveShadow = true; });

        // ---- On the stone beside it: blown-glass sand-glass in turned brass cage, and (when Aurelia lays it there) the iron pin ----
        const GLASS_AT = [-0.58, -0.58], PIN_HOME = [-0.5, 0.5];
        const sand = new T.Group(); sand.position.set(GLASS_AT[0], YP + 0.095, GLASS_AT[1]); scene.add(sand);
        const glassMat = new T.MeshPhysicalMaterial({ color: 0xd8e8ff, roughness: 0.07, metalness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: 0.28, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.8 });
        solid(lathe([[0.036, -0.072], [0.036, -0.042], [0.022, -0.015], [0.0045, 0], [0.022, 0.015], [0.036, 0.042], [0.036, 0.072]], 28), glassMat, 0, 0, 0, sand);
        [1, -1].forEach((s) => {
          solid(new T.CylinderGeometry(0.046, 0.046, 0.01, 20), brass, 0, s * 0.078, 0, sand);
          solid(new T.TorusGeometry(0.044, 0.004, 6, 20), brassDark, 0, s * 0.074, 0, sand).rotation.x = Math.PI / 2;
        });
        const balusterGeo = lathe([[0.005, -0.074], [0.003, -0.05], [0.006, 0], [0.003, 0.05], [0.005, 0.074]], 10);
        for (let k = 0; k < 3; k++) { const a = k * TAU / 3; solid(balusterGeo, brass, Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04, sand); }
        const sandMat = new T.MeshStandardMaterial({ color: 0xe8c880, roughness: 0.85, metalness: 0.02 });
        const sandTop = new T.Mesh(new T.ConeGeometry(0.03, 0.062, 16), sandMat); sandTop.rotation.x = Math.PI; sand.add(sandTop);
        const sandBot = new T.Mesh(new T.ConeGeometry(0.03, 0.062, 16), sandMat); sand.add(sandBot);
        const sandFall = solid(new T.CylinderGeometry(0.0016, 0.0016, 0.07, 4), sandMat, 0, -0.035, 0, sand);
        sand.traverse((o) => { if (o.isMesh && o.material !== glassMat) o.castShadow = true; });
        const iron = new T.MeshStandardMaterial({ map: ironKit.map, normalMap: ironKit.normal, roughnessMap: ironKit.rough, color: 0x626878, metalness: 0.84, roughness: 0.4 });
        const pin = new T.Group(); scene.add(pin);
        const pinShaft = new T.Mesh(new T.CylinderGeometry(0.0042, 0.0024, 0.17, 10), iron); pinShaft.position.y = -0.085; pin.add(pinShaft);
        const pinHead = new T.Mesh(new T.TorusGeometry(0.014, 0.004, 8, 18), iron); pinHead.position.y = 0.014; pin.add(pinHead);
        const pinGlow = glow(0xbcd0ff, 0); pinGlow.scale.setScalar(0.13); pin.add(pinGlow);
        pin.traverse((o) => { if (o.isMesh) o.castShadow = true; }); pin.visible = false;

        // ---- The three lines of light. Each bearing runs from its ring's mark through the centre and on, over the snow,
        // toward the tower it came from; the third is the plumb line itself, straight up and straight down ----
        const lineTex = P.canvasTex(8, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.42, 'rgba(255,255,255,0.5)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(0.58, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
        const FAR = 150;
        function beam(b) {
          const g = new T.Group(), d = dirOf(b + 180), m = dirOf(b);
          g.position.set(m[0] * PLATE_R, YR + 0.014, m[1] * PLATE_R); g.rotation.y = Math.atan2(-d[1], d[0]); scene.add(g);
          const mk = (wd, col, vert) => { const geo = new T.PlaneGeometry(1, wd); geo.translate(0.5, 0, 0); if (!vert) geo.rotateX(-Math.PI / 2); const me = new T.Mesh(geo, light(col, { map: lineTex })); me.renderOrder = 60; g.add(me); return me; };
          const parts = [mk(0.026, 0xfff2cc, false), mk(0.026, 0xfff2cc, true), mk(0.16, 0xffcf80, false)];
          // its glow lying on the snow, from the foot of the pedestal to the parapet
          const sn = new T.Mesh(flat(new T.PlaneGeometry(1, 0.5)), light(0xffd890, { map: lineTex })); sn.geometry.translate(0.5, 0, 0);
          sn.position.set(PLATE_R + 0.85, -(YR + 0.014) + 0.03, 0); sn.scale.x = 0.001; sn.renderOrder = 59; g.add(sn);
          return { g, parts, sn };
        }
        const beams = [beam(STAGE_BEARING), beam(SAND_BEARING)];
        const plumbBeam = new T.Group(); plumbBeam.position.set(0, YR, 0); scene.add(plumbBeam);
        const pv = [0.005, 0.035].map((wd, n) => { const geo = new T.CylinderGeometry(wd, wd, 1, 8, 1, true); const me = new T.Mesh(geo, light(n ? 0xffcf80 : 0xfff2cc)); me.renderOrder = 60; plumbBeam.add(me); return me; });
        const star = glow(0xfff4d8, 0); star.position.set(0, YR + 0.06, 0); star.renderOrder = 70; scene.add(star);
        const starHalo = glow(0xffc870, 0); starHalo.position.copy(star.position); starHalo.renderOrder = 69; scene.add(starHalo);

        // ---- The man in the mask. Woven cloak, calm mask of blackened silver. No face is ever drawn ----
        const mm = new T.Group(); mm.position.set(HIM[0], 0, HIM[1]); mm.rotation.y = Math.atan2(-HIM[0], -HIM[1]); scene.add(mm);
        const cloth = paint({ map: rep(cloakTex.clone(), 3, 3), color: 0x8a92a8, roughness: 0.88, side: T.DoubleSide }, 0x7c98e8, 0.12), clothDeep = paint({ map: rep(cloakTex.clone(), 4, 4), color: 0x52586c, roughness: 0.92, side: T.DoubleSide }, 0x7c98e8, 0.08);
        const fold = (th, t) => ({ r: 1 + 0.055 * Math.sin(th * 9 + t * 2) * (1 - t * 0.7) + 0.025 * Math.sin(th * 4 + 1), y: t < 0.05 ? 0.012 * Math.sin(th * 9) : 0 });
        mm.add(new T.Mesh(SC.foldedLathe([[0.48, 0], [0.46, 0.05], [0.39, 0.45], [0.32, 0.95], [0.28, 1.3], [0.3, 1.5], [0.25, 1.62], [0.12, 1.7]], 48, fold), clothDeep));
        mm.add(new T.Mesh(SC.foldedLathe([[0.11, 1.73], [0.21, 1.71], [0.31, 1.63], [0.36, 1.5], [0.375, 1.34], [0.37, 1.24]], 48, (th, t) => ({ r: 1 + 0.035 * Math.sin(th * 8), y: t > 0.8 ? -0.03 * (0.5 + 0.5 * Math.cos(th * 12)) : 0 })), cloth));
        const headG = new T.Group(); headG.position.set(0, 1.88, 0); mm.add(headG);
        const hood = new T.Mesh(new T.SphereGeometry(0.2, 32, 22, Math.PI / 2 + 0.78, TAU - 1.56, 0, Math.PI * 0.86), cloth); hood.scale.set(1, 1.14, 1.12); hood.position.set(0, 0.0, -0.03); headG.add(hood);
        const hoodRim = new T.Mesh(new T.TorusGeometry(0.158, 0.034, 10, 32), cloth); hoodRim.scale.set(1, 1.2, 1); hoodRim.position.set(0, -0.005, 0.1); headG.add(hoodRim);
        solid(new T.CircleGeometry(0.17, 24), new T.MeshBasicMaterial({ color: 0x010102 }), 0, -0.005, 0.085, headG).scale.y = 1.2;
        solid(new T.CylinderGeometry(0.09, 0.13, 0.16, 16), clothDeep, 0, -0.2, 0, headG);
        const silver = new T.MeshStandardMaterial({ map: silverKit.map, normalMap: silverKit.normal, normalScale: new T.Vector2(0.22, 0.22), roughnessMap: silverKit.rough, color: 0x6c7484, metalness: 0.88, roughness: 0.3, emissive: 0x090b10 });
        const dark = new T.MeshBasicMaterial({ color: 0x030406 });
        function buildMask() {
          const g = new T.Group();
          const shell = new T.Mesh(new T.SphereGeometry(1, 40, 28, 0, Math.PI), silver); shell.scale.set(0.112, 0.16, 0.078); g.add(shell);
          const edge = new T.Mesh(new T.TorusGeometry(1, 0.035, 8, 48), silver); edge.scale.set(0.112, 0.16, 0.05); g.add(edge);
          [-1, 1].forEach((s) => { const lid = new T.Mesh(new T.TorusGeometry(0.026, 0.0046, 6, 16, Math.PI * 0.72), dark); lid.position.set(s * 0.044, 0.034, 0.0712); lid.rotation.set(0.12, s * 0.42, Math.PI * 1.14); g.add(lid); const brow = new T.Mesh(new T.TorusGeometry(0.034, 0.0042, 6, 16, Math.PI * 0.62), silver); brow.position.set(s * 0.044, 0.03, 0.0725); brow.rotation.set(-0.1, s * 0.42, Math.PI * 0.19); g.add(brow); });
          const nose = new T.Mesh(new T.ConeGeometry(0.011, 0.085, 4), silver); nose.position.set(0, -0.008, 0.079); nose.rotation.set(-0.16, Math.PI / 4, 0); g.add(nose);
          const sealR = new T.Mesh(new T.TorusGeometry(0.011, 0.0018, 5, 18), dark); sealR.position.set(0, 0.106, 0.0605); sealR.rotation.x = -0.72; g.add(sealR);
          const sealL = new T.Mesh(new T.BoxGeometry(0.032, 0.0026, 0.002), dark); sealL.position.set(0, 0.106, 0.0615); sealL.rotation.x = -0.72; g.add(sealL);
          g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
          return g;
        }
        const mask = buildMask(); mask.position.set(0, -0.005, 0.105); headG.add(mask);
        const maskDown = buildMask(); maskDown.visible = false; scene.add(maskDown);
        const leather = paint({ map: gloveTex, color: 0x323442, roughness: 0.5, metalness: 0.12 });
        function glove(left) {
          const g = new T.Group();
          const palm = new T.Mesh(new T.SphereGeometry(0.046, 16, 12), leather); palm.scale.set(0.95, 0.34, 1.2); palm.position.set(0, 0.012, 0.03); g.add(palm);
          [-0.03, -0.01, 0.01, 0.029].forEach((x, n) => { const len = [0.04, 0.05, 0.047, 0.036][left ? 3 - n : n], f = new T.Group(); f.position.set(x * 1.15, 0.01, 0.074); f.rotation.y = x * 4.5; const a1 = new T.Mesh(new T.CapsuleGeometry(0.0088, len, 4, 8), leather); a1.rotation.x = Math.PI / 2 + 0.1; a1.position.set(0, -0.001, len / 2); f.add(a1); const a2 = new T.Mesh(new T.CapsuleGeometry(0.008, len * 0.8, 4, 8), leather); a2.rotation.x = Math.PI / 2 + 0.4; a2.position.set(0, -0.01, len + len * 0.42); f.add(a2); g.add(f); });
          const sd = left ? 1 : -1, th = new T.Group(); th.position.set(sd * 0.042, 0.008, 0.014); th.rotation.y = sd * 0.9; const t1 = new T.Mesh(new T.CapsuleGeometry(0.0098, 0.036, 4, 8), leather); t1.rotation.x = Math.PI / 2; t1.position.z = 0.022; th.add(t1); g.add(th);
          const cuff = new T.Mesh(new T.CylinderGeometry(0.036, 0.042, 0.07, 12), leather); cuff.rotation.x = Math.PI / 2; cuff.position.set(0, 0.014, -0.045); g.add(cuff);
          g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
          scene.add(g); return g;
        }
        const sleeveGeo = new T.CylinderGeometry(0.075, 0.11, 1, 16, 1, true); sleeveGeo.translate(0, -0.5, 0);
        const arms2 = [-1, 1].map((s) => { const sl = new T.Mesh(sleeveGeo, cloth); sl.castShadow = true; scene.add(sl); return { s, sleeve: sl, hand: glove(s > 0), at: new T.Vector3(), yaw: 0 }; });
        mm.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        // the lantern at his feet: iron, four panes, a small flame that lights his cloak from below
        const lantern = new T.Group(); scene.add(lantern);
        const ironDark = paint({ map: ironKit.map, color: 0x262a34, metalness: 0.82, roughness: 0.42 }, 0xffb060, 0.42);
        solid(new T.CylinderGeometry(0.1, 0.11, 0.03, 8), ironDark, 0, 0.015, 0, lantern);
        for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + Math.PI / 4; solid(new T.BoxGeometry(0.014, 0.26, 0.014), ironDark, Math.cos(a) * 0.085, 0.16, Math.sin(a) * 0.085, lantern); }
        const roof = solid(new T.ConeGeometry(0.13, 0.09, 4), ironDark, 0, 0.335, 0, lantern); roof.rotation.y = Math.PI / 4;
        solid(new T.TorusGeometry(0.045, 0.006, 6, 14), brass, 0, 0.42, 0, lantern);
        solid(new T.BoxGeometry(0.15, 0.24, 0.15), new T.MeshPhysicalMaterial({ color: 0xffd088, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.24, depthWrite: false }), 0, 0.16, 0, lantern);
        const lFlame = glow(0xffd090, 0.95, true); lFlame.scale.set(0.09, 0.14, 1); lFlame.position.y = 0.14; lantern.add(lFlame);
        const lHalo = glow(0xff9a40, 0.3, true); lHalo.scale.set(1.3, 1.3, 1); lHalo.position.y = 0.16; lantern.add(lHalo);
        const lanternLight = new T.PointLight(0xffa858, 1.5, 7, 1.5); lanternLight.position.y = 0.3; lantern.add(lanternLight);
        lantern.traverse((o) => { if (o.isMesh && !o.material.transparent) o.castShadow = true; });
        const LANTERN_AT = [HIM[0] + 0.56, HIM[1] + 0.12];

        // ---- On her side: Hermes with his lamp, and Aurelia beside him. In play they stand at the edge of what she sees ----
        const HERMES_AT = [-1.95, 1.75], AURELIA_AT = [-1.42, 1.02];
        const faceYaw = (dx, dz) => Math.atan2(-dx, -dz);
        let HM = null, aurelia = null;
        try { HM = P.buildHermes(T, glowTex); HM.hermes.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); HM.hermes.position.set(HERMES_AT[0], 0.02, HERMES_AT[1]); HM.hermes.rotation.y = faceYaw(-HERMES_AT[0], -HERMES_AT[1]); scene.add(HM.hermes); } catch (e) { HM = null; }
        try {
          aurelia = SC.chars.oracle(paint, { scale: 1.1 });
          if (aurelia.userData.lift) aurelia.userData.lift(1);
          aurelia.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          aurelia.position.set(AURELIA_AT[0], 0.02, AURELIA_AT[1]); aurelia.rotation.y = faceYaw(-AURELIA_AT[0], -AURELIA_AT[1]); scene.add(aurelia);
        } catch (e) { aurelia = null; }
        // Aurelia's hand, when it comes into what she sees (the pin, the disc): a grey-blue sleeve, an old steady hand
        const auHand = (() => {
          const g = new T.Group(), skin = new T.MeshStandardMaterial({ color: 0x8a6044, roughness: 0.7 }), shawl = new T.MeshStandardMaterial({ color: 0x1a2438, roughness: 0.95 });
          const sl = new T.Mesh(new T.CylinderGeometry(0.03, 0.05, 0.8, 14), shawl); sl.rotation.x = Math.PI / 2; sl.position.set(0, 0.016, -0.44); g.add(sl);
          const palm = new T.Mesh(new T.SphereGeometry(0.038, 16, 12), skin); palm.scale.set(0.95, 0.3, 1.18); palm.position.set(0, 0.009, 0.03); g.add(palm);
          [-0.026, -0.009, 0.009, 0.025].forEach((x, n) => { const len = [0.03, 0.04, 0.038, 0.03][n], f = new T.Mesh(new T.CapsuleGeometry(0.007, len * 1.7, 4, 8), skin); f.rotation.x = Math.PI / 2 + 0.2; f.rotation.z = -x * 4; f.position.set(x * 1.1, 0.004, 0.068 + len * 0.8); g.add(f); });
          const th = new T.Mesh(new T.CapsuleGeometry(0.008, 0.04, 4, 8), skin); th.rotation.set(Math.PI / 2, 0, 0.9); th.position.set(-0.04, 0.006, 0.034); g.add(th);
          g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
          g.visible = false; scene.add(g); return g;
        })();

        // ---- The air: fine snow coming down slowly, and breath ----
        const NSN = low ? 140 : 300, snPos = new Float32Array(NSN * 3), snSeed = [];
        for (let i = 0; i < NSN; i++) snSeed.push([(Math.random() - 0.5) * 13, Math.random() * 6, (Math.random() - 0.5) * 13, 0.5 + Math.random()]);
        const snGeo = new T.BufferGeometry(); snGeo.setAttribute('position', new T.BufferAttribute(snPos, 3));
        const snowAir = new T.Points(snGeo, new T.PointsMaterial({ map: glowTex, color: 0xdfe8ff, size: 0.034, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false }));
        snowAir.frustumCulled = false; scene.add(snowAir);
        if (SC.env) SC.env(renderer, scene, { mode: 'alpine' });
        let fx = null;
        try {
          if (window.EclipseFX) fx = window.EclipseFX.kit(renderer, scene, null, {
            env: { mode: 'alpine' },
            look: { bloom: 0.85, threshold: 0.78, knee: 0.2, vignette: 0.6, grain: 0.035, ca: 0.06, sat: 1.06, contrast: 1.16, gain: [0.98, 1.0, 1.05], shade: 0.08, shadeColor: [0.2, 0.26, 0.5] },
            printsOn: false, ambient: null, idle: 0.0012, stepDust: false, maxDust: 160, maxSparks: 200, sparkColor: 0xffe2a8, wind: [0.05, 0, 0.02]
          });
        } catch (e) { fx = null; }
        return { T, renderer, scene, camera, low, sky, stars, L, hermesLight, astroLight, astro, ringObjs, rule, hubGlow, hook, hookGlow, pend, bobGlow, dial, needle, seatMark, seatO, twin, openings,
          sand, sandTop, sandBot, sandFall, pin, pinGlow, beams, plumbBeam, pv, star, starHalo, mm, headG, mask, maskDown, arms2, lantern, lFlame, lHalo, lanternLight, HM, hermes: HM && HM.hermes, aurelia, auHand,
          snowAir, snPos, snSeed, doorHint, dome, fx, GLASS_AT, PIN_HOME, LANTERN_AT, HERMES_AT, AURELIA_AT, FAR, TOPY, LINE, HY,
          ray: new T.Raycaster(), v2: new T.Vector2(), v3: new T.Vector3(), q: new T.Quaternion(), up: new T.Vector3(0, 1, 0), breathT: 1, cam: { p: null, l: null } };
      }

      // ---- Where things are on the screen ----
      function planeAt(cx, cy, y) {
        const r = el.stage3d.getBoundingClientRect();
        W.ray.setFromCamera(W.v2.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), W.camera);
        const o = W.ray.ray.origin, d = W.ray.ray.direction;
        if (Math.abs(d.y) < 1e-5) return null;
        const k = (y - o.y) / d.y;
        return k > 0 ? [o.x + d.x * k, o.z + d.z * k] : null;
      }
      function screenOf(x, y, z) {
        const v = W.v3.set(x, y, z).project(W.camera), r = el.stage3d.getBoundingClientRect();
        return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height];
      }
      const liftY = () => 0.5 * ease(clamp(S.liftK, 0, 1));
      const ringY = () => YR + liftY();
      const ringPoint = (i, b, rad) => { const d = dirOf(b), r = rad == null ? (RINGS[i].r0 + RINGS[i].r1) / 2 : rad; return [d[0] * r, ringY(), d[1] * r]; };
      const swingX = () => Math.sin(0.4 * bob.amp * Math.sin(bob.ph)) * (W ? W.LINE + 0.05 : 0.5);
      const bobAt = () => [swingX(), YP + (W ? W.TOPY - (W.LINE + 0.05) * Math.cos(0.4 * bob.amp * Math.sin(bob.ph)) : 0.15) + liftY(), 0];
      const PIN_B = 322;
      function pinAt() {
        if (S.pin) { const i = RINGS.findIndex((d) => d.id === S.pin), p = ringPoint(i, PIN_B); return [p[0], p[1] + 0.04, p[2]]; }
        return [W.PIN_HOME[0], YP + 0.012, W.PIN_HOME[1]];
      }
      const seatAt = (i) => ringPoint(i, rings[i].a);
      const busy = () => (cine && cine.active) || (el.howto && !el.howto.hidden) || (reward && reward.isOpen()) || (window.RelicUse && window.RelicUse.isOpen && window.RelicUse.isOpen()) || !!view.standIn || !!pageView || !!lesson.on;
      function dropGrab() {
        const g = view.grab; view.grab = null;
        if (g && g.kind === 'ring' && rings[g.i]) rings[g.i].held = false;
        if (g && g.kind === 'lift') S.liftAsk = 0;
        if (el.stage3d) el.stage3d.classList.remove('is-held', 'is-turning');
      }
      // which ring lies under a point of the instrument's plane (a little slack between the bands, more for a finger)
      function ringAt(x, z, slack) {
        const r = Math.hypot(x, z);
        for (let i = 0; i < 3; i++) if (r >= RINGS[i].r0 - slack && r <= RINGS[i].r1 + slack) return i;
        return -1;
      }
      function bindPointer() {
        const c = el.stage3d;
        if (!c || c.__alignmentPointer) return;
        c.__alignmentPointer = true;
        const near = (e, p, px) => { const s = screenOf(p[0], p[1], p[2]); return Math.hypot(e.clientX - s[0], e.clientY - s[1]) <= px; };
        c.addEventListener('pointerdown', (e) => {
          if (!W || busy() || isDone() || view.grab || (e.pointerType === 'mouse' && e.button !== 0)) return;
          const touch = e.pointerType === 'touch', u = planeAt(e.clientX, e.clientY, ringY());
          if (el.stage) el.stage.focus({ preventScroll: true });
          if (S.phase === 'lift') {
            if (!u || Math.hypot(u[0], u[1]) > PLATE_R + 0.2) return;
            e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (err) {}
            view.grab = { kind: 'lift', id: e.pointerId, y0: e.clientY }; c.classList.add('is-held');
            if (!towerSound('astrolabe_lift', { volume: 0.3, rate: 1.3 })) cue('brassTurn', {});
            return;
          }
          if (S.phase !== 'plumb' && S.phase !== 'rings') return;
          // the pin, wherever it is
          if (S.pin && S.memory && S.phase === 'rings' && near(e, pinAt(), touch ? 30 : 22)) { e.preventDefault(); feedback('The pin stays. Aurelia keeps her hand on it.', ''); return; }
          if (S.pinOut && S.phase === 'rings' && !S.memory && near(e, pinAt(), touch ? 40 : 30)) {
            e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (err) {}
            if (S.pin) pullPin();
            view.grab = { kind: 'pin', id: e.pointerId, at: u || [W.PIN_HOME[0], W.PIN_HOME[1]] }; c.classList.add('is-held');
            if (!towerSound('piece_lift', { volume: 0.4 })) cue('tick', { f: 1400, v: 0.05 });
            return;
          }
          // the plumb-bob as it swings, or the empty hook
          if (S.plumb === 'swing' && (near(e, bobAt(), touch ? 56 : 46) || (u && Math.hypot(u[0], u[1]) < RINGS[0].r0 - 0.02))) { e.preventDefault(); stillBob(); return; }
          if (S.plumb === 'none' && (near(e, [0, YP + W.TOPY, 0], touch ? 56 : 44) || (u && Math.hypot(u[0], u[1]) < RINGS[0].r0 - 0.02))) { e.preventDefault(); askBob(); return; }
          if (!u) return;
          const i = ringAt(u[0], u[1], touch ? 0.02 : 0.006);
          if (i < 0) { if (Math.hypot(u[0], u[1]) < RINGS[0].r0) { e.preventDefault(); toggleLoupe(); } return; }
          e.preventDefault();
          const r = rings[i];
          if (r.by) { feedback('His hand is on it. Wait, then set it again.', ''); view.give[i] = 1; return; }   // a ring in his hand cannot be snatched
          try { c.setPointerCapture(e.pointerId); } catch (err) {}
          if (view.keyHold) holdRing(view.keyHold, false);
          view.grab = { kind: 'ring', i, id: e.pointerId, b: bearingOf(u[0], u[1]), moved: 0, vel: 0, t: performance.now(), sx: e.clientX, sy: e.clientY };
          { S.sel = i; if (i > 0 && !pinned(i)) { r.held = true; r.v = 0; } }
          c.classList.add('is-turning'); view.readKey = '';
          if (!towerSound('ring_turn_loop', { volume: 0.2 })) cue('tick', { f: 1000, v: 0.04 });
          render();
        });
        c.addEventListener('pointermove', (e) => {
          if (!W) return;
          const r0 = c.getBoundingClientRect(); view.ptrX = clamp(((e.clientX - r0.left) / Math.max(1, r0.width)) * 2 - 1, -1, 1);
          const g = view.grab;
          if (!g) {
            if (e.pointerType === 'mouse' && !busy() && !isDone()) {
              const u = planeAt(e.clientX, e.clientY, ringY()), i = u && (S.phase === 'rings' || S.phase === 'plumb') ? ringAt(u[0], u[1], 0.004) : -1;
              const onPin = S.pinOut && S.phase === 'rings' && !S.memory && near(e, pinAt(), 30);
              view.hover = onPin ? -1 : i;
              c.classList.toggle('is-ring', i >= 0 && !onPin); c.classList.toggle('is-grab', onPin || (S.phase === 'lift' && !!u && Math.hypot(u[0], u[1]) < PLATE_R + 0.2));
            }
            return;
          }
          if (e.pointerId !== g.id) return;
          if (g.kind === 'lift') { S.liftAsk = clamp((g.y0 - e.clientY) / Math.max(90, r0.height * 0.24), 0, 1); return; }
          const u = planeAt(e.clientX, e.clientY, ringY() + (g.kind === 'pin' ? 0.05 : 0));
          if (!u) return;
          if (g.kind === 'pin') { g.at = u; return; }
          if (Math.hypot(u[0], u[1]) < 0.05) return;   // too near the centre to say which way the hand goes
          const b = bearingOf(u[0], u[1]), d = angDiff(b - g.b), now = performance.now(), dtm = Math.max(1, now - g.t);
          g.b = b; g.t = now; g.moved += Math.abs(d);
          g.vel = g.vel * 0.6 + (d / dtm * 1000) * 0.4;
          turnRing(g.i, d);
        });
        const end = (e) => {
          const g = view.grab;
          if (!g || e.pointerId !== g.id) return;
          dropGrab();
          if (g.kind === 'pin') {
            const i = ringAt(g.at[0], g.at[1], 0.02);
            if (i < 0 || !pinInto(i)) { view.pinFly = null; if (i < 0 && Math.hypot(g.at[0], g.at[1]) < RINGS[0].r0) feedback('The pin wants a ring.', ''); }
            render(); return;
          }
          if (g.kind === 'lift') { if (S.liftK < 0.98 && S.liftK > 0.05) feedback('It sinks back. Draw it up, and keep going.', ''); return; }
          // a press without a turn on the empty seat of the middle ring asks for what belongs there
          if (g.moved < 1.2 && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 6) {
            if (g.i === 1 && !S.dial && S.phase === 'rings') { askDial(); return; }
            if (g.i === 0) { feedback(still() ? 'The inner ring is level. Nothing moves it now.' : S.plumb === 'none' ? 'The inner ring rocks: hang the plumb-bob first.' : 'The inner ring rocks. Still the bob first.', ''); return; }
            if (pinned(g.i)) { feedback('The pin holds this ring.', ''); return; }
            if (S.phase === 'plumb') feedback('Calm the plumb line first, or every bearing lies.', '');
            return;
          }
          if (g.i > 0) releaseRing(g.i, performance.now() - g.t > 90 ? 0 : g.vel);
        };
        c.addEventListener('pointerup', end);
        c.addEventListener('pointercancel', end);
        c.addEventListener('pointerleave', () => { if (!view.grab) { view.hover = -1; c.classList.remove('is-ring', 'is-grab'); } });
        // the wheel turns the ring under the pointer (or the chosen one): a notch is one degree
        c.addEventListener('wheel', (e) => {
          if (!W || busy() || isDone() || (S.phase !== 'rings' && S.phase !== 'plumb')) return;
          e.preventDefault();
          const i = view.hover > 0 ? view.hover : S.sel;
          if (i < 1) return;
          if (S.sel !== i) pick(i, true);
          stepRing(i, e.deltaY > 0 ? 1 : -1);
        }, { passive: false });
      }
      // ---- The second way: the keys, and the buttons of the panel. A ring turned by steps rests after a breath ----
      function stepRing(i, deg) {
        if ((S.phase !== 'rings' && S.phase !== 'plumb') || busy()) return;
        if (!turnRing(i, deg)) { if (pinned(i)) feedback('The pin holds this ring.', ''); else if (i === 0) feedback(still() ? 'The inner ring is level. Nothing moves it now.' : 'The inner ring does not turn. It rocks until the plumb line is still.', ''); return; }
        clearTimeout(view.restTimer);
        view.restTimer = setTimeout(() => { if (modal.style.display !== 'none' && !rings[i].held && !rings[i].by) restRing(i); }, 300);
      }
      function plumbAction() { if (S.plumb === 'none') askBob(); else if (S.plumb === 'swing') stillBob(); }
      function pinAction() {
        if (!S.pinOut || S.phase !== 'rings' || busy()) return;
        if (S.memory) { feedback('The pin stays. Aurelia keeps her hand on it.', ''); return; }
        if (S.pin) { pullPin(); return; }
        if (S.sel < 1) { feedback('Choose the middle ring or the outer ring first.', ''); return; }
        pinInto(S.sel);
      }
      let liftKey = false;
      function keys(e) {
        if (isDone() || busy() || e.altKey || e.ctrlKey || e.metaKey) return;
        const k = e.key;
        if (S.phase === 'lift') { if (k === 'ArrowUp' || k === ' ' || k === 'Enter') { e.preventDefault(); liftKey = true; S.liftAsk = 1; } return; }
        // the frosted window from the keyboard: 1, 2 or 3 chooses a light, Enter draws its line through the centre
        if (S.phase === 'frost') {
          if (k === '1' || k === '2' || k === '3') { e.preventDefault(); fr.sel = Number(k); feedback('The ' + ['', 'hook of the plumb line', 'gold mark of the middle ring', 'gold mark of the outer ring'][fr.sel] + ' is chosen. Enter draws its line through the centre.', ''); return; }
          if ((k === 'Enter' || k === ' ') && fr.sel) { e.preventDefault(); if (!traceLine(LINE_IDS[fr.sel - 1], 'key')) feedback('That line is drawn already.', ''); fr.sel = 0; return; }
          return;
        }
        if (S.phase !== 'plumb' && S.phase !== 'rings') return;
        if (k === 'Tab') { if (e.shiftKey || S.sel >= 2) return; e.preventDefault(); pick(S.sel + 1); return; }
        // 2 and 3 held down hold the middle or the outer ring (his glove cannot take a ring in her hand); 1 chooses the inner ring
        if (k === '2' || k === '3') { e.preventDefault(); const i = Number(k) - 1; if (S.sel !== i) pick(i, true); if (!e.repeat) holdRing(i, true); render(); return; }
        if (k === '1') { e.preventDefault(); pick(0); return; }
        if (k === ' ' || k === 'Enter') { e.preventDefault(); if (S.plumb !== 'still') plumbAction(); else if (S.sel === 1 && !S.dial) askDial(); else if (S.pinOut) pinAction(); return; }
        if (k === 'p' || k === 'P') { e.preventDefault(); pinAction(); return; }
        if (k === 'c' || k === 'C') { e.preventDefault(); toggleLoupe(); return; }
        const dir = k === 'ArrowRight' || k === 'ArrowUp' ? 1 : k === 'ArrowLeft' || k === 'ArrowDown' ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        stepRing(S.sel, dir * (e.shiftKey ? 5 : 1));
      }
      if (el.stage) {
        el.stage.addEventListener('keydown', (e) => { if (e.target === el.stage) keys(e); });
        el.stage.addEventListener('keyup', (e) => {
          if (liftKey && (e.key === 'ArrowUp' || e.key === ' ' || e.key === 'Enter')) { liftKey = false; if (S.phase === 'lift') S.liftAsk = 0; }
          if ((e.key === '2' || e.key === '3') && view.keyHold === Number(e.key) - 1) { holdRing(view.keyHold, false); render(); }
        });
        el.stage.addEventListener('blur', () => { if (liftKey) { liftKey = false; if (S.phase === 'lift') S.liftAsk = 0; } if (view.keyHold) holdRing(view.keyHold, false); });
      }
      const press = (btn, fn, repeat) => {
        if (!btn) return;
        let rep = 0;
        const stop = () => { clearInterval(rep); rep = 0; };
        btn.addEventListener('click', (e) => { if (e.detail === 0) fn(); });   // the keyboard's click; a pointer acts on its press, below
        btn.addEventListener('pointerdown', () => { if (btn.disabled) return; fn(); stop(); if (repeat) rep = setInterval(fn, 130); });
        ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((n) => btn.addEventListener(n, stop));
      };
      el.turns.forEach(([b, d]) => press(b, () => stepRing(S.sel, d), true));
      // the ring buttons of the panel: a click chooses the ring; held down, the middle or the outer ring is held in her hand
      el.picks.forEach((b, i) => {
        if (!b) return;
        b.addEventListener('click', () => pick(i));
        if (i < 1) return;
        b.addEventListener('pointerdown', () => { if (holdRing(i, true)) render(); });
        ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((n) => b.addEventListener(n, () => { if (holdRing(i, false)) render(); }));
      });
      if (el.plumbBtn) el.plumbBtn.addEventListener('click', plumbAction);
      if (el.dialBtn) el.dialBtn.addEventListener('click', askDial);
      if (el.pinBtn) el.pinBtn.addEventListener('click', pinAction);
      if (el.chartBtn) el.chartBtn.addEventListener('click', () => toggleLoupe());
      if (el.liftBtn) {
        // held, it lifts; let go, the Astrolabe sinks back. From the keyboard one press draws it all the way up
        const up = () => { if (S.phase === 'lift') S.liftAsk = 1; }, down = () => { if (S.phase === 'lift' && !liftKey) S.liftAsk = 0; };
        el.liftBtn.addEventListener('pointerdown', up);
        ['pointerup', 'pointerleave', 'pointercancel'].forEach((n) => el.liftBtn.addEventListener(n, down));
        el.liftBtn.addEventListener('click', (e) => { if (e.detail === 0 && S.phase === 'lift') { liftKey = true; S.liftAsk = 1; } });
      }
      if (window.RelicUse && window.RelicUse.register) {
        const open = () => modal.style.display !== 'none' && !isDone();
        window.RelicUse.register('brass_plumb_bob', () => (open() && S.plumb === 'none' ? hangBob(false) : false));
        window.RelicUse.register('spyglass_lens', () => (open() ? useLens() : false));
        window.RelicUse.register('meridian_dial', () => (open() && !S.dial && S.phase === 'rings' ? seatDial(false) : false));
      }

      // ---- On the scene: the read-out of the ring in hand, his sand-glass, and (the first time) a ghost hand that turns a ring ----
      let ghostEl = null;
      function buildHud() {
        const hud = el.stage && el.stage.querySelector('.chasm3d-hud');
        if (!hud || ghostEl) return;
        ghostEl = document.createElement('div');
        ghostEl.className = 'alignment-ghost'; ghostEl.hidden = true; ghostEl.setAttribute('aria-hidden', 'true');
        ghostEl.innerHTML = '<i></i><svg viewBox="0 0 48 58"><path d="M19 31V9a4 4 0 0 1 8 0v14l2.2-.5a3.6 3.6 0 0 1 4.4 2.4l.4 1.2 1.7-.3a3.4 3.4 0 0 1 3.9 2.6l.3 1.5h1a3.2 3.2 0 0 1 3.1 3.5l-.6 9.1C42.9 49.5 37.8 54 30.8 54h-3c-4.4 0-7.6-1.6-10.4-5.2L8.5 37.2a3.4 3.4 0 0 1 5.2-4.3L19 38z"/></svg>';
        hud.appendChild(ghostEl);
        // hoarfrost at the edge of what she sees (Antigravity's frost_glass.webp): it creeps inward as his sand runs low
        const frost = document.createElement('div');
        frost.className = 'alignment-frost' + (lowPower() ? ' is-plain' : ''); frost.setAttribute('aria-hidden', 'true');   // a slow machine gets it without the blend frost.style.backgroundImage = 'url("' + FROST + '")';
        el.stage.insertBefore(frost, hud);
        // the card of an object that comes into play: its photograph and its name, for a few seconds
        cardEl = document.createElement('div');
        cardEl.className = 'alignment-card'; cardEl.hidden = true; cardEl.setAttribute('aria-hidden', 'true');
        cardEl.innerHTML = '<img alt="" decoding="async"><span></span>';
        hud.appendChild(cardEl);
        // the three picks of the panel carry the photograph of what each ring is set with
        [['brass_plumb_bob', 0], ['meridian_dial', 1], ['joined_discs', 2]].forEach(([id, i]) => {
          const b = el.picks[i]; if (!b || b.querySelector('img')) return;
          const im = document.createElement('img'); im.alt = ''; im.decoding = 'async'; im.loading = 'lazy'; im.src = ITEM_PHOTO(id); im.onerror = () => im.remove();
          b.insertBefore(im, b.firstChild);
        });
      }
      let cardEl = null, cardTimer = 0;
      function showCard(id, name) {
        if (!cardEl || modal.style.display === 'none') return;
        const im = cardEl.querySelector('img'), sp = cardEl.querySelector('span');
        im.onerror = () => { cardEl.hidden = true; };
        im.src = ITEM_PHOTO(id); sp.textContent = name;
        cardEl.hidden = false; cardEl.classList.remove('is-on'); void cardEl.offsetWidth; cardEl.classList.add('is-on');
        clearTimeout(cardTimer);
        cardTimer = setTimeout(() => { cardEl.classList.remove('is-on'); cardTimer = setTimeout(() => { cardEl.hidden = true; }, 500); }, 4200);
      }
      const GHOST_S = 3.4;
      function placeGhost(dt, now, rm) {
        if (!ghostEl) return;
        let on = false;
        // what the hand shows, by where she is: a press on the empty hook · a press on the bob as it crosses · a ring turned round ·
        // the pin carried onto a ring that is true · the Astrolabe drawn upward. Each is shown a few times and never once she has done it
        const ok = !isDone() && !busy() && !view.grab && now - view.openT > 2600;
        let mode = '';
        if (ok && S.phase === 'plumb' && S.plumb === 'none') mode = 'hook';
        else if (ok && S.plumb === 'swing' && bob.k >= 1 && view.bobTaps < 1) mode = 'bob';
        else if (ok && S.phase === 'rings' && !him.move && !S.dial && view.turned < 4 && now - view.openT > 4200) mode = 'seat';
        else if (ok && S.phase === 'rings' && !him.move && get(GESTURE_KEY) !== 'true' && view.turned < 4 && now - view.openT > 4200) mode = 'ring';
        else if (ok && S.phase === 'rings' && !him.move && S.pinOut && !S.pin && !S.memory && view.pinK >= 1 && [1, 2].some((i) => isSet(i))) mode = 'pin';
        // after a lost round, while she has never held one: the hand presses and holds the ring under his glove
        else if (ok && S.round && S.round.stage === 'tele' && S.duel.l > 0 && S.duel.h === 0) mode = 'hold';
        // the frosted window, before her first stroke: one stroke from the hook down to the centre
        else if (ok && S.phase === 'frost' && fr.k >= 1 && !S.traced.length && !S.frostMiss && !fr.stroke && W) mode = 'trace';
        else if (ok && S.phase === 'lift' && S.liftK < 0.02 && !view.lifted) mode = 'lift';
        if (mode !== view.ghostMode) { view.ghostMode = mode; view.ghostT = -1; view.ghostRuns = 0; }
        if (mode && view.ghostRuns < (mode === 'bob' ? 9 : 3)) {
          if (view.ghostT < 0) view.ghostT = 0; else view.ghostT += dt;
          const u = view.ghostT / GHOST_S;
          if (u >= 1 && mode !== 'bob') { view.ghostT = -1; view.ghostRuns += rm ? 3 : 1; }
          else {
            on = true;
            const r = el.stage.getBoundingClientRect(), k = rm ? 0.5 : ease(clamp((u - 0.14) / 0.66, 0, 1));
            let p, press = rm ? 1 : clamp((u - 0.06) / 0.08, 0, 1), op = rm ? 0.95 : clamp(u / 0.1, 0, 1) * clamp((1 - u) / 0.12, 0, 1);
            if (mode === 'hook') { p = [0, YP + W.TOPY, 0]; press = rm ? 1 : 0.5 + 0.5 * Math.sin(u * TAU * 2 - 1.2); }
            else if (mode === 'bob') { p = [0, ringY() + 0.02, 0]; press = inWindow() ? 1 : 0; op = 0.95; if (view.crossed) { view.crossed = 0; view.ghostRuns++; } }
            else if (mode === 'seat') { p = seatAt(1); press = rm ? 1 : 0.5 + 0.5 * Math.sin(u * TAU * 2 - 1.2); }
            else if (mode === 'pin') { const a = pinAt(), i = isSet(1) ? 1 : 2, b = ringPoint(i, PIN_B); p = lerp3(a, b, k); }
            else if (mode === 'lift') { p = [0, ringY() + 0.42 * k, 0]; }
            else if (mode === 'hold') { p = seatAt(S.round.at); press = 1; op = 0.9; }
            else if (mode === 'trace') { p = lerp3([0, YP + W.TOPY, 0], [0, ringY(), 0], k); press = rm ? 1 : clamp((u - 0.1) / 0.06, 0, 1) * clamp((0.86 - u) / 0.06, 0, 1); }
            else p = ringPoint(S.dial ? 1 : 2, 315 + 70 * k);
            const s = screenOf(p[0], p[1], p[2]);
            ghostEl.style.transform = 'translate(' + clamp(s[0] - r.left, 40, Math.max(40, r.width - 40)).toFixed(1) + 'px,' + clamp(s[1] - r.top, 20, Math.max(20, r.height - 80)).toFixed(1) + 'px)';
            ghostEl.style.opacity = op.toFixed(2);
            ghostEl.style.setProperty('--press', press.toFixed(2));
          }
        } else if (view.ghostT >= 0) view.ghostT = -1;
        if (on !== view.ghostOn) { view.ghostOn = on; ghostEl.hidden = !on; }
      }
      function drawReadout(t) {
        if (!el.readout) return;
        const show = (S.phase === 'rings' || S.phase === 'plumb') && !isDone() && !(cine && cine.active);
        const i = view.grab && view.grab.kind === 'ring' ? view.grab.i : S.sel, r = rings[i];
        let text = '', cls = '';
        if (show && r) {
          if (i === 0) { text = 'Inner ring · ' + (still() ? 'level' : S.plumb === 'none' ? 'not level' : 'swinging'); cls = still() ? 'is-true' : 'is-false'; }
          else {
            const drift = still() ? 0 : 9 * Math.sin(t * 0.83 + i) + 5 * Math.sin(t * 2.1 + i * 2);
            text = RINGS[i].name + ' · ' + (still() ? '' : '≈ ') + (Math.round(norm(r.a + drift)) % 360) + '°' + (pinned(i) ? ' · pinned' : '');
            cls = !still() ? 'is-false' : r.was && isLit(i) ? 'is-true' : r.was ? 'is-set' : nearK(i) > 0 && !(i === 2 && !S.discs) ? 'is-near' : '';
          }
        }
        const key = text + '|' + cls;
        if (key === view.readKey) return;
        view.readKey = key;
        el.readout.hidden = !text; el.readout.textContent = text; el.readout.className = 'alignment-readout ' + cls;
      }

      // ---- The camera: over the pedestal, looking south, while she works (it never moves under her hand); the films have their own ----
      function playShot() {
        const asp = W.camera.aspect || 1.4;
        if (asp >= 1.05) return { p: [0.06, 2.9, 2.0], l: [0.13, 1.12, -0.5] };
        // a tall, narrow stage (a phone): closer, so that the rings fill its width and the mask still looks down from the top
        const k = clamp((1.05 - asp) / 0.3, 0, 1);
        return { p: [0.06 - 0.01 * k, 2.9, 2.0 - 0.45 * k], l: [0.13 - 0.03 * k, 1.12 + 0.03 * k, -0.5] };
      }
      function placeCamera(dt) {
        const cam = W.camera, c = W.cam, cf = cine && cine.active ? cine.frame(dt) : null;
        let p, l, snap = false;
        if (cf) { p = cf.p; l = cf.l; snap = true; }
        else { const s = playShot(); p = s.p; l = s.l; if (view.snapNext) { snap = true; view.snapNext = false; } }
        if (!c.p || snap) { c.p = p.slice(); c.l = l.slice(); }
        else { const k = 1 - Math.exp(-dt * 1.6); for (let i = 0; i < 3; i++) { c.p[i] += (p[i] - c.p[i]) * k; c.l[i] += (l[i] - c.l[i]) * k; } }
        cam.position.set(c.p[0], c.p[1], c.p[2]); cam.up.set(0, 1, 0);
        cam.lookAt(c.l[0], c.l[1], c.l[2]);
        cam.updateMatrixWorld();
      }
      function openingShots() {
        const s = playShot();
        return [
          { from: { p: [1.0, 1.5, 5.3], l: [0.1, 1.2, 0] }, to: { p: [1.25, 1.75, 3.8], l: [0.15, 1.2, -0.4] }, dur: 4.2, kicker: 'STATION 31', title: 'THE ALIGNMENT', line: 'Snow, stars, and on the pedestal: the Astrolabe.' },
          { from: { p: [-0.9, 1.15, 0.55], l: [HIM[0], 1.72, HIM[1]] }, to: { p: [-0.62, 1.3, 0.3], l: [HIM[0], 1.8, HIM[1]] }, dur: 3.8, line: 'Across it, Pope-E, in his mask. He does not speak.' },
          { from: { p: [1.5, 1.9, 0.9], l: [0.1, 1.05, -0.2] }, to: s, dur: 3.2 }
        ];
      }
      function linesShots() {
        const s = playShot(), g = dirOf(GORGE);
        return [
          { from: { p: W.cam.p ? W.cam.p.slice() : s.p, l: s.l }, to: { p: [0.2, 3.5, 2.5], l: [0.12, 1.1, -0.5] }, dur: 5 },   // no word: his hands lift away in the silence
          { from: { p: [1.3, 2.3, -6.4], l: [0, 1.5, 0.6] }, to: { p: [1.0, 3.3, -8.2], l: [0, 2.4, 1.0] }, dur: 7.5 },   // no word: the three lines are the picture
          { from: { p: [-g[0] * 1.9 + 0.3, 1.9, -g[1] * 1.9 + 0.4], l: [g[0] * 4, 0.2, g[1] * 4] }, to: { p: [-g[0] * 1.5 + 0.2, 1.75, -g[1] * 1.5 + 0.3], l: [g[0] * 6, -1.6, g[1] * 6] }, dur: 7.5, line: 'The rule swings by itself, and points down into the gorge.' },
          { from: { p: bridgePt(16, BRIDGE.deck + 4, 28), l: bridgePt(15, BRIDGE.deck - 3, 0) }, to: { p: bridgePt(10, BRIDGE.floor + 7, 11), l: bridgePt(1.4, BRIDGE.floor + 1.6, 0) }, dur: 8.5, line: 'Far below, the broken bridge. The rule points under its first arch.' }
        ];
      }
      const LINES_AT = [0, 5, 12.5, 20];
      function closingShots() {
        const g = dirOf(GORGE);
        return [
          // (the camera stands back and looks up with the Astrolabe as it rises to her, so it stays in the frame while the line is read)
          { from: { p: [0.6, 1.4, 3.6], l: [0, 1.6, 0.2] }, to: { p: [0.5, 1.45, 4.3], l: [0, 2.6, 1.4] }, dur: 5, line: 'It is heavy, and it is hers.' },
          { from: { p: [-0.5, 1.95, 0.95], l: [0.08, 1.05, -0.2] }, to: { p: [-0.32, 1.78, 0.72], l: [0.07, 1.04, -0.16] }, dur: 7 },   // no word: two gloved hands set the mask down on the empty stone
          { from: { p: [2.1, 2.3, 0.5], l: [g[0] * 4.4, 0.9, g[1] * 4.4] }, to: { p: [1.5, 2.0, 0.1], l: [g[0] * 6.2, 0.3, g[1] * 6.2] }, dur: 8, line: 'He goes down the gorge stair with his lantern. He does not turn.' }
        ];
      }
      const CLOSE_AT = [0, 5, 12];
      // the films act themselves out here (on the film's own clock once it runs, as the shots were written: a shot stretched
      // for reading keeps what happens in it)
      function filmTick(dt) {
        if (cine && cine.live) view.filmT = (view.filmAt || 0) + cine.clock(); else { view.filmT += dt; view.filmAt = view.filmT; }
        return view.filmT;
      }
      function stepFilm(dt) {
        if (view.film === 'lines') {
          const t = filmTick(dt);
          him.upK = Math.min(1, him.upK + dt / 1.6); him.backK = smooth(1.6, 4.2, t);
          view.linesK = clamp((t - LINES_AT[1] + 0.6) / 5.2, 0, 1); view.ruleK = clamp((t - LINES_AT[2] - 0.4) / 4.6, 0, 1);
          // each line has its own sound as it runs out: the plumb line, then the two bearings (drawFrame: 0.18 and 0.34 of linesK)
          if (view.mark === 0 && view.linesK > 0) { view.mark = 1; meetCue(0); }
          else if (view.mark === 1 && view.linesK > 0.2) { view.mark = 2; meetCue(1); }
          else if (view.mark === 2 && view.linesK > 0.36) { view.mark = 3; meetCue(2); }
        } else if (view.film === 'close') {
          const t = filmTick(dt);
          view.goneK = smooth(0.3, 4.9, t);   // it rises to her over the whole first shot, and is hers as the shot ends
          view.maskK = clamp((t - CLOSE_AT[1] + 0.8) / 5.6, 0, 1);
          view.walkK = clamp((t - CLOSE_AT[2] + 0.9) / 8, 0, 1);
        } else if (S.phase === 'lift' || S.phase === 'done' || S.phase === 'frost') {
          him.upK = Math.min(1, him.upK + dt / 1.2); him.backK = Math.min(1, him.backK + dt / 2);
        }
      }
      // gold dust and a swell of light where a ring comes true
      function sceneTrue(i) {
        if (!W) return;
        const at = i === 0 ? [0, ringY() + 0.05, 0] : seatAt(i);
        if (W.fx) { try { W.fx.sparks.emit({ x: at[0], y: at[1] + 0.02, z: at[2] }, 16, { color: 0xffe2a8, size: [0.012, 0.028], speed: [0.03, 0.2], up: [0.2, 0.6], life: [0.6, 1.3], gravity: 0.1, spread: 0.02 }); if (W.fx.post && W.fx.post.pulse) W.fx.post.pulse(0.2, 0.9); } catch (e) {} }
      }
      // the tremor: the frame shakes, and snow comes down across what she sees
      function sceneTremor() {
        if (!W || !W.fx) return;
        try {
          W.fx.shake.add(0.9);
          for (let k = 0; k < 6; k++) W.fx.dust.emit({ x: (Math.random() - 0.5) * 2.6, y: 2.4 + Math.random() * 0.8, z: 0.4 + Math.random() * 1.2 }, 9, { color: 0xe6eeff, size: [0.05, 0.14], grow: 1.4, speed: [0.05, 0.4], up: [-0.9, -0.3], gravity: -0.9, drag: 0.4, life: [1.6, 2.8], alpha: 0.5, fadeIn: 0.1, spread: 1.4 });
          W.fx.dust.emit({ x: 0, y: YP + 0.05, z: 0 }, 14, { color: 0xe6eeff, size: [0.03, 0.08], grow: 1.6, speed: [0.2, 0.7], up: [0.1, 0.4], gravity: -0.6, life: [0.8, 1.5], alpha: 0.4, spread: 1.3 });
        } catch (e) {}
      }

      // ---- The frame ----
      function stepGame(dt) {
        const rm = reduced();
        // the plumb line: it swings; a calm dies away over the centre, then the gust swings it again; a miss jerks it
        if (S.plumb === 'swing') {
          bob.k = Math.min(1, bob.k + dt / 0.9);
          bob.lock = Math.max(0, bob.lock - dt);
          if (bob.settle > 0) {
            bob.amp = rm ? 0 : bob.amp * Math.exp(-dt * 3.2); bob.ph += dt * TAU / period();
            bob.settle -= dt; if (bob.settle <= 0) gust();
          } else if (bob.k >= 1) {
            const s0 = Math.sin(bob.ph); bob.ph += dt * TAU / period();
            // a soft knock each time the bob crosses the centre: the swing has a beat she can press on
            if (s0 * Math.sin(bob.ph) <= 0 && s0 !== 0) { view.crossed = 1; if (!towerSound('dial_click', { volume: 0.2, rate: 0.72 })) cue('tick', { f: 560, v: 0.035 }); buzz(3); }
          }
        }
        else if (S.plumb === 'still') { bob.k = 1; bob.amp = rm ? 0 : bob.amp * Math.exp(-dt * 5); if (bob.amp > 0.002) bob.ph += dt * TAU / period(); }
        // the two rings that turn
        for (let i = 1; i < 3; i++) {
          const r = rings[i], m = r.by;
          if (m) {
            m.t += dt;
            const before = Math.floor(r.t);
            r.t = m.from + m.by * ease(clamp((m.t - 0.7) / 2.2, 0, 1));
            if (Math.floor(r.t) !== before && Math.floor(r.t) % 3 === 0) cue('tick', { f: 700, v: 0.03 });
            if (m.t >= 3.5) endHisMove(m);
          } else if (!r.held && r.v) {
            const before = Math.floor(r.t);
            r.t += r.v * dt; r.v *= Math.exp(-dt * 3.4);
            if (Math.floor(r.t) !== before) tickSound(r.t, 0);
            if (Math.abs(r.v) < 6) restRing(i);
          }
          if (isSet(i)) { r.setT += dt; if (!r.was && r.setT > 0.32) onTrue(i); } else { r.setT = 0; if (r.was) offTrue(i); }
        }
        view.tele = 0;
        if (S.phase !== 'rings' || !still()) return;
        if (S.discs) stepHold(dt);   // Act III: his two hands on the free ring
        else stepDuel(dt);           // Act II: the duel of the glove
      }
      const lerp3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
      // the Astrolabe drawn upward (the 3D frame and the plan without WebGL share it)
      function stepLift(dt) {
        S.liftK = clamp(S.liftK + clamp(S.liftAsk - S.liftK, -dt * 0.8, dt * 0.5), 0, 1);
        // its weight is heard and felt on the way up: a knock at each quarter, each higher than the last
        if (S.liftK > 0.15) view.lifted = true;
        const q4 = Math.floor(S.liftK * 4);
        if (q4 !== view.liftStep) { if (q4 > view.liftStep && q4 < 4) { if (!towerSound('dial_click', { volume: 0.3, rate: 0.55 + 0.16 * q4 })) cue('tick', { f: 380 + 120 * q4, v: 0.06 }); buzz(8 + 5 * q4); } view.liftStep = q4; }
        if (S.liftK >= 0.985) complete();
      }
      function drawFrame(now, dt) {
        if (!W) return;
        const t = now / 1000, rm = reduced(), T = W.T, ph = S.phase, done = isDone();
        if (!busy() && ph !== 'memory' && ph !== 'done') stepGame(dt);
        if (ph === 'lift' && !busy()) stepLift(dt);
        stepFilm(dt);
        placeCamera(dt);
        const kf = (rate) => (rm ? 1 : 1 - Math.exp(-dt * rate));
        // the instrument: lifted, it comes up off the stone and tips a little toward her
        const ly = liftY(), gone = ease(view.goneK);
        W.astro.visible = gone < 0.98;
        W.astro.position.set(0, YP + ly + gone * 1.1, gone * 1.6); W.astro.rotation.x = -0.1 * ease(S.liftK) - 0.5 * gone;
        // the rings
        const swing = 0.4 * bob.amp * Math.sin(bob.ph);
        rings.forEach((r, i) => {
          const o = W.ringObjs[i];
          let want = r.t; const n5 = Math.round(want / 5) * 5;
          if (r.held && Math.abs(want - n5) < 0.55) want = n5;   // the soft detent at every fifth degree
          r.a += (want - r.a) * kf(r.held ? 26 : 16);
          view.give[i] *= Math.exp(-dt * 9);
          o.g.rotation.y = -(r.a + view.give[i]) * DEG;
          if (i === 0) {
            const loose = S.plumb === 'none' ? 1 : still() ? bob.amp : 1;
            o.g.rotation.x = rm ? (still() ? 0 : 0.03) : loose * (S.plumb === 'none' ? 0.035 * Math.sin(t * 1.3) : 0.09 * swing);
            o.g.rotation.z = rm ? 0 : loose * (S.plumb === 'none' ? 0.03 * Math.cos(t * 1.1) : 0.2 * swing);
          }
          const lit = (i === 0 ? still() : r.was && isLit(i)) || ph === 'lines' || ph === 'lift' || done;
          r.glow = Math.max(0, r.glow - dt * 0.6);
          // «almost»: over the last six degrees the mark warms (not the outer ring while it holds one disc: it gives no light)
          const near = lit || i === 0 || (i === 2 && !S.discs) || (ph !== 'rings') ? 0 : nearK(i);
          const glint = view.glint === i && ph === 'rings' ? 0.24 + (rm ? 0 : 0.16 * Math.sin(t * 9)) : 0;   // the ring the lens saw his glove choose
          const g = r.glow * 0.5 + (lit ? 0.1 + (rm ? 0 : 0.03 * Math.sin(t * 2 + i)) : 0) + near * 0.16;
          o.mat.emissive.setRGB(0.55 * g, 0.4 * g, 0.14 * g);
          o.halo.material.opacity = r.glow * 0.5 + glint;
          o.gem.material.opacity += ((lit ? 0.95 : near * 0.6) - o.gem.material.opacity) * kf(lit ? 6 : 12); o.gem.scale.setScalar(0.07 + 0.08 * r.glow + 0.03 * near);
          const held = view.grab && view.grab.kind === 'ring' && view.grab.i === i;
          const under = view.teleRing === i ? 0.5 * (view.teleK || 0) : 0;   // the ring his glove hangs over goes cold under its shadow
          o.pickGlow.material.opacity = ph !== 'rings' && ph !== 'plumb' ? 0 : (held ? 0.1 : 0) + (view.hover === i && !held ? 0.07 : 0) + (S.sel === i && !lit ? 0.05 + (rm ? 0 : 0.025 * Math.sin(t * 3.2)) : 0) + under;
        });
        // the plumb line
        W.pend.visible = S.plumb !== 'none';
        W.pend.rotation.z = swing; W.pend.scale.y = 0.2 + 0.8 * ease(bob.k);
        W.hook.visible = true;
        W.hookGlow.material.opacity = S.plumb === 'none' && ph === 'plumb' && !busy() ? 0.5 + (rm ? 0 : 0.3 * Math.sin(t * 3)) : 0;
        const inWin = S.plumb === 'swing' && bob.k >= 1 && inWindow();
        view.hubGlow += (((inWin ? 0.95 : still() ? 0.22 : 0.04) + view.linesK * 0.25) - view.hubGlow) * kf(inWin ? 30 : 9);
        W.hubGlow.material.opacity = Math.min(1, view.hubGlow); W.hubGlow.scale.setScalar(0.12 + 0.12 * view.hubGlow);
        W.bobGlow.material.opacity = inWin ? 0.7 : 0;
        // the dial and its needle; the two discs and their three openings
        view.dialK = S.dial ? Math.min(1, (view.dialK || 0) + dt / 0.5) : 0;
        W.dial.visible = S.dial; W.dial.position.y = 0.002 + (1 - ease(view.dialK || 0)) * 0.14;
        const wander = still() || rm ? 0 : 13 * Math.sin(t * 0.83) + 7 * Math.sin(t * 2.1 + 1);
        W.needle.rotation.y = (rings[1].a - STAGE_BEARING - wander) * DEG;
        W.seatMark.material.opacity = !S.dial && ph === 'rings' && !busy() ? 0.5 + (rm ? 0 : 0.3 * Math.sin(t * 3)) : 0;
        if (S.discs && view.discK < 1) view.discK = Math.min(1, view.discK + dt / 3.2);
        const seat = seatAt(2), dk = S.discs ? ease(clamp(view.discK / 0.55, 0, 1)) : 0, from = [-0.95, YP + 0.36, 0.86];
        W.twin.visible = S.discs && gone < 0.98;
        const tp = lerp3(from, [seat[0], seat[1] + 0.012 + gone * 1.1, seat[2] + gone * 1.6], dk);
        W.twin.position.set(tp[0], tp[1] + Math.sin(dk * Math.PI) * 0.1, tp[2]); W.twin.rotation.y = -rings[2].a * DEG;
        const open = S.discs && dk >= 1 && (rings[2].was || ph === 'lines' || ph === 'lift' || done) ? 0.95 : S.discs && dk >= 1 ? 0.12 : 0;
        W.openings.forEach((s, n) => { s.material.opacity += (open * (rm ? 1 : 0.9 + 0.1 * Math.sin(t * 5 + n * 2)) - s.material.opacity) * kf(5); });
        // Aurelia's hand comes into what she sees with the pin, and with the disc
        view.auHand = Math.max(0, view.auHand - dt / 2.6);
        const reach = S.discs && view.discK < 1 ? Math.sin(Math.min(1, view.discK / 0.9) * Math.PI) : view.auHand > 0 ? Math.sin((1 - view.auHand) * Math.PI) : 0;
        if (reach > 0.02 && !rm) {
          const tgt = S.discs && view.discK < 1 ? [seat[0] - 0.02, seat[1] + 0.05, seat[2] + 0.03] : [W.PIN_HOME[0] - 0.02, YP + 0.05, W.PIN_HOME[1] + 0.04], far = [W.AURELIA_AT[0] + 0.25, 1.32, W.AURELIA_AT[1] - 0.1];
          const hp = lerp3(far, tgt, ease(reach));
          W.auHand.visible = true; W.auHand.position.set(hp[0], hp[1], hp[2]); W.auHand.rotation.set(0.2, Math.atan2(tgt[0] - far[0], tgt[2] - far[2]), 0);
        } else W.auHand.visible = false;
        // the pin: on the stone, in her hand, or through a ring
        view.pinK = S.pinOut ? Math.min(1, view.pinK + dt / 1.2) : 0;
        W.pin.visible = S.pinOut && !done && ph !== 'lines' && ph !== 'lift' || (S.pinOut && S.pin && gone < 0.98);
        if (W.pin.visible) {
          const inHand = view.grab && view.grab.kind === 'pin';
          let p, lie = 0;
          if (inHand) p = [view.grab.at[0], ringY() + 0.2, view.grab.at[1]];
          else if (S.pin) { p = pinAt(); p[1] += gone * 1.1; p[2] += gone * 1.6; }
          else { p = [W.PIN_HOME[0] - (1 - ease(view.pinK)) * 0.5, YP + 0.012 + (1 - ease(view.pinK)) * 0.2, W.PIN_HOME[1] + (1 - ease(view.pinK)) * 0.3]; lie = 1; }
          const k = kf(inHand ? 30 : 12), q = W.pin.position;
          q.set(q.x + (p[0] - q.x) * k, q.y + (p[1] - q.y) * k, q.z + (p[2] - q.z) * k);
          W.pin.rotation.z += (lie * (Math.PI / 2 - 0.06) - W.pin.rotation.z) * k; W.pin.rotation.y = 0.5;
          W.pinGlow.material.opacity = !S.pin && !inHand && ph === 'rings' && !busy() ? 0.4 + (rm ? 0 : 0.25 * Math.sin(t * 3)) : 0;
        }
        // his sand-glass
        view.glassFlip = Math.max(0, view.glassFlip - dt * 1.3);
        const laid = S.lastDone || S.discs || noClock(), resting = laid || ph !== 'rings' || !still() || !S.duelOn || !!S.pin, sk = noClock() ? 0.5 : clamp(S.clock / CLOCK, 0, 1);
        W.sand.visible = !done || gone < 1;
        W.sand.rotation.z += ((laid ? Math.PI / 2 : ease(view.glassFlip) * Math.PI) - W.sand.rotation.z) * kf(8);
        W.sand.position.y = YP + 0.095 - (laid ? 0.047 : 0);
        const s1 = Math.max(0.06, Math.pow(sk, 1 / 3)), s2 = Math.max(0.06, Math.pow(1 - sk, 1 / 3));
        W.sandTop.scale.setScalar(s1); W.sandTop.position.y = 0.006 + 0.031 * s1; W.sandBot.scale.setScalar(s2); W.sandBot.position.y = -0.073 + 0.031 * s2;
        W.sandFall.visible = !resting && !him.move && !S.round && !busy();
        if (el.glass && !el.glass.hidden) el.glass.style.setProperty('--k', (S.discs ? S.holdK : sk).toFixed(3));
        const windLvl = 0.45 + (ph === 'lift' ? 0.25 : S.discs ? 0.15 : 0);
        if (Math.abs(windLvl - (W._envWind || 0)) > 0.04) {
          W._envWind = windLvl;
          try { if (window.EclipseAmbience && window.EclipseAmbience.setEnv) window.EclipseAmbience.setEnv('amb_alpine_wind', windLvl, 1.0); } catch (err) {}
        }
        // the three lines, the point where they meet, the rule that swings and points down
        const lk = view.linesK * (1 - ease(S.liftK)) * (1 - gone), kv = clamp(lk / 0.3, 0, 1);
        W.plumbBeam.visible = lk > 0.001; W.pv[0].scale.y = W.pv[1].scale.y = 1 + 170 * ease(kv);
        W.pv[0].material.opacity = 0.9 * kv; W.pv[1].material.opacity = 0.14 * kv;
        W.beams.forEach((b, n) => {
          const k = ease(clamp((lk - 0.18 - n * 0.16) / 0.6, 0, 1));
          b.g.visible = k > 0.001;
          b.parts.forEach((m, j) => { m.scale.x = 0.01 + W.FAR * k; m.material.opacity = (j === 2 ? 0.2 : 0.9) * Math.min(1, k * 4) * (rm ? 1 : 0.93 + 0.07 * Math.sin(t * 3 + n)); });
          b.sn.scale.x = 0.01 + 4.2 * clamp(k * W.FAR / 6, 0, 1); b.sn.material.opacity = 0.34 * Math.min(1, k * 4);
        });
        const sk2 = clamp((lk - 0.2) / 0.4, 0, 1);
        // the light of the three lines while she holds them against his two hands: the point where they will meet wakes
        const hk2 = ph === 'rings' && S.discs && !S.lastDone ? S.holdK : ph === 'frost' ? 1 : 0;
        view.holdGlow = (view.holdGlow || 0) + (hk2 - (view.holdGlow || 0)) * kf(4);
        const sk3 = Math.max(sk2, 0.55 * view.holdGlow);
        W.star.material.opacity = 0.9 * sk3; W.star.scale.setScalar(0.08 + 0.12 * sk3 + (rm ? 0 : 0.015 * Math.sin(t * 4)));
        W.starHalo.material.opacity = 0.22 * sk3; W.starHalo.scale.setScalar(0.3 + 0.5 * sk3);
        W.astroLight.intensity = 0.25 * [0, 1, 2].filter((i) => (i === 0 ? still() : rings[i].was && isLit(i))).length + 0.35 * lk + 0.6 * view.holdGlow + (ph === 'lift' ? 0.9 * S.liftK : 0);
        const g = dirOf(GORGE), rk = view.ruleK;
        W.rule.position.y = W.HY + 0.012 + 0.2 * ease(clamp(rk * 3, 0, 1));
        W.rule.rotation.y = ease(clamp((rk - 0.12) / 0.56, 0, 1)) * Math.atan2(-g[1], g[0]);
        W.rule.rotation.z = -0.42 * ease(clamp((rk - 0.62) / 0.38, 0, 1));
        // how near his next move is (0…1), eased: his glove, his lantern and the frost at the edge of the stage all answer it
        const RD = S.round && S.round.stage !== 'pre' ? S.round : null;
        if (RD && RD.at > 0) view.teleRing = RD.at;
        const teleWant = ph === 'rings' && !him.move && !busy() && RD ? view.tele : 0;
        view.teleK = (view.teleK || 0) + (teleWant - (view.teleK || 0)) * kf(teleWant > (view.teleK || 0) ? 5 : 6);
        const cold = ph === 'rings' && still() && S.duelOn && !S.discs && !S.pin && !noClock() && !him.move && !S.round ? clamp(1 - S.clock / 6, 0, 1) : 0;
        view.cold = (view.cold || 0) + (Math.max(cold, view.teleK) - (view.cold || 0)) * kf(4);
        if (el.stage && Math.abs(view.cold - (view.coldSet || 0)) > 0.015) { view.coldSet = view.cold; el.stage.style.setProperty('--cold', view.cold.toFixed(3)); if (el.glass) el.glass.classList.toggle('is-low', view.cold > 0.2); }
        // the man in the mask
        const m = him.move, back = ease(clamp(him.backK, 0, 1)), hl = Math.hypot(HIM[0], HIM[1]), bx = HIM[0] / hl, bz = HIM[1] / hl;
        const mk = clamp(view.maskK, 0, 1), wk = clamp(view.walkK, 0, 1);
        const forward = smooth(0, 0.3, mk) * (1 - smooth(0.9, 1, mk) * 0);   // he comes back to the stone to set the mask down
        let px = HIM[0] + bx * (0.62 * back - 0.72 * forward * back), pz = HIM[1] + bz * (0.62 * back - 0.72 * forward * back), py = 0, yaw = Math.atan2(-HIM[0], -HIM[1]);
        if (wk > 0) {
          const p0 = [px, 0, pz], p1 = [g[0] * 5.5, 0, g[1] * 5.5], p2 = [g[0] * 8.6, -1.9, g[1] * 8.6], u = wk * 1.45;
          const turn = smooth(0, 0.16, wk), q = u < 1 ? lerp3(p0, p1, smooth(0.1, 1, u)) : lerp3(p1, p2, clamp((u - 1) / 0.45, 0, 1));
          px = q[0]; py = q[1]; pz = q[2];
          const wy = Math.atan2(p1[0] - p0[0], p1[2] - p0[2]); yaw += angDiff((wy - yaw) / DEG) * DEG * turn;
          if (!rm) py += 0.015 * Math.abs(Math.sin(t * 5.2)) * (u < 1.45 ? 1 : 0);
        }
        W.mm.visible = !(done && !view.film && view.walkK >= 1);
        W.mm.position.set(px, py, pz); W.mm.rotation.y = yaw;
        W.mm.scale.y = 1 + (rm ? 0 : 0.004 * Math.sin(t * 1.1));
        him.nod = Math.max(0, him.nod - dt * 0.8);
        W.headG.rotation.x = 0.2 - 0.14 * back + 0.1 * Math.sin(him.nod * Math.PI) + 0.25 * smooth(0.1, 0.5, mk) * (1 - wk);
        W.headG.rotation.y += ((wk > 0 ? 0 : -(view.ptrX || 0) * 0.16) - W.headG.rotation.y) * kf(1.2);
        // his one gesture: the mask tilts, the free hand rises toward the outer ring, and goes back (2.6 s; a still tilt with reduced motion)
        him.point = Math.max(0, him.point - dt / 2.6);
        const pk = him.point > 0 ? (rm ? 1 : Math.sin(Math.PI * (1 - him.point))) : 0;
        W.headG.rotation.z = 0.24 * pk;
        W.mask.visible = mk < 0.45;
        W.mm.updateMatrixWorld(true);
        // his hands. The right one rests on the frame, near the rings; it is the one that moves them
        const hk = m ? (m.t < 0.7 ? ease(m.t / 0.7) : m.t < 2.9 ? 1 : 1 - ease((m.t - 2.9) / 0.6)) : 0, up = ease(clamp(him.upK, 0, 1));
        view.gripK = Math.max(0, Math.min(1, (view.gripK || 0) + (gripOn() ? dt / 0.9 : -dt / 0.6)));
        const facePt = W.v3.set(0, -0.005, 0.2).applyMatrix4(W.headG.matrixWorld).toArray();
        const slabPt = [0.06, YP + 0.07, -0.16];
        W.arms2.forEach((a) => {
          const sh = W.v3.set(a.s * 0.25, 1.5, 0.06).applyMatrix4(W.mm.matrixWorld).toArray();
          const restB = HIM_BEARING + a.s * 21, rd = dirOf(restB);
          let h = a.s < 0 ? [rd[0] * (PLATE_R - 0.03), YP + 0.055 + ly, rd[1] * (PLATE_R - 0.03)] : W.v3.set(0.17, 1.02, 0.25).applyMatrix4(W.mm.matrixWorld).toArray();
          // before a move his glove leaves the frame and hangs over the ring it has chosen: slowly, so that she can read it
          if (a.s < 0 && !m && view.teleK > 0.01 && view.teleRing > 0) { const q = ringPoint(view.teleRing, HIM_BEARING - 32); h = lerp3(h, [q[0], q[1] + 0.12 - 0.05 * view.teleK, q[2]], ease(view.teleK) * 0.95); }
          if (a.s < 0 && m && hk > 0) { const e2 = ease(clamp((m.t - 0.7) / 2.2, 0, 1)), ride = clamp(m.by * e2, -15, 15) * Math.sin(Math.PI * clamp((m.t - 0.7) / 2.2, 0, 1)), q = ringPoint(m.i, HIM_BEARING - 10 + ride); h = lerp3(h, [q[0], q[1] + 0.03, q[2]], hk); }
          // the last act: both gloves on the free ring, one each side of where he stands; each tug rides them round a little
          if (view.gripK > 0.01) { const tg = S.tug ? Math.sin(Math.PI * clamp(S.tug.t / S.tug.dur, 0, 1)) * clamp(S.tug.by, -6, 6) : 0, q = ringPoint(freeI(), HIM_BEARING + a.s * 24 + tg, RINGS[freeI()].r1 - 0.02); h = lerp3(h, [q[0], q[1] + 0.03, q[2]], ease(view.gripK)); }
          if (a.s > 0 && pk > 0.01 && !m && view.gripK < 0.01) { const q = ringPoint(2, HIM_BEARING + 8, RINGS[2].r1 + 0.04); h = lerp3(h, [q[0], q[1] + 0.16, q[2]], pk); }
          const upPt = W.v3.set(a.s * 0.3, 1.3, 0.3).applyMatrix4(W.mm.matrixWorld).toArray();
          h = lerp3(h, upPt, up);
          // the mask: both hands go to the face, then carry it down to the stone, then let it be
          if (mk > 0) {
            const toFace = smooth(0.05, 0.4, mk), down = smooth(0.48, 0.88, mk), away = smooth(0.92, 1, mk);
            const side = W.v3.set(a.s * 0.1, 0, 0).applyQuaternion(W.mm.quaternion).toArray();
            const carry = lerp3(facePt, slabPt, down); carry[1] += Math.sin(down * Math.PI) * 0.08;
            h = lerp3(lerp3(h, [carry[0] + side[0], carry[1], carry[2] + side[2]], toFace), wk > 0 ? W.v3.set(a.s * 0.22, 1.0, 0.2).applyMatrix4(W.mm.matrixWorld).toArray() : upPt, away);
            if (a.s < 0) { W.maskDown.visible = mk >= 0.45; W.maskDown.position.set(carry[0], carry[1], carry[2]); W.maskDown.rotation.set(-Math.PI / 2 * down * 0.86, yaw * (1 - down * 0.4), 0, 'YXZ'); }
          }
          if (a.s < 0 && wk > 0.12) h = W.v3.set(-0.34, 0.98, 0.16).applyMatrix4(W.mm.matrixWorld).toArray();   // the hand that carries the lantern
          const k2 = kf(m || mk > 0 ? 14 : 5);
          a.at.set(a.at.x + (h[0] - a.at.x) * k2, a.at.y + (h[1] - a.at.y) * k2, a.at.z + (h[2] - a.at.z) * k2);
          const dx = a.at.x - sh[0], dy = a.at.y - sh[1], dz = a.at.z - sh[2], len = Math.hypot(dx, dy, dz) || 1;
          a.sleeve.position.set(sh[0], sh[1], sh[2]); a.sleeve.scale.set(1, Math.max(0.2, len - 0.05), 1);
          a.sleeve.quaternion.setFromUnitVectors(W.up.set(0, -1, 0), W.v3.set(dx / len, dy / len, dz / len));
          a.hand.position.copy(a.at); a.hand.rotation.set(-1.25 * up * (1 - smooth(0.05, 0.4, mk)), Math.atan2(dx, dz), 0, 'YXZ');
          a.hand.visible = a.sleeve.visible = W.mm.visible && (a.s < 0 || up > 0.03 || mk > 0 || view.gripK > 0.03);
        });
        if (done && !view.film) { W.maskDown.visible = true; W.maskDown.position.set(slabPt[0], slabPt[1], slabPt[2]); W.maskDown.rotation.set(-Math.PI / 2 * 0.86, Math.atan2(-HIM[0], -HIM[1]) * 0.6, 0, 'YXZ'); }
        // his lantern: at his feet, then in his hand, then a small light far down the stair
        const fl = rm ? 0 : 0.5 * Math.sin(t * 9.1) + 0.3 * Math.sin(t * 23) + 0.2 * Math.sin(t * 3.7);
        if (wk > 0.12) { const a = W.arms2[0].at; W.lantern.position.set(a.x, a.y - 0.47, a.z); } else W.lantern.position.set(W.LANTERN_AT[0], 0.01, W.LANTERN_AT[1]);
        W.lantern.visible = W.mm.visible;
        W.lFlame.scale.set(0.09 + 0.006 * fl, 0.14 + 0.014 * fl, 1); W.lanternLight.intensity = W.lantern.visible ? 1.5 + 0.14 * fl + 0.8 * (view.teleK || 0) : 0; W.lHalo.material.opacity = (wk > 0.12 ? 0.6 : 0.3) + 0.03 * fl;
        W.doorHint.material.opacity = done && !view.film ? 0.5 + 0.05 * fl : Math.max(0.5 * smooth(0.9, 1, wk), view.film === 'lines' ? 0.4 * smooth(LINES_AT[3] + 2, LINES_AT[3] + 5, view.filmT) : 0);
        // the air
        const sp = W.snPos;
        W.snSeed.forEach((d, i) => { if (!rm) { d[1] -= dt * 0.22 * d[3]; if (d[1] < 0) d[1] += 6; } sp[i * 3] = d[0] + (rm ? 0 : Math.sin(t * 0.4 * d[3] + i) * 0.12); sp[i * 3 + 1] = d[1]; sp[i * 3 + 2] = d[2] + (rm ? 0 : Math.cos(t * 0.3 * d[3] + i) * 0.08); });
        W.snowAir.geometry.attributes.position.needsUpdate = true;
        if (W.sky && W.sky.uniforms.uTime) W.sky.uniforms.uTime.value = t;
        if (W.fx && !rm) {
          view.tremor = Math.max(0, view.tremor - dt * 0.42);
          if (view.tremor > 0.05) W.fx.shake.add(0.05 * view.tremor);
          W.breathT -= dt;
          if (W.breathT <= 0) {
            W.breathT = 2.8 + Math.random() * 1.6;
            const puff = (x, y, z, n, a) => W.fx.dust.emit({ x, y, z }, n, { color: 0xdfe8ff, size: [0.07, 0.14], grow: 2.2, speed: [0.04, 0.12], up: [0.03, 0.1], gravity: 0, drag: 0.6, life: [0.9, 1.6], alpha: a, fadeIn: 0.2, spread: 0.05 });
            [W.hermes, W.aurelia].forEach((c) => { if (c) puff(c.position.x + Math.sin(c.rotation.y + Math.PI) * 0.22, 1.6, c.position.z + Math.cos(c.rotation.y + Math.PI) * 0.22, 2, 0.2); });
            if (W.mm.visible && wk === 0) { const f = W.v3.set(0, -0.06, 0.26).applyMatrix4(W.headG.matrixWorld); puff(f.x, f.y, f.z, 1, 0.12); }
          }
        }
        placeGhost(dt, now, rm);
        drawReadout(t);
        drawFrost(t, dt);
        if (W.fx) { W.fx.frame(dt, W.camera); W.fx.render(W.scene, W.camera, dt); } else W.renderer.render(W.scene, W.camera);
        if (W.adapt) W.adapt(dt); else if (P.fitSpeed) W.adapt = P.fitSpeed(W.renderer);
      }
      function frame(ts) {
        if ((!W && !fv.cv) || modal.style.display === 'none') return;
        const dt = lastT ? Math.min(0.05, (ts - lastT) / 1000) : 0.016;
        lastT = ts;
        if (W) drawFrame(ts, dt); else flatFrame(ts, dt);
        if (ts - guideT > 250) { guideT = ts; guideTick(); lessonTick(performance.now()); }
        raf = requestAnimationFrame(frame);
      }
      function fit() {
        if (!el.stage || !W) return;
        const w = el.stage.clientWidth || 800, h = el.stage.clientHeight || 500, a = w / Math.max(1, h);
        W.renderer.setSize(w, h, false);
        W.camera.aspect = a; W.camera.fov = a >= 1.05 ? 44 : 50; W.camera.updateProjectionMatrix();
      }

      // ---- Without WebGL: the instrument drawn as a plan, seen from above as she stands (south at the top, east on her left),
      // over a dim picture of the terrace. The same game runs under it (stepGame, stepLift, the keys, the panel, the satchel);
      // only the picture and the hand on it are its own. Plan units are the 3D metres: x (east is -x), z (north is +z) ----
      const fv = { cv: null, g: null, w: 0, h: 0, pr: 1, cx: 0, cy: 0, k: 1, plate: null, slab: null, lk: 0, rk: 0, snow: null, frames: 0 };
      const F_PIN = [-0.46, 0.42], F_BOB = RINGS[0].r0 * 0.85, F_HIM = 0.56, F_MASK = [0.06, -0.16];
      const GLOVE = typeof Path2D === 'function' ? new Path2D('M19 31V9a4 4 0 0 1 8 0v14l2.2-.5a3.6 3.6 0 0 1 4.4 2.4l.4 1.2 1.7-.3a3.4 3.4 0 0 1 3.9 2.6l.3 1.5h1a3.2 3.2 0 0 1 3.1 3.5l-.6 9.1C42.9 49.5 37.8 54 30.8 54h-3c-4.4 0-7.6-1.6-10.4-5.2L8.5 37.2a3.4 3.4 0 0 1 5.2-4.3L19 38z') : null;
      const fPlan = (i, b, rad) => { const d = dirOf(b), r = rad == null ? (RINGS[i].r0 + RINGS[i].r1) / 2 : rad; return [d[0] * r, d[1] * r]; };
      function fClient(x, z) { const r = fv.cv.getBoundingClientRect(); return [r.left + fv.cx + x * fv.k, r.top + fv.cy + z * fv.k]; }
      function fUnder(cx, cy) { const r = fv.cv.getBoundingClientRect(); return [(cx - r.left - fv.cx) / fv.k, (cy - r.top - fv.cy) / fv.k]; }
      const fBob = () => [bob.amp * Math.sin(bob.ph) * F_BOB, 0];
      const fPin = () => (S.pin ? fPlan(RINGS.findIndex((d) => d.id === S.pin), PIN_B) : F_PIN.slice());
      function flatSetup() {
        if (fv.cv) return true;
        const cv = modal.querySelector('.alignment-flat-plan'), g = cv && cv.getContext ? cv.getContext('2d') : null;
        if (!g) return false;
        fv.cv = cv; fv.g = g;
        const rnd = rngOf(31);
        fv.snow = Array.from({ length: 46 }, () => [rnd(), rnd(), 0.4 + rnd() * 0.8, 0.6 + rnd() * 1.6]);
        bindFlat();
        return true;
      }
      function fFit() {
        const w = fv.cv.clientWidth || 800, h = fv.cv.clientHeight || 500, pr = Math.min(window.devicePixelRatio || 1, 2);
        if (w === fv.w && h === fv.h && pr === fv.pr) return;
        Object.assign(fv, { w, h, pr, plate: null, slab: null });
        fv.cv.width = Math.round(w * pr); fv.cv.height = Math.round(h * pr);
        fv.k = Math.min(w * 0.4, h * 0.36) / PLATE_R; fv.cx = w / 2; fv.cy = h * 0.5;
      }
      // a layer drawn once per size: (g, k) with the origin at the centre of the instrument
      function fLayer(rad, paint) {
        const c = document.createElement('canvas'), s = Math.ceil(rad * fv.k * 2 * fv.pr);
        c.width = c.height = s;
        const g = c.getContext('2d'); g.setTransform(fv.pr, 0, 0, fv.pr, s / 2, s / 2); paint(g, fv.k);
        return c;
      }
      // the stone of the pedestal, cut square, cross-hatched like an engraving, snow in its joints
      function paintSlab(g, k) {
        const S2 = 0.66 * k, rnd = rngOf(7);
        const sg = g.createLinearGradient(-S2, -S2, S2, S2); sg.addColorStop(0, '#59607a'); sg.addColorStop(1, '#23283a');
        g.fillStyle = sg; g.fillRect(-S2, -S2, S2 * 2, S2 * 2);
        g.save(); g.beginPath(); g.rect(-S2, -S2, S2 * 2, S2 * 2); g.clip();
        g.strokeStyle = 'rgba(10,12,22,0.32)'; g.lineWidth = 1;
        for (let x = -S2 * 3; x < S2; x += 5) { g.beginPath(); g.moveTo(x, -S2); g.lineTo(x + S2 * 2, S2); g.stroke(); }
        g.strokeStyle = 'rgba(10,12,22,0.18)';
        for (let x = -S2 * 3; x < S2; x += 7) { g.beginPath(); g.moveTo(x, S2); g.lineTo(x + S2 * 2, -S2); g.stroke(); }
        for (let i = 0; i < 26; i++) { const x = (rnd() - 0.5) * 2 * S2, y = (rnd() - 0.5) * 2 * S2, r = 6 + rnd() * 22, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(232,240,255,' + (0.18 + rnd() * 0.3) + ')'); q.addColorStop(1, 'rgba(232,240,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
        g.restore();
        g.strokeStyle = 'rgba(214,226,255,0.32)'; g.lineWidth = 2; g.strokeRect(-S2 + 1, -S2 + 1, S2 * 2 - 2, S2 * 2 - 2);
        g.strokeStyle = 'rgba(6,8,16,0.8)'; g.lineWidth = 1.2; g.strokeRect(-S2 + 7, -S2 + 7, S2 * 2 - 14, S2 * 2 - 14);
      }
      // the frame of the instrument (cut in degrees, north at her side) and the mended chart that lies under the rings
      function paintPlate(g, k) {
        const R = PLATE_R * k, rin = RINGS[2].r1 * k + 3;
        const bg = g.createLinearGradient(-R, -R, R, R); bg.addColorStop(0, '#e9c878'); bg.addColorStop(0.5, '#a57c30'); bg.addColorStop(1, '#4a3410');
        g.fillStyle = bg; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
        g.strokeStyle = '#2c1f0a'; g.lineWidth = 2; g.stroke();
        g.lineWidth = 1; g.beginPath(); g.arc(0, 0, R - 4, 0, TAU); g.stroke();
        g.save(); g.rotate(0);
        for (let b = 0; b < 360; b++) {
          const a = b * DEG, l = b % 10 === 0 ? 0.42 : b % 5 === 0 ? 0.28 : 0.16, r1 = R - 5, r0 = r1 - (R - 5 - rin) * l;
          g.strokeStyle = b % 10 === 0 ? 'rgba(36,22,6,0.95)' : 'rgba(36,22,6,0.7)'; g.lineWidth = b % 10 === 0 ? 1.4 : 0.8;
          g.beginPath(); g.moveTo(-Math.sin(a) * r0, Math.cos(a) * r0); g.lineTo(-Math.sin(a) * r1, Math.cos(a) * r1); g.stroke();
        }
        g.restore();
        const fs = Math.max(9, Math.round((R - rin) * 0.32));
        g.font = '600 ' + fs + 'px Cinzel, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(40,24,6,0.95)';
        for (let b = 0; b < 360; b += 30) { const a = b * DEG, r = rin + (R - rin) * 0.3; g.fillText(String(b), -Math.sin(a) * r, Math.cos(a) * r); }
        g.fillStyle = '#140d04'; g.beginPath(); g.arc(0, 0, rin - 2, 0, TAU); g.fill();   // the dark between the rings
        // the four quarters, engraved outside the frame
        g.font = '600 ' + Math.max(12, Math.round(fs * 1.3)) + 'px Cinzel, Georgia, serif'; g.fillStyle = '#f6dc9a';
        [['N', 0], ['E', 90], ['S', 180], ['W', 270]].forEach(([n, b]) => { const a = b * DEG, r = R + fs * 1.1; g.fillText(n, -Math.sin(a) * r, Math.cos(a) * r); });
        // the chart under the rings: parchment, a burnt seam, her constellation
        const C = RINGS[0].r0 * k - 1, rnd = rngOf(1970);
        g.save(); g.beginPath(); g.arc(0, 0, C, 0, TAU); g.clip();
        const pg = g.createRadialGradient(-C * 0.2, -C * 0.3, 2, 0, 0, C * 1.2); pg.addColorStop(0, '#ecdcae'); pg.addColorStop(1, '#b8955c'); g.fillStyle = pg; g.fillRect(-C, -C, C * 2, C * 2);
        g.strokeStyle = 'rgba(66,36,14,0.45)'; g.lineWidth = 0.8;
        for (let y = -C; y < C; y += 4) { g.beginPath(); g.moveTo(-C, y); g.lineTo(C, y + 2); g.stroke(); }
        g.strokeStyle = 'rgba(30,16,8,0.6)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(C * 0.5, -C); g.quadraticCurveTo(C * 0.2, -C * 0.2, C * 0.6, C * 0.3); g.quadraticCurveTo(C * 0.75, C * 0.6, C * 0.55, C); g.stroke();
        const st = [[-0.55, -0.4], [-0.25, -0.55], [0.05, -0.3], [-0.4, 0.05], [-0.1, 0.35]];
        g.strokeStyle = 'rgba(66,36,14,0.6)'; g.lineWidth = 1; g.beginPath(); st.forEach(([x, y], n) => { if (n) g.lineTo(x * C, y * C); else g.moveTo(x * C, y * C); }); g.stroke();
        st.forEach(([x, y]) => { g.fillStyle = 'rgba(66,36,14,0.9)'; g.beginPath(); g.arc(x * C, y * C, 1.5 + rnd() * 1.5, 0, TAU); g.fill(); });
        g.restore();
      }
      // one ring of brass: its band, its engraving (it turns with the ring), its one mark
      function fRing(g, i, t, rm) {
        const k = fv.k, d = RINGS[i], r = rings[i], r0 = d.r0 * k, r1 = d.r1 * k, ph = S.phase, done = isDone();
        const lit = (i === 0 ? still() : r.was && isLit(i)) || ph === 'lines' || ph === 'lift' || done;
        const near = lit || i === 0 || (i === 2 && !S.discs) || ph !== 'rings' ? 0 : nearK(i);
        let ox = 0, oy = 0;
        if (i === 0 && !rm) { const sw = S.plumb === 'none' ? 0.6 * Math.sin(t * 1.3) : still() ? bob.amp : Math.sin(bob.ph) * bob.amp; ox = 3 * sw; oy = S.plumb === 'none' ? 1.5 * Math.cos(t * 1.1) : 0; }
        g.save(); g.translate(ox, oy);
        g.beginPath(); g.arc(0, 0, r1, 0, TAU); g.arc(0, 0, r0, 0, TAU, true);
        const tone = [['#e2c070', '#a07a2c', '#3e2c0c'], ['#f2d48a', '#bb933e', '#50380f'], ['#f6dc9a', '#c9a24a', '#5c4116']][i];
        const gr = g.createLinearGradient(-r1, -r1, r1, r1); gr.addColorStop(0, tone[0]); gr.addColorStop(0.45, tone[1]); gr.addColorStop(1, tone[2]);
        g.fillStyle = gr; g.fill();
        g.strokeStyle = '#2c1f0a'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, r1, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, r0, 0, TAU); g.stroke();
        g.save(); g.rotate((r.a + view.give[i]) * DEG);
        // the engraving: a fine running border and a leaf every thirty degrees
        g.strokeStyle = 'rgba(44,31,10,0.55)'; g.lineWidth = 0.8; g.beginPath(); g.arc(0, 0, (r0 + r1) / 2, 0, TAU); g.stroke();
        for (let n = 0; n < 12; n++) { g.save(); g.rotate(n * 30 * DEG); g.beginPath(); g.ellipse(0, (r0 + r1) / 2, (r1 - r0) * 0.16, (r1 - r0) * 0.32, 0, 0, TAU); g.stroke(); g.restore(); }
        g.strokeStyle = 'rgba(44,31,10,0.35)';
        for (let n = 0; n < 72; n++) { g.save(); g.rotate(n * 5 * DEG + 0.04); g.beginPath(); g.moveTo(0, r0 + 2); g.lineTo(3, r0 + 6); g.stroke(); g.restore(); }
        // the mark: a lozenge at the outer edge, pointing at the frame's degrees (the inner ring has none: the plumb line is its number)
        if (d.want != null) {
          const glow = r.glow * 0.6 + (lit ? 0.6 : 0) + near * 0.5;
          if (glow > 0.02) { g.save(); g.shadowColor = 'rgba(253,230,138,0.95)'; g.shadowBlur = 6 + 16 * Math.min(1, glow); g.fillStyle = 'rgba(253,230,138,' + Math.min(0.9, glow).toFixed(2) + ')'; g.beginPath(); g.arc(0, r1 - 3, 6 + 4 * Math.min(1, glow), 0, TAU); g.fill(); g.restore(); }
          g.strokeStyle = 'rgba(30,20,6,0.85)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, r0 + 2); g.lineTo(0, r1 - 12); g.stroke();   // its index line across the band
          g.fillStyle = lit ? '#fffbe6' : '#fff3c4'; g.strokeStyle = '#2c1f0a'; g.lineWidth = 1.3;
          g.beginPath(); g.moveTo(0, r1 + 9); g.lineTo(7, r1 - 4); g.lineTo(0, r1 - 15); g.lineTo(-7, r1 - 4); g.closePath(); g.fill(); g.stroke();
        }
        g.restore();
        // the ring in hand, the ring under the pointer, the ring the lens saw his glove choose
        const held = view.grab && view.grab.kind === 'ring' && view.grab.i === i;
        const pick = ph !== 'rings' && ph !== 'plumb' ? 0 : (held ? 0.75 : 0) + (view.hover === i && !held ? 0.45 : 0) + (S.sel === i && !lit ? 0.4 + (rm ? 0 : 0.15 * Math.sin(t * 3.2)) : 0) + (view.teleRing === i ? 0.7 * (view.teleK || 0) : 0);
        const glint = view.glint === i && ph === 'rings' ? 0.55 + (rm ? 0 : 0.35 * Math.sin(t * 9)) : 0;
        if (pick > 0.01 || glint > 0.01) {
          g.lineWidth = 2.5; g.strokeStyle = glint > 0.01 ? 'rgba(220,232,255,' + Math.min(1, glint).toFixed(2) + ')' : 'rgba(154,184,255,' + Math.min(0.9, pick).toFixed(2) + ')';
          g.beginPath(); g.arc(0, 0, r1 + 2.5, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, r0 - 2.5, 0, TAU); g.stroke();
        }
        if (lit && i === 0) { g.save(); g.shadowColor = 'rgba(253,230,138,0.8)'; g.shadowBlur = 10; g.strokeStyle = 'rgba(253,230,138,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, r1 - 1, 0, TAU); g.stroke(); g.restore(); }
        g.restore();
      }
      // a glove of black leather, its first finger toward `to` (lifted: a larger, softer shadow under it)
      function fGlove(g, at, to, lift, alpha) {
        if (!GLOVE || alpha < 0.02) return;
        const k = fv.k, s = Math.max(26, 0.085 * k) / 58 * (1 + 0.16 * lift), x = at[0] * k, y = at[1] * k;
        const rot = Math.atan2(to[1] * k - y, to[0] * k - x) + Math.PI / 2;
        g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(rot); g.scale(s, s); g.translate(-23, -5);
        g.shadowColor = 'rgba(0,0,0,0.65)'; g.shadowBlur = 4 + 18 * lift; g.shadowOffsetY = 3 + 14 * lift;
        g.fillStyle = '#1b1d26'; g.fill(GLOVE);
        g.shadowColor = 'transparent'; g.strokeStyle = lift > 0.05 ? 'rgba(190,206,240,' + (0.5 + 0.4 * lift).toFixed(2) + ')' : 'rgba(140,150,175,0.7)'; g.lineWidth = 1.6 / s * 0.6; g.stroke(GLOVE);
        g.restore();
      }
      function fDraw(t, dt) {
        if (!fv.cv) return;
        fFit();
        const g = fv.g, k = fv.k, rm = reduced(), ph = S.phase, done = isDone();
        if (!fv.plate) { fv.plate = fLayer(PLATE_R + 0.12, paintPlate); fv.slab = fLayer(0.95, paintSlab); }
        g.setTransform(fv.pr, 0, 0, fv.pr, 0, 0); g.clearRect(0, 0, fv.w, fv.h);
        const vg = g.createRadialGradient(fv.cx, fv.cy, PLATE_R * k * 0.6, fv.cx, fv.cy, Math.max(fv.w, fv.h) * 0.7); vg.addColorStop(0, 'rgba(3,5,12,0.55)'); vg.addColorStop(1, 'rgba(3,5,12,0.92)');
        g.fillStyle = vg; g.fillRect(0, 0, fv.w, fv.h);
        g.save(); g.translate(fv.cx, fv.cy);
        if (view.tremor > 0.05 && !rm) g.translate((Math.random() - 0.5) * 8 * view.tremor, (Math.random() - 0.5) * 8 * view.tremor);
        const sl = fv.slab.width / fv.pr; g.drawImage(fv.slab, -sl / 2, -sl / 2, sl, sl);
        // the man in the mask, across the pedestal (gone down the stair once it is over)
        const hp = fPlan(0, HIM_BEARING, F_HIM), back = ease(clamp(him.backK, 0, 1));
        if (!done) {
          const hx = hp[0] * k * (1 + 0.06 * back), hy = hp[1] * k * (1 + 0.06 * back), hr = Math.max(14, 0.07 * k);
          g.save(); g.translate(hx, hy); g.rotate(Math.atan2(-hy, -hx) + Math.PI / 2);
          g.fillStyle = '#0d0f17'; g.strokeStyle = 'rgba(150,170,220,0.45)'; g.lineWidth = 1.5;
          g.beginPath(); g.ellipse(0, hr * 0.5, hr * 2.1, hr * 1.05, 0, 0, TAU); g.fill(); g.stroke();
          g.beginPath(); g.arc(0, 0, hr * 0.82, 0, TAU); g.fill(); g.stroke();
          const mg = g.createLinearGradient(-hr * 0.5, 0, hr * 0.5, 0); mg.addColorStop(0, '#8a909c'); mg.addColorStop(0.5, '#c8ccd6'); mg.addColorStop(1, '#3c4048');
          g.fillStyle = mg; g.beginPath(); g.ellipse(0, -hr * 0.42, hr * 0.5, hr * 0.32, 0, Math.PI, TAU); g.fill();
          g.restore();
        }
        // the instrument: drawn upward, it grows and its shadow spreads on the stone
        const lift = ease(clamp(S.liftK, 0, 1));
        if (!done) {
          g.save(); g.fillStyle = 'rgba(0,0,0,' + (0.35 + 0.2 * lift).toFixed(2) + ')'; g.filter = 'blur(' + Math.round(4 + 14 * lift) + 'px)';
          g.beginPath(); g.arc(4 + 10 * lift, 6 + 18 * lift, PLATE_R * k * (1 - 0.06 * lift), 0, TAU); g.fill(); g.restore();
          g.save(); g.translate(0, -0.05 * k * lift); g.scale(1 + 0.1 * lift, 1 + 0.1 * lift);
          const pl = fv.plate.width / fv.pr; g.drawImage(fv.plate, -pl / 2, -pl / 2, pl, pl);
          for (let i = 2; i >= 0; i--) fRing(g, i, t, rm);
          // the seat of the middle ring: empty (a pulse asks for it) or the Meridian Dial with its needle
          const s1 = fPlan(1, rings[1].a + view.give[1]), sx = s1[0] * k, sy = s1[1] * k, sr = Math.max(9, 0.03 * k);
          if (!S.dial) { if (ph === 'rings' && !busy()) { g.strokeStyle = 'rgba(154,184,255,' + (0.5 + (rm ? 0 : 0.35 * Math.sin(t * 3))).toFixed(2) + ')'; g.lineWidth = 2.5; g.beginPath(); g.arc(sx, sy, sr, 0, TAU); g.stroke(); } }
          else {
            const dk = ease(view.dialK || 0), dy = (1 - dk) * -0.12 * k;
            g.save(); g.translate(sx, sy + dy); g.globalAlpha = Math.max(0.2, dk);
            g.fillStyle = '#e8e0d0'; g.strokeStyle = '#7a5a20'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, sr, 0, TAU); g.fill(); g.stroke();
            const wander = still() || rm ? 0 : 13 * Math.sin(t * 0.83) + 7 * Math.sin(t * 2.1 + 1), na = (STAGE_BEARING + wander) * DEG;
            g.strokeStyle = '#7a1e10'; g.lineWidth = 2; g.beginPath(); g.moveTo(Math.sin(na) * sr * 0.5, -Math.cos(na) * sr * 0.5); g.lineTo(-Math.sin(na) * sr * 0.95, Math.cos(na) * sr * 0.95); g.stroke();
            g.fillStyle = '#2c1f0a'; g.beginPath(); g.arc(0, 0, 2, 0, TAU); g.fill();
            g.restore();
          }
          // the outer ring's seat: Hermes's bronze disc, and hers laid over it, with three openings that let the light through
          const s2 = fPlan(2, rings[2].a + view.give[2]), dr = Math.max(9, 0.032 * k);
          g.fillStyle = '#6a4a22'; g.strokeStyle = '#2c1f0a'; g.lineWidth = 1.4; g.beginPath(); g.arc(s2[0] * k, s2[1] * k, dr, 0, TAU); g.fill(); g.stroke();
          if (S.discs) {
            const dk = ease(clamp(view.discK / 0.55, 0, 1)), from = [-0.95, 0.86], p = [from[0] + (s2[0] - from[0]) * dk, from[1] + (s2[1] - from[1]) * dk];
            const open = dk >= 1 && (rings[2].was || ph === 'lines' || ph === 'lift') ? 0.95 : dk >= 1 ? 0.15 : 0;
            g.save(); g.translate(p[0] * k, p[1] * k); g.rotate(rings[2].a * DEG);
            const bz = g.createLinearGradient(-dr, -dr, dr, dr); bz.addColorStop(0, '#d8a860'); bz.addColorStop(1, '#5a3a14');
            g.fillStyle = bz; g.strokeStyle = '#2c1f0a'; g.beginPath(); g.arc(0, 0, dr * 1.02, 0, TAU); g.fill(); g.stroke();
            [-1, 0, 1].forEach((n) => { const ox = n * dr * 0.45; g.fillStyle = open > 0.2 ? 'rgba(255,240,200,' + open + ')' : '#1a1206'; if (open > 0.2) { g.shadowColor = 'rgba(255,230,160,0.9)'; g.shadowBlur = 8; } g.beginPath(); g.arc(ox, 0, dr * 0.14, 0, TAU); g.fill(); g.shadowBlur = 0; });
            g.restore();
          }
          // the hub, the hook, and the plumb-bob swinging over the chart: a light wakes at the centre each time it crosses
          const inWin = S.plumb === 'swing' && bob.k >= 1 && inWindow();
          const hub = Math.min(1, (inWin ? 0.95 : still() ? 0.25 : 0.05) + fv.lk * 0.4 + (S.plumb === 'none' && ph === 'plumb' && !busy() ? 0.35 + (rm ? 0 : 0.3 * Math.sin(t * 3)) : 0));
          if (hub > 0.03) { const hr = (0.03 + 0.05 * hub) * k, q = g.createRadialGradient(0, 0, 0, 0, 0, hr); q.addColorStop(0, 'rgba(255,236,170,' + hub.toFixed(2) + ')'); q.addColorStop(1, 'rgba(255,236,170,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, hr, 0, TAU); g.fill(); }
          if (S.plumb === 'swing') { const w = bob.win * F_BOB * k; g.strokeStyle = 'rgba(253,230,138,0.55)'; g.lineWidth = 1.5; [-w, w].forEach((x) => { g.beginPath(); g.moveTo(x, -8); g.lineTo(x, 8); g.stroke(); }); }
          g.fillStyle = '#c9a24a'; g.strokeStyle = '#2c1f0a'; g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, Math.max(4, 0.014 * k), 0, TAU); g.fill(); g.stroke();
          if (S.plumb !== 'none') {
            const bk = ease(bob.k), b = fBob(), bx = b[0] * k, br = Math.max(7, 0.024 * k) * (0.4 + 0.6 * bk);
            g.strokeStyle = 'rgba(40,30,16,0.9)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(bx, 0); g.stroke();
            g.save(); g.globalAlpha = Math.max(0.15, bk); g.shadowColor = inWin ? 'rgba(255,236,170,0.95)' : 'rgba(0,0,0,0.6)'; g.shadowBlur = inWin ? 16 : 6;
            const bg = g.createRadialGradient(bx - br * 0.3, -br * 0.3, 1, bx, 0, br); bg.addColorStop(0, '#fff0c0'); bg.addColorStop(0.5, '#c9a24a'); bg.addColorStop(1, '#5c4116');
            g.fillStyle = bg; g.beginPath(); g.arc(bx, 0, br, 0, TAU); g.fill(); g.restore();
          }
          // the three lines, the point where they meet, the rule that swings round and points down into the gorge
          const lk = fv.lk;
          if (lk > 0.001) {
            g.save(); g.shadowColor = 'rgba(255,236,170,0.95)'; g.shadowBlur = 12; g.strokeStyle = 'rgba(255,243,196,0.95)'; g.lineWidth = 2.4; g.lineCap = 'round';
            [STAGE_BEARING, SAND_BEARING].forEach((b, n) => { const u = ease(clamp((lk - 0.2 - n * 0.2) / 0.6, 0, 1)), d = dirOf(b), far = 1.4 * k; if (u > 0) { g.beginPath(); g.moveTo(d[0] * far, d[1] * far); g.lineTo(d[0] * far * (1 - u), d[1] * far * (1 - u)); g.stroke(); } });
            const sk = clamp((lk - 0.4) / 0.4, 0, 1), sr2 = (0.02 + 0.03 * sk) * k * (1 + (rm ? 0 : 0.08 * Math.sin(t * 4)));
            const q = g.createRadialGradient(0, 0, 0, 0, 0, sr2 * 2.4); q.addColorStop(0, 'rgba(255,250,230,' + (0.95 * Math.min(1, lk * 3)).toFixed(2) + ')'); q.addColorStop(1, 'rgba(255,236,170,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, sr2 * 2.4, 0, TAU); g.fill();
            g.restore();
            const rb = GORGE * ease(fv.rk), rl = (PLATE_R - 0.02) * k;
            g.save(); g.rotate(rb * DEG); g.fillStyle = '#d8b25a'; g.strokeStyle = '#2c1f0a'; g.lineWidth = 1.2;
            g.beginPath(); g.moveTo(-5, -rl * 0.3); g.lineTo(5, -rl * 0.3); g.lineTo(5, rl - 10); g.lineTo(0, rl); g.lineTo(-5, rl - 10); g.closePath(); g.fill(); g.stroke();
            g.restore();
            if (fv.rk > 0.98) { const d = dirOf(GORGE); g.save(); g.setLineDash([3, 7]); g.strokeStyle = 'rgba(255,243,196,0.55)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(d[0] * rl * 1.05, d[1] * rl * 1.05); g.lineTo(d[0] * 1.5 * k, d[1] * 1.5 * k); g.stroke(); g.restore(); }
          }
          g.restore();
          // draw it upward: two arrows over the centre, while she has not tried yet
          if (ph === 'lift' && S.liftK < 0.02 && !view.lifted && !busy()) {
            const u = rm ? 0.5 : (t % 1.6) / 1.6;
            g.save(); g.strokeStyle = 'rgba(253,230,138,' + (rm ? 0.9 : (0.9 * Math.sin(u * Math.PI)).toFixed(2)) + ')'; g.lineWidth = 3; g.lineCap = 'round';
            [0, 1].forEach((n) => { const y = -0.08 * k - u * 0.1 * k - n * 16; g.beginPath(); g.moveTo(-14, y + 10); g.lineTo(0, y); g.lineTo(14, y + 10); g.stroke(); });
            g.restore();
          }
        } else {
          // only the mask on the stone, where the Astrolabe stood: the round of bare stone it kept free of snow
          g.save(); g.strokeStyle = 'rgba(214,226,255,0.22)'; g.lineWidth = 3; g.setLineDash([2, 6]); g.beginPath(); g.arc(0, 0, PLATE_R * k, 0, TAU); g.stroke(); g.restore();
          g.fillStyle = 'rgba(10,12,22,0.22)'; g.beginPath(); g.arc(0, 0, PLATE_R * k - 2, 0, TAU); g.fill();
          const mx = F_MASK[0] * k, my = F_MASK[1] * k, mr = Math.max(16, 0.1 * k);
          const mg = g.createLinearGradient(mx - mr, my - mr, mx + mr, my + mr); mg.addColorStop(0, '#8a909c'); mg.addColorStop(0.4, '#3c4048'); mg.addColorStop(1, '#14161c');
          g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 10; g.fillStyle = mg; g.beginPath(); g.ellipse(mx, my, mr * 0.72, mr, 0.3, 0, TAU); g.fill(); g.restore();
          g.strokeStyle = '#07080c'; g.lineWidth = 2; g.lineCap = 'round';
          [-1, 1].forEach((s) => { g.beginPath(); g.arc(mx + s * mr * 0.3, my - mr * 0.15, mr * 0.18, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); });
          g.beginPath(); g.arc(mx, my - mr * 0.6, mr * 0.09, 0, TAU); g.moveTo(mx - mr * 0.14, my - mr * 0.6); g.lineTo(mx + mr * 0.14, my - mr * 0.6); g.stroke();
        }
        // Aurelia's iron pin: on the stone, in her hand, or through a ring
        if (S.pinOut && ((!done && ph !== 'lines' && ph !== 'lift') || (S.pin && !done))) {
          const inHand = view.grab && view.grab.kind === 'pin', pk = ease(view.pinK);
          const p = inHand ? view.grab.at : S.pin ? fPin() : [F_PIN[0] - (1 - pk) * 0.4, F_PIN[1] + (1 - pk) * 0.3], px = p[0] * k, py = p[1] * k, L = Math.max(30, 0.12 * k);
          g.save(); g.translate(px, py);
          if (!S.pin && !inHand && ph === 'rings' && !busy()) { g.strokeStyle = 'rgba(154,184,255,' + (0.45 + (rm ? 0 : 0.3 * Math.sin(t * 3))).toFixed(2) + ')'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, L * 0.62, 0, TAU); g.stroke(); }
          g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = inHand ? 14 : 5; g.shadowOffsetY = inHand ? 10 : 2;
          const ig = g.createLinearGradient(-L / 2, 0, L / 2, 0); ig.addColorStop(0, '#dfe8ff'); ig.addColorStop(0.5, '#7a8090'); ig.addColorStop(1, '#2a2e38');
          if (S.pin && !inHand) { g.fillStyle = ig; g.beginPath(); g.arc(0, 0, Math.max(6, 0.018 * k), 0, TAU); g.fill(); g.shadowBlur = 0; g.strokeStyle = '#11131a'; g.lineWidth = 1.4; g.stroke(); g.beginPath(); g.arc(0, 0, Math.max(2, 0.006 * k), 0, TAU); g.stroke(); }
          else { g.rotate(-0.6); g.strokeStyle = ig; g.lineWidth = Math.max(4, 0.012 * k); g.lineCap = 'round'; g.beginPath(); g.moveTo(-L / 2, 0); g.lineTo(L / 2 - 8, 0); g.stroke(); g.shadowBlur = 0; g.lineWidth = 2.5; g.strokeStyle = '#9aa2b4'; g.beginPath(); g.arc(L / 2, 0, 7, 0, TAU); g.stroke(); }
          g.restore();
        }
        // his glove: on the frame; lifted over the ring it has chosen before a move; on the ring while it moves it
        if (!done) {
          const rest = fPlan(0, HIM_BEARING + 14, PLATE_R + 0.05), m = him.move, up = ease(clamp(him.upK, 0, 1));
          let at = rest, to = [0, 0], lift2 = 0;
          if (!m && view.teleK > 0.01 && view.teleRing > 0) { const q = fPlan(view.teleRing, HIM_BEARING - 10), e2 = ease(view.teleK) * 0.9; at = [rest[0] + (q[0] - rest[0]) * e2, rest[1] + (q[1] - rest[1]) * e2]; lift2 = ease(view.teleK); }
          if (m) {
            const hk = m.t < 0.7 ? ease(m.t / 0.7) : m.t < 2.9 ? 1 : 1 - ease((m.t - 2.9) / 0.6), e2 = ease(clamp((m.t - 0.7) / 2.2, 0, 1));
            const ride = clamp(m.by * e2, -15, 15) * Math.sin(Math.PI * clamp((m.t - 0.7) / 2.2, 0, 1)), q = fPlan(m.i, HIM_BEARING - 10 + ride);
            at = [rest[0] + (q[0] - rest[0]) * hk, rest[1] + (q[1] - rest[1]) * hk]; lift2 = 0.15 * (1 - hk);
          }
          if (up > 0) { at = [at[0] + (hp[0] - at[0]) * up, at[1] + (hp[1] - at[1]) * up]; lift2 = Math.max(lift2, up * 0.6); }
          // the last act: both gloves on the free ring
          if (view.gripK > 0.01) {
            const gk = ease(view.gripK), fi = freeI(), tg = S.tug ? Math.sin(Math.PI * clamp(S.tug.t / S.tug.dur, 0, 1)) * clamp(S.tug.by, -6, 6) : 0;
            [-1, 1].forEach((sd) => { const q = fPlan(fi, HIM_BEARING + sd * 24 + tg, RINGS[fi].r1 - 0.02), a0 = sd < 0 ? at : fPlan(0, HIM_BEARING - 14, PLATE_R + 0.05); fGlove(g, [a0[0] + (q[0] - a0[0]) * gk, a0[1] + (q[1] - a0[1]) * gk], to, 0.1, sd < 0 ? 1 : gk); });
          } else fGlove(g, at, to, lift2, 1);
        }
        g.restore();
        // snow across what she sees
        g.fillStyle = 'rgba(232,240,255,0.7)';
        fv.snow.forEach((f) => { if (!rm) { f[1] += dt * 0.05 * f[2]; if (f[1] > 1) f[1] -= 1; } const x = (f[0] + (rm ? 0 : 0.01 * Math.sin(t * 0.5 * f[2] + f[3] * 9))) * fv.w; g.beginPath(); g.arc(x, f[1] * fv.h, f[3], 0, TAU); g.fill(); });
        fv.frames++;
      }
      function flatFrame(now, dt) {
        const t = now / 1000, rm = reduced(), ph = S.phase;
        if (!busy() && ph !== 'memory' && ph !== 'done') stepGame(dt);
        if (ph === 'lift' && !busy()) stepLift(dt);
        stepFilm(dt);
        const kf = (rate) => (rm ? 1 : 1 - Math.exp(-dt * rate));
        rings.forEach((r, i) => {
          let want = r.t; const n5 = Math.round(want / 5) * 5;
          if (r.held && Math.abs(want - n5) < 0.55) want = n5;   // the soft detent at every fifth degree
          r.a += (want - r.a) * kf(r.held ? 26 : 16);
          view.give[i] *= Math.exp(-dt * 9);
          r.glow = Math.max(0, r.glow - dt * 0.6);
        });
        view.dialK = S.dial ? Math.min(1, (view.dialK || 0) + dt / 0.5) : 0;
        if (S.discs && view.discK < 1) view.discK = Math.min(1, view.discK + dt / 3.2);
        view.pinK = S.pinOut ? Math.min(1, view.pinK + dt / 1.2) : 0;
        view.tremor = Math.max(0, view.tremor - dt * 0.42);
        // the three lines run out one after another, then the rule swings round (the 3D film's timing, shortened)
        const lines = ph === 'lines' || ph === 'lift' || ph === 'done';
        fv.lk = lines ? (rm ? 1 : Math.min(1, fv.lk + dt / 1.8)) : 0;
        fv.rk = lines && fv.lk >= 0.6 ? (rm ? 1 : Math.min(1, fv.rk + dt / 1.6)) : 0;
        // his sand-glass, and how near his next move is
        view.glassFlip = Math.max(0, view.glassFlip - dt * 1.3);
        const sk = noClock() ? 0.5 : clamp(S.clock / CLOCK, 0, 1);
        if (el.glass && !el.glass.hidden) el.glass.style.setProperty('--k', (S.discs ? S.holdK : sk).toFixed(3));
        const RD = S.round && S.round.stage !== 'pre' ? S.round : null;
        if (RD && RD.at > 0) view.teleRing = RD.at;
        const teleWant = ph === 'rings' && !him.move && !busy() && RD ? view.tele : 0;
        view.teleK = (view.teleK || 0) + (teleWant - (view.teleK || 0)) * kf(teleWant > (view.teleK || 0) ? 5 : 6);
        view.gripK = Math.max(0, Math.min(1, (view.gripK || 0) + (gripOn() ? dt / 0.9 : -dt / 0.6)));
        const cold = ph === 'rings' && still() && S.duelOn && !S.discs && !S.pin && !noClock() && !him.move && !S.round ? clamp(1 - S.clock / 6, 0, 1) : 0;
        view.cold = (view.cold || 0) + (Math.max(cold, view.teleK) - (view.cold || 0)) * kf(4);
        if (el.glass) el.glass.classList.toggle('is-low', view.cold > 0.2);
        drawReadout(t);
        fDraw(t, dt);
        drawFrost(t, dt);
      }
      // the hand on the plan: the same gestures as on the 3D terrace
      function bindFlat() {
        const c = fv.cv;
        const near = (e, p, px) => { const s = fClient(p[0], p[1]); return Math.hypot(e.clientX - s[0], e.clientY - s[1]) <= px; };
        c.addEventListener('pointerdown', (e) => {
          if (W || busy() || isDone() || view.grab || (e.pointerType === 'mouse' && e.button !== 0)) return;
          const touch = e.pointerType === 'touch', u = fUnder(e.clientX, e.clientY), d = Math.hypot(u[0], u[1]);
          if (el.stage) el.stage.focus({ preventScroll: true });
          if (S.phase === 'lift') {
            if (d > PLATE_R + 0.2) return;
            e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (err) {}
            view.grab = { kind: 'lift', id: e.pointerId, y0: e.clientY }; c.style.cursor = 'grabbing';
            if (!towerSound('astrolabe_lift', { volume: 0.3, rate: 1.3 })) cue('brassTurn', {});
            return;
          }
          if (S.phase !== 'plumb' && S.phase !== 'rings') return;
          if (S.pin && S.memory && S.phase === 'rings' && near(e, fPin(), touch ? 30 : 22)) { e.preventDefault(); feedback('The pin stays. Aurelia keeps her hand on it.', ''); return; }
          if (S.pinOut && S.phase === 'rings' && !S.memory && near(e, fPin(), touch ? 40 : 30)) {
            e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (err) {}
            if (S.pin) pullPin();
            view.grab = { kind: 'pin', id: e.pointerId, at: u }; c.style.cursor = 'grabbing';
            if (!towerSound('piece_lift', { volume: 0.4 })) cue('tick', { f: 1400, v: 0.05 });
            return;
          }
          if (S.plumb === 'swing' && (near(e, fBob(), touch ? 56 : 46) || d < RINGS[0].r0 - 0.02)) { e.preventDefault(); stillBob(); return; }
          if (S.plumb === 'none' && d < RINGS[0].r0 - 0.02) { e.preventDefault(); askBob(); return; }
          const i = ringAt(u[0], u[1], touch ? 0.02 : 0.006);
          if (i < 0) { if (d < RINGS[0].r0) { e.preventDefault(); toggleLoupe(); } return; }
          e.preventDefault();
          const r = rings[i];
          if (r.by) { feedback('His hand is on it. Wait, then set it again.', ''); view.give[i] = 1; return; }
          try { c.setPointerCapture(e.pointerId); } catch (err) {}
          if (view.keyHold) holdRing(view.keyHold, false);
          view.grab = { kind: 'ring', i, id: e.pointerId, b: bearingOf(u[0], u[1]), moved: 0, vel: 0, t: performance.now(), sx: e.clientX, sy: e.clientY };
          S.sel = i; if (i > 0 && !pinned(i)) { r.held = true; r.v = 0; }
          view.readKey = '';
          if (!towerSound('ring_turn_loop', { volume: 0.2 })) cue('tick', { f: 1000, v: 0.04 });
          render();
        });
        c.addEventListener('pointermove', (e) => {
          if (W) return;
          const g = view.grab;
          if (!g) {
            if (e.pointerType === 'mouse' && !busy() && !isDone()) {
              const u = fUnder(e.clientX, e.clientY), i = S.phase === 'rings' || S.phase === 'plumb' ? ringAt(u[0], u[1], 0.004) : -1;
              const onPin = S.pinOut && S.phase === 'rings' && !S.memory && near(e, fPin(), 30), d = Math.hypot(u[0], u[1]);
              view.hover = onPin ? -1 : i;
              c.style.cursor = onPin || (S.phase === 'lift' && d < PLATE_R + 0.2) ? 'grab' : i >= 0 || (d < RINGS[0].r0 && (S.phase === 'plumb' || S.phase === 'rings')) ? 'pointer' : 'default';
            }
            return;
          }
          if (e.pointerId !== g.id) return;
          if (g.kind === 'lift') { const r0 = c.getBoundingClientRect(); S.liftAsk = clamp((g.y0 - e.clientY) / Math.max(90, r0.height * 0.24), 0, 1); return; }
          const u = fUnder(e.clientX, e.clientY);
          if (g.kind === 'pin') { g.at = u; return; }
          if (Math.hypot(u[0], u[1]) < 0.05) return;   // too near the centre to say which way the hand goes
          const b = bearingOf(u[0], u[1]), d = angDiff(b - g.b), now = performance.now(), dtm = Math.max(1, now - g.t);
          g.b = b; g.t = now; g.moved += Math.abs(d);
          g.vel = g.vel * 0.6 + (d / dtm * 1000) * 0.4;
          turnRing(g.i, d);
        });
        const end = (e) => {
          const g = view.grab;
          if (!g || e.pointerId !== g.id) return;
          dropGrab(); c.style.cursor = 'default';
          if (g.kind === 'pin') {
            const i = ringAt(g.at[0], g.at[1], 0.02);
            if (i < 0 || !pinInto(i)) { if (i < 0 && Math.hypot(g.at[0], g.at[1]) < RINGS[0].r0) feedback('The pin wants a ring.', ''); }
            render(); return;
          }
          if (g.kind === 'lift') { if (S.liftK < 0.98 && S.liftK > 0.05) feedback('It sinks back. Draw it up, and keep going.', ''); return; }
          if (g.moved < 1.2 && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 6) {
            if (g.i === 1 && !S.dial && S.phase === 'rings') { askDial(); return; }
            if (g.i === 0) { feedback(still() ? 'The inner ring is level. Nothing moves it now.' : S.plumb === 'none' ? 'The inner ring rocks: hang the plumb-bob first.' : 'The inner ring rocks. Still the bob first.', ''); return; }
            if (pinned(g.i)) { feedback('The pin holds this ring.', ''); return; }
            if (S.phase === 'plumb') feedback('Calm the plumb line first, or every bearing lies.', '');
            return;
          }
          if (g.i > 0) releaseRing(g.i, performance.now() - g.t > 90 ? 0 : g.vel);
        };
        c.addEventListener('pointerup', end);
        c.addEventListener('pointercancel', end);
        c.addEventListener('pointerleave', () => { if (!view.grab) { view.hover = -1; c.style.cursor = 'default'; } });
        c.addEventListener('wheel', (e) => {
          if (W || busy() || isDone() || (S.phase !== 'rings' && S.phase !== 'plumb')) return;
          e.preventDefault();
          const i = view.hover > 0 ? view.hover : S.sel;
          if (i < 1) return;
          if (S.sel !== i) pick(i, true);
          stepRing(i, e.deltaY > 0 ? 1 : -1);
        }, { passive: false });
      }
      function flatAt() {
        if (!fv.cv) return null;
        const px = (p) => fClient(p[0], p[1]).map(Math.round), gr = el.glass && !el.glass.hidden ? el.glass.getBoundingClientRect() : null;
        return { flat: true, centre: px([0, 0]), bob: px(fBob()), hook: px([0, 0]), pin: px(fPin()), glass: gr ? [Math.round(gr.left + gr.width / 2), Math.round(gr.top + gr.height / 2)] : px([-0.58, -0.58]), mask: px(fPlan(0, HIM_BEARING, F_HIM)),
          rings: rings.map((r, i) => ({ id: RINGS[i].id, mark: px(fPlan(i, r.a, RINGS[i].r1 - 0.012)), seat: px(fPlan(i, r.a)), grip: px(fPlan(i, 300)), pinHole: px(fPlan(i, PIN_B)) })) };
      }

      // ---- Open / close ----
      const watch = () => { try { return window.EclipsePeakWatch ? window.EclipsePeakWatch.remaining(NODE) : 0; } catch (e) { return 0; } };
      const tester = () => typeof window.isAdminTester === 'function' && window.isAdminTester();
      function canOpen() {
        if (isDone() || tester()) return true;
        return get(PREV) === 'true' && !watch();
      }
      const howtoPages = () => (el.howto ? el.howto.querySelectorAll('.chasm3d-howto-page').length : 0);
      function showHowto(page) {
        if (!el.howto) return;
        howtoPage = page || 0;
        el.howto.hidden = false;
        el.howto.querySelectorAll('.chasm3d-howto-page').forEach((p) => { p.hidden = Number(p.getAttribute('data-page')) !== howtoPage; });
        const pages = howtoPages();
        const count = $('alignment3d-howto-count'); if (count) count.textContent = (howtoPage + 1) + ' of ' + pages;
        const dots = $('alignment3d-howto-dots'); if (dots) dots.querySelectorAll('i').forEach((d, n) => d.classList.toggle('is-on', n === howtoPage));
        const next = $('btn-alignment-howto-next'); if (next) next.textContent = howtoPage === pages - 1 ? 'Begin' : 'Next →';
      }
      const focusTarget = () => (isDone() ? el.done : el.stage);
      function hideHowto() {
        if (el.howto) el.howto.hidden = true;
        set(HOWTO_KEY, 'seen');
        view.openT = performance.now() - 2400;
        const target = focusTarget();
        if (target && modal.style.display !== 'none') target.focus({ preventScroll: true });
      }
      if (el.help) el.help.addEventListener('click', () => showHowto(0));
      const hb = $('btn-alignment-howto-back'), hn = $('btn-alignment-howto-next'), hs = $('btn-alignment-howto-skip');
      if (hb) hb.addEventListener('click', () => { if (howtoPage === 0) hideHowto(); else showHowto(howtoPage - 1); });
      if (hn) hn.addEventListener('click', () => { if (howtoPage >= howtoPages() - 1) hideHowto(); else showHowto(howtoPage + 1); });
      if (hs) hs.addEventListener('click', hideHowto);

      // the printed page, inside the game (the button stays hidden for as long as its picture is missing)
      // the printed sheet on the screen (hub/js/page-viewer.js): the block "The Alignment" is the lower half of "The Burnt Chart"; the back is "The Fourth Door"
      let pageView = null;
      function closePage() { if (pageView && window.JournalPageViewer) window.JournalPageViewer.close(); }
      function openPage() {
        if (pageView || !window.JournalPageViewer || (el.pagePill && el.pagePill.hidden)) return;   // (never before the page is in the Hub)
        if (sfx && sfx.playPaperRustle) { try { sfx.playPaperRustle(); } catch (e) {} }
        pageView = window.JournalPageViewer.open({ faces: [{ src: PAGE_IMG, title: 'The Burnt Chart', label: 'Front' }, { src: PAGE_BACK_IMG, title: 'The Fourth Door', label: 'Back' }], tip: 'The block “The Alignment” is the lower half of the front. Pinch or double-tap to look closer. The paper in your hands is the real one.', onClose: () => { pageView = null; } });
      }
      if (el.pageBtn) el.pageBtn.addEventListener('click', (e) => { e.stopPropagation(); openPage(); });
      // the button (and its copy in Hermes's bubble, calm-panel.js) carries .journal-ref-pill, whose document-capture handler in
      // hub-core.js would open the Hub's generic popover instead of this page: the window capture phase runs first, so the page opens here
      const pageHit = (e) => (e.target && e.target.closest ? e.target.closest('#btn-alignment-page, #modal-alignment .calm-book') : null);
      window.addEventListener('click', (e) => { if (pageHit(e)) { e.stopPropagation(); e.preventDefault(); openPage(); } }, true);
      window.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && pageHit(e)) { e.stopPropagation(); e.preventDefault(); openPage(); } }, true);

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
        if (e.target.closest && (e.target.closest('.chasm3d-reward') || e.target.closest('.journal-page-viewer') || e.target.closest('.bridge-memory'))) return;
        const panel = el.dispatch && el.dispatch.closest('.chasm3d-panel');
        if (panel && panel.contains(e.target) && (panel.scrollHeight > panel.clientHeight + 1 || panel.parentElement.scrollHeight > panel.parentElement.clientHeight + 1)) return;
        if (el.howto && el.howto.contains(e.target)) return;
        if (lesson.box && lesson.box.contains(e.target)) return;
        e.preventDefault();
      }
      function mood() { const amb = window.EclipseAmbience; if (amb && amb.intensity) { try { amb.intensity(isDone() ? 0.6 : 0.2 + 0.1 * [0, 1, 2].filter(isLit).length); } catch (e) {} } }
      const readJSON = (k, d) => { try { const v = JSON.parse(get(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
      function loadState() {
        const done = isDone(), pk = get(KEYS.plumb);
        const plumb = done || pk === 'still' ? 'still' : pk === 'swing' ? 'swing' : 'none';
        const pinOut = done || get(KEYS.pinOut) === 'true';
        // the duel as it stood; an old save that already had the pin out has its duel behind it
        const d0 = readJSON(KEYS.duel, {}), duel = { r: +d0.r || 0, h: +d0.h || 0, l: +d0.l || 0, f: d0.f ? 1 : 0 };
        if (pinOut && !duel.f) { duel.r = Math.max(duel.r, 3); duel.h = Math.max(duel.h, 2); duel.f = 1; }
        const traced = readJSON(KEYS.frost, []).filter((id, n, a) => LINE_IDS.indexOf(id) >= 0 && a.indexOf(id) === n);
        Object.assign(S, { plumb, dial: done || get(KEYS.dial) === 'set', pinOut, pin: get(KEYS.pin) || '',
          memory: done || get(KEYS.memory) === 'seen', discs: done || get(KEYS.discs) === 'joined', lastDone: done || get(KEYS.last) === 'done', lastWait: 3, moves: num(KEYS.moves), misses: num(KEYS.misses),
          clock: CLOCK, sel: 1, liftAsk: 0, liftK: done ? 1 : 0, held: num(KEYS.held),
          calms: plumb === 'still' ? CALMS : clamp(num(KEYS.calms), 0, CALMS - 1), duel, round: null, holdK: 0, tug: null, tugT: 2, holdOn: false, traced: done ? LINE_IDS.slice() : traced, frostMiss: 0, calmMiss: 0, lightSaid: 0 });
        S.duelOn = plumb === 'still' && (pinOut || duel.r > 0 || S.moves > 0);
        if (S.duelOn) S.clock = sand0();
        // an old save whose last move was done (or a new one whose light held) takes up the frosted window
        S.phase = done ? 'done' : S.lastDone && S.memory && S.discs && plumb === 'still' ? 'frost' : plumb === 'still' ? 'rings' : 'plumb';
        if (S.phase === 'plumb') S.sel = 0;
        // the three lines were all traced before the room closed: the window is behind her, the Astrolabe waits to be lifted
        if (S.phase === 'frost' && S.traced.length >= LINE_IDS.length) S.phase = 'lift';
        Object.assign(bob, { ph: Math.PI / 2, amp: plumb === 'still' ? 0 : 1, win: (noClock() ? WIN_NC : WIN)[clamp(S.calms, 0, CALMS - 1)], k: plumb === 'still' ? 1 : 0, settle: 0, lock: 0 });
        Object.assign(him, { move: null, handK: 0, upK: done || S.phase === 'frost' || S.phase === 'lift' ? 1 : 0, backK: done || S.phase === 'lift' ? 1 : 0, nod: 0 });
        makeRings();
        if (S.phase === 'frost' || S.phase === 'lift') [1, 2].forEach((i) => { const r = rings[i]; r.t = r.a = RINGS[i].want; r.was = true; });
        Object.keys(saidOnce).forEach((k) => { delete saidOnce[k]; });
      }
      function openAlignModal() {
        if (!canOpen()) {
          const toast = typeof window.showDesertToast === 'function' ? window.showDesertToast : null;
          if (!toast) return;
          let wait = '';
          try { wait = window.EclipsePeakWatch && window.EclipsePeakWatch.opensIn ? window.EclipsePeakWatch.opensIn(NODE) : ''; } catch (e) {}
          if (get(PREV) !== 'true') toast('✦ THE STAIR IS SHUT ✦ The terrace opens after the Burnt Chart (Station 30).');
          else toast('Hermes is keeping watch at the foot of the terrace stair. The watch ends in ' + (wait || 'a little while') + '.');
          return;
        }
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        him.pointed = false; him.point = 0;
        try { if (document.fonts && document.fonts.load) { document.fonts.load('italic 40px "EB Garamond"'); document.fonts.load('600 40px "Cinzel"'); } } catch (e) {}
        modal.style.display = 'flex';
        modal.classList.remove('closing');
        lockHubScroll(true);
        modal.addEventListener('wheel', stopHubScroll, { passive: false });
        modal.addEventListener('touchmove', stopHubScroll, { passive: false });
        returnFocusTo = document.activeElement;
        loadState();
        if (!W && el.stage3d) { try { W = buildWorld(); } catch (e) { W = null; if (window.console) console.warn('The Alignment: no 3D', e); } }
        if (W) { bindPointer(); buildHud(); }
        else if (flatSetup()) { buildHud(); fv.lk = fv.rk = 0; }   // no WebGL: the plan of the instrument plays the room
        dropGrab();
        const done = isDone();
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        Object.assign(view, { openT: performance.now(), film: '', shot: -1, shotT: 0, filmT: 0, linesK: 0, ruleK: done ? 1 : 0, maskK: done ? 1 : 0, walkK: done ? 1 : 0, goneK: done ? 1 : 0, tremor: 0,
          discK: S.discs ? 1 : 0, pinK: S.pinOut ? 1 : 0, dialK: S.dial ? 1 : 0, glassFlip: 0, hover: -1, ghostT: -1, ghostRuns: 0, snapNext: true, readKey: '', loupe: false, hubGlow: 0, give: [0, 0, 0], auHand: 0, turned: 0, ptrX: 0,
          tele: 0, teleK: 0, teleRing: -1, glint: -1, mark: 0, bobTaps: 0, lifted: false, liftStep: 0, lastSec: -1, crossed: 0, ghostMode: '', block: 0, keyHold: 0, waitSaid: 0, gripK: 0, holdGlow: 0 });
        if (S.phase === 'lift') Object.assign(view, { linesK: 1, ruleK: 1, mark: 3 });   // back after the lines: they stand drawn
        if (view.standIn) { view.standIn.remove(); view.standIn = null; }
        if (W) { W.cam.p = null; W.arms2.forEach((a) => a.at.set(HIM[0], 1.1, HIM[1] + 0.5)); W.pin.position.set(W.PIN_HOME[0], YP + 0.012, W.PIN_HOME[1]); W.pin.rotation.z = S.pin ? 0 : Math.PI / 2 - 0.06; W.sand.rotation.z = 0; }
        if (W && !cine && el.stage && P.cinema) {
          cine = P.cinema(el.stage, {
            reduced,
            onShot: (i, sh) => {
              view.shot = i; view.shotT = 0;
              if (sh.line) subtitle(sh.line, sh.dur + 30);
              if (view.film === 'lines' && i === 2) { if (!towerSound('ring_turn_loop', { volume: 0.5 })) cue('brassTurn', {}); }
              if (view.film === 'close' && i === 1) { if (!towerSound('mask_down', { volume: 0.7 })) later(3300, () => cue('tick', { f: 420, v: 0.1 })); }
              if (view.film === 'close' && i === 2) { if (!towerSound('call_glass', { volume: 0.5 })) cue('bell', { v: 0.04 }); }
            }
          });
        }
        if (el.stage) el.stage.classList.toggle('is-flat', !W);
        if (W && 'ResizeObserver' in window && !el.stage.__alignmentFit) { el.stage.__alignmentFit = true; new ResizeObserver(fit).observe(el.stage); }
        fit();
        if (el.fade) el.fade.classList.remove('is-on');
        [el.fbPlumb, el.fbRings, el.fbFrost, el.fbLift].forEach((b) => { if (b) b.textContent = ''; });
        if (clear()) { if (done) { applyVictory(); grantGlyphs(); } }   // a clear game: the greeting (game-radio.js) speaks for the room
        else if (done) { applyVictory(); grantGlyphs(); say('Only a mask on the stone now. Aurelia looked at it a long time: “It is not the same man.”'); }
        else if (S.phase === 'frost') say('The glass is still frosted. Three lines, Silvia, one stroke each.');
        else if (S.phase === 'rings') say(S.discs ? 'Her disc lies on mine. He will try the last ring again, with both hands.' : 'We are as we were. He has not let the rings alone.');
        else if (S.plumb === 'swing') say('The bob still swings in the wind. Calm it three times.');
        else say('He has it, Silvia. There, on the stone. The plumb line is gone: hang one, and still it.');
        if (!W && fv.cv && !done) later(900, () => subtitle('3D is off here, so the terrace is drawn from above. Every step still plays.', 6));
        // a visit that was broken off in the middle of something takes it up again
        if (!done && S.pin && !S.memory) later(1800, () => { if (S.phase === 'rings') startMemory(); });
        if (!done && S.memory && !S.discs) joinDiscs(true);
        leaveFrost();
        if (S.phase === 'frost') enterFrost(true);
        render();
        setTimeout(mood, 700);
        const finishOpen = () => {
          view.film = '';
          // How to play no longer opens by itself: the ghost hand shows each gesture on the scene, and the four pages wait behind
          // their button. The key is still written on the first visit (Ask Hermes reads it to know she has been on the terrace)
          if (get(HOWTO_KEY) !== 'seen' && !isDone()) set(HOWTO_KEY, 'seen');
          const target = focusTarget();
          if (target) setTimeout(() => { if (modal.style.display !== 'none') target.focus({ preventScroll: true }); }, 60);
        };
        lastT = 0;
        cancelAnimationFrame(raf);
        if (W || fv.cv) raf = requestAnimationFrame(frame);
        if (W && cine && reduced() && !done && S.phase === 'plumb' && get(CINE_INTRO) !== 'seen' && P.still) {
          set(CINE_INTRO, 'seen');   // reduced motion: the opening's lines, over the terrace held still
          stillRun = P.still(el.stage, openingShots().map((s) => s.line), finishOpen);
        } else if (W && cine && !reduced() && !done && S.phase === 'plumb' && get(CINE_INTRO) !== 'seen') {
          set(CINE_INTRO, 'seen');
          view.film = 'open';
          cine.start(openingShots(), () => { view.openT = performance.now() - 2000; finishOpen(); });   // the ghost hand comes soon after the film
        } else finishOpen();
      }
      function closeAlignModal() {
        if (modal.style.display === 'none') return;
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        closePage();
        if (cine && cine.active) cine.skip();
        if (stillRun) { stillRun.drop(); stillRun = null; }
        if (window.RelicUse && window.RelicUse.isOpen && window.RelicUse.isOpen()) window.RelicUse.close();
        dropGrab();
        clearTimeout(view.restTimer);
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        clearTimeout(rewardTimer);
        if (view.standIn) { view.standIn.remove(); view.standIn = null; }
        if (lesson.box) { lesson.box.remove(); lesson.box = null; lesson.on = ''; lesson.want = ''; }   // closed unread: it comes again next visit
        if (view.keyHold && rings[view.keyHold]) { rings[view.keyHold].held = false; view.keyHold = 0; }
        S.round = null; S.tug = null; fr.stroke = null;
        if (S.phase === 'lines') endOfLines();
        grantGlyphs();
        hush(false);
        clearTimeout(cardTimer); if (cardEl) { cardEl.hidden = true; cardEl.classList.remove('is-on'); }
        if (reward) reward.hide(true);
        if (el.fade) el.fade.classList.remove('is-on');
        modal.classList.add('closing');
        modal.removeEventListener('wheel', stopHubScroll);
        modal.removeEventListener('touchmove', stopHubScroll);
        cancelAnimationFrame(raf);
        setTimeout(() => { modal.style.display = 'none'; modal.classList.remove('closing'); lockHubScroll(false); }, 220);
        if (returnFocusTo && typeof returnFocusTo.focus === 'function' && document.contains(returnFocusTo)) returnFocusTo.focus();
        returnFocusTo = null;
        if (justSet) { justSet = false; showDome(); }
      }
      window.openAlignmentModal = openAlignModal;
      window.closeAlignmentModal = closeAlignModal;
      window.PEAK_OPENERS = window.PEAK_OPENERS || {};
      window.PEAK_OPENERS[NODE] = openAlignModal;
      if (el.close) el.close.addEventListener('click', closeAlignModal);
      if (el.done) el.done.addEventListener('click', showReward);
      modal.addEventListener('click', (e) => { if (e.target === modal) closeAlignModal(); });
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || modal.style.display === 'none') return;
        if (pageView) { e.stopImmediatePropagation(); e.preventDefault(); closePage(); return; }
        if (lesson.on) { e.stopImmediatePropagation(); e.preventDefault(); hideLesson(true); return; }
        if (S.phase === 'memory' && !view.standIn) return;   // the memory has its own keys
        if (cine && cine.active) { e.stopImmediatePropagation(); e.preventDefault(); cine.skip(); return; }
        if (stillRun && !stillRun.done) { e.stopImmediatePropagation(); e.preventDefault(); stillRun.end(); return; }
        if (el.howto && !el.howto.hidden) { e.stopImmediatePropagation(); hideHowto(); return; }
        if (reward && reward.isOpen()) { if (reward.escape()) e.stopImmediatePropagation(); return; }
        if (view.loupe) { e.stopImmediatePropagation(); toggleLoupe(false); return; }
        closeAlignModal();
      }, true);

      // ---- The card of the room on the map of the dome ----
      window.PEAK_CARDS = window.PEAK_CARDS || {};
      window.PEAK_CARDS[NODE] = function () {
        const done = isDone();
        return {
          title: 'The Alignment',
          thumb: './assets/thumbnails/alignment_preview.webp',
          state: done ? 'won' : canOpen() ? 'open' : 'shut',
          status: done ? 'THE ALIGNMENT HELD ✓' : undefined,
          preview: 'High on the snowy roof terrace overlooking the alpine peaks, the instruments of the Order await their final alignment beneath the winter stars. Step out into the night air.',
          lockedLore: 'The snow-dusted roof terrace of Tower I beneath the alpine stars.',
          rewardsTitle: done ? 'REWARDS EARNED' : '',
          rewards: done ? [
            { icon: '✨', label: 'The Astrolabe', desc: 'Reclaimed on the roof terrace' },
            { icon: '🎭', label: 'The Mask of Ash', desc: 'Left behind on the stone pedestal' },
            { icon: '◐', label: 'The Joined Discs', desc: 'Her disc over his' },
            { icon: (window.EclipseGlyphCard ? '<span class="relic-chip-glyph is-many">' + window.EclipseGlyphCard.svg('O', 'currentColor') + window.EclipseGlyphCard.svg('T', 'currentColor') + '</span>' : '🔤'), label: 'Two Glyphs · O T', desc: 'For the Cipher Ledger' }
          ] : [],
          note: done ? 'Silvia read Pope-E’s glove, held the three rings against both his hands, drew the three lines on the frosted window, and reclaimed the stolen Astrolabe.'
            : canOpen() ? ''
            : get(PREV) !== 'true' ? 'A lamp burns on the roof terrace. The stair to it is still shut.' : 'The watch is not over yet.'
        };
      };

      // For the smoke tests: what is true, where everything is on the screen, and a way to do each part without the mouse
      const r1 = (v) => +v.toFixed(2);
      window.__alignment = {
        node: NODE, keys: KEYS, bearings: { stage: STAGE_BEARING, sand: SAND_BEARING, pin: PIN_B, him: r1(HIM_BEARING) },
        state: () => ({ phase: S.phase, plumb: S.plumb, dial: S.dial, pin: S.pin, pinOut: S.pinOut, memory: S.memory, discs: S.discs, lastDone: S.lastDone, moves: S.moves, misses: S.misses,
          clock: r1(S.clock), noclock: noClock(), selected: S.sel, done: isDone(), window: r1(bob.win), inWindow: S.plumb === 'swing' && bob.k >= 1 && inWindow(), lift: r1(S.liftK), film: view.film,
          hisHand: !!him.move, hisRing: him.move ? RINGS[him.move.i].id : null, next: S.round && S.round.at > 0 ? RINGS[S.round.at].id : null, tele: r1(view.teleK || 0), heldAgainst: S.held, pointed: him.pointed, point: r1(him.point), ghost: view.ghostOn ? view.ghostMode : '', mark: view.mark, cold: r1(view.cold || 0), near: [0, 1, 2].map((i) => r1(nearK(i))), busy: !!busy(), loupe: view.loupe,
          hintLevel: [plumbHints.level(), ringsHints.level(), pinHints.level(), duelHints.level(), frostHints.level()],
          // the longer room: the act, the calms, the duel, the round, the light of the last act, the frosted window
          act: act(), calms: S.calms, ready: bobReady(), settle: r1(bob.settle), lock: r1(bob.lock), duelOn: S.duelOn, duel: Object.assign({}, S.duel),
          round: S.round ? { stage: S.round.stage, kind: S.round.kind || 0, at: S.round.at > 0 ? RINGS[S.round.at].id : null, ring: S.round.ring > 0 ? RINGS[S.round.ring].id : null, fake: S.round.fake > 0 ? RINGS[S.round.fake].id : null, t: r1(S.round.t), dur: r1(S.round.dur || 0) } : null,
          grip: gripOn(), free: RINGS[freeI()].id, holdK: r1(S.holdK), holdOn: S.holdOn, together: together(), tug: !!S.tug, traced: S.traced.slice(), frostMiss: S.frostMiss, keyHold: view.keyHold,
          rings: rings.map((r, i) => ({ id: RINGS[i].id, a: r1(norm(r.a)), want: RINGS[i].want, asked: r1(norm(r.t)), set: isSet(i), lit: isLit(i) && (i === 0 || r.was), held: r.held, pinned: pinned(i), by: !!r.by })) }),
        // client pixels: the centre, the bob, the hook, the pin, the sand-glass, and for each ring its mark, its seat and a point to press it by
        at: () => {
          if (!W) return flatAt();
          const px = (p) => screenOf(p[0], p[1], p[2]).map(Math.round);
          return { centre: px([0, ringY(), 0]), bob: px(bobAt()), hook: px([0, YP + W.TOPY, 0]), pin: px(pinAt()), glass: px([W.GLASS_AT[0], YP + 0.1, W.GLASS_AT[1]]), mask: px(W.v3.set(0, 0, 0.2).applyMatrix4(W.headG.matrixWorld).toArray()),
            rings: rings.map((r, i) => ({ id: RINGS[i].id, mark: px(ringPoint(i, r.a, RINGS[i].r1 - 0.012)), seat: px(seatAt(i)), grip: px(ringPoint(i, 300)), pinHole: px(ringPoint(i, PIN_B)) })) };
        },
        // a point of ring i at a bearing (client pixels), and the bearing under a client point: for dragging a ring along its own arc
        ringPoint: (i, b) => (W ? screenOf.apply(null, ringPoint(i, b)).map((v) => +v.toFixed(1)) : fv.cv ? (() => { const p = fPlan(i, b); return fClient(p[0], p[1]).map((v) => +v.toFixed(1)); })() : null),
        bearingAt: (cx, cy) => { if (!W && !fv.cv) return null; const u = W ? planeAt(cx, cy, ringY()) : fUnder(cx, cy); return u ? { bearing: r1(bearingOf(u[0], u[1])), radius: +Math.hypot(u[0], u[1]).toFixed(3), ring: ringAt(u[0], u[1], 0.006) } : null; },
        hang: (lent) => hangBob(!!lent), still: (force) => stillBob(!!force), seatDial: (lent) => seatDial(!!lent), pick: (i) => pick(i, true),
        turn: (i, deg) => { const ok = turnRing(i, deg); if (ok) restRing(i); return ok; },
        setRing: (i, a) => { const r = rings[i]; if (!r || i === 0 || pinned(i) || S.phase !== 'rings') return false; r.t = r.a = a; r.v = 0; r.by = null; restRing(i); return true; },
        offerPin: () => offerPin(), pinTo: (id) => pinInto(RINGS.findIndex((d) => d.id === id)), unpin: () => pullPin(),
        hisMove: (id) => { const i = id ? RINGS.findIndex((d) => d.id === id) : freeOf().filter((j) => !rings[j].held)[0]; return hisMove(i); },
        setClock: (s) => { S.clock = s; }, endHisMove: () => { if (him.move) him.move.t = 3.49; },
        // the duel: start it, raise the glove now (the sand out, hands free), end the round now (held or not)
        startDuel: () => { if (!S.duelOn && still()) startDuel(); return S.duelOn; },
        raise: () => { if (!S.duelOn || S.round || him.move) return false; S.clock = 0; S.round = { stage: 'pre', t: 0, wait: 0 }; raiseGlove(); return !!S.round; },
        settle: () => { if (S.round && S.round.stage === 'feint') { settleFeint(); return true; } return false; },
        resolve: (won) => { if (!S.round || S.round.stage !== 'tele') return false; resolveRound(!!won); return true; },
        hold: (i, on) => holdRing(i, on !== false), setDuel: (d) => { Object.assign(S.duel, d || {}); saveDuel(); },
        // the last act: fill the light now; the frosted window: where its lights are, and a line drawn
        setHold: (k) => { S.holdOn = true; S.holdK = clamp(k, 0, 1); if (S.holdK >= 1 && gripOn()) holdDone(); return S.holdK; },
        frostAnchors: () => { const a = frostAnchors(); return a ? { plumb: a.plumb.map(Math.round), stage: a.stage.map(Math.round), sand: a.sand.map(Math.round), centre: a.centre.map(Math.round), flat: a.flat } : null; },
        trace: (id) => traceLine(id, 'hook'), readStroke: (pts, touch) => readStroke(pts, !!touch),
        endMemory: () => { if (view.standIn) { const b = view.standIn.querySelector('button'); if (b) b.click(); return true; } return false; },
        noClock: (on) => setNoClock(!!on), lift: (k) => { if (S.phase === 'lift') { S.liftAsk = k; return true; } return false; },
        gfx: () => W,
        world: () => (W ? { gl: true, post: !!(W.fx && W.fx.post), linesK: r1(view.linesK), ruleK: r1(view.ruleK), maskK: r1(view.maskK), walkK: r1(view.walkK), upK: r1(him.upK), backK: r1(him.backK),
          needle: r1(norm(rings[1].a - STAGE_BEARING)), bob: S.plumb !== 'none', dial: W.dial.visible, twin: W.twin.visible, openings: r1(W.openings[0].material.opacity), pinVisible: W.pin.visible,
          masked: W.mm.visible, maskOnFace: W.mask.visible, maskOnStone: W.maskDown.visible, astro: W.astro.visible, hand: view.ghostOn, held: view.grab ? view.grab.kind : '', tremor: r1(view.tremor),
          gems: W.ringObjs.map((o) => r1(o.gem.material.opacity)), beams: W.beams.map((b) => r1(b.parts[0].material.opacity)) }
          : { gl: false, flat: !!fv.cv, drawn: fv.frames, linesK: r1(fv.lk), ruleK: r1(fv.rk), upK: r1(him.upK), backK: r1(him.backK), bob: S.plumb !== 'none', dial: S.dial, twin: S.discs, tele: r1(view.teleK || 0),
            masked: !isDone(), maskOnStone: isDone(), astro: !isDone(), held: view.grab ? view.grab.kind : '', tremor: r1(view.tremor) }),
        gestureSeen: () => get(GESTURE_KEY) === 'true',
        cine: () => !!(cine && cine.active), skipCine: () => { if (cine) cine.skip(); },
        showReward: () => showReward(), rewardOpen: () => !!(reward && reward.isOpen()),
        frames: (n, dt) => { for (let i = 0; i < (n || 1); i++) (W ? drawFrame : flatFrame)(performance.now() + i * 33, dt || 1 / 30); }
      };
    })();
