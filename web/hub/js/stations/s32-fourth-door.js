    // =========================================================================
    // THE FOURTH DOOR (Station 32 · Tower I, the return · node 52) · the door of the Vault of the Grand Eclipse, the Vault, and the end
    // At the foot of the gorge, under the first arch of the Southern Bridge (a bridge of stone: two tiers of arches, the middle
    // arch of the upper tier broken since 1971), by the dry riverbed, at night, in snow. The man in the mask came down first:
    // his lamp hangs on an iron hook beside a door of bronze with six rings and no keyhole. He has gone on.
    // I · The call. She knocks Aurelia's call on the bronze (three short, a pause, two long: a long knock is held until the
    //     bronze hums). A wrong rhythm fades and Aurelia hums it again. Right, a light runs round each of the six rings.
    // II · The name. The room's own gesture: she presses a ring and carries it round, 1:1, with weight; it clicks at every
    //     number from 1 to 26. No letters, no glyphs, and no ring says whether it is right. The founders' rule: it opens to
    //     a name. Hers, in the Order's numbers, which she has worked out herself in her Cipher Ledger. (Rule 9: no value of a
    //     letter is ever shown; the answer lives in one constant below and nowhere else.)
    // III · The Vault. A small warm room: cedar, lamplight, the founders' lamps. The Book of Seekers on its lectern (a door
    //     token of the Order opens its clasp, or Hermes lends his), and she signs its empty last line on the screen. A letter
    //     in a hand she knows, a sealed envelope that never opens, a new figure of stars on the ceiling with her name, one line
    //     from Aurelia, one from the Mirror Speaker (in the polished back of the Meridian Dial), Hermes's last transmission.
    // IV · "The Order thanks its Keeper." The end of the game, in the tone she played it in. Revisits open the Vault directly.
    // No relic is given here, no glyph. The tokens of the doors may be spent on the clasp.
    // =========================================================================
    (function initFourthDoor() {
      const modal = document.getElementById('modal-fourth-door');
      if (!modal) return;
      const sfx = window.sfx || null;
      const $ = (id) => document.getElementById(id);
      const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
      const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
      const cue = (kind, o) => { const a = window.EclipseAmbience; return !!(a && a.sfx && a.sfx(kind, o)); };
      const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      // a recorded effect of this chapter (tower-frame.js); false while it is not there, so the room's own cue follows it
      const towerSound = (name, o) => { try { return !!(window.TowerFrame && window.TowerFrame.sound && window.TowerFrame.sound(name, o)); } catch (e) { return false; } };
      const soundOn = () => !(window.EclipseAmbience && window.EclipseAmbience.state && window.EclipseAmbience.state().muted);
      const lowPower = () => (navigator.hardwareConcurrency || 4) <= 4;
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const ease = (u) => u * u * (3 - 2 * u);
      const smooth = (a, b, v) => { const u = clamp((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
      const mod = (n, m) => ((n % m) + m) % m;
      const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

      const NODE = 52;
      const PREV = 'order_alignment_completed';
      const KEYS = {
        done: 'order_fourth_door_completed', called: 'order_fourth_door_called', rings: 'order_fourth_door_rings', tries: 'order_fourth_door_tries',
        clasp: 'order_vault_clasp', sig: 'order_vault_signature', letter: 'order_vault_letter_seen', envelope: 'order_vault_envelope_seen',
        sky: 'order_vault_sky_seen', glass: 'order_vault_glass_seen', heard: 'order_vault_transmission', tone: 'order_vault_tone',
        opened: 'order_vault_opened', finished: 'order_game_finished_at', astro: 'order_vault_astrolabe'
      };
      // (15-12, clear instructions) the two rules are taught once, on a paused card, before they are tested
      const LESSON_CALL = 'order_fourth_door_lesson_call', LESSON_NAME = 'order_fourth_door_lesson_name';
      const NAME_LETTERS = ['S', 'I', 'L', 'V', 'I', 'A'], ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];   // her name, one letter per ring (the letters only: the numbers are hers to find)
      const HOWTO_KEY = 'order_fourth_door_howto', CINE_INTRO = 'order_fourth_door_cine_intro', CINE_OPEN = 'order_fourth_door_cine_open', GESTURE_KEY = 'order_fourth_door_gesture_seen';
      const PAGE_IMG = './assets/journal_pages/page_28b_fourth_door.webp', PAGE_FRONT_IMG = './assets/journal_pages/page_28a_burnt_chart.webp';
      // Carles's own letter, photographed. Until the photograph is in place (ready: false) the Vault shows the letter folded
      // and asks nothing of the server; with it, the photograph and, if text is set, a button to read it as text
      const LETTER = { img: './assets/vault/letter.jpg', ready: false, text: '' };
      // The door's six rings, in the Order's numbers (the only place they are written; never shown, never said)
      const NAME_RINGS = [13, 10, 1, 12, 10, 7];
      const N = 26, STEP = Math.PI * 2 / N;
      const START_RINGS = [5, 21, 17, 3, 24, 15];   // where the rings stand the first time (numbers on top: none of them true)
      const TOKENS = ['red_cord', 'servant_coin', 'statue_seal'];   // the tokens of the doors of the Order (A-55): any one opens the clasp
      const CALL = [[0, 0.5], [260, 0.5], [520, 0.5], [1180, 1.5], [1900, 1.9]];   // Aurelia's call (as tower-frame.js hums it)
      const LONG_MS = 320;                                         // a knock held this long is a long knock: the bronze hums
      const SEP_FIRST = new Date(2026, 8, 1);                      // the first day of the hunt

      const el = {
        close: $('btn-close-fourthdoor'), stage: $('fourthdoor3d-stage'), stage3d: $('fourthdoor3d-canvas'), status: $('fourthdoor3d-status'),
        subtitle: $('fourthdoor3d-subtitle'), fade: $('fourthdoor3d-fade'), call: $('fourthdoor-call'), callWho: $('fourthdoor-call-who'), callMarks: $('fourthdoor-call-marks'),
        plates: $('fourthdoor-plates'), dispatch: $('fourthdoor-dispatch-text'),
        callStep: $('fourthdoor-call-step'), pagePill: $('fourthdoor-page-pill'), pageBtn: $('btn-fourthdoor-page'), knocks: $('fourthdoor-knocks'),
        knock: $('btn-fourthdoor-knock'), humBtn: $('btn-fourthdoor-hum'), callFeedback: $('fourthdoor-call-feedback'),
        ringsStep: $('fourthdoor-rings-step'), picker: $('fourthdoor-picker'), down: $('btn-fourthdoor-down'), up: $('btn-fourthdoor-up'), tryBtn: $('btn-fourthdoor-try'), ringsFeedback: $('fourthdoor-rings-feedback'),
        bookStep: $('fourthdoor-book-step'), clasp: $('btn-fourthdoor-clasp'), sign: $('btn-fourthdoor-sign'), bookFeedback: $('fourthdoor-book-feedback'),
        keepStep: $('fourthdoor-keep-step'), voices: $('fourthdoor-voices'), letter: $('btn-fourthdoor-letter'), envelope: $('btn-fourthdoor-envelope'), sky: $('btn-fourthdoor-sky'), glass: $('btn-fourthdoor-glass'),
        transmission: $('btn-fourthdoor-transmission'), thanks: $('btn-fourthdoor-thanks'), keepFeedback: $('fourthdoor-keep-feedback'),
        victory: $('fourthdoor-victory'), victoryText: $('fourthdoor-victory-text'), mLetter: $('btn-fourthdoor-m-letter'), mEnvelope: $('btn-fourthdoor-m-envelope'), mSky: $('btn-fourthdoor-m-sky'), mGlass: $('btn-fourthdoor-m-glass'),
        mTransmission: $('btn-fourthdoor-m-transmission'), end: $('btn-fourthdoor-end'),
        howto: $('fourthdoor3d-howto'), help: $('btn-fourthdoor-howto'),
        ledgerBtn: $('btn-fourthdoor-ledger'), ledgerBtn2: $('btn-fourthdoor-ledger-panel'), ledger: $('fourthdoor-ledger'), ledgerGrid: $('fourthdoor-ledger-grid'), ledgerNote: $('fourthdoor-ledger-note')
      };
      const win = modal.querySelector('.chasm3d-window');
      const isDone = () => get(KEYS.done) === 'true';
      const isCalled = () => isDone() || get(KEYS.called) === 'true';
      const isSigned = () => !!get(KEYS.sig);
      const isFinished = () => !!get(KEYS.finished);
      const flag = (k) => get(k) === 'true';

      // ---- The voices of the Vault, in the tone of her journey (IB #13): the figure on the ceiling, Aurelia, the Mirror Speaker ----
      const TONES = {
        warm: {
          fig: 'The Hearth', legend: 'Drawn for a seeker who kept the fire lit for others.',
          stars: [[0, 0.02, 3], [0, 0.62, 1], [0.48, 0.38, 1], [0.6, -0.12, 1], [0.27, -0.56, 1], [-0.27, -0.56, 1], [-0.6, -0.12, 1], [-0.48, 0.38, 1]],
          lines: [[1, 2, 3, 4, 5, 6, 7, 1]],
          aurelia: 'You were kind to him when he could not be kind to himself. I know what that costs.',
          mirror: 'You brought a lamp into a house of reflections. It is still lit.'
        },
        protective: {
          fig: 'The Shield', legend: 'Drawn for a seeker who stood in front.',
          stars: [[0, 0.06, 3], [-0.52, 0.56, 1], [0.52, 0.56, 1], [0.58, 0.02, 1], [0, -0.74, 2], [-0.58, 0.02, 1], [0, 0.68, 1]],
          lines: [[1, 6, 2, 3, 4, 5, 1]],
          aurelia: 'You held on to him. Someone once could not. Thank you for holding on.',
          mirror: 'You guarded what you love. The glass guards you now.'
        },
        tactical: {
          fig: 'The Arrow', legend: 'Drawn for a seeker who always knew the next step.',
          stars: [[0, 0.74, 3], [-0.32, 0.38, 1], [0.32, 0.38, 1], [0, -0.08, 1], [0, -0.74, 2]],
          lines: [[1, 0, 2], [0, 3, 4]],
          aurelia: 'You chose for him when he could not choose. He will never thank you properly. I will.',
          mirror: 'You moved like one who had read the last page first. You had.'
        },
        analytic: {
          fig: 'The Scale', legend: 'Drawn for a seeker who weighed every light.',
          stars: [[0, 0.56, 3], [-0.7, 0.36, 1], [0.7, 0.36, 1], [-0.7, -0.2, 2], [0.7, -0.2, 2], [0, -0.08, 1], [0, -0.72, 1]],
          lines: [[1, 0, 2], [1, 3], [2, 4], [0, 5, 6]],
          aurelia: 'You did his sums in the cold, as I used to. Now you know why I loved the work.',
          mirror: 'You saw what was not equal. That is the whole of seeing.'
        }
      };
      // the figure is fixed the first time it is drawn, so that it is the same at every visit
      function tone() {
        const kept = get(KEYS.tone);
        if (kept && TONES[kept]) return kept;
        let t = 'warm';
        try { t = (window.EclipseJourney && window.EclipseJourney.profile().tone) || (typeof window.hermesDominantTone === 'function' && window.hermesDominantTone()) || 'warm'; } catch (e) { t = 'warm'; }
        return TONES[t] ? t : 'warm';
      }
      const AURELIA_LAST = 'Three answers. Open it together; the rest he will tell you himself.';

      // ---- Her journey, in figures (journey-profile.js), for Hermes's last transmission ----
      function journey() {
        let p = {};
        try { p = window.EclipseJourney ? window.EclipseJourney.profile() || {} : {}; } catch (e) { p = {}; }
        const day = (d) => { const x = new Date(d); return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); };
        const days = Math.max(1, Math.round((day(Date.now()) - day(SEP_FIRST)) / 864e5) + 1);
        const tower = ['order_cold_dome_completed', 'order_burnt_chart_completed', 'order_alignment_completed', KEYS.done].filter(flag).length;
        const rooms = (p.rooms || 0) + tower;
        let name = p.name || 'Hermes';
        if (/^The /.test(name)) name = 'the ' + name.slice(4);
        let item = p.item ? String(p.item).replace(/^\s*\d{3,4}\s+/, '').trim() : '';
        if (item) item = item.charAt(0).toLowerCase() + item.slice(1);
        const HOURS = { 'first light': 'at first light', 'full sun': 'under the full sun', lamplight: 'as the lamps were lit', candlelight: 'by candlelight' };
        return { days, rooms, notes: p.notes || 0, name, item, hour: HOURS[p.hour] || '' };
      }
      function farewell(t) {
        const j = journey(), it = j.item, hr = j.hour;
        const notes = j.notes === 0 ? 'not one note of mine needed' : j.notes === 1 ? 'a single note of mine' : j.notes + ' of my notes';
        if (t === 'protective') return 'Silvia. For ' + j.days + ' days you stood between me and every rotten stair. You called me ' + j.name + ', and then you guarded the name. I owe you ' + j.rooms + ' rooms and one old man still standing.'
          + (it ? ' The ' + it + ' stays in my coat, beside the five seals.' : '') + (hr ? ' You kept your watch ' + hr + ' more often than at any other hour, and I slept better for it.' : '');
        if (t === 'tactical') return 'Silvia. ' + j.rooms + ' rooms, ' + j.days + ' days, and not one plan of yours that did not bend the way you meant it to. You called me ' + j.name + ', and I wore it like a rank.'
          + (hr ? ' You struck ' + hr + ', mostly. I noted it.' : '') + ' Last report: the road is finished.' + (it ? ' Keep the ' + it + '; you will want it for the next one.' : ' Keep your compass; you will want it for the next one.');
        if (t === 'analytic') return 'Silvia. You read the desert like a ledger: ' + j.rooms + ' rooms, ' + notes + ', every figure checked twice. You called me ' + j.name + ', and you were exact about it.'
          + (hr ? ' Your best hours were ' + hr + '; the notebook says so.' : '') + (it ? ' The ' + it + ' is entered on its last page, beside your name.' : '') + ' The last line of my notebook is yours: the sum came out right.';
        return 'Silvia. ' + j.days + ' days on this wire, and you never let it go quiet for long. You called me ' + j.name + ', and I had not been anyone’s anything for fifty-five years.'
          + (it ? ' I am keeping the ' + it + '. Not for the road. For the morning you chose it.' : '') + (hr ? ' You came to me mostly ' + hr + ', and I learned to keep the lamp lit for that hour.' : '');
      }

      // ---- Hints: the call, then the name (group peaks). They never say a number ----
      // (11-12, clear game) short enough to read at a glance on the Wire; the same three steps: a nudge, the method, nearly the answer
      const CALL_HINT_TEXTS = [
          'Listen to Aurelia’s call, then knock the same rhythm on the door.',
          'Three short knocks, a pause, then two long. Hold a long one until it hums.',
          'Tap, tap, tap. Wait a breath. Then press and hold, twice, until the bronze hums.'
        ], NAME_HINT_TEXTS = [
          'The name is yours: S, I, L, V, I, A. One letter for each ring, from left to right.',
          'Each ring takes the number your Cipher Ledger gives its letter. Press 🔑 Your Ledger to see them.',
          'Ring I is S, II is I, III is L, IV is V, V is I, VI is A. Set each to its Ledger number, then press ◐.'
        ];
      const callHints = window.EclipseHints ? window.EclipseHints.define({
        id: 's32-call', station: 'The Fourth Door', title: 'the call on the bronze', group: 'peaks',
        anchor: el.callFeedback, solved: isCalled, active: () => view.phase === 'call',
        texts: CALL_HINT_TEXTS
      }) : { fail() {}, level: () => 0, refresh() {} };
      const nameHints = window.EclipseHints ? window.EclipseHints.define({
        id: 's32-name', station: 'The Fourth Door', title: 'the six rings', group: 'peaks',
        anchor: el.ringsFeedback, solved: isDone, active: () => isCalled() && !isDone(),
        texts: NAME_HINT_TEXTS
      }) : { fail() {}, level: () => 0, refresh() {} };

      // ---- State of the room ----
      const view = {
        phase: 'call', openT: 0, endTimers: [], film: '', shot: -1, shotT: 0, scene: 'out', camKey: 'door', snapNext: true,
        doorK: 0, lampsK: 0, wakeT: 0, awake: 0, shiver: 0, bookK: 0, skyK: 0, skyT: 0, humT: 0, humOn: false,
        ghostT: -1, ghostRuns: 0, ghostOn: false, hover: null, wheelAcc: 0, lastClick: 0
      };
      let rings = [];                       // { pos: settled notch, target, vis, vel, held, lastNotch, wake }
      let selected = 0;
      function loadRings() {
        let saved = null;
        try { saved = JSON.parse(get(KEYS.rings) || 'null'); } catch (e) { saved = null; }
        const start = Array.isArray(saved) && saved.length === 6 ? saved.map((v) => mod(parseInt(v, 10) || 0, N)) : START_RINGS.map((v) => v - 1);
        if (isDone()) for (let i = 0; i < 6; i++) start[i] = NAME_RINGS[i] - 1;
        rings = start.map((p) => ({ pos: p, target: p * STEP, raw: p * STEP, vis: p * STEP, vel: 0, held: false, lastNotch: p, wake: 0 }));
      }
      const ringValue = (r) => mod(Math.round(r.vis / STEP), N) + 1;
      const allTrue = () => rings.length === 6 && rings.every((r, i) => mod(r.pos, N) === NAME_RINGS[i] - 1);
      function saveRings() { set(KEYS.rings, JSON.stringify(rings.map((r) => mod(r.pos, N)))); }

      // ---- Sound: knocks, the hum, the clicks of the rings; everything heard is also seen ----
      let audio = null;
      function tone1(hz, vol, len, delay, type) {
        if (!soundOn() || modal.style.display === 'none') return;
        try {
          if (!audio) { const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return; const ctx = new Ctx(), master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination); audio = { ctx, master }; }
          const { ctx, master } = audio;
          if (ctx.state !== 'running') Promise.resolve(ctx.resume()).catch(() => {});
          const t = ctx.currentTime + 0.01 + (delay || 0), out = ctx.createGain();
          out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.01); out.gain.exponentialRampToValueAtTime(0.0001, t + (len || 1.2));
          out.connect(master);
          [[1, 1], [2.76, 0.32], [5.4, 0.1]].forEach(([m, g]) => { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = type || 'sine'; o.frequency.value = hz * m; og.gain.value = g; o.connect(og); og.connect(out); o.start(t); o.stop(t + (len || 1.2) + 0.05); });
        } catch (e) {}
      }
      function knockSound(long) {
        if (towerSound('knock_bronze', { volume: long ? 0.7 : 0.55, rate: long ? 0.85 : 1 })) return;
        if (!cue('thud')) tone1(110, 0.25, 0.3);
        tone1(long ? 147 : 196, 0.08, long ? 0.5 : 0.35);
      }
      function humSound() { if (!towerSound('ring_true', { volume: 0.35, rate: 0.6 })) tone1(98, 0.12, 1.6); }
      function ringClick(i) {
        const now = performance.now();
        if (now - view.lastClick < 28) return;
        view.lastClick = now;
        if (!towerSound('dial_click', { volume: 0.32, rate: 0.94 + i * 0.03 })) { if (!cue('brassTurn', { i })) tone1(2200 - i * 90, 0.03, 0.08); }
      }
      // Aurelia hums her call (the frame's own call when it is there, the same bells otherwise) and the strip shows it
      function hum(silent) {
        if (view.phase !== 'call' || modal.style.display === 'none') return;
        if (!silent && soundOn()) {
          let ok = false;
          try { ok = !!(window.TowerFrame && window.TowerFrame.call && window.TowerFrame.call(0.045)); } catch (e) { ok = false; }
          if (!ok) CALL.forEach((n) => setTimeout(() => { if (!cue('bell', { f: 1760, v: 0.045, len: n[1] })) tone1(1760, 0.04, n[1]); }, n[0]));
        }
        view.humT = performance.now(); view.humOn = true;
        clearKnocks(true);
        if (el.call) { el.call.hidden = false; el.call.classList.add('is-hum'); el.call.classList.remove('is-fade', 'is-right', 'is-guide'); }
        if (el.callWho) el.callWho.textContent = 'Aurelia hums';
        if (el.callMarks) {
          el.callMarks.innerHTML = '';
          CALL.forEach((n, k) => { const s = document.createElement('i'); s.className = k > 2 ? 'is-long' : ''; el.callMarks.appendChild(s); later(n[0] + 30, () => s.classList.add('is-on')); });
        }
        const humAt = view.humT;   // (15-12) a hum's own end: an older hum's timer must not cut a newer one short
        later(3100, () => { if (view.humOn && view.humT === humAt && !knock.down && !knock.list.length) { view.humOn = false; if (el.call) el.call.classList.remove('is-hum'); idleStrip(); } });
      }
      // (15-12) between hums and knocks the strip keeps her call on screen, dim: the reminder stays while the rule applies
      function idleStrip() {
        if (view.phase !== 'call' || isCalled() || view.humOn || knock.down || knock.list.length || !el.call) return;
        el.call.hidden = false; el.call.classList.remove('is-hum', 'is-fade', 'is-right'); el.call.classList.add('is-guide');
        if (el.callWho) el.callWho.textContent = 'Her call: tap ×3 · wait · hold ×2';
        if (el.callMarks) el.callMarks.innerHTML = CALL.map((n, k) => '<i class="' + (k > 2 ? 'is-long ' : '') + 'is-on"></i>').join('');
      }

      // ---- I · The call ----
      const knock = { down: 0, src: '', list: [], timer: 0, hold: 0, long: false, spent: 0 };
      // (12-12) one wrong attempt is one failure: after a wrong call the knocks that keep coming without a pause (under
      // SPENT_MS apart) still sound on the bronze but belong to the attempt that failed; a pause, and the next knock starts anew
      const SPENT_MS = 900;
      function marksHtml(list, live) {
        return list.map((k) => '<i class="' + (k.long ? 'is-long ' : '') + 'is-on"></i>').join('') + (live ? '<i class="is-live' + (knock.long ? ' is-long' : '') + ' is-on"></i>' : '');
      }
      function drawKnocks() {
        const live = !!knock.down, html = marksHtml(knock.list, live);
        if (el.knocks) {
          el.knocks.innerHTML = html;
          const n = knock.list.length;
          el.knocks.setAttribute('aria-label', n ? n + (n === 1 ? ' knock: ' : ' knocks: ') + knock.list.map((k) => (k.long ? 'long' : 'short')).join(', ') : 'No knock yet');
        }
        if (el.callMarks && !view.humOn) el.callMarks.innerHTML = html;
        if (el.call && (live || knock.list.length) && view.phase === 'call') { el.call.hidden = false; el.call.classList.remove('is-hum', 'is-guide'); if (el.callWho) el.callWho.textContent = 'Your knocks'; }
      }
      function clearKnocks(keepStrip) {
        clearTimeout(knock.timer); clearTimeout(knock.hold);
        knock.list = []; knock.down = 0; knock.long = false;
        if (el.knocks) { el.knocks.innerHTML = ''; el.knocks.setAttribute('aria-label', 'No knock yet'); }
        if (!keepStrip && el.callMarks && !view.humOn) el.callMarks.innerHTML = '';
      }
      function knockDown(src) {
        if (view.phase !== 'call' || busy() || knock.down || modal.style.display === 'none') return;
        if (knock.spent) {
          const now = performance.now();
          if (now - knock.spent < SPENT_MS) { knock.spent = now; view.knockT = now; knockSound(false); return; }
          knock.spent = 0;
        }
        clearTimeout(knock.timer);
        if (view.humOn) { view.humOn = false; if (el.call) el.call.classList.remove('is-hum'); if (el.callMarks) el.callMarks.innerHTML = ''; }
        if (el.call) el.call.classList.remove('is-fade', 'is-right');
        knock.down = performance.now(); knock.src = src; knock.long = false;
        knockSound(false);
        view.knockT = performance.now(); view.knockHeld = true;
        knock.hold = setTimeout(() => { if (knock.down) { knock.long = true; humSound(); drawKnocks(); } }, LONG_MS);
        drawKnocks();
      }
      // does the rhythm so far fit the call? 'yes' (whole), 'more' (so far so good), 'no'
      function judge(list) {
        const n = list.length, gap = (i) => list[i + 1].t0 - list[i].t1;
        const SHAPE = [0, 0, 0, 1, 1];
        let held = n <= 5, slow = n <= 5;
        for (let i = 0; i < n && i < 5; i++) {
          if (!!list[i].long !== !!SHAPE[i]) held = false;
          if (list[i].long) slow = false;
          if (i >= 1) {
            const g = gap(i - 1);
            if (i <= 2 && g > 950) { held = false; slow = false; }
            if (i === 3) { if (g < 200) held = false; if (g < 420) slow = false; }
            if (i === 4) { if (g > 1400) held = false; if (g < 420) slow = false; }
          }
        }
        if (n === 5 && (held || slow)) return 'yes';
        if (n >= 5 || !(held || slow)) return n >= 2 || list[0].long ? 'no' : 'more';
        return 'more';
      }
      function knockUp() {
        if (!knock.down) return;
        const now = performance.now(), dur = now - knock.down;
        clearTimeout(knock.hold);
        knock.list.push({ t0: knock.down, t1: now, long: dur >= LONG_MS });
        knock.down = 0; knock.long = false; view.knockHeld = false;
        drawKnocks();
        const res = judge(knock.list);
        if (res === 'yes') answered();
        else if (res === 'no') wrongCall();
        else knock.timer = setTimeout(() => { if (knock.list.length >= 2) wrongCall(); else clearKnocks(); }, 1800);
      }
      let wrongCalls = 0;
      const WRONG_CALL_TALK = {
        1: { who: 'Aurelia', text: 'Listen to my call once more, then answer it.' },
        4: { who: 'Hermes', text: 'Slowly, Silvia. Watch her marks: dots are taps, dashes are held.' }
      };
      // (15-12) a wrong call says what was wrong in her knocks, and what the call wants instead (never only "not quite")
      function whatWentWrong(list) {
        const n = list.length;
        if (!n) return 'No knock reached the door.';
        if (list[0].long) return 'Your first knock was long. The call starts with three short taps.';
        let s = 0; while (s < n && !list[s].long) s++;
        if (s > 3) return 'Too many short knocks. Three short taps only, then a pause, then two long.';
        for (let i = 1; i < Math.min(s, 3); i++) if (list[i].t0 - list[i - 1].t1 > 950) return 'The three short taps must come close together, without a pause between them.';
        if (s < 3) return 'Only ' + (s === 1 ? 'one short tap' : 'two short taps') + (n > s ? ' before the long ones' : '') + '. The call needs three short taps first.';
        if (n === 3) return 'Three short taps, good. Then wait a breath and hold the door twice, until it hums.';
        if (list[3].t0 - list[2].t1 < 200) return 'Wait a breath after the three taps, before the two long knocks.';
        if (n === 4) return 'One long knock is not enough. The call ends with two long knocks.';
        if (!list[4].long) return 'The last knock was short. Hold it until the bronze hums: the call ends with two long knocks.';
        if (n > 5) return 'Too many knocks. The call is five: three short, a pause, two long.';
        return 'Keep the two long knocks close together.';
      }
      function wrongCall() {
        clearTimeout(knock.timer);
        knock.spent = performance.now();
        wrongCalls++;
        callHints.fail();
        if (el.call) el.call.classList.add('is-fade');
        callFeedback(whatWentWrong(knock.list) + ' Listen: Aurelia hums it again.', '');
        if (WRONG_CALL_TALK[wrongCalls]) talk(WRONG_CALL_TALK[wrongCalls]);
        later(700, () => { clearKnocks(); if (el.call) el.call.classList.remove('is-fade'); });
        later(1300, () => hum());
      }
      function answered() {
        clearTimeout(knock.timer);
        set(KEYS.called, 'true');
        if (el.call) { el.call.classList.remove('is-guide'); el.call.classList.add('is-right'); if (el.callWho) el.callWho.textContent = 'It heard you'; }
        if (!towerSound('ring_true', { volume: 0.6 })) { if (!cue('reveal')) tone1(523, 0.12, 1.6); }
        callFeedback('It heard you! The six rings wake.', 'ok');
        view.wakeT = performance.now();
        if (W && W.fx && W.fx.post && W.fx.post.pulse) { try { W.fx.post.pulse(0.2, 1.0); } catch (e) {} }
        subtitle('It heard her. The six rings wake, one after the other.', 4);
        say('It heard you, Silvia. Six rings, one to twenty-six each, and not a letter on them. The founders wrote that it does not open to a word, a number or a star. It opens to a name.');
        talk({ who: 'Aurelia', text: 'Six blank rings under my palm. It does not want a riddle. It wants a name.' }, 's32-call');
        later(reduced() ? 600 : 2600, () => {
          view.phase = 'rings'; view.camKey = 'rings'; clearKnocks(); callFeedback('', '');
          if (el.call) el.call.hidden = true;
          render();
          if (el.stage) el.stage.focus({ preventScroll: true });
          if (get(LESSON_NAME) !== 'seen') showNameLesson(() => { view.ringsT = performance.now(); });
        });
        render();
      }
      function callFeedback(t, k) { if (el.callFeedback) { el.callFeedback.textContent = t; el.callFeedback.classList.toggle('is-ok', k === 'ok'); } }
      function ringsFeedback(t, k) { if (el.ringsFeedback) { el.ringsFeedback.textContent = t; el.ringsFeedback.classList.toggle('is-ok', k === 'ok'); } }
      function bookFeedback(t, k) { if (el.bookFeedback) { el.bookFeedback.textContent = t; el.bookFeedback.classList.toggle('is-ok', k === 'ok'); } }
      function keepFeedback(t, k) { if (el.keepFeedback) { el.keepFeedback.textContent = t; el.keepFeedback.classList.toggle('is-ok', k === 'ok'); } }

      // ---- II · The six rings ----
      function turn(i, notches) {
        const r = rings[i];
        if (!r || view.phase !== 'rings' || busy()) return;
        const base = Math.round(r.target / STEP);
        r.target = r.raw = (base + notches) * STEP; r.vel = 0;
        if (reduced()) r.vis = r.target;
        r.pos = base + notches;
        saveRings();
        settleCheck(true);
      }
      function select(i) {
        selected = clamp(i, 0, 5);
        if (el.picker) el.picker.querySelectorAll('.fourthdoor-pick').forEach((b, k) => b.setAttribute('aria-pressed', k === selected ? 'true' : 'false'));
      }
      let openTimer = 0;
      // all six true and at rest: the door opens by itself, a breath later
      function settleCheck(quiet) {
        clearTimeout(openTimer);
        if (view.phase !== 'rings' || !allTrue()) return;
        openTimer = setTimeout(() => { if (view.phase === 'rings' && allTrue() && !rings.some((r) => r.held || Math.abs(r.vel) > 0.01)) openDoor(); }, quiet ? 700 : 500);
      }
      // (15-12) what a shut door says: her rings against her own Cipher Ledger (her numbers, never the door's). It never says
      // which ring is right; it says which ring differs from what she wrote, or which letter she has not worked out yet
      function ledgerGaps() {
        const off = [], missing = [];
        NAME_LETTERS.forEach((ch, i) => {
          const v = ledgerValue(ch);
          if (v == null) { if (missing.indexOf(ch) < 0) missing.push(ch); }
          else if (rings[i] && mod(rings[i].pos, N) + 1 !== v) off.push(i);
        });
        return { off, missing };
      }
      const andList = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0] || '');
      function shutLine() {
        const g = ledgerGaps();
        if (g.off.length) {
          const rs = g.off.slice(0, 3), ls = rs.map((i) => NAME_LETTERS[i]).filter((c, k, a) => a.indexOf(c) === k);
          return 'Still shut. ' + (rs.length > 1 ? 'Rings ' : 'Ring ') + andList(rs.map((i) => ROMAN[i] + ' (' + NAME_LETTERS[i] + ')')) + (rs.length > 1 ? ' do' : ' does')
            + ' not show your Ledger’s number for ' + andList(ls) + '. Press 🔑 Your Ledger and check.';
        }
        if (g.missing.length) return 'Still shut. Your Cipher Ledger has no number yet for ' + andList(g.missing) + '. Work ' + (g.missing.length > 1 ? 'them' : 'it') + ' out from its equations first.';
        return 'Still shut, though every ring matches your Ledger. One of S, I, L, V, A is wrong in your Ledger: check its equations again.';
      }
      function tries() { return parseInt(get(KEYS.tries) || '0', 10) || 0; }
      function tryDoor() {
        if (view.phase !== 'rings' || busy()) return;
        if (allTrue()) { openDoor(); return; }
        const n = tries() + 1;
        set(KEYS.tries, String(n));
        nameHints.fail();
        view.shiver = 1;
        if (!towerSound('ring_nudged', { volume: 0.5 })) { cue('thud'); tone1(82, 0.12, 0.6); }
        ringsFeedback(shutLine(), '');
        if (n === 3) say('Aurelia says the name is yours, Silvia. Six letters, six rings. Your Cipher Ledger has the numbers.');
        subtitle('The door shivers, and stays shut.', 2.6);
      }

      // ---- The door opens (III) ----
      function openDoor() {
        if (view.phase !== 'rings') return;
        clearTimeout(openTimer);
        view.phase = 'opening';
        closeLedger(false);
        set(KEYS.done, 'true'); set(KEYS.opened, 'true');
        rings.forEach((r) => { r.held = false; r.vel = 0; r.vis = r.target; });
        view.grab = null;
        if (typeof window.updatePathTabsUI === 'function') { try { window.updatePathTabsUI(); } catch (e) {} }
        if (!towerSound('door_opens', { volume: 0.7 })) { cue('altarOpen'); later(500, () => cue('groan', { dur: 2.2 })); }
        ringsFeedback('Something heavy draws back. The door swings in!', 'ok');
        talk({ who: 'Hermes', text: 'It knew you, Silvia! I am going in first, with the lamp.' }, 's32-open');
        say('Silvia. It knew you. Something heavy has drawn back inside the rock, and there is light behind the door. Warm light. I am going in first, with the lamp. Aurelia is right behind me.');
        render();
        const film = W && cine && !reduced() && get(CINE_OPEN) !== 'seen';
        if (film) {
          set(CINE_OPEN, 'seen');
          view.film = 'door'; view.filmT = 0;
          cine.start(doorShots(), enterVault, { fade: false });
        } else {
          view.doorK = 1;
          if (el.fade) el.fade.classList.add('is-on');
          later(reduced() ? 250 : 900, () => { enterVault(); if (el.fade) el.fade.classList.remove('is-on'); });
        }
      }
      function enterVault() {
        view.film = ''; view.phase = 'vault'; view.scene = 'in'; view.camKey = 'room'; view.snapNext = true; view.lampsK = 3; view.doorK = 1;
        mood();
        ringsFeedback('', '');
        if (!isSigned()) say('It is warm in here, Silvia. Warm, after all that snow. Cedar: the whole room smells of it. The founders’ lamps still had oil; Aurelia has lit all three. There is a book on the lectern, shut with a brass clasp.');
        render();
        if (el.stage && modal.style.display !== 'none') el.stage.focus({ preventScroll: true });
      }

      // ---- The Book of Seekers ----
      function openClasp() {
        if (view.phase !== 'vault' || get(KEYS.clasp)) return;
        const R = window.RelicUse, owned = R && R.has ? TOKENS.filter((id) => R.has(id) && !(R.isSpent && R.isSpent(id))) : [];
        if (R && R.ask && owned.length) {
          R.ask({
            who: 'Aurelia asks', ask: 'The clasp has no keyhole, only a small hollow in the brass. The doors of the Order were opened with tokens. Have you kept one?',
            want: TOKENS, cancel: 'Borrow Hermes’s',
            wrong: { astrolabe: 'Keep the Astrolabe for the ceiling, Silvia. Once your name is in the book.', meridian_dial: 'The Dial has its own place in this room. Not the clasp.', feather_twin: 'The feather is for afterwards, Silvia. For the last line.' },
            onRight: (id) => clasp(id),
            onCancel: () => clasp('hermes')
          });
          return;
        }
        clasp('hermes');
      }
      const TOKEN_LINES = {
        red_cord: ['The red cord goes into the hollow, and the clasp lets go of it with a sigh, as if it had been holding its breath.', 'A cord of twelve knots, laid in the clasp of the Book of Seekers in the Vault of the Grand Eclipse.'],
        servant_coin: ['The Servant’s coin fits the hollow exactly. Hermes: “Never spent, only lent. He would like that it ends here.”', 'The Servant’s coin, laid in the clasp of the Book of Seekers. Never spent, only lent.'],
        statue_seal: ['The keepers’ seal drops into the hollow, and the clasp opens. Aurelia: “Doors in the Order remember their keys.”', 'The seal of the keepers, laid in the clasp of the Book of Seekers. Doors in the Order remember their keys.'],
        hermes: ['Hermes takes the small brass ◐ he has carried since 1970 and lays it in the hollow. The clasp opens. “Keep it there,” he says. “It was always meant for this.”', '']
      };
      function clasp(id) {
        if (get(KEYS.clasp)) return;
        set(KEYS.clasp, id);
        const line = (TOKEN_LINES[id] || TOKEN_LINES.hermes)[0];
        const done = () => {
          if (!towerSound('case_open', { volume: 0.5 })) { cue('crack', { v: 0.12 }); cue('paper'); }
          view.camKey = 'book'; view.bookT = performance.now();
          bookFeedback(line, 'ok');
          say('Three lines, Silvia, in brown ink gone gold. Mine. Hers. And the last one, empty, with a small ◐ at the start of it. It has been waiting fifty-five years. Sign it.');
          render();
        };
        if (id !== 'hermes' && window.RelicUse && window.RelicUse.spend) {
          try { window.RelicUse.spend(id, { tag: 'KEPT BY THE BOOK', origin: 'Tower I · the Vault of the Grand Eclipse', lore: TOKEN_LINES[id][1] }, done); } catch (e) { done(); }
        } else done();
      }
      // ---- Signing: on the screen, with the twin feather if she has it, with Hermes's pen if not ----
      let pad = null;
      function hasFeather() { const R = window.RelicUse; try { return !!(R && R.has && R.has('feather_twin')); } catch (e) { return false; } }
      function openPad() {
        if (pad || view.phase !== 'vault' || !get(KEYS.clasp)) return;
        view.camKey = 'book';
        const feather = hasFeather();
        const box = document.createElement('div');
        box.className = 'fourthdoor-pad'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Sign the last line of the Book of Seekers');
        box.innerHTML = '<div class="fdp-card"><div class="fdp-head"><span>' + (feather ? '✒ The twin feather' : '✒ Hermes’s pen') + '</span><button type="button" class="fdp-x" aria-label="Not yet">✕</button></div>'
          + '<p class="fdp-say">' + (feather ? 'Aurelia dips the twin feather in the ink and gives it to you. “Your hand, not mine.”' : 'Hermes holds out his old pen. “Your hand, not mine.”') + '</p>'
          + '<div class="fdp-line"><span class="fdp-mark" aria-hidden="true">◐</span><canvas class="fdp-canvas" width="720" height="192" aria-label="Write your name here with your finger or the mouse"></canvas></div>'
          + '<div class="fdp-row"><button type="button" class="chasm3d-btn fdp-clear">Start again</button><button type="button" class="chasm3d-btn fdp-type">Write it for me</button><button type="button" class="chasm3d-btn is-way fdp-ok" disabled>Sign</button></div></div>';
        (win || modal).appendChild(box);
        pad = box;
        const cv = box.querySelector('canvas'), g = cv.getContext('2d'), ok = box.querySelector('.fdp-ok');
        const ink = feather ? '#3a2408' : '#16120e';
        let drawn = false, last = null, typed = false;
        const at = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * cv.width, (e.clientY - r.top) / r.height * cv.height]; };
        g.lineCap = 'round'; g.lineJoin = 'round';
        cv.addEventListener('pointerdown', (e) => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (err) {} last = at(e); if (typed) { g.clearRect(0, 0, cv.width, cv.height); typed = false; } g.fillStyle = ink; g.beginPath(); g.arc(last[0], last[1], 2.6, 0, Math.PI * 2); g.fill(); });
        cv.addEventListener('pointermove', (e) => {
          if (!last) return;
          const p = at(e), d = Math.hypot(p[0] - last[0], p[1] - last[1]);
          g.strokeStyle = ink; g.lineWidth = clamp(6.2 - d * 0.12, 2.6, 6.2);
          g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(p[0], p[1]); g.stroke();
          last = p; if (d > 0.5 && !drawn) { drawn = true; ok.disabled = false; }
          if (!view.penT || performance.now() - view.penT > 140) { view.penT = performance.now(); if (!cue('chalkScratch', { v: 0.02 })) {} }
        });
        const up = () => { last = null; };
        cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
        box.querySelector('.fdp-clear').addEventListener('click', () => { g.clearRect(0, 0, cv.width, cv.height); drawn = false; typed = false; ok.disabled = true; });
        box.querySelector('.fdp-type').addEventListener('click', () => {
          g.clearRect(0, 0, cv.width, cv.height);
          g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 112px "EB Garamond", Georgia, serif';
          g.fillText('Silvia', cv.width / 2, cv.height / 2 + 6);
          drawn = true; typed = true; ok.disabled = false; ok.focus();
        });
        box.querySelector('.fdp-x').addEventListener('click', closePad);
        ok.addEventListener('click', () => { if (drawn) signWith(cv); });
        setTimeout(() => { const b = box.querySelector('.fdp-type'); if (b && pad === box) b.focus({ preventScroll: true }); }, 60);
      }
      function closePad() { if (!pad) return; pad.remove(); pad = null; if (el.stage) el.stage.focus({ preventScroll: true }); }
      // the signature, kept small: trimmed to the ink, scaled down until it fits a few kilobytes
      function signWith(cv) {
        let x0 = cv.width, y0 = cv.height, x1 = 0, y1 = 0;
        try {
          const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
          for (let y = 0; y < cv.height; y += 2) for (let x = 0; x < cv.width; x += 2) if (d[(y * cv.width + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
        } catch (e) { x0 = 0; y0 = 0; x1 = cv.width; y1 = cv.height; }
        if (x1 <= x0) { x0 = 0; y0 = 0; x1 = cv.width; y1 = cv.height; }
        x0 = Math.max(0, x0 - 8); y0 = Math.max(0, y0 - 8); x1 = Math.min(cv.width, x1 + 8); y1 = Math.min(cv.height, y1 + 8);
        let url = '';
        for (const H of [96, 80, 64, 48]) {
          const w = Math.max(24, Math.round((x1 - x0) / (y1 - y0) * H)), c = document.createElement('canvas');
          c.width = Math.min(w, H * 6); c.height = H;
          const g = c.getContext('2d'); g.drawImage(cv, x0, y0, x1 - x0, y1 - y0, 0, 0, c.width, c.height);
          url = c.toDataURL('image/png');
          if (url.length < 20000) break;
        }
        if (url.length >= 20000) url = '';
        set(KEYS.sig, url || 'signed');
        closePad();
        signed();
      }
      function signed() {
        if (W) W.drawBook();
        if (!towerSound('lines_meet', { volume: 0.5 })) { cue('shimmer', { deg: 14 }); }
        bookFeedback('Your name is the last line of the Book of Seekers.', 'ok');
        set(KEYS.tone, tone());
        view.skyT = performance.now(); view.skyK = reduced() ? 1 : 0;
        // the ceiling is held a good while (the stars join over four seconds, then stay) before its card covers it; the line is read in full
        const SKY_SAY = 'Over the lectern, in the lapis of the ceiling, the stars begin to join.', skyRead = (P.readTime ? P.readTime(SKY_SAY) : 5.6) + 0.5;
        later(reduced() ? 200 : 1400, () => { view.camKey = 'sky'; subtitle(SKY_SAY, skyRead); });
        later(reduced() ? 200 + skyRead * 1000 : 1400 + 9000, () => { showSky(true); });
        say('Aurelia says the ink will be dry by morning, and that it has never looked so well on the page. Look up, Silvia. The ceiling.');
        render();
      }

      // ---- What the Vault keeps: the sky, the glass, the letter, the envelope; the last transmission; the thanks ----
      function voice(who, text, cls) {
        if (!el.voices) return;
        if (Array.prototype.some.call(el.voices.children, (p) => p.dataset.who === who)) return;
        const p = document.createElement('p');
        p.className = 'fourthdoor-voice ' + (cls || ''); p.dataset.who = who;
        p.innerHTML = '<b>' + esc(who) + '</b> ' + (cls === 'is-mirror' ? '<span class="fd-mirror-text" aria-label="' + esc(text) + '">' + esc(text) + '</span>' : '“' + esc(text) + '”');
        el.voices.appendChild(p);
      }
      function fillVoices() {
        if (!el.voices) return;
        el.voices.innerHTML = '';
        const T = TONES[tone()];
        if (flag(KEYS.sky)) voice('Aurelia', T.aurelia);
        if (flag(KEYS.glass)) voice('The Mirror Speaker', T.mirror, 'is-mirror');
        if (flag(KEYS.envelope)) voice('Aurelia ', AURELIA_LAST);
      }
      let card = null;
      function closeCard() {
        if (!card) return;
        const back = card.__back, after = card.__onClose; card.remove(); card = null;
        if (view.phase === 'vault' && !pad) view.camKey = 'room';
        const b = back && document.contains(back) && back.offsetParent ? back : el.stage; if (b && b.focus) b.focus({ preventScroll: true });
        if (after) after();
      }
      function showCard(kind, html, label) {
        closeCard();
        const c = document.createElement('div');
        c.className = 'fourthdoor-card is-' + kind; c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', label);
        c.innerHTML = '<div class="fdc-card"><button type="button" class="fdc-x" aria-label="Close">✕</button>' + html + '</div>';
        c.__back = document.activeElement;
        c.addEventListener('click', (e) => { if (e.target === c || (e.target.closest && e.target.closest('.fdc-x'))) closeCard(); });
        (win || modal).appendChild(c);
        card = c;
        const x = c.querySelector('.fdc-act') || c.querySelector('.fdc-x');
        setTimeout(() => { if (card === c && x) x.focus({ preventScroll: true }); }, 50);
        return c;
      }
      // ---- (15-12, clear instructions) the two lessons: the game waits on a card the first time each rule matters, shows her
      //      own situation, in numbered steps, and goes on with one button. Seen once; the panel can show each again ----
      const touchFirst = () => !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      function lessonSteps(steps) {
        return '<ol class="fdk-steps">' + steps.map((t, i) => '<li style="--i:' + i + '"><b><span>' + (i + 1) + '</span>' + t[0] + '</b><em>' + t[1] + '</em></li>').join('') + '</ol>';
      }
      // the call as marks: three dots, a gap, two bars; each mark is labelled with what the hand does
      function callArt() {
        const xs = [26, 60, 94], ls = [196, 266];
        return '<svg class="fdk-art fdk-call-art" viewBox="0 0 320 112" role="img" aria-label="Aurelia’s call: three short dots, a pause, then two long bars. Tap, tap, tap, wait, hold, hold.">'
          + '<text class="fdk-lab" x="12" y="20">AURELIA’S CALL</text>'
          + xs.map((x, k) => '<circle class="fdk-mark" style="--k:' + k + '" cx="' + x + '" cy="48" r="9"/>').join('')
          + ls.map((x, k) => '<rect class="fdk-mark" style="--k:' + (k + 3.6) + '" x="' + (x - 30) + '" y="39" width="60" height="18" rx="9"/>').join('')
          + '<path class="fdk-gap" d="M112 48 H158"/>'
          + xs.map((x) => '<text class="fdk-cap" x="' + x + '" y="84">tap</text>').join('')
          + '<text class="fdk-cap is-wait" x="135" y="84">wait</text>'
          + ls.map((x) => '<text class="fdk-cap" x="' + x + '" y="84">hold</text>').join('')
          + '<text class="fdk-small" x="60" y="104">short</text><text class="fdk-small" x="231" y="104">long: until the bronze hums</text>'
          + '</svg>';
      }
      function showCallLesson(after) {
        if (view.phase !== 'call' || isCalled()) { if (after) after(); return; }
        set(LESSON_CALL, 'seen');
        const how = touchFirst() ? 'Tap the door' : 'Click the door (or press Space)';
        const c = showCard('lesson-call', '<div class="fdc-kicker">The bronze door · how to knock</div><h3>Answer Aurelia’s call</h3>' + callArt()
          + lessonSteps([
            ['Listen first', 'Aurelia hums her call. Its marks light up at the top of the screen: a dot is short, a bar is long.'],
            ['Three short taps', how + ' three times, quickly.'],
            ['Wait a breath', 'About one second, hands still.'],
            ['Two long knocks', 'Press and hold until the bronze hums, then let go. Do it twice.']
          ])
          + '<p class="fdk-tip">Your knocks appear beside her marks as you make them. A wrong call costs nothing: she simply hums it again.</p>'
          + '<button type="button" class="chasm3d-btn is-way fdc-act">▶ Hear Aurelia’s call</button>', 'How to answer Aurelia’s call');
        c.__onClose = after || null;
        const go = c.querySelector('.fdc-act');
        if (go) go.addEventListener('click', () => closeCard());
      }
      // the name: six rings, six letters of hers; whether her own Ledger already holds each one (yes or not yet; never the number)
      function nameArt() {
        return '<svg class="fdk-art fdk-name-art" viewBox="0 0 330 150" role="img" aria-label="Six rings in a row. Under them, the letters S, I, L, V, I, A, one for each ring, and an empty box for its number.">'
          + NAME_LETTERS.map((ch, i) => {
            const x = 30 + i * 54;
            return '<text class="fdk-cap is-roman" x="' + x + '" y="14">' + ROMAN[i] + '</text>'
              + '<circle class="fdk-ring" cx="' + x + '" cy="44" r="20"/><circle class="fdk-ring-in" cx="' + x + '" cy="44" r="12"/><path class="fdk-tick" d="M' + x + ' 20 l-4 -6 h8 z"/>'
              + '<text class="fdk-letter" x="' + x + '" y="92">' + ch + '</text>'
              + '<rect class="fdk-box" x="' + (x - 17) + '" y="104" width="34" height="26" rx="4"/><text class="fdk-q" x="' + x + '" y="123">?</text>';
          }).join('')
          + '<text class="fdk-small" x="165" y="146">each box: that letter’s number in your Cipher Ledger</text>'
          + '</svg>';
      }
      function showNameLesson(after) {
        if (view.phase !== 'rings' || isDone()) { if (after) after(); return; }
        set(LESSON_NAME, 'seen');
        const missing = NAME_LETTERS.filter((ch, k, a) => a.indexOf(ch) === k && ledgerValue(ch) == null);
        const turnHow = touchFirst() ? 'Press a ring and carry it round with your finger' : 'Press a ring and carry it round with the mouse, or use the arrow keys';
        const status = '<div class="fdk-have" aria-label="Your Cipher Ledger, for the letters of your name">'
          + NAME_LETTERS.map((ch) => { const ok = ledgerValue(ch) != null; return '<span class="' + (ok ? 'is-ok' : 'is-empty') + '"><b>' + ch + '</b>' + (ok ? '✓ in your Ledger' : 'not yet') + '</span>'; }).join('') + '</div>'
          + (missing.length ? '<p class="fdk-tip is-warn">Not in your Ledger yet: ' + esc(andList(missing)) + '. Work ' + (missing.length > 1 ? 'them' : 'it') + ' out from the Ledger’s equations first.</p>'
            : '<p class="fdk-tip">Every letter of your name is in your Ledger. The numbers are yours: read them there.</p>');
        const c = showCard('lesson-name', '<div class="fdc-kicker">The six rings · how the door opens</div><h3>The key is your name</h3>' + nameArt()
          + lessonSteps([
            ['One letter for each ring', 'From left to right: S, I, L, V, I, A.'],
            ['Find its number in your Cipher Ledger', 'Press 🔑 Your Ledger. The number beside each letter is the number its ring needs.'],
            ['Turn each ring to its number', turnHow + '. The number under the ring is the one it gives.'],
            ['Press ◐ to try the door', 'The half-dark disc above the rings. When all six are right, the door opens by itself.']
          ])
          + status
          + '<p class="fdk-tip">Your page “The Fourth Door” has six empty boxes under its rings: you can write the numbers there first.</p>'
          + '<div class="fdk-row"><button type="button" class="chasm3d-btn fdk-ledger">🔑 Open my Ledger</button><button type="button" class="chasm3d-btn is-way fdc-act">Got it</button></div>', 'How the six rings open the door');
        c.__onClose = after || null;
        const go = c.querySelector('.fdc-act'), lb = c.querySelector('.fdk-ledger');
        if (go) go.addEventListener('click', () => closeCard());
        if (lb) lb.addEventListener('click', () => { c.__onClose = null; closeCard(); if (after) after(); openLedger(el.ledgerBtn); });
      }
      function showLetter() {
        if (view.phase !== 'vault') return;
        set(KEYS.letter, 'true'); view.camKey = 'shelf';
        if (sfx && sfx.playPaperRustle) { try { sfx.playPaperRustle(); } catch (e) {} } else cue('paper');
        let html;
        if (LETTER.ready) {
          html = '<div class="fdc-kicker">On the cedar shelf</div><h3>The letter</h3><img class="fdc-letter-img" src="' + esc(LETTER.img) + '" alt="A letter written by hand">'
            + (LETTER.text ? '<button type="button" class="chasm3d-btn fdc-act fdc-read">Read as text</button><div class="fdc-letter-text" hidden></div>' : '');
        } else {
          html = '<div class="fdc-kicker">On the cedar shelf</div><h3>The letter</h3><div class="fdc-folded" aria-hidden="true"><span class="fdc-wax">◐</span></div>'
            + '<p class="fdc-line">A letter in a hand you know. It is waiting for you in his.</p>';
        }
        const c = showCard('letter', html, 'The letter');
        const rb = c.querySelector('.fdc-read');
        if (rb) rb.addEventListener('click', () => { const t = c.querySelector('.fdc-letter-text'); t.textContent = LETTER.text; t.hidden = !t.hidden; rb.textContent = t.hidden ? 'Read as text' : 'Hide the text'; });
        render();
      }
      function showEnvelope() {
        if (view.phase !== 'vault') return;
        set(KEYS.envelope, 'true'); view.camKey = 'shelf';
        cue('paper');
        showCard('envelope', '<div class="fdc-kicker">Beside the letter</div><h3>The envelope</h3><div class="fdc-envelope" aria-hidden="true"><span class="fdc-wax">◐</span><em>To be opened on the day.</em></div>'
          + '<p class="fdc-line">Sealed with the ◐ in black wax. Hermes will not touch it, and neither will Aurelia.</p><p class="fdc-voice"><b>Aurelia</b> “' + esc(AURELIA_LAST) + '”</p>', 'The sealed envelope');
        fillVoices(); render();
      }
      function showSky(auto) {
        if (view.phase !== 'vault' || !isSigned()) return;
        const T = TONES[tone()];
        set(KEYS.tone, tone()); set(KEYS.sky, 'true'); view.camKey = 'sky'; view.skyK = Math.max(view.skyK, reduced() ? 1 : view.skyK);
        if (auto && !towerSound('chart_whole', { volume: 0.5 })) cue('starAlign');
        const c = showCard('sky', '<div class="fdc-kicker">On the ceiling of the Vault</div><h3>' + esc(T.fig) + '</h3>' + skySvg(T, 'fdc-sky') + '<p class="fdc-legend">' + esc(T.legend) + '</p>'
          + '<p class="fdc-voice"><b>Aurelia</b> “' + esc(T.aurelia) + '”</p>'
          + (hasAstrolabe() ? (flag(KEYS.astro) ? '<p class="fdc-line fdc-astro-note">The Astrolabe knows these stars now.</p>' : '')
            + '<button type="button" class="chasm3d-btn fdc-act fdc-raise">' + (flag(KEYS.astro) ? 'Raise the Astrolabe again' : 'Raise the Astrolabe') + '</button>' : ''), 'A new constellation, with your name');
        const rb = c.querySelector('.fdc-raise');
        if (rb) rb.addEventListener('click', raiseAstrolabe);
        fillVoices(); render();
      }
      // ---- The Astrolabe in the Vault (approved 13-12): optional, never a gate, never spent. Raised under the ceiling, its six
      //      star pointers each find a star of her figure; the stars light one by one and join, with her name. Remembered. ----
      const ASTRO_LINE = 'Six stars it was made to find. Tonight it found yours.';
      function hasAstrolabe() { const R = window.RelicUse; try { return !!(R && R.has && R.has('astrolabe')); } catch (e) { return false; } }
      let astro = null;
      function raiseAstrolabe() {
        if (view.phase !== 'vault' || !isSigned() || !hasAstrolabe()) return false;
        const T = TONES[tone()], quick = reduced();
        set(KEYS.tone, tone()); view.camKey = 'sky';
        const pt = (q) => [+(100 + q[0] * 70).toFixed(1), +(96 - q[1] * 70).toFixed(1)];
        const NAME = [100, 182], FOOT = [100, 238];
        // six pointers: one to each of the first six stars; a figure of fewer stars gives its last pointer to her name
        const aims = [];
        for (let i = 0; i < 6; i++) aims.push(i < T.stars.length ? pt(T.stars[i]) : NAME);
        let svg = '<svg class="fda-svg" viewBox="0 0 200 300" role="img" aria-label="' + esc(T.fig) + ': six stars lit by the Astrolabe, joined, with the name Silvia under them">'
          + '<defs><radialGradient id="fda-lapis" cx="50%" cy="42%" r="70%"><stop offset="0" stop-color="#20356e"/><stop offset="1" stop-color="#0a1230"/></radialGradient>'
          + '<radialGradient id="fda-glow"><stop offset="0" stop-color="#fff6d0" stop-opacity="0.9"/><stop offset="1" stop-color="#fde68a" stop-opacity="0"/></radialGradient></defs>'
          + '<circle cx="100" cy="104" r="96" fill="url(#fda-lapis)" stroke="#c9a24a" stroke-width="2"/>';
        for (let i = 0; i < 40; i++) { const a = i * 2.39996, r = 12 + (i * 37 % 80); svg += '<circle cx="' + (100 + Math.cos(a) * r).toFixed(1) + '" cy="' + (104 + Math.sin(a) * r).toFixed(1) + '" r="' + (0.5 + (i % 3) * 0.3).toFixed(1) + '" fill="#e8d9a8" opacity="0.45"/>'; }
        aims.forEach((p, i) => { svg += '<line class="fda-beam" data-i="' + i + '" x1="' + FOOT[0] + '" y1="' + FOOT[1] + '" x2="' + p[0] + '" y2="' + p[1] + '" stroke="#fde68a" stroke-width="0.9" stroke-linecap="round"/>'; });
        T.lines.forEach((run) => { svg += '<polyline class="fda-line" fill="none" stroke="#fde68a" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" points="' + run.map((k) => pt(T.stars[k]).join(',')).join(' ') + '"/>'; });
        T.stars.forEach((q, i) => { const p = pt(q), r = 1.6 + q[2] * 1.1; svg += '<g class="fda-star' + (i < 6 ? '' : ' is-rest') + '" data-i="' + i + '"><circle class="fda-halo" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (r * 4.5).toFixed(1) + '" fill="url(#fda-glow)"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + r.toFixed(1) + '" fill="#fff3c4"/></g>'; });
        svg += '<text class="fda-name" x="100" y="' + (NAME[1] + 6) + '" text-anchor="middle" font-family="EB Garamond, Georgia, serif" font-style="italic" font-size="22" fill="#fde68a">Silvia</text>'
          + '<image class="fda-instrument" href="assets/items/item_astrolabe.png" x="64" y="214" width="72" height="72"/></svg>';
        const c = showCard('astro', '<div class="fdc-kicker">Under the ceiling of the Vault</div><h3>The Astrolabe</h3>' + svg
          + '<p class="fdc-legend fda-legend">' + esc(T.fig) + '</p><p class="fdc-voice fda-voice"><b>Aurelia</b> “' + esc(ASTRO_LINE) + '”</p>', 'The Astrolabe lights your stars');
        const box = c.querySelector('.fdc-card');
        astro = { card: c, lit: 0, done: false };
        const live = () => card === c;
        const chime = (i) => { if (!soundOn()) return; if (!cue('bell', { f: [523, 587, 659, 784, 880, 1047][i] || 880, v: 0.05, len: 1.8 }) && sfx && sfx.playCelestialChime) { try { sfx.playCelestialChime(); } catch (e) {} } };
        const light = (i) => {
          const b = c.querySelector('.fda-beam[data-i="' + i + '"]'), st = i < T.stars.length ? c.querySelector('.fda-star[data-i="' + i + '"]') : c.querySelector('.fda-name');
          if (b) b.classList.add('is-on'); if (st) st.classList.add('is-on');
          astro.lit = i + 1;
        };
        const finish = () => {
          box.classList.add('is-joined');
          c.querySelectorAll('.fda-star, .fda-name').forEach((n) => n.classList.add('is-on'));
          const first = !flag(KEYS.astro);
          set(KEYS.astro, 'true'); astro.done = true;
          if (!towerSound('chart_whole', { volume: 0.5 })) cue('starAlign');
          if (first) talk({ who: 'Aurelia', text: ASTRO_LINE }, 's32-astrolabe');
        };
        box.classList.add('is-raised');
        if (quick) { for (let i = 0; i < 6; i++) light(i); chime(5); finish(); return true; }
        const RISE = 900, STEP_MS = 650;
        if (!towerSound('case_open', { volume: 0.35 })) cue('shimmer', { deg: 10 });
        for (let i = 0; i < 6; i++) later(RISE + i * STEP_MS, () => { if (!live()) return; light(i); chime(i); });
        later(RISE + 6 * STEP_MS + 300, () => { if (live()) finish(); });
        return true;
      }
      if (window.RelicUse && window.RelicUse.register) window.RelicUse.register('astrolabe', () => modal.style.display !== 'none' && raiseAstrolabe());
      function showGlass() {
        if (view.phase !== 'vault') return;
        const T = TONES[tone()];
        set(KEYS.glass, 'true'); view.camKey = 'dial';
        if (!towerSound('mirror_catch', { volume: 0.4 })) cue('shimmer', { deg: 21 });
        const dial = (() => { try { return window.RelicUse && window.RelicUse.has && window.RelicUse.has('meridian_dial'); } catch (e) { return false; } })();
        const c = showCard('glass', '<div class="fdc-kicker">' + (dial ? 'Aurelia has stood the Meridian Dial on the cedar table' : 'On the cedar table, the Meridian Dial') + '</div><h3>The glass</h3>'
          + '<p class="fdc-line">Its back is polished like a mirror. In it, a line of writing that is not on the bronze. It is only in the reflection.</p>'
          + '<p class="fdc-mirror" aria-label="' + esc(T.mirror) + '"><span>' + esc(T.mirror) + '</span></p><p class="fdc-sign">· the Mirror Speaker ·</p>'
          + '<button type="button" class="chasm3d-btn fdc-act fdc-turn">Turn it round</button>', 'The glass of the Meridian Dial');
        const tb = c.querySelector('.fdc-turn'), m = c.querySelector('.fdc-mirror');
        tb.addEventListener('click', () => { m.classList.toggle('is-read'); tb.textContent = m.classList.contains('is-read') ? 'Back to the glass' : 'Turn it round'; });
        fillVoices(); render();
      }
      function showTransmission() {
        if (view.phase !== 'vault' || !isSigned()) return;
        const t = tone();
        set(KEYS.heard, 'true');
        if (!towerSound('watch_bell', { volume: 0.4 })) cue('bell', { f: 880, v: 0.04, len: 2 });
        const text = farewell(t);
        say(text);
        showCard('wire', '<div class="fdc-kicker">📻 The Field Wire · the last transmission</div><p class="fdc-wire">' + esc(text) + '</p><p class="fdc-sign">◐ The Eclipse Order · 22:22</p>'
          + (isFinished() ? '' : '<button type="button" class="chasm3d-btn is-way fdc-act fdc-thanks">◐ The Order thanks its Keeper</button>'), 'Hermes’s last transmission');
        const tb = card && card.querySelector('.fdc-thanks');
        if (tb) tb.addEventListener('click', () => { closeCard(); thanksAfterFilm(); });
        render();
      }
      // the figure of stars, with her name under it
      function skySvg(T, cls) {
        const pt = (q) => [(100 + q[0] * 70).toFixed(1), (88 - q[1] * 70).toFixed(1)];
        let s = '<svg class="' + cls + '" viewBox="0 0 200 200" role="img" aria-label="' + esc(T.fig) + ': a new constellation, with the name Silvia under it"><defs><radialGradient id="fd-lapis-' + cls + '" cx="50%" cy="42%" r="70%"><stop offset="0" stop-color="#20356e"/><stop offset="1" stop-color="#0a1230"/></radialGradient></defs>'
          + '<circle cx="100" cy="100" r="96" fill="url(#fd-lapis-' + cls + ')" stroke="#c9a24a" stroke-width="2"/>';
        for (let i = 0; i < 40; i++) { const a = i * 2.39996, r = 12 + (i * 37 % 80); s += '<circle cx="' + (100 + Math.cos(a) * r).toFixed(1) + '" cy="' + (100 + Math.sin(a) * r).toFixed(1) + '" r="' + (0.5 + (i % 3) * 0.3).toFixed(1) + '" fill="#e8d9a8" opacity="0.5"/>'; }
        T.lines.forEach((run, n) => { s += '<polyline class="fd-sky-line" style="--t:' + (0.8 + n * 0.3).toFixed(2) + 's" fill="none" stroke="#fde68a" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" points="' + run.map((k) => pt(T.stars[k]).join(',')).join(' ') + '"/>'; });
        T.stars.forEach((q, n) => { const p = pt(q); s += '<circle class="fd-sky-star" style="--t:' + (0.2 + n * 0.1).toFixed(2) + 's" cx="' + p[0] + '" cy="' + p[1] + '" r="' + (1.6 + q[2] * 1.1).toFixed(1) + '" fill="#fff3c4"/>'; });
        return s + '<text x="100" y="176" text-anchor="middle" font-family="EB Garamond, Georgia, serif" font-style="italic" font-size="22" fill="#fde68a">Silvia</text></svg>';
      }

      // The finale film «The Way Here» (chosen 10-12) plays right after Hermes's last transmission, the first time she goes
      // on to the thanks; when it closes (watched or not) the thanks follow. While the manifest does not list it as
      // available, or offline, the thanks come straight away, as before.
      const FILM = 'the_way_here';
      function thanksAfterFilm() {
        const C = window.EclipseCinematic;
        if (isFinished() || !C || navigator.onLine === false || (C.seen && C.seen(FILM))) { showEnd(); return; }
        C.ready().then((m) => {
          if (!(m && m[FILM] && m[FILM].available)) { showEnd(); return; }
          const done = (e) => { if (!e.detail || e.detail.id !== FILM) return; document.removeEventListener('cinematic:closed', done); showEnd(); };
          document.addEventListener('cinematic:closed', done);
          C.open(FILM);
        }, () => showEnd());
      }

      // ---- IV · The end: "The Order thanks its Keeper." ----
      let endBox = null;
      function showEnd() {
        if (!isSigned() || view.phase !== 'vault') return;
        closeCard();
        const first = !isFinished();
        if (first) { set(KEYS.finished, String(Date.now())); if (!towerSound('chart_whole', { volume: 0.6 })) cue('win'); }
        if (typeof window.updatePathTabsUI === 'function') { try { window.updatePathTabsUI(); } catch (e) {} }
        const t = tone(), T = TONES[t], j = journey(), sig = get(KEYS.sig);
        if (endBox) endBox.remove();
        const b = document.createElement('div');
        b.className = 'fourthdoor-end' + (first ? ' is-first' : ''); b.setAttribute('role', 'dialog'); b.setAttribute('aria-modal', 'true'); b.setAttribute('aria-label', 'The Order thanks its Keeper');
        b.innerHTML = '<div class="fde-scroll"><div class="fde-card">'
          + '<div class="fde-kicker">◐ The Vault of the Grand Eclipse</div><h2>The Order thanks its Keeper.</h2>'
          + '<div class="fde-sky">' + skySvg(T, 'fde-svg') + '<p class="fde-legend"><b>' + esc(T.fig) + '</b> · ' + esc(T.legend) + '</p></div>'
          + '<blockquote class="fde-q"><b>Aurelia</b>“' + esc(T.aurelia) + '”</blockquote>'
          + '<blockquote class="fde-q fde-mirror"><b>The Mirror Speaker</b><span class="fde-glass" aria-label="' + esc(T.mirror) + '"><span>' + esc(T.mirror) + '</span></span></blockquote>'
          + '<div class="fde-wire"><b>📻 Hermes, the last transmission</b><p>' + esc(farewell(t)) + '</p></div>'
          + '<ul class="fde-nums"><li><strong>' + j.days + '</strong> days</li><li><strong>' + j.rooms + '</strong> rooms</li>' + (j.notes ? '<li><strong>' + j.notes + '</strong> ' + (j.notes === 1 ? 'note' : 'notes') + ' from Hermes</li>' : '') + '</ul>'
          + '<div class="fde-book"><span class="fde-book-l">Hermes · surveyor · 1970</span><span class="fde-book-l">Aurelia · keeper of the charts · 1970</span><span class="fde-book-l fde-book-you">◐ '
          + (sig && sig.indexOf('data:image') === 0 ? '<img src="' + sig + '" alt="Your signature">' : '<em>Silvia</em>') + ' · keeper · 2026</span></div>'
          + '<p class="fde-seal">◐ The Eclipse Order · 22:22</p>'
          + '<div class="fde-row"><button type="button" class="chasm3d-btn is-way fde-stay">Stay in the Vault</button><button type="button" class="chasm3d-btn fde-leave">Close the door gently</button></div>'
          + '</div></div>';
        (win || modal).appendChild(b);
        endBox = b;
        b.querySelector('.fde-stay').addEventListener('click', hideEnd);
        b.querySelector('.fde-leave').addEventListener('click', () => { hideEnd(); closeDoorModal(); });
        b.querySelectorAll('.fde-glass').forEach((g) => g.addEventListener('click', () => g.classList.toggle('is-read')));
        if (window.EclipseCinematic) window.EclipseCinematic.attach(b.querySelector('.fde-row'), FILM);  // «Watch again», once the film exists
        setTimeout(() => { const s = b.querySelector('.fde-stay'); if (endBox === b && s) s.focus({ preventScroll: true }); }, 80);
        render();
      }
      function hideEnd() { if (!endBox) return; endBox.remove(); endBox = null; render(); const t = isFinished() ? el.end : el.stage; if (t && modal.style.display !== 'none') t.focus({ preventScroll: true }); }

      // Hermes's words in the room (the story of the door and the Vault) stay in his bubble in the panel, word for word
      function say(text) { if (el.dispatch) el.dispatch.textContent = '"' + text + '"'; }
      // (11-12, clear game: clear-ui.js) short live words from the two of them on the Wire over the scene; a key makes a line once a visit
      function talk(entry, key) {
        if (!entry || modal.style.display === 'none') return;
        try {
          if (key && window.EclipseRadio && window.EclipseRadio.beat) window.EclipseRadio.beat(key, entry, { force: true });
          else if (window.GameRadio && window.GameRadio.say) window.GameRadio.say(entry);
        } catch (e) {}
      }
      // ---- (11-12, clear game) what to do now: one line in Notes, and a coach mark on the real thing to touch while that is
      //      what she has to do, or after a while without a touch. Nothing over a film, a card, the book or the end ----
      const GOAL = 'Knock Aurelia’s call on the bronze door, set its six rings to your name in Cipher Ledger numbers, and enter the Vault.';
      const THINGS = [[KEYS.sky, 'the sky'], [KEYS.glass, 'the glass'], [KEYS.letter, 'the letter'], [KEYS.envelope, 'the envelope']];
      function nowLine() {
        const p = view.phase;
        if (p === 'call') {
          if (view.humOn) return 'Listen: Aurelia hums her call.';
          if (knock.down || knock.list.length) return 'Three short taps, wait a breath, then hold twice until the bronze hums.';
          return 'Knock her call on the door: tap, tap, tap, wait, then hold, hold.';
        }
        if (p === 'rings') return 'Set rings I to VI to S, I, L, V, I, A: each letter’s number in your Cipher Ledger. Then press ◐.';
        if (p === 'opening') return 'The door swings in.';
        if (isFinished()) return 'The Vault is yours. Stay as long as you like.';
        if (!get(KEYS.clasp)) return 'Open the clasp of the book on the lectern.';
        if (!isSigned()) return 'Sign the last line of the Book of Seekers.';
        const left = THINGS.filter((t) => !flag(t[0])).map((t) => t[1]);
        if (left.length) return 'Look at ' + (left.length > 1 ? left.slice(0, -1).join(', ') + ' and ' + left[left.length - 1] : left[0]) + '.';
        if (!flag(KEYS.heard)) return 'Hear Hermes’s last transmission.';
        return 'When you are ready: “The Order thanks its Keeper”.';
      }
      let guideKey = '', idleSince = performance.now(), knockedOnce = false, guideT = 0;
      ['pointerdown', 'keydown'].forEach((ev) => modal.addEventListener(ev, () => { idleSince = performance.now(); }, { passive: true }));
      function doorRect() {
        if (!W || view.scene !== 'out') return el.knock;
        const l = screenOf(ringX(0) - RING_R * 1.6, RING_Y, 0.08, W.doorG), r = screenOf(ringX(5) + RING_R * 1.6, RING_Y, 0.08, W.doorG);
        const t = screenOf(0, BOSS_Y + 0.22, 0.08, W.doorG), d = screenOf(0, RING_Y - RING_R * 2, 0.08, W.doorG);
        return { x: (l[0] + r[0]) / 2, y: (t[1] + d[1]) / 2, w: Math.abs(r[0] - l[0]), h: Math.abs(d[1] - t[1]) };
      }
      function guideTick() {
        const CU = window.ClearUI;
        if (!CU || !CU.on(modal) || modal.style.display === 'none') return;
        const p = view.phase, line = nowLine();
        const hints = p === 'call' ? CALL_HINT_TEXTS.slice(0, callHints.level()) : p === 'rings' ? NAME_HINT_TEXTS.slice(0, nameHints.level()) : [];
        const key = line + '|' + hints.length + p;
        if (key !== guideKey) { guideKey = key; CU.notes(modal, { goal: GOAL, now: line, hints }); }
        if (knock.down || knock.list.length) knockedOnce = true;
        const idle = performance.now() - idleSince;
        let c = null;
        if ((cine && cine.active) || still || busy() || ledgerOpen() || isFinished()) c = null;
        else if (p === 'call') {
          if (!view.humOn && !knock.down && !knock.list.length && (!knockedOnce || idle > 12000)) c = { id: 'knock', text: W ? 'Knock here: tap, or hold' : 'Knock: tap, or hold', side: W ? 'bottom' : 'top', target: doorRect };
        } else if (p === 'rings' && W && view.scene === 'out') {
          if (get(GESTURE_KEY) !== 'true') { if (!view.ghostOn) c = { id: 'ring', text: 'Press a ring and carry it round', side: 'bottom', target: () => { const s = ringScreen(selected); return { x: s.c[0], y: s.c[1], r: Math.max(s.R * 1.2, 22) }; } }; }
          else if (idle > 12000 && !tries()) c = { id: 'boss', text: 'Press ◐ to try the door', side: 'top', target: () => { const q = screenOf(0, BOSS_Y, 0.1, W.doorG); return { x: q[0], y: q[1], r: 26 }; } };
          else if (idle > 15000 && nameHints.level() >= 3) c = { id: 'ledger', text: 'Your Cipher Ledger', side: 'left', target: el.ledgerBtn };
        } else if (p === 'vault' && idle > 12000) {
          let t = null, text = '';
          if (!get(KEYS.clasp)) { t = el.clasp; text = 'Open the clasp'; }
          else if (!isSigned()) { t = el.sign; text = 'Sign the last line'; }
          else {
            const next = [[KEYS.sky, el.sky], [KEYS.glass, el.glass], [KEYS.letter, el.letter], [KEYS.envelope, el.envelope]].find((x) => !flag(x[0]));
            if (next) { t = next[1]; text = 'Look at this'; }
            else if (!flag(KEYS.heard)) { t = el.transmission; text = 'His last transmission'; }
            else { t = el.thanks; text = 'When you are ready'; }
          }
          if (t) c = { id: 'vault-' + (t.id || ''), text, side: 'left', target: t };
        }
        if (c) CU.coach(modal, c); else if (CU.coachId(modal)) CU.uncoach(modal);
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
        const p = view.phase;
        el.status.textContent = isFinished() ? '◐ The Order thanks its Keeper' : p === 'vault' ? (isSigned() ? '◐ The Vault of the Grand Eclipse · the last line is signed' : '◐ The Vault of the Grand Eclipse')
          : p === 'opening' ? 'The door swings in' : p === 'rings' ? 'Six rings, and no keyhole' : 'A lamp on an iron hook';
      }
      function applyVictory() {
        if (el.victoryText) el.victoryText.textContent = 'Silvia knocked Aurelia’s call on the bronze and turned the six rings to her own name. The Vault of the Grand Eclipse is open, and the last line of the Book of Seekers is hers.';
      }
      const later = (ms, fn) => { view.endTimers.push(setTimeout(() => { if (modal.style.display !== 'none') fn(); }, ms)); };

      function render() {
        const p = view.phase, fin = isFinished();
        // the call is knocked back by ear after Aurelia hums it: the background stays silent until the door has heard it
        try { const amb = window.EclipseAmbience; if (amb && amb.hush && modal.style.display !== 'none') amb.hush(p === 'call' && !isCalled()); } catch (e) {}
        callHints.refresh(); nameHints.refresh();
        const show = (node, on) => { if (node) node.style.display = on ? '' : 'none'; };
        // the calm panel shows one part at a time: a part stays shown once reached, and the panel opens the latest
        show(el.callStep, true);
        show(el.ringsStep, isCalled() || p !== 'call');
        show(el.bookStep, p === 'vault');
        show(el.keepStep, p === 'vault' && isSigned());
        show(el.victory, p === 'vault' && fin);
        if (el.knock) el.knock.disabled = p !== 'call';
        if (el.humBtn) el.humBtn.disabled = p !== 'call';
        if (el.clasp) el.clasp.hidden = !!get(KEYS.clasp);
        if (el.sign) el.sign.hidden = !get(KEYS.clasp) || isSigned();
        if (el.sign) el.sign.textContent = hasFeather() ? '✒ Sign the last line with the twin feather' : '✒ Sign the last line';
        if (el.transmission) el.transmission.hidden = !isSigned() || fin;
        if (el.thanks) el.thanks.hidden = !flag(KEYS.heard) || fin;
        [el.down, el.up, el.tryBtn].forEach((b) => { if (b) b.disabled = p !== 'rings'; });
        if (el.picker) el.picker.querySelectorAll('.fourthdoor-pick').forEach((b, k) => { const v = b.querySelector('b'); if (v && rings[k]) v.textContent = isDone() ? '·' : String(ringValue(rings[k])); b.disabled = p !== 'rings'; });
        [[el.letter, KEYS.letter], [el.envelope, KEYS.envelope], [el.sky, KEYS.sky], [el.glass, KEYS.glass]].forEach(([b, k]) => { if (b) b.classList.toggle('is-seen', flag(k)); });
        if (el.call && p !== 'call') el.call.hidden = true;
        const outside = p === 'call' || p === 'rings';
        [el.ledgerBtn, el.ledgerBtn2].forEach((b) => { if (b) b.hidden = !outside; });
        if (!outside) closeLedger(false);
        if (fin) applyVictory();
        statusLine();
        guideKey = ''; guideTick();
      }
      function mood() { const amb = window.EclipseAmbience; if (amb && amb.intensity) { try { amb.intensity(view.phase === 'vault' ? 0.55 : view.phase === 'rings' ? 0.35 : 0.22); } catch (e) {} } }

      // ======================================================================================================================
      // The two places in 3D. Outside: the gorge. The north face of the rock is the plane z = 0 (the door looks south, to +z);
      // the bridge crosses the gorge overhead along z, from this face to the south face at z = 44; the dry riverbed is y = 0.
      // Inside: the Vault, a separate scene (the doorway at z = 0, the room toward -z).
      // ======================================================================================================================
      const P = window.EclipsePaint, SC = window.EclipseScenery;
      let W = null, raf = 0, lastT = 0, cine = null, howtoPage = 0;
      const RING_R = 0.14, RING_DX = 0.31, RING_Y = 1.22, DOOR_W = 1.96, DOOR_H = 2.66, DOOR_Z = 0.16, BOSS_Y = 1.74;
      const ringX = (i) => (i - 2.5) * RING_DX;
      // The stair cut in the north face, down to the riverbed (Wire 83: "At every turn, the lamp waited on an iron hook"):
      // three flights along the face, each a step further out from the rock; x along the face, the treads drop 0.2 m a step.
      // The first time she opens the room, the film walks it down behind the masked man's lamp (the descent, ~20 s).
      const STAIR = {
        f1: { xa: -25.6, xb: -12, ya: 12.6, yb: 8.4, za: -7, zb: 1.0, top: -28.6 },   // from the head of the stair to the first turn
        f2: { xa: -12, xb: -24, ya: 8.4, yb: 4.2, za: -7, zb: 2.6, land: -10.4 },      // back along the face, to the second turn
        f3: { xa: -24, xb: -12, ya: 4.2, yb: 0, za: 2.6, zb: 4.2, land: -25.6 },       // the last flight, to the dry riverbed
        hooks: [[-10.9, 10.45, 0.3, 8.4], [-25.0, 6.25, 1.9, 4.2]]                       // where the lamp waits: [x, y, z, foot of the post]
      };
      const treadY = (f, x) => f.ya + (f.yb - f.ya) * clamp((x - f.xa) / (f.xb - f.xa), 0, 1);
      const HOOK_DOOR = [1.62, 2.26, 0.84];   // the lamp's last hook, beside the door
      const DESCENT_N = 4;                    // the shots of the descent, at the head of the opening film
      const hashN = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
      const rngOf = (seed) => { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
      function vnoise(x, y) {
        const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
        const h = (i, j) => hashN(i * 57 + j * 131);
        const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
        return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
      }
      const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 7, y * 2.1 + 3) * 0.3 + vnoise(x * 4.3 + 1, y * 4.3 + 9) * 0.15;

      function buildWorld() {
        const T = window.THREE;
        if (!T || !P || !SC || !el.stage3d) return null;
        let renderer;
        try { renderer = new T.WebGLRenderer({ canvas: el.stage3d, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
        const low = lowPower();
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1.5 : 2));
        renderer.outputEncoding = T.sRGBEncoding;
        if (T.ReinhardToneMapping) { renderer.toneMapping = T.ReinhardToneMapping; renderer.toneMappingExposure = 1.15; }
        const camera = new T.PerspectiveCamera(42, 16 / 10, 0.05, 900);
        const paint = SC.paint(), TAU = Math.PI * 2, own = [];
        const tex = (w, h, fn) => { const t = P.canvasTex(w, h, fn); own.push(t); return t; };
        const glowTex = tex(64, 64, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
        const glow = (color, op, scene) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op == null ? 0 : op, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); if (scene) scene.add(s); return s; };
        const solid = (geo, mat, x, y, z, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
        const stoneTex = (seed, rows, per, rep) => { const m = SC.tex.masonry(seed, rows, per), map = m.map.clone(), bump = m.bump.clone(); [map, bump].forEach((t) => { t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); own.push(t); }); return { map, bump }; };
        const lathe = (pts, n) => new T.LatheGeometry(pts.map((q) => new T.Vector2(q[0], q[1])), n || 24);
        const rep = (t, rx, ry) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); t.needsUpdate = true; return t; };
        const masPbr = SC.tex.masonry(32, 6, 4);
        const snowPbr = SC.tex.snow(32);
        const alpinePbr = SC.tex.alpineRock(32);
        const brassKit = SC.tex.metal('brass', 32);
        const bronzeKit = SC.tex.metal('bronze', 32);
        const ironKit = SC.tex.metal('iron', 32);
        const copperKit = SC.tex.patinatedCopper(32);
        const leatherBurg = SC.tex.leather(0x4a160c, 32);

        // ================================ OUTSIDE: the gorge, the bridge, the door =================================
        const out = new T.Scene();
        out.background = new T.Color(0x060a18);
        out.fog = new T.Fog(0x0a1024, 16, 120);
        out.add(new T.HemisphereLight(0x4a5c9e, 0x080a14, 0.45));
        const moon = new T.DirectionalLight(0x9aaee8, 0.56); moon.position.set(30, 60, 40); out.add(moon);
        if (SC.env) SC.env(renderer, out, { mode: 'alpine' });
        // the sky: deep blue to black, stars, the far side of the night
        const skyTex = tex(32, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#02040c'); gr.addColorStop(0.45, '#081232'); gr.addColorStop(0.6, '#142250'); gr.addColorStop(1, '#0a1026'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
        const sky = new T.Mesh(new T.SphereGeometry(500, 24, 16), new T.MeshBasicMaterial({ map: skyTex, side: T.BackSide, fog: false, depthWrite: false, toneMapped: false })); sky.renderOrder = -10; out.add(sky);
        const rs = rngOf(1970), NS = low ? 700 : 1500, sp = new Float32Array(NS * 3), sc = new Float32Array(NS * 3);
        for (let i = 0; i < NS; i++) { const a = Math.asin(0.08 + rs() * 0.9), b = rs() * TAU, r = 420, w = 0.5 + 0.5 * rs(); sp[i * 3] = Math.sin(b) * Math.cos(a) * r; sp[i * 3 + 1] = Math.sin(a) * r; sp[i * 3 + 2] = Math.cos(b) * Math.cos(a) * r; sc[i * 3] = w * 0.9; sc[i * 3 + 1] = w * 0.93; sc[i * 3 + 2] = w; }
        const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.setAttribute('color', new T.BufferAttribute(sc, 3));
        const stars = new T.Points(sg, new T.PointsMaterial({ map: glowTex, size: 2.4 * renderer.getPixelRatio(), sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, blending: T.AdditiveBlending, fog: false, toneMapped: false }));
        stars.frustumCulled = false; stars.renderOrder = -9; out.add(stars);

        // the rock of the gorge: grey stone, blue in the moon, snow on every ledge that looks up
        const rockTex = tex(256, 256, (g, w) => {
          const im = g.createImageData(w, w), d = im.data;
          for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
            const n = fbm(x / 32, y / 32), band = 0.85 + 0.15 * Math.sin((y / w) * 6 * TAU + fbm(x / 20, y / 60) * 6), v = (0.55 + 0.5 * n) * band, o = (y * w + x) * 4;
            d[o] = 150 * v; d[o + 1] = 152 * v; d[o + 2] = 160 * v; d[o + 3] = 255;
          }
          g.putImageData(im, 0, 0);
        });
        rockTex.wrapS = rockTex.wrapT = T.RepeatWrapping;
        const snowRock = (mesh) => {
          const geo = mesh.geometry, nr = geo.attributes.normal, col = geo.attributes.color, ps = geo.attributes.position;
          for (let i = 0; i < col.count; i++) {
            const c = col.getX(i), ny = nr.getY(i), k = smooth(0.22, 0.5, ny + (fbm(ps.getX(i) * 0.3, ps.getY(i) * 0.3) - 0.5) * 0.3);
            col.setXYZ(i, c * 0.5 + (1.45 - c * 0.5) * k, c * 0.54 + (1.5 - c * 0.54) * k, c * 0.64 + (1.68 - c * 0.64) * k);
          }
          col.needsUpdate = true;
          mesh.material.map = rockTex; mesh.material.bumpMap = rep(alpinePbr.clone(), 6, 4); mesh.material.bumpScale = 0.8; mesh.material.roughness = 0.88; mesh.material.color = new T.Color(0xffffff); mesh.material.needsUpdate = true;
          return mesh;
        };
        const north = snowRock(SC.cliffWall(paint, { width: 150, height: 44, seed: 31, z: -0.32, rim: 0x9fb4ff, minTop: 27, flat: 2.6, curve: 0.002 }));
        out.add(north);
        const south = snowRock(SC.cliffWall(paint, { width: 150, height: 44, seed: 47, z: -0.4, rim: 0x9fb4ff, minTop: 27, flat: 2, curve: 0.002 }));
        south.rotation.y = Math.PI; south.position.z = 44; out.add(south);

        // the dry riverbed: snow, stones, and a channel of dark gravel where the water ran
        const bed = new T.PlaneGeometry(150, 46, 90, 30); bed.rotateX(-Math.PI / 2);
        { const ps = bed.attributes.position, col = new Float32Array(ps.count * 3);
          for (let i = 0; i < ps.count; i++) {
            const x = ps.getX(i), z = ps.getZ(i) + 22, ch = Math.exp(-Math.pow((z - 21 - Math.sin(x * 0.05) * 4) / 4.5, 2));
            const h = (fbm(x * 0.15, z * 0.15) - 0.5) * 0.7 - ch * 0.35 + smooth(3, 0.4, z) * 0.15 + smooth(41, 44, z) * 0.2;
            ps.setY(i, h);
            const snow = clamp(0.85 - ch * 0.9 + (fbm(x * 0.4 + 9, z * 0.4) - 0.5) * 0.9, 0, 1), dark = 0.28 + 0.12 * fbm(x * 0.9, z * 0.9);
            col[i * 3] = dark + (1.2 - dark) * snow; col[i * 3 + 1] = dark * 1.02 + (1.26 - dark) * snow; col[i * 3 + 2] = dark * 1.15 + (1.42 - dark) * snow;
          }
          bed.setAttribute('color', new T.BufferAttribute(col, 3)); bed.computeVertexNormals(); }
        const ground = new T.Mesh(bed, paint({ vertexColors: true, color: 0xb8c4e0 }, 0x8aa0e0, 0.1)); ground.position.z = 22; out.add(ground);
        // boulders, with snow on their backs
        const bGeo = new T.IcosahedronGeometry(1, 1);
        { const ps = bGeo.attributes.position; for (let i = 0; i < ps.count; i++) { const k = 0.78 + 0.4 * hashN(i * 3.1); ps.setXYZ(i, ps.getX(i) * k, Math.max(-0.3, ps.getY(i) * k * 0.75), ps.getZ(i) * k); } bGeo.computeVertexNormals();
          const nr = bGeo.attributes.normal, col = new Float32Array(ps.count * 3); for (let i = 0; i < ps.count; i++) { const k = smooth(0.35, 0.6, nr.getY(i)); col[i * 3] = 0.34 + 0.86 * k; col[i * 3 + 1] = 0.36 + 0.9 * k; col[i * 3 + 2] = 0.42 + 1.0 * k; } bGeo.setAttribute('color', new T.BufferAttribute(col, 3)); }
        const NB = low ? 46 : 80, boulders = new T.InstancedMesh(bGeo, paint({ vertexColors: true, color: 0xaab4cc, flatShading: true }, 0x9fb4ff, 0.12), NB), o3 = new T.Object3D(), rb = rngOf(52);
        for (let i = 0; i < NB; i++) {
          let x = (rb() - 0.5) * 120, z = 1.5 + rb() * 41;
          if (Math.abs(x) < 3.2 && z < 6) x += x < 0 ? -4 : 4;   // the way to the door stays clear
          if (x > -30 && x < -1 && z < 6.5) z += 7;              // and so do the foot of the stair and the riverbed walk to it
          const s = 0.25 + Math.pow(rb(), 2.4) * 2.2; o3.position.set(x, s * 0.12, z); o3.rotation.set(rb(), rb() * 6, rb()); o3.scale.set(s * (0.8 + rb() * 0.5), s, s * (0.8 + rb() * 0.5)); o3.updateMatrix(); boulders.setMatrixAt(i, o3.matrix);
        }
        out.add(boulders);

        // ---- The Southern Bridge: cut stone, two tiers of arches; the middle arch of the upper tier broken since 1971 ----
        const bridgeStone = stoneTex(4, 6, 3, [0.22, 0.22]);
        const bridgeMat = paint({ map: bridgeStone.map, bumpMap: bridgeStone.bump, bumpScale: 1.2, color: 0x9aa0b8 }, 0x9fb4ff, 0.14);
        const arch = (sh, a, b, yb, ys, first) => {   // along the bottom from right to left: up the right side of an opening, over it, down the left
          const c = (a + b) / 2, r = (b - a) / 2;
          if (!first) sh.lineTo(b, yb);
          sh.lineTo(b, ys);
          for (let k = 1; k <= 20; k++) { const t = k / 20 * Math.PI; sh.lineTo(c + Math.cos(t) * r, ys + Math.sin(t) * r); }
          sh.lineTo(a, yb);
        };
        const extrude = (sh, depth) => { const g = new T.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 8 }); g.rotateY(-Math.PI / 2); g.translate(depth / 2, 0, 0); return g; };
        const LOW = [[-0.6, 9.6, 6.4], [11.8, 21.2, 6.9], [23.4, 32.8, 6.9], [35.0, 44.6, 6.4]], LOW_TOP = 13.2;
        { const sh = new T.Shape(); sh.moveTo(-1.2, 0); sh.lineTo(-1.2, LOW_TOP); sh.lineTo(45.2, LOW_TOP); sh.lineTo(45.2, 0);
          LOW.slice().reverse().forEach((o) => arch(sh, o[0], o[1], 0, o[2], false)); sh.lineTo(-1.2, 0);
          solid(extrude(sh, 3.4), bridgeMat, 0, 0, 0, out); }
        const BAY = 46.4 / 7, UP_Y = 15.1, DECK = 21, bays = [];
        for (let k = 0; k < 7; k++) { const z0 = -1.2 + k * BAY; bays.push([z0 + 0.6, z0 + BAY - 0.6]); }
        const a3 = bays[3][0], b3 = bays[3][1];
        { // the north half: to the broken bay
          const sh = new T.Shape(); sh.moveTo(-1.2, LOW_TOP); sh.lineTo(-1.2, DECK); sh.lineTo(a3 + 1.3, DECK);
          [[a3 + 1.7, 20.3], [a3 + 1.1, 19.5], [a3 + 1.45, 18.6], [a3 + 0.85, 17.6], [a3 + 0.95, 16.8], [a3 + 0.4, 16.1], [a3 + 0.18, 15.5], [a3, UP_Y]].forEach((q) => sh.lineTo(q[0], q[1]));
          sh.lineTo(a3, LOW_TOP);
          for (let k = 2; k >= 0; k--) arch(sh, bays[k][0], bays[k][1], LOW_TOP, UP_Y, false);
          sh.lineTo(-1.2, LOW_TOP);
          solid(extrude(sh, 3.0), bridgeMat, 0, 0, 0, out); }
        { // the south half
          const sh = new T.Shape(); sh.moveTo(45.2, LOW_TOP); sh.lineTo(45.2, DECK); sh.lineTo(b3 - 1.1, DECK);
          [[b3 - 1.6, 20.1], [b3 - 0.9, 19.2], [b3 - 1.2, 18.1], [b3 - 0.6, 17.0], [b3 - 0.3, 16.0], [b3, UP_Y]].forEach((q) => sh.lineTo(q[0], q[1]));
          sh.lineTo(b3, LOW_TOP);
          // along the bottom toward the south end: each opening walked left to right this time
          for (let k = 4; k <= 6; k++) { const a = bays[k][0], b = bays[k][1], c = (a + b) / 2, r = (b - a) / 2; sh.lineTo(a, LOW_TOP); sh.lineTo(a, UP_Y); for (let q = 1; q <= 20; q++) { const t = Math.PI - q / 20 * Math.PI; sh.lineTo(c + Math.cos(t) * r, UP_Y + Math.sin(t) * r); } sh.lineTo(b, LOW_TOP); }
          sh.lineTo(45.2, LOW_TOP);
          solid(extrude(sh, 3.0), bridgeMat, 0, 0, 0, out); }
        // fallen stones of the broken arch, on the riverbed below it
        for (let k = 0; k < 7; k++) { const s = 0.5 + hashN(k + 40) * 0.7; const m = solid(new T.BoxGeometry(s * 1.3, s * 0.7, s), bridgeMat, (hashN(k + 9) - 0.5) * 5, s * 0.3, a3 + 1 + hashN(k + 3) * (b3 - a3 - 2), out); m.rotation.set(hashN(k) * 0.6, hashN(k + 1) * 3, hashN(k + 2) * 0.5); }
        // snow on the ledge between the tiers, on the deck and the parapets (none across the break)
        const snowMat = paint({ map: rep(snowPbr.clone(), 4, 4), color: 0xe2ebff, roughness: 0.58 }, 0xbcd0ff, 0.2);
        [-1, 1].forEach((s) => solid(new T.BoxGeometry(0.22, 0.12, 46.4), snowMat, s * 1.6, LOW_TOP + 0.06, 22, out));
        [[-1.2, a3 + 1.3], [b3 - 1.1, 45.2]].forEach(([z0, z1]) => {
          solid(new T.BoxGeometry(2.96, 0.14, z1 - z0), snowMat, 0, DECK + 0.07, (z0 + z1) / 2, out);
          [-1, 1].forEach((s) => { solid(new T.BoxGeometry(0.28, 0.9, z1 - z0 - 0.4), bridgeMat, s * 1.36, DECK + 0.45, (z0 + z1) / 2 + (z0 < 0 ? -0.2 : 0.2), out); solid(new T.BoxGeometry(0.32, 0.1, z1 - z0 - 0.4), snowMat, s * 1.36, DECK + 0.95, (z0 + z1) / 2 + (z0 < 0 ? -0.2 : 0.2), out); });
        });
        // the tower above the gorge, ashlar stone & patinated copper dome with ribs against the stars
        const towerG = new T.Group(); towerG.position.set(-16, 0, -24); out.add(towerG);
        solid(new T.CylinderGeometry(10, 14, 40, 20), paint({ color: 0x1a2034, roughness: 0.88 }), 0, 20, 0, towerG);
        solid(new T.CylinderGeometry(3.4, 3.6, 7, 24), paint({ map: stoneTex(9, 6, 4, [3, 1]).map, bumpMap: stoneTex(9, 6, 4, [3, 1]).bump, bumpScale: 0.9, roughness: 0.84, color: 0x525870 }, 0x9fb4ff, 0.12), 0, 43.5, 0, towerG);
        solid(new T.CylinderGeometry(3.75, 3.5, 0.45, 24), paint({ color: 0x3e445a, roughness: 0.82 }), 0, 47.0, 0, towerG);
        solid(new T.SphereGeometry(3.5, 24, 12, 0, TAU, 0, Math.PI / 2), paint({ map: rep(copperKit.map.clone(), 4, 2), color: 0x8ea89c, metalness: 0.72, roughness: 0.42 }, 0xffe0a0, 0.25), 0, 47.1, 0, towerG);
        for (let rb = 0; rb < 8; rb++) { const rbm = solid(new T.TorusGeometry(3.54, 0.045, 6, 20, Math.PI), paint({ color: 0x7a6234, metalness: 0.82, roughness: 0.34 }), 0, 47.1, 0, towerG); rbm.rotation.y = rb * Math.PI / 8; }
        const slit = glow(0xffc070, 0.0, null); slit.position.set(2.2, 45, 2.6); slit.scale.set(1.4, 2.6, 1); towerG.add(slit);

        // ---- The door: deeply recessed carved stone archway, patinated riveted bronze leaf, 6 machined rings & ◐ boss ----
        const ashlar = (rx, ry, seed) => {
          const t = tex(256, 256, (g, w) => {
            const im = g.createImageData(w, w), d = im.data, r = rngOf(seed);
            for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const n = fbm(x / 18 + seed, y / 18), v = 0.62 + 0.38 * n, o = (y * w + x) * 4; d[o] = 128 * v; d[o + 1] = 132 * v; d[o + 2] = 142 * v; d[o + 3] = 255; }
            g.putImageData(im, 0, 0);
            for (let i = 0; i < 260; i++) { g.strokeStyle = 'rgba(30,32,40,' + (0.08 + r() * 0.1) + ')'; g.lineWidth = 1; const x = r() * w, y = r() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3 + r() * 5, y + 6 + r() * 4); g.stroke(); }
            g.strokeStyle = 'rgba(210,222,245,0.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, w - 3); g.lineTo(w, w - 3); g.moveTo(w - 3, 0); g.lineTo(w - 3, w); g.stroke();
            g.strokeStyle = 'rgba(16,18,24,0.7)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, w - 2);
          });
          t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); return t;
        };
        const portMat = paint({ map: ashlar(1, 4, 3), bumpMap: rep(masPbr.bump.clone(), 1, 4), bumpScale: 0.95, roughness: 0.84, color: 0x8e96ac }, 0x9fb4ff, 0.14);
        const lintelMat = paint({ map: ashlar(4, 1, 7), bumpMap: rep(masPbr.bump.clone(), 4, 1), bumpScale: 0.95, roughness: 0.84, color: 0x929ab0 }, 0x9fb4ff, 0.14);
        const plinthStone = paint({ map: ashlar(2, 1, 9), bumpMap: rep(masPbr.bump.clone(), 2, 1), bumpScale: 0.85, roughness: 0.86, color: 0x767e94 }, 0x9fb4ff, 0.12);
        // Deeply recessed rusticated jambs, stepped chamfer reveal, carved corbel imposts, stone keystone & projecting cornice
        solid(new T.BoxGeometry(0.56, 2.98, 0.96), portMat, -1.26, 1.49, 0.12, out);
        solid(new T.BoxGeometry(0.56, 2.98, 0.96), portMat, 1.26, 1.49, 0.12, out);
        [-1.02, 1.02].forEach((sx) => {
          solid(new T.BoxGeometry(0.14, 2.8, 0.68), plinthStone, sx, 1.4, 0.24, out);
          solid(new T.BoxGeometry(0.68, 0.2, 1.06), plinthStone, sx * 1.24, 0.12, 0.15, out);
          solid(new T.BoxGeometry(0.66, 0.22, 1.08), plinthStone, sx * 1.24, 2.86, 0.16, out);
        });
        solid(new T.BoxGeometry(3.26, 0.64, 1.02), lintelMat, 0, 3.26, 0.12, out);
        solid(new T.BoxGeometry(3.5, 0.18, 1.18), plinthStone, 0, 3.62, 0.16, out);
        solid(new T.BoxGeometry(0.46, 0.72, 1.08), plinthStone, 0, 3.28, 0.16, out);   // projecting keystone boss
        solid(new T.BoxGeometry(3.52, 0.18, 1.36), lintelMat, 0, 0.0, 0.52, out);
        solid(new T.BoxGeometry(3.54, 0.14, 1.14), snowMat, 0, 3.74, 0.18, out);
        solid(new T.BoxGeometry(3.3, 0.06, 0.5), snowMat, 0, 0.11, 0.92, out);
        // the lintel carries the ◐, cut in the stone
        const lintelSign = tex(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(20,24,36,0.85)'; g.beginPath(); g.arc(w / 2, h / 2, 44, 0, TAU); g.lineWidth = 6; g.strokeStyle = 'rgba(20,24,36,0.85)'; g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, 44, -Math.PI / 2, Math.PI / 2, true); g.fill(); });
        const signM = solid(new T.PlaneGeometry(0.62, 0.31), new T.MeshBasicMaterial({ map: lintelSign, transparent: true, depthWrite: false }), 0, 3.28, 0.705, out); signM.renderOrder = 2;
        // behind the leaf: the warm light of the Vault, seen only as the door swings in
        const warmTex = tex(128, 192, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * 0.55, 4, w / 2, h * 0.55, h * 0.7); gr.addColorStop(0, '#d89048'); gr.addColorStop(0.5, '#7a4418'); gr.addColorStop(1, '#2a1406'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
        const warm = solid(new T.PlaneGeometry(DOOR_W, DOOR_H), new T.MeshBasicMaterial({ map: warmTex, transparent: true, opacity: 0 }), 0, DOOR_H / 2, -0.12, out);
        const warmGlow = glow(0xffa850, 0, out); warmGlow.position.set(0, 1.4, 0.4); warmGlow.scale.set(3.2, 3.6, 1);
        const warmLight = new T.PointLight(0xffb060, 0, 9, 1.6); warmLight.position.set(0, 1.4, 0.6); out.add(warmLight);
        const darkIn = solid(new T.PlaneGeometry(DOOR_W, DOOR_H), new T.MeshBasicMaterial({ color: 0x050302 }), 0, DOOR_H / 2, -0.14, out);
        // the bronze door leaf: patinated verdigris & hammered bronze, 3D raised moulding borders, rivets & strap hinges
        const bronzeTex = tex(512, 700, (g, w, h) => {
          const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#7a5a2c'); gr.addColorStop(0.5, '#8e6a34'); gr.addColorStop(1, '#5c4220'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
          const r = rngOf(23);
          for (let i = 0; i < 1400; i++) { const x = r() * w, y = r() * h, s = 1 + r() * 6; g.fillStyle = 'rgba(' + (r() < 0.5 ? '40,26,10,' : '200,160,90,') + (0.04 + r() * 0.08) + ')'; g.fillRect(x, y, s, s); }
          for (let i = 0; i < 26; i++) { const x = r() * w, y0 = r() * h * 0.6, len = 80 + r() * 300, gw = 6 + r() * 18, lg = g.createLinearGradient(0, y0, 0, y0 + len); lg.addColorStop(0, 'rgba(70,140,110,0)'); lg.addColorStop(0.3, 'rgba(70,140,110,' + (0.18 + r() * 0.2) + ')'); lg.addColorStop(1, 'rgba(70,140,110,0)'); g.fillStyle = lg; g.fillRect(x, y0, gw, len); }
          g.strokeStyle = 'rgba(30,18,6,0.8)'; g.lineWidth = 6; g.strokeRect(20, 20, w - 40, h - 40); g.lineWidth = 2.5; g.strokeRect(36, 36, w - 72, h - 72);
          g.strokeStyle = 'rgba(240,200,130,0.35)'; g.lineWidth = 1.5; g.strokeRect(23, 23, w - 40, h - 40);
          for (let i = 0; i < 24; i++) { const x = i < 12 ? 28 : w - 28, y = 60 + (i % 12) * ((h - 120) / 11); g.fillStyle = 'rgba(40,24,8,0.9)'; g.beginPath(); g.arc(x, y, 6, 0, TAU); g.fill(); g.fillStyle = 'rgba(230,190,120,0.5)'; g.beginPath(); g.arc(x - 1.5, y - 1.5, 2.5, 0, TAU); g.fill(); }
          const ry = h - RING_Y / DOOR_H * h;
          g.strokeStyle = 'rgba(30,18,6,0.7)'; g.lineWidth = 3; g.strokeRect(46, ry - 52, w - 92, 104);
          g.fillStyle = 'rgba(28,16,6,0.75)'; g.font = '600 15px Cinzel, "Times New Roman", serif'; g.textAlign = 'center';
          g.fillText('IT OPENS TO A NAME', w / 2, h - 58);
        });
        const doorPivot = new T.Group(); doorPivot.position.set(-DOOR_W / 2, 0, DOOR_Z); out.add(doorPivot);
        const doorG = new T.Group(); doorG.position.set(DOOR_W / 2, 0, 0); doorPivot.add(doorG);
        const bronzeEdge = paint({ map: rep(bronzeKit.map.clone(), 2, 2), color: 0x86622e, metalness: 0.84, roughness: 0.34, emissive: 0x120a02 }, 0xffd890, 0.25);
        const bronzeTrim = paint({ map: rep(brassKit.map.clone(), 2, 2), color: 0xaa823e, metalness: 0.88, roughness: 0.26, emissive: 0x140c02 }, 0xffd890, 0.3);
        const leafMats = [bronzeEdge, bronzeEdge, bronzeEdge, bronzeEdge, paint({ map: bronzeTex, normalMap: bronzeKit.normal, normalScale: new T.Vector2(0.4, 0.4), roughnessMap: bronzeKit.rough, color: 0xa29078, metalness: 0.8, roughness: 0.38, emissive: 0x060302 }, 0xffd8a0, 0.22), bronzeEdge];
        const leaf = solid(new T.BoxGeometry(DOOR_W, DOOR_H, 0.12), leafMats, 0, DOOR_H / 2, 0, doorG); leaf.userData.act = 'door';
        // 3D raised bronze stiles, rails, rivets & hinge straps on the bronze leaf
        [-DOOR_W / 2 + 0.08, DOOR_W / 2 - 0.08].forEach((bx) => solid(new T.BoxGeometry(0.11, DOOR_H - 0.08, 0.032), bronzeEdge, bx, DOOR_H / 2, 0.068, doorG));
        [0.08, DOOR_H - 0.08, RING_Y - 0.22, RING_Y + 0.22].forEach((by) => solid(new T.BoxGeometry(DOOR_W - 0.14, 0.075, 0.028), bronzeEdge, 0, by, 0.066, doorG));
        for (let rv = 0; rv < 10; rv++) [-DOOR_W / 2 + 0.08, DOOR_W / 2 - 0.08].forEach((bx) => solid(new T.SphereGeometry(0.016, 8, 6), bronzeTrim, bx, 0.22 + rv * 0.24, 0.084, doorG));
        [0.52, 2.18].forEach((hy) => {
          solid(new T.BoxGeometry(0.56, 0.1, 0.036), bronzeEdge, -DOOR_W / 2 + 0.28, hy, 0.07, doorG);
          solid(new T.CylinderGeometry(0.034, 0.034, 0.18, 12), bronzeTrim, -DOOR_W / 2 + 0.02, hy, 0.08, doorG);
        });
        // the six rings: machined antique brass PBR faces with 1..26 numerals + knurled outer rims + gold mark
        const ringTex = tex(512, 512, (g, w) => {
          const c = w / 2, gr = g.createRadialGradient(c * 0.8, c * 0.7, 10, c, c, c); gr.addColorStop(0, '#c49a52'); gr.addColorStop(0.6, '#9a7436'); gr.addColorStop(1, '#6a4c20'); g.fillStyle = gr; g.beginPath(); g.arc(c, c, c, 0, TAU); g.fill();
          g.strokeStyle = 'rgba(40,24,6,0.8)'; g.lineWidth = 4; g.beginPath(); g.arc(c, c, c * 0.62, 0, TAU); g.stroke();
          g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 40px Cinzel, "Times New Roman", serif';
          for (let k = 0; k < N; k++) {
            const a = k * STEP, x = c - Math.sin(a) * c * 0.8, y = c - Math.cos(a) * c * 0.8;
            g.save(); g.translate(x, y); g.rotate(-a); g.fillStyle = 'rgba(255,232,180,0.45)'; g.fillText(String(k + 1), 1.5, 1.5); g.fillStyle = 'rgba(34,20,4,0.95)'; g.fillText(String(k + 1), 0, 0); g.restore();
            const t0 = c - Math.sin(a + STEP / 2) * c * 0.93, t1 = c - Math.cos(a + STEP / 2) * c * 0.93; g.fillStyle = 'rgba(30,18,4,0.8)'; g.beginPath(); g.arc(t0, t1, 4, 0, TAU); g.fill();
          }
          for (let i = 0; i < 300; i++) { const a = Math.random() * TAU, rr = Math.random() * c * 0.6; g.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '255,230,170,' : '40,24,6,') + '0.08)'; g.fillRect(c + Math.cos(a) * rr, c + Math.sin(a) * rr, 3, 3); }
        });
        const ringFace = new T.CircleGeometry(RING_R, 48), rimGeo = new T.TorusGeometry(RING_R, 0.015, 10, 48), hubGeo = new T.CylinderGeometry(0.032, 0.038, 0.034, 24); hubGeo.rotateX(Math.PI / 2);
        const markGeo = new T.ShapeGeometry((() => { const s = new T.Shape(); s.moveTo(0, -0.018); s.lineTo(0.022, 0.016); s.lineTo(-0.022, 0.016); s.closePath(); return s; })());
        const goldMat = new T.MeshStandardMaterial({ color: 0xf6d378, metalness: 0.9, roughness: 0.2, emissive: 0x3a2808 });
        const ringObjs = [];
        for (let i = 0; i < 6; i++) {
          const g = new T.Group(); g.position.set(ringX(i), RING_Y, 0.07); doorG.add(g);
          const face = solid(ringFace, paint({ map: ringTex, color: 0xffffff, metalness: 0.62, roughness: 0.32, envMapIntensity: 0.72, emissive: 0x000000 }, 0xffe0a0, 0.14), 0, 0, 0.004, g);
          const rimMat = new T.MeshStandardMaterial({ map: brassKit.map, normalMap: brassKit.normal, roughnessMap: brassKit.rough, color: 0x9c7834, metalness: 0.86, roughness: 0.28, emissive: 0x000000 });
          solid(rimGeo, rimMat, 0, 0, 0.006, g);
          solid(hubGeo, rimMat, 0, 0, 0.02, g);
          const mark = solid(markGeo, goldMat, ringX(i), RING_Y + RING_R + 0.03, 0.068, doorG); mark.renderOrder = 3;
          const spark = glow(0xffe6a8, 0, null); spark.scale.setScalar(0.09); g.add(spark);
          const halo = glow(0xffd890, 0, null); halo.scale.setScalar(0.42); halo.position.z = 0.01; g.add(halo);
          face.userData.act = 'ring'; face.userData.i = i;
          ringObjs.push({ g, face, rimMat, spark, halo });
        }
        // the boss above the rings: machined bronze casing & gleam ◐ face
        const bossTex = tex(256, 256, (g, w) => { const c = w / 2; g.fillStyle = '#2a1a08'; g.beginPath(); g.arc(c, c, c, 0, TAU); g.fill(); g.fillStyle = '#f2d080'; g.beginPath(); g.arc(c, c, c * 0.78, Math.PI / 2, Math.PI * 1.5); g.fill(); g.strokeStyle = '#f2d080'; g.lineWidth = 8; g.beginPath(); g.arc(c, c, c * 0.78, 0, TAU); g.stroke(); });
        const bossMat = new T.MeshStandardMaterial({ map: bossTex, metalness: 0.78, roughness: 0.26, emissive: 0x000000 });
        const boss = new T.Mesh(new T.CylinderGeometry(0.1, 0.11, 0.04, 40).rotateX(Math.PI / 2), [bronzeTrim, bossMat, bossMat]);
        boss.position.set(0, BOSS_Y, 0.08); doorG.add(boss); boss.userData.act = 'boss';
        solid(new T.TorusGeometry(0.106, 0.012, 8, 36), bronzeTrim, 0, BOSS_Y, 0.086, doorG);
        const bossHalo = glow(0xffe0a0, 0, null); bossHalo.scale.setScalar(0.4); bossHalo.position.set(0, BOSS_Y, 0.12); doorG.add(bossHalo);
        const rippleMat = new T.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false });
        const ripple = solid(new T.RingGeometry(0.8, 1, 48), rippleMat, 0, 1.4, 0.075, doorG); ripple.renderOrder = 4;

        // ---- The lamp on its forged iron scroll bracket beside the door, with physical glass panes ----
        const iron = paint({ map: ironKit.map, color: 0x30343e, metalness: 0.84, roughness: 0.42 }, 0x4a3a2a, 0.22);
        solid(new T.BoxGeometry(0.16, 0.34, 0.05), iron, 1.62, 2.42, 0.36, out);
        solid(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(1.62, 2.42, 0.38), new T.Vector3(1.62, 2.46, 0.62), new T.Vector3(1.62, 2.42, 0.84)]), 16, 0.022, 8), iron, 0, 0, 0, out);
        solid(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(1.62, 2.26, 0.38), new T.Vector3(1.62, 2.38, 0.56), new T.Vector3(1.62, 2.43, 0.72)]), 14, 0.014, 6), iron, 0, 0, 0, out);
        const hook = solid(new T.TorusGeometry(0.06, 0.012, 8, 16, Math.PI * 1.4), iron, 1.62, 2.34, 0.84, out); hook.rotation.set(0, Math.PI / 2, Math.PI * 0.8);
        const lamp = new T.Group(); lamp.position.set(1.62, 2.26, 0.84); out.add(lamp);
        solid(new T.TorusGeometry(0.035, 0.008, 8, 14), bronzeTrim, 0, 0, 0, lamp);
        solid(new T.ConeGeometry(0.115, 0.11, 4), iron, 0, -0.08, 0, lamp).rotation.y = Math.PI / 4;
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; solid(new T.BoxGeometry(0.014, 0.26, 0.014), iron, Math.cos(a) * 0.075, -0.26, Math.sin(a) * 0.075, lamp); }
        solid(new T.BoxGeometry(0.17, 0.03, 0.17), iron, 0, -0.4, 0, lamp);
        const lampGlass = solid(new T.CylinderGeometry(0.062, 0.062, 0.22, 16), new T.MeshPhysicalMaterial({ color: 0xffd28c, emissive: 0xffa042, emissiveIntensity: 0.45, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.56, envMapIntensity: 1.5 }), 0, -0.26, 0, lamp);
        const flame = glow(0xffc070, 1, null); flame.scale.set(0.09, 0.15, 1); flame.position.set(0, -0.27, 0); lamp.add(flame);
        const lampHalo = glow(0xff9a40, 0.5, null); lampHalo.scale.setScalar(1.1); lampHalo.position.set(0, -0.26, 0); lamp.add(lampHalo);
        const lampLight = new T.PointLight(0xffaa5a, 1.5, 7, 1.7); lampLight.position.set(1.5, 2.0, 1.2); out.add(lampLight);

        // ---- The stair cut in the rock (STAIR): three flights of cut stone, snow on every tread, an iron hook at each turn ----
        const stairMat = paint({ map: bridgeStone.map, bumpMap: bridgeStone.bump, bumpScale: 1.1, color: 0x868ca2 }, 0x9fb4ff, 0.12);
        // the faces of the cut (the ends of the extrusion): the grey rock of the gorge, banded, the stone of the treads at their edges
        const cutTex = rockTex.clone(); cutTex.needsUpdate = true; cutTex.wrapS = cutTex.wrapT = T.RepeatWrapping; cutTex.repeat.set(0.09, 0.09); own.push(cutTex);
        const cutRock = paint({ map: cutTex, bumpMap: rep(alpinePbr.clone(), 0.25, 0.25), bumpScale: 0.9, roughness: 0.9, color: 0xa4aabd }, 0x9fb4ff, 0.12);
        const treads = [];
        const flight = (f, from, to) => {   // the profile of a flight in (x, y), cut into the face and extruded out of it along z
          const n = Math.round((f.ya - f.yb) / 0.2), pts = [[from, 0], [from, f.ya]];
          for (let k = 0; k < n; k++) {
            const x0 = f.xa + (f.xb - f.xa) * k / n, x1 = f.xa + (f.xb - f.xa) * (k + 1) / n, y = f.ya - (f.ya - f.yb) * k / n;
            pts.push([x0, y], [x1, y]); treads.push([x0, x1, y, f.zb, f.za]);
          }
          if (to !== f.xb) pts.push([f.xb, f.yb], [to, f.yb]);
          pts.push([to, 0]);
          const ok = pts.filter((q, i) => !i || Math.abs(q[0] - pts[i - 1][0]) + Math.abs(q[1] - pts[i - 1][1]) > 1e-6);
          const sh = new T.Shape(); sh.moveTo(ok[0][0], ok[0][1]); ok.slice(1).forEach((q) => sh.lineTo(q[0], q[1]));
          const g = new T.ExtrudeGeometry(sh, { depth: f.zb - f.za, bevelEnabled: false }); g.translate(0, 0, f.za);
          solid(g, [cutRock, stairMat], 0, 0, 0, out);
        };
        flight(STAIR.f1, STAIR.f1.top, STAIR.f1.xb);
        treads.push([STAIR.f1.top, STAIR.f1.xa, STAIR.f1.ya, STAIR.f1.zb, STAIR.f1.za]);
        flight(STAIR.f2, STAIR.f2.land, STAIR.f3.land);
        treads.push([STAIR.f2.land, STAIR.f2.xa, STAIR.f2.ya, STAIR.f2.zb, STAIR.f2.za], [STAIR.f3.land, STAIR.f2.xb, STAIR.f2.yb, STAIR.f3.zb, STAIR.f3.za]);
        flight(STAIR.f3, STAIR.f3.land, STAIR.f3.xb);
        const stepGeo = new T.BoxGeometry(1, 1, 1), stairSnow = new T.InstancedMesh(stepGeo, snowMat, treads.length), s3 = new T.Object3D();
        treads.forEach(([x0, x1, y, zf, za], i) => { const dz = Math.min(5.4, zf - za) - 0.08; s3.position.set((x0 + x1) / 2, y + 0.022, zf - 0.04 - dz / 2); s3.scale.set(Math.abs(x1 - x0) - 0.05, 0.045, dz); s3.updateMatrix(); stairSnow.setMatrixAt(i, s3.matrix); });
        out.add(stairSnow);
        STAIR.hooks.forEach(([hx, hy, hz, foot]) => {
          solid(new T.BoxGeometry(0.07, hy + 0.2 - foot, 0.07), iron, hx, (foot + hy + 0.2) / 2, hz - 0.55, out);
          solid(new T.BoxGeometry(0.035, 0.035, 0.6), iron, hx, hy + 0.15, hz - 0.27, out);
          solid(new T.TorusGeometry(0.06, 0.012, 8, 16, Math.PI * 1.4), iron, hx, hy + 0.08, hz, out).rotation.set(0, Math.PI / 2, Math.PI * 0.8);
        });
        // the man in the mask, seen only from behind, going down ahead of them: the same woven cloak and hood as on the terrace of
        // Station 31 (the mask stayed on the pedestal there), dark against his own lamp
        const cloakTex = SC.tex.cloth(0x0b0d15, 0x06080e, 4, 31); own.push(cloakTex);
        const cloakMat = paint({ map: rep(cloakTex, 3, 3), color: 0x6a7288, roughness: 0.9, side: T.DoubleSide, transparent: true, opacity: 0 }, 0x7c98e8, 0.12);
        const walker = new T.Group(); walker.visible = false; walker.scale.setScalar(0.9); out.add(walker);
        const fold = (th, u) => ({ r: 1 + 0.055 * Math.sin(th * 9 + u * 2) * (1 - u * 0.7) + 0.025 * Math.sin(th * 4 + 1), y: u < 0.05 ? 0.012 * Math.sin(th * 9) : 0 });
        walker.add(new T.Mesh(SC.foldedLathe([[0.48, 0], [0.46, 0.05], [0.39, 0.45], [0.32, 0.95], [0.28, 1.3], [0.3, 1.5], [0.25, 1.62], [0.12, 1.7]], 40, fold), cloakMat));
        walker.add(new T.Mesh(SC.foldedLathe([[0.11, 1.73], [0.21, 1.71], [0.31, 1.63], [0.36, 1.5], [0.375, 1.34], [0.37, 1.24]], 40, (th, u) => ({ r: 1 + 0.035 * Math.sin(th * 8), y: u > 0.8 ? -0.03 * (0.5 + 0.5 * Math.cos(th * 12)) : 0 })), cloakMat));
        const hoodM = solid(new T.SphereGeometry(0.2, 24, 16, Math.PI / 2 + 0.78, TAU - 1.56, 0, Math.PI * 0.86), cloakMat, 0, 1.88, -0.03, walker); hoodM.scale.set(1, 1.14, 1.12);
        solid(new T.CylinderGeometry(0.09, 0.13, 0.16, 12), cloakMat, 0, 1.68, 0, walker);

        // snow, falling slowly, in a box that travels with the camera
        const NSN = low ? 380 : 800, snowPos = new Float32Array(NSN * 3), snowSeed = [];
        for (let i = 0; i < NSN; i++) snowSeed.push([Math.random() * 16 - 8, Math.random() * 10, Math.random() * 16 - 8, 0.5 + Math.random()]);
        const snowGeo = new T.BufferGeometry(); snowGeo.setAttribute('position', new T.BufferAttribute(snowPos, 3));
        const snow = new T.Points(snowGeo, new T.PointsMaterial({ map: glowTex, size: 0.06, color: 0xdfe8ff, transparent: true, opacity: 0.8, depthWrite: false, fog: true }));
        snow.frustumCulled = false; out.add(snow);
        const breath = glow(0xc8d6ff, 0, out); breath.scale.setScalar(0.5);

        // ================================ INSIDE: the Vault of the Grand Eclipse =================================
        const vin = new T.Scene();
        vin.background = new T.Color(0x0c0704);
        vin.fog = new T.Fog(0x0c0704, 7, 16);
        vin.add(new T.HemisphereLight(0x6a4a30, 0x100804, 0.25));
        if (SC.env) SC.env(renderer, vin, { mode: 'vault' });
        const VW = 2.5, VD = 6, VH = 3.4;
        const warmStone = ashlar(1, 1, 11), floorTex = ashlar(1, 1, 19);
        const wallMat = paint({ map: warmStone, bumpMap: masPbr.bump, bumpScale: 0.9, roughness: 0.85, color: 0xc89a70 }, 0xffb878, 0.08);
        const floorMat = paint({ map: floorTex, bumpMap: masPbr.bump, bumpScale: 0.65, roughness: 0.62, color: 0x8a6a50 }, 0xffb878, 0.08);
        const blocks = (geo, w, h, bw, bh) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / bw, uv.getY(i) * h / bh); return geo; };
        const cedarTex = SC.tex.wood(0x7a4426, 52), cedar = paint({ map: cedarTex, color: 0xb87a50, roughness: 0.52 }, 0xffc080, 0.14), cedarDark = paint({ map: cedarTex, color: 0x7a4a2c, roughness: 0.58 }, 0xffc080, 0.12);
        const giltTrim = paint({ map: brassKit.map, color: 0xcfa44e, metalness: 0.88, roughness: 0.24, emissive: 0x2a1a04 }, 0xffe0a0, 0.35);
        const floorM = new T.Mesh(blocks(new T.PlaneGeometry(VW * 2, VD), VW * 2, VD, 0.8, 0.8), floorMat); floorM.rotation.x = -Math.PI / 2; floorM.position.set(0, 0, -VD / 2); vin.add(floorM);
        const wall = (w, h, x, y, z, ry) => { const m = new T.Mesh(blocks(new T.PlaneGeometry(w, h), w, h, 0.7, 0.42), wallMat); m.position.set(x, y, z); m.rotation.y = ry; vin.add(m); return m; };
        wall(VW * 2, VH, 0, VH / 2, -VD, 0);
        wall(VD, VH, -VW, VH / 2, -VD / 2, Math.PI / 2);
        wall(VD, VH, VW, VH / 2, -VD / 2, -Math.PI / 2);
        wall(VW - DOOR_W / 2, VH, -(VW + DOOR_W / 2) / 2, VH / 2, 0, Math.PI);
        wall(VW - DOOR_W / 2, VH, (VW + DOOR_W / 2) / 2, VH / 2, 0, Math.PI);
        wall(DOOR_W, VH - DOOR_H, 0, DOOR_H + (VH - DOOR_H) / 2, 0, Math.PI);
        solid(new T.PlaneGeometry(DOOR_W, DOOR_H), new T.MeshBasicMaterial({ color: 0x0a1230, fog: false }), 0, DOOR_H / 2, 0.3, vin).rotation.y = Math.PI;
        // carved stone corner pilasters & wainscot cedar baseboard
        [[-VW + 0.14, -VD + 0.14], [VW - 0.14, -VD + 0.14], [-VW + 0.14, -0.14], [VW - 0.14, -0.14]].forEach(([px, pz]) => solid(new T.BoxGeometry(0.28, VH, 0.28), wallMat, px, VH / 2, pz, vin));
        solid(new T.BoxGeometry(VW * 2, 0.14, 0.08), cedarDark, 0, 0.07, -VD + 0.04, vin);
        [-VW + 0.04, VW - 0.04].forEach((wx2) => solid(new T.BoxGeometry(0.08, 0.14, VD), cedarDark, wx2, 0.07, -VD / 2, vin));
        // coffered cedar ceiling, gilt tondo rim with brass star studs
        solid(new T.BoxGeometry(VW * 2, 0.05, VD), cedarDark, 0, VH + 0.02, -VD / 2, vin);
        for (let k = 0; k <= 6; k++) { const z = -k; solid(new T.BoxGeometry(VW * 2, 0.16, 0.12), cedar, 0, VH - 0.08, z, vin); }
        for (let k = -2; k <= 2; k++) solid(new T.BoxGeometry(0.12, 0.16, VD), cedar, k * 1.25, VH - 0.08, -VD / 2, vin);
        const TONDO = [0, VH - 0.17, -3.1], TONDO_R = 1.05;
        const tondoCv = document.createElement('canvas'); tondoCv.width = tondoCv.height = 1024;
        const tondoTex = new T.CanvasTexture(tondoCv); tondoTex.encoding = T.sRGBEncoding; own.push(tondoTex);
        const tondo = new T.Mesh(new T.CircleGeometry(TONDO_R, 64), new T.MeshBasicMaterial({ map: tondoTex, color: 0xffffff, toneMapped: false }));
        tondo.rotation.x = Math.PI / 2; tondo.position.set(TONDO[0], TONDO[1], TONDO[2]); tondo.userData.act = 'sky'; vin.add(tondo);
        const tondoRim = new T.Mesh(new T.TorusGeometry(TONDO_R, 0.038, 10, 72), giltTrim); tondoRim.rotation.x = Math.PI / 2; tondoRim.position.set(TONDO[0], TONDO[1] - 0.01, TONDO[2]); vin.add(tondoRim);
        for (let st = 0; st < 12; st++) { const a = st * TAU / 12; solid(new T.SphereGeometry(0.02, 8, 6), giltTrim, TONDO[0] + Math.cos(a) * (TONDO_R + 0.04), TONDO[1] - 0.015, TONDO[2] + Math.sin(a) * (TONDO_R + 0.04), vin); }
        // turned cedar lectern, pebbled burgundy leather Book of Seekers with gilt corner fittings & sculpted clasp
        const LECT = [0, 0, -3.55];
        solid(new T.BoxGeometry(0.74, 0.1, 0.54), cedarDark, LECT[0], 0.05, LECT[2], vin);
        solid(new T.BoxGeometry(0.62, 0.06, 0.44), cedar, LECT[0], 0.12, LECT[2], vin);
        solid(lathe([[0.15, 0.14], [0.11, 0.22], [0.078, 0.45], [0.105, 0.56], [0.072, 0.68], [0.092, 0.92], [0.13, 1.0]], 20), cedar, LECT[0], 0, LECT[2], vin);
        const top = new T.Group(); top.position.set(LECT[0], 1.02, LECT[2]); top.rotation.x = 0.42; vin.add(top);
        solid(new T.BoxGeometry(0.78, 0.04, 0.56), cedar, 0, 0, 0, top);
        solid(new T.BoxGeometry(0.78, 0.04, 0.04), cedarDark, 0, 0.03, 0.27, top);
        solid(new T.BoxGeometry(0.78, 0.014, 0.018), giltTrim, 0, 0.052, 0.27, top);
        const bookCv = document.createElement('canvas'); bookCv.width = 1024; bookCv.height = 640;
        const bookTex = new T.CanvasTexture(bookCv); bookTex.encoding = T.sRGBEncoding; own.push(bookTex);
        const leather = paint({ map: leatherBurg, color: 0x5c1c12, roughness: 0.48, clearcoat: 0.18, clearcoatRoughness: 0.45 }), endpaper = new T.MeshStandardMaterial({ color: 0xb8a074, roughness: 0.85 });
        const bookBlock = solid(new T.BoxGeometry(0.66, 0.05, 0.46), paint({ color: 0xe8d8b0, roughness: 0.78 }), 0, 0.045, 0, top);
        const spread = solid(new T.PlaneGeometry(0.66, 0.42), new T.MeshBasicMaterial({ map: bookTex, color: 0xfff4dc, toneMapped: false }), 0, 0.072, 0, top); spread.rotation.x = -Math.PI / 2; spread.visible = false; spread.userData.act = 'book';
        const coverPivot = new T.Group(); coverPivot.position.set(-0.335, 0.075, 0); top.add(coverPivot);
        const cover = solid(new T.BoxGeometry(0.68, 0.016, 0.48), [leather, leather, leather, endpaper, leather, leather], 0.335, 0, 0, coverPivot); cover.userData.act = 'book';
        const coverTex = tex(512, 360, (g, w, h) => { g.fillStyle = '#5a1e14'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9a24a'; g.lineWidth = 6; g.strokeRect(24, 24, w - 48, h - 48); g.fillStyle = '#d8b25a'; g.beginPath(); g.arc(w / 2, h / 2 - 20, 46, Math.PI / 2, Math.PI * 1.5); g.fill(); g.lineWidth = 5; g.beginPath(); g.arc(w / 2, h / 2 - 20, 46, 0, Math.PI * 2); g.stroke(); g.font = '600 30px Cinzel, serif'; g.textAlign = 'center'; g.fillText('THE BOOK OF SEEKERS', w / 2, h - 70); });
        const coverFace = solid(new T.PlaneGeometry(0.64, 0.45), new T.MeshBasicMaterial({ map: coverTex, color: 0xd8c8b8 }), 0.335, 0.0095, 0, coverPivot); coverFace.rotation.x = -Math.PI / 2; coverFace.userData.act = 'book';
        [[-0.31, -0.21], [0.31, -0.21], [-0.31, 0.21], [0.31, 0.21]].forEach(([cx, cz]) => solid(new T.BoxGeometry(0.05, 0.02, 0.05), giltTrim, 0.335 + cx, 0.002, cz, coverPivot));
        const claspM = solid(new T.BoxGeometry(0.065, 0.032, 0.11), giltTrim, 0.33, 0.06, 0.0, top); claspM.position.set(0.33, 0.06, 0); claspM.userData.act = 'book';
        const bookLight = new T.PointLight(0xffc888, 0.0, 2.4, 1.6); bookLight.position.set(0, 1.6, -3.1); vin.add(bookLight);
        // founders' arched stone niches with classical LatheGeometry brass oil lamps
        const oilBowlGeo = lathe([[0.001, 0], [0.068, 0], [0.078, 0.018], [0.048, 0.038], [0.072, 0.064], [0.045, 0.078], [0.001, 0.08]], 20);
        const niches = [-1.5, 0, 1.5].map((x) => {
          solid(new T.BoxGeometry(0.54, 0.66, 0.06), new T.MeshBasicMaterial({ color: 0x140a04 }), x, 1.95, -VD + 0.03, vin);
          [-0.29, 0.29].forEach((nx) => solid(new T.BoxGeometry(0.08, 0.72, 0.14), wallMat, x + nx, 1.95, -VD + 0.07, vin));
          solid(new T.BoxGeometry(0.68, 0.1, 0.16), wallMat, x, 2.32, -VD + 0.08, vin);
          solid(new T.BoxGeometry(0.58, 0.06, 0.24), cedar, x, 1.64, -VD + 0.12, vin);
          const lampG = new T.Group(); lampG.position.set(x, 1.68, -VD + 0.15); vin.add(lampG);
          solid(oilBowlGeo, giltTrim, 0, 0, 0, lampG);
          solid(new T.CylinderGeometry(0.012, 0.016, 0.05, 8), giltTrim, 0.06, 0.065, 0, lampG).rotation.z = -1.1;
          const f = glow(0xffc070, 0, null); f.scale.set(0.07, 0.13, 1); f.position.set(0.08, 0.11, 0); lampG.add(f);
          const h = glow(0xff9a40, 0, null); h.scale.setScalar(0.7); h.position.set(0.08, 0.11, 0.05); lampG.add(h);
          const l = new T.PointLight(0xffa860, 0, 6, 1.4); l.position.set(x, 1.9, -VD + 0.6); vin.add(l);
          return { f, h, l };
        });
        // Hermes's floor lantern in 3D brass & iron beside the door, cradling hLamp / hHalo
        const hFloorLantern = new T.Group(); hFloorLantern.position.set(0.55, 0, -0.5); vin.add(hFloorLantern);
        solid(new T.CylinderGeometry(0.11, 0.12, 0.04, 8), bronzeEdge, 0, 0.02, 0, hFloorLantern);
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; solid(new T.BoxGeometry(0.014, 0.28, 0.014), bronzeEdge, Math.cos(a) * 0.082, 0.18, Math.sin(a) * 0.082, hFloorLantern); }
        solid(new T.ConeGeometry(0.13, 0.1, 4), bronzeEdge, 0, 0.36, 0, hFloorLantern).rotation.y = Math.PI / 4;
        const hLamp = glow(0xffc070, 0.9, vin); hLamp.position.set(0.55, 0.2, -0.5); hLamp.scale.set(0.12, 0.2, 1);
        const hHalo = glow(0xff9a40, 0.4, vin); hHalo.position.set(0.55, 0.22, -0.45); hHalo.scale.setScalar(1.2);
        const hLight = new T.PointLight(0xffa860, 1.15, 6.2, 1.6); hLight.position.set(0.55, 0.8, -0.6); vin.add(hLight);
        // the cedar shelf on the east wall with corbel brackets: the letter and the envelope, leaning on the stone
        solid(new T.BoxGeometry(0.36, 0.05, 1.6), cedar, VW - 0.18, 1.0, -3.95, vin);
        [-3.4, -4.5].forEach((cz) => solid(new T.BoxGeometry(0.28, 0.16, 0.08), cedarDark, VW - 0.14, 0.9, cz, vin));
        const letterTex = tex(256, 340, (g, w, h) => { g.fillStyle = '#efe2c2'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,96,60,0.4)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, h * 0.36); g.lineTo(w, h * 0.36); g.moveTo(0, h * 0.68); g.lineTo(w, h * 0.68); g.stroke(); g.fillStyle = '#7a1a12'; g.beginPath(); g.arc(w / 2, h * 0.5, 30, 0, TAU); g.fill(); g.fillStyle = '#e2b860'; g.beginPath(); g.arc(w / 2, h * 0.5, 17, Math.PI / 2, Math.PI * 1.5); g.fill(); g.strokeStyle = '#e2b860'; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, h * 0.5, 17, 0, TAU); g.stroke(); });
        const envTex = tex(340, 240, (g, w, h) => { g.fillStyle = '#e6d6b2'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(110,86,50,0.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, h * 0.55); g.lineTo(w, 0); g.stroke(); g.fillStyle = '#141010'; g.beginPath(); g.arc(w / 2, h * 0.55, 26, 0, TAU); g.fill(); g.fillStyle = '#d8b25a'; g.beginPath(); g.arc(w / 2, h * 0.55, 15, Math.PI / 2, Math.PI * 1.5); g.fill(); g.fillStyle = 'rgba(40,28,14,0.85)'; g.font = 'italic 24px "EB Garamond", Georgia, serif'; g.textAlign = 'center'; g.fillText('To be opened on the day.', w / 2, h - 26); });
        const letterM = solid(new T.PlaneGeometry(0.24, 0.32), new T.MeshBasicMaterial({ map: letterTex, color: 0xe8dcc8 }), VW - 0.1, 1.19, -3.6, vin); letterM.rotation.set(0, -Math.PI / 2, 0); letterM.rotateX(-0.12); letterM.userData.act = 'letter';
        const envM = solid(new T.PlaneGeometry(0.34, 0.24), new T.MeshBasicMaterial({ map: envTex, color: 0xe8dcc8 }), VW - 0.1, 1.15, -4.3, vin); envM.rotation.set(0, -Math.PI / 2, 0); envM.rotateX(-0.12); envM.userData.act = 'envelope';
        // the cedar table on the west wall (turned legs + gimbal cradle) and the polished brass Meridian Dial
        solid(new T.BoxGeometry(0.5, 0.05, 1.3), cedar, -VW + 0.3, 0.86, -3.95, vin);
        const legGeoV = lathe([[0.025, 0], [0.036, 0.12], [0.02, 0.38], [0.038, 0.56], [0.022, 0.72], [0.03, 0.86]], 12);
        [[-0.55], [0.55]].forEach(([dz]) => [-0.15, 0.15].forEach((dx) => solid(legGeoV, cedarDark, -VW + 0.3 + dx, 0, -3.95 + dz, vin)));
        const dialTex = tex(256, 256, (g, w) => { const c = w / 2, gr = g.createRadialGradient(c * 0.7, c * 0.6, 4, c, c, c); gr.addColorStop(0, '#fff2cc'); gr.addColorStop(0.35, '#d8b26a'); gr.addColorStop(1, '#6a4c20'); g.fillStyle = gr; g.beginPath(); g.arc(c, c, c, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,240,200,0.5)'; g.lineWidth = 3; g.beginPath(); g.arc(c, c, c - 6, 0, TAU); g.stroke(); });
        const dial = solid(new T.CircleGeometry(0.22, 48), new T.MeshPhysicalMaterial({ map: dialTex, color: 0xffffff, metalness: 0.86, roughness: 0.16, clearcoat: 0.7, clearcoatRoughness: 0.12, envMapIntensity: 1.4 }), -VW + 0.32, 1.12, -3.95, vin); dial.rotation.y = Math.PI / 2; dial.userData.act = 'glass';
        solid(new T.TorusGeometry(0.22, 0.014, 8, 44), giltTrim, -VW + 0.32, 1.12, -3.95, vin).rotation.y = Math.PI / 2;
        solid(new T.TorusGeometry(0.25, 0.01, 6, 36, Math.PI), bronzeEdge, -VW + 0.32, 1.12, -3.95, vin).rotation.set(Math.PI, Math.PI / 2, 0);
        solid(new T.BoxGeometry(0.12, 0.06, 0.22), cedarDark, -VW + 0.32, 0.91, -3.95, vin);
        const dialGlint = glow(0xfff0c8, 0, vin); dialGlint.position.set(-VW + 0.36, 1.18, -3.97); dialGlint.scale.setScalar(0.3);
        // a few motes of dust in the lamplight
        const ND = low ? 40 : 90, dustPos = new Float32Array(ND * 3), dustSeed = [];
        for (let i = 0; i < ND; i++) dustSeed.push([(Math.random() - 0.5) * 4, Math.random() * 3, -0.5 - Math.random() * 5, 0.5 + Math.random()]);
        const dustGeo = new T.BufferGeometry(); dustGeo.setAttribute('position', new T.BufferAttribute(dustPos, 3));
        const dust = new T.Points(dustGeo, new T.PointsMaterial({ map: glowTex, size: 0.018, color: 0xffd8a0, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        dust.frustumCulled = false; vin.add(dust);

        let fx = null;
        try {
          if (window.EclipseFX) fx = window.EclipseFX.kit(renderer, out, null, {
            env: { mode: 'alpine' },
            look: { bloom: 0.62, threshold: 0.86, knee: 0.18, vignette: 0.55, grain: 0.035, ca: 0.04, sat: 1.04, contrast: 1.08, gain: [1.0, 1.0, 1.04], shade: 0.16, shadeColor: [0.2, 0.26, 0.5] },
            printsOn: false, ambient: null, idle: 0, stepDust: false, maxDust: 8, maxSparks: 160, sparkColor: 0xffe2a8
          });
        } catch (e) { fx = null; }
        const w = {
          T, renderer, camera, out, vin, low, own, fx, doorPivot, doorG, leaf, ringObjs, boss, bossHalo, ripple, warm, warmGlow, warmLight, darkIn,
          lamp, flame, lampHalo, lampLight, lampGlass, snow, snowPos, snowSeed, breath, slit, walker, cloakMat,
          tondo, tondoCv, tondoTex, tondoRim, TONDO, TONDO_R, top, spread, coverPivot, claspM, bookCv, bookTex, bookLight, niches, hLamp, hHalo, hLight, dial, dialGlint, dust, dustPos, dustSeed, letterM, envM,
          ray: new T.Raycaster(), v2: new T.Vector2(), v3: new T.Vector3(), cam: { p: null, l: null }, skyDrawn: -1
        };
        w.drawBook = () => drawBook(w);
        drawBook(w); drawTondo(w, 0);
        return w;
      }
      // the open book: the left page with the Order's ◐; on the right, the three lines, and her name on the last when it is signed
      function drawBook(w) {
        const cv = w.bookCv, g = cv.getContext('2d'), W2 = cv.width, H = cv.height;
        const paper = g.createLinearGradient(0, 0, W2, 0); paper.addColorStop(0, '#d8c494'); paper.addColorStop(0.47, '#f0e2bc'); paper.addColorStop(0.5, '#b8a274'); paper.addColorStop(0.53, '#f0e2bc'); paper.addColorStop(1, '#d8c494');
        g.fillStyle = paper; g.fillRect(0, 0, W2, H);
        g.fillStyle = 'rgba(70,40,14,0.9)'; g.textAlign = 'center'; g.font = '600 34px Cinzel, "Times New Roman", serif'; g.fillText('THE BOOK', W2 * 0.25, 170); g.fillText('OF SEEKERS', W2 * 0.25, 214);
        g.beginPath(); g.arc(W2 * 0.25, 330, 52, Math.PI / 2, Math.PI * 1.5); g.fill(); g.lineWidth = 5; g.strokeStyle = 'rgba(70,40,14,0.9)'; g.beginPath(); g.arc(W2 * 0.25, 330, 52, 0, Math.PI * 2); g.stroke();
        g.font = 'italic 26px "EB Garamond", Georgia, serif'; g.fillText('The Eclipse Order · 22:22', W2 * 0.25, 470);
        g.textAlign = 'left'; g.font = 'italic 34px "EB Garamond", Georgia, serif'; g.fillStyle = 'rgba(96,58,16,0.95)';
        const lx = W2 * 0.56, rows = [180, 290, 400];
        g.strokeStyle = 'rgba(120,90,50,0.45)'; g.lineWidth = 1.5; rows.forEach((y) => { g.beginPath(); g.moveTo(lx, y + 12); g.lineTo(W2 - 40, y + 12); g.stroke(); });
        g.fillText('Hermes · surveyor · 1970', lx, rows[0]);
        g.fillText('Aurelia · keeper of the charts · 1970', lx, rows[1]);
        g.font = '600 30px Cinzel, serif'; g.fillText('◐', lx, rows[2]);
        const sig = get(KEYS.sig);
        if (sig) {
          const tail = () => { g.font = 'italic 30px "EB Garamond", Georgia, serif'; g.fillStyle = 'rgba(96,58,16,0.95)'; g.fillText('· keeper · 2026', W2 - 230, rows[2] + 2); w.bookTex.needsUpdate = true; };
          if (sig.indexOf('data:image') === 0) {
            const im = new Image();
            im.onload = () => { const h = 84, ww = Math.min(W2 - lx - 300, im.width / im.height * h); g.drawImage(im, lx + 44, rows[2] - h + 18, ww, h); tail(); };
            im.src = sig;
          } else { g.font = 'italic 44px "EB Garamond", Georgia, serif'; g.fillStyle = 'rgba(30,20,8,0.95)'; g.fillText('Silvia', lx + 50, rows[2]); tail(); }
        }
        w.bookTex.needsUpdate = true;
      }
      // the lapis of the ceiling: gold stars; once she has signed, her figure is drawn into it, joined line by line, with her name
      function drawTondo(w, k) {
        const cv = w.tondoCv, g = cv.getContext('2d'), S = cv.width, c = S / 2, r = rngOf(1971);
        // seen from below, the canvas as it is already puts the top of the drawing away from the door (a flip here wrote her
        // name upside down, above the figure, and turned the shield over: frames of 8-12)
        g.setTransform(1, 0, 0, 1, 0, 0);
        const gr = g.createRadialGradient(c, c * 0.9, 10, c, c, c); gr.addColorStop(0, '#24407e'); gr.addColorStop(0.7, '#142a5c'); gr.addColorStop(1, '#0a1838'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
        for (let i = 0; i < 260; i++) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '180,200,255,' : '30,50,110,') + (0.05 + r() * 0.1) + ')'; g.beginPath(); g.arc(r() * S, r() * S, 3 + r() * 16, 0, Math.PI * 2); g.fill(); }
        for (let i = 0; i < 140; i++) { const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * c * 0.95, s = 2 + r() * 5; g.fillStyle = 'rgba(230,196,110,' + (0.4 + r() * 0.5) + ')'; star(g, c + Math.cos(a) * rr, c + Math.sin(a) * rr, s); }
        g.strokeStyle = 'rgba(214,176,90,0.7)'; g.lineWidth = 6; g.beginPath(); g.arc(c, c, c - 8, 0, Math.PI * 2); g.stroke();
        if (k > 0) {
          const T = TONES[tone()], pt = (q) => [c + q[0] * c * 0.62, c * 0.88 - q[1] * c * 0.62];
          const segs = []; T.lines.forEach((run) => { for (let i = 0; i + 1 < run.length; i++) segs.push([run[i], run[i + 1]]); });
          const ks = clamp(k * 1.25, 0, 1) * segs.length;
          g.strokeStyle = 'rgba(253,230,138,0.95)'; g.lineWidth = 7; g.lineCap = 'round'; g.shadowColor = 'rgba(255,230,150,0.9)'; g.shadowBlur = 18;
          segs.forEach((s, i) => { const u = clamp(ks - i, 0, 1); if (u <= 0) return; const a = pt(T.stars[s[0]]), b = pt(T.stars[s[1]]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u); g.stroke(); });
          T.stars.forEach((q) => { const p = pt(q); g.fillStyle = '#fff6d0'; star(g, p[0], p[1], 10 + q[2] * 6); });
          g.shadowBlur = 0;
          const nk = clamp((k - 0.7) / 0.3, 0, 1);
          if (nk > 0) { g.globalAlpha = nk; g.fillStyle = '#fde68a'; g.shadowColor = 'rgba(255,220,130,0.9)'; g.shadowBlur = 20; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'italic 120px "EB Garamond", Georgia, serif'; g.fillText('Silvia', c, S * 0.84); g.shadowBlur = 0; g.globalAlpha = 1; }
        }
        g.setTransform(1, 0, 0, 1, 0, 0);
        w.tondoTex.needsUpdate = true;
      }
      function star(g, x, y, s) { g.beginPath(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 - Math.PI / 2, rr = i % 2 ? s * 0.42 : s; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }

      // ---- The camera ----
      const portrait = () => (W && W.camera.aspect < 1);
      // a box of w × h (metres) round a point, seen straight on from +z
      function fitBox(cx, cy, cz, w, h, lift) {
        const cam = W.camera, tv = Math.tan(cam.fov * Math.PI / 360), a = cam.aspect || 1.4;
        const d = Math.max(h / 2 / tv, w / 2 / (tv * a));
        return { p: [cx, cy + (lift || 0), cz + d], l: [cx, cy, cz] };
      }
      function viewOf(key) {
        const pt = portrait();
        if (key === 'door') return fitBox(0.3, 1.62, 0.2, pt ? 2.9 : 3.6, pt ? 3.6 : 3.4, 0.25);
        // a phone held sideways leaves a short, very wide stage: frame lower and taller, or the number plates under the rings
        // fall behind the subtitle and the place label at the bottom
        if (key === 'rings') return W.camera.aspect > 2.2 ? fitBox(0, 1.36, 0.24, 2.12, 1.3, 0.06) : fitBox(0, 1.44, 0.24, 2.12, 1.05, 0.06);
        if (key === 'stair') return { p: [-15.5, treadY(STAIR.f3, -15.5) + 1.62, 3.4], l: [0, 4.6, 7] };
        if (key === 'room') return { p: [0, 1.62, pt ? 0.25 : 0.2], l: [0, 1.6, -3.6] };
        if (key === 'book') return { p: [0, 1.82, -2.62], l: [0, 1.06, -3.55] };
        if (key === 'sky') return { p: [0, 1.4, pt ? -1.0 : -1.35], l: [0, 3.3, -3.12] };
        if (key === 'shelf') return { p: [0.85, 1.5, -3.95], l: [2.4, 1.16, -3.95] };
        if (key === 'dial') return { p: [-0.9, 1.4, -3.95], l: [-2.2, 1.12, -3.95] };
        return { p: [0, 1.6, 3], l: [0, 1.4, 0] };
      }
      function placeCamera(dt) {
        const cam = W.camera, c = W.cam, cf = cine && cine.active ? cine.frame(dt) : null;
        let p, l, snap = false;
        if (cf) {
          p = cf.p; l = cf.l; snap = true;
          // first person on the stair: the step of a man going down, a little sway
          if (descending() && view.shot > 0) { const s = (view.filmT || 0) * 7.4; p[1] += Math.sin(s) * 0.03 - 0.015; p[2] += Math.sin(s * 0.5) * 0.02; }
        }
        else { const s = viewOf(view.camKey); p = s.p; l = s.l; if (view.snapNext || reduced()) { snap = true; view.snapNext = false; } }
        if (!c.p || snap) { c.p = p.slice(); c.l = l.slice(); }
        else { const k = 1 - Math.exp(-dt * 2.2); for (let i = 0; i < 3; i++) { c.p[i] += (p[i] - c.p[i]) * k; c.l[i] += (l[i] - c.l[i]) * k; } }
        const fov = view.scene === 'in' ? (cam.aspect < 1 ? 74 : 60) : (descending() || (still && view.camKey === 'stair')) ? (cam.aspect < 1 ? 70 : 56) : (cam.aspect < 1 ? 56 : 42);
        if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
        cam.position.set(c.p[0], c.p[1], c.p[2]);
        cam.lookAt(c.l[0], c.l[1], c.l[2]);
        cam.updateMatrixWorld();
      }
      // ---- The descent: where his lamp is, shot by shot (on its hook, or in his hand, going down ahead of them) ----
      const descending = () => !!(cine && cine.active && view.film === 'open' && view.shot >= 0 && view.shot < DESCENT_N);
      const mixP = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
      function lampPlan(shot, st) {
        const H1 = STAIR.hooks[0], H2 = STAIR.hooks[1], f2 = STAIR.f2, hand2 = (x) => [x, treadY(f2, x) + 1.0, 1.9];
        if (shot === 0) return { p: H1, fig: 0 };
        // the first turn: the lamp waits on its hook while they come down to it; between two shots he takes it on, so that
        // he is only ever seen from behind, going away from them (he never turns, and no face is drawn)
        if (shot === 1) return { p: H1, fig: 0 };
        if (shot === 2) {
          if (st < 4.0) return { p: hand2(-13.2 - 11.2 * clamp(st / 4.0, 0, 1)), fig: smooth(0, 0.4, st), dir: -1, carried: true };
          return { p: mixP(hand2(-24.4), H2, smooth(4.0, 4.4, st)), fig: 1 - smooth(4.2, 5.0, st), dir: -1, carried: st < 4.4 };
        }
        if (shot === 3) {
          const ground = (x, z) => [x, 1.08, z];
          if (st < 2.4) return { p: mixP(ground(-6.5, 2.9), ground(-1.2, 2.4), clamp(st / 2.4, 0, 1)), fig: 1, dir: 1, carried: true };
          return { p: mixP(ground(-1.2, 2.4), HOOK_DOOR, smooth(2.4, 3.2, st)), fig: 1 - smooth(3.3, 4.3, st), dir: 1, carried: st < 3.2, away: smooth(3.2, 4.4, st) };
        }
        return { p: HOOK_DOOR, fig: 0 };
      }
      function placeLamp(t, rm) {
        const on = descending();
        if (!on && !W.lampAway) return;
        const L = on ? lampPlan(view.shot, view.shotT) : { p: HOOK_DOOR, fig: 0 };
        W.lampAway = on;
        W.lamp.position.set(L.p[0], L.p[1], L.p[2]);
        if (L.carried && !rm) { W.lamp.rotation.z = Math.sin(t * 6.2) * 0.14; W.lamp.rotation.x = Math.sin(t * 3.1) * 0.05; W.lamp.position.y += Math.abs(Math.sin(t * 6.2)) * 0.03; }
        W.lampLight.position.set(L.p[0] - 0.12, L.p[1] - 0.26, L.p[2] + 0.36);
        // he walks a step behind his lamp (it hangs from his right hand), and steps on into the dark once it is on its hook
        const fig = clamp(L.fig || 0, 0, 1), dir = L.dir || 1, away = L.away || 0;
        W.walker.visible = fig > 0.01;
        W.cloakMat.opacity = fig * 0.96;
        if (W.walker.visible) {
          const z = L.p[2] - 0.34;
          const wx = L.p[0] - dir * 0.22 + dir * away * 2.2;
          W.walker.position.set(wx, view.shot === 3 ? 0.04 : treadY(STAIR.f2, wx) - 0.04, z);
          W.walker.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        }
      }
      function openingShots() {
        const d = viewOf('door'), E = 1.62, f1 = STAIR.f1, f2 = STAIR.f2, f3 = STAIR.f3;
        return [
          // the descent (DESCENT_N shots, first person, behind his lamp): it takes the place of the wide shot of the gorge
          { from: { p: [-28.0, f1.ya + E + 0.03, 0.2], l: [-12, 9.6, 0.4] }, to: { p: [-26.6, f1.ya + E, 0.25], l: [-11.4, 9.9, 0.25] }, dur: 4.5, kicker: 'TOWER I', title: 'THE FOURTH DOOR',
            line: 'Hermes: “A stair cut in the rock, Silvia. Far below, his lamp waits on an iron hook.”' },
          { from: { p: [-25.2, treadY(f1, -25.2) + E, 0.1], l: [-17.2, treadY(f1, -17.2) + 0.4, 0.4] }, to: { p: [-14.2, treadY(f1, -14.2) + E, 0.1], l: [-6.4, 7.2, 1.4] }, dur: 5.5, linear: true,
            line: 'Aurelia: “Mind the ice. He waits until we are close, and then he takes it on.”' },
          { from: { p: [-11.3, f2.ya + E, 1.7], l: [-24, 6.4, 2.1] }, to: { p: [-19.0, treadY(f2, -19) + E, 1.8], l: [-30, 4.0, 2.6] }, dur: 5.5, linear: true,
            line: 'Hermes: “At every turn, the lamp is ahead of us. Never his face. Only his back, and the light.”' },
          { from: { p: [-17.5, treadY(f3, -17.5) + E, 3.4], l: [0, 9, 14] }, to: { p: [-9.5, 0.15 + E, 3.3], l: [1.0, 2.1, 1.2] }, dur: 5,
            line: 'Aurelia: “The bridge. Two rows of arches, and the gap where it broke. I have not stood under it since.”' },
          { from: { p: [2.9, 2.2, 2.6], l: [1.62, 2.0, 0.84] }, to: { p: [2.35, 2.05, 2.0], l: [1.55, 1.95, 0.78] }, dur: 6, line: 'Under the first arch, by the dry riverbed, a lamp hangs on an iron hook. Whoever carried it down has gone on.' },
          { from: { p: [0.5, 1.7, 7.5], l: [0, 1.5, 0] }, to: d, dur: 5.5, line: 'Beside it, a door of bronze in the rock. Six rings, and no keyhole.' }
        ];
      }
      function doorShots() {
        const r = viewOf('rings');
        return [
          { from: viewOf('door'), to: { p: [0.3, 1.5, 3.4], l: [0, 1.3, -1] }, dur: 5, line: 'Something heavy draws back inside the rock, and the door swings in.' },
          { from: { p: [0, 1.6, 0.6], l: [0, 1.5, -3] }, to: { p: [0, 1.62, -0.3], l: [0, 1.4, -3.6] }, dur: 6, line: 'Hermes goes in first, with the lamp. It is warm inside, and it smells of cedar.' },
          { from: { p: [-1.1, 1.75, -1.7], l: [0, 1.85, -5.9] }, to: { p: [-0.55, 1.68, -1.3], l: [0, 1.8, -5.9] }, dur: 6, line: 'Aurelia lights the founders’ lamps, one by one. After fifty-five years, they still had oil.' }
        ];
      }

      // ---- Pointing at the scene ----
      function screenOf(x, y, z, obj) {
        const v = W.v3.set(x, y, z);
        if (obj) obj.localToWorld(v);
        v.project(W.camera);
        const r = el.stage3d.getBoundingClientRect();
        return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height];
      }
      function ringScreen(i) {
        const o = W.ringObjs[i].g, c = screenOf(0, 0, 0, o), e = screenOf(RING_R, 0, 0, o);
        return { c, R: Math.hypot(e[0] - c[0], e[1] - c[1]) };
      }
      function hitAct(cx, cy) {
        const r = el.stage3d.getBoundingClientRect();
        W.v2.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
        W.ray.setFromCamera(W.v2, W.camera);
        const hits = W.ray.intersectObjects((view.scene === 'in' ? W.vin : W.out).children, true);
        for (const h of hits) { let o = h.object; while (o && !(o.userData && o.userData.act)) o = o.parent; if (o) return { act: o.userData.act, i: o.userData.i, point: h.point }; }
        return null;
      }
      function ringAt(cx, cy, slack) {
        let best = -1, bd = 1e9;
        for (let i = 0; i < 6; i++) { const s = ringScreen(i), d = Math.hypot(cx - s.c[0], cy - s.c[1]); if (d < Math.max(s.R * (slack || 1.2), 20) && d < bd) { bd = d; best = i; } }
        return best;
      }
      const busy = () => (cine && cine.active) || !!still || (el.howto && !el.howto.hidden) || !!pad || !!card || !!endBox || !!pageView || (window.RelicUse && window.RelicUse.isOpen && window.RelicUse.isOpen());
      function seen() { if (get(GESTURE_KEY) !== 'true') set(GESTURE_KEY, 'true'); }
      function vaultAct(act) {
        if (act === 'book') { if (!get(KEYS.clasp)) openClasp(); else if (!isSigned()) openPad(); else { view.camKey = 'book'; bookFeedback('Your name is the last line of the Book of Seekers.', 'ok'); } }
        else if (act === 'letter') showLetter();
        else if (act === 'envelope') showEnvelope();
        else if (act === 'sky') { if (isSigned()) showSky(); else { view.camKey = 'sky'; subtitle('Lapis and gold, and the old stars of the founders. Nothing new in it. Not yet.', 4); } }
        else if (act === 'glass') showGlass();
      }
      function bindPointer() {
        const c = el.stage3d;
        if (!c || c.__fourthDoorPointer) return;
        c.__fourthDoorPointer = true;
        c.addEventListener('pointerdown', (e) => {
          if (!W || busy() || (e.pointerType === 'mouse' && e.button !== 0)) return;
          if (view.phase === 'call') {
            const h = hitAct(e.clientX, e.clientY);
            if (!h || (h.act !== 'door' && h.act !== 'ring' && h.act !== 'boss')) return;
            e.preventDefault();
            try { c.setPointerCapture(e.pointerId); } catch (err) {}
            view.knockAt = W.doorG.worldToLocal(h.point.clone());
            knock.pid = e.pointerId;
            knockDown('pointer');
            if (el.stage) el.stage.focus({ preventScroll: true });
            return;
          }
          if (view.phase === 'rings') {
            const i = ringAt(e.clientX, e.clientY, e.pointerType === 'touch' ? 1.45 : 1.2);
            if (i >= 0) {
              e.preventDefault();
              try { c.setPointerCapture(e.pointerId); } catch (err) {}
              const s = ringScreen(i), r = rings[i];
              r.held = true; r.vel = 0; r.raw = r.target;
              view.grab = { id: e.pointerId, i, c: s.c, R: s.R, last: [e.clientX, e.clientY], t: performance.now(), w: 0, moved: 0 };
              select(i);
              c.classList.add('is-turning');
              if (el.stage) el.stage.focus({ preventScroll: true });
              return;
            }
            const h = hitAct(e.clientX, e.clientY);
            if (h && h.act === 'boss') { e.preventDefault(); tryDoor(); }
            return;
          }
          if (view.phase === 'vault') {
            const h = hitAct(e.clientX, e.clientY);
            if (h) { e.preventDefault(); vaultAct(h.act); }
          }
        });
        c.addEventListener('pointermove', (e) => {
          if (!W) return;
          const g = view.grab;
          if (!g) {
            if (e.pointerType === 'mouse' && !busy()) {
              let cur = '';
              if (view.phase === 'rings') { const i = ringAt(e.clientX, e.clientY, 1.2); if (i >= 0) cur = 'is-rim'; else { const h = hitAct(e.clientX, e.clientY); if (h && h.act === 'boss') cur = 'is-act'; } }
              else if (view.phase === 'call') { const h = hitAct(e.clientX, e.clientY); if (h && (h.act === 'door' || h.act === 'ring' || h.act === 'boss')) cur = 'is-knock'; }
              else if (view.phase === 'vault') { const h = hitAct(e.clientX, e.clientY); if (h) cur = 'is-act'; }
              c.classList.toggle('is-rim', cur === 'is-rim'); c.classList.toggle('is-act', cur === 'is-act'); c.classList.toggle('is-knock', cur === 'is-knock');
            }
            return;
          }
          if (e.pointerId !== g.id) return;
          const r = rings[g.i], px = e.clientX, py = e.clientY;
          const rx = px - g.c[0], ry = py - g.c[1], dx = px - g.last[0], dy = py - g.last[1], len = Math.hypot(rx, ry);
          if (len > 2) {
            // the turn under the hand: exact on and beyond the rim, gentler near the middle (where a small move is a large angle)
            const d = (rx * dy - ry * dx) / (len * Math.max(len, g.R * 0.7));
            r.raw += d;
            const n = Math.round(r.raw / STEP);
            r.target = r.raw + (n * STEP - r.raw) * 0.32;   // the detents pull a little: weight, and a click at every number
            const now = performance.now(), dtm = Math.max(8, now - g.t);
            g.w = g.w * 0.6 + 0.4 * (d / (dtm / 1000)); g.t = now;
            g.moved += Math.abs(d);
            if (g.moved > STEP * 1.2) seen();
          }
          g.last = [px, py];
        });
        const end = (e) => {
          if (knock.down && knock.src === 'pointer' && (knock.pid == null || e.pointerId === knock.pid)) knockUp();
          const g = view.grab;
          if (!g || e.pointerId !== g.id) return;
          const r = rings[g.i];
          r.held = false;
          view.grab = null;
          c.classList.remove('is-turning');
          if (!reduced() && Math.abs(g.w) > 1.6 && performance.now() - g.t < 90) r.vel = clamp(g.w, -14, 14);
          else snapRing(r);
        };
        c.addEventListener('pointerup', end);
        c.addEventListener('pointercancel', end);
        c.addEventListener('pointerleave', () => { if (!view.grab) c.classList.remove('is-rim', 'is-act', 'is-knock'); });
        c.addEventListener('wheel', (e) => {
          if (!W || busy() || view.phase !== 'rings') return;
          e.preventDefault();
          const i = ringAt(e.clientX, e.clientY, 1.6);
          if (i >= 0) select(i);
          view.wheelAcc += e.deltaY;
          while (Math.abs(view.wheelAcc) >= 90) { const s = Math.sign(view.wheelAcc); view.wheelAcc -= s * 90; turn(selected, s); seen(); }
        }, { passive: false });
      }
      function snapRing(r) {
        const n = Math.round(r.raw / STEP);
        r.raw = r.target = n * STEP; r.vel = 0; r.pos = n;
        if (reduced()) r.vis = r.target;
        saveRings();
        settleCheck(false);
      }

      // ---- The keys, and the panel: the second way ----
      function keys(e) {
        if (busy() || e.altKey || e.ctrlKey || e.metaKey) return;
        const k = e.key;
        if (view.phase === 'call') {
          if (k === ' ' || k === 'Enter') { e.preventDefault(); if (!e.repeat) knockDown('key'); }
          return;
        }
        if (view.phase !== 'rings') return;
        if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); select(mod(selected + (k === 'ArrowLeft' ? -1 : 1), 6)); render(); return; }
        if (k === 'ArrowUp' || k === 'ArrowDown') { e.preventDefault(); turn(selected, k === 'ArrowUp' ? 1 : -1); seen(); return; }
        if (/^[1-6]$/.test(k)) { e.preventDefault(); select(parseInt(k, 10) - 1); render(); return; }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); tryDoor(); }
      }
      if (el.stage) {
        el.stage.addEventListener('keydown', (e) => { if (e.target === el.stage) keys(e); });
        el.stage.addEventListener('keyup', (e) => { if (e.target === el.stage && (e.key === ' ' || e.key === 'Enter') && knock.src === 'key') knockUp(); });
      }
      if (el.knock) {
        el.knock.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button !== 0) return; e.preventDefault(); try { el.knock.setPointerCapture(e.pointerId); } catch (err) {} knockDown('btn'); });
        ['pointerup', 'pointercancel'].forEach((n) => el.knock.addEventListener(n, () => { if (knock.src === 'btn') knockUp(); }));
        el.knock.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) knockDown('btnkey'); } });
        el.knock.addEventListener('keyup', (e) => { if ((e.key === ' ' || e.key === 'Enter') && knock.src === 'btnkey') { e.preventDefault(); knockUp(); } });
        el.knock.addEventListener('blur', () => { if (knock.down && knock.src === 'btnkey') knockUp(); });
        el.knock.addEventListener('click', (e) => e.preventDefault());
      }
      if (el.humBtn) el.humBtn.addEventListener('click', () => { if (!knock.down) hum(); });
      if (el.picker) el.picker.querySelectorAll('.fourthdoor-pick').forEach((b, k) => b.addEventListener('click', () => { select(k); render(); }));
      const press = (btn, fn) => {
        if (!btn) return;
        let rep = 0, wait = 0;
        const stop = () => { clearTimeout(wait); clearInterval(rep); rep = 0; };
        btn.addEventListener('click', (e) => { if (e.detail === 0) fn(); });
        btn.addEventListener('pointerdown', (e) => { if (btn.disabled) return; fn(); stop(); wait = setTimeout(() => { rep = setInterval(fn, 140); }, 380); });
        ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((n) => btn.addEventListener(n, stop));
      };
      press(el.down, () => { turn(selected, -1); render(); });
      press(el.up, () => { turn(selected, 1); render(); });
      if (el.tryBtn) el.tryBtn.addEventListener('click', tryDoor);
      if (el.clasp) el.clasp.addEventListener('click', openClasp);
      if (el.sign) el.sign.addEventListener('click', openPad);
      [[el.letter, showLetter], [el.mLetter, showLetter], [el.envelope, showEnvelope], [el.mEnvelope, showEnvelope], [el.sky, () => showSky()], [el.mSky, () => showSky()], [el.glass, showGlass], [el.mGlass, showGlass],
        [el.transmission, showTransmission], [el.mTransmission, showTransmission], [el.thanks, showEnd], [el.end, showEnd]].forEach(([b, fn]) => { if (b) b.addEventListener('click', fn); });

      // ---- The ghost hand: the first time the rings wake, it carries ring I round, once ----
      let ghostEl = null;
      function buildHud() {
        const hud = el.stage && el.stage.querySelector('.chasm3d-hud');
        if (!hud || ghostEl) return;
        ghostEl = document.createElement('div');
        ghostEl.className = 'fourthdoor-ghost'; ghostEl.hidden = true; ghostEl.setAttribute('aria-hidden', 'true');
        ghostEl.innerHTML = '<i></i><svg viewBox="0 0 48 58"><path d="M19 31V9a4 4 0 0 1 8 0v14l2.2-.5a3.6 3.6 0 0 1 4.4 2.4l.4 1.2 1.7-.3a3.4 3.4 0 0 1 3.9 2.6l.3 1.5h1a3.2 3.2 0 0 1 3.1 3.5l-.6 9.1C42.9 49.5 37.8 54 30.8 54h-3c-4.4 0-7.6-1.6-10.4-5.2L8.5 37.2a3.4 3.4 0 0 1 5.2-4.3L19 38z"/></svg><b>Carry a ring round</b>';
        hud.appendChild(ghostEl);
        // (15-12) each plate names the letter of her name that ring wants, above the number it gives: the reminder stays on screen
        if (el.plates && !el.plates.children.length) for (let i = 0; i < 6; i++) { const s = document.createElement('span'); s.className = 'fourthdoor-plate'; s.innerHTML = '<i>' + NAME_LETTERS[i] + '</i><b></b>'; el.plates.appendChild(s); }
      }
      const GHOST_S = 3.4;
      function placeGhost(dt, now, rm) {
        if (!ghostEl) return;
        let on = false;
        if (view.phase === 'rings' && !busy() && !view.grab && get(GESTURE_KEY) !== 'true' && view.ghostRuns < 3 && now - view.ringsT > 1600) {
          if (view.ghostT < 0) view.ghostT = 0; else view.ghostT += dt;
          const u = view.ghostT / GHOST_S;
          if (u >= 1) { view.ghostT = -1; view.ghostRuns += rm ? 3 : 1; }
          else {
            on = true;
            const s = ringScreen(selected), r = el.stage.getBoundingClientRect(), R = Math.max(s.R * 1.05, 18);
            const a = -Math.PI / 2 + (rm ? 0.6 : ease(clamp((u - 0.15) / 0.65, 0, 1)) * 2.2);
            ghostEl.style.transform = 'translate(' + (s.c[0] + Math.cos(a) * R - r.left).toFixed(1) + 'px,' + (s.c[1] + Math.sin(a) * R - r.top).toFixed(1) + 'px)';
            ghostEl.style.opacity = (rm ? 0.95 : clamp(u / 0.1, 0, 1) * clamp((1 - u) / 0.12, 0, 1)).toFixed(2);
            ghostEl.style.setProperty('--press', (rm ? 1 : clamp((u - 0.06) / 0.08, 0, 1)).toFixed(2));
          }
        } else if (view.ghostT >= 0) view.ghostT = -1;
        if (on !== view.ghostOn) { view.ghostOn = on; ghostEl.hidden = !on; }
      }
      function placePlates() {
        if (!el.plates) return;
        const show = !!W && view.phase === 'rings' && view.scene === 'out' && !(cine && cine.active);
        el.plates.hidden = !show;
        if (!show) return;
        const r = el.stage.getBoundingClientRect();
        Array.prototype.forEach.call(el.plates.children, (p, i) => {
          const q = screenOf(ringX(i), RING_Y - RING_R - 0.085, 0.08, W.doorG), v = String(ringValue(rings[i]));
          p.style.transform = 'translate(' + (q[0] - r.left).toFixed(1) + 'px,' + (q[1] - r.top).toFixed(1) + 'px)';
          const num = p.querySelector('b');
          if (num && num.textContent !== v) num.textContent = v;
          p.classList.toggle('is-sel', i === selected);
        });
        if (el.picker) el.picker.querySelectorAll('.fourthdoor-pick b').forEach((b, i) => { const v = String(ringValue(rings[i])); if (b.textContent !== v) b.textContent = v; });
      }

      // ---- The frame ----
      function drawFrame(now, dt) {
        if (!W) return;
        const t = now / 1000, rm = reduced();
        if (cine && cine.active && view.film) view.filmT = (view.filmT || 0) + dt;
        placeCamera(dt);
        // the films act themselves out: the door swings in, the founders' lamps are lit
        if (view.film === 'door') {
          if (view.shot === 0) view.doorK = smooth(0.8, 4.6, view.shotT);
          if (view.shot >= 1) view.doorK = 1;
          if (view.shot === 2) view.lampsK = clamp((view.shotT - 0.8) / 1.4, 0, 3);
          else if (view.shot === 1) view.lampsK = 0;
          view.shotT = cine && cine.active ? cine.local() : view.shotT + dt;
        } else if (view.film === 'open') view.shotT = cine && cine.active ? cine.local() : view.shotT + dt;   // (the film's own clock, as the shots were written)
        const scene = view.scene === 'in' ? W.vin : W.out;
        if (view.scene === 'out') {
          // the door, the rings, the boss, the knocks
          const dk = ease(clamp(view.doorK, 0, 1));
          W.doorPivot.rotation.y = dk * 1.35;
          W.warm.material.opacity = dk; W.darkIn.visible = dk < 0.02;
          W.warmGlow.material.opacity = dk * 0.22; W.warmLight.intensity = dk * 1.4;
          view.shiver = Math.max(0, view.shiver - dt * 2.4);
          W.doorG.position.x = DOOR_W / 2 + (rm ? 0 : Math.sin(t * 70) * 0.006 * view.shiver);
          const kt = view.knockT ? (now - view.knockT) / 1000 : 9;
          const held = view.knockHeld && knock.down;
          if (view.knockAt) W.ripple.position.set(view.knockAt.x, view.knockAt.y, 0.075);
          const hk = held ? clamp((now - knock.down) / LONG_MS, 0, 1) : 0;
          W.ripple.material.opacity = held ? 0.35 + 0.4 * hk : kt < 0.6 ? 0.8 * (1 - kt / 0.6) : 0;
          W.ripple.scale.setScalar(held ? 0.06 + 0.1 * hk + (rm ? 0 : 0.01 * Math.sin(t * 30)) : 0.04 + kt * 0.4);
          if (!rm && kt < 0.15) W.doorG.position.z = -0.004 * (1 - kt / 0.15); else W.doorG.position.z = 0;
          const wake = view.wakeT ? (now - view.wakeT) / 1000 : (isCalled() ? 99 : -1);
          W.ringObjs.forEach((o, i) => {
            const r = rings[i];
            if (!r) return;
            if (!r.held) {
              if (r.vel) { r.raw += r.vel * dt; r.vel *= Math.exp(-dt * 3.6); if (Math.abs(r.vel) < 0.5) { r.vel = 0; snapRing(r); } r.target = r.raw; }
            }
            r.vis += (r.target - r.vis) * (rm ? 1 : 1 - Math.exp(-dt * (r.held ? 26 : 14)));
            o.g.rotation.z = -r.vis;
            const notch = Math.round(r.vis / STEP);
            if (notch !== r.lastNotch) { r.lastNotch = notch; if (view.phase === 'rings') ringClick(i); }
            // waking: a light runs once round the rim, one ring after another; awake, the rims keep a soft gold
            const w0 = wake - i * 0.22, run = w0 >= 0 && w0 < 0.9 ? w0 / 0.9 : -1, awake = wake >= 0 ? smooth(0, 1.2, w0) : 0;
            o.spark.material.opacity = run >= 0 && !rm ? 1 - run * 0.4 : 0;
            if (run >= 0) { const a = Math.PI / 2 - run * Math.PI * 2; o.spark.position.set(Math.cos(a) * RING_R, Math.sin(a) * RING_R, 0.02); o.spark.position.applyAxisAngle(new W.T.Vector3(0, 0, 1), r.vis); }
            const sel = view.phase === 'rings' && i === selected;
            const k = awake * (0.35 + (sel ? 0.45 + (rm ? 0 : 0.12 * Math.sin(t * 4)) : 0)) + (run >= 0 ? 0.8 : 0);
            o.rimMat.emissive.setRGB(0.55 * k, 0.4 * k, 0.12 * k);
            o.halo.material.opacity = (sel ? 0.22 : 0) + (run >= 0 ? 0.35 : 0) + (view.phase === 'opening' ? 0.4 : 0);
          });
          const bk = view.phase === 'rings' ? 0.35 + (rm ? 0 : 0.15 * Math.sin(t * 2.2)) : view.phase === 'opening' ? 0.9 : 0;
          W.bossHalo.material.opacity = bk * 0.6; W.boss.material[1].emissive.setRGB(0.3 * bk, 0.22 * bk, 0.06 * bk);
          // the lamp sways a little on its hook, and breathes
          const fl = rm ? 0 : 0.5 * Math.sin(t * 9.1) + 0.3 * Math.sin(t * 23) + 0.2 * Math.sin(t * 3.7);
          W.lamp.rotation.z = rm ? 0 : Math.sin(t * 0.9) * 0.04; W.lamp.rotation.x = rm ? 0 : Math.sin(t * 0.7 + 1) * 0.03;
          W.flame.scale.set(0.09 + 0.006 * fl, 0.15 + 0.014 * fl, 1); W.lampLight.intensity = 1.5 + 0.18 * fl; W.lampHalo.material.opacity = 0.5 + 0.06 * fl;
          W.slit.material.opacity = 0.5;
          placeLamp(t, rm);
          // snow
          const sp = W.snowPos, cp = W.camera.position;
          W.snowSeed.forEach((d, i) => {
            if (!rm) { d[1] -= dt * 0.35 * d[3]; if (d[1] < 0) d[1] += 10; d[0] += dt * 0.12 * Math.sin(t * 0.4 + i); }
            sp[i * 3] = cp.x + d[0]; sp[i * 3 + 1] = cp.y - 4 + d[1]; sp[i * 3 + 2] = cp.z - 6 + d[2];
          });
          W.snow.geometry.attributes.position.needsUpdate = true;
        } else {
          // the Vault: the lamps, the book, the sky, the dust
          const lk = view.lampsK;
          W.niches.forEach((n, i) => { const on = clamp(lk - i, 0, 1), fl = rm ? 0 : 0.5 * Math.sin(t * 8.3 + i * 2) + 0.3 * Math.sin(t * 21 + i); n.f.material.opacity = on; n.h.material.opacity = on * (0.45 + 0.05 * fl); n.l.intensity = on * (1.3 + 0.12 * fl); n.f.scale.set(0.07 + 0.004 * fl, 0.13 + 0.01 * fl, 1); });
          const hf = rm ? 0 : 0.5 * Math.sin(t * 9.7) + 0.3 * Math.sin(t * 19);
          W.hLight.intensity = 1.1 + 0.1 * hf; W.hLamp.scale.set(0.12 + 0.006 * hf, 0.2 + 0.012 * hf, 1);
          const open = get(KEYS.clasp) ? 1 : 0;
          view.bookK += (open - view.bookK) * (rm ? 1 : Math.min(1, dt * 1.6));
          W.coverPivot.rotation.z = view.bookK * Math.PI * 0.93;
          W.spread.visible = view.bookK > 0.5; W.claspM.visible = view.bookK < 0.2;
          W.bookLight.intensity = 0.4 + 0.8 * view.bookK;
          if (isSigned()) {
            if (view.skyT && !rm) view.skyK = clamp((now - view.skyT) / 1000 / 4.2, 0, 1); else view.skyK = 1;
          } else view.skyK = 0;
          const sk = Math.round(view.skyK * 60) / 60;
          if (sk !== W.skyDrawn) { W.skyDrawn = sk; drawTondo(W, sk); }
          W.dialGlint.material.opacity = flag(KEYS.glass) || view.camKey === 'dial' ? 0.35 + (rm ? 0 : 0.2 * Math.sin(t * 1.7)) : 0.12;
          const dp = W.dustPos;
          W.dustSeed.forEach((d, i) => { if (!rm) d[1] = (d[1] + dt * 0.03 * d[3]) % 3; dp[i * 3] = d[0] + (rm ? 0 : Math.sin(t * 0.3 * d[3] + i) * 0.05); dp[i * 3 + 1] = d[1]; dp[i * 3 + 2] = d[2]; });
          W.dust.geometry.attributes.position.needsUpdate = true;
        }
        placeGhost(dt, now, rm);
        placePlates();
        if (now - guideT > 250) { guideT = now; guideTick(); }
        if (W.fx) { W.fx.frame(dt, W.camera); W.fx.render(scene, W.camera, dt); } else W.renderer.render(scene, W.camera);
        if (W.adapt) W.adapt(dt); else if (P.fitSpeed) W.adapt = P.fitSpeed(W.renderer);
      }
      function frame(ts) {
        if (!W || modal.style.display === 'none') return;
        const dt = lastT ? Math.min(0.05, (ts - lastT) / 1000) : 0.016;
        lastT = ts;
        drawFrame(ts, dt);
        raf = requestAnimationFrame(frame);
      }
      function fit() {
        if (!el.stage || !W) return;
        const w = el.stage.clientWidth || 800, h = el.stage.clientHeight || 500, a = w / Math.max(1, h);
        W.renderer.setSize(w, h, false);
        W.camera.aspect = a; W.camera.fov = view.scene === 'in' ? (a < 1 ? 74 : 60) : (a < 1 ? 56 : 42); W.camera.updateProjectionMatrix();
      }

      // ---- Open / close ----
      const watch = () => { try { return window.EclipsePeakWatch ? window.EclipsePeakWatch.remaining(NODE) : 0; } catch (e) { return 0; } };
      const tester = () => typeof window.isAdminTester === 'function' && window.isAdminTester();
      function canOpen() {
        if (isDone() || tester()) return true;
        return get(PREV) === 'true' && !watch();
      }
      const howtoPages = () => (el.howto ? el.howto.querySelectorAll('.chasm3d-howto-page').length : 1);
      function showHowto(page) {
        if (!el.howto) return;
        howtoPage = page || 0;
        el.howto.hidden = false;
        el.howto.querySelectorAll('.chasm3d-howto-page').forEach((p) => { p.hidden = Number(p.getAttribute('data-page')) !== howtoPage; });
        const pages = howtoPages();
        const count = $('fourthdoor3d-howto-count'); if (count) count.textContent = (howtoPage + 1) + ' of ' + pages;
        const dots = $('fourthdoor3d-howto-dots'); if (dots) dots.querySelectorAll('i').forEach((d, n) => d.classList.toggle('is-on', n === howtoPage));
        const next = $('btn-fourthdoor-howto-next'); if (next) next.textContent = howtoPage === pages - 1 ? 'Begin' : 'Next →';
      }
      const focusTarget = () => (isFinished() && view.phase === 'vault' ? el.end : el.stage);
      function hideHowto() {
        if (el.howto) el.howto.hidden = true;
        set(HOWTO_KEY, 'seen');
        const target = focusTarget();
        if (target && modal.style.display !== 'none') target.focus({ preventScroll: true });
        if (view.phase === 'call' && !view.humOn && !knock.list.length) later(500, () => hum());
      }
      if (el.help) el.help.addEventListener('click', () => showHowto(0));
      const hb = $('btn-fourthdoor-howto-back'), hn = $('btn-fourthdoor-howto-next'), hs = $('btn-fourthdoor-howto-skip');
      if (hb) hb.addEventListener('click', () => { if (howtoPage === 0) hideHowto(); else showHowto(howtoPage - 1); });
      if (hn) hn.addEventListener('click', () => { if (howtoPage >= howtoPages() - 1) hideHowto(); else showHowto(howtoPage + 1); });
      if (hs) hs.addEventListener('click', hideHowto);

      // the printed page, inside the game (the button stays hidden for as long as its picture is missing)
      // the printed sheet on the screen (hub/js/page-viewer.js): the room is on the back, "The Fourth Door"; the front is "The Burnt Chart"
      let pageView = null;
      function closePage() { if (pageView && window.JournalPageViewer) window.JournalPageViewer.close(); }
      function openPage() {
        if (pageView || !window.JournalPageViewer || (el.pagePill && el.pagePill.hidden)) return;   // (never before the page is in the Hub)
        if (sfx && sfx.playPaperRustle) { try { sfx.playPaperRustle(); } catch (e) {} }
        pageView = window.JournalPageViewer.open({ faces: [{ src: PAGE_FRONT_IMG, title: 'The Burnt Chart', label: 'Front' }, { src: PAGE_IMG, title: 'The Fourth Door', label: 'Back' }], start: 1, onClose: () => { pageView = null; } });
      }
      if (el.pageBtn) el.pageBtn.addEventListener('click', (e) => { e.stopPropagation(); openPage(); });
      // the button (and its copy in Hermes's bubble, calm-panel.js) carries .journal-ref-pill, whose document-capture handler in
      // hub-core.js would open the Hub's generic popover instead of this page: the window capture phase runs first, so the page opens here
      const pageHit = (e) => (e.target && e.target.closest ? e.target.closest('#btn-fourthdoor-page, #modal-fourth-door .calm-book') : null);
      window.addEventListener('click', (e) => { if (pageHit(e)) { e.stopPropagation(); e.preventDefault(); openPage(); } }, true);
      window.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && pageHit(e)) { e.stopPropagation(); e.preventDefault(); openPage(); } }, true);
      (function probeArt() {
        try { if (window.TowerDome && window.TowerDome.art && window.TowerDome.art.pages) { const b = new Image(); b.onload = () => { if (el.pagePill) el.pagePill.hidden = false; }; b.src = PAGE_IMG; } } catch (e) {}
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
        if (e.target.closest && (e.target.closest('.fourthdoor-end') || e.target.closest('.fourthdoor-card') || e.target.closest('.journal-page-viewer'))) return;
        const panel = el.dispatch && el.dispatch.closest('.chasm3d-panel');
        if (panel && panel.contains(e.target) && (panel.scrollHeight > panel.clientHeight + 1 || panel.parentElement.scrollHeight > panel.parentElement.clientHeight + 1)) return;
        if (el.howto && el.howto.contains(e.target)) return;
        e.preventDefault();
      }
      function openDoorModal() {
        if (!canOpen()) {
          const toast = typeof window.showDesertToast === 'function' ? window.showDesertToast : null;
          if (!toast) return;
          let wait = '';
          try { wait = window.EclipsePeakWatch && window.EclipsePeakWatch.opensIn ? window.EclipsePeakWatch.opensIn(NODE) : ''; } catch (e) {}
          if (!wait && watch()) { const m = Math.ceil(watch() / 60000); wait = m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min'; }
          if (get(PREV) !== 'true') toast('✦ NOT YET ✦ The way down into the gorge opens after the Alignment (Station 31).');
          else toast('Hermes is keeping watch at the head of the gorge stair. The watch ends in ' + (wait || 'a little while') + '.');
          return;
        }
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        try { if (document.fonts && document.fonts.load) { document.fonts.load('italic 40px "EB Garamond"'); document.fonts.load('600 40px "Cinzel"'); } } catch (e) {}
        modal.style.display = 'flex';
        modal.classList.remove('closing');
        lockHubScroll(true);
        modal.addEventListener('wheel', stopHubScroll, { passive: false });
        modal.addEventListener('touchmove', stopHubScroll, { passive: false });
        returnFocusTo = document.activeElement;
        loadRings(); select(0);
        view.phase = isDone() ? 'vault' : isCalled() ? 'rings' : 'call';
        view.scene = view.phase === 'vault' ? 'in' : 'out';
        view.camKey = view.phase === 'vault' ? 'room' : view.phase === 'rings' ? 'rings' : 'door';
        Object.assign(view, { openT: performance.now(), ringsT: performance.now(), film: '', shot: -1, shotT: 0, snapNext: true, doorK: isDone() ? 1 : 0, lampsK: isDone() ? 3 : 0, wakeT: 0, shiver: 0,
          bookK: get(KEYS.clasp) ? 1 : 0, skyK: isSigned() ? 1 : 0, skyT: 0, humOn: false, ghostT: -1, ghostRuns: 0, grab: null, knockT: 0, knockHeld: false });
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        clearKnocks(); knock.spent = 0; wrongCalls = 0; knockedOnce = false; idleSince = performance.now();
        if (el.call) { el.call.hidden = true; el.call.classList.remove('is-hum', 'is-fade', 'is-right'); }
        if (!W && el.stage3d) { try { W = buildWorld(); } catch (e) { W = null; if (window.console) console.warn('The Fourth Door: no 3D', e); } }
        if (W) { bindPointer(); buildHud(); W.cam.p = null; W.skyDrawn = -1; W.drawBook(); }
        if (W && !cine && el.stage && P.cinema) {
          cine = P.cinema(el.stage, {
            reduced,
            onShot: (i, sh) => {
              view.shot = i; view.shotT = 0;
              if (sh.line) subtitle(sh.line, sh.dur + 30);
              if (view.film === 'door' && i === 1) { view.scene = 'in'; view.lampsK = 0; }
              if (view.film === 'door' && i === 2) { if (!towerSound('brazier_hiss', { volume: 0.3 })) cue('flame', { dur: 1.4 }); }
              if (view.film === 'open' && i === DESCENT_N + 1) { if (!towerSound('breath', { volume: 0.3 })) cue('whoosh', { dur: 0.6 }); }
            }
          });
        }
        if (el.stage) el.stage.classList.toggle('is-flat', !W);
        if (W && 'ResizeObserver' in window && !el.stage.__fourthDoorFit) { el.stage.__fourthDoorFit = true; new ResizeObserver(fit).observe(el.stage); }
        fit();
        if (el.fade) el.fade.classList.remove('is-on');
        callFeedback('', ''); ringsFeedback('', ''); bookFeedback('', ''); keepFeedback('', '');
        fillVoices();
        if (view.phase === 'vault') {
          if (isFinished()) say('The lamps are still lit, Silvia. Aurelia will not let me put them out. She says a Vault with its keeper’s name in the book should never be dark again.');
          else if (isSigned()) say('Your name is in the book, Silvia, and the ink is dry. Take your time. There is the sky, the glass, the letter and the envelope. And when you are ready, I have one last thing to send.');
          else if (get(KEYS.clasp)) say('The book is open at the last line. It is waiting for you.');
          else say('It is warm in here, Silvia. Cedar, and the founders’ lamps. There is a book on the lectern, shut with a brass clasp.');
        } else if (view.phase === 'rings') {
          const n = tries();
          say(n >= 3 ? 'Aurelia says the name is yours, Silvia. Six letters, six rings. Your Cipher Ledger has the numbers.' : 'The rings are awake, Silvia. Six of them, one to twenty-six each, and not a letter on them. The founders wrote that it opens to a name.');
        } else say('Silvia, we are down. The stair ends at the dry riverbed, right under the first arch of the bridge. He went down before us: he left his lamp on an iron hook beside a door, and went on. A door of bronze, six rings and no keyhole. Aurelia has her hand flat on it. She says it knows her call.');
        render();
        setTimeout(mood, 700);
        lastT = 0;
        cancelAnimationFrame(raf);
        if (W) raf = requestAnimationFrame(frame);
        const finishOpen = (filmed) => {
          view.film = ''; view.camKey = view.phase === 'vault' ? 'room' : view.phase === 'rings' ? 'rings' : 'door';
          if (get(HOWTO_KEY) !== 'seen' && !isDone()) set(HOWTO_KEY, 'seen');   // (as in S29–S31: How to play waits for its ? button)
          const target = focusTarget();
          if (target) setTimeout(() => { if (modal.style.display !== 'none') target.focus({ preventScroll: true }); }, 60);
          if (view.phase === 'call') {
            // the frame's iris hums the call itself the first time (at 1.3 s): then only show it
            const iris = !filmed && win && win.querySelector('.tower-iris.is-first');
            if (get(LESSON_CALL) !== 'seen') later(filmed ? 600 : 1500, () => showCallLesson(() => later(350, () => hum())));
            else if (iris) later(1300, () => hum(true)); else later(filmed ? 600 : 1500, () => hum());
          }
          if (view.phase === 'rings') { view.ringsT = performance.now(); if (get(LESSON_NAME) !== 'seen') later(500, () => showNameLesson(() => { view.ringsT = performance.now(); })); }
        };
        if (W && cine && view.phase === 'call' && get(CINE_INTRO) !== 'seen') {
          set(CINE_INTRO, 'seen');
          if (reduced()) stillDescent(() => finishOpen(true));   // reduced motion: the descent as one still frame and two lines
          else { view.film = 'open'; view.filmT = 0; view.shot = -1; cine.start(openingShots(), () => finishOpen(true)); }
        } else setTimeout(() => finishOpen(false), 40);
      }
      function closeDoorModal() {
        if (modal.style.display === 'none') return;
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        try { if (window.EclipseAmbience && window.EclipseAmbience.hush) window.EclipseAmbience.hush(false); } catch (e) {}
        closePage(); closeCard(); closePad(); closeLedger(false);
        if (still) still.drop();
        if (window.ClearUI && window.ClearUI.on(modal)) window.ClearUI.uncoach(modal);
        if (endBox) { endBox.remove(); endBox = null; }
        if (cine && cine.active) cine.skip();
        if (window.RelicUse && window.RelicUse.isOpen && window.RelicUse.isOpen()) window.RelicUse.close();
        if (knock.down) { knock.down = 0; clearTimeout(knock.hold); }
        clearKnocks(); clearTimeout(openTimer);
        if (view.phase === 'opening') { view.phase = 'vault'; view.scene = 'in'; }
        rings.forEach((r) => { if (r.held || r.vel) { r.held = false; snapRing(r); } });
        view.grab = null;
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        if (el.fade) el.fade.classList.remove('is-on');
        modal.classList.add('closing');
        modal.removeEventListener('wheel', stopHubScroll);
        modal.removeEventListener('touchmove', stopHubScroll);
        cancelAnimationFrame(raf);
        setTimeout(() => { modal.style.display = 'none'; modal.classList.remove('closing'); lockHubScroll(false); }, 220);
        if (returnFocusTo && typeof returnFocusTo.focus === 'function' && document.contains(returnFocusTo)) returnFocusTo.focus();
        returnFocusTo = null;
        // once the door is open, the dome is drawn again (no watch is running any more, so nothing else redraws it): the crown
        // says Open and the card of the door is the Vault's, not «A lamp is lit below»
        if (get(KEYS.done) === 'true' && typeof window.switchMapPath === 'function') { try { window.switchMapPath('peaks', true); } catch (e) {} }
      }
      window.openFourthDoorModal = openDoorModal;
      window.closeFourthDoorModal = closeDoorModal;
      window.PEAK_OPENERS = window.PEAK_OPENERS || {};
      window.PEAK_OPENERS[NODE] = openDoorModal;
      if (el.close) el.close.addEventListener('click', closeDoorModal);
      modal.addEventListener('click', (e) => { if (e.target === modal) closeDoorModal(); });
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || modal.style.display === 'none') return;
        const stop = () => { e.stopImmediatePropagation(); e.preventDefault(); };
        if (pageView) { stop(); closePage(); return; }
        if (window.RelicUse && window.RelicUse.isOpen && window.RelicUse.isOpen()) return;
        if (cine && cine.active) { stop(); cine.skip(); return; }
        if (still) { stop(); still.end(); return; }
        if (pad) { stop(); closePad(); return; }
        if (card) { stop(); closeCard(); return; }
        if (endBox) { stop(); hideEnd(); return; }
        if (el.howto && !el.howto.hidden) { stop(); hideHowto(); return; }
        if (ledgerOpen()) { stop(); closeLedger(true); return; }
        closeDoorModal();
      }, true);

      // ---- The descent, still (reduced motion): one frame at the foot of the stair, two lines, and Skip ----
      const STILL = ['Hermes: “We came down a stair cut in the rock. At every turn, his lamp waited on a hook, then went on.”',
        'Aurelia: “The bridge. Two rows of arches, and the gap where it broke.”'];
      let still = null;
      function stillDescent(onEnd) {
        const L = window.EclipseLoader;
        if (L && L.holding && L.holding()) { L.after(() => { if (modal.style.display !== 'none') stillDescent(onEnd); }); return; }
        if (!el.stage) { if (onEnd) onEnd(); return; }
        view.camKey = 'stair'; view.snapNext = true;
        const box = document.createElement('div');
        box.className = 'chasm3d-cine is-on fourthdoor-still';
        box.innerHTML = '<i class="cine-bar cine-top"></i><i class="cine-bar cine-bottom"></i><div class="fds-lines" role="status" aria-live="polite">'
          + STILL.map((t) => '<p>' + esc(t) + '</p>').join('') + '</div><button type="button" class="cine-skip">Skip ▸</button>';
        el.stage.appendChild(box); el.stage.classList.add('is-cine');
        const s = { box };
        s.drop = () => { clearTimeout(s.t); box.remove(); if (still === s) still = null; el.stage.classList.remove('is-cine'); };
        s.end = () => { if (still !== s) return; s.drop(); view.camKey = 'door'; view.snapNext = true; if (onEnd) onEnd(); };
        s.t = setTimeout(s.end, STILL.reduce((a, t) => a + (P.readTime ? P.readTime(t) : 0.33 * t.split(/\s+/).length + 1), 0.6) * 1000);   // the reading time of both lines
        still = s;
        box.querySelector('.cine-skip').addEventListener('click', (e) => { e.stopPropagation(); s.end(); });
        setTimeout(() => { if (still === s) box.querySelector('.cine-skip').focus({ preventScroll: true }); }, 60);
      }

      // ---- Her Cipher Ledger, at the door: read only, as she wrote it (window.EclipseLedger, the Hub's own Ledger). A letter
      //      she has not worked out stays empty; the door's numbers are never shown (Rule 9) ----
      const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
      const ledgerValue = (ch) => {
        let v;
        try { v = window.EclipseLedger && window.EclipseLedger.value ? window.EclipseLedger.value(ch) : undefined; } catch (e) { v = undefined; }
        return typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 26 ? v : null;
      };
      const ledgerOpen = () => !!(el.ledger && !el.ledger.hidden);
      let ledgerFrom = null;
      function fillLedger() {
        if (!el.ledgerGrid) return;
        let n = 0;
        el.ledgerGrid.innerHTML = ABC.map((ch) => {
          const v = ledgerValue(ch);
          if (v != null) n++;
          return '<li class="fdl-cell' + (v == null ? ' is-empty' : '') + (NAME_LETTERS.indexOf(ch) >= 0 ? ' is-name' : '') + '" aria-label="' + ch + (v == null ? ', not worked out yet' : ', ' + v) + (NAME_LETTERS.indexOf(ch) >= 0 ? ', a letter of your name' : '') + '"><b aria-hidden="true">' + ch + '</b><span aria-hidden="true">' + (v == null ? '' : v) + '</span></li>';
        }).join('');
        if (el.ledgerNote) el.ledgerNote.textContent = (n ? 'As you wrote it. A letter you have not worked out stays empty.' : 'Your Cipher Ledger is still empty. Every number in it is one you work out yourself.')
          + ' The letters of your name are framed in gold: ring I is S, then I, L, V, I, A.';
      }
      function openLedger(from) {
        if (!el.ledger || !(view.phase === 'call' || view.phase === 'rings')) return;
        fillLedger();
        ledgerFrom = from || el.ledgerBtn;
        el.ledger.hidden = false;
        [el.ledgerBtn, el.ledgerBtn2].forEach((b) => { if (b) b.setAttribute('aria-expanded', 'true'); });
        const x = el.ledger.querySelector('.fdl-x');
        if (x) x.focus({ preventScroll: true });
      }
      function closeLedger(refocus) {
        if (!ledgerOpen()) return;
        el.ledger.hidden = true;
        [el.ledgerBtn, el.ledgerBtn2].forEach((b) => { if (b) b.setAttribute('aria-expanded', 'false'); });
        if (refocus && modal.style.display !== 'none') { const b = ledgerFrom && ledgerFrom.offsetParent ? ledgerFrom : el.stage; if (b) b.focus({ preventScroll: true }); }
      }
      [el.ledgerBtn, el.ledgerBtn2].forEach((b) => { if (b) b.addEventListener('click', () => (ledgerOpen() ? closeLedger(true) : openLedger(b))); });
      if (el.ledger) { const x = el.ledger.querySelector('.fdl-x'); if (x) x.addEventListener('click', () => closeLedger(true)); }
      document.addEventListener('ledger:changed', () => { if (ledgerOpen()) fillLedger(); });

      // ---- (15-12, clear instructions) the panel and How to play, said plainly. The markup is the Hub's (index.html); these
      //      few lines are rewritten here so that the room's own file carries its rules. Each lesson can be shown again ----
      (function dressPanel() {
        if (el.picker) el.picker.querySelectorAll('.fourthdoor-pick small').forEach((sm, i) => { sm.textContent = ROMAN[i] + ' · ' + NAME_LETTERS[i]; });
        const again = (step, label, fn) => {
          if (!step || step.querySelector('.fourthdoor-again')) return;
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'chasm3d-btn fourthdoor-wide fourthdoor-again'; b.textContent = label;
          b.addEventListener('click', fn);
          const where = step.querySelector('.chasm3d-where');
          if (where && where.nextSibling) step.insertBefore(b, where.nextSibling); else step.appendChild(b);
        };
        const cw = el.callStep && el.callStep.querySelector('.chasm3d-where');
        if (cw) cw.innerHTML = 'I · <strong>Knock Aurelia’s call</strong> on the door: <strong>three short taps</strong>, a pause, then <strong>two long knocks</strong>. Hold a long knock until the bronze hums.';
        const rw = el.ringsStep && el.ringsStep.querySelector('.chasm3d-where');
        if (rw) rw.innerHTML = 'II · Set the six rings to <strong>your name</strong>, S, I, L, V, I, A: each ring takes its letter’s number in your <strong>Cipher Ledger</strong>. Then press <strong>◐</strong> above the rings.';
        again(el.callStep, '? How to knock the call', () => { if (view.phase === 'call' && !busy()) showCallLesson(() => later(350, () => hum())); });
        again(el.ringsStep, '? How the six rings work', () => { if (view.phase === 'rings' && !busy()) showNameLesson(null); });
        if (el.howto) {
          const p0 = el.howto.querySelector('.chasm3d-howto-page[data-page="0"]'), p1 = el.howto.querySelector('.chasm3d-howto-page[data-page="1"]');
          if (p0) {
            const old = p0.querySelector('svg'); if (old) old.outerHTML = callArt().replace('class="fdk-art fdk-call-art"', 'class="cu-art fdk-art fdk-call-art is-howto"');
            const t = p0.querySelector('p'); if (t) t.innerHTML = 'Aurelia’s call: three short, a pause, two long. <span class="cu-key">Tap</span> the door three times, wait a breath, then <span class="cu-key">hold</span> twice until it hums.';
          }
          if (p1) {
            const h = p1.querySelector('h3'); if (h) h.textContent = '2 · Turn the rings to your name';
            const t = p1.querySelector('p'); if (t) t.innerHTML = 'Ring I is S, then I, L, V, I, A. Carry each ring round to its letter’s number in your Cipher Ledger, then press <span class="cu-key">◐</span>.';
          }
        }
      })();

      // ---- Her figure of stars, for the dome on the Quest Map (tower-dome.js): only once the door is open and the book signed,
      //      the same figure the ceiling of the Vault draws for her ----
      window.FourthDoorSky = {
        figure: () => { if (!isDone() || !isSigned()) return null; const t = tone(), T = TONES[t]; return { tone: t, fig: T.fig, legend: T.legend }; },
        svg: (cls) => (isDone() && isSigned() ? skySvg(TONES[tone()], cls || 'fd-keepsake') : '')
      };
      // the dome may have been drawn before this room woke: draw it again once, so its slit holds her stars
      if (isDone() && isSigned() && window.TowerDome && typeof window.TowerDome.refresh === 'function') { try { window.TowerDome.refresh(); } catch (e) {} }

      // ---- The card of the room on the map of the dome ----
      window.PEAK_CARDS = window.PEAK_CARDS || {};
      window.PEAK_CARDS[NODE] = function () {
        const done = isDone();
        return {
          title: 'The Fourth Door',
          thumb: './assets/thumbnails/fourth_door_preview.webp',
          state: done ? 'won' : canOpen() ? 'open' : 'shut',
          status: done ? 'THE VAULT IS OPEN ✓' : undefined,
          preview: 'Deep in the snowy gorge stands an ancient bronze vault door lit by a solitary iron lantern, waiting for the seeker who has crossed all three towers. Approach the final door.',
          lockedLore: 'A hidden threshold waiting somewhere in the snowy alpine gorge.',
          rewardsTitle: done ? 'REWARDS EARNED' : '',
          rewards: done ? [
            { icon: '🏛️', label: 'The Grand Vault', desc: 'Vault of the Grand Eclipse opened' },
            { icon: '📖', label: 'Book of Seekers', desc: isSigned() ? 'Silvia’s final line inscribed' : 'Awaiting Silvia’s signature' }
          ] : [],
          note: done ? (isSigned() ? 'Silvia unlocked the bronze vault door, opened the Vault of the Grand Eclipse, and signed the closing line of the Book of Seekers.' : 'Silvia unlocked the bronze vault door and opened the Vault of the Grand Eclipse. The Book of Seekers waits inside for her signature.')
            : canOpen() ? ''
            : get(PREV) !== 'true' ? 'Somewhere below the bridge, in the dark of the gorge. Not yet.' : 'The watch is not over yet.'
        };
      };

      // For the smoke tests and the probe: the phase, the rings (where to press them, what they show), and a few short cuts.
      // Nothing here prints what the rings should show: gap() only says how many clicks each ring is from its place.
      const r3 = (v) => +v.toFixed(3);
      window.__fourthdoor = {
        node: NODE, keys: KEYS,
        state: () => ({ phase: view.phase, scene: view.scene, cam: view.camKey, called: isCalled(), done: isDone(), signed: isSigned(), finished: isFinished(), clasp: get(KEYS.clasp), selected,
          knocks: knock.list.map((k) => (k.long ? 'L' : 'S')).join(''), wrongCalls, humming: view.humOn, tries: tries(), hintLevel: [callHints.level(), nameHints.level()], film: view.film,
          card: card ? card.className.replace('fourthdoor-card ', '') : null, pad: !!pad, end: !!endBox, tone: tone(), howto: !!(el.howto && !el.howto.hidden) }),
        rings: () => rings.map((r, i) => {
          const o = { i, shows: ringValue(r), held: r.held, moving: Math.abs(r.vel) > 0.01 || Math.abs(r.target - r.vis) > 0.01 };
          if (W && view.scene === 'out') { const s = ringScreen(i); o.at = s.c.map(Math.round); o.r = Math.round(s.R); }
          return o;
        }),
        gap: () => rings.map((r, i) => { const d = mod(NAME_RINGS[i] - 1 - mod(r.pos, N), N); return d > N / 2 ? d - N : d; }),
        boss: () => (W && view.scene === 'out' ? screenOf(0, BOSS_Y, 0.1, W.doorG).map(Math.round) : null),
        door: () => (W && view.scene === 'out' ? screenOf(0, 1.0, 0.07, W.doorG).map(Math.round) : null),
        act: (name) => {
          if (!W) return null;
          const map = { book: W.top, letter: W.letterM, envelope: W.envM, sky: W.tondo, glass: W.dial };
          const o = map[name]; if (!o) return null;
          const v = new W.T.Vector3(); o.getWorldPosition(v); return screenOf(v.x, v.y, v.z).map(Math.round);
        },
        knock: (long) => { knockDown('key'); const t = knock.down; knock.down = t - (long ? LONG_MS + 60 : 0); knock.long = !!long; knockUp(); },
        call: () => { if (view.phase === 'call') answered(); },
        turn: (i, n) => { select(i); turn(i, n); },
        select: (i) => { select(i); return selected; },
        tryDoor: () => tryDoor(),
        solve: () => { rings.forEach((r, i) => { r.pos = NAME_RINGS[i] - 1; r.raw = r.target = r.vis = r.pos * STEP; r.vel = 0; r.lastNotch = r.pos; }); saveRings(); },
        enter: () => { if (view.phase === 'rings') { rings.forEach((r, i) => { r.pos = NAME_RINGS[i] - 1; r.raw = r.target = r.vis = r.pos * STEP; }); saveRings(); openDoor(); } if (cine && cine.active) cine.skip(); },
        clasp: (id) => clasp(id || 'hermes'), sign: () => { openPad(); const b = pad && pad.querySelector('.fdp-type'); if (b) b.click(); const ok = pad && pad.querySelector('.fdp-ok'); if (ok) ok.click(); },
        view: (key) => { view.camKey = key; view.snapNext = true; },
        world: () => (W ? { gl: true, post: !!(W.fx && W.fx.post), scene: view.scene, door: r3(view.doorK), lamps: r3(view.lampsK), book: r3(view.bookK), sky: r3(view.skyK), ghost: view.ghostOn, plates: !!(el.plates && !el.plates.hidden), calls: W.renderer.info.render.calls } : { gl: false }),
        gestureSeen: () => get(GESTURE_KEY) === 'true',
        cine: () => !!(cine && cine.active), skipCine: () => { if (cine) cine.skip(); },
        frames: (n) => { for (let i = 0; i < (n || 1); i++) drawFrame(performance.now() + i * 33, 1 / 30); },
        closeCard: () => closeCard(), hideEnd: () => hideEnd(),
        astrolabe: () => ({ open: !!(astro && card === astro.card), lit: astro ? astro.lit : 0, done: !!(astro && astro.done), kept: flag(KEYS.astro),
          stars: astro ? astro.card.querySelectorAll('.fda-star.is-on').length : 0, raise: !!(card && card.querySelector('.fdc-raise')) }),
        raiseAstrolabe: () => raiseAstrolabe(),
        descent: () => ({ on: descending(), shot: view.shot, still: !!still, lamp: W ? [W.lamp.position.x, W.lamp.position.y, W.lamp.position.z].map(r3) : null, walker: !!(W && W.walker.visible) }),
        ledger: () => ({ open: ledgerOpen(), cells: el.ledgerGrid ? Array.prototype.map.call(el.ledgerGrid.children, (li) => li.textContent) : [] })
      };
    })();
