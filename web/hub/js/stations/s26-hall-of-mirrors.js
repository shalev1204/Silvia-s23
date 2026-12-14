    // =========================================================================
    // STATION 26 · THE HALL OF MIRRORS (Tower III, Stage Path · node 46)
    // A maze of stone and silvered glass, laid out exactly as the plan on the page “The Hall of Mirrors” (24A): twelve
    // bays by five, the West gate on the left, the inner chamber on the right and a little lower, a silver axis down the
    // middle (the fold of the page), the mirrored alcoves IV and VI above and V, V below, and the black glass by the
    // East door. Silvia walks Hermes bay by bay (arrow keys, the pad, or a tap on a ring of light), and the Order's
    // count is twenty Venetian paces, not one more: on the twentieth pace he must stand in the chamber, or he goes back
    // to the gate to count again. There is no clock.
    // What the paper says, in play:
    //   - glass gives back a second Hermes and a second candle; an open way gives back nothing ("reject the path that
    //     duplicates your candle", "never trust the corridor that reflects your own eyes");
    //   - in the west half the lanterns light behind him as he walks the true path, and his shadow falls ahead of him,
    //     down the true corridor ("follow only the corridor where your shadow walks ahead of you");
    //   - the raiders took the lanterns of the east half (Silvia sees them only in the glass). There the man in the
    //     glass (Pope-E's reflection, seen from behind, never turning) walks part of the way, and the rest is the west
    //     half folded over the silver axis (hint 3 explains the gesture only);
    //   - the black glass shows no candle and lies: it looks like a way and is not ("where the glass lies, the compass
    //     remembers": the surveyor's compass, offered from the satchel, gives an optional hint).
    // Reward: Fragment VII of the mirror of Tower III (a green copper roof under snow), the golden feather's twin
    // (A-56(3)), the glyph H. The Mirror Speaker is seen only in the chamber's mirror.
    // Rebuilt longer in three acts (7-12-2026, Proposal A, scratch/verifications/longer_games/s26/DESIGN.md):
    //   I   the west half is read only with the lifted candle: on the true path the lantern of the bay catches and his shadow
    //       falls ahead; ten paces to the silver axis without a detour, or back to the gate;
    //   II  the raiders swung three of the five swinging mirrors of the east half: she swings them back so the east half is
    //       the west half folded, and Aurelia checks from the axis (12-12: only yes or no, and a wrong ask costs a candle);
    //   III the man in the glass, pane after pane (stand there and lift the candle toward him before he fades), the two
    //       doors (the bright one lies), then the proof: twenty paces from the West gate. Three candles as lives
    //       (12-12: all three out sends Hermes back to the axis and the act starts again; "No hurry" only with reduced motion).
    // =========================================================================
    (function initHallOfMirrors() {
      const modal = document.getElementById('modal-hall-of-mirrors');
      if (!modal) return;
      const sfx = window.sfx || null;
      const $ = (id) => document.getElementById(id);
      const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
      const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
      const cue = (kind, o) => { const a = window.EclipseAmbience; return !!(a && a.sfx && a.sfx(kind, o)); };
      // a recorded effect of the Stage Path (stage-frame.js); false while it is not loaded, so the room's own cue follows it
      const snd = (name, o) => { try { const F = window.StageFrame; return !!(F && F.sound && F.sound(name, o)); } catch (e) { return false; } };
      const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const NODE = 46;
      const KEYS = {
        done: 'order_hall_of_mirrors_completed',
        axis: 'order_hall_of_mirrors_axis',          // Hermes has crossed the silver axis once: Part II is open
        best: 'order_hall_of_mirrors_best',          // the longest run of right paces from the gate (for "walk the paces you know")
        resets: 'order_hall_of_mirrors_resets',      // counts begun again (twenty paces spent outside the chamber)
        bumps: 'order_hall_of_mirrors_bumps',        // glass touched
        compass: 'order_hall_of_mirrors_compass',    // the compass was read in the hall
        gesture: 'order_hall_of_mirrors_gesture_seen', // she has lifted the candle herself: the ghost hand is not shown again
        act: 'order_hall_of_mirrors_act',            // '2' the swinging mirrors, '3' the man in the glass, the doors, the proof
        pivots: 'order_hall_of_mirrors_pivots',      // JSON: the five swinging mirrors, 0 down, 1 half-way, 2 up
        checks: 'order_hall_of_mirrors_checks',      // times Aurelia looked along the axis and found mirrors wrong
        chase: 'order_hall_of_mirrors_chase',        // '0'..'4': the times the man in the glass was lit by the candle
        door: 'order_hall_of_mirrors_door',          // 'true': the right door chosen; the twenty paces are left
        candles: 'order_hall_of_mirrors_candles',    // JSON { n, until }: candles still burning, and when Aurelia's relighting ends
        snuffed: 'order_hall_of_mirrors_snuffed',    // candles that went out (for the reward)
        nohurry: 'order_hall_of_mirrors_nohurry'     // 'true': the man in the glass waits (no clock)
      };
      const HOWTO_KEY = 'order_mirrors_howto', CINE_INTRO = 'order_mirrors_cine_intro', CINE_OUTRO = 'order_mirrors_cine_outro';
      const NS = 'http://www.w3.org/2000/svg';

      // ---- The plan of the page “The Hall of Mirrors”: bays (x east, y south), the gate west of (0,2), the chamber east of (11,3) ----
      const COLS = 12, ROWS = 5, PACES = 20, AXIS = 6;   // the silver axis runs between columns 5 and 6
      const GATE = [-1, 2], DOOR = [12, 3], DARK = [10, 3];
      const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
      const DNAME = { N: 'north', E: 'east', S: 'south', W: 'west' };
      const same = (a, b) => a[0] === b[0] && a[1] === b[1];
      const keyOf = (a, b) => (a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])) ? a.join(',') + '|' + b.join(',') : b.join(',') + '|' + a.join(',');
      const fold = (p) => [COLS - 1 - p[0], p[1]];
      const inGrid = (p) => p[0] >= 0 && p[0] < COLS && p[1] >= 0 && p[1] < ROWS;
      // the open ways of the west half; the east half is the same, folded over the axis
      const WEST_OPEN = [
        [[0, 2], [1, 2]], [[1, 2], [1, 1]], [[1, 1], [1, 0]], [[1, 0], [2, 0]], [[2, 0], [3, 0]], [[3, 0], [4, 0]], [[4, 0], [4, 1]], [[4, 1], [5, 1]],
        [[0, 2], [0, 1]], [[0, 1], [0, 0]],
        [[0, 2], [0, 3]], [[0, 3], [0, 4]], [[0, 4], [1, 4]], [[1, 4], [2, 4]], [[0, 3], [1, 3]], [[1, 3], [2, 3]], [[2, 3], [3, 3]],
        [[1, 2], [2, 2]], [[2, 2], [3, 2]], [[3, 2], [4, 2]], [[4, 2], [5, 2]], [[5, 2], [5, 3]], [[5, 3], [5, 4]], [[5, 4], [4, 4]], [[4, 4], [3, 4]], [[4, 4], [4, 3]],
        [[1, 1], [2, 1]],
        [[4, 0], [5, 0]]
      ];
      // the partitions the page draws as plain double lines (stone); the hatched ones (glass) are drawn on the little plan too
      const STONE_W = [[[2, 0], [2, 1]], [[3, 0], [3, 1]], [[2, 1], [3, 1]], [[3, 2], [3, 3]]];
      const PAPER_GLASS_W = [[[3, 1], [3, 2]], [[4, 1], [4, 2]], [[1, 2], [1, 3]], [[2, 2], [2, 3]], [[3, 3], [4, 3]], [[2, 3], [2, 4]], [[3, 3], [3, 4]]];
      const ALCOVES = [{ bay: [2, 0], out: [2, -1], name: 'IV' }, { bay: [9, 0], out: [9, -1], name: 'VI' }, { bay: [2, 4], out: [2, 5], name: 'V' }, { bay: [9, 4], out: [9, 5], name: 'V' }];
      const EDGE = new Map();
      const both = (list, kind) => list.forEach(([a, b]) => { EDGE.set(keyOf(a, b), kind); EDGE.set(keyOf(fold(a), fold(b)), kind); });
      both(WEST_OPEN, 'open');
      both(STONE_W, 'stone');
      EDGE.set(keyOf([5, 1], [6, 1]), 'open');                 // the one gap in the silver axis
      [[10, 2], [11, 3], [9, 3], [10, 4]].forEach((n) => EDGE.set(keyOf(DARK, n), 'dark'));
      EDGE.set(keyOf(GATE, [0, 2]), 'gate');
      EDGE.set(keyOf([11, 3], DOOR), 'door');
      EDGE.set(keyOf([11, 2], [12, 2]), 'false');              // a pane in a door's frame, where the eye expects the door
      ALCOVES.forEach((a) => EDGE.set(keyOf(a.bay, a.out), 'alcove'));
      // what lies between two neighbouring bays: open, gate, door (ways); glass, dark, alcove, false (glass); stone, wall
      // (as the Order built it: the plan, every swinging mirror where it belongs)
      function edgeStatic(a, b) {
        const k = EDGE.get(keyOf(a, b));
        if (k) return k;
        return inGrid(a) && inGrid(b) ? 'glass' : 'wall';
      }
      // ---- The five swinging mirrors of the east half (Act II): a pane hung from a brass axle under the cornice. Down it is
      // glass; up under the cornice it is a way Hermes walks beneath; half-way it hangs crooked (glass, and a leaning twin).
      // Each must stand as its twin across the silver axis stands (the east half is the west half seen in a mirror); the
      // raiders swung three of them ----
      const PIVOTS = [
        { a: [7, 0], b: [7, 1], right: 2, raided: 0 },
        { a: [8, 0], b: [9, 0], right: 2, raided: 2 },
        { a: [10, 1], b: [11, 1], right: 0, raided: 2 },
        { a: [10, 1], b: [10, 2], right: 2, raided: 1 },
        { a: [7, 1], b: [8, 1], right: 0, raided: 0 }
      ];
      PIVOTS.forEach((p) => { p.key = keyOf(p.a, p.b); });
      const PIVOT_AT = new Map(PIVOTS.map((p, i) => [p.key, i]));
      let pivState = PIVOTS.map((p) => p.raided);
      function edge(a, b) {
        const i = PIVOT_AT.get(keyOf(a, b));
        if (i != null) { const s = pivState[i]; return s === 2 ? 'open' : s === 1 ? 'tilt' : 'glass'; }
        return edgeStatic(a, b);
      }
      const isWay = (k) => k === 'open' || k === 'gate' || k === 'door';
      const isGlass = (k) => k === 'glass' || k === 'alcove' || k === 'false' || k === 'tilt';
      const add = (p, d) => [p[0] + d[0], p[1] + d[1]];
      // the true path, found once from the plan (twenty paces, the only one)
      const ROUTE = (function () {
        const prev = new Map([[GATE.join(), null]]), q = [GATE];
        while (q.length) {
          const p = q.shift();
          if (same(p, DOOR)) break;
          Object.values(DIRS).forEach((d) => {
            const n = add(p, d);
            if (!prev.has(n.join()) && isWay(edgeStatic(p, n))) { prev.set(n.join(), p); q.push(n); }
          });
        }
        const out = [];
        for (let p = DOOR; p; p = prev.get(p.join())) out.unshift(p);
        return out;
      })();
      const ROUTE_DIRS = ROUTE.slice(1).map((p, i) => Object.keys(DIRS).find((k) => same(add(ROUTE[i], DIRS[k]), p)));
      const routeAt = (p) => ROUTE.findIndex((r) => same(r, p));
      const reachable = (function () {
        const seen = new Set([GATE.join()]), q = [GATE];
        while (q.length) { const p = q.shift(); Object.values(DIRS).forEach((d) => { const n = add(p, d); if (!seen.has(n.join()) && isWay(edgeStatic(p, n))) { seen.add(n.join()); q.push(n); } }); }
        return seen;
      })();

      const el = {
        close: $('btn-close-mirrors'), speaker: $('mirrors-speaker'), plan: $('mirrors-plan'),
        readWest: $('mirrors-read-west'), readEast: $('mirrors-read-east'),
        westFeedback: $('mirrors-west-feedback'), eastFeedback: $('mirrors-east-feedback'),
        east: $('mirrors-east'), replay: $('btn-mirrors-replay'), replayEast: $('btn-mirrors-replay-east'),
        toGate: $('btn-mirrors-gate'), toGateEast: $('btn-mirrors-gate-east'), compass: $('btn-mirrors-compass'),
        hint: $('mirrors-hint'), victory: $('mirrors-victory'), victoryText: $('mirrors-victory-text'), fragment: $('mirrors-fragment-svg'),
        done: $('btn-mirrors-reward'), dispatch: $('mirrors-dispatch-text'),
        stage: $('mirrors3d-stage'), stage3d: $('mirrors3d-canvas'), subtitle: $('mirrors3d-subtitle'), fade: $('mirrors3d-fade'),
        status: $('mirrors3d-status'), howto: $('mirrors3d-howto'), help: $('btn-mirrors-howto'),
        pace: $('mirrors3d-pace'), paceText: $('mirrors3d-pace-text'), paceTicks: $('mirrors3d-pace-ticks'),
        pad: $('mirrors3d-pad'), labels: $('mirrors3d-labels'),
        candles: $('mirrors3d-candles'), lift: $('btn-mirrors-lift'), check: $('btn-mirrors-check'), swings: $('mirrors-swings'),
        nohurry: $('btn-mirrors-nohurry'), eastWhere: $('mirrors-east-where')
      };

      const num = (k) => parseInt(get(k) || '0', 10) || 0;
      const isDone = () => get(KEYS.done) === 'true';
      // the act she is in: 1 the west half, 2 the swinging mirrors, 3 the man in the glass / the doors / the twenty paces, 4 won.
      // An old save that crossed the axis before the acts existed opens in Act II
      function act() {
        if (isDone()) return 4;
        const a = get(KEYS.act);
        if (a === '3') return 3;
        if (a === '2' || get(KEYS.axis) === 'true') return 2;
        return 1;
      }
      const axisOpen = () => act() >= 2;
      const westHalf = (p) => p[0] < AXIS;
      const chaseN = () => Math.min(4, num(KEYS.chase));
      const doorFound = () => get(KEYS.door) === 'true';
      // what Act III is at: the man in the glass, the two doors, or the twenty paces from the gate
      const part3 = () => act() !== 3 ? '' : chaseN() < 4 ? 'chase' : !doorFound() ? 'door' : 'walk';
      // the paces are counted in Act I and in the last walk; elsewhere Hermes walks the east half freely
      const counting = () => act() === 1 || part3() === 'walk';
      const freeWalk = () => !isDone() && !counting();
      function loadPivots() {
        if (act() >= 3) { pivState = PIVOTS.map((p) => p.right); return; }
        let s = null;
        try { s = JSON.parse(get(KEYS.pivots) || 'null'); } catch (e) { s = null; }
        pivState = Array.isArray(s) && s.length === PIVOTS.length && s.every((v) => v === 0 || v === 1 || v === 2) ? s.slice() : PIVOTS.map((p) => p.raided);
      }
      const pivotsWrong = () => pivState.filter((s, i) => s !== PIVOTS[i].right).length;

      // ---- Hints: one ladder for each act (hub/js/hint-ladder.js). (11-12, clear game) short: 1 a nudge, 2 the method, 3 near the answer ----
      const WEST_HINT_TEXTS = [
          'Hold beside Hermes to lift the candle before each step. Glass shows a second flame.',
          'Only on the true path does a lantern catch. Then his shadow points the way.',
          'Lift, follow the shadow, step. Ten paces to the silver axis, none off the path.'
        ], EAST_HINT_TEXTS = [
          'They built one half, and let the glass build the other.',
          'Twin is glass: hang it down. Twin is a way: swing it up. Never half-way.',
          'Fold your page “The Hall of Mirrors” along the silver axis. See what lands on what.'
        ], CHASE_HINT_TEXTS = [
          'Stand in his bay. Hold the candle toward his pane before he fades.',
          'He shows a little further east each time. Then two doors: the glass lies about one.',
          'Twenty paces: ten by candle in the west, ten the way he walked. The compass knows the door.'
        ];
      const westHints = window.EclipseHints ? window.EclipseHints.define({
        id: 's26-west', station: 'Station 26', title: 'the west half of the hall', group: 'stage',
        anchor: el.westFeedback, solved: axisOpen,
        texts: WEST_HINT_TEXTS
      }) : null;
      const eastHints = window.EclipseHints ? window.EclipseHints.define({
        id: 's26-east', station: 'Station 26', title: 'the swinging mirrors', group: 'stage',
        anchor: el.eastFeedback, solved: () => act() >= 3, active: () => act() === 2,
        texts: EAST_HINT_TEXTS
      }) : null;
      const chaseHints = window.EclipseHints ? window.EclipseHints.define({
        id: 's26-chase', station: 'Station 26', title: 'the man in the glass', group: 'stage',
        anchor: el.eastFeedback, solved: isDone, active: () => act() === 3,
        texts: CHASE_HINT_TEXTS
      }) : null;
      const noHints = { level: () => 0, fail() {}, refresh() {} };
      const WH_ = () => westHints || noHints, EH_ = () => eastHints || noHints, CH_ = () => chaseHints || noHints;

      // ---- The state of the walk ----
      let pos = GATE.slice(), paces = 0, trail = [GATE.slice()], lit = 0, facing = 'E';
      const litSet = new Set();   // the bays of this count (index on the true path) whose lantern the candle has woken
      let busyUntil = 0, queued = [], replaying = false, popeSeen = false, resetting = false;
      // the fold of the little plan: paces off the path in the east half this visit, the offer (once a session), the fold shown
      let offEast = 0, foldOffered = false, foldShown = false, folding = false;
      // Act I: the bay (index on the trail) whose lantern the candle has woken; Act II: Aurelia looking along the axis, or walking back;
      // Act III: the man in the glass (which pane, how long he has been there), the candles, Aurelia relighting them
      let readAt = -1, checkUntil = 0, checkBack = 0, swingBusy = 0;
      const man = { k: -1, on: false, age: 0, next: 0, caught: 0, fade: 0, seen: -1, vis: 0 };
      let lives = 3, relightUntil = 0, lastTick = 0, wrongDoor = 0;
      const onRoute = () => trail.length <= ROUTE.length && trail.every((p, i) => same(p, ROUTE[i]));
      const best = () => Math.min(PACES - 1, num(KEYS.best));
      // (11-12, clear game) Hermes's words go on the Wire over the scene; the panel's line says what to do now (guideTick)
      function say(text) {
        if (window.ClearUI && window.ClearUI.on(modal)) { talk({ who: 'Hermes', text }); return; }
        if (el.dispatch) el.dispatch.textContent = '"' + text + '"';
      }
      function feedbackTo(node, text, kind, quiet) {
        if (!node) return;
        // the scene says it in a subtitle: the panel keeps it, the scene shows it once. A line written aloud clears a mark left
        // by a quiet one the panel never saw change (the same text twice), so it cannot silence the next real notice
        if (quiet) node.dataset.calmQuiet = '1'; else delete node.dataset.calmQuiet;
        node.textContent = text;
        node.classList.toggle('is-error', kind === 'error');
        node.classList.toggle('is-ok', kind === 'ok');
      }
      const feedback = (t, k) => feedbackTo(axisOpen() ? el.eastFeedback : el.westFeedback, t, k);
      // a notice over the scene speaks of the moment it was written ("Glass…", "Here the paces you know end. Pace 10…"): when
      // Hermes takes his next pace it is old news, so it goes (calm-panel.js keeps every line in the panel's notes)
      function hushNotice() {
        const n = el.stage && el.stage.querySelector('.calm-toast.is-on');
        if (n) n.classList.remove('is-on');
      }

      // What the glass shows round Hermes, in words (the same as the hall shows; nothing more)
      function around() {
        return ['N', 'E', 'S', 'W'].map((d) => ({ d, k: edge(pos, add(pos, DIRS[d])) }));
      }
      function shadowDir() {
        // the lantern the candle woke in the bay he stands in throws his shadow toward the next bay of the true path (west half)
        if (isDone() || !counting() || !(westHalf(pos) || same(pos, GATE)) || !onRoute()) return null;
        const i = trail.length - 1;
        return readAt === i && i < ROUTE_DIRS.length ? ROUTE_DIRS[i] : null;
      }
      const list = (l) => l.length === 1 ? l[0] : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
      // what the lifted candle shows, in words: for the room without WebGL, and for whoever plays by ear (never written on the panel
      // in the 3D room, where the candle itself shows it)
      function candleWords() {
        const a = around();
        const twice = a.filter((o) => isGlass(o.k) && o.k !== 'tilt').map((o) => DNAME[o.d]);
        const tilt = a.filter((o) => o.k === 'tilt').map((o) => DNAME[o.d]);
        const ways = a.filter((o) => isWay(o.k) || o.k === 'dark').map((o) => DNAME[o.d]);
        let s = '';
        if (twice.length) s += 'His candle shows twice to the ' + list(twice) + '. ';
        if (tilt.length) s += 'To the ' + list(tilt) + ' a swinging mirror hangs crooked: a leaning twin, a flame low on the floor. ';
        if (ways.length) s += 'The light runs on to the ' + list(ways) + '. ';
        const sh = shadowDir();
        if (sh) s += 'The lantern behind him has caught: his shadow falls to the ' + DNAME[sh] + '.';
        else if (counting() && westHalf(pos) && !onRoute()) s += 'No lantern answers the candle here.';
        return s.trim();
      }
      function readout() {
        const a = act();
        if (a === 4) return 'Hermes is in the inner chamber.';
        const where = same(pos, GATE) ? 'Hermes is at the West gate.' : westHalf(pos) ? 'Hermes is in the west half.' : 'Hermes is in the east half.';
        const flat = !W && lastRead && lastRead.at === pos.join() ? ' ' + lastRead.text : '';
        if (a === 1) return where + ' Lift the candle to read the glass.' + flat;
        if (a === 2) return where + (swingNear().length ? ' A swinging mirror hangs beside him.' : '') + flat;
        const p3 = part3();
        if (p3 === 'chase') return where + (man.on ? ' The man is in the glass!' : '') + flat;
        if (p3 === 'door') return where + ' Two doors at the east end.' + flat;
        return where + ' The last count: twenty paces.' + flat;
      }
      function statusLine() {
        const a = act(), c = counting();
        const t = a === 4 ? '✦ The chamber is open · Fragment VII'
          : c ? 'Pace ' + paces + ' of ' + PACES + ' · ' + (same(pos, GATE) ? 'the West gate' : westHalf(pos) ? 'the west half' : 'the east half')
          : a === 2 ? 'The swinging mirrors · the count waits' : part3() === 'door' ? 'The two doors · the count waits' : 'The man in the glass · the count waits';
        if (el.status) el.status.textContent = t;
        if (el.paceText) el.paceText.textContent = a === 4 ? 'Twenty paces ✓' : c ? 'Pace ' + paces + ' of ' + PACES : 'The count waits';
        if (el.paceTicks) Array.prototype.forEach.call(el.paceTicks.children, (n, i) => { n.classList.toggle('is-on', c && i < paces); n.classList.toggle('is-last', i === PACES - 1); });
        if (el.pace) { el.pace.setAttribute('aria-label', a === 4 ? 'Twenty paces, in the chamber' : c ? 'Pace ' + paces + ' of ' + PACES : 'The count waits'); el.pace.classList.toggle('is-waiting', !c && a !== 4); }
        paintCandles();
      }

      function paintCandles() {
        const c = el.candles;
        if (!c) return;
        const show = (act() === 2 || act() === 3) && !isDone();
        c.hidden = !show;
        if (!show) return;
        const re = relighting();
        Array.prototype.forEach.call(c.children, (n, i) => n.classList.toggle('is-out', re || i >= lives));
        c.classList.toggle('is-relight', re);
        c.setAttribute('aria-label', re ? 'All three candles are out: Aurelia is lighting them again' : lives + (lives === 1 ? ' candle' : ' candles') + ' of three still burning');
      }

      // ---- The gesture of the room: LIFT THE CANDLE ----
      // She presses and holds toward a bay next to Hermes (on the scene, on a pad button, or Shift with an arrow key) and he
      // lifts his candle that way before he steps. Glass answers slowly with a second flame; an open way gives back nothing
      // and the light runs on down the corridor; stone stays dark. It costs no pace and it is not a bump. The candle says what
      // is glass, never which way is right: the black glass gives back nothing, exactly as the panel has always read it.
      const HOLD_MS = 240;                      // shorter than this is a tap (a step, as before); longer is a look
      const look = { d: null, want: 0, pre: false, by: '', L: 0, v: 0, held: 0, answer: 0, run: 0, lit: false, flare: 0, at: '', spark: 0, gaze: false };
      const lookKind = (d) => { const k = edge(pos, add(pos, DIRS[d])); return isGlass(k) ? 'glass' : (isWay(k) || k === 'dark') ? 'open' : 'stone'; };
      const canLook = () => !!W && canAct() && playing(view.phase) && !same(pos, DOOR);
      const gestureSeen = () => get(KEYS.gesture) === 'seen';
      // how far the light runs when nothing gives it back: to the end of the straight corridor, three bays at most
      function lookRun(d) {
        if (edge(pos, add(pos, DIRS[d])) === 'dark') return S * 0.4;
        let p = pos, n = 0;
        while (n < 3) { const q = add(p, DIRS[d]); if (!isWay(edge(p, q))) break; p = q; n += 1; if (same(p, DOOR) || same(p, GATE)) break; }
        return Math.max(0.2, n * S - 0.35 - (same(pos, GATE) ? 0.25 : 0));
      }
      function lookReset() { look.held = 0; look.answer = 0; look.run = 0; look.read = false; }
      function lookStart(d, by, want) {
        if (!DIRS[d] || !canLook()) return false;
        if (by !== 'ghost') ghostHide();
        if (look.d !== d) lookReset();
        look.d = d; look.by = by; look.pre = false; look.want = want == null ? 1 : want;
        facing = d;
        return true;
      }
      // the first instant of a press: his arm starts up at once, but nothing is lit until the press has lasted
      function lookPre(d, want) {
        if (!DIRS[d] || !canLook()) return;
        if (look.d !== d) lookReset();
        look.d = d; look.by = 'hand'; look.pre = true; look.want = want;
      }
      function lookEnd() { look.want = 0; look.pre = false; look.by = ''; }
      function lookLit() { if (!snd('lamp_light', { volume: 0.5, pan: DIRS[look.d] ? DIRS[look.d][0] * 0.55 : 0 })) cue('flame', { v: 0.09 }); }
      function lookAnswered() {
        cue('tick', { f: 1900, v: 0.045 });
        if (W && W.fx && !reduced() && W.look) W.fx.sparks.emit(W.look.flame.position, 8, { color: 0xffe2b0, size: [0.02, 0.05], speed: [0.1, 0.4], up: [0.1, 0.5], life: [0.4, 0.9], alpha: 0.9, gravity: -0.3, drag: 0.6, spread: 0.15 });
      }
      // the ghost hand: it shows the motion once on the scene (press beside Hermes, hold), and Hermes does it with it
      let ghostEl = null, ghostAnim = null, ghostT = [], ghostRuns = 0;
      function ghostHide() {
        ghostT.forEach(clearTimeout); ghostT = [];
        if (ghostAnim) { try { ghostAnim.cancel(); } catch (e) {} ghostAnim = null; }
        if (ghostEl) ghostEl.hidden = true;
        if (look.by === 'ghost') lookEnd();
      }
      function ghostLater(d, ms) { if (!gestureSeen()) ghostT.push(setTimeout(() => ghostShow(d), ms)); }
      function ghostShow(dir) {
        ghostHide();
        if (gestureSeen() || modal.style.display === 'none') return;
        if (modal.querySelector('.stage-curtain')) { ghostLater(dir, 700); return; }      // the curtain of the tower is still parting
        if (!el.stage || !canLook() || !W.hermes || look.want > 0 || view.walk || view.bump || ghostRuns >= 3) return;
        const d = dir && DIRS[dir] ? dir : ['E', 'N', 'W', 'S'].find((k) => lookKind(k) === 'glass') || ['E', 'N', 'W', 'S'].find((k) => lookKind(k) === 'open');
        if (!d) return;
        ghostRuns += 1;
        if (!ghostEl) {
          ghostEl = document.createElement('div');
          ghostEl.className = 'mirrors3d-ghost'; ghostEl.setAttribute('aria-hidden', 'true');
          ghostEl.innerHTML = '<i class="mirrors3d-ghost-ring"></i>'
            + '<svg class="mirrors3d-ghost-hand" viewBox="0 0 48 60" width="46" height="58"><path d="M19 4c2.5 0 4.5 2 4.5 4.5V24l1.2.2c1.6-1.6 4.6-1 5.3 1.2 1.9-1.2 4.6-.2 5 2 2.2-.6 4.5 1 4.5 3.4V42c0 8-5.5 14-13.5 14h-2c-5 0-8.4-2.4-11-6.6L6.6 38.6c-1.4-2.3-.5-4.8 1.6-5.8 1.9-.9 4 0 5.3 1.8l1 1.4V8.5C14.5 6 16.5 4 19 4z"/></svg>'
            + '<span class="mirrors3d-ghost-cap">Hold to lift the candle</span>';
          el.stage.appendChild(ghostEl);
        }
        const r = el.stage.getBoundingClientRect(), hp = W.hermes.position, nb = worldOf(add(pos, DIRS[d]));
        const scr = (x, y, z) => { const v = W.v3.set(x, y, z).project(W.camera); return [Math.round((v.x + 1) / 2 * r.width), Math.round((1 - v.y) / 2 * r.height)]; };
        const a = scr(hp.x, 0.9, hp.z), b = scr(nb[0], 0.05, nb[1]);
        const at = (q, sc) => 'translate(' + q[0] + 'px,' + q[1] + 'px) scale(' + sc + ')';
        ghostEl.hidden = false;
        ghostEl.classList.toggle('is-still', reduced());
        if (reduced() || !ghostEl.animate) {
          ghostEl.style.transform = at(b, 1);
          lookStart(d, 'ghost', 1);
          ghostT.push(setTimeout(ghostHide, 4200));
          return;
        }
        const DUR = 3800;
        ghostAnim = ghostEl.animate([
          { transform: at(a, 1.12), opacity: 0, offset: 0 }, { transform: at(a, 1), opacity: 1, offset: 0.1 }, { transform: at(a, 0.9), opacity: 1, offset: 0.17 },
          { transform: at(b, 0.9), opacity: 1, offset: 0.36, easing: 'ease-in-out' }, { transform: at(b, 0.9), opacity: 1, offset: 0.84 },
          { transform: at(b, 1.1), opacity: 1, offset: 0.9 }, { transform: at(b, 1.1), opacity: 0, offset: 1 }
        ], { duration: DUR, easing: 'ease-in-out', fill: 'both' });
        ghostT.push(setTimeout(() => lookStart(d, 'ghost', 1), DUR * 0.34));
        ghostT.push(setTimeout(() => { if (look.by === 'ghost') lookEnd(); }, DUR * 0.85));
        ghostT.push(setTimeout(ghostHide, DUR + 60));
      }

      // ---- Live words from the two of them on the radio (game-radio.js): a key makes a line once a visit ----
      function talk(entry, key) {
        if (!entry || modal.style.display === 'none') return;
        try {
          if (key && window.EclipseRadio && window.EclipseRadio.beat) window.EclipseRadio.beat(key, entry, { force: true });
          else if (window.GameRadio && window.GameRadio.say) window.GameRadio.say(entry);
        } catch (e) {}
      }
      const HS = (text) => ({ who: 'Hermes', text }), AS = (text) => ({ who: 'Aurelia', text });
      const BUMP_REACT = [HS('Nose to nose with myself again!'), AS('Lift the candle first, Hermes.'), HS('My twin and I are old friends now.')];
      const CANDLE_REACT = [AS('One candle out. I have two more.'), HS('He faded first. Faster, Silvia!'), AS('The last candle, little bird.')];
      const CATCH_REACT = [
        HS('A hood, a dark cloak. He did not turn.'),
        AS('He walks the Order’s count like a man coming home.'),
        HS('He waited for us in the dead end.'),
        AS('Into the bright door. He did not come out.')
      ];
      const CHASE_WORDS = [
        'A man in a dark cloak, in the glass east of Hermes. Light him!',
        'There again: in the mirrored alcove on the north wall.',
        'Again: in the glass of the north-east dead end.',
        'Once more: in the bright door at the east end.'
      ];

      // ---- A step ----
      const canAct = () => modal.style.display !== 'none' && !isDone() && !replaying && !resetting && !(cine && cine.active) && !(el.howto && !el.howto.hidden) && !(reward && reward.isOpen())
        && performance.now() >= checkUntil && !relighting();
      const relighting = () => relightUntil > Date.now();
      function step(dir, opts) {
        const instant = !!(opts && opts.instant) || !W || reduced();
        if (!DIRS[dir] || isDone()) return false;
        if (!(opts && opts.replay) && !canAct()) return false;
        const now = performance.now();
        // keys pressed while he walks are kept for him, in the order she pressed them (four at most; a held key adds one only
        // when none is waiting); one pressed during a long beat (the axis) lets them all go, so he never walks by himself later
        if (!instant && now < busyUntil - 120) {
          if (busyUntil - now >= 800) queued = [];
          else if (queued.length < 4 && !(opts && opts.repeat && queued.length)) queued.push(dir);
          return false;
        }
        let to = add(pos, DIRS[dir]), k = edge(pos, to);
        facing = dir;
        if (!(opts && opts.replay)) ghostHide();
        // while the count waits (Acts II and III before the last walk) the gate and the chamber are not for now
        const free = freeWalk();
        if (free && (k === 'gate' || k === 'door')) {
          queued = [];
          busyUntil = now + (instant ? 0 : 420);
          sceneBump(dir, 'stone');
          if (!cue('thud', { v: 0.14 }) && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
          feedback(k === 'gate' ? (act() === 2 ? 'Not the gate yet: the mirrors first.' : part3() === 'door' ? 'Not the gate yet: choose a door.' : 'Not the gate yet: the man in the glass first.')
            : part3() === 'door' ? 'The chamber door gives: this one is real.' : 'The chamber door is shut. The man in the glass first.', '');
          if (k === 'door' && part3() === 'door') { chooseDoor(); return false; }
          render();
          return false;
        }
        if (k === 'stone' || k === 'wall') {
          queued = [];   // the way she planned is broken: the keys still waiting are let go
          busyUntil = now + (instant ? 0 : 420);
          sceneBump(dir, 'stone');
          if (!cue('thud', { v: 0.18 }) && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
          feedback('Stone. No pace lost.', '');
          render();
          return false;
        }
        if (!isWay(k)) {
          queued = [];
          busyUntil = now + (instant ? 0 : 620);
          const bumps = num(KEYS.bumps) + 1;
          set(KEYS.bumps, String(bumps));
          sceneBump(dir, k);
          if (!snd('glass_bump', { volume: 0.6, pan: DIRS[dir] ? DIRS[dir][0] * 0.5 : 0 })) { cue('lens', { v: 0.2 }); setTimeout(() => cue('wrong'), 120); }
          if (k !== 'dark' && act() === 1) ghostLater(dir, 1300);   // she found the glass with his nose: show her, once more, how to look first
          const door = k === 'false' && part3() === 'door';
          feedback(k === 'dark' ? 'Black glass! No candle in it, but no way either.'
            : k === 'false' ? 'Only a pane in a door’s frame!' + (door ? ' A candle goes out.' : '')
            : k === 'alcove' ? 'A mirrored alcove: glass. No pace lost.'
            : k === 'tilt' ? 'A mirror hanging half-way: glass.'
            : 'Glass! No pace lost.', 'error');
          // the ladder of the act climbs slowly: every second pane touched
          if (act() === 1 && bumps % 2 === 0) WH_().fail();
          if (bumps === 1 || bumps === 5 || bumps === 12) talk(BUMP_REACT[bumps === 1 ? 0 : bumps === 5 ? 1 : 2]);
          if (door) wrongDoorChosen();
          render();
          return false;
        }
        // a pace (in Acts II and III before the last walk it is not counted)
        const from = pos, wasOn = onRoute();
        hushNotice();
        pos = to;
        if (free) { trail = [to.slice()]; }
        else { paces += 1; trail.push(to.slice()); }
        readAt = -1;
        busyUntil = now + (instant ? 0 : (opts && opts.replay ? 330 : 520));
        sceneWalk(from, to, instant ? 0 : (opts && opts.replay ? 0.3 : 0.5));
        if (same(to, GATE)) { backToGate(false); return true; }
        if (!free && onRoute() && paces > num(KEYS.best)) set(KEYS.best, String(paces));
        if (!(opts && opts.replay)) feedback('', '');
        lastRead = null;
        // the first pace off the true path in the west half: the lanterns the candle woke go out, and the hall says so softly
        if (!free && wasOn && !onRoute() && westHalf(to) && !(opts && opts.replay)) {
          cue('dusk', { v: 0.1 });
          sceneSnuff(from);
          feedbackTo(el.westFeedback, act() === 1 ? 'Lanterns out: off the true path. Start again at the West gate.'
            : 'Lanterns out: off the true path.', '', true);
          if (act() === 1) talk(AS('Every lantern out. The hall says “not that way”.'), 's26-detour');
        }
        if (same(to, DOOR)) { completeStation(); return true; }
        if (act() === 1 && to[0] === AXIS) {
          if (onRoute() && paces < PACES) reachAxis(); else detourBack();
          render();
          return true;
        }
        if (!free && paces >= PACES) countFailed();
        render();
        return true;
      }
      function afterBusy() {
        if (!queued.length || !canAct()) { queued = []; return; }
        if (performance.now() >= busyUntil - 120) step(queued.shift());
      }
      // ---- Act I: the candle in a bay. On the true path the lantern of the bay catches and throws his shadow ahead ----
      let lastRead = null, readCount = 0;
      function readBay(dir) {
        if (!canAct() || isDone()) return false;
        const i = trail.length - 1;
        if (counting() && (westHalf(pos) || same(pos, GATE)) && onRoute() && i < ROUTE_DIRS.length && readAt !== i) {
          readAt = i;
          litSet.add(i);
          sceneLantern(i);
          readCount += 1;
          if (readCount === 1 && act() === 1) talk(HS('The lantern caught! My shadow points the way.'), 's26-first-lantern');
          if (act() === 1 && i === 5) talk(AS('Halfway to the axis. Keep your shadow ahead.'), 's26-halfway');
        } else if (counting() && westHalf(pos) && !onRoute()) {
          feedbackTo(el.westFeedback, 'No lantern here: he is off the true path.', '', true);
        }
        if (part3() === 'chase' && !W) tryCatch(dir);   // (in 3D the candle must stay on him a moment: paintLook)
        const words = candleWords();
        lastRead = { at: pos.join(), text: words };
        say26(words);
        render();
        return true;
      }
      // what the candle showed, for a screen reader (and on the panel only when the room has no 3D)
      function say26(text) {
        let n = el.stage && el.stage.querySelector('.mirrors-sr');
        if (!n && el.stage) { n = document.createElement('span'); n.className = 'mirrors-sr'; n.setAttribute('role', 'status'); n.setAttribute('aria-live', 'polite'); el.stage.appendChild(n); }
        if (n) n.textContent = text;
      }
      function reachAxis() {
        set(KEYS.axis, 'true');
        set(KEYS.act, '2');
        loadPivots();
        cue('reveal', { v: 0.25 });
        // the panel keeps the line, but it is not shown over the scene: the beat has its own (sceneAxis), and two would cover Hermes
        feedbackTo(el.westFeedback, 'The silver axis! Ten right paces.', 'ok', true);
        say('The silver axis! Beyond it, every lantern is gone. The Ashes took them.');
        try { window.EclipseRadio && window.EclipseRadio.beat('s26-axis', { who: 'Aurelia', text: 'Ten paces. Beyond here, only shadows and glass.' }); } catch (e) {}
        sceneAxis();
        paces = 0; trail = [pos.slice()]; litSet.clear();
        view.endTimers.push(setTimeout(startAct2, reduced() || !W ? 300 : AXIS_BEAT));
        render();
      }
      // the axis reached the long way round: the count would never hold. Aurelia calls him back to the gate
      function detourBack() {
        set(KEYS.resets, String(num(KEYS.resets) + 1));
        WH_().fail();
        resetting = true;
        cue('dusk', { v: 0.2 });
        feedbackTo(el.westFeedback, 'The axis in ' + paces + ' paces, not ten. Back to the gate.', 'error');
        talk(AS('Ten paces, Hermes, not ' + (paces === 11 ? 'eleven' : paces === 12 ? 'twelve' : 'a dozen') + '. Back to my lamp.'));
        setTimeout(() => sceneReset(() => { resetting = false; backToGate(true); }), W && !reduced() ? 900 : 0);
      }
      function countFailed() {
        resetting = true;
        set(KEYS.resets, String(num(KEYS.resets) + 1));
        if (act() === 3 && loseCandle('count')) return;   // the last candle: back to the axis, the chase begins again
        if (act() !== 3) WH_().fail();
        setTimeout(() => {
          cue('dusk', { v: 0.2 });
          feedback('Twenty paces, and not in the chamber. Back to the gate.', 'error');
          say('My twenty paces are spent. Back to the gate.');
          sceneReset(() => { resetting = false; backToGate(true); });
        }, W && !reduced() ? 650 : 0);
        render();
      }
      // back at the gate: the count starts again (no fail when she brings him back herself)
      function backToGate(forced) {
        pos = GATE.slice(); paces = 0; trail = [GATE.slice()]; lit = 0; litSet.clear(); readAt = -1; facing = 'E'; queued = []; lastRead = null;
        view.snapNext = true;
        if (!forced && modal.style.display !== 'none') feedback('Back at the West gate. Count again from here.', '');
        syncWorld();
        render();
      }
      // the bay where Hermes waits while the count waits (Acts II and III): the silver axis
      function toAxis() {
        pos = ROUTE[10].slice(); paces = 0; trail = [pos.slice()]; lit = 0; litSet.clear(); readAt = -1; facing = 'E'; queued = []; lastRead = null;
        view.snapNext = true; syncWorld(); render();
      }
      function walkHome() {
        if (!canAct()) return;
        if (freeWalk()) { if (same(pos, ROUTE[10])) return; cue('whoosh', { dur: 0.6, v: 0.1 }); if (W && !reduced()) sceneReset(toAxis); else toAxis(); return; }
        if (same(pos, GATE)) return;
        cue('whoosh', { dur: 0.6, v: 0.1 });
        if (W && !reduced()) { sceneReset(() => backToGate(false)); } else backToGate(false);
      }
      // (the old "walk the paces you know" is gone: the count is walked, never replayed)
      function replay() {}

      // ---- Act II: the swinging mirrors ----
      // the swinging mirrors beside Hermes (the one he faces first)
      function swingNear() {
        if (act() !== 2) return [];
        const out = [];
        ['N', 'E', 'S', 'W'].forEach((d) => { const i = PIVOT_AT.get(keyOf(pos, add(pos, DIRS[d]))); if (i != null) out.push({ i, d }); });
        out.sort((a, b) => (b.d === facing) - (a.d === facing));
        return out;
      }
      function startAct2() {
        if (modal.style.display === 'none' || act() !== 2) return;
        subtitle('Aurelia: “Three mirrors hang wrong. The east half must mirror the west.”', 5.5, 'act');
        talk(HS('The raiders swung three mirrors. Which do I swing back?'), 's26-act2');
        render();
      }
      function swingPivot(i, why) {
        if (act() !== 2 || !canAct() || i == null || !PIVOTS[i]) return false;
        const p = PIVOTS[i];
        const near = swingNear().find((o) => o.i === i);
        if (!near) { feedback('Too far. Bring Hermes next to that mirror.', ''); render(); return false; }
        const now = performance.now();
        // (12-12) a tap, a click or a key that comes while the mirror is still turning is kept and played when it has settled
        // (it used to be dropped, so a quick second tap on the glass seemed to do nothing)
        if (now < swingBusy && why !== 'hook') { swingLater(i, swingBusy - now); return true; }
        swingBusy = now + (W && !reduced() ? 1250 : 0);
        facing = near.d;
        if (W && W.pivots && W.hermes && pivState[i] === 0) { const pv = W.pivots[i], hp = W.hermes.position; pv.sign = Math.sign(pv.vertical ? hp.x - pv.x : hp.z - pv.z) || 1; }
        pivState[i] = (pivState[i] + 1) % 3;
        swungNow += 1;
        set(KEYS.pivots, JSON.stringify(pivState));
        if (!snd('mirror_turn', { volume: 0.55 })) cue('lens', { v: 0.16 });
        setTimeout(() => { if (!snd('pin_click', { volume: 0.45 })) cue('tick', { f: 900, v: 0.06 }); }, W && !reduced() ? 1050 : 0);
        react('listen');
        const s = pivState[i];
        feedback(s === 0 ? 'Down: the mirror is glass again.' : s === 1 ? 'Half-way: the mirror hangs crooked.' : 'Up: the way beneath is open.', '');
        if (!said.has('swing')) { said.add('swing'); talk(HS('Heavy, but it turns.'), 's26-first-swing'); }
        render();
        return true;
      }
      let swingQ = null;   // { i, n, timer }: the swings asked for while the mirror was still turning
      function swingLater(i, wait) {
        if (swingQ && swingQ.i === i) swingQ.n = Math.min(2, swingQ.n + 1);
        else { swingClear(); swingQ = { i, n: 1, timer: 0 }; }
        clearTimeout(swingQ.timer);
        swingQ.timer = setTimeout(swingRun, Math.max(0, wait) + 30);
      }
      function swingClear() { if (swingQ) clearTimeout(swingQ.timer); swingQ = null; }
      function swingRun() {
        const q = swingQ;
        swingQ = null;
        if (!q || modal.style.display === 'none' || act() !== 2 || !swingNear().some((o) => o.i === q.i)) return;
        if (!canAct()) return;
        swingPivot(q.i, 'later');
        if (q.n > 1) { swingLater(q.i, swingBusy - performance.now()); swingQ.n = q.n - 1; }
      }
      const said = new Set();
      function askAurelia(fast) {
        if (act() !== 2 || !canAct() || performance.now() < checkBack) return false;
        const T = fast ? 60 : W && !reduced() ? 8000 : 900;
        checkUntil = performance.now() + T;
        cue('whoosh', { dur: 0.8, v: 0.06 });
        subtitle('Aurelia looks along the glass of the east half…', T / 1000, 'act');
        feedbackTo(el.eastFeedback, 'Aurelia is looking…', '');
        render();
        view.endTimers.push(setTimeout(() => {
          checkUntil = 0;
          if (modal.style.display === 'none') return;
          const wrong = pivotsWrong();
          if (!wrong) { mirrorsRight(); return; }
          // (12-12) only yes or no, never how many; and the look costs a candle of the three, so the page must do the work
          const n = num(KEYS.checks) + 1;
          set(KEYS.checks, String(n));
          EH_().fail();
          checkBack = performance.now() + (W && !reduced() ? 12000 : 1500);
          view.endTimers.push(setTimeout(render, (W && !reduced() ? 12000 : 1500) + 60));
          cue('wrong', { v: 0.12 });
          feedbackTo(el.eastFeedback, 'Not yet. A candle goes out.', 'error');
          loseCandle('ask');
          render();
        }, T));
        return true;
      }
      function mirrorsRight() {
        set(KEYS.act, '3');
        set(KEYS.chase, '0');
        loadPivots();
        lives = 3; relightUntil = 0; saveCandles();   // the glass tells the truth now: three fresh candles for the man in the glass
        cue('reveal', { v: 0.25 });
        // the panel keeps the line; over the scene the beat speaks once, in its subtitle (two layers would cover Hermes)
        feedbackTo(el.eastFeedback, 'Every mirror folds onto its twin!', 'ok', true);
        subtitle('The east half rings true: the hall folds onto itself.', 4.5, 'act');
        talk(AS('One hall and its reflection. Now the glass tells the truth.'), 's26-mirrors-right');
        say('Someone is in the glass ahead of me. A man in a dark cloak.');
        man.k = -1; man.on = false; man.next = performance.now() + (W && !reduced() ? 6500 : 600);
        render();
      }

      // ---- Act III: the man in the glass. Four panes, one after the other, each further east ----
      const CHASE = [{ bay: [7, 1], d: 'E', life: 14 }, { bay: [9, 0], d: 'N', life: 12 }, { bay: [11, 0], d: 'W', life: 18 }, { bay: [11, 2], d: 'E', life: 11 }];
      // (12-12) the fading is the act's clock: "No hurry" stops it only for whoever asked the system for reduced motion
      const noHurry = () => reduced() && get(KEYS.nohurry) === 'true';
      const CATCH_HOLD = 1.2;   // seconds the lifted candle must stay on his pane
      function loadCandles() {
        let c = null;
        try { c = JSON.parse(get(KEYS.candles) || 'null'); } catch (e) { c = null; }
        lives = c && c.n >= 0 && c.n <= 3 ? c.n : 3;
        relightUntil = c && c.until ? c.until : 0;
        if (lives === 0 && !relighting()) lives = 3;
      }
      function saveCandles() { set(KEYS.candles, JSON.stringify({ n: lives, until: relightUntil })); }
      // (12-12) a candle out has a cost: the three are the lives of the east half. All three out sends Hermes back to the silver
      // axis, and what the act had won is lost: in Act II the raiders' mirrors hang as they left them, in Act III the man in the
      // glass starts again from his first pane (the doors and the last walk with him). Aurelia relights the candles there
      const ASK_REACT = [AS('Not yet. One candle spent on looking.'), AS('Not yet. One candle left: read your page before you call me.')];
      function loseCandle(why) {
        const a = act();
        if ((a !== 2 && a !== 3) || isDone()) return false;
        lives = Math.max(0, lives - 1);
        set(KEYS.snuffed, String(num(KEYS.snuffed) + 1));
        if (a === 3) CH_().fail();
        if (!snd('candle_snuff', { volume: 0.55 })) cue('whoosh', { dur: 0.3, v: 0.06 });
        sceneCandleOut();
        if (lives === 0) {
          relightUntil = Date.now() + (W && !reduced() ? 7000 : 1500);
          man.on = false; man.k = -1; man.seen = -1;
          if (a === 2) {
            pivState = PIVOTS.map((p) => p.raided);
            set(KEYS.pivots, JSON.stringify(pivState));
            subtitle('The last candle is out. In the dark the raiders’ mirrors swing back.', 6, 'act');
            feedbackTo(el.eastFeedback, 'All candles out. The mirrors hang as the raiders left them. Back to the axis.', 'error');
            talk(AS('Dark, and they swung them back. Read the page first, Hermes.'));
          } else {
            set(KEYS.chase, '0'); set(KEYS.door, 'false'); wrongDoor = 0;
            if (W) W.feather.userData.shown = false;
            subtitle('The last candle is out. The man in the glass is gone. Back to the axis.', 6, 'act');
            feedbackTo(el.eastFeedback, 'All candles out. The chase starts again from the axis.', 'error');
            talk(AS('Back to the axis, Hermes. He will show in the first pane again.'));
          }
          saveCandles();
          // the act starts again where it began: on the silver axis (the caller's own walk back is let go)
          resetting = true; queued = [];
          setTimeout(() => sceneReset(() => { resetting = false; toAxis(); }), W && !reduced() ? 900 : 0);
          render();
          return true;
        }
        talk(why === 'ask' ? ASK_REACT[Math.min(1, 2 - lives)] : CANDLE_REACT[Math.min(2, 3 - lives - 1)]);
        saveCandles();
        render();
        return false;
      }
      function man3Tick() {
        const now = performance.now(), t = Date.now();
        const dt = lastTick ? Math.min(0.5, (now - lastTick) / 1000) : 0;
        lastTick = now;
        if (modal.style.display === 'none' || document.hidden) return;
        if (relightUntil && t >= relightUntil) {
          relightUntil = 0; lives = 3; saveCandles();
          if (act() === 2 || act() === 3) { feedbackTo(el.eastFeedback, 'Aurelia relit three candles. On you go!', 'ok'); cue('flame', { v: 0.12 }); man.next = now + 1800; }
          render();
        }
        if (part3() !== 'chase' || relighting()) { if (man.on) { man.on = false; render(); } return; }
        if (!man.on) {
          if (!man.next || now < man.next || !canAct()) return;
          man.k = chaseN(); man.on = true; man.age = 0; man.fade = 0;
          if (man.seen !== man.k) { man.seen = man.k; subtitle(CHASE_WORDS[man.k], 5.5, 'act'); if (man.k === 0) talk(HS('A man in the glass, Silvia! Light him before he goes.'), 's26-man'); }
          else subtitle('He is back, in the same pane.', 3, 'act');
          if (!snd('whisper_pass', { volume: 0.35 })) cue('shimmer', { deg: 2, v: 0.12 });
          render();
          return;
        }
        if (canAct()) man.age += dt;
        const life = CHASE[man.k].life;
        if (!noHurry() && man.age > life) {
          man.on = false; man.next = now + 2600;
          feedbackTo(el.eastFeedback, 'He faded. He will show again in the same place.', 'error');
          loseCandle('chase');
        }
      }
      setInterval(man3Tick, 200);
      // she lit him: Hermes in the bay, the candle lifted toward his pane (with no WebGL: the candle lifted in that bay)
      function tryCatch(dir) {
        if (part3() !== 'chase' || !man.on) return false;
        const c = CHASE[man.k];
        if (!same(pos, c.bay) || (W && dir !== c.d)) return false;
        man.on = false; man.caught = performance.now();
        const n = chaseN() + 1;
        set(KEYS.chase, String(n));
        cue('shimmer', { deg: 4, v: 0.16 });
        sceneCaught(c);
        talk(CATCH_REACT[n - 1]);
        if (n < 4) {
          man.next = performance.now() + (W && !reduced() ? 5000 : 600);
          feedbackTo(el.eastFeedback, 'Lit! He is gone, further east.', 'ok');
        } else doorsAppear();
        render();
        return true;
      }
      function doorsAppear() {
        feedbackTo(el.eastFeedback, 'Two doors now: the bright one, and one a bay lower.', 'ok');
        subtitle('He is gone into the bright door. Two doors remain.', 5.5, 'act');
        say('Two doors: the bright one, and a plain one a bay lower. Which?');
        if (W) { W.feather.userData.shown = true; if (W.fx && !reduced()) W.fx.sparks.emit({ x: CH_X, y: 0.3, z: CH_Z + 0.4 }, 26, { color: 0xffd27a, size: [0.05, 0.1], speed: [0.2, 0.7], up: [0.5, 1.4], life: [0.8, 1.6], alpha: 0.9, gravity: -0.8, drag: 0.6, spread: 0.3 }); }
      }
      function wrongDoorChosen() {
        wrongDoor += 1;
        loseCandle('door');
        if (wrongDoor === 1 && window.RelicUse && window.RelicUse.has && window.RelicUse.has('surveyor_compass') && get(KEYS.compass) !== 'true') setTimeout(() => { if (modal.style.display !== 'none' && !isDone() && get(KEYS.compass) !== 'true' && part3() === 'door') askCompass(); }, 1400);
      }
      function chooseDoor() {
        set(KEYS.door, 'true');
        resetting = true;
        cue('reveal', { v: 0.22 });
        subtitle('The plain door gives. Now the count: twenty paces from the gate.', 5, 'act');
        say('The plain door gives! But first, the Order’s twenty paces.');
        talk(AS('Back to my lamp, Hermes. I will count aloud.'), 's26-walk');
        setTimeout(() => sceneReset(() => { resetting = false; backToGate(true); feedbackTo(el.eastFeedback, 'The last count: twenty paces from the West gate.', ''); }), W && !reduced() ? 2600 : 0);
        render();
      }
      // the compass from the satchel: the needle does not care what the glass shows
      function useCompass() {
        if (isDone() || !axisOpen()) return false;
        set(KEYS.compass, 'true');
        cue('tick', { f: 1400, v: 0.08 });
        say('The needle ignores the glass. The real door is one bay lower.');
        feedbackTo(el.eastFeedback, 'The compass: the true door is one bay lower.', 'ok');
        react('listen');
        render();
        return true;
      }
      function askCompass() {
        const R = window.RelicUse;
        if (!R || !R.ask) return;
        R.ask({
          who: 'Hermes asks', ask: 'Anything in the satchel that glass cannot fool?', want: 'surveyor_compass',
          onRight: () => useCompass()   // (a wrong relic: the tray's own reply is enough, as in the other rooms)
        });
      }
      if (window.RelicUse && window.RelicUse.register) {
        window.RelicUse.register('surveyor_compass', () => {
          if (modal.style.display === 'none' || isDone() || !axisOpen()) return false;
          return useCompass();
        });
      }

      function completeStation() {
        set(KEYS.done, 'true');
        if (typeof window.addRelicToInventory === 'function') { window.addRelicToInventory('mirror_fragment_7'); window.addRelicToInventory('feather_twin'); }
        if (!cue('win') && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        // the scene says it (the closing film, or the line under the chamber): the panel keeps it, the scene does not say it twice
        feedbackTo(el.eastFeedback, 'Twenty paces, and the threshold!', 'ok', modal.style.display !== 'none');
        if (window.EclipseNotebook && window.EclipseNotebook.clue) { try { window.EclipseNotebook.clue('reflection'); } catch (e) {} }
        applyVictory();
        say('Twenty paces! A golden feather on the threshold, and Fragment VII.');
        render();
        if (typeof window.updatePathTabsUI === 'function') window.updatePathTabsUI();
        justWon = true;
        if (modal.style.display !== 'none') {
          justSet = true;
          sceneWin();
        } else { grantGlyph(); showMirror(); }
      }
      let justSet = false, justWon = false, rewardTimer = 0, glyphGiven = false;
      function grantGlyph() {
        if (glyphGiven) return;
        glyphGiven = true;
        if (window.EclipseGlyphCard && window.EclipseGlyphCard.grant) { try { window.EclipseGlyphCard.grant('H', 's26'); } catch (e) {} }
      }

      // ---- The reward (hub/js/reward-screen.js): the plan with the twenty paces, Fragment VII, the feather's twin ----
      const FRAGMENT = { id: 'mirror_fragment_7', name: 'Fragment VII of the Mirror · The Hall of Mirrors', category: 'Mirror Fragment', image: 'assets/items/item_mirror_fragment_7.png', origin: 'The Hall of Mirrors · Tower III · Station 26', lore: 'A piece of the mirror of Tower III. In it, a roof of green copper under snow. Seven of nine.' };
      const FEATHER = { id: 'feather_twin', name: 'The Twin of the Golden Feather', category: 'Relic', image: 'assets/items/item_feather_twin.png', origin: 'The threshold of the inner chamber · Station 26', lore: 'A golden feather, the twin of the one in the satchel, left across the threshold by the man in the glass.' };
      const reward = window.EclipseReward ? window.EclipseReward.create({
        modal, label: 'Your reward for the Hall of Mirrors', className: 'mirrors-reward',
        back: () => el.done, onRelic: () => { justWon = false; },
        cue: () => { if (!cue('shimmer', { deg: 26 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime(); },
        onWire: () => leaveForWire()
      }) : null;
      const PX = 30;   // pixels of the little plans per bay
      function planPath(route) {
        return route.map((p, i) => (i ? 'L' : 'M') + ((p[0] + 0.5) * PX) + ' ' + ((p[1] + 0.5) * PX)).join(' ');
      }
      function rewardMap() {
        const d = planPath(ROUTE);
        let walls = '';
        STONE_W.concat(STONE_W.map(([a, b]) => [fold(a), fold(b)])).forEach(([a, b]) => { walls += segOf(a, b, 'stroke="#5a3a1a" stroke-width="4" stroke-linecap="round"'); });
        PAPER_GLASS_W.concat(PAPER_GLASS_W.map(([a, b]) => [fold(a), fold(b)])).forEach(([a, b]) => { walls += segOf(a, b, 'stroke="#3f6f96" stroke-width="2" stroke-dasharray="3 3"'); });
        return '<svg viewBox="-40 -14 440 178" class="mirrors-rw-plan" role="img" aria-label="The plan of the hall with the twenty paces from the West gate to the inner chamber">'
          + '<rect x="0" y="0" width="' + COLS * PX + '" height="' + ROWS * PX + '" fill="rgba(90,58,26,0.04)" stroke="#5a3a1a" stroke-width="3"/>'
          + '<line x1="' + AXIS * PX + '" y1="-8" x2="' + AXIS * PX + '" y2="' + (ROWS * PX + 8) + '" stroke="#7d8796" stroke-width="1.6" stroke-dasharray="6 5"/>' + walls
          + '<rect x="' + COLS * PX + '" y="' + 3 * PX + '" width="' + PX + '" height="' + PX + '" fill="rgba(184,134,11,0.18)" stroke="#5a3a1a" stroke-width="2"/>'
          + '<path class="mirrors-rw-route" d="' + d + '" fill="none" stroke="#b45309" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/>'
          + ROUTE.slice(1).map((p, i) => '<circle class="mirrors-rw-pace" style="--t:' + (1.2 + i * 0.08).toFixed(2) + 's" cx="' + ((p[0] + 0.5) * PX) + '" cy="' + ((p[1] + 0.5) * PX) + '" r="3.2" fill="#b45309" stroke="#fff4d6" stroke-width="1"/>').join('')
          + '<text x="-30" y="' + (2.5 * PX + 4) + '" font-size="12" fill="#5a3a1a" font-family="Cinzel, serif">W</text><text x="' + (COLS * PX + 34) + '" y="' + (3.5 * PX + 4) + '" font-size="12" fill="#5a3a1a" font-family="Cinzel, serif">E</text>'
          + '<text x="' + (AXIS * PX) + '" y="' + (ROWS * PX + 22) + '" text-anchor="middle" font-size="9" fill="#7a5a30" font-family="Cinzel, serif" letter-spacing="1">TWENTY VENETIAN PACES</text></svg>';
      }
      function segOf(a, b, attrs) {
        // the line between two neighbouring bays, in the little plans' pixels
        if (a[0] !== b[0]) { const x = Math.max(a[0], b[0]) * PX; return '<line x1="' + x + '" y1="' + a[1] * PX + '" x2="' + x + '" y2="' + (a[1] + 1) * PX + '" ' + attrs + '/>'; }
        const y = Math.max(a[1], b[1]) * PX; return '<line x1="' + a[0] * PX + '" y1="' + y + '" x2="' + (a[0] + 1) * PX + '" y2="' + y + '" ' + attrs + '/>';
      }
      function showReward() {
        clearTimeout(rewardTimer);
        if (!reward || !isDone() || modal.style.display === 'none') return;
        const bumps = num(KEYS.bumps), resets = num(KEYS.resets), notes = WH_().level() + EH_().level() + CH_().level(), out = num(KEYS.snuffed), checks = num(KEYS.checks);
        reward.show({
          kicker: 'Station 26 · The Hall of Mirrors', title: 'The Chamber Is Open',
          sub: 'Silvia read the west half by candle, swung the raiders’ mirrors back, followed the man in the glass, and walked Hermes twenty Venetian paces from the West gate to the inner chamber, not one more.',
          mapLabel: 'The twenty paces', map: rewardMap(),
          stats: [[bumps, 'pane of glass touched', 'panes of glass touched'], [resets, 'count begun again', 'counts begun again'], [checks, 'look along the axis that found a mirror wrong', 'looks along the axis that found mirrors wrong'], [out, 'candle gone out', 'candles gone out'], [notes, 'note from Aurelia', 'notes from Aurelia']],
          flawless: bumps === 0 && resets === 0 && notes === 0 && out === 0 && checks === 0 ? '✦ Twenty paces, and not one of them wasted ✦' : '',
          relics: [
            { id: 'mirror_fragment_7', img: './assets/items/item_mirror_fragment_7.png', name: 'Fragment VII', desc: 'Seven ninths of the mirror of Tower III', isNew: justWon },
            { id: 'feather_twin', img: './assets/items/item_feather_twin.png', name: 'The Twin of the Golden Feather', desc: 'Left across the threshold by the man in the glass', isNew: justWon }
          ],
          blocks: [
            { label: 'Across the threshold', lines: ['A golden feather, the twin of the one in the satchel.', 'The man in the glass walked ahead of Hermes and never once turned round.'] },
            { label: 'In the mirror of the chamber', lines: ['A woman in grey, for a moment, and one straight line drawn on the glass.', 'When Hermes turned round, there was nobody.'] }
          ],
          glyph: 'H',
          next: 'Next · Hermes on the Field Wire', stay: 'Stay in the hall'
        });
      }
      function leaveForWire() {
        justSet = false;
        closeMirrorsModal();
        const go = () => {
          if (typeof window.switchMapPath === 'function') window.switchMapPath('stage', true);
          else if (window.StageMirror && typeof window.StageMirror.refresh === 'function') window.StageMirror.refresh();
          const wireTab = document.querySelector('[data-view="view-field-wire"]');
          if (wireTab) wireTab.click();
          if (typeof window.showDesertToast === 'function') window.showDesertToast('✦ Fragment VII is in the mirror of Tower III ✦ Hermes is waiting for you on the Field Wire.');
        };
        const acquire = (item, then) => { try { window.openItemAcquiredModal(item, then); } catch (e) { then(); } };
        if (justWon && typeof window.openItemAcquiredModal === 'function') {
          justWon = false;
          setTimeout(() => acquire(FRAGMENT, () => setTimeout(() => acquire(FEATHER, go), 240)), 260);
        } else go();
      }
      const mk = (tag, attrs, parent) => {
        const n = document.createElementNS(NS, tag);
        Object.keys(attrs).forEach((k) => n.setAttribute(k, attrs[k]));
        if (parent) parent.appendChild(n);
        return n;
      };
      function drawFragment() {
        const D = window.STAGE_MIRROR;
        if (!el.fragment || el.fragment.childNodes.length) return;
        const pts = D && D.shards && D.shards[6] ? D.shards[6].points : [[20, 10], [90, 30], [80, 90], [12, 70]];
        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
        const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0, s = Math.max(w, h);
        el.fragment.setAttribute('viewBox', (x0 - 6) + ' ' + (y0 - 6) + ' ' + (s + 12) + ' ' + (s + 12));
        const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ') + ' Z';
        const defs = mk('defs', {}, el.fragment);
        mk('path', { d }, mk('clipPath', { id: 'mirrors-frag-clip' }, defs));
        const grad = mk('linearGradient', { id: 'mirrors-frag-glass', x1: '0', y1: '0', x2: '0', y2: '1' }, defs);
        mk('stop', { offset: '0', 'stop-color': '#1c2a3c' }, grad);
        mk('stop', { offset: '1', 'stop-color': '#3a4a5e' }, grad);
        mk('path', { d, fill: 'url(#mirrors-frag-glass)' }, el.fragment);
        // a roof of green copper under snow: a dome on a drum, a ridge, snow on every ledge
        const g = mk('g', { 'clip-path': 'url(#mirrors-frag-clip)' }, el.fragment);
        const cx = x0 + w * 0.5, by = y0 + h * 0.78, R = s * 0.3;
        mk('rect', { x: cx - R * 1.25, y: by, width: R * 2.5, height: h, fill: '#cfc6b4' }, g);
        mk('path', { d: 'M' + (cx - R) + ' ' + by + ' A' + R + ' ' + R * 0.95 + ' 0 0 1 ' + (cx + R) + ' ' + by + ' Z', fill: '#4f8f78' }, g);
        mk('path', { d: 'M' + (cx - R * 0.98) + ' ' + (by - R * 0.18) + ' A' + R + ' ' + R * 0.95 + ' 0 0 1 ' + (cx + R * 0.98) + ' ' + (by - R * 0.18) + ' L' + (cx + R * 0.7) + ' ' + (by - R * 0.5) + ' A' + R * 0.72 + ' ' + R * 0.5 + ' 0 0 0 ' + (cx - R * 0.7) + ' ' + (by - R * 0.5) + ' Z', fill: '#f4f6fb' }, g);
        mk('rect', { x: cx - R * 0.08, y: by - R * 1.3, width: R * 0.16, height: R * 0.36, fill: '#4f8f78' }, g);
        mk('rect', { x: cx - R * 1.25, y: by - 2, width: R * 2.5, height: 5, fill: '#f4f6fb' }, g);
        for (let i = 0; i < 16; i++) mk('circle', { cx: x0 + ((i * 37) % 100) / 100 * w, cy: y0 + ((i * 53) % 100) / 100 * h * 0.7, r: 1.4, fill: '#ffffff', opacity: 0.8 }, g);
        mk('path', { d, fill: 'none', stroke: '#e6ecf4', 'stroke-width': 3 }, el.fragment);
      }
      function applyVictory() {
        if (el.victoryText) el.victoryText.textContent = 'Read by candle, the mirrors swung back, the man in the glass lit, the true door found. Twenty paces, and the threshold.';
        drawFragment();
      }

      // ---- The little plan in the corner of the hall: what the page draws, and the trail of every pace ----
      let planTrail = null, planDot = null, planDrawn = false;
      function drawPlan() {
        if (planDrawn || !el.plan) return;
        planDrawn = true;
        const P0 = el.plan;
        mk('rect', { x: 0, y: 0, width: COLS * PX, height: ROWS * PX, class: 'mirrors-plan-floor' }, P0);
        mk('rect', { x: -5, y: -5, width: COLS * PX + 10, height: ROWS * PX + 10, class: 'mirrors-plan-wall' }, P0);
        mk('rect', { x: -9, y: 2 * PX + 3, width: 14, height: PX - 6, class: 'mirrors-plan-gap' }, P0);
        mk('rect', { x: COLS * PX - 5, y: 3 * PX + 3, width: 14, height: PX - 6, class: 'mirrors-plan-gap' }, P0);
        mk('rect', { x: COLS * PX + 5, y: 3 * PX - 2, width: PX, height: PX + 4, class: 'mirrors-plan-chamber' }, P0);
        mk('line', { x1: AXIS * PX, y1: -12, x2: AXIS * PX, y2: ROWS * PX + 12, class: 'mirrors-plan-axis' }, P0);
        STONE_W.concat(STONE_W.map(([a, b]) => [fold(a), fold(b)])).forEach(([a, b]) => { P0.insertAdjacentHTML('beforeend', segOf(a, b, 'class="mirrors-plan-stone"')); });
        PAPER_GLASS_W.concat(PAPER_GLASS_W.map(([a, b]) => [fold(a), fold(b)])).forEach(([a, b]) => { P0.insertAdjacentHTML('beforeend', segOf(a, b, 'class="mirrors-plan-glass"')); });
        ALCOVES.forEach((a) => {
          const x = (a.bay[0] + 0.5) * PX, top = a.out[1] < 0, y = top ? -5 : ROWS * PX + 5;
          mk('path', { d: 'M' + (x - 9) + ' ' + y + ' A9 9 0 0 ' + (top ? 1 : 0) + ' ' + (x + 9) + ' ' + y, class: 'mirrors-plan-alcove' }, P0);
          const t = mk('text', { x, y: top ? y + 20 : y - 12, class: 'mirrors-plan-num', 'text-anchor': 'middle' }, P0); t.textContent = a.name;
        });
        const dx = (DARK[0] + 0.5) * PX, dy = (DARK[1] + 0.5) * PX;
        mk('path', { d: 'M' + dx + ' ' + (dy - 11) + ' L' + (dx + 7) + ' ' + (dy - 4) + ' L' + (dx + 6) + ' ' + (dy + 10) + ' L' + (dx - 6) + ' ' + (dy + 10) + ' L' + (dx - 7) + ' ' + (dy - 4) + ' Z', class: 'mirrors-plan-dark' }, P0);
        const lab = (t, x, y, c) => { const n = mk('text', { x, y, class: c || 'mirrors-plan-label', 'text-anchor': 'middle' }, P0); n.textContent = t; };
        lab('W', -22, 2.5 * PX + 6); lab('E', COLS * PX + 5 + PX / 2, 3.5 * PX + 6, 'mirrors-plan-label is-in');
        planTrail = mk('path', { class: 'mirrors-plan-trail', d: '' }, P0);
        planDot = mk('g', { class: 'mirrors-plan-hermes' }, P0);
        mk('circle', { r: 10, class: 'mirrors-plan-ring' }, planDot);
        mk('circle', { r: 4.5, class: 'mirrors-plan-dot' }, planDot);
      }
      function paintPlan() {
        if (!planDot) return;
        planDot.setAttribute('transform', 'translate(' + ((pos[0] + 0.5) * PX) + ' ' + ((pos[1] + 0.5) * PX) + ')');
        if (planTrail) planTrail.setAttribute('d', trail.length > 1 ? planPath(trail) : '');
        if (el.plan) el.plan.setAttribute('aria-label', 'The plan of the hall, as on the page. ' + readout());
      }

      // ---- Hint 3 of the east half, acted out: the little plan folds along the silver axis, and the trail of the west half
      // (the paces of this count there, or else the right paces she knows) lands mirrored on the east. It says what the third
      // note says ("fold the page and look at what falls on top of what"), on her own trail, and nothing more ----
      let foldBtn = null, foldGhost = null, foldRaf = 0;
      function foldTrail() {
        const pts = [];
        for (let i = 1; i < trail.length; i++) { const p = trail[i]; if (!inGrid(p) || !westHalf(p)) break; pts.push(p); }
        if (pts.length >= 2) return pts;
        return ROUTE.slice(1, best() + 1).filter((p) => inGrid(p) && westHalf(p));
      }
      function foldClear() {
        cancelAnimationFrame(foldRaf); folding = false; foldShown = false;
        if (el.plan) el.plan.querySelectorAll('.mirrors-plan-fold, .mirrors-plan-ghost').forEach((n) => n.remove());
        foldGhost = null;
        const box = el.plan && el.plan.closest('.mirrors3d-map'); if (box) box.classList.remove('is-folding');
      }
      function foldPlan(why) {
        if (!el.plan || !planDrawn || folding || modal.style.display === 'none' || isDone() || !axisOpen()) return false;
        foldClear();
        folding = true;
        const pts = foldTrail(), ax = AXIS * PX;
        const segs = (list, cls) => list.map(([a, b]) => segOf(a, b, 'class="' + cls + '"')).join('');
        // the half that turns over: paper, the west partitions, the west trail, and a shade that deepens as it stands on edge
        const g = mk('g', { class: 'mirrors-plan-fold' }, el.plan);
        const flap = mk('g', { class: 'mirrors-plan-flap' }, g);
        mk('rect', { x: -5, y: -5, width: ax + 5, height: ROWS * PX + 10, class: 'mirrors-plan-flap-paper' }, flap);
        flap.insertAdjacentHTML('beforeend', segs(STONE_W, 'mirrors-plan-stone') + segs(PAPER_GLASS_W, 'mirrors-plan-glass'));
        if (pts.length >= 2) mk('path', { d: planPath(pts), class: 'mirrors-plan-flap-trail' }, flap);
        const shade = mk('rect', { x: -5, y: -5, width: ax + 5, height: ROWS * PX + 10, class: 'mirrors-plan-flap-shade', opacity: 0 }, flap);
        // what stays: the west trail, mirrored onto the east half, under the trail of this count
        const land = () => {
          if (pts.length >= 2) {
            foldGhost = mk('path', { d: planPath(pts.map(fold)), class: 'mirrors-plan-ghost' }, null);
            el.plan.insertBefore(foldGhost, planTrail || null);
          }
          foldShown = true;
        };
        const box = el.plan.closest('.mirrors3d-map');
        cue('whoosh', { dur: 0.6, v: 0.06 });
        hushNotice();   // the offer (or the last line of the hall) gives way: only the fold's subtitle shows
        if (why === 'hint' || why === 'ask') subtitle('Aurelia folds the little plan along the silver axis.', 4.5, 'act');
        if (reduced()) { g.remove(); land(); folding = false; render(); return true; }
        if (box) box.classList.add('is-folding');
        const T0 = performance.now(), TURN = 1100, FADE = 500;
        let landed = false;
        const tick = (now) => {
          const u = clamp((now - T0) / TURN, 0, 1), e = ease(u), sx = Math.cos(Math.PI * e);
          flap.setAttribute('transform', 'translate(' + ax + ' 0) scale(' + sx.toFixed(4) + ' 1) translate(' + (-ax) + ' 0)');
          shade.setAttribute('opacity', (0.55 * Math.sin(Math.PI * e)).toFixed(3));
          if (u >= 1 && !landed) { landed = true; land(); cue('tick', { f: 1600, v: 0.05 }); }
          if (landed) {
            const f = clamp((now - T0 - TURN) / FADE, 0, 1);
            g.setAttribute('opacity', (1 - f).toFixed(3));
            if (f >= 1) {
              g.remove(); folding = false;
              setTimeout(() => { if (box) box.classList.remove('is-folding'); }, 900);
              render(); return;
            }
          }
          foldRaf = requestAnimationFrame(tick);
        };
        foldRaf = requestAnimationFrame(tick);
        render();
        return true;
      }

      // ---- (11-12, clear game: clear-ui.js) what to do now: one line in the panel and in Notes, and a coach mark on the real
      //      thing to touch while that is what she has to do (or after a while with nothing done) ----
      const GOAL = 'Bring Hermes from the West gate into the inner chamber in exactly twenty paces.';
      function nowLine() {
        const a = act(), p3 = part3();
        if (a === 4) return 'Done! The chamber is open.';
        if (relighting()) return 'Aurelia is lighting the candles again. Wait a moment.';
        if (counting()) {
          const west = westHalf(pos) || same(pos, GATE);
          if (!onRoute()) return 'Off the true path. Go back to the West gate.';
          if (west && readAt !== trail.length - 1) return paces === 0 && a === 1 ? 'Hold beside Hermes: he lifts his candle. Watch his shadow.' : 'Lift the candle: hold beside Hermes.';
          if (shadowDir()) return 'Step where his shadow falls.';
          return 'On to the chamber: twenty paces in all.';
        }
        if (a === 2) {
          if (performance.now() < checkUntil) return 'Aurelia is looking along the axis…';
          if (swingNear().length) return 'Tap a swinging mirror beside Hermes to swing it.';
          return 'Set each swinging mirror like its twin across the axis. A wrong ask costs a candle.';
        }
        if (p3 === 'chase') {
          if (!man.on) return 'Watch the glass for the man in the dark cloak.';
          return same(pos, CHASE[man.k].bay) ? 'Hold the candle toward him, now!' : 'He is in the glass! Bring Hermes to his bay.';
        }
        if (p3 === 'door') return 'Two doors at the east end. Walk Hermes into the true one.';
        return 'Twenty paces from the West gate.';
      }
      let gv = null;
      const project = (x, y, z) => {
        if (!W || !el.stage3d || !W.camera) return null;
        gv = gv || new W.T.Vector3();
        const v = gv.set(x, y, z).project(W.camera), b = el.stage3d.getBoundingClientRect();
        if (v.z > 1) return null;
        return { x: b.left + (v.x + 1) / 2 * b.width, y: b.top + (1 - v.y) / 2 * b.height };
      };
      // a standing thing in the hall: from the floor to y1 metres, at least minW pixels wide
      const standRect = (x, z, y1, minW) => {
        const a = project(x, 0, z), b = project(x, y1, z);
        if (!a || !b) return null;
        const h = Math.max(34, Math.abs(a.y - b.y));
        return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, w: Math.max(minW || 40, h * 0.6), h };
      };
      const bayRect = (p) => {
        const w = worldOf(p), a = project(w[0] - S * 0.4, 0.02, w[1]), b = project(w[0] + S * 0.4, 0.02, w[1]), c = project(w[0], 0.02, w[1]);
        return a && b && c ? { x: c.x, y: c.y, w: Math.max(44, Math.abs(b.x - a.x)), h: Math.max(30, Math.abs(b.x - a.x) * 0.45) } : null;
      };
      const hermesRect = () => (W && W.hermes ? standRect(W.hermes.position.x, W.hermes.position.z, 1.9, 54) : null);
      const pivotRect = (i) => {
        if (!W || !W.pivots || !W.pivots[i]) return null;
        const v = new W.T.Vector3(0, -0.08 - PH / 2, 0);
        W.pivots[i].hinge.localToWorld(v);
        const p = project(v.x, v.y, v.z);
        return p && { x: p.x, y: p.y, w: 70, h: 96 };
      };
      const manRect = () => {
        if (!man.on || man.k < 0) return null;
        const c = CHASE[man.k], w = worldOf(c.bay), d = DIRS[c.d];
        return standRect(w[0] + d[0] * S / 2, w[1] + d[1] * S / 2, 2.1, 60);
      };
      const shownBtn = (b) => !!b && !b.hidden && b.getClientRects().length > 0;
      let guideKey = '', idleSince = performance.now(), swungNow = 0;
      function guideHints() {
        const a = act();
        if (a === 1) return WEST_HINT_TEXTS.slice(0, WH_().level());
        if (a === 2) return EAST_HINT_TEXTS.slice(0, EH_().level());
        if (a === 3) return CHASE_HINT_TEXTS.slice(0, CH_().level());
        return [];
      }
      function guideTick() {
        const CU = window.ClearUI;
        if (!CU || !CU.on(modal) || modal.style.display === 'none') return;
        const line = nowLine(), hints = guideHints(), key = line + '|' + hints.length + '|' + act();
        if (key !== guideKey) {
          guideKey = key;
          if (el.dispatch) el.dispatch.textContent = line;
          CU.notes(modal, { goal: GOAL, now: line, hints });
        }
        const a = act(), p3 = part3(), idle = performance.now() - idleSince;
        const ghostOn = !!(ghostEl && !ghostEl.hidden);
        let c = null;
        if (isDone() || (cine && cine.active) || view.film || resetting || replaying || ghostOn || !W) c = null;
        else if (counting()) {
          const west = westHalf(pos) || same(pos, GATE), i = trail.length - 1;
          if (!onRoute()) {
            const b = [el.toGate, el.toGateEast].find(shownBtn);
            if (b) c = { id: 'gate', text: 'Back to the West gate', side: 'left', target: b };
          } else if (west && readAt !== i && (!gestureSeen() || readCount < 2 || idle > 12000)) {
            c = { id: 'lift', text: 'Hold beside Hermes to lift his candle', side: 'top', target: hermesRect };
          } else if (shadowDir() && (paces < 2 || idle > 12000)) {
            const to = add(pos, DIRS[shadowDir()]);
            c = { id: 'step' + to.join(), text: 'Step where his shadow falls', side: 'top', target: () => bayRect(to) };
          } else if (idle > 12000) c = { id: 'lift-idle', text: 'Lift the candle, then step', side: 'top', target: hermesRect };
        } else if (a === 2) {
          const near = swingNear();
          if (performance.now() < checkUntil) c = null;
          else if (near.length && (swungNow < 2 || idle > 12000)) { const i = near[0].i; c = { id: 'swing' + i, text: 'Tap the mirror to swing it', side: 'top', target: () => pivotRect(i) }; }
          else if (swungNow >= 1 && idle > 12000 && shownBtn(el.check) && !el.check.disabled) c = { id: 'check', text: 'Ask Aurelia to check', side: 'left', target: el.check };
        } else if (p3 === 'chase') {
          if (man.on && !relighting()) c = { id: 'man' + man.k + (same(pos, CHASE[man.k].bay) ? 'here' : ''), text: same(pos, CHASE[man.k].bay) ? 'Hold the candle toward this pane' : 'He is in this pane! Bring Hermes beside it', side: 'top', target: manRect };
        } else if (p3 === 'door') {
          if (wrongDoor > 0 && shownBtn(el.compass)) c = { id: 'compass', text: 'Something in the satchel?', side: 'left', target: el.compass };
        }
        if (c) CU.coach(modal, c); else if (CU.coachId(modal)) CU.uncoach(modal);
      }
      ['pointerdown', 'keydown'].forEach((ev) => modal.addEventListener(ev, () => { idleSince = performance.now(); }, { passive: true }));
      setInterval(guideTick, 250);

      const SIDE = { N: 'north', E: 'east', S: 'south', W: 'west' };
      function render() {
        const done = isDone(), axis = axisOpen(), a = act(), p3 = part3();
        WH_().refresh(); EH_().refresh(); CH_().refresh();
        if (el.east) el.east.classList.toggle('is-locked', !axis);
        if (el.eastWhere) {
          // the calm panel turns the title into a head (part, title, line): only its line changes with the act
          const desc = a <= 2 ? 'the swinging mirrors' : 'the man in the glass, the doors, the twenty paces';
          const d = el.eastWhere.querySelector('.calm-head-desc');
          if (d) { const t = desc.charAt(0).toUpperCase() + desc.slice(1); if (d.textContent !== t) d.textContent = t; }
          else if (!el.eastWhere.children.length) el.eastWhere.textContent = 'II · The east half: ' + desc;
          // the panel has two halves but the room has three acts: the kicker over each half counts the acts
          const kick = (where, t) => { const k = where && where.querySelector('.calm-kicker'); if (k && k.textContent !== t) k.textContent = t; };
          kick(document.querySelector('#mirrors-west .chasm3d-where'), 'Part I of III');
          kick(el.eastWhere, a <= 2 ? 'Part II of III' : 'Part III of III');
        }
        const text = readout();
        if (el.readWest) el.readWest.textContent = text;
        if (el.readEast) el.readEast.textContent = text;
        const busy = replaying || resetting;
        [el.replay, el.replayEast].forEach((b) => { if (b) b.hidden = true; });
        [el.toGate, el.toGateEast].forEach((b) => {
          if (!b) return;
          const free = freeWalk();
          b.hidden = done || (free ? same(pos, ROUTE[10]) : same(pos, GATE)) || (b === el.toGate ? axis : !axis);
          b.disabled = busy;
          b.textContent = free ? '↺ Back to the silver axis' : '↺ Back to the West gate';
        });
        // the candle, for the room without WebGL (in 3D it is the gesture)
        if (el.lift) {
          el.lift.hidden = done || !!W; el.lift.disabled = busy || !canAct();
          // the panel shows one part at a time: past the axis the button goes with Hermes into the east half (the man in the glass)
          const host = (a >= 2 && el.east ? el.east : document.getElementById('mirrors-west'))?.querySelector('.mirrors-actions');
          if (host && el.lift.parentNode !== host) host.insertBefore(el.lift, host.firstChild);
        }
        // Act II: swing the mirrors beside him, and ask Aurelia to look
        if (el.swings) {
          const near = a === 2 ? swingNear() : [];
          const sig = near.map((o) => o.i + o.d + pivState[o.i]).join() + (canAct() ? 1 : 0);
          if (el.swings.dataset.sig !== sig) {
            el.swings.dataset.sig = sig;
            el.swings.textContent = '';
            near.forEach((o) => {
              const b = document.createElement('button');
              b.type = 'button'; b.className = 'chasm3d-btn mirrors-swing'; b.dataset.piv = String(o.i);
              const st = pivState[o.i];
              b.textContent = '↻ Swing the ' + SIDE[o.d] + ' mirror' + (st === 0 ? ' (down)' : st === 1 ? ' (half-way)' : ' (up)');
              b.disabled = !canAct();
              b.addEventListener('click', () => swingPivot(o.i, 'button'));
              el.swings.appendChild(b);
            });
          }
          el.swings.hidden = !near.length;
        }
        if (el.check) {
          el.check.hidden = done || a !== 2;
          const wait = performance.now() < checkBack;
          el.check.disabled = !canAct() || wait;
          el.check.textContent = performance.now() < checkUntil ? '🏮 Aurelia is looking…' : wait ? '🏮 Aurelia is walking back…' : '🏮 Ask Aurelia to check';
          el.check.title = 'She answers yes or no. A wrong ask costs a candle.';
        }
        if (el.nohurry) {
          el.nohurry.hidden = done || a !== 3 || p3 !== 'chase' || !reduced();   // (12-12) an aid for reduced motion only
          el.nohurry.setAttribute('aria-pressed', noHurry() ? 'true' : 'false');
          el.nohurry.textContent = noHurry() ? '⏳ No hurry: on' : '⏳ No hurry';
        }
        if (el.compass) el.compass.hidden = done || !axis || !(window.RelicUse && window.RelicUse.has && window.RelicUse.has('surveyor_compass'));
        if (foldBtn) {
          foldBtn.hidden = done || a !== 2 || !(EH_().level() >= 3 || foldOffered);
          foldBtn.disabled = folding;
          foldBtn.textContent = foldShown ? '🗺 Fold the little plan again' : '🗺 Fold the little plan';
          foldBtn.classList.toggle('is-offer', foldOffered && !foldShown && EH_().level() < 3);
        }
        if (el.hint) {
          const hint = done ? '' : a === 1 && WH_().level() >= 2 ? '✦ Aurelia: lift the candle before every step. A lantern answers only on the true path.'
            : a === 2 && EH_().level() >= 2 ? '✦ Aurelia: they built one half, and the glass built the other.'
            : a === 3 && CH_().level() >= 2 ? '✦ Aurelia: he walks the Order’s way, a little further east each time.' : '';
          // (a clear game keeps its hints in Notes and on the Wire: this line would say it twice)
          el.hint.style.display = hint && !(window.ClearUI && window.ClearUI.on(modal)) ? '' : 'none';
          el.hint.textContent = hint;
        }
        if (el.victory) el.victory.style.display = done ? '' : 'none';
        if (el.pad) el.pad.hidden = done;
        guideKey = ''; guideTick();
        statusLine();
        paintPlan();
        mood();
        syncWorld();
      }
      function mood() {
        const amb = window.EclipseAmbience;
        if (amb && amb.intensity && modal.style.display !== 'none') amb.intensity(isDone() ? 0.6 : axisOpen() ? 0.42 : 0.32 + 0.01 * paces);
      }

      // ---- The hall in 3D. One bay is S metres; the plan's x (east) is the world's x, the plan's y (south) the world's z ----
      const P = window.EclipsePaint, SC = window.EclipseScenery;
      const S = 2.0, WH = 2.6, PW = S - 0.34, PH = WH - 0.36, PY = 0.16 + PH / 2, KERB = 0.07;
      const wx = (x) => (x - 5.5) * S, wz = (y) => (y - 2) * S;
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const ease = (u) => u * u * (3 - 2 * u);
      const faceYaw = (dx, dz) => Math.atan2(-dx, -dz);
      function shortTurn(a, b) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
      const CH_X = 12.0, CH_D = 2.5, CH_Z = wz(3);          // the inner chamber: its doorway on x = 12, its mirror on the east wall
      const MIRROR_X = CH_X + CH_D;
      // where Hermes stands in a bay (the gate and the chamber are not bays of the grid)
      const worldOf = (p) => same(p, DOOR) ? [CH_X + 0.55, CH_Z - 0.5] : same(p, GATE) ? [wx(-1) + 0.25, wz(2)] : [wx(p[0]), wz(p[1])];
      let W = null, raf = 0, lastT = 0, cine = null, howtoPage = 0;
      const view = { snapNext: true, phase: '', film: '', walk: null, bump: null, axisT: 0, popeT: 0, winT: 0, speakerT: 0, blinkT: 0, snuffT: 0, endTimers: [], hover: null, filmBay: null, filmFace: null };
      // for one shot of the opening film Hermes stands two bays in, facing the first pane of the hall, so his twin is seen in it
      // (the game's own place, the West gate, is not touched; he is back there when the film ends)
      const FILM_BAY = [1, 2];
      function filmPlace(bay, face) {
        const was = view.filmBay;
        if ((!bay && !was) || (bay && was && same(bay, was))) return;
        view.filmBay = bay ? bay.slice() : null; view.filmFace = bay ? face : null;
        if (!W || !W.hermes) return;
        const w = worldOf(bay || pos), d = DIRS[view.filmFace || facing];
        view.walk = null; view.bump = null;
        W.hermes.position.set(w[0], 0.02, w[1]); W.hermes.rotation.y = faceYaw(d[0], d[1]); W.hermes.updateMatrixWorld(true);
        if (!bay) W.cam.p = null;      // back in the game: a cut, under the film's last fade
      }

      const PIV_ANG = [0, 0.8, 1.5];   // a swinging mirror: down, half-way (crooked), up under the cornice
      function buildWorld() {
        const T = window.THREE;
        if (!T || !P || !SC || !el.stage3d) return null;
        let renderer;
        try { renderer = new T.WebGLRenderer({ canvas: el.stage3d, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
        const lowPower = (navigator.hardwareConcurrency || 4) <= 4;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.75));
        renderer.outputEncoding = T.sRGBEncoding;
        if (T.ReinhardToneMapping) { renderer.toneMapping = T.ReinhardToneMapping; renderer.toneMappingExposure = 1.12; }
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        renderer.localClippingEnabled = true;     // the reflections are cut to the panes they are seen in
        const scene = new T.Scene();
        scene.background = new T.Color(0x07060b);
        scene.fog = new T.Fog(0x07060b, 17, 36);
        // the near plane sits at 0.15 (not 0.05): the depth then holds a floor 2 cm from the ground under it without striping
        const camera = new T.PerspectiveCamera(42, 16 / 10, 0.15, 120);
        const paint = SC.paint();
        if (SC.env) SC.env(renderer, scene, { mode: 'stage' });
        const glowTex = P.canvasTex(64, 64, (g, w) => {
          const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
          gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
        });
        const glow = (color, op) => new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op == null ? 0 : op, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        const solid = (geo, mat, x, y, z, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; (parent || scene).add(m); return m; };
        const dummy = new T.Object3D();
        // several boxes (or other shapes) baked into one geometry
        const merge = (parts) => {
          const pos = [], nor = [], uv = [];
          parts.forEach(([g, x, y, z, rx, ry, rz]) => {
            const gg = (g.index ? g.toNonIndexed() : g.clone());
            dummy.position.set(x || 0, y || 0, z || 0); dummy.rotation.set(rx || 0, ry || 0, rz || 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
            gg.applyMatrix4(dummy.matrix);
            pos.push(...gg.attributes.position.array); nor.push(...gg.attributes.normal.array);
            if (gg.attributes.uv) uv.push(...gg.attributes.uv.array); else for (let i = 0; i < gg.attributes.position.count; i++) uv.push(0, 0);
          });
          const geo = new T.BufferGeometry();
          geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
          return geo;
        };

        // ---- Light: a dim violet night in the hall, the warm lanterns, the chamber glowing at the far end ----
        const hemi = new T.HemisphereLight(0x8a84b4, 0x1a1008, 0.36);
        scene.add(hemi);
        const key = new T.DirectionalLight(0xb4bce4, 0.2);
        key.position.set(-6, 14, 9); scene.add(key);
        const hermesLight = new T.PointLight(0xffc27a, 1.2, 6.5, 1.6); scene.add(hermesLight);
        const pool = [0, 1, 2].map(() => { const l = new T.PointLight(0xffb468, 0, 5.2, 1.7); scene.add(l); return l; });
        // the lantern behind Hermes: the only light that throws a shadow, and it throws his ahead of him
        const spot = new T.SpotLight(0xffd8a0, 0, 11, 0.85, 0.7, 1.1);
        spot.castShadow = true;
        spot.shadow.mapSize.set(lowPower ? 512 : 1024, lowPower ? 512 : 1024);
        // the bias along the normal keeps the marble from striping under the lantern's low light (shadow acne)
        spot.shadow.camera.near = 0.2; spot.shadow.camera.far = 11; spot.shadow.bias = -0.0005; spot.shadow.normalBias = 0.045;
        scene.add(spot); scene.add(spot.target);
        const chamberLight = new T.PointLight(0xfff0cc, 1.1, 5, 1.5);
        chamberLight.position.set(CH_X + 1.4, 2.1, CH_Z); scene.add(chamberLight);

        // ---- What the glass reflects when no one stands before it: the hall's own warm points in the violet dark ----
        let env = null;
        try {
          const pm = new T.PMREMGenerator(renderer);
          const envTex = P.canvasTex(256, 128, (g, w, h) => {
            const gr = g.createLinearGradient(0, 0, 0, h);
            gr.addColorStop(0, '#1a1830'); gr.addColorStop(0.45, '#4a4260'); gr.addColorStop(0.55, '#6a5a58'); gr.addColorStop(1, '#2a2018');
            g.fillStyle = gr; g.fillRect(0, 0, w, h);
            const r = P.rng(26);
            for (let i = 0; i < 26; i++) {
              const x = r() * w, y = h * (0.35 + r() * 0.25), rad = 4 + r() * 10, gg = g.createRadialGradient(x, y, 0, x, y, rad);
              gg.addColorStop(0, 'rgba(255,214,150,0.95)'); gg.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = gg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
            }
            g.fillStyle = 'rgba(220,228,255,0.25)'; for (let i = 0; i < 12; i++) g.fillRect(r() * w, h * 0.1 + r() * h * 0.25, 2 + r() * 20, 1 + r() * 3);
          });
          envTex.mapping = T.EquirectangularReflectionMapping;
          env = pm.fromEquirectangular(envTex).texture;
          pm.dispose();
        } catch (e) { env = null; }

        // ---- The floor: rose and white marble in squares of a metre, the bays marked by a finer line, the silver axis inlaid ----
        const HALL_W = COLS * S, HALL_D = ROWS * S;
        const floorTex = P.canvasTex(1920, 800, (g, w, h) => {
          const r = P.rng(2626), t = 80;
          for (let i = 0; i < 24; i++) for (let j = 0; j < 10; j++) {
            const light = ((i + j) & 1) === 0, tone = r();
            g.fillStyle = light ? 'rgb(' + Math.round(214 + tone * 22) + ',' + Math.round(204 + tone * 20) + ',' + Math.round(192 + tone * 18) + ')'
              : 'rgb(' + Math.round(132 + tone * 20) + ',' + Math.round(86 + tone * 16) + ',' + Math.round(84 + tone * 14) + ')';
            g.fillRect(i * t, j * t, t, t);
            g.strokeStyle = light ? 'rgba(120,110,120,0.22)' : 'rgba(240,220,210,0.16)'; g.lineWidth = 1.2;
            for (let v = 0; v < 2; v++) { g.beginPath(); let x = i * t + r() * t, y = j * t; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 30; y += t / 5; g.lineTo(x, y); } g.stroke(); }
          }
          g.strokeStyle = 'rgba(40,30,30,0.55)'; g.lineWidth = 2;
          for (let i = 0; i <= 24; i++) { g.beginPath(); g.moveTo(i * t, 0); g.lineTo(i * t, h); g.stroke(); }
          for (let j = 0; j <= 10; j++) { g.beginPath(); g.moveTo(0, j * t); g.lineTo(w, j * t); g.stroke(); }
          g.strokeStyle = 'rgba(30,20,20,0.75)'; g.lineWidth = 4;
          for (let i = 0; i <= 24; i += 2) { g.beginPath(); g.moveTo(i * t, 0); g.lineTo(i * t, h); g.stroke(); }
          for (let j = 0; j <= 10; j += 2) { g.beginPath(); g.moveTo(0, j * t); g.lineTo(w, j * t); g.stroke(); }
          for (let i = 0; i < 2600; i++) { g.fillStyle = (r() < 0.5 ? 'rgba(0,0,0,' : 'rgba(255,255,255,') + (0.03 + r() * 0.05) + ')'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
          // the silver axis, dashed as on the page
          for (let y = 6; y < h; y += 66) { g.fillStyle = '#e8ecf4'; g.fillRect(w / 2 - 5, y, 10, 40); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(w / 2 - 2, y + 2, 3, 36); }
        });
        const floorMat = paint({ map: floorTex, color: 0xb0a6ac, roughness: 0.28, metalness: 0.06, envMapIntensity: 0.85 }, 0xffe8d0, 0.05);
        const floor = new T.Mesh(new T.PlaneGeometry(HALL_W, HALL_D), floorMat);
        floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
        const darkStone = paint({ color: 0x3a3440 }, 0xc8c0ff, 0.05);
        const landing = new T.Mesh(new T.PlaneGeometry(8, 2.6), darkStone);
        landing.rotation.x = -Math.PI / 2; landing.position.set(wx(-1) - 2.6, 0.001, wz(2)); landing.receiveShadow = true; scene.add(landing);
        const chamberFloor = new T.Mesh(new T.PlaneGeometry(CH_D, S), paint({ color: 0x6a6070 }, 0xffe0a0, 0.05));
        chamberFloor.rotation.x = -Math.PI / 2; chamberFloor.position.set(CH_X + CH_D / 2, 0.001, CH_Z); chamberFloor.receiveShadow = true; scene.add(chamberFloor);
        if (SC.tex && SC.tex.eclipse) {
          const sign = new T.Mesh(new T.CircleGeometry(0.62, 40), new T.MeshBasicMaterial({ map: SC.tex.eclipse(0xb8924a, 0x2a2434), color: 0x9a96a0, transparent: true, polygonOffset: true, polygonOffsetFactor: -4 }));
          sign.rotation.x = -Math.PI / 2; sign.position.set(CH_X + 1.35, 0.006, CH_Z); scene.add(sign);
        }
        const outer = new T.Mesh(new T.PlaneGeometry(80, 60), paint({ color: 0x100e14 }));
        // well below the floor, so the two never fight for a pixel
        outer.rotation.x = -Math.PI / 2; outer.position.y = -0.12; outer.receiveShadow = true; scene.add(outer);

        // ---- Materials of the walls ----
        const rep = (t, rx, ry) => {
          const c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(rx, ry);
          if (t.userData && t.userData.__pbr) c.userData = { __pbr: t.userData.__pbr };
          return c;
        };
        const ash26 = SC.tex.ashlar(26, 4, 2, [154, 146, 166]), giltKit = SC.tex.metal('gilt', 26), ironKit = SC.tex.metal('iron', 26);
        const marble26 = SC.tex.marble(0xdcd4ca, 0x8e8496, 26);
        const stoneMat = paint({ map: rep(ash26, 1, 1), color: 0x9c94a8, roughness: 0.78, envMapIntensity: 0.6 }, 0xc8c0ff, 0.1);
        const capMat = paint({ map: rep(marble26, 1, 1), color: 0xc2b8b4, roughness: 0.36, envMapIntensity: 0.75 }, 0xfff0d8, 0.14);
        const gilt = paint({ map: giltKit.map, color: 0xd0a04a, metalness: 0.86, roughness: 0.26, emissive: 0x1a1004, envMapIntensity: 0.95 }, 0xffe0a0, 0.32);
        const iron = paint({ map: ironKit.map, color: 0x343030, metalness: 0.8, roughness: 0.42, envMapIntensity: 0.85 }, 0xffd0a0, 0.12);
        // old silvered glass: bright in the middle, clouded and foxed toward the frame
        const foxTex = P.canvasTex(256, 256, (g, w, h) => {
          g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
          const r = P.rng(77);
          const gr = g.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.72);
          gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(120,104,84,0.55)');
          g.fillStyle = gr; g.fillRect(0, 0, w, h);
          for (let i = 0; i < 90; i++) {
            const edge = r() < 0.75, x = edge ? (r() < 0.5 ? r() * 40 : w - r() * 40) : r() * w, y = r() * h, rad = 1 + r() * 6;
            g.fillStyle = 'rgba(' + (90 + r() * 40) + ',' + (76 + r() * 30) + ',60,' + (0.2 + r() * 0.35) + ')'; g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
          }
          g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 3;
          for (let i = 0; i < 3; i++) { g.beginPath(); const x = 40 + i * 40 + r() * 30; g.moveTo(x, 10); g.lineTo(x + 70, h - 10); g.stroke(); }
        });
        const glassMat = new T.MeshStandardMaterial({ color: 0xd8dfe8, map: foxTex, metalness: 0.92, roughness: 0.07, envMap: env, envMapIntensity: 1.3, transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false });
        const darkMat = new T.MeshStandardMaterial({ color: 0x030208, metalness: 0.2, roughness: 0.02, envMap: env, envMapIntensity: 0.12, transparent: true, opacity: 0.14, side: T.DoubleSide, depthWrite: false });

        // ---- Geometries: a stone partition, its coping, a pane in its gilt frame, a pilaster at every corner ----
        const stoneGeo = new T.BoxGeometry(S + 0.04, WH, 0.26).translate(0, WH / 2, 0);
        const capGeo = new T.BoxGeometry(S + 0.08, 0.09, 0.34).translate(0, 0.045, 0);
        const paneGeo = new T.PlaneGeometry(PW, PH).translate(0, PY, 0);
        const FT = 0.075, FD = 0.12;
        const frameGeo = merge([
          [new T.BoxGeometry(PW + FT * 2, FT, FD), 0, PY + PH / 2 + FT / 2, 0], [new T.BoxGeometry(PW + FT * 2, FT, FD), 0, PY - PH / 2 - FT / 2, 0],
          [new T.BoxGeometry(FT, PH, FD), -(PW / 2 + FT / 2), PY, 0], [new T.BoxGeometry(FT, PH, FD), PW / 2 + FT / 2, PY, 0],
          [new T.BoxGeometry(PW + 0.3, 0.12, 0.2), 0, 0.06, 0],                       // a low sill of dark wood on the floor
          [new T.SphereGeometry(0.06, 10, 8), 0, PY + PH / 2 + FT + 0.04, 0]            // and a gilt boss at the top
        ]);
        const postGeo = new T.BoxGeometry(0.3, WH + 0.16, 0.3).translate(0, (WH + 0.16) / 2, 0);
        const postCapGeo = merge([[new T.BoxGeometry(0.38, 0.08, 0.38), 0, 0.04, 0], [new T.SphereGeometry(0.1, 12, 8), 0, 0.14, 0]]);

        // ---- Every edge of the plan: a stone partition, a pane, a black pane, or nothing at all ----
        const specs = { stone: [], glass: [], dark: [], post: [] };
        const addEdge = (a, b, k) => {
          if (PIVOT_AT.has(keyOf(a, b))) return;               // the swinging mirrors are built on their own, below
          const vertical = a[1] === b[1];                       // neighbours east-west: the partition runs north-south
          const x = vertical ? (wx(a[0]) + wx(b[0])) / 2 : wx(a[0]), z = vertical ? wz(a[1]) : (wz(a[1]) + wz(b[1])) / 2;
          const s = { x, z, ry: vertical ? Math.PI / 2 : 0, h: 1, kind: k };
          if (k === 'stone' || k === 'wall') specs.stone.push(s);
          else if (isGlass(k)) specs.glass.push(s);
          else if (k === 'dark') specs.dark.push(s);
        };
        for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) {
          const p = [x, y];
          [[x + 1, y], [x, y + 1]].forEach((n) => addEdge(p, n, edge(p, n)));
          if (x === 0) addEdge([-1, y], p, edge([-1, y], p));
          if (y === 0) addEdge(p, [x, -1], edge(p, [x, -1]));
        }
        // the gate's landing and the chamber have walls of their own
        specs.stone.push({ x: wx(-1), z: wz(1.5), ry: 0, h: 1 }, { x: wx(-1), z: wz(2.5), ry: 0, h: 1 });
        specs.stone.push({ x: CH_X + CH_D / 2, z: CH_Z - S / 2, ry: 0, h: 1, sx: CH_D / (S + 0.04) }, { x: CH_X + CH_D / 2, z: CH_Z + S / 2, ry: 0, h: 1, sx: CH_D / (S + 0.04) });
        for (let vx = 0; vx <= COLS; vx++) for (let vy = 0; vy <= ROWS; vy++) {
          const ek = (a, b) => PIVOT_AT.has(keyOf(a, b)) ? 'glass' : edgeStatic(a, b);
          const ks = [ek([vx - 1, vy - 1], [vx, vy - 1]), ek([vx - 1, vy], [vx, vy]), ek([vx - 1, vy - 1], [vx - 1, vy]), ek([vx, vy - 1], [vx, vy])];
          const realEdges = [[vx - 1, vy - 1], [vx, vy - 1], [vx - 1, vy], [vx, vy]].some(inGrid);
          if (realEdges && ks.some((k) => !isWay(k) && k !== 'dark')) specs.post.push({ x: (vx - 6) * S, z: (vy - 2.5) * S, ry: 0, h: 1 });
        }
        specs.post.push({ x: wx(-1) - S / 2, z: wz(1.5), ry: 0, h: 1 }, { x: wx(-1) - S / 2, z: wz(2.5), ry: 0, h: 1 });
        specs.post.push({ x: MIRROR_X, z: CH_Z - S / 2, ry: 0, h: 1 }, { x: MIRROR_X, z: CH_Z + S / 2, ry: 0, h: 1 });

        const insts = [];
        function inst(geo, mat, list, opts) {
          const m = new T.InstancedMesh(geo, mat, Math.max(1, list.length));
          m.count = list.length; m.castShadow = !!(opts && opts.shadow); m.receiveShadow = true; m.frustumCulled = false;
          m.instanceMatrix.setUsage(T.DynamicDrawUsage);
          scene.add(m);
          const rec = { m, list, top: !!(opts && opts.top) };
          insts.push(rec);
          list.forEach((s, i) => placeOne(rec, s, i));
          m.instanceMatrix.needsUpdate = true;
          return m;
        }
        function placeOne(rec, s, i) {
          dummy.position.set(s.x, rec.top ? (s.capY || WH) * s.h : 0, s.z);
          dummy.rotation.set(0, s.ry, 0);
          dummy.scale.set(s.sx || 1, rec.top ? 1 : Math.max(0.001, s.h), 1);
          dummy.updateMatrix();
          rec.m.setMatrixAt(i, dummy.matrix);
        }
        inst(stoneGeo, stoneMat, specs.stone, { shadow: true });
        inst(capGeo, capMat, specs.stone, { top: true });
        const glassInst = inst(paneGeo, glassMat, specs.glass);
        glassInst.renderOrder = 2;
        inst(frameGeo, gilt, specs.glass, { shadow: true });
        inst(paneGeo, darkMat, specs.dark).renderOrder = 2;
        specs.post.forEach((s) => { s.capY = WH + 0.16; });
        inst(postGeo, stoneMat, specs.post, { shadow: true });
        inst(postCapGeo, gilt, specs.post, { top: true });
        const allSpecs = specs.stone.concat(specs.glass, specs.dark, specs.post);
        // ---- The five swinging mirrors of the east half: a pane in a gilt frame, hung from a brass axle under the cornice ----
        const pTop = PY + PH / 2 + FT;
        const pivFrameGeo = merge([
          [new T.BoxGeometry(PW + FT * 2, FT, FD), 0, -FT / 2, 0], [new T.BoxGeometry(PW + FT * 2, FT, FD), 0, -FT * 1.5 - PH, 0],
          [new T.BoxGeometry(FT, PH, FD), -(PW / 2 + FT / 2), -FT - PH / 2, 0], [new T.BoxGeometry(FT, PH, FD), PW / 2 + FT / 2, -FT - PH / 2, 0],
          [new T.SphereGeometry(0.055, 10, 8), 0, -FT * 2 - PH - 0.03, 0]
        ]);
        const pivPaneGeo = new T.PlaneGeometry(PW, PH).translate(0, -FT - PH / 2, 0);
        const axleGeo = new T.CylinderGeometry(0.04, 0.04, S - 0.02, 12).rotateZ(Math.PI / 2);
        const pivots = PIVOTS.map((pv, i) => {
          const a = pv.a, b = pv.b, vertical = a[1] === b[1];
          const x = vertical ? (wx(a[0]) + wx(b[0])) / 2 : wx(a[0]), z = vertical ? wz(a[1]) : (wz(a[1]) + wz(b[1])) / 2;
          const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = vertical ? Math.PI / 2 : 0; scene.add(g);
          solid(axleGeo, gilt, 0, pTop + 0.02, 0, g);
          const hinge = new T.Group(); hinge.position.y = pTop; g.add(hinge);
          const mat = glassMat.clone(); mat.envMap = env;
          const pane = new T.Mesh(pivPaneGeo, mat); pane.renderOrder = 2; hinge.add(pane);
          const fr = solid(pivFrameGeo, gilt, 0, 0, 0, hinge);
          pane.userData.piv = i; fr.userData.piv = i;
          const rec = { g, hinge, pane, fr, mat, x, z, vertical, h: 1, sign: 1, ang: PIV_ANG[pivState[i]] };
          hinge.rotation.x = rec.ang;
          return rec;
        });
        // the bright door: the pane in a door's frame by the chamber, with a light behind it that is not there
        const brightGlow = glow(0xfff0c8, 0.22); brightGlow.scale.set(2.2, 2.8, 1); brightGlow.position.set(CH_X + 0.35, 1.3, wz(2)); scene.add(brightGlow);

        // ---- The doorways: the West gate, the chamber door and, beside it, the pane in a door's frame that lies ----
        const lintelGeo = new T.BoxGeometry(0.34, 0.42, S + 0.1);
        const archGeo = new T.TorusGeometry(S / 2 - 0.16, 0.055, 8, 24, Math.PI);
        const doorway = (x, z) => {
          const g = new T.Group(); g.position.set(x, 0, z); scene.add(g);
          solid(lintelGeo, stoneMat, 0, WH - 0.05, 0, g);
          const a = solid(archGeo, gilt, 0, WH - 0.26 - (S / 2 - 0.16), 0, g); a.rotation.y = Math.PI / 2; a.scale.set(1, 1.15, 1);
          solid(new T.BoxGeometry(0.16, 0.16, 0.16), gilt, 0, WH - 0.2, 0, g);
          return g;
        };
        doorway(wx(-1) + S / 2, wz(2));
        doorway(CH_X, CH_Z);
        doorway(CH_X, wz(2));

        // ---- The mirrored alcoves IV and VI (north) and V, V (south): a round niche of stone behind a pane, an arch above ----
        const nicheGeo = new T.CylinderGeometry(0.78, 0.78, WH, 24, 1, true, 0, Math.PI);
        const nicheMat = paint({ map: rep(ash26, 2, 1), color: 0x766e84, side: T.BackSide, roughness: 0.8 }, 0xc8c0ff, 0.08);
        const alcoveAt = {};
        ALCOVES.forEach((a) => {
          const north = a.out[1] < 0, x = wx(a.bay[0]), z = north ? wz(0) - S / 2 : wz(ROWS - 1) + S / 2;
          const n = solid(nicheGeo, nicheMat, x, WH / 2, z, null);
          n.rotation.y = north ? Math.PI / 2 : -Math.PI / 2; n.castShadow = false;
          const arch = solid(archGeo, gilt, x, WH - 0.1, z); arch.scale.set(0.95, 0.5, 1);
          alcoveAt[a.bay.join()] = { x, z, north };
        });

        // ---- The black glass by the East door: a faceted obelisk of polished obsidian in bay (10,3), giving back no candle ----
        const obsidian = new T.MeshPhysicalMaterial({ color: 0x090810, metalness: 0.72, roughness: 0.05, clearcoat: 1.0, clearcoatRoughness: 0.04, envMap: env, envMapIntensity: 0.9, emissive: 0x08040e });
        // (in a group standing on the floor, so it sinks with the partitions when it stands between the camera and Hermes)
        const darkGroup = new T.Group(); darkGroup.position.set(wx(DARK[0]), 0, wz(DARK[1])); darkGroup.rotation.y = 0.3; scene.add(darkGroup);
        solid(new T.CylinderGeometry(0.32, 0.5, 2.15, 6, 1), obsidian, 0, 1.075, 0, darkGroup);
        solid(new T.ConeGeometry(0.32, 0.42, 6), obsidian, 0, 2.36, 0, darkGroup);
        darkGroup.userData.h = 1;

        // ---- The lantern stands of the west half: turned standards and Venetian cages ----
        const standGeo = merge([
          [new T.LatheGeometry([[0.001, 0], [0.22, 0], [0.2, 0.05], [0.12, 0.09], [0.05, 0.14], [0.028, 0.18], [0.001, 0.18]].map((q) => new T.Vector2(q[0], q[1])), 16), 0, 0, 0],
          [new T.CylinderGeometry(0.022, 0.032, 2.1, 10), 0, 1.18, 0],
          [new T.SphereGeometry(0.045, 10, 8), 0, 2.22, 0],
          [new T.BoxGeometry(0.32, 0.028, 0.028), 0.14, 2.2, 0],
          [new T.ConeGeometry(0.11, 0.11, 6), 0.27, 2.06, 0, Math.PI, 0, 0]
        ]);
        const cageGeo = merge([
          [new T.CylinderGeometry(0.078, 0.095, 0.2, 6, 1), 0, 0, 0],
          [new T.LatheGeometry([[0.001, 0.09], [0.105, 0.09], [0.075, 0.14], [0.02, 0.19], [0.001, 0.22]].map((q) => new T.Vector2(q[0], q[1])), 8), 0, 0, 0]
        ]);
        const stands = [];
        reachable.forEach((k) => {
          const p = k.split(',').map(Number);
          if (!inGrid(p) || !westHalf(p)) return;
          const i = routeAt(p), c = [wx(p[0]), wz(p[1])];
          let ox, oz;
          if (i >= 1 && i < ROUTE_DIRS.length && westHalf(ROUTE[i])) {
            const d = DIRS[ROUTE_DIRS[i]], side = [-d[1], d[0]];
            ox = -d[0] * 0.66 + side[0] * 0.6; oz = -d[1] * 0.66 + side[1] * 0.6;
          } else { ox = 0.62; oz = -0.62; }
          const x = c[0] + ox, z = c[1] + oz, yaw = Math.atan2(-oz, ox) + Math.PI;   // the arm reaches toward the middle of the bay
          stands.push({ p, i, x, z, yaw, lamp: new T.Vector3(x + Math.cos(-yaw) * 0.27, 1.92, z + Math.sin(-yaw) * 0.27), k: 0, flare: 0 });
        });
        const standInst = new T.InstancedMesh(standGeo, iron, stands.length);
        const cageInst = new T.InstancedMesh(cageGeo, new T.MeshBasicMaterial({ color: 0xffffff }), stands.length);
        stands.forEach((s, n) => {
          dummy.position.set(s.x, 0, s.z); dummy.rotation.set(0, s.yaw, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); standInst.setMatrixAt(n, dummy.matrix);
          dummy.position.copy(s.lamp); dummy.rotation.set(0, 0, 0); dummy.updateMatrix(); cageInst.setMatrixAt(n, dummy.matrix);
          cageInst.setColorAt(n, new T.Color(0x2a2420));
          s.glow = glow(0xffc070, 0); s.glow.scale.set(0.9, 0.9, 1); s.glow.position.copy(s.lamp); scene.add(s.glow);
        });
        [standInst, cageInst].forEach((m) => { m.castShadow = m === standInst; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); });
        if (cageInst.instanceColor) cageInst.instanceColor.setUsage(T.DynamicDrawUsage);

        // ---- The inner chamber: a carved marble pedestal with Fragment VII, the feather on the threshold, the great mirror ----
        const marble = paint({ map: rep(marble26, 1, 1), color: 0xe6ddd4, roughness: 0.3, envMapIntensity: 0.8 }, 0xfff4e0, 0.18);
        const ped = new T.Group(); ped.position.set(CH_X + 1.45, 0, CH_Z); scene.add(ped);
        solid(new T.BoxGeometry(0.58, 0.11, 0.58), marble, 0, 0.055, 0, ped);
        solid(new T.LatheGeometry([[0.001, 0], [0.22, 0], [0.21, 0.05], [0.16, 0.12], [0.135, 0.45], [0.15, 0.78], [0.2, 0.84], [0.001, 0.86]].map((q) => new T.Vector2(q[0], q[1])), 24), marble, 0, 0.11, 0, ped);
        solid(new T.BoxGeometry(0.46, 0.08, 0.46), marble, 0, 1.01, 0, ped);
        const D = window.STAGE_MIRROR;
        const shardPts = D && D.shards && D.shards[6] ? D.shards[6].points : [[20, 10], [90, 30], [80, 90], [12, 70]];
        const shardTex = P.canvasTex(256, 256, (g, w, h) => {
          const xs = shardPts.map((p) => p[0]), ys = shardPts.map((p) => p[1]);
          const x0 = Math.min(...xs), y0 = Math.min(...ys), sz = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0);
          const k = (w - 20) / sz, X = (p) => 10 + (p[0] - x0) * k, Y = (p) => 10 + (p[1] - y0) * k;
          g.beginPath(); shardPts.forEach((p, i) => (i ? g.lineTo(X(p), Y(p)) : g.moveTo(X(p), Y(p)))); g.closePath();
          g.save(); g.clip();
          const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#1c2a40'); sky.addColorStop(1, '#46566c'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
          const cx = w * 0.5, by = h * 0.74, R = w * 0.3;
          g.fillStyle = '#cfc6b4'; g.fillRect(cx - R * 1.3, by, R * 2.6, h);
          g.fillStyle = '#4f8f78'; g.beginPath(); g.ellipse(cx, by, R, R * 0.95, 0, Math.PI, 0); g.fill();
          g.fillStyle = '#f4f6fb'; g.beginPath(); g.ellipse(cx, by - R * 0.2, R * 0.97, R * 0.8, 0, Math.PI * 1.08, Math.PI * 1.92); g.lineTo(cx, by - R * 0.95); g.fill();
          g.fillStyle = '#4f8f78'; g.fillRect(cx - R * 0.07, by - R * 1.32, R * 0.14, R * 0.4);
          g.fillStyle = '#f4f6fb'; g.fillRect(cx - R * 1.3, by - 3, R * 2.6, 7);
          for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc((i * 37 % 100) / 100 * w, (i * 53 % 100) / 100 * h * 0.7, 1.6, 0, Math.PI * 2); g.fill(); }
          g.restore();
          g.strokeStyle = '#eef2f8'; g.lineWidth = 6; g.beginPath(); shardPts.forEach((p, i) => (i ? g.lineTo(X(p), Y(p)) : g.moveTo(X(p), Y(p)))); g.closePath(); g.stroke();
        });
        // the fragment itself (the picture of the satchel: the shard cut from the mirror's own photograph); the drawing above
        // stands in until it has loaded, or if it never does
        const shard = new T.Mesh(new T.PlaneGeometry(0.5, 0.5), new T.MeshBasicMaterial({ map: shardTex, transparent: true, alphaTest: 0.05, side: T.DoubleSide }));
        const itemTex = (file, done) => {
          try {
            new T.TextureLoader().load('./assets/items/' + file, (t) => { t.encoding = T.sRGBEncoding; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); done(t); });
          } catch (e) {}
        };
        itemTex('item_mirror_fragment_7.png', (t) => { shard.material.map = t; shard.material.alphaTest = 0.35; shard.material.needsUpdate = true; shard.scale.set(1.15, 1.15, 1); });
        shard.position.set(0, 1.42, 0); ped.add(shard);
        const shardGlow = glow(0xbfe0ff, 0.45); shardGlow.scale.set(1.2, 1.2, 1); shardGlow.position.set(0, 1.42, 0); ped.add(shardGlow);
        // the great mirror of the chamber, where the Mirror Speaker is seen, and only there
        const bigPane = new T.Mesh(new T.PlaneGeometry(1.6, 2.2), new T.MeshStandardMaterial({ color: 0xd8dfe8, map: foxTex, metalness: 0.92, roughness: 0.06, envMap: env, envMapIntensity: 1.2, transparent: true, opacity: 0.45, depthWrite: false }));
        bigPane.position.set(MIRROR_X - 0.04, 1.3, CH_Z); bigPane.rotation.y = -Math.PI / 2; bigPane.renderOrder = 2; scene.add(bigPane);
        const bigFrame = solid(merge([
          [new T.BoxGeometry(1.8, 0.12, 0.12), 0, 2.46, 0], [new T.BoxGeometry(1.8, 0.12, 0.12), 0, 0.14, 0],
          [new T.BoxGeometry(0.12, 2.4, 0.12), -0.85, 1.3, 0], [new T.BoxGeometry(0.12, 2.4, 0.12), 0.85, 1.3, 0],
          [new T.SphereGeometry(0.11, 12, 8), 0, 2.62, 0]
        ]), gilt, MIRROR_X - 0.04, 0, CH_Z); bigFrame.rotation.y = -Math.PI / 2;
        // behind the glass, a shallow niche of the same stone: room enough for the woman in grey to stand in the mirror
        // (she is clipped to the pane, so only what the glass frames of her is ever seen)
        solid(new T.BoxGeometry(0.26, WH, S + 0.3), stoneMat, MIRROR_X + 1.45, WH / 2, CH_Z);
        [-1, 1].forEach((k) => solid(new T.BoxGeometry(1.32, WH, 0.2), stoneMat, MIRROR_X + 0.72, WH / 2, CH_Z + k * (S / 2 + 0.05)));
        const lineMat = new T.MeshBasicMaterial({ color: 0xf4f8ff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
        const speakerLine = new T.Mesh(new T.BoxGeometry(0.01, 0.014, 1), lineMat);
        speakerLine.position.set(MIRROR_X - 0.07, 1.62, CH_Z); speakerLine.scale.z = 0.001; scene.add(speakerLine);
        // the golden feather, across the threshold
        // the feather is the picture of the satchel laid flat on the stone (item_feather_twin.png), so the one she sees on the
        // threshold is the one she carries away; a small drawn vane stands in until it has loaded
        const featherMat = paint({ color: 0xd8a640, metalness: 0.7, roughness: 0.3, emissive: 0x3a2404, side: T.DoubleSide }, 0xfff0b0, 0.5);
        const vane = new T.Shape();
        vane.moveTo(0, 0); vane.bezierCurveTo(0.07, 0.12, 0.08, 0.36, 0.015, 0.58); vane.bezierCurveTo(-0.04, 0.4, -0.06, 0.15, 0, 0);
        const feather = new T.Group();
        const vaneMesh = new T.Mesh(new T.ShapeGeometry(vane, 16), featherMat); vaneMesh.rotation.x = -Math.PI / 2; vaneMesh.position.y = 0.012; feather.add(vaneMesh);
        const quill = new T.Mesh(new T.CylinderGeometry(0.005, 0.008, 0.7, 6), featherMat); quill.rotation.z = Math.PI / 2; quill.rotation.y = Math.PI / 2; quill.position.set(0.008, 0.014, -0.24); feather.add(quill);
        const featherGlow = glow(0xffd27a, 0.5); featherGlow.scale.set(0.9, 0.9, 1); featherGlow.position.set(0, 0.12, -0.25); feather.add(featherGlow);
        itemTex('item_feather_twin.png', (t) => {
          const flat = new T.Mesh(new T.PlaneGeometry(0.78, 0.78), new T.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.3, side: T.DoubleSide, color: 0xe8dcc8, polygonOffset: true, polygonOffsetFactor: -3 }));
          flat.rotation.x = -Math.PI / 2; flat.rotation.z = 0.5; flat.position.set(0, 0.018, -0.25);
          vaneMesh.visible = false; quill.visible = false; feather.add(flat);
        });
        feather.position.set(CH_X - 0.05, 0, CH_Z + 0.45); feather.rotation.y = 1.2; feather.visible = false; scene.add(feather);

        // ---- Hermes with his lantern, and Aurelia in the West gate with her lamp ----
        let HM = null;
        try {
          HM = P.buildHermes(T, glowTex);
          HM.hermes.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          scene.add(HM.hermes);
        } catch (e) { HM = null; }
        let aurelia = null;
        const lampLight = new T.PointLight(0xffc27a, 0.6, 4.5, 1.6); scene.add(lampLight);
        try {
          aurelia = SC.chars.oracle(paint, { scale: 1.08 });
          aurelia.userData.lift(1);
          aurelia.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          const lamp = new T.Group();
          solid(new T.CylinderGeometry(0.05, 0.07, 0.1, 12), gilt, 0, 0, 0, lamp);
          const lf = glow(0xffc070, 0.75); lf.scale.set(0.34, 0.34, 1); lf.position.y = 0.09; lamp.add(lf);
          lamp.position.set(0, -0.02, 0.06);
          if (aurelia.userData.hold) aurelia.userData.hold.add(lamp);
          aurelia.userData.lampAt = lf;
          aurelia.position.set(wx(-1) - 0.55, 0.02, wz(2) + 0.6);
          aurelia.rotation.y = faceYaw(1, -0.4);
          scene.add(aurelia);
        } catch (e) { aurelia = null; }

        let fx = null, dust = null;
        try {
          if (window.EclipseFX) {
            fx = window.EclipseFX.kit(renderer, scene, HM, {
              look: { bloom: 0.9, threshold: 0.78, knee: 0.25, vignette: 0.52, grain: 0.04, ca: 0.12, sat: 0.96, contrast: 1.06, gain: [0.99, 1.0, 1.04], shade: 0.36, shadeColor: [0.28, 0.3, 0.46] },
              sandColor: 0x9a90a0, printsOn: false, stepDust: false, scale: 1, wind: [0, 0, 0], ambient: null, sparkColor: 0xffe8b0
            });
            dust = window.EclipseFX.particles(scene, { max: lowPower ? 100 : 200, additive: true, wind: [0.01, 0, 0] });
          }
        } catch (e) { fx = null; }

        // ---- The reflections. A twin is a copy of Hermes moved through the plane of a pane, and cut to that pane as the
        // camera sees it (four planes from the camera through the pane's edges, and the pane itself) ----
        const silver = new T.Color(0xaab8d4);
        const cloneMat = (m, planes, ghost) => {
          const c = m.clone();
          if (m.onBeforeCompile) { c.onBeforeCompile = m.onBeforeCompile; if (m.customProgramCacheKey) c.customProgramCacheKey = m.customProgramCacheKey; }
          // clone() copies userData through JSON, so the rim colour (a uniform) would come back as a plain object: keep real copies
          Object.keys(m.userData || {}).forEach((k) => { const u = m.userData[k]; c.userData[k] = (u && u.value && u.value.clone) ? { value: u.value.clone() } : u; });
          if (planes) c.clippingPlanes = planes;
          if (c.color && !c.isSpriteMaterial && !c.isMeshBasicMaterial) c.color.lerp(silver, ghost ? 0.5 : 0.22);
          if (ghost && !c.isSpriteMaterial) { c.transparent = true; c.opacity = ghost; if (c.emissive) c.emissive.set(0x1c2436); }
          return c;
        };
        const newPlanes = () => [0, 1, 2, 3, 4].map(() => new T.Plane());
        const twins = [];
        if (HM) {
          const src = []; HM.hermes.traverse((o) => src.push(o));
          const flameAt = HM.flame ? src.indexOf(HM.flame) : -1;
          ['N', 'E', 'S', 'W'].forEach((d) => {
            const planes = newPlanes();
            const root = HM.hermes.clone(true);
            const nodes = []; root.traverse((o) => nodes.push(o));
            nodes.forEach((o) => { if (o.material) o.material = Array.isArray(o.material) ? o.material.map((m) => cloneMat(m, planes)) : cloneMat(o.material, planes); o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; });
            const halo = glow(0xffc070, 0.85); halo.material.clippingPlanes = planes; halo.scale.set(0.55, 0.55, 1);
            if (flameAt >= 0) nodes[flameAt].add(halo); else { halo.position.set(0.35, 1.2, -0.25); root.add(halo); }
            root.matrixAutoUpdate = false; root.visible = false;
            scene.add(root);
            twins.push({ d, root, nodes, src, planes, R: new T.Matrix4() });
          });
        }
        // the two raiders, seen only in the glass north of the axis, walking off with the lanterns of the east half
        const raiderPlanes = newPlanes();
        const raiders = [];
        [0, 1].forEach((n) => {
          try {
            const r = SC.chars.raider(paint, { seed: 41 + n * 7, scale: 1.02, robe: n ? 0x4a3a30 : 0x3c3848 });
            r.traverse((o) => { if (o.material) { o.material = cloneMat(o.material, raiderPlanes); if (o.material.emissive) o.material.emissive.set(0x6a4a2c); } o.castShadow = false; o.frustumCulled = false; });
            if (r.userData.arm) r.userData.arm.rotation.x = 1.25;
            const lg = glow(0xffc070, 1); lg.material.clippingPlanes = raiderPlanes; lg.scale.set(0.95, 0.95, 1);
            if (r.userData.hold) r.userData.hold.add(lg); else { lg.position.set(0.3, 1.5, -0.3); r.add(lg); }
            r.visible = false; scene.add(r);
            raiders.push(r);
          } catch (e) {}
        });
        // Pope-E, seen from behind, walking a stretch of the true path ahead of Hermes; he never turns. Nothing of him walks the
        // corridor: the figure that walks it (pope) is never drawn. He is seen only IN THE GLASS, in the panes nearest him, like
        // Hermes's twins: a copy of him cut to each pane (mirrored in it when he stands on the eye's side of the pane, seen in it
        // when he stands behind). Three copies at most, so the beat costs little.
        let pope = null;
        const popeImgs = [];
        try {
          pope = SC.chars.raider(paint, { seed: 91, scale: 1.08, robe: 0x1c1a24, wrap: 0x101016, sash: 0x2a2a36 });
          pope.traverse((o) => {
            if (o.isGroup && Math.abs(o.position.x + 0.235) < 0.002 && Math.abs(o.position.y - 1.0) < 0.002) o.visible = false;   // no sword on him
            o.castShadow = false; o.frustumCulled = false;
          });
          pope.visible = false; scene.add(pope);
          const psrc = []; pope.traverse((o) => psrc.push(o));
          [0, 1, 2].forEach(() => {
            const planes = newPlanes();
            const root = pope.clone(true);
            const nodes = []; root.traverse((o) => nodes.push(o));
            nodes.forEach((o, i) => { o.visible = psrc[i].visible; if (o.material) { o.material = cloneMat(o.material, planes, 0.9); if (o.material.emissive) o.material.emissive.set(0x2c3656); } o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; });
            const sheen = glow(0xc8d8ff, 0.3); sheen.material.clippingPlanes = planes; sheen.scale.set(1.5, 2.3, 1); sheen.position.set(0, 1.1, 0.15); root.add(sheen);
            root.matrixAutoUpdate = false; root.visible = false; root.renderOrder = 1;
            scene.add(root);
            popeImgs.push({ root, nodes, src: psrc, planes, R: new T.Matrix4(), sheen });
          });
        } catch (e) { pope = null; }
        // the Mirror Speaker: in grey, behind the glass of the chamber; nothing of her stands in the room
        const speakerPlanes = newPlanes();
        const speaker = new T.Group();
        // she is the kit's figure in grey, as on the mirror stage (Station 28), with her veil lifted; every part of her is cut
        // to the chamber's glass. Her gesture: she turns toward the line as it is drawn and holds her hands out to it.
        try {
          const fig = SC.chars.oracle(paint, { robe: 0x8a8a94, trim: 0xc8c8d0, mantle: 0x6a6a76, scale: 0.92 });
          fig.userData.lift(1);
          // the lamp two steps away and the bloom lift her toward white: her greys are turned down after the clone, so robe, face
          // and hood still read as tones
          // and she is all grey: her brass (cuffs, cord, clasp) turns to dull pewter, so no gold ring floats at her hands in the glass
          const pewter = new T.Color(0x5a5e68);
          fig.traverse((o) => {
            if (o.material) {
              const m = o.material = cloneMat(o.material, speakerPlanes);
              if (m.color && !m.isSpriteMaterial) {
                if (m.metalness > 0.6) { m.color.copy(pewter); m.metalness = 0.5; m.roughness = 0.6; if (m.emissive) m.emissive.set(0x000000); }
                else { if (!m.map) m.color.lerp(pewter, 0.3); m.color.multiplyScalar(0.62); }
              }
            }
            o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false;
          });
          speaker.add(fig);
          speaker.userData.fig = fig;
        } catch (e) { speaker.userData.fig = null; }
        speaker.position.set(MIRROR_X + 0.75, 0, CH_Z + 0.1); speaker.visible = false; scene.add(speaker);

        // the rings of light on the floor: where Hermes can be sent
        const ringGeo = new T.RingGeometry(0.5, 0.64, 40);
        const rings = ['N', 'E', 'S', 'W'].map((d) => {
          const m = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide }));
          m.rotation.x = -Math.PI / 2; m.position.y = 0.025; m.userData.dir = d; scene.add(m);
          return m;
        });

        // ---- What the lifted candle shows: its light on the floor (it stops at a partition, or runs on down an open way),
        // and in glass the second flame that answers, with its own pool of light and a sheen on the pane ----
        const beamTex = P.canvasTex(64, 256, (g, w, h) => {
          g.clearRect(0, 0, w, h);
          for (let y = 0; y < h; y++) {
            const v = 1 - y / h;                                  // 0 at his feet, 1 at the far end
            const a = Math.min(1, v / 0.06) * (v < 0.68 ? 1 - 0.3 * v / 0.68 : 0.7 * (1 - (v - 0.68) / 0.32));
            const half = w * (0.26 + 0.24 * Math.min(1, v * 2.5));
            const gr = g.createLinearGradient(w / 2 - half, 0, w / 2 + half, 0);
            gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,' + a.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)');
            g.fillStyle = gr; g.fillRect(0, y, w, 1);
          }
        });
        const halo = HM && HM.flame ? HM.flame.children.find((o) => o.isSprite) || null : null;
        const lightMat = (map, color) => new T.MeshBasicMaterial({ map, color, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 });
        const beam = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, -0.5), lightMat(beamTex, 0xffa64a));
        beam.visible = false; beam.renderOrder = 1; scene.add(beam);
        const answerPool = new T.Mesh(new T.PlaneGeometry(2.3, 2.3).rotateX(-Math.PI / 2), lightMat(glowTex, 0xffb868));
        answerPool.visible = false; answerPool.renderOrder = 1; scene.add(answerPool);
        const sheenTex = P.canvasTex(64, 128, (g, w, h) => {
          g.clearRect(0, 0, w, h);
          const gr = g.createLinearGradient(0, 0, w, h);
          gr.addColorStop(0, 'rgba(255,255,255,0.5)'); gr.addColorStop(0.42, 'rgba(255,255,255,0.12)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.7)'); gr.addColorStop(0.58, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0.4)');
          g.fillStyle = gr; g.fillRect(0, 0, w, h);
          g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3);
        });
        const sheen = new T.Mesh(paneGeo, lightMat(sheenTex, 0xcfdcf4));
        sheen.visible = false; sheen.renderOrder = 3; scene.add(sheen);
        const answerFlame = glow(0xffc070, 0); answerFlame.visible = false; answerFlame.renderOrder = 4; scene.add(answerFlame);
        const answerCore = glow(0xfff4d0, 0); answerCore.visible = false; answerCore.renderOrder = 5; scene.add(answerCore);
        // the light that runs on: one pool on the floor of each bay it reaches down the corridor
        const runPools = [0, 1, 2].map(() => { const m = new T.Mesh(answerPool.geometry, lightMat(glowTex, 0xffb060)); m.visible = false; m.renderOrder = 1; m.scale.set(0.9, 1, 0.9); scene.add(m); return m; });
        const lookKit = { beam, pool: answerPool, sheen, flame: answerFlame, core: answerCore, runPools };
        const lookBase = fx && fx.post ? { vignette: fx.post.params.vignette, gain: fx.post.params.gain.slice() } : null;
        const armBase = HM && HM.armR && HM.foreR ? { a: HM.armR.rotation.x, f: HM.foreR.rotation.x, l: HM.lamp ? HM.lamp.rotation.x : 0 } : null;

        let air = null;
        try {
          const n0 = scene.children.length;
          air = SC.air(scene, { dust: lowPower ? 40 : 70, sand: 1, birds: 0, seed: 26 });
          scene.children.slice(n0).forEach((o, i) => { if (!o.isPoints) return; if (i) { o.visible = false; return; } o.material.color.set(0xc8c4e8); o.material.opacity *= 0.45; o.scale.set(1.0, 1, 0.45); });
        } catch (e) { air = null; }

        return {
          T, renderer, scene, camera, lowPower, insts, allSpecs, specs, stands, standInst, cageInst, pool, spot, hermesLight, lampLight, chamberLight,
          pivots, brightGlow, twins, raiders, raiderPlanes, pope, popeImgs, speaker, speakerPlanes, speakerLine, bigPane, darkGroup, shard, shardGlow, feather, rings, alcoveAt, env,
          H: HM, hermes: HM && HM.hermes, aurelia, fx, dust, dustAcc: 0, air, placeOne, glassMat,
          hemi, key, dimK: 0, look: lookKit, lookBase, armBase, halo,
          cam: { p: null, l: null, dist: 1, tDist: 1 }, v3: new T.Vector3(), v3b: new T.Vector3(), lastDrop: ''
        };
      }

      // ---- Keeping the scene in step with the game ----
      function syncWorld() {
        if (!W) return;
        if (view.snapNext && W.hermes) {
          const w = worldOf(pos);
          W.hermes.position.set(w[0], 0.02, w[1]);
          W.hermes.rotation.y = faceYaw(DIRS[facing][0], DIRS[facing][1]);
          view.walk = null; view.bump = null;
          if (W.cam) W.cam.p = null;
        }
        view.snapNext = false;
      }
      // a pane between Hermes's bay and its neighbour d: its middle, the way it faces (toward him), its half width
      function paneOf(p, d, out) {
        const v = DIRS[d], w = worldOf(p);
        out.c.set(w[0] + v[0] * S / 2, PY, w[1] + v[1] * S / 2);
        out.n.set(-v[0], 0, -v[1]);
        out.u.set(Math.abs(v[1]) * PW / 2, 0, Math.abs(v[0]) * PW / 2);
        out.hh = PH / 2;
        return out;
      }
      // the planes that keep a reflection inside the pane as the camera sees it; false if the camera is behind the pane
      const _q = [], _tmp = {};
      function portal(planes, pane) {
        const T = W.T, C = W.camera.position;
        if (!_q.length) { for (let i = 0; i < 4; i++) _q.push(new T.Vector3()); _tmp.d = new T.Vector3(); }
        _tmp.d.copy(C).sub(pane.c);
        if (_tmp.d.dot(pane.n) < 0.05) return false;
        const up = pane.hh;
        _q[0].copy(pane.c).sub(pane.u); _q[0].y -= up;
        _q[1].copy(pane.c).add(pane.u); _q[1].y -= up;
        _q[2].copy(pane.c).add(pane.u); _q[2].y += up;
        _q[3].copy(pane.c).sub(pane.u); _q[3].y += up;
        _tmp.n = _tmp.n || new T.Vector3();
        _tmp.n.copy(pane.n).negate();
        planes[0].setFromNormalAndCoplanarPoint(_tmp.n, pane.c);
        for (let i = 0; i < 4; i++) {
          planes[i + 1].setFromCoplanarPoints(C, _q[i], _q[(i + 1) % 4]);
          if (planes[i + 1].distanceToPoint(pane.c) < 0) planes[i + 1].negate();
        }
        return true;
      }
      function reflectMatrix(R, pane) {
        const n = pane.n, d = n.x * pane.c.x + n.y * pane.c.y + n.z * pane.c.z;
        R.set(1 - 2 * n.x * n.x, -2 * n.x * n.y, -2 * n.x * n.z, 2 * d * n.x,
          -2 * n.y * n.x, 1 - 2 * n.y * n.y, -2 * n.y * n.z, 2 * d * n.y,
          -2 * n.z * n.x, -2 * n.z * n.y, 1 - 2 * n.z * n.z, 2 * d * n.z,
          0, 0, 0, 1);
        return R;
      }
      let PANE = null;
      const newPane = () => ({ c: new W.T.Vector3(), n: new W.T.Vector3(), u: new W.T.Vector3(), hh: 0 });

      // ---- The camera: behind Hermes and above him, the plan's north away from her (so the arrow keys are the page's) ----
      function cameraPhase(now) {
        if (view.axisT && now - view.axisT < 6200 && !isDone()) return 'glass';
        if (isDone()) return 'chamber';
        return 'walk';
      }
      const playing = (ph) => ph === 'walk' || ph === 'pope';
      function shotFor(ph) {
        const h = W.hermes ? W.hermes.position : { x: wx(pos[0]), z: wz(pos[1]) };
        const asp = W.camera.aspect || 1.6, far = asp < 1 ? 1.5 : asp < 1.3 ? 1.2 : 1;
        if (ph === 'glass') {
          // over his shoulder and above him, the walls in front sunk: the pane north of the axis fills the middle of the frame,
          // with Hermes small at its foot, so the two raiders walking off in it read
          return { p: [h.x + 0.3, 5.0 * far, h.z + 3.9 * far], l: [h.x + 0.2, 0.9, h.z - 1.5] };
        }
        // from above the last bays, a little south, through the arch into the room: Hermes on the left of the doorway (he stands
        // in its north half), the pedestal and its fragment clear of him, the great mirror behind
        // (low and near enough that the whole fragment on its pedestal shows under the lintel)
        // The won hall: from the south-west of the last bay, through the arch, a slow sway (about 26 s a sweep) that keeps the
        // feather on the threshold, the fragment on its pedestal and the great mirror behind it in the frame, Hermes to one side.
        // With reduced motion it is the middle of the sweep, held still
        if (ph === 'chamber') {
          const nar = asp < 1, mid = asp < 1.3 && !nar;
          const a = reduced() ? 0 : Math.sin((performance.now() / 1000) * Math.PI * 2 / 26);
          const b = reduced() ? 0 : Math.sin((performance.now() / 1000) * Math.PI * 2 / 26 + 1.3);
          const back = nar ? 1.25 : mid ? 0.6 : 0;
          return { p: [CH_X - 2.1 - back + 0.18 * b, 2.5 + back * 0.4 + 0.1 * b, CH_Z + 1.2 + 0.3 * a], l: [CH_X + 0.6 + 0.12 * a, 0.62, CH_Z + 0.1 - 0.1 * a] };
        }
        if (ph === 'pope' && W.pope) {
          // between Hermes and the man in the glass (on a narrow screen nearer him: the beat is his), so the way he walks reads;
          // lower than the walk's camera, so the panes of the next row stand between the eye and him, and he is seen in them
          const k = asp < 1 ? 0.75 : 0.4, x = h.x + (W.pope.position.x - h.x) * k, z = h.z + (W.pope.position.z - h.z) * k;
          return { p: [x, 4.4 * far, h.z + 5.2 * far], l: [x + 0.3, 0.8, z - 0.4] };
        }
        return { p: [h.x, 7.4 * far, h.z + 6.4 * far], l: [h.x, 0.35, h.z - 0.5] };
      }
      function placeCamera(dt, now) {
        const cam = W.camera, c = W.cam;
        let p, l, snap = false;
        const cf = cine && cine.active ? cine.frame(dt) : null;
        if (cf) { p = cf.p; l = cf.l; snap = true; }
        else {
          const ph = cameraPhase(now);
          view.phase = ph;
          c.dist += (c.tDist - c.dist) * Math.min(1, dt * 4);
          const s = shotFor(ph);
          p = s.p.slice(); l = s.l.slice();
          if (playing(ph)) for (let i = 0; i < 3; i++) p[i] = l[i] + (p[i] - l[i]) * c.dist;
          if (!reduced()) { const t = now / 1000; p[0] += Math.sin(t * 0.19) * 0.05; p[1] += Math.sin(t * 0.23) * 0.03; }
        }
        if (!c.p || snap) { c.p = p.slice(); c.l = l.slice(); }
        else {
          const k = 1 - Math.exp(-dt * 3.2);
          for (let i = 0; i < 3; i++) { c.p[i] += (p[i] - c.p[i]) * k; c.l[i] += (l[i] - c.l[i]) * k; }
        }
        cam.position.set(c.p[0], c.p[1], c.p[2]);
        cam.lookAt(c.l[0], c.l[1], c.l[2]);
        cam.updateMatrixWorld();
      }
      function openingShots() {
        const gx = wx(-1);
        return [
          // from the landing, on the north side of Aurelia (she stands at the right of the frame, Hermes in the gate ahead)
          { from: { p: [gx - 3.6, 2.2, -0.35], l: [gx + 2.2, 1.3, 0.15] }, to: { p: [gx - 2.3, 1.9, -0.3], l: [wx(1), 1.3, 0.1] }, dur: 5.5, kicker: 'STATION 26', title: 'THE HALL OF MIRRORS', line: 'Beyond the West gate, a hall of stone and silvered glass. Every corridor seems to run on for ever.' },
          { from: { p: [-11, 15.5, 11.5], l: [-3, 0, 0] }, to: { p: [5, 15.5, 11.5], l: [5, 0, 0] }, dur: 6, line: 'The Order built it to a plan: twenty Venetian paces from the West gate to the inner chamber, and not one more.' },
          // two bays in (the film stands him there: FILM_BAY), from high in the west of the open bay north of him: his back, and
          // above his shoulder, in the pane south of him, a second Hermes with a second candle, facing her
          { from: { p: [wx(1) - 0.78, 2.45, wz(1) - 0.05], l: [wx(1) + 0.05, 0.95, wz(2) + 1.7] }, to: { p: [wx(1) - 0.68, 2.25, wz(1) + 0.35], l: [wx(1) + 0.05, 1.0, wz(2) + 1.7] }, dur: 5.5, bay: FILM_BAY, line: 'Every pane gives back a second Hermes and a second candle. Only the open ways give back nothing.' }
        ];
      }
      function closingShots() {
        // on a narrow screen the frame is tall: each shot looks straight at its subject (the feather, the woman in the glass)
        const nar = !!(W && W.camera.aspect < 1);
        return [
          // low in the south of the last bay, the feather on the threshold in front, Hermes in the chamber beyond it
          { from: { p: [CH_X - 1.7, 1.5, CH_Z + 0.85], l: nar ? [CH_X - 0.1, 0.1, CH_Z + 0.45] : [CH_X, 0.15, CH_Z + 0.4] }, to: { p: [CH_X - 1.25, 1.2, CH_Z + 0.8], l: nar ? [CH_X - 0.1, 0.12, CH_Z + 0.45] : [CH_X + 0.05, 0.2, CH_Z + 0.35] }, dur: 4.8, kicker: 'THE TWENTIETH PACE', title: 'THE CHAMBER', titleTop: true, line: 'Across the threshold lies a feather of gold: the twin of the one in the satchel.' },
          // from inside the doorway, south of Hermes (he is out of the frame, on its left): the fragment on its pedestal, turning,
          // with the great mirror behind it
          // (a step further back and lower, so the whole pedestal stands in the picture with the fragment above it; the fragment
          // stops turning and faces the camera for this shot, so it is never seen edge-on)
          { from: { p: [CH_X + 0.05, 1.5, CH_Z + 0.88], l: [CH_X + 1.45, 1.38, CH_Z - 0.04] }, to: { p: [CH_X + 0.22, 1.47, CH_Z + 0.8], l: [CH_X + 1.45, 1.38, CH_Z - 0.04] }, dur: 5, line: 'On a pedestal of white stone, Fragment VII: a roof of green copper, under snow.' },
          // from the south side of the chamber, past the pedestal, into the great mirror
          { from: { p: [CH_X + 1.2, 1.6, CH_Z + 0.75], l: nar ? [MIRROR_X + 0.75, 1.3, CH_Z + 0.1] : [MIRROR_X, 1.4, CH_Z + 0.05] }, to: { p: [CH_X + 1.6, 1.56, CH_Z + 0.6], l: nar ? [MIRROR_X + 0.75, 1.3, CH_Z + 0.1] : [MIRROR_X, 1.38, CH_Z + 0.05] }, dur: 6, line: 'In the mirror behind it, for a moment, a woman in grey. She draws one straight line on the glass, and she is gone.' }
        ];
      }

      // ---- Pointing. A tap on a ring of light (or on any bay next to Hermes) or a flick sends him there, as before.
      // A press that lasts is the look: he lifts his candle toward the bay under her hand, and lowers it when she lets go ----
      let press = null;
      // a tap that comes while the room is between two beats (an act opening, a long beat, Aurelia's look) is kept a moment and
      // played as soon as the room is ready, from the bay where Hermes stood when she tapped; older than TAP_KEEP, it is let go
      let tapLater = null;
      const TAP_KEEP = 2500;
      const tapWaits = () => !canAct() || performance.now() < busyUntil - 800;
      function playTapLater() {
        const q = tapLater, now = performance.now();
        if (!q) return;
        if (now - q.t > TAP_KEEP || modal.style.display === 'none' || isDone() || !same(pos, q.pos)) { tapLater = null; return; }
        if (tapWaits() || now < busyUntil - 120) return;
        tapLater = null;
        if (q.piv != null) swingPivot(q.piv, 'tap'); else step(q.dir);
      }
      const RING_BLINK = 0.95;     // seconds: three blinks of the rings round him
      function ringsBlink() {
        if (!W || !canAct() || !playing(view.phase) || view.walk || view.bump) return;
        view.blinkT = performance.now();
        cue('tick', { f: 1100, v: 0.04 });
      }
      function pressDrop() {
        if (!press) return;
        clearTimeout(press.timer);
        try { el.stage3d.releasePointerCapture(press.id); } catch (e) {}
        press = null;
        if (look.by === 'hand') lookEnd();
      }
      function bindPointer() {
        const c = el.stage3d;
        if (!c || c.__mirrorsPointer) return;
        c.__mirrorsPointer = true;
        const ray = new W.T.Raycaster(), ndc = new W.T.Vector2();
        // the point of the floor under the pointer
        const floorAt = (e) => {
          const r = c.getBoundingClientRect();
          ray.setFromCamera(ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), W.camera);
          const o = ray.ray.origin, d = ray.ray.direction;
          if (Math.abs(d.y) < 1e-4) return null;
          const t = -o.y / d.y;
          return t > 0 ? [o.x + d.x * t, o.z + d.z * t] : null;
        };
        const bayOf = (f) => {
          if (!f) return null;
          if (f[0] >= CH_X && Math.abs(f[1] - CH_Z) < S / 2) return DOOR;
          const b = [Math.floor(f[0] / S + 6), Math.floor(f[1] / S + 2.5)];
          if (b[0] === -1 && b[1] === 2) return GATE;
          return b;
        };
        const dirTo = (b) => b ? Object.keys(DIRS).find((k) => same(add(pos, DIRS[k]), b)) : null;
        // the swinging mirror under the pointer (its glass or its frame), in Act II only
        const pivotAt = (e) => {
          if (act() !== 2 || !W.pivots) return null;
          const r = c.getBoundingClientRect();
          ray.setFromCamera(ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), W.camera);
          // a mirror sunk to a kerb between the camera and Hermes can still be tapped when it hangs beside him
          const near = new Set(swingNear().map((o) => o.i));
          const objs = []; W.pivots.forEach((pv, i) => { if (pv.h > 0.5 || near.has(i)) objs.push(pv.pane, pv.fr); });
          // (12-12) the first glass the ray meets may be another mirror further on: the one beside Hermes wins
          const hits = ray.intersectObjects(objs, false);
          const hit = hits.find((h) => near.has(h.object.userData.piv)) || hits[0];
          return hit ? hit.object.userData.piv : null;
        };
        // where her hand is from Hermes, on the floor: one of the four ways (it keeps the one it has until the other clearly
        // wins, so the candle does not flutter on a diagonal), and how high the candle is: the further out, the higher
        const aim = (f, cur) => {
          if (!f || !W.hermes) return null;
          const dx = f[0] - W.hermes.position.x, dz = f[1] - W.hermes.position.z, r = Math.hypot(dx, dz);
          if (r < 0.45) return null;
          const ax = Math.abs(dx), az = Math.abs(dz);
          const horiz = cur ? ((cur === 'E' || cur === 'W') ? ax > az * 0.7 : ax * 0.7 > az) : ax > az;
          return { d: horiz ? (dx > 0 ? 'E' : 'W') : (dz > 0 ? 'S' : 'N'), want: clamp((r - 0.35) / 0.75, 0.15, 1) };
        };
        c.addEventListener('pointerdown', (e) => {
          if (!W || (cine && cine.active) || press || (e.pointerType === 'mouse' && e.button !== 0)) return;
          const f = floorAt(e);
          if (!f) return;
          e.preventDefault();
          ghostHide();
          const a = aim(f, null), piv = pivotAt(e);
          // (12-12) a press on the glass of a swinging mirror beside Hermes is a swing, however long the finger stays: it never
          // turns into a look (on a busy frame a quick tap could be timed as a hold, and the mirror did not turn)
          const swingTap = piv != null && swingNear().some((o) => o.i === piv);
          press = { id: e.pointerId, t0: e.timeStamp, x: e.clientX, y: e.clientY, tapDir: dirTo(bayOf(f)), piv, swingTap, d: a ? a.d : null, want: a ? a.want : 0, looking: false, timer: 0 };
          try { c.setPointerCapture(e.pointerId); } catch (err) {}
          if (el.stage) el.stage.focus({ preventScroll: true });
          if (swingTap) return;
          if (a) lookPre(a.d, a.want);
          press.timer = setTimeout(() => { if (!press) return; press.looking = true; if (press.d) lookStart(press.d, 'hand', press.want); }, HOLD_MS);
        });
        c.addEventListener('pointermove', (e) => {
          if (!W) return;
          if (press && e.pointerId === press.id) {
            if (e.pointerType === 'mouse' && e.buttons === 0) { pressDrop(); return; }   // the button came up where the page never heard it
            if (press.swingTap) return;
            const a = aim(floorAt(e), press.d);
            press.d = a ? a.d : null; press.want = a ? a.want : 0;
            if (press.looking) { if (a) lookStart(a.d, 'hand', a.want); else lookEnd(); }
            else if (a) lookPre(a.d, a.want);
            return;
          }
          view.hover = dirTo(bayOf(floorAt(e))); c.style.cursor = (view.hover || pivotAt(e) != null) && !isDone() ? 'pointer' : 'default';
        });
        c.addEventListener('pointerup', (e) => {
          if (!press || e.pointerId !== press.id) return;
          const p = press, dx = e.clientX - p.x, dy = e.clientY - p.y, far = Math.hypot(dx, dy);
          // how long the finger was down, by the clock of the events: on a slow machine a busy frame can let the look's timer
          // run before the lift is handled, and a quick tap must stay a step
          const quick = e.timeStamp - p.t0 < HOLD_MS;
          pressDrop();
          // (12-12) a press on the glass of a swinging mirror beside him swings it if the finger stays near (26 px): a finger is
          // slower and less still than a mouse, and the mirror must turn every time
          if (p.swingTap && act() === 2 && far < 26) {
            if (tapWaits() && !isDone()) { tapLater = { piv: p.piv, dir: null, pos: pos.slice(), t: performance.now() }; return; }
            swingPivot(p.piv, 'tap'); return;
          }
          if (p.looking && !quick) return;                                 // she looked: no step
          if (far < 12 && (p.piv != null || p.tapDir) && tapWaits() && !isDone()) { tapLater = { piv: p.piv, dir: p.tapDir, pos: pos.slice(), t: performance.now() }; return; }
          if (far < 12 && p.piv != null) { swingPivot(p.piv, 'tap'); return; }
          if (far < 12) { if (p.tapDir) step(p.tapDir); else ringsBlink(); }  // a tap on a bay next to him; elsewhere, the rings answer
          else if (far >= 26) step(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'E' : 'W') : (dy > 0 ? 'S' : 'N'));   // a flick: up is north, as on the page
        });
        c.addEventListener('pointercancel', pressDrop);
        c.addEventListener('lostpointercapture', (e) => { if (press && e.pointerId === press.id) pressDrop(); });   // the browser took the finger away: no step, no stuck look
        c.addEventListener('pointerleave', () => { view.hover = null; });
        c.addEventListener('contextmenu', (e) => e.preventDefault());        // a long press on a phone is a look, never a menu
        c.addEventListener('wheel', (e) => { if (!W || (el.howto && el.howto.contains(e.target))) return; e.preventDefault(); W.cam.tDist = clamp(W.cam.tDist * Math.exp(e.deltaY * 0.001), 0.7, 1.25); }, { passive: false });
      }

      // ---- The frame ----
      const LABELS = [];
      function labels() {
        if (!el.labels || LABELS.length) return;
        const add2 = (text, p, cls) => { const n = document.createElement('span'); n.className = 'mirrors3d-label' + (cls ? ' ' + cls : ''); n.textContent = text; el.labels.appendChild(n); LABELS.push({ n, p }); };
        ALCOVES.forEach((a) => add2(a.name, [wx(a.bay[0]), a.out[1] < 0 ? WH + 0.55 : 0.5, a.out[1] < 0 ? wz(0) - S / 2 - 0.2 : wz(ROWS - 1) + S / 2 + 0.4], 'is-num'));
        add2('West gate', [wx(-1), WH + 0.7, wz(2)]);
        add2('Inner chamber', [CH_X + 1.2, WH + 0.7, CH_Z]);
        add2('Silver axis', [0, 0.1, wz(ROWS - 1) + 1.3], 'is-axis');
      }
      function paintLabels() {
        if (!LABELS.length) return;
        const r = el.stage.getBoundingClientRect(), hide = !!(cine && cine.active);
        el.labels.classList.toggle('is-off', hide);
        if (hide) return;
        const v = W.v3;
        // a name never sits under the plan in the corner (on a phone the plan covers the top of the scene)
        const mapEl = el.stage.querySelector('.mirrors3d-map'), mr = mapEl && mapEl.getBoundingClientRect();
        LABELS.forEach((L) => {
          v.set(L.p[0], L.p[1], L.p[2]).project(W.camera);
          let on = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
          const x = (v.x + 1) / 2 * r.width, y = (1 - v.y) / 2 * r.height;
          if (on && !L.w) { L.w = L.n.offsetWidth; L.h = L.n.offsetHeight; }   // measured once: no layout read on every frame
          // a name is whole or not shown: never cut in half by the edge of the scene
          if (on && L.w && (x - L.w / 2 < 2 || x + L.w / 2 > r.width - 2 || y - L.h / 2 < 2 || y + L.h / 2 > r.height - 2)) on = false;
          if (on && mr && mr.width) {
            const hw = (L.w || 90) / 2 + 6, hh = (L.h || 20) / 2 + 6, X = r.left + x, Y = r.top + y;
            if (X + hw > mr.left && X - hw < mr.right && Y + hh > mr.top && Y - hh < mr.bottom) on = false;
          }
          L.n.style.opacity = on ? '' : '0';
          if (on) L.n.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%,-50%)';
        });
      }
      function drawFrame(now, dt) {
        if (!W) return;
        const t = now / 1000, rm = reduced(), done = isDone(), T = W.T;
        if (!PANE) PANE = newPane();
        // Hermes walks from bay to bay; a bump leans him into the glass and back
        if (W.hermes) {
          const h = W.hermes, w = worldOf(view.filmBay || pos);
          let x = w[0], z = w[1];
          const wk = view.walk;
          if (wk) {
            const u = clamp((now - wk.t0) / wk.dur, 0, 1), e = rm ? 1 : u;
            x = wk.from[0] + (wk.to[0] - wk.from[0]) * e; z = wk.from[1] + (wk.to[1] - wk.from[1]) * e;
            if (u >= 1) { view.walk = null; afterBusy(); }
          }
          const bp = view.bump;
          if (bp) {
            const u = clamp((now - bp.t0) / 480, 0, 1), k = Math.sin(Math.PI * u) * (bp.kind === 'stone' ? 0.42 : 0.55);
            x += DIRS[bp.d][0] * k; z += DIRS[bp.d][1] * k;
            if (u >= 1) { view.bump = null; afterBusy(); }
          }
          h.position.set(x, 0.02, z);
          const fc = DIRS[view.filmFace || facing], want = faceYaw(fc[0], fc[1]);
          h.rotation.y += shortTurn(h.rotation.y, want) * Math.min(1, dt * (rm ? 30 : 10));
          h.updateMatrixWorld(true);
          if (W.H.flame) W.H.flame.getWorldPosition(W.hermesLight.position); else W.hermesLight.position.set(x + 0.3, 1.2, z - 0.2);
          if (!view.walk && !view.bump && queued.length) afterBusy();
          if (tapLater && !view.walk && !view.bump) playTapLater();
        }
        // Aurelia keeps her lamp up at the gate
        if (W.aurelia) {
          const a = W.aurelia, look = W.hermes ? W.hermes.position : null;
          if (look) a.rotation.y += shortTurn(a.rotation.y, faceYaw(look.x - a.position.x, look.z - a.position.z)) * Math.min(1, dt * 2);
          if (a.userData.update) a.userData.update(t);
          if (a.userData.lampAt) a.userData.lampAt.getWorldPosition(W.lampLight.position);
        }
        placeCamera(dt, now);
        // the panes clear a little while she looks into one (the axis beat), so what walks in it reads
        if (W.glassMat) { const go = view.phase === 'glass' ? 0.3 : 0.5; W.glassMat.opacity += (go - W.glassMat.opacity) * Math.min(1, dt * 3); }
        // the twins: one in every pane round the bay he stands in, cut to the pane
        // the raiders' beat: the glass north of the axis shows them, not Hermes (his own reflection would hide them)
        const ax = view.axisT ? (now - view.axisT) / 1000 : -1;
        const raidOn = ax >= 0.6 && ax < 7 && !done;
        const tb = view.filmBay || pos;   // the bay he stands in (in one shot of the opening film, not the game's)
        W.twins.forEach((tw) => {
          const k = edge(tb, add(tb, DIRS[tw.d]));
          let on = !done && isGlass(k) && !!W.hermes && !(ax >= 0 && ax < 7.4 && tw.d === 'N' && same(tb, [AXIS, 1]));
          if (on) { paneOf(tb, tw.d, PANE); on = specHeight(tw.d, tb) > 0.9 && portal(tw.planes, PANE); }
          tw.root.visible = on;
          if (!on) return;
          for (let i = 1; i < tw.nodes.length; i++) {
            const a = tw.nodes[i], b = tw.src[i];
            if (!b) continue;
            a.position.copy(b.position); a.quaternion.copy(b.quaternion); a.scale.copy(b.scale); a.visible = b.visible;
          }
          reflectMatrix(tw.R, PANE);
          tw.root.matrix.multiplyMatrices(tw.R, W.hermes.matrixWorld);
          tw.root.matrixWorldNeedsUpdate = true;
        });
        // the raiders in the glass north of the axis, walking away with the light of the east half
        if (raidOn) { paneOf([AXIS, 1], 'N', PANE); if (!portal(W.raiderPlanes, PANE)) { W.raiders.forEach((r) => { r.visible = false; }); } else {
          W.raiders.forEach((r, n) => {
            const u = clamp((ax - 0.6) / 6.2, 0, 1);
            r.visible = true;
            // they stay inside the bay behind the glass (the north wall would hide them) and grow smaller as they go, so in
            // the pane they seem to walk far away down a corridor that is not there
            if (r.userData.s0 == null) r.userData.s0 = r.scale.x;
            r.scale.setScalar(r.userData.s0 * (1 - 0.42 * u));
            r.position.set(wx(AXIS) + (n ? 0.62 : -0.05) + u * 0.2, 0.02, wz(1) - S / 2 - 0.4 - u * 1.05 - n * 0.2);
            r.rotation.y = faceYaw(0.25, -1);
            if (r.userData.update) r.userData.update(t);
            const fade = ax > 6 ? 1 - (ax - 6) : 1;
            r.traverse((o) => { if (o.material && !o.isSprite) { o.material.transparent = fade < 1; o.material.opacity = fade; } });
          });
        } } else W.raiders.forEach((r) => { r.visible = false; });
        // the man in the glass (Act III), the swinging mirrors (Act II), the bright door
        manInGlass(dt, t, rm);
        paintPivots(dt, rm);
        if (W.brightGlow) { const bg = !done && act() === 3 ? (part3() === 'door' ? 0.75 + (rm ? 0 : 0.15 * Math.sin(t * 2.4)) : 0.45) : 0.22; W.brightGlow.material.opacity += (bg - W.brightGlow.material.opacity) * Math.min(1, dt * 2); }
        W.feather.visible = !!W.feather.userData.shown && !(done && view.winT && now - view.winT > 21000);
        // the lanterns: those of the bays already walked right are lit, the one he stands by flares as it catches
        const onR = onRoute();
        let lampsDirty = false;
        // (a lantern sputtering out holds the others for a moment: first it goes, then the line behind it)
        const holdLine = view.snuffT && now - view.snuffT < SNUFF * 700;
        W.stands.forEach((s, n) => {
          // (lit by the candle in this count; once the west half is read, Acts II and III before the last walk keep them all)
          const want = s.i < 1 ? 0 : done || !counting() ? 1 : onR && litSet.has(s.i) ? 1 : 0;
          const k0 = s.k;
          const sn = s.snuff ? (now - s.snuff) / 1000 : -1;
          if (sn >= 0 && want === 0) {
            if (rm || sn >= SNUFF) {
              s.k = 0; s.snuff = 0;
              if (!s.puffed) {
                s.puffed = true;
                if (!snd('candle_snuff', { volume: 0.4, pan: s.lamp ? Math.max(-0.75, Math.min(0.75, (s.lamp.x || 0) / 6)) : 0 })) cue('whoosh', { dur: 0.3, v: 0.05 });
                if (W.fx && !rm) W.fx.sparks.emit(s.lamp, 9, { color: 0x9a90a8, size: [0.05, 0.11], speed: [0.03, 0.14], up: [0.25, 0.6], life: [0.9, 1.6], alpha: 0.45, gravity: -0.25, drag: 0.8, spread: 0.08 });
              }
            } else s.k = snuffLevel(sn);
          } else if (sn >= 0) s.snuff = 0;                          // he stepped back onto the path in time: it steadies
          else if (!(holdLine && want < s.k)) s.k += (want - s.k) * Math.min(1, dt * (want > s.k ? 3.5 : 2));
          s.flare = Math.max(0, s.flare - dt * 1.4);
          const fl = rm ? 1 : 0.88 + 0.08 * Math.sin(t * 9 + n) + 0.05 * Math.sin(t * 23 + n * 2);
          s.glow.material.opacity = s.k * (0.8 + 0.6 * s.flare) * fl;
          const sc = 0.75 + 0.5 * s.flare; s.glow.scale.set(sc, sc, 1);
          if (Math.abs(k0 - s.k) > 0.004) { const col = W._col || (W._col = new T.Color()); W.cageInst.setColorAt(n, col.setRGB(0.16 + 0.84 * s.k, 0.14 + 0.66 * s.k, 0.12 + 0.36 * s.k)); lampsDirty = true; }
        });
        if (lampsDirty && W.cageInst.instanceColor) W.cageInst.instanceColor.needsUpdate = true;
        // the three nearest lit lanterns lend their light to the hall
        const hx = W.hermes ? W.hermes.position.x : 0, hz = W.hermes ? W.hermes.position.z : 0;
        const litList = W.stands.filter((s) => s.k > 0.05).sort((a, b) => Math.hypot(a.x - hx, a.z - hz) - Math.hypot(b.x - hx, b.z - hz));
        W.pool.forEach((l, i) => { const s = litList[i]; if (s) { l.position.copy(s.lamp); l.intensity = 0.85 * s.k * (rm ? 1 : 0.92 + 0.08 * Math.sin(t * 7 + i)); } else l.intensity = 0; });
        paintLook(dt, t, rm, done);
        // the lantern behind him throws his shadow ahead, down the true corridor
        const sd = shadowDir();
        let wantSpot = 0;
        if (sd && W.hermes && !view.walk) {
          const i = trail.length - 1, st = W.stands.find((s) => s.i === i);
          const from = st ? st.lamp : W.v3b.set(wx(-1) - 0.6, 1.9, wz(2) + 0.4);
          W.spot.position.copy(from);
          W.spot.target.position.set(hx + DIRS[sd][0] * 2.4, 0, hz + DIRS[sd][1] * 2.4);
          W.spot.target.updateMatrixWorld();
          wantSpot = 2.6;
        }
        W.spot.intensity += (wantSpot - W.spot.intensity) * Math.min(1, dt * 5);
        // the chamber, the shard, the Mirror Speaker's line
        if (rm) W.shard.rotation.y = 0.5;
        else if (view.film === 'outro' && view.shardFace) {
          // in the closing film's shot of the fragment it turns to the camera and only sways a little
          const want = Math.atan2(W.camera.position.x - (CH_X + 1.45), W.camera.position.z - CH_Z) + 0.22 * Math.sin(t * 0.7);
          W.shard.rotation.y += view.shardSnap ? shortTurn(W.shard.rotation.y, want) : shortTurn(W.shard.rotation.y, want) * Math.min(1, dt * 4);
          view.shardSnap = false;
        } else W.shard.rotation.y += dt * 0.5;
        W.shardGlow.material.opacity = 0.35 + (rm ? 0 : 0.12 * Math.sin(t * 2));
        const sp = view.speakerT ? (now - view.speakerT) / 1000 : -1;
        const spOn = sp >= 0 && sp < 7.5;
        // while the woman in grey stands in the glass the chamber's lamp is turned down a little, so she is not washed out
        W.spK = (W.spK || 0) + ((spOn ? 1 : 0) - (W.spK || 0)) * Math.min(1, dt * 2.5);
        W.chamberLight.intensity = (done ? 1.4 : 1.0) * (1 - 0.45 * W.spK);
        if (spOn) {
          PANE.c.set(MIRROR_X - 0.04, 1.3, CH_Z); PANE.n.set(-1, 0, 0); PANE.u.set(0, 0, 0.8); PANE.hh = 1.1;
          const fig = W.speaker.userData.fig;
          W.speaker.visible = !!fig && portal(W.speakerPlanes, PANE);
          // her gesture while the line is drawn: she turns a little toward it, leans, and holds her hands out to it
          const sweep = Math.sin(clamp((sp - 1.2) / 2.4, 0, 1) * Math.PI);
          W.speaker.rotation.y = Math.PI / 2 + 0.3 * sweep;
          if (fig) {
            if (sp >= 1.2 && !W.speaker.userData.offered) { W.speaker.userData.offered = true; fig.userData.react('offer'); }
            fig.userData.look(W.v3b.set(MIRROR_X - 0.07, 1.62, CH_Z - 0.5 + ease(clamp((sp - 1.3) / 2.2, 0, 1)) * 0.95));
            fig.userData.update(t);
          }
          const fade = Math.min(1, sp / 1) * (sp > 5.6 ? Math.max(0, 1 - (sp - 5.6) / 1.4) : 1);
          W.speaker.traverse((o) => { if (o.material) { o.material.transparent = fade < 1; o.material.opacity = fade; } });
        } else { W.speaker.visible = false; W.speaker.userData.offered = false; }
        // the great glass clears while she stands in it, so the woman in grey reads grey and not as a white shape in the haze
        // and it takes a cool smoky tint (its silver turned down), so what is seen in it is not veiled in white
        {
          const go = spOn ? 0.22 : 0.45, bm = W.bigPane.material;
          bm.opacity += (go - bm.opacity) * Math.min(1, dt * 3);
          if (!W._paneCol) W._paneCol = [bm.color.clone(), new W.T.Color(0x3c4658)];
          bm.color.copy(W._paneCol[0]).lerp(W._paneCol[1], W.spK); bm.envMapIntensity = 1.2 - 0.8 * W.spK;
        }
        const lineK = view.speakerT ? clamp((sp - 1.3) / 2.2, 0, 1) : (done ? 1 : 0);
        W.speakerLine.scale.z = Math.max(0.001, ease(lineK) * 0.95);
        W.speakerLine.material.opacity = lineK > 0 ? 0.9 : 0;
        // the rings round him: the bays she can send him to
        const idle = !isDone() && !view.walk && !view.bump && !(cine && cine.active) && !replaying && !resetting && playing(view.phase);
        // a tap on a bay that is not next to him: the rings blink three times, to say "here, one of these"
        const bk = view.blinkT ? (now - view.blinkT) / 1000 : -1, blink = bk >= 0 && bk < RING_BLINK;
        if (!blink) view.blinkT = 0;
        const pulse = blink ? (rm ? 1 : 0.5 - 0.5 * Math.cos(bk / RING_BLINK * Math.PI * 6)) : 0;
        W.rings.forEach((r) => {
          const d = r.userData.dir, k = edge(pos, add(pos, DIRS[d]));
          const show = idle && k !== 'stone' && k !== 'wall';
          const w = worldOf(add(pos, DIRS[d]));
          r.position.set(w[0], 0.025, w[1]);
          const aimed = look.d === d && look.want > 0 && !look.pre;      // the bay his candle is lifted toward
          let target = show ? (aimed ? 0.5 : view.hover === d ? 0.95 : 0.38 + (rm ? 0 : 0.14 * Math.sin(t * 3 + 'NESW'.indexOf(d)))) : 0;
          if (show && blink) target = 0.2 + 0.8 * pulse;
          r.material.opacity += (target - r.material.opacity) * Math.min(1, dt * (blink ? 24 : 8));
          const s = show ? ((view.hover === d || aimed) ? 1.08 : 1) + 0.16 * pulse : 1; r.scale.set(s, s, s);
        });
        // the partitions between Hermes and the camera sink to the floor (only while he walks, not in the films)
        dropWalls(dt, now);
        // a little dust in the lamplight
        if (W.dust && !rm) {
          W.dustAcc += dt * (W.lowPower ? 4 : 8);
          const n = Math.floor(W.dustAcc); W.dustAcc -= n;
          for (let i = 0; i < n; i++) W.dust.emit({ x: hx + (Math.random() - 0.5) * 9, y: 0.4 + Math.random() * 2.4, z: hz + (Math.random() - 0.5) * 6 }, 1, { color: 0xe0d8f0, size: [0.01, 0.025], speed: [0, 0.03], up: [-0.01, 0.02], gravity: 0, drag: 0.2, life: [3, 6], alpha: 0.3, fadeIn: 0.6, spread: 0.05 });
        }
        if (W.air) W.air.update(t, dt, rm);
        if (W.fx) W.fx.frame(dt, W.camera);
        poseLook();
        if (W.dust) W.dust.update(dt, W.camera, W.renderer);
        paintLabels();
        if (W.fx) W.fx.render(W.scene, W.camera, dt); else W.renderer.render(W.scene, W.camera);
        if (W.adapt) W.adapt(dt); else if (P.fitSpeed) W.adapt = P.fitSpeed(W.renderer);
      }
      // ---- The lifted candle, frame by frame. look.L is how high it is held (0 down, 1 up): it follows her hand through a
      // spring, so it has weight; nothing of it runs on with reduced motion ----
      function paintLook(dt, t, rm, done) {
        const lk = look, G = W.look;
        if (!G || !W.hermes) return;
        const here = pos[0] + ',' + pos[1];
        if (lk.at !== here) { lk.at = here; lookReset(); }
        const live = !!lk.d && lk.want > 0 && canLook() && !view.walk && !view.bump;
        const target = live ? (lk.pre ? Math.min(0.3, lk.want) : lk.want) : 0;
        if (rm) { lk.L = target; lk.v = 0; }
        else for (let k = Math.ceil(dt / 0.016), h = dt / k; k > 0; k--) { lk.v += (150 * (target - lk.L) - 19 * lk.v) * h; lk.L = clamp(lk.L + lk.v * h, 0, 1.1); }
        const Lk = clamp(lk.L, 0, 1), kind = lk.d ? lookKind(lk.d) : '';
        const up = live && !lk.pre && lk.L > 0.6;
        if (up && !lk.lit) { lk.lit = true; lk.flare = 1; lookLit(); }
        if (lk.L < 0.3) lk.lit = false;
        if (up && lk.by && lk.by !== 'ghost' && lk.held > 0.45 && !lk.read) { lk.read = true; readBay(lk.d); }
        // the man in the glass: the candle held on his pane until the light has reached him (his hood sharpens as it does)
        if (up && lk.by && lk.by !== 'ghost' && lk.held > CATCH_HOLD && man.on) tryCatch(lk.d);
        if (!up) lk.read = false;
        if (up) {
          lk.held += dt;
          if (lk.by && lk.by !== 'ghost' && lk.held > 0.3 && !gestureSeen()) { set(KEYS.gesture, 'seen'); ghostHide(); }
        }
        lk.flare = Math.max(0, lk.flare - dt * 2.2);
        // glass answers slowly; an open way lets the light run on; stone does neither
        const a0 = lk.answer, runMax = up && kind === 'open' ? lookRun(lk.d) : 0;
        lk.answer = up && kind === 'glass' ? Math.min(1, lk.answer + dt / (rm ? 0.02 : 0.85)) : Math.max(0, lk.answer - dt * (rm ? 100 : 3.2));
        if (a0 < 1 && lk.answer >= 1) lookAnswered();
        lk.run = runMax ? Math.min(runMax, lk.run + dt * (rm ? 100 : 6)) : Math.max(0, lk.run - dt * (rm ? 100 : 12));
        if (lk.want <= 0 && lk.L < 0.01 && lk.answer <= 0 && lk.run <= 0) { lk.d = null; lk.L = 0; lk.v = 0; }
        // he looks where he holds the light
        if (W.fx && W.fx.gait && up !== lk.gaze) {
          lk.gaze = up;
          if (up) { const v = DIRS[lk.d]; W.fx.gait.look(W.v3.set(W.hermes.position.x + v[0] * 2.2, 1.35, W.hermes.position.z + v[1] * 2.2)); } else W.fx.gait.look(null);
        }
        // the east half has lost its lanterns: there his candle is nearly all the light there is
        const dim = !done && !(cine && cine.active) && playing(view.phase) && pos[0] >= AXIS ? 1 : 0;
        W.dimK += (dim - W.dimK) * Math.min(1, dt * 1.6);
        // and while the candle is up the hall holds its breath: the night draws in a little, so his light is the one that reads
        const hush = lk.pre ? 0 : Lk;
        W.hemi.intensity = 0.36 * (1 - 0.5 * W.dimK) * (1 - 0.5 * hush); W.key.intensity = 0.2 * (1 - 0.6 * W.dimK) * (1 - 0.6 * hush);
        if (W.lookBase) {   // the painted walls take light in steps, so the night itself is drawn in by the lens: darker toward the edges
          const pp = W.fx.post.params, dark = 1 - 0.2 * W.dimK - 0.14 * hush;
          pp.vignette = Math.min(1, W.lookBase.vignette + 0.36 * W.dimK + 0.2 * hush);
          for (let i = 0; i < 3; i++) pp.gain[i] = W.lookBase.gain[i] * dark;
        }
        const fl = rm ? 1 : 0.92 + 0.05 * Math.sin(t * 11) + 0.04 * Math.sin(t * 23);
        W.hermesLight.intensity = 1.2 + (1.5 + 0.5 * W.dimK) * Lk + 0.8 * lk.flare;
        W.hermesLight.distance = 6.5 + 3.5 * Lk;
        if (W.halo) { const hs = 0.7 + 0.55 * Lk + 0.3 * lk.flare; W.halo.scale.set(hs, hs, 1); W.halo.material.opacity = 0.55 + 0.35 * Lk; }
        const shown = !!lk.d && !lk.pre && Lk > 0.02;
        const h = W.hermes.position, v = lk.d ? DIRS[lk.d] : [0, 0];
        // his light on the floor
        G.beam.visible = shown;
        if (shown) {
          const wall = same(pos, GATE) ? 0.75 : S / 2;
          const len = kind === 'open' ? 0.9 + lk.run : Math.max(0.3, wall - 0.4);
          G.beam.position.set(h.x + v[0] * 0.3, 0.03, h.z + v[1] * 0.3);
          G.beam.rotation.y = faceYaw(v[0], v[1]);
          G.beam.scale.set(kind === 'open' ? 1.6 : 1.35, 1, len);
          G.beam.material.opacity = (kind === 'stone' ? 0.4 : 0.62) * Lk * fl;
          if (kind === 'open' && up && lk.run < runMax - 0.05 && W.fx && !rm && !W.lowPower) {
            lk.spark += dt;
            if (lk.spark > 0.06) { lk.spark = 0; const r = 1.2 + lk.run; W.fx.sparks.emit({ x: h.x + v[0] * r, y: 0.25, z: h.z + v[1] * r }, 1, { color: 0xffd9a0, size: [0.02, 0.045], speed: [0.05, 0.3], up: [0.1, 0.5], life: [0.4, 0.8], alpha: 0.8, gravity: -0.2, drag: 0.5, spread: 0.5 }); }
          }
        }
        G.runPools.forEach((m, i) => {
          const c = (same(pos, GATE) ? S - 0.25 : S) + i * S, reach = 1.2 + lk.run;
          const k = shown && kind === 'open' && c <= 1.6 + lookRun(lk.d) ? clamp((reach - (c - 0.9)) / 0.9, 0, 1) : 0;
          m.visible = k > 0.004;
          if (!m.visible) return;
          m.position.set(h.x + v[0] * c, 0.032, h.z + v[1] * c);
          m.material.opacity = 0.7 * ease(k) * Lk * fl * (1 - 0.14 * i);
        });
        // the second flame, in the glass
        const A = shown ? ease(lk.answer) : 0, on = A > 0.004;
        G.flame.visible = G.core.visible = G.pool.visible = G.sheen.visible = on;
        if (on) {
          // where the second flame burns: in a pane she sees from the front, where the mirror puts it (in the hand of his twin);
          // in a pane seen from its edge or from behind, or sunk to its kerb, just inside the glass, so it reads as the glass's own
          const F = W.hermesLight.position, bc = worldOf(pos), px = bc[0] + v[0] * S / 2, pz = bc[1] + v[1] * S / 2;
          const deep = lk.d === 'N' && specHeight('N') > 0.9 ? 1 : 0.4;
          const mx = v[0] ? px + (px - F.x) * deep : F.x, mz = v[1] ? pz + (pz - F.z) * deep : F.z, s = 0.32 + 0.5 * A;
          const fy = edge(pos, add(pos, DIRS[lk.d])) === 'tilt' ? 0.45 : F.y;   // a crooked mirror: the second flame low, near the floor
          G.flame.position.set(mx, fy, mz); G.flame.scale.set(s, s, 1); G.flame.material.opacity = 0.8 * A * fl;
          G.core.position.set(mx, fy, mz); G.core.scale.set(0.05 + 0.12 * A, 0.06 + 0.2 * A, 1); G.core.material.opacity = 0.95 * A;
          G.pool.position.set(mx, 0.03, mz); G.pool.material.opacity = 0.5 * A * fl;
          G.sheen.position.set(px, 0, pz); G.sheen.rotation.y = v[0] ? Math.PI / 2 : 0; G.sheen.material.opacity = (deep === 1 ? 0.2 : 0.36) * A;
        }
        // a light of the hall goes with it: down the corridor, or to stand where the second flame burns
        if (shown && Lk > 0.3 && (lk.run > 0.05 || on)) {
          const pl = W.pool[2];
          if (kind === 'open') { const r = 0.7 + lk.run * 0.7; pl.position.set(h.x + v[0] * r, 1.2, h.z + v[1] * r); pl.intensity = 1.7 * Math.min(1, lk.run / 1.2) * Lk; }
          else if (on) { pl.position.copy(G.flame.position); pl.intensity = 0.9 * A; }
        }
      }
      // his right arm carries the lantern up and out (after the gait has set the arm for this frame); the lantern stays upright
      function poseLook() {
        const Hm = W.H;
        if (!Hm || !Hm.armR || !Hm.foreR || !W.armBase) return;
        if (!(W.fx && W.fx.gait)) { Hm.armR.rotation.x = W.armBase.a; Hm.foreR.rotation.x = W.armBase.f; if (Hm.lamp) Hm.lamp.rotation.x = W.armBase.l; }
        if (look.L <= 0.001) return;
        const a = 1.05 * look.L, f = 0.2 * look.L;
        Hm.armR.rotation.x += a; Hm.foreR.rotation.x += f;
        if (Hm.lamp) Hm.lamp.rotation.x -= a + f;
      }
      // ---- The man in the glass: the panes nearest him that stand, that face the camera, and in which the copy of him would
      // actually be seen (its middle inside the pane as the camera sees it). Each gets one copy, cut to it ----
      let popePanes = null;
      const _pc = [];
      function popeInGlass(fade) {
        const T = W.T, C = W.camera.position, P0 = W.pope.position;
        if (!popePanes) {
          popePanes = W.specs.glass.map((s) => {
            const ns = Math.abs(Math.sin(s.ry)) > 0.5;              // the partition runs north-south: its face looks east or west
            return { s, c: new T.Vector3(s.x, PY, s.z), n: new T.Vector3(ns ? 1 : 0, 0, ns ? 0 : 1), u: new T.Vector3(ns ? 0 : PW / 2, 0, ns ? PW / 2 : 0), hh: PH / 2, d: 0 };
          });
          for (let i = 0; i < 3; i++) _pc.push({ planes: [0, 1, 2, 3, 4].map(() => new T.Plane()), pane: null, mirror: false });
        }
        const mid = W.v3b, img = W.v3;
        const cands = popePanes.filter((q) => q.s.h > 0.9 && (q.d = Math.hypot(q.c.x - P0.x, q.c.z - P0.z)) < 7).sort((a, b) => a.d - b.d);
        let n = 0;
        for (let k = 0; k < cands.length && n < 3; k++) {
          const q = cands[k];
          if ((C.x - q.c.x) * q.n.x + (C.z - q.c.z) * q.n.z < 0) q.n.negate();         // the face toward the camera
          const slot = _pc[n];
          if (!portal(slot.planes, q)) continue;
          const side = (P0.x - q.c.x) * q.n.x + (P0.z - q.c.z) * q.n.z;
          if (Math.abs(side) < 0.15) continue;                                         // he walks through its plane: no image
          slot.mirror = side > 0;
          mid.set(P0.x, 1.0, P0.z);
          if (slot.mirror) { reflectMatrix(slot.R || (slot.R = new T.Matrix4()), q); img.copy(mid).applyMatrix4(slot.R); } else img.copy(mid);
          if (!slot.planes.every((pl) => pl.distanceToPoint(img) > -0.35)) continue;
          slot.pane = q; n += 1;
        }
        W.popeImgs.forEach((im, i) => {
          const slot = _pc[i], on = i < n;
          im.root.visible = on;
          if (!on) return;
          for (let j = 0; j < 5; j++) im.planes[j].copy(slot.planes[j]);
          for (let j = 1; j < im.nodes.length; j++) {
            const a = im.nodes[j], b = im.src[j];
            if (!b) continue;
            a.position.copy(b.position); a.quaternion.copy(b.quaternion); a.scale.copy(b.scale);
          }
          if (slot.mirror) im.root.matrix.multiplyMatrices(slot.R, W.pope.matrixWorld); else im.root.matrix.copy(W.pope.matrixWorld);
          im.root.matrixWorldNeedsUpdate = true;
          im.root.traverse((o) => { if (o.material) o.material.opacity = (o.isSprite ? 0.35 : 0.9) * fade; });
        });
        W.popeIn = n;
      }
      // ---- Act III: the man in a dark cloak, seen from behind, in one pane at a time. He stands in the glass, a little beyond
      // it, and walks slowly away; the copy of him is cut to that pane as the camera sees it (nothing of him is in the hall) ----
      function manInGlass(dt, t, rm) {
        if (!W.pope || !W.popeImgs.length) return;
        const want = man.on && part3() === 'chase' && man.k >= 0 && !(cine && cine.active) ? 1 : 0;
        man.vis += (want - man.vis) * (rm ? 1 : Math.min(1, dt * (want ? 1.4 : 2.2)));
        W.popeImgs.forEach((o, i) => { if (i) o.root.visible = false; });
        const im = W.popeImgs[0], c = man.k >= 0 ? CHASE[man.k] : null;
        W.pope.userData.on = false; W.popeIn = 0;
        if (!c || man.vis < 0.01) { im.root.visible = false; return; }
        paneOf(c.bay, c.d, PANE);
        if (specHeight(c.d, c.bay) < 0.9 || !portal(im.planes, PANE)) { im.root.visible = false; return; }
        const v = DIRS[c.d], niche = edge(c.bay, add(c.bay, v)) === 'alcove';
        const walk = man.on && !rm ? Math.min(1, man.age / Math.max(6, c.life)) : man.on ? 0 : 1;
        const r = niche ? 0.42 : 0.95 + 0.7 * walk;
        W.pope.position.set(PANE.c.x + v[0] * r, 0.02, PANE.c.z + v[1] * r);
        W.pope.rotation.y = faceYaw(v[0], v[1]);
        if (W.pope.userData.update) W.pope.userData.update(rm ? 0 : t);
        W.pope.updateMatrixWorld(true);
        for (let j = 1; j < im.nodes.length; j++) {
          const a = im.nodes[j], b = im.src[j];
          if (!b) continue;
          a.position.copy(b.position); a.quaternion.copy(b.quaternion); a.scale.copy(b.scale);
        }
        im.root.matrix.copy(W.pope.matrixWorld);
        im.root.matrixWorldNeedsUpdate = true;
        im.root.visible = true;
        // near the end of his time he wavers in the glass (with no clock, never)
        const late = man.on && !noHurry() && man.age > c.life - 3.5 && !rm ? 0.6 + 0.4 * Math.abs(Math.sin(t * 7)) : 1;
        const fade = man.vis * late;
        const lit = man.on && same(pos, c.bay) && look.d === c.d && look.L > 0.6 ? clamp(look.held / CATCH_HOLD, 0, 1) : 0;
        im.root.traverse((o) => { if (o.material) o.material.opacity = (o.isSprite ? 0.4 + 0.5 * lit : 0.92) * fade; });
        W.pope.userData.on = true; W.popeIn = 1;
      }
      // the swinging mirrors turn on their axles, away from Hermes; the glass of one standing up clears, so the hall reads under it
      function paintPivots(dt, rm) {
        if (!W.pivots) return;
        W.pivots.forEach((pv, i) => {
          const want = PIV_ANG[pivState[i]] * pv.sign, cur = pv.hinge.rotation.x;
          const nx = rm ? want : cur + (want - cur) * Math.min(1, dt * 2.6);
          if (Math.abs(nx - cur) > 1e-4) pv.hinge.rotation.x = Math.abs(want - nx) < 0.002 ? want : nx;
          pv.mat.opacity = 0.5 - 0.3 * Math.min(1, Math.abs(pv.hinge.rotation.x) / 1.5);
        });
      }
      // how tall the pane in direction d of Hermes's bay stands now (a sunken pane shows no twin)
      function specHeight(d, at) {
        const v = DIRS[d], w = worldOf(at || pos), x = w[0] + v[0] * S / 2, z = w[1] + v[1] * S / 2;
        const pv = W.pivots && W.pivots.find((g) => Math.abs(g.x - x) < 0.05 && Math.abs(g.z - z) < 0.05);
        if (pv) return Math.abs(pv.hinge.rotation.x) < 0.04 ? pv.h : 0;
        const s = W.specs.glass.find((g) => Math.abs(g.x - x) < 0.05 && Math.abs(g.z - z) < 0.05);
        return s ? s.h : 1;
      }
      function dropWalls(dt, now) {
        const play = !(cine && cine.active) && (playing(view.phase) || view.phase === 'glass');
        const hx = W.cam.l ? W.cam.l[0] : 0, hz = W.hermes ? W.hermes.position.z : 0;
        const k = Math.min(1, dt * 7);
        const dirty = new Set();
        // while the man in the glass walks the north bays, the stone just south of him sinks too, a window that goes with him
        // (the panes there stay up: he is seen in them)
        const pp = play && view.phase === 'pope' && W.pope && W.pope.userData.on ? W.pope.position : null;
        // the black glass is tall: it sinks like a partition when it stands between the camera and Hermes
        const dg = W.darkGroup;
        if (dg) {
          const want = play && dg.position.z > hz + 0.55 && Math.abs(dg.position.x - hx) < 8.5 ? 0.12 : 1;
          if (Math.abs(dg.userData.h - want) > 0.002) { dg.userData.h += (want - dg.userData.h) * k; dg.scale.y = dg.userData.h; }
        }
        W.allSpecs.forEach((s) => {
          // (in his beat the panes of the next row south, east of Hermes, stay up: the man is seen in them)
          const keep = pp && s.kind && isGlass(s.kind) && s.z < hz + 1.5 && s.x > W.hermes.position.x + 1.2;
          const front = play && !keep && ((s.z > hz + 0.55 && Math.abs(s.x - hx) < 8.5) || (pp && !(s.kind && isGlass(s.kind)) && s.z > pp.z + 0.3 && s.z < pp.z + 2.4 && Math.abs(s.x - pp.x) < 1.25));
          const want = front ? KERB : 1;
          if (Math.abs(s.h - want) < 0.002) { if (s.h !== want) { s.h = want; dirty.add(s); } return; }
          s.h += (want - s.h) * k;
          dirty.add(s);
        });
        (W.pivots || []).forEach((pv) => {
          const want = play && pv.z > hz + 0.55 && Math.abs(pv.x - hx) < 8.5 ? KERB : 1;
          if (Math.abs(pv.h - want) < 0.002) { if (pv.h !== want) { pv.h = want; pv.g.scale.y = want; } return; }
          pv.h += (want - pv.h) * k; pv.g.scale.y = pv.h;
        });
        if (!dirty.size) return;
        W.insts.forEach((rec) => {
          let any = false;
          rec.list.forEach((s, i) => { if (dirty.has(s)) { W.placeOne(rec, s, i); any = true; } });
          if (any) rec.m.instanceMatrix.needsUpdate = true;
        });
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
      function subtitle(text, secs, kind) {
        if (!el.subtitle) return;
        el.subtitle.textContent = text;
        el.subtitle.classList.toggle('is-act', kind === 'act');
        el.subtitle.classList.add('is-on');
        clearTimeout(subtitle.t);
        subtitle.t = setTimeout(() => el.subtitle.classList.remove('is-on'), (secs || 4.5) * 1000);
      }
      let stepCue = 0, stepN = 0;
      function sceneWalk(from, to, secs) {
        if (performance.now() - stepCue > 150) {
          stepCue = performance.now();
          const board = (v) => { stepN = stepN % 3 + 1; if (!snd('boards_step_' + stepN, { volume: v })) cue('step'); };
          board(0.5); if (secs > 0.35) setTimeout(() => board(0.38), secs * 450);
        }
        if (!W) return;
        if (!secs) { view.snapNext = true; syncWorld(); return; }
        view.walk = { from: worldOf(from), to: worldOf(to), t0: performance.now(), dur: secs * 1000 };
        view.bump = null;
      }
      function sceneBump(d, kind) {
        if (!W || reduced()) return;
        view.walk = null;
        view.bump = { d, kind, t0: performance.now() };
        setTimeout(() => {
          react('flinch');
          if (!W) return;
          if (W.fx) W.fx.shake.add(kind === 'stone' ? 0.05 : 0.09);
          if (kind !== 'stone' && W.fx) {
            const w = worldOf(pos);
            W.fx.sparks.emit({ x: w[0] + DIRS[d][0] * S / 2, y: 1.3, z: w[1] + DIRS[d][1] * S / 2 }, kind === 'dark' ? 6 : 16, { color: kind === 'dark' ? 0x8a70c0 : 0xe8f0ff, size: [0.03, 0.07], speed: [0.2, 0.8], up: [0.1, 0.6], life: [0.4, 0.9], alpha: 0.9, gravity: -0.4, drag: 0.6, spread: 0.6 });
          }
        }, 200);
      }
      function sceneLantern(i) {
        if (!W) return;
        const s = W.stands.find((o) => o.i === i);
        if (s) { s.flare = 1; cue('flame', { v: 0.1 }); }
      }
      // a candle of the three goes out: a breath of smoke from his lantern, and he flinches
      function sceneCandleOut() {
        if (!W) return;
        react('flinch');
        if (W.fx && !reduced() && W.H && W.H.flame) { const fp = W.H.flame.getWorldPosition(W.v3b); W.fx.sparks.emit(fp, 10, { color: 0x9a90a8, size: [0.05, 0.11], speed: [0.03, 0.14], up: [0.25, 0.6], life: [0.9, 1.6], alpha: 0.45, gravity: -0.25, drag: 0.8, spread: 0.08 }); }
      }
      // the candle reached him: a flash on the pane, and he is gone
      function sceneCaught(c) {
        if (!W) return;
        react('wonder');
        const w = worldOf(c.bay), v = DIRS[c.d];
        if (W.fx && !reduced()) { W.fx.sparks.emit({ x: w[0] + v[0] * S / 2, y: 1.3, z: w[1] + v[1] * S / 2 }, 22, { color: 0xc8d8ff, size: [0.03, 0.07], speed: [0.2, 0.7], up: [0.1, 0.6], life: [0.5, 1.1], alpha: 0.9, gravity: -0.3, drag: 0.6, spread: 0.5 }); W.fx.shake.add(0.04); }
      }
      // a pace off the true path: the lantern he has just left sputters and goes out, with a breath of smoke, and only then
      // does the rest of the lit line fade (with reduced motion it simply goes out)
      const SNUFF = 0.95;
      const SNUFF_KEYS = [[0, 1], [0.07, 0.3], [0.13, 1], [0.28, 0.85], [0.33, 0.12], [0.41, 0.8], [0.55, 0.55], [0.6, 0.08], [0.67, 0.45], [0.78, 0.04], [0.84, 0.25], [0.95, 0]];
      function snuffLevel(sn) {
        for (let i = 1; i < SNUFF_KEYS.length; i++) {
          const a = SNUFF_KEYS[i - 1], b = SNUFF_KEYS[i];
          if (sn <= b[0]) return a[1] + (b[1] - a[1]) * (sn - a[0]) / (b[0] - a[0]);
        }
        return 0;
      }
      function sceneSnuff(from) {
        if (!W) return;
        const i = routeAt(from), s = i >= 1 ? W.stands.find((o) => o.i === i) : null;
        if (!s || s.k < 0.3) return;
        view.snuffT = performance.now();
        s.snuff = view.snuffT; s.puffed = false;
      }
      function sceneAxis() {
        if (!W) return;
        view.axisT = performance.now();
        busyUntil = view.axisT + (reduced() ? 0 : AXIS_BEAT);
        queued = [];   // the keys she pressed on the way are not walked after the beat, by himself
        react('wonder');
        cue('echo', { deg: 6, n: 2, v: 0.05 });
        subtitle('In the glass ahead, two of the Ashes carry the lanterns away.', 6, 'act');
        // the man in the glass comes after the raiders' beat, also with reduced motion (then Hermes may walk meanwhile, but the
        // two lines never cut each other short)
      }
      const AXIS_BEAT = 6400;
      function sceneReset(cb) {
        if (!W || reduced() || !el.fade) { cb(); return; }
        react('flinch');
        el.fade.classList.add('is-on');
        setTimeout(() => { cb(); setTimeout(() => el.fade.classList.remove('is-on'), 120); }, 520);
      }
      function sceneWin() {
        view.winT = performance.now();
        if (W) { W.feather.userData.shown = true; if (W.fx) W.fx.triumph({ x: CH_X + 1.45, y: 1.4, z: CH_Z }, 0.8); }
        const outro = W && cine && !reduced() && get(CINE_OUTRO) !== 'seen';
        view.endTimers.forEach(clearTimeout);
        view.endTimers = [];
        if (outro) {
          set(CINE_OUTRO, 'seen');
          view.endTimers.push(setTimeout(() => {
            if (modal.style.display === 'none') return;
            view.film = 'outro';
            cine.start(closingShots(), finishWin, { fade: true });
          }, 1100));
        } else {
          subtitle('The twentieth pace: the threshold. In the mirror, a line drawn on the glass.', 4.5, 'act');
          if (W) view.speakerT = performance.now() + 600;
          view.endTimers.push(setTimeout(finishWin, reduced() || !W ? 900 : 2600));
        }
      }
      function finishWin() {
        view.film = '';
        if (modal.style.display === 'none') return;
        grantGlyph();
        react('kneel');
        if (el.done) setTimeout(() => { if (modal.style.display !== 'none') el.done.focus({ preventScroll: true }); }, 60);
        clearTimeout(rewardTimer);
        rewardTimer = setTimeout(showReward, reduced() ? 1200 : 3200);
      }

      // ---- Open / close ----
      const pause = () => (window.EclipseStagePause ? window.EclipseStagePause.remaining(NODE) : 0);
      const sealFace = () => (window.EclipseSheetSeals ? window.EclipseSheetSeals.missing(NODE) : '');
      const stageBefore = () => (window.EclipseStagePause && window.EclipseStagePause.before ? window.EclipseStagePause.before(NODE) : null);
      function canOpen() {
        if (isDone()) return true;
        if (typeof window.isAdminTester === 'function' && window.isAdminTester()) return true;
        return get('order_shadow_theatre_completed') === 'true' && !stageBefore() && !pause() && !sealFace();
      }
      // ---- How to play ----
      function showHowto(page) {
        if (!el.howto) return;
        howtoPage = page || 0;
        el.howto.hidden = false;
        el.howto.querySelectorAll('.chasm3d-howto-page').forEach((p) => { p.hidden = Number(p.getAttribute('data-page')) !== howtoPage; });
        const pages = el.howto.querySelectorAll('.chasm3d-howto-page').length;
        const count = $('mirrors3d-howto-count'); if (count) count.textContent = (howtoPage + 1) + ' of ' + pages;
        const dots = $('mirrors3d-howto-dots'); if (dots) dots.querySelectorAll('i').forEach((d, n) => d.classList.toggle('is-on', n === howtoPage));
        const next = $('btn-mirrors-howto-next'); if (next) next.textContent = howtoPage === pages - 1 ? 'Begin' : 'Next →';
      }
      const focusTarget = () => (isDone() ? el.done : el.stage);
      function hideHowto() {
        if (el.howto) el.howto.hidden = true;
        set(HOWTO_KEY, 'seen');
        const target = focusTarget();
        if (target && modal.style.display !== 'none') target.focus({ preventScroll: true });
        render();
        if (modal.style.display !== 'none' && !isDone()) ghostLater(null, 1100);
      }
      if (el.help) el.help.addEventListener('click', () => showHowto(0));
      const hb = $('btn-mirrors-howto-back'), hn = $('btn-mirrors-howto-next'), hs = $('btn-mirrors-howto-skip');
      if (hb) hb.addEventListener('click', () => { if (howtoPage === 0) hideHowto(); else showHowto(howtoPage - 1); });
      if (hn) hn.addEventListener('click', () => { if (howtoPage >= el.howto.querySelectorAll('.chasm3d-howto-page').length - 1) hideHowto(); else showHowto(howtoPage + 1); });
      if (hs) hs.addEventListener('click', hideHowto);

      // ---- The pad, the pace bar, the buttons, the keys ----
      if (el.paceTicks && !el.paceTicks.children.length) for (let i = 0; i < PACES; i++) el.paceTicks.appendChild(document.createElement('i'));
      // a pad button: a tap is a step, as before; held, he lifts his candle that way and takes no step
      if (el.pad) el.pad.querySelectorAll('[data-dir]').forEach((b) => {
        const d = b.getAttribute('data-dir');
        let timer = 0, looked = false, t0 = 0;
        const letGo = () => { clearTimeout(timer); if (look.by === 'pad') lookEnd(); };
        b.addEventListener('pointerdown', (e) => { t0 = e.timeStamp; looked = false; clearTimeout(timer); timer = setTimeout(() => { looked = lookStart(d, 'pad', 1); }, HOLD_MS); });
        b.addEventListener('pointerup', (e) => { if (looked && e.timeStamp - t0 < HOLD_MS) looked = false; });   // a quick tap stays a step, however busy the page
        ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, letGo));
        b.addEventListener('contextmenu', (e) => e.preventDefault());
        b.addEventListener('click', (e) => { e.preventDefault(); if (looked) { looked = false; return; } step(d); });
      });
      [el.replay, el.replayEast].forEach((b) => { if (b) b.addEventListener('click', replay); });
      [el.toGate, el.toGateEast].forEach((b) => { if (b) b.addEventListener('click', walkHome); });
      if (el.compass) el.compass.addEventListener('click', askCompass);
      // the fold of the little plan, on request, once hint 3 is open (or once Aurelia has offered it)
      if (el.compass && el.compass.parentNode && !$('btn-mirrors-fold')) {
        foldBtn = document.createElement('button');
        foldBtn.type = 'button'; foldBtn.id = 'btn-mirrors-fold'; foldBtn.className = 'chasm3d-btn mirrors-fold'; foldBtn.hidden = true;
        foldBtn.textContent = '🗺 Fold the little plan';
        el.compass.parentNode.insertBefore(foldBtn, el.compass);
        foldBtn.addEventListener('click', () => foldPlan('ask'));
      }
      const KEYMAP = { ArrowUp: 'N', ArrowRight: 'E', ArrowDown: 'S', ArrowLeft: 'W', w: 'N', d: 'E', s: 'S', a: 'W', W: 'N', D: 'E', S: 'S', A: 'W' };
      document.addEventListener('keydown', (e) => {
        if (modal.style.display === 'none' || e.altKey || e.ctrlKey || e.metaKey) return;
        const d = KEYMAP[e.key];
        if (!d) return;
        const t = e.target;
        if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
        if (el.howto && !el.howto.hidden) return;
        if (reward && reward.isOpen()) return;
        if (window.RelicUse && window.RelicUse.isOpen && window.RelicUse.isOpen()) return;
        if (!modal.contains(t) && t !== document.body) return;
        e.preventDefault();
        if (e.shiftKey) { if (!e.repeat) { if (W) lookStart(d, 'key', 1); else readBay(d); } return; }   // Shift with an arrow: he lifts his candle that way, and takes no step
        step(d, { repeat: e.repeat });
      });
      document.addEventListener('keyup', (e) => { if (look.by === 'key' && (e.key === 'Shift' || KEYMAP[e.key])) lookEnd(); });
      // Enter (with the scene in focus) swings the mirror beside Hermes that he faces, in Act II
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' || modal.style.display === 'none' || e.target !== el.stage || act() !== 2) return;
        const near = swingNear();
        if (!near.length) return;
        e.preventDefault();
        swingPivot(near[0].i, 'key');
      });
      if (el.lift) el.lift.addEventListener('click', () => readBay(null));
      if (el.check) el.check.addEventListener('click', () => askAurelia(false));
      if (el.nohurry) el.nohurry.addEventListener('click', () => {
        if (!reduced()) return;
        const on = !noHurry();
        set(KEYS.nohurry, on ? 'true' : 'false');
        if (on) man.age = 0;
        feedbackTo(el.eastFeedback, on ? 'No hurry: he waits in the glass.' : 'He will fade again if you are slow.', '');
        render();
      });
      window.addEventListener('blur', () => { pressDrop(); if (look.by === 'key' || look.by === 'pad') lookEnd(); });
      // the one line of the How to play about it, and the same for whoever plays by ear
      (function teachLook() {
        const ol = el.howto && el.howto.querySelector('.chasm3d-howto-page[data-page="1"] ol');
        if (ol && !ol.querySelector('.mirrors-howto-look')) {
          const li = document.createElement('li');
          li.className = 'mirrors-howto-look';
          li.innerHTML = 'To look before a step, <strong>press and hold</strong> beside Hermes (or hold Shift with an arrow key): he <strong>lifts his candle</strong> that way. Glass answers with a second flame. It costs no pace, and on the true path it wakes the lantern of the bay.';
          ol.insertBefore(li, ol.children[1] || null);
        }
        // (12-12) the third page says what the east half costs
        const p3 = el.howto && el.howto.querySelector('.chasm3d-howto-page[data-page="2"] p');
        if (p3) p3.textContent = 'Past the silver axis, swing the mirrors so the east half mirrors the west, then ask Aurelia: she says only yes or no. Then light the man in the glass before he fades. A wrong ask, a fade or a false door puts out a candle; all three out, and you start that part again from the axis.';
        if (el.stage) el.stage.setAttribute('aria-label', 'The Hall of Mirrors. The arrow keys move Hermes one bay north, east, south or west. Hold Shift with an arrow key and he lifts his candle that way.');
      })();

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
      function openMirrorsModal() {
        if (!canOpen()) {
          const toast = typeof window.showDesertToast === 'function' ? window.showDesertToast : null;
          if (!toast) return;
          const wait = window.EclipseStagePause ? window.EclipseStagePause.opensIn(NODE) : '';
          if (get('order_shadow_theatre_completed') !== 'true') toast('✦ THE DOOR IS SHUT ✦ The Hall of Mirrors opens after the Shadow Theatre (Station 25).');
          else if (wait) toast('The candles of Tower III are still burning down. The Hall of Mirrors opens in ' + wait + '.');
          else toast('The door of the Hall of Mirrors opens with the seal printed on ' + (window.EclipseSheetSeals && window.EclipseSheetSeals.page ? window.EclipseSheetSeals.page(NODE) : 'the page “The Hall of Mirrors”') + ': scan it with your camera.');
          return;
        }
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        drawPlan();
        modal.style.display = 'flex';
        modal.classList.remove('closing');
        lockHubScroll(true);
        modal.addEventListener('wheel', stopHubScroll, { passive: false });
        modal.addEventListener('touchmove', stopHubScroll, { passive: false });
        returnFocusTo = document.activeElement;
        if (!W && el.stage3d) { try { W = buildWorld(); } catch (e) { console.warn('Hall of Mirrors 3D', e); W = null; } }
        if (W) { bindPointer(); labels(); }
        if (W && !cine && el.stage && P.cinema) {
          cine = P.cinema(el.stage, {
            reduced,
            onShot: (i, sh) => {
              el.stage.classList.toggle('is-title-top', !!sh.titleTop);   // the title card goes up when the subject lies low in the frame
              if (sh.line) subtitle(sh.line, sh.dur + 30);
              filmPlace(sh.bay || null, 'S');
              if (i === 0) cue('whoosh', { dur: 1.8 });
              if (view.film === 'outro' && i === 2) view.speakerT = performance.now() + 500;
              if (view.film === 'outro' && i === 0) react('kneel');
              view.shardFace = view.film === 'outro' && i === 1; view.shardSnap = view.shardFace;
            }
          });
        }
        if (el.stage) el.stage.classList.toggle('is-flat', !W);
        if (W && 'ResizeObserver' in window && !el.stage.__mirrorsFit) { el.stage.__mirrorsFit = true; new ResizeObserver(fit).observe(el.stage); }
        fit();
        // every visit starts at the West gate (the count is the Order's: twenty paces from there)
        // Act I and the last walk start at the West gate (the count is the Order's: twenty paces from there); Acts II and III, before
        // the last walk, on the silver axis
        loadPivots(); loadCandles();
        if (W && W.pivots) W.pivots.forEach((pv, i) => { pv.sign = 1; pv.hinge.rotation.x = PIV_ANG[pivState[i]]; });
        pos = isDone() ? DOOR.slice() : freeWalk() ? ROUTE[10].slice() : GATE.slice(); paces = isDone() ? PACES : 0; trail = isDone() ? ROUTE.map((p) => p.slice()) : [pos.slice()]; lit = 0; litSet.clear(); facing = 'E';
        readAt = -1; lastRead = null; checkUntil = 0; checkBack = 0; swingBusy = 0; wrongDoor = 0; readCount = 0;
        man.k = -1; man.on = false; man.age = 0; man.vis = 0; man.seen = -1; man.next = part3() === 'chase' ? performance.now() + (W && !reduced() ? 4200 : 600) : 0;
        busyUntil = 0; queued = []; tapLater = null; swingClear(); replaying = false; resetting = false; popeSeen = false; offEast = 0; foldClear(); swungNow = 0; idleSince = performance.now();
        pressDrop(); ghostHide(); lookEnd(); look.d = null; look.L = 0; look.v = 0; lookReset(); ghostRuns = 0;
        view.filmBay = null; view.filmFace = null;
        view.snapNext = true; view.phase = ''; view.film = ''; view.walk = null; view.bump = null; view.axisT = 0; view.popeT = 0; view.winT = 0; view.speakerT = 0; view.blinkT = 0; view.snuffT = 0;
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        if (W) { W.cam.p = null; W.cam.dist = W.cam.tDist = 1; W.feather.userData.shown = isDone() || (act() === 3 && chaseN() >= 4); }
        if (el.fade) el.fade.classList.remove('is-on');
        if (el.speaker && window.EclipseMirrorSpeaker) window.EclipseMirrorSpeaker.render(NODE, el.speaker);
        feedbackTo(el.westFeedback, '', ''); feedbackTo(el.eastFeedback, '', '');
        // (11-12, clear game) the greeting, for the part she is in, comes from the Wire (game-radio.js OPEN)
        if (isDone()) applyVictory();
        render();
        syncWorld();
        setTimeout(mood, 700);
        const finishOpen = () => {
          view.film = '';
          filmPlace(null);
          if (get(HOWTO_KEY) !== 'seen' && !isDone()) { showHowto(0); return; }
          ghostLater(null, 3700);          // once the curtain has parted: the hand shows how to lift the candle
          const target = focusTarget();
          if (target) setTimeout(() => { if (modal.style.display !== 'none') target.focus({ preventScroll: true }); }, 60);
        };
        lastT = 0;
        cancelAnimationFrame(raf);
        if (W) raf = requestAnimationFrame(frame);
        if (W && cine && !reduced() && !isDone() && !axisOpen() && get(CINE_INTRO) !== 'seen') {
          set(CINE_INTRO, 'seen');
          view.film = 'intro';
          cine.start(openingShots(), finishOpen, { fade: true });   // the fade covers his step back to the gate
        } else finishOpen();
      }
      function closeMirrorsModal() {
        if (modal.style.display === 'none') return;
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        if (cine && cine.active) cine.skip();
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        clearTimeout(rewardTimer);
        if (isDone()) grantGlyph();
        if (reward) reward.hide(true);
        if (el.fade) el.fade.classList.remove('is-on');
        replaying = false;
        pressDrop(); ghostHide(); lookEnd();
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
      window.openHallOfMirrorsModal = openMirrorsModal;
      window.closeHallOfMirrorsModal = closeMirrorsModal;
      window.STAGE_OPENERS = window.STAGE_OPENERS || {};
      window.STAGE_OPENERS[NODE] = openMirrorsModal;
      if (el.close) el.close.addEventListener('click', closeMirrorsModal);
      if (el.done) el.done.addEventListener('click', showReward);
      modal.addEventListener('click', (e) => { if (e.target === modal) closeMirrorsModal(); });
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || modal.style.display === 'none') return;
        if (window.RelicUse && window.RelicUse.isOpen && window.RelicUse.isOpen()) return;
        if (cine && cine.active) { e.stopImmediatePropagation(); e.preventDefault(); cine.skip(); return; }
        if (el.howto && !el.howto.hidden) { e.stopImmediatePropagation(); hideHowto(); return; }
        if (reward && reward.isOpen()) { if (reward.escape()) e.stopImmediatePropagation(); return; }
        closeMirrorsModal();
      }, true);

      // ---- The card of the room on the Quest Map ----
      window.STAGE_CARDS = window.STAGE_CARDS || {};
      window.STAGE_CARDS[NODE] = () => {
        const thumb = './assets/thumbnails/hall_of_mirrors_preview.webp';
        if (isDone()) {
          return {
            badge: 'STATION 26 // FRAGMENT VII', status: 'THE CHAMBER IS OPEN ✓', statusClass: 'status-done-badge', phase: 'done',
            title: 'The Hall of Mirrors', thumb,
            lore: 'Silvia guided Hermes past every false reflection to the far threshold of the silvered corridor, claiming the seventh shard.',
            rewardsTitle: 'REWARDS EARNED',
            rewards: [
              { icon: '🪞', label: 'Fragment VII', desc: 'Seventh piece of the mirror' },
              { icon: '🪶', label: 'Golden Feather', desc: 'Found across the threshold' }
            ],
            btnText: 'Revisit the hall ➔', action: openMirrorsModal, hideReturnBtn: true
          };
        }
        return {
          badge: 'STATION 26 // STAGE PATH', status: 'THE HALL IS OPEN ✦', statusClass: 'status-live-badge', phase: 'open',
          title: 'The Hall of Mirrors', thumb,
          lore: 'Tall gilt-framed mirrors multiply every lantern flame down a silent, winding corridor of glass and shadow. Step inside and find the true passage to the inner chamber.',
          rewards: [],
          btnText: '✦ ENTER THE HALL ➔', action: openMirrorsModal, hideReturnBtn: true
        };
      };

      // For the smoke tests: where Hermes stands, a way to step without the mouse, the true path
      window.__mirrors = {
        pos: () => pos.slice(), paces: () => paces, trail: () => trail.map((p) => p.slice()), onRoute,
        step: (d, opts) => step(d, Object.assign({ instant: true }, opts || {})),
        edge: (a, b) => edge(a, b), route: ROUTE_DIRS.slice(), routeBays: ROUTE.map((p) => p.slice()),
        replay, toGate: () => backToGate(false), useCompass, best, fold: () => foldPlan('ask'),
        busy: () => !canAct(), axis: axisOpen,
        // the three acts: which act and part, the swinging mirrors, Aurelia's look, the man in the glass, the candles
        act, part: () => part3(), pivots: () => pivState.slice(), pivotsRight: PIVOTS.map((p) => p.right), pivotEdges: PIVOTS.map((p) => [p.a.slice(), p.b.slice()]),
        swing: (i) => swingPivot(i, 'hook'), near: () => swingNear().map((o) => ({ i: o.i, d: o.d })), check: (fast) => askAurelia(!!fast), wrong: () => pivotsWrong(),
        read: (d) => { const r = readBay(d || null); if (W && part3() === 'chase') tryCatch(d || null); return r; }, litSet: () => Array.from(litSet).sort((x, y) => x - y), shadow: () => shadowDir(),
        chase: () => ({ n: chaseN(), on: man.on, k: man.k, age: +man.age.toFixed(1), at: man.k >= 0 ? CHASE[man.k].bay.slice() : null, d: man.k >= 0 ? CHASE[man.k].d : null, life: man.k >= 0 ? CHASE[man.k].life : 0, vis: +man.vis.toFixed(2) }),
        chaseList: CHASE.map((c) => ({ bay: c.bay.slice(), d: c.d, life: c.life })), manNow: () => { man.next = 1; }, ageMan: (secs) => { man.age = secs; },
        lives: () => lives, relighting, relightNow: () => { if (relightUntil) relightUntil = Date.now() - 1; },
        checkNow: () => { checkUntil = Math.min(checkUntil, performance.now() + 50); }, checkBackNow: () => { checkBack = 0; render(); },
        pivotPoint: (i) => { if (!W || !W.pivots || !W.pivots[i]) return null; const pv = W.pivots[i], v = W.v3.set(0, -0.08 - PH / 2, 0); pv.hinge.localToWorld(v); W.camera.updateMatrixWorld(); const q = v.clone().project(W.camera), r = el.stage.getBoundingClientRect(); return [Math.round(r.left + (q.x + 1) / 2 * r.width), Math.round(r.top + (1 - q.y) / 2 * r.height)]; },
        // the gesture: what the lifted candle shows now, a way to lift and lower it without the mouse, the ghost hand
        look: () => ({ d: look.d, by: look.by, pre: look.pre, lift: +look.L.toFixed(2), kind: look.d ? lookKind(look.d) : '', answer: +look.answer.toFixed(2), run: +look.run.toFixed(2), held: +look.held.toFixed(2), seen: gestureSeen(), ghost: !!(ghostEl && !ghostEl.hidden) }),
        lift: (d) => lookStart(d, 'hook', 1), lower: () => lookEnd(), kindOf: (d) => lookKind(d), showGhost: (d) => ghostShow(d),
        gfx: () => W,
        cine: () => !!(cine && cine.active), skipCine: () => { if (cine) cine.skip(); },
        // play one of the two films again (for screenshots of every shot): 'intro' or 'outro'
        film: (which) => { if (!cine) return false; view.film = which; cine.start(which === 'outro' ? closingShots() : openingShots(), () => { view.film = ''; filmPlace(null); }, { fade: true }); return true; },
        showReward: () => showReward(), rewardOpen: () => !!(reward && reward.isOpen()),
        world: () => {
          if (!W) return { gl: false };
          const r2 = (v) => +v.toFixed(2);
          return {
            gl: true, phase: view.phase, post: !!(W.fx && W.fx.post),
            hermes: W.hermes ? [r2(W.hermes.position.x), r2(W.hermes.position.z)] : null,
            twins: W.twins.filter((t) => t.root.visible).map((t) => t.d),
            lit: W.stands.filter((s) => s.k > 0.5).length, spot: r2(W.spot.intensity),
            raiders: W.raiders.filter((r) => r.visible).length, pope: !!(W.pope && W.pope.userData.on), popeIn: W.pope && W.pope.userData.on ? W.popeIn || 0 : 0, blink: !!view.blinkT, folded: !!foldShown,
            pivots: W.pivots ? W.pivots.map((pv) => +pv.hinge.rotation.x.toFixed(2)) : [], bright: W.brightGlow ? +W.brightGlow.material.opacity.toFixed(2) : 0,
            feather: W.feather.visible, speaker: W.speaker.visible
          };
        },
        screenOf: (x, y, z) => {
          if (!W) return null;
          W.camera.updateMatrixWorld();
          const v = new W.T.Vector3(x, y, z).project(W.camera), r = el.stage.getBoundingClientRect();
          return [Math.round(r.left + (v.x + 1) / 2 * r.width), Math.round(r.top + (1 - v.y) / 2 * r.height)];
        },
        bayWorld: (x, y) => worldOf([x, y]),
        frames: (n) => { for (let i = 0; i < (n || 1); i++) drawFrame(performance.now() + i * 33, 1 / 30); },
        // pin the clocks of the story beats (for screenshots): which beat, and how many seconds into it
        at: (beat, secs) => { const t = performance.now() - secs * 1000; if (beat === 'axis') view.axisT = t; else if (beat === 'pope') view.popeT = t; else if (beat === 'speaker') view.speakerT = t; else if (beat === 'win') view.winT = t; },
        settle: () => { view.axisT = 0; view.popeT = 0; view.speakerT = 0; view.snapNext = true; busyUntil = 0; queued = []; syncWorld(); if (W) W.cam.p = null; }
      };
    })();
