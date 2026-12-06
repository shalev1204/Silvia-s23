    // =========================================================================
    // STATION 22 · THE WHISPERING GALLERY (Tower III, Stage Path · node 42)
    // An elliptical hall laid out with two pins and a string: a whisper at one pin (a focus) is heard at the other,
    // and nowhere else. The raiders whisper at the east focus. Sheet 20B (already printed) draws the gallery and marks
    // the west pin with the listening rose (3 varas from the middle: 3, 4, 5); the hall is dark, so Silvia reads it there and walks Hermes to it,
    // in a 3D hall with a little plan in its corner. Only within a vara of it does the whisper come through (the side
    // it comes from only once the hints say so), so the page, not the hall, finds the pin; at the focus the words are clear,
    // and the tune the niche played for them comes across the hall. They played it back note for note and it stayed
    // shut: the gallery is a mirror for sound, so Silvia plays it from its last note to its first.
    // Rebuilt longer (7-12-2026, scratch/verifications/longer_games/s22/DESIGN.md), in three acts: I the rose (as before);
    // II the bells of the west frame, left on the wrong hooks by the Ashes and one in the dust, hung again from low to high by ear;
    // III the echo in four growing rounds (3, 4, 5, then the six notes of the tune), each answered in mirror drawing one of the
    // four latches of the niche. No digits are written while the niche plays: only the bell glows as it sounds.
    // Without sound every whisper is written and every bell glows as it rings.
    // The plan comes from web/assets/js/whisper-gallery-data.js (scripts/journal/whisper_gallery.py), the same
    // geometry as the sheet. Reward: Fragment III of the mirror of Tower III (no Ledger line: the Stage Path gives no equations).
    // =========================================================================
    (function initWhisperingGallery() {
      const modal = document.getElementById('modal-whispering-gallery');
      const G = window.WHISPER_GALLERY;
      if (!modal || !G) return;
      const sfx = window.sfx || null;
      const $ = (id) => document.getElementById(id);
      const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
      const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
      const cue = (kind, o) => { const a = window.EclipseAmbience; return !!(a && a.sfx && a.sfx(kind, o)); };
      const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const HOWTO_KEY = 'order_gallery_howto', CINE_INTRO = 'order_gallery_cine_intro';
      const GESTURE_KEY = 'order_whispering_gallery_gesture_seen';   // she has slid the listening horn herself: the ghost hand rests
      // a recorded effect of the Stage Path (hub/js/stage-frame.js); false while it is not loaded, so the room's own cue follows it
      const stageSound = (name, o) => { try { return !!(window.StageFrame && window.StageFrame.sound && window.StageFrame.sound(name, o)); } catch (e) { return false; } };
      // a drag can cross several half-varas in one frame: one footstep per 120 ms, one held breath per 700 ms
      let lastStep = 0, lastBreath = 0;
      const every = (last, ms) => performance.now() - last >= ms;
      const KEYS = {
        done: 'order_whispering_gallery_completed',
        focus: 'order_whispering_gallery_focus',
        pebble: 'order_whispering_gallery_pebble',   // 'used': Aurelia's tuning pebble has rung its note here (lent, not spent)
        act: 'order_whispering_gallery_act',         // '2' hanging the bells, '3' the echo (act I is "not yet on the pin")
        frame: 'order_whispering_gallery_frame',     // JSON: the bell on each of the five hooks and on the floor (-1: none)
        latches: 'order_whispering_gallery_latches', // '0'..'4': rounds of the echo answered, latches of the niche drawn
        misses: 'order_whispering_gallery_misses'    // wrong answers to the echo (for the reward: the hints count every second)
      };
      const NODE = 42;
      const NS = 'http://www.w3.org/2000/svg';
      const K = 90;                                 // pixels of the plan per vara
      const STEP = 0.5;                             // Hermes moves half a vara at a time
      const START = [0, -3.5];                      // just inside the door
      const HEAR = 1;                               // how far from the focus a whisper still reaches the ear
      const CLEAR = 0.5;                            // and where it is clear
      const ASH = 1;                                // how close to the raiders Hermes dares to go
      const listenAt = G.foci[G.raiders === 'east' ? 'west' : 'east'];
      const raidersAt = G.foci[G.raiders];
      // The five bells of the niche, the biggest (lowest) first; the tune the niche plays, and its mirror
      const BELLS = [523.25, 587.33, 659.25, 783.99, 880.0];
      const BELL_NAMES = ['the biggest bell', 'the second bell', 'the middle bell', 'the fourth bell', 'the smallest bell'];
      const TUNE = [0, 2, 4, 3, 1, 2];
      const MIRROR = TUNE.slice().reverse();
      // The echo of Act III: four rounds the far frame plays, growing; the last is the tune itself
      const ROUNDS = [[2, 4, 1], [3, 0, 4, 1], [4, 1, 3, 0, 2], TUNE];
      const mirrorOf = (r) => ROUNDS[r].slice().reverse();
      const NOTE_S = 0.72;                          // a note of the echo (slower than a scale, so an ear can hold it)
      const SCALE_S = 0.5;                          // a bell of the frame rung left to right (Act II)
      const ECHO_WAIT = 10;                         // seconds before the niche can be asked to play again: the echo must die away
      const NEXT_ROUND = 5.2;                       // seconds from a latch drawn to the next round played
      const FLOOR = 5;                              // the sixth place of the frame: the dust under it
      const WHISPER = 'It played its tune for us again. We played it back to it, note for note, and the niche stayed shut. Then it is not a tune. It is a reflection. Leave it. She will come.';

      const el = {
        close: $('btn-close-gallery'), speaker: $('gallery-speaker'), plan: $('gallery-plan'), where: $('gallery-where'),
        heard: $('gallery-heard'), listen: $('btn-gallery-listen'), focusFeedback: $('gallery-focus-feedback'),
        bellsCard: $('gallery-bells-card'), bells: $('gallery-bells'), played: $('gallery-played'), again: $('btn-gallery-again'),
        restart: $('btn-gallery-restart'), echoFeedback: $('gallery-echo-feedback'), sound: $('gallery-sound'), hint: $('gallery-hint'),
        victory: $('gallery-victory'), victoryText: $('gallery-victory-text'), fragment: $('gallery-fragment-svg'),
        done: $('btn-gallery-reward'), dispatch: $('gallery-dispatch-text'),
        stage: $('gallery3d-stage'), stage3d: $('gallery3d-canvas'), subtitle: $('gallery3d-subtitle'), fade: $('gallery3d-fade'),
        status: $('gallery3d-status'), howto: $('gallery3d-howto'), help: $('btn-gallery-howto'),
        ring: $('btn-gallery-ring'), latches: $('gallery-latches'), bellsLead: $('gallery-bells-lead'), bellsActions: $('gallery-bells-actions'),
        frameCard: $('gallery-frame-card'), frameLead: $('gallery-frame-lead'), frameFeedback: $('gallery-frame-feedback')
      };

      const isDone = () => get(KEYS.done) === 'true';
      const atFocus = () => isDone() || get(KEYS.focus) === 'true';
      const soundOn = () => !(window.EclipseAmbience && window.EclipseAmbience.state().muted);
      // the act she is in: 1 the rose, 2 the bells of the frame, 3 the echo (and 3 once won). An old save on the pin (the first
      // game had no frame to hang) begins Act II with a fresh muddle of bells.
      const act = () => {
        if (isDone()) return 3;
        if (!atFocus()) return 1;
        return get(KEYS.act) === '3' ? 3 : 2;
      };
      const latches = () => (isDone() ? 4 : Math.max(0, Math.min(3, parseInt(get(KEYS.latches) || '0', 10) || 0)));
      const ORDERED = [0, 1, 2, 3, 4, -1];
      // the bells as the Ashes left them: on the wrong hooks, none in its place, and one fallen into the dust (chosen once, then kept)
      function muddle() {
        let p;
        do { p = [0, 1, 2, 3, 4].sort(() => Math.random() - 0.5); } while (p.some((b, h) => b === h));
        const fallen = Math.floor(Math.random() * 5);
        const f = p.concat([p[fallen]]); f[fallen] = -1;
        return f;
      }
      function frameOf() {
        if (act() === 3) return ORDERED.slice();
        let f = null;
        try { f = JSON.parse(get(KEYS.frame) || 'null'); } catch (e) { f = null; }
        const ok = Array.isArray(f) && f.length === 6 && [0, 1, 2, 3, 4].every((b) => f.filter((x) => x === b).length === 1) && f.filter((x) => x === -1).length === 1;
        if (!ok) { f = muddle(); set(KEYS.frame, JSON.stringify(f)); }
        return f;
      }
      const hungRight = (f) => [0, 1, 2, 3, 4].every((h) => f[h] === h);
      const allHung = (f) => f[FLOOR] === -1;

      // Hints climb three levels (hub/js/hint-ladder.js), one ladder for each half of the room
      const focusHints = window.EclipseHints.define({
        id: 's22-focus', station: 'Station 22', title: 'where the pins stood', group: 'stage',
        anchor: el.focusFeedback, solved: atFocus,
        texts: [
          'Look at the plan on the page “The Whispering Gallery”, Silvia: on the west side of the floor there is a rose, the listening rose. The western pin stood there. The hall is too dark for Hermes to see it, so find it on the page and walk him to it.',
          'The rose lies on the long axis, the line that runs through the middle of the hall from west to east. Walk Hermes along that line toward the west and compare where he stands on the little plan with where the rose is on the page.',
          'Let us measure together. The string is ten varas, five on each side: from the top of the short axis, four varas above the middle, five varas reach the long axis three varas from the middle. So the rose is three varas west of the middle, on the long axis. Bring Hermes there and listen.'
        ]
      });
      const echoHints = window.EclipseHints.define({
        id: 's22-echo', station: 'Station 22', title: 'the tune of the niche', group: 'stage',
        anchor: el.echoFeedback, solved: isDone, active: () => act() === 3,
        texts: [
          'The raiders answered the niche note for note, and it stayed shut. Your page “The Whispering Gallery” says how this vault wants to be answered.',
          'In a mirror the last thing comes first. Whatever the niche plays, begin with its last note.',
          'Hear it once more and write the bells down on paper as they ring, counting from the left. Then play your list from its end.'
        ]
      });
      const bellsHints = window.EclipseHints.define({
        id: 's22-bells', station: 'Station 22', title: 'the bells of the frame', group: 'stage',
        anchor: el.frameFeedback, solved: () => act() === 3, active: () => act() === 2,
        texts: [
          'The Order hung these bells as a scale, from the deepest voice to the highest. Strike each one and listen before you hang it.',
          'Strike two bells one after the other: the lower voice goes further left. Without sound, the bigger, duller bell is the lower one.',
          'Find the deepest bell and hang it on the left hook; then the deepest of the rest, and so on. The one in the dust belongs on the frame too.'
        ]
      });

      // ---- the plan ----
      let pos = START.slice();
      let drawn = false;
      const mk = (tag, attrs, parent) => {
        const n = document.createElementNS(NS, tag);
        Object.keys(attrs).forEach((k) => n.setAttribute(k, attrs[k]));
        if (parent) parent.appendChild(n);
        return n;
      };
      const X = (x) => x * K, Y = (y) => -y * K;
      let hermes = null, waves = null, missG = null;
      // where he has listened in vain this visit: a little cross on the plan for each place, the older ones fading
      let misses = [];
      function paintMisses() {
        if (!missG) return;
        missG.textContent = '';
        misses.forEach((m, i) => {
          const age = misses.length - 1 - i, o = Math.max(0.2, 0.95 - age * 0.15), s = 13;
          const g = mk('g', { class: 'gallery-miss' + (age === 0 ? ' is-new' : ''), transform: 'translate(' + X(m[0]) + ' ' + Y(m[1]) + ')', style: 'opacity:' + o.toFixed(2) }, missG);
          mk('line', { x1: -s, y1: -s, x2: s, y2: s }, g);
          mk('line', { x1: -s, y1: s, x2: s, y2: -s }, g);
        });
      }
      function markMiss(x, y) {
        misses = misses.filter((m) => m[0] !== x || m[1] !== y).concat([[x, y]]).slice(-6);
        paintMisses();
      }
      function drawPlan() {
        if (drawn || !el.plan) return;
        drawn = true;
        mk('ellipse', { cx: 0, cy: 0, rx: G.a * K + 14, ry: G.b * K + 14, class: 'gallery-wall-out' }, el.plan);
        mk('ellipse', { cx: 0, cy: 0, rx: G.a * K, ry: G.b * K, class: 'gallery-floor' }, el.plan);
        mk('line', { x1: X(-G.a), y1: 0, x2: X(G.a), y2: 0, class: 'gallery-axis' }, el.plan);
        mk('line', { x1: 0, y1: Y(G.b), x2: 0, y2: Y(-G.b), class: 'gallery-axis' }, el.plan);
        G.columns.forEach((c) => mk('circle', { cx: X(c[0]), cy: Y(c[1]), r: G.column_r * K, class: 'gallery-column' }, el.plan));
        mk('rect', { x: -0.45 * K, y: Y(-G.b) - 10, width: 0.9 * K, height: 24, class: 'gallery-door' }, el.plan);
        const label = (t, x, y, anchor) => { const n = mk('text', { x, y, class: 'gallery-label', 'text-anchor': anchor || 'middle' }, el.plan); n.textContent = t; };
        label('W', X(-G.a) - 30, 12); label('E', X(G.a) + 30, 12); label('N', 0, Y(G.b) - 24); label('door', 0, Y(-G.b) + 52);
        missG = mk('g', { class: 'gallery-misses', 'aria-hidden': 'true' }, el.plan);
        waves = mk('g', { class: 'gallery-waves' }, el.plan);
        hermes = mk('g', { class: 'gallery-hermes' }, el.plan);
        mk('circle', { r: 22, class: 'gallery-hermes-ring' }, hermes);
        mk('circle', { r: 9, class: 'gallery-hermes-dot' }, hermes);
        el.plan.addEventListener('pointerdown', (e) => { if (!atFocus()) { e.preventDefault(); dragging = e.pointerId; try { el.plan.setPointerCapture(e.pointerId); } catch (err) {} moveToPointer(e); el.plan.focus(); } });
        const end = (e) => { if (dragging === e.pointerId) dragging = null; };
        // a mouse whose button is already up (its release was lost with the capture) only hovers: it no longer leads him
        el.plan.addEventListener('pointermove', (e) => { if (dragging !== e.pointerId) return; if (e.pointerType === 'mouse' && !e.buttons) end(e); else moveToPointer(e); });
        el.plan.addEventListener('pointerup', end);
        el.plan.addEventListener('pointercancel', end);
        el.plan.addEventListener('lostpointercapture', end);
        const keys = (e) => {
          if (atFocus() || (cine && cine.active)) return;
          const moves = { ArrowLeft: [-STEP, 0], ArrowRight: [STEP, 0], ArrowUp: [0, STEP], ArrowDown: [0, -STEP] };
          if (moves[e.key]) { e.preventDefault(); moveTo(pos[0] + moves[e.key][0], pos[1] + moves[e.key][1]); }
          else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); listenHere(); }
        };
        el.plan.addEventListener('keydown', keys);
        if (el.stage) el.stage.addEventListener('keydown', (e) => { if (e.target === el.stage) keys(e); });
      }
      let dragging = null;
      function moveToPointer(e) {
        const pt = el.plan.createSVGPoint();
        pt.x = e.clientX; pt.y = e.clientY;
        const m = el.plan.getScreenCTM();
        if (!m) return;
        const p = pt.matrixTransform(m.inverse());
        moveTo(p.x / K, -p.y / K);
      }
      const snap = (v) => Math.round(v / STEP) * STEP;
      const inside = (x, y) => (x * x) / Math.pow(G.a - 0.45, 2) + (y * y) / Math.pow(G.b - 0.45, 2) <= 1.0001;
      const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
      // Hermes on the radio while he searches: once in a visit as the whisper first reaches him, once as it becomes almost words,
      // once as it comes clear, and once if she leads him too near the raiders' fire (each said once, so the radio never nags)
      const radio = (text) => { try { if (window.GameRadio && window.GameRadio.say) window.GameRadio.say(text); } catch (e) {} };
      const SEARCH_LINES = [
        null,
        'Something, Silvia. A murmur, very far off, like the sea in a shell.',
        'Almost words now. Like voices through a closed door.',
        'There! Every word, as if they stood at my shoulder. Tell me to stand still and listen.'
      ];
      let heardLevel = 0, ashSaid = false, radioT = 0;
      // he speaks of where the horn has come to rest, not of every half-vara it crosses on the way
      const searchRadioSoon = () => { clearTimeout(radioT); radioT = setTimeout(searchRadio, 550); };
      function searchRadio() {
        if (atFocus() || modal.style.display === 'none') return;
        if (view.grab && view.grab.live) { searchRadioSoon(); return; }
        const c = clarity(), lvl = clear() ? 3 : c >= 0.4 ? 2 : c > 0 ? 1 : 0;
        if (lvl > heardLevel) { heardLevel = lvl; radio(SEARCH_LINES[lvl]); }
      }
      function ashWarn() {
        if (!ashSaid) { ashSaid = true; radio('Too close! I can feel the heat of their embers. Back, back, quietly.'); }
        if (every(lastBreath, 700)) { lastBreath = performance.now(); cue('heart'); }
        focusFeedback('Ash, very close, and someone breathing in the dark just ahead. Hermes holds his breath and steps back.', 'error');
      }
      function moveTo(x, y) {
        if (atFocus()) return false;
        x = snap(x); y = snap(y);
        if (!inside(x, y) || (x === pos[0] && y === pos[1])) return false;
        if (dist([x, y], raidersAt) <= ASH) { ashWarn(); return false; }
        const wasClear = clear();
        pos = [x, y];
        if (el.focusFeedback && el.focusFeedback.classList.contains('is-error')) {
          focusFeedback('', '');
          // and the notice on the scene that spoke it: "nothing reaches him here" no longer holds once he has moved
          const toast = el.stage && el.stage.querySelector('.calm-toast.is-error.is-on');
          if (toast) toast.classList.remove('is-on');
        }
        // stepping into the clear zone, the whisper comes round the walls; otherwise a footstep
        if (!wasClear && clear()) cue('echo', { deg: 9, n: 2, v: 0.05 });
        else if (every(lastStep, 120)) { lastStep = performance.now(); cue('step'); }
        paintHermes();
        hearing();
        searchRadioSoon();
        return true;
      }

      // ---- what reaches the ear where Hermes stands ----
      const clarity = () => Math.max(0, 1 - dist(pos, listenAt) / HEAR);
      const clear = () => dist(pos, listenAt) <= CLEAR + 1e-9;
      // The listening horn is at Hermes's ear, and between two half-varas it is wherever he is at this instant: what she hears
      // and the rings of light follow it without a step (the words in the panel, and what counts when she listens, stay by the half-vara)
      const earAt = () => (W && W.hermes && !atFocus() ? [W.hermes.position.x / U, -W.hermes.position.z / U] : pos);
      const liveClarity = () => Math.max(0, 1 - dist(earAt(), listenAt) / HEAR);
      function whereText() {
        const varas = (v) => v === 0.5 ? 'half a vara' : v === 1 ? '1 vara' : v + ' varas';
        const ew = pos[0] === 0 ? 'on the short axis' : varas(Math.abs(pos[0])) + ' ' + (pos[0] < 0 ? 'west' : 'east');
        const ns = pos[1] === 0 ? 'on the long axis' : varas(Math.abs(pos[1])) + ' ' + (pos[1] < 0 ? 'south' : 'north');
        return 'Hermes stands ' + (pos[0] === 0 && pos[1] === 0 ? 'in the middle of the gallery' : ew + ', ' + ns) + '.';
      }
      // The whisper as it reaches the ear: the farther, the more of it is lost (always the same letters for the same place)
      function garble(c) {
        let out = '', n = 0;
        for (let i = 0; i < WHISPER.length; i++) {
          const ch = WHISPER[i];
          if (!/[A-Za-z]/.test(ch)) { out += ch; continue; }
          n = (n * 31 + i * 17 + 7) % 101;
          out += n / 101 < c ? ch : '·';
        }
        return out;
      }
      function side() {
        if (focusHints.level() < 2) return '';   // the hall does not say where the pin is until the hints do
        const dx = listenAt[0] - pos[0], dy = listenAt[1] - pos[1];
        const parts = [];
        if (Math.abs(dx) >= STEP) parts.push(dx < 0 ? 'from your left' : 'from your right');
        if (Math.abs(dy) >= STEP) parts.push(dy > 0 ? 'from the far wall' : 'from behind you, toward the door');
        return parts.join(' and ');
      }
      function hearing() {
        if (el.where) el.where.textContent = whereText();
        const c = clarity();
        if (el.plan) el.plan.setAttribute('aria-valuetext', whereText());
        if (el.heard) {
          if (atFocus()) el.heard.textContent = '“' + WHISPER + '”';
          else if (c <= 0) el.heard.textContent = 'Nothing but your own breath and the hiss of the dark. No whisper reaches here.';
          else if (clear()) el.heard.textContent = 'Clear as a bell, ' + (side() || 'from all around') + ': “' + WHISPER.split('. ')[0] + '…”';
          else el.heard.textContent = (c < 0.4 ? 'A faint murmur' : 'Whispering, almost words') + (side() ? ', ' + side() : '') + ': “' + garble(c).slice(0, 64) + '…”';
          el.heard.classList.toggle('is-faint', c > 0 && !clear() && !atFocus());
        }
        whisperSound(atFocus() ? 0 : liveClarity());
        paintWaves(atFocus() ? 1 : c);
        mood();
        statusLine();
      }
      // the stage music leans in as the whisper clears, and falls silent while the bells must be heard
      function mood() {
        const amb = window.EclipseAmbience;
        if (amb && amb.intensity) amb.intensity(isDone() ? 0.6 : atFocus() ? 0.15 : 0.3 + 0.15 * clarity());
        if (amb && amb.hush) amb.hush(atFocus() && !isDone());
      }
      function paintHermes() {
        if (hermes) hermes.setAttribute('transform', 'translate(' + X(pos[0]) + ' ' + Y(pos[1]) + ')');
      }
      function paintWaves(c) {
        if (!waves) return;
        waves.textContent = '';
        if (c <= 0) return;
        for (let i = 1; i <= 3; i++) mk('circle', { cx: X(pos[0]), cy: Y(pos[1]), r: ((24 + i * 14) * (1.5 - 0.5 * c)).toFixed(1), class: 'gallery-wave', style: 'opacity:' + (c * (1 - i * 0.22)).toFixed(2) }, waves);
      }

      // ---- sound: a whisper of filtered noise, panned toward where it comes from; bells for the tune ----
      let audio = null;
      function ensureAudio() {
        if (!soundOn()) return null;
        try {
          if (!audio) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return null;
            const ctx = new Ctx();
            const master = ctx.createGain();
            master.gain.value = 0.9;
            master.connect(ctx.destination);
            audio = { ctx, master, whisper: null };
          }
          if (audio.ctx.state !== 'running') Promise.resolve(audio.ctx.resume()).catch(() => {});
          loadBells(audio);
          return audio;
        } catch (e) { return null; }
      }
      function whisperSound(c) {
        const a = c > 0 && modal.style.display !== 'none' ? ensureAudio() : audio;
        if (!a) return;
        const { ctx } = a;
        if (!a.whisper && c > 0) {
          const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
          const d = buf.getChannelData(0);
          for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
          const src = ctx.createBufferSource();
          src.buffer = buf; src.loop = true;
          const band = ctx.createBiquadFilter();
          band.type = 'bandpass'; band.Q.value = 1.4; band.frequency.value = 2600;
          const syll = ctx.createGain();              // syllables: the noise breathes four or five times a second
          syll.gain.value = 0.5;
          const lfo = ctx.createOscillator(), depth = ctx.createGain();
          lfo.frequency.value = 4.6; depth.gain.value = 0.45;
          lfo.connect(depth); depth.connect(syll.gain);
          const level = ctx.createGain();
          level.gain.value = 0;
          const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
          src.connect(band); band.connect(syll); syll.connect(level);
          if (pan) { level.connect(pan); pan.connect(a.master); } else level.connect(a.master);
          src.start(); lfo.start();
          a.whisper = { src, lfo, level, band, pan, hiss: syll, voice: null, vband: null, vgain: null };
          voiceInto(a, a.whisper);
        }
        if (!a.whisper) return;
        const t = ctx.currentTime, w = a.whisper;
        w.level.gain.cancelScheduledValues(t);
        w.level.gain.setTargetAtTime(soundOn() ? 0.5 * c * c : 0, t, 0.12);
        w.band.frequency.setTargetAtTime(1400 + 1800 * c, t, 0.12);
        if (w.vband) {
          // far from the pin a thread of it, thin as a reed; on the pin the whole whisper, and the hiss of the dark falls away
          w.vband.Q.setTargetAtTime(7 - 6.5 * c, t, 0.12);
          w.vband.frequency.setTargetAtTime(3000 - 400 * c, t, 0.12);
          w.vgain.gain.setTargetAtTime(1.2 + 2.2 * c, t, 0.12);
          w.hiss.gain.setTargetAtTime(0.5 - 0.3 * c, t, 0.12);
        }
        // it sits in the ear on the side of the pin, and crosses from one ear to the other as the horn crosses it
        if (w.pan) w.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, (listenAt[0] - earAt()[0]) / 0.8)), t, 0.1);
      }
      // The recorded whisper (the Stage Path's one stereo effect), decoded once for this room so that it can run on and follow
      // the horn: folded to one channel, so that which ear it is in depends on where she holds the horn and on nothing else
      let voiceBuf = null, voiceAsked = false;
      function voiceInto(a, w) {
        const join = () => {
          if (!voiceBuf || audio !== a || a.whisper !== w || w.voice) return;
          try {
            const { ctx } = a, src = ctx.createBufferSource();
            src.buffer = voiceBuf; src.loop = true;
            const mono = ctx.createGain();
            mono.channelCount = 1; mono.channelCountMode = 'explicit'; mono.channelInterpretation = 'speakers';
            const vband = ctx.createBiquadFilter();
            vband.type = 'bandpass'; vband.frequency.value = 3000; vband.Q.value = 7;
            const vgain = ctx.createGain();
            vgain.gain.value = 1.2;
            src.connect(mono); mono.connect(vband); vband.connect(vgain); vgain.connect(w.level);
            src.start();
            w.voice = src; w.vband = vband; w.vgain = vgain;
          } catch (e) {}
        };
        if (voiceBuf) { join(); return; }
        if (voiceAsked || typeof fetch !== 'function') return;
        voiceAsked = true;
        fetch('./assets/audio/stage/sfx/whisper_pass.mp3').then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); })
          .then((b) => new Promise((ok, no) => a.ctx.decodeAudioData(b, ok, no)))
          .then((buf) => { voiceBuf = buf; if (audio && audio.whisper) voiceInto(audio, audio.whisper); })
          .catch(() => { voiceAsked = false; });
      }
      function hush() {
        if (!audio || !audio.whisper) return;
        const w = audio.whisper;
        audio.whisper = null;
        try { w.level.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.08); } catch (e) {}
        setTimeout(() => { try { w.src.stop(); w.lfo.stop(); if (w.voice) w.voice.stop(); } catch (e) {} }, 400);
      }
      // the five bells of the niche, recorded (web/assets/audio/stage/sfx/bell_*.mp3, the same C5 D5 E5 G5 A5 as BELLS);
      // until they have loaded, or if they cannot, the bells are drawn from sine partials as before
      const BELL_FILES = ['C5', 'D5', 'E5', 'G5', 'A5'];
      let bellBufs = null, bellsAsked = false;
      function loadBells(a) {
        if (bellBufs || bellsAsked || typeof fetch !== 'function') return;
        bellsAsked = true;
        Promise.all(BELL_FILES.map((n) => fetch('./assets/audio/stage/sfx/bell_' + n + '.mp3')
          .then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); })
          .then((b) => new Promise((ok, no) => a.ctx.decodeAudioData(b, ok, no)))))
          .then((bufs) => { bellBufs = bufs; })
          .catch(() => { bellsAsked = false; });
      }
      function bell(i, at, pan, vol) {
        const a = ensureAudio();
        if (!a) return;
        const { ctx } = a;
        const t = at || ctx.currentTime;
        if (bellBufs && bellBufs[i]) {
          try {
            const src = ctx.createBufferSource(), g = ctx.createGain();
            src.buffer = bellBufs[i]; g.gain.value = 0.62 * (vol || 1);
            src.connect(g);
            if (ctx.createStereoPanner && pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(a.master); }
            else g.connect(a.master);
            src.start(Math.max(t, ctx.currentTime));
            return;
          } catch (e) {}
        }
        const out = ctx.createGain();
        out.gain.setValueAtTime(0.0001, t);
        out.gain.exponentialRampToValueAtTime(0.32 * (vol || 1), t + 0.01);
        out.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
        let tail = out;
        if (ctx.createStereoPanner && pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; out.connect(p); tail = p; }
        tail.connect(a.master);
        [[1, 1], [2.0, 0.35], [2.76, 0.18], [5.4, 0.06]].forEach(([m, g]) => {
          const o = ctx.createOscillator(), og = ctx.createGain();
          o.type = 'sine'; o.frequency.value = BELLS[i] * m; og.gain.value = g;
          o.connect(og); og.connect(out);
          o.start(t); o.stop(t + 1.7);
        });
      }

      function say(text) { if (el.dispatch) el.dispatch.textContent = '"' + text + '"'; }
      function statusLine() {
        if (!el.status) return;
        el.status.textContent = isDone() ? '✦ The niche is open · Fragment III'
          : act() === 2 ? 'On the west pin ✓ · ' + (playing ? 'the frame is ringing' : 'hang the five bells, low to high')
          : atFocus() ? 'The echo · round ' + (latches() + 1) + ' of 4 · ' + (playing ? 'the niche is playing' : latches() === 1 ? '1 latch drawn' : latches() + ' latches drawn')
          : 'Searching for the west pin · ' + Math.abs(pos[0]) + (pos[0] < 0 ? ' W' : pos[0] > 0 ? ' E' : '') + ', ' + Math.abs(pos[1]) + (pos[1] < 0 ? ' S' : pos[1] > 0 ? ' N' : '');
      }
      function feedbackTo(node, text, kind, quiet) {
        if (!node) return;
        // the scene says it in a subtitle: the panel keeps it, the scene shows it once (as in Stations 26 and 27)
        if (quiet) node.dataset.calmQuiet = '1'; else delete node.dataset.calmQuiet;
        node.textContent = text;
        node.classList.toggle('is-error', kind === 'error');
        node.classList.toggle('is-ok', kind === 'ok');
      }
      const focusFeedback = (t, k) => feedbackTo(el.focusFeedback, t, k);
      // (Act II speaks in its own card, Act III in the echo's)
      const echoFeedback = (t, k, quiet) => feedbackTo(act() === 2 && el.frameFeedback ? el.frameFeedback : el.echoFeedback, t, k, quiet);

      // ---- the first half: stand where a pin stood ----
      function listenHere() {
        if (atFocus()) return;
        if (clear()) {
          // what he was about to say about the whisper is overtaken: he is listening now
          clearTimeout(radioT);
          try { if (window.GameRadio && window.GameRadio.hush) window.GameRadio.hush(); } catch (e) {}
          set(KEYS.focus, 'true');
          pos = listenAt.slice();
          paintHermes();
          // pitchless on purpose: the niche's tune follows in 1.4 s and must be heard alone
          if (!stageSound('whisper_pass', { volume: 0.7 }) && !cue('whoosh', { dur: 0.9 }) && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
          focusFeedback('Here: where the west pin stood. Every word from the east pin arrives at once, from all the walls together.', 'ok');
          sceneFocus();
          say("Silvia, I can hear them as if they were at my shoulder. Two of the Ashes, at the far end of the gallery, and they have no idea that the walls carry every word to me. Listen. And under my feet a bronze plate rings hollow. Against the wall ahead stands a frame of bells, all in a muddle: bells on the wrong hooks, and one lying in the dust. Behind them a niche in the wall, shut with four latches.");
          try { window.EclipseRadio && window.EclipseRadio.beat('s22-focus', { who: 'Aurelia', text: 'Hold your breath — every whisper slides straight across this vault to where Hermes stands.' }); } catch (e) {}
          frameOf();
          render();
          clearTimeout(actT);
          actT = setTimeout(startFrame, reduced() ? 600 : 5200);
          return;
        }
        if (!cue('wrong') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        focusFeedback(clarity() > 0 ? 'Words, almost, but they slip away. Not quite where the pin stood.' : 'Hermes holds still and listens. Nothing reaches him here.', 'error');
        markMiss(pos[0], pos[1]);
        sceneMiss();
        focusHints.fail();
        render();
      }

      // ---- Live words from the two of them on the radio (game-radio.js): a key makes a line once a visit ----
      function talk(entry, key) {
        if (!entry || modal.style.display === 'none') return;
        try {
          if (key && window.EclipseRadio && window.EclipseRadio.beat) window.EclipseRadio.beat(key, entry, { force: true });
          else if (window.GameRadio && window.GameRadio.say) window.GameRadio.say(entry);
        } catch (e) {}
      }
      const FRAME_MISS_REACT = {
        1: { who: 'Hermes', text: 'Not yet. The scale trips over itself, like me on a stair in the dark.' },
        2: { who: 'Aurelia', text: 'Strike two side by side, little bird. The lower voice belongs further left.' },
        4: { who: 'Hermes', text: 'Slowly. One pair at a time. My ears are old, Silvia; yours are not.' }
      };
      const ROUND_WORDS = [
        'From across the hall, the far frame plays three notes, and falls silent.',
        'Four notes this time, from the far frame.',
        'Five notes now. The niche is testing how well you listen.',
        'Six notes: the whole tune of the niche, the one the raiders could not answer.'
      ];
      const ROUND_REACT = [
        { who: 'Hermes', text: 'Three notes from the far end. Short, like a knock at a door.' },
        { who: 'Aurelia', text: 'Four now. It is testing whether we really listen.' },
        { who: 'Hermes', text: 'Five. It grows each time, Silvia, like a story told again.' },
        { who: 'Aurelia', text: 'Six. This is the whole tune, the one the raiders could not answer.' }
      ];
      const LATCH_REACT = [
        { who: 'Hermes', text: 'A click inside the niche! One latch drawn back, I would swear to it.' },
        { who: 'Aurelia', text: 'The second latch. The bronze still remembers how to listen.' },
        { who: 'Hermes', text: 'Three latches open. One more, Silvia, and the little door is ours.' }
      ];
      const ECHO_MISS_REACT = {
        1: { who: 'Aurelia', text: 'Close, but the gallery heard another story. Hear it again once the echo has died.' },
        3: { who: 'Hermes', text: 'Hum it to yourself first, Silvia. Then turn it round, like a glove.' },
        6: { who: 'Aurelia', text: 'Pencil and paper, little bird. Even I wrote my songs down.' }
      };
      const num = (k) => parseInt(get(k) || '0', 10) || 0;

      // ---- the second half: the bells of the frame, then the echo ----
      let playing = false, entered = [], lifted = -1, actT = 0, roundT = 0, waitT = 0, playEnd = 0, playTimers = [];
      let saidThisVisit = {};
      const later = (fn, ms) => { playTimers.push(setTimeout(fn, ms)); };
      const busyScreen = () => !!((el.howto && !el.howto.hidden) || (cine && cine.active) || (reward && reward.isOpen()));
      function stopPlaying() {
        playTimers.forEach(clearTimeout); playTimers = [];
        clearTimeout(actT); clearTimeout(roundT); clearTimeout(waitT);
        playing = false; lifted = -1;
        if (el.again) el.again.classList.remove('is-waiting');
      }
      // Act II begins: the frame beside him, in a muddle
      function startFrame() {
        if (modal.style.display === 'none' || act() !== 2 || isDone()) return;
        if (busyScreen() || playing) { clearTimeout(actT); actT = setTimeout(startFrame, 1200); return; }
        if (get(KEYS.act) == null) set(KEYS.act, '2');
        const begun = lifted >= 0 || saidThisVisit.first || saidThisVisit.floor;   // she did not wait for him: no instructions over her play
        frameOf();
        if (!cue('shimmer', { deg: 9 }) && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        talk({ who: 'Hermes', text: 'The frame beside me is a mess, Silvia. Bells on the wrong hooks, one in the dust. The Ashes have been at it.' }, 's22-act2');
        later(() => talk({ who: 'Aurelia', text: 'The Order hung them low to high, the deep voice on the left. Strike each one, little bird, and listen.' }, 's22-act2b'), 4200);
        if (!begun) echoFeedback('Tap a bell to strike it and lift it, then tap a hook to hang it there. Deep voices on the left, high ones on the right.', '', !!W);
        subtitle('Beside Hermes the frame of bells hangs crooked: bells on the wrong hooks, and one fallen into the dust beneath.', 5, 'act');
        render();
      }
      // a bell of the frame struck where it hangs (or lies): it rings, swings and glows
      function ringBell(b, slot, vol) {
        bell(b, 0, slot === FLOOR ? -0.1 : -0.5 + slot * 0.25, vol || 1);
        glow(slot);
        if (W && W.west.bells[b]) W.west.bells[b].t = performance.now();
      }
      // Act II: she taps a place of the frame (a hook, 0..4, or the dust under it, FLOOR). A first tap strikes the bell there and
      // lifts it; a second tap hangs it where she taps (the bell already there changes places with it); a tap on the lifted bell
      // strikes it again and sets it back
      function tapSlot(s) {
        if (act() !== 2 || playing || !atFocus() || isDone() || s < 0 || s > FLOOR) return false;
        const f = frameOf();
        if (lifted < 0) {
          if (f[s] < 0) {
            cue('tick', { f: 700, v: 0.04 });
            echoFeedback(s === FLOOR ? 'Nothing lies in the dust now.' : 'An empty hook. Lift a bell first, then tap here to hang it.', '');
            return false;
          }
          lifted = s;
          ringBell(f[s], s);
          if (s === FLOOR && !saidThisVisit.floor) { saidThisVisit.floor = true; talk({ who: 'Aurelia', text: 'That one fell. Gently now. A bell that hits the stone sings flat forever.' }); }
          else if (!saidThisVisit.first) { saidThisVisit.first = true; talk({ who: 'Hermes', text: 'Listen to that. Each one has its own voice, like the singers of a choir.' }); }
          echoFeedback(s === FLOOR ? 'Hermes lifts the fallen bell out of the dust. Tap a hook to hang it.' : 'Hermes lifts the bell off its hook. Tap another hook to hang it there, or tap it again to set it back.', '');
          paintFrame(); syncBells();
          return true;
        }
        if (lifted === s) {
          ringBell(f[s], s);
          lifted = -1;
          echoFeedback('Back where it was.', '');
          paintFrame(); syncBells();
          return true;
        }
        const from = lifted, b = f[from], o = f[s];
        f[s] = b; f[from] = o;
        lifted = -1;
        set(KEYS.frame, JSON.stringify(f));
        if (!stageSound('pin_click', { volume: 0.25 })) cue('tick', { f: 1200, v: 0.05 });
        later(() => { if (act() === 2) ringBell(b, s, 0.55); }, reduced() ? 0 : 380);
        echoFeedback(s === FLOOR ? 'Hermes sets the bell down in the dust.'
          : o >= 0 ? (from === FLOOR ? 'Hung there, and the bell that hung there goes down into the dust.' : 'The two bells change hooks.')
          : 'Hung on the hook.', '');
        if (allHung(f) && !saidThisVisit.full) { saidThisVisit.full = true; talk({ who: 'Hermes', text: 'All five hang. Ring the frame, Silvia, and let us hear it climb.' }); }
        paintFrame(); syncBells(); render();
        return true;
      }
      // Act II: the whole frame rung from left to right; true from low to high, it wakes the far frame
      function ringFrame() {
        if (act() !== 2 || playing || !atFocus() || isDone()) return false;
        const f = frameOf();
        if (!allHung(f)) { cue('tick', { f: 700, v: 0.04 }); echoFeedback('One bell still lies in the dust. Hang all five before you ring the frame.', 'error'); return false; }
        lifted = -1; paintFrame(); syncBells();
        playing = true;
        render();
        const a = ensureAudio(), t0 = a ? a.ctx.currentTime + 0.1 : 0;
        echoFeedback('Hermes runs the little mallet along the frame, from the left to the right.', '', !!W);
        for (let h = 0; h < 5; h++) {
          if (a) bell(f[h], t0 + h * SCALE_S, -0.5 + h * 0.25);
          later(() => { glow(h); if (W && W.west.bells[f[h]]) W.west.bells[f[h]].t = performance.now(); }, 100 + h * SCALE_S * 1000);
        }
        later(() => judgeFrame(f), 400 + 5 * SCALE_S * 1000);
        return true;
      }
      function judgeFrame(f) {
        playing = false;
        if (hungRight(f)) { enterEcho(); return; }
        const out = [0, 1, 2, 3, 4].filter((h) => f[h] !== h).length;
        cue('wrong');
        bellsHints.fail();
        sceneMiss();
        echoFeedback('The scale stumbles. Aurelia counts on her fingers: ' + (out === 5 ? 'not one bell hangs in its place.' : ['', 'one bell hangs', 'two bells hang', 'three bells hang', 'four bells hang'][out] + ' out of place.'), 'error');
        const n = num('order_hint_s22-bells_fails');
        if (FRAME_MISS_REACT[n]) talk(FRAME_MISS_REACT[n]);
        render();
        askPebbleSoon();
      }
      // Act III begins: the frame climbs true, and the far frame wakes
      function enterEcho() {
        set(KEYS.act, '3'); set(KEYS.latches, '0'); set(KEYS.frame, JSON.stringify(ORDERED));
        lifted = -1; entered = [];
        if (!cue('shimmer', { deg: 14 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        echoFeedback('The frame climbs true, from the deepest bell to the highest. Across the hall, the far frame begins to answer.', 'ok');
        talk({ who: 'Aurelia', text: 'There. Low to high, the way the Order hung them. Now the far niche will speak.' }, 's22-act3');
        say('The bells hang true now, Silvia, and the whole frame hums. Across the hall the other frame is waking: the niche will play to us, a little at a time. Answer it the way your page says, from the last chime to the first. Four latches; four answers.');
        sceneFrameTrue();
        paintFrame(); paintLatches(); syncBells(); render();
        clearTimeout(roundT); roundT = setTimeout(playRound, reduced() ? 1500 : 4200);
      }
      // Act III: the far frame plays the round she is on; no digits, only each bell glowing as it sounds
      function playRound() {
        if (playing || isDone() || act() !== 3 || modal.style.display === 'none') return false;
        clearTimeout(roundT);
        if (busyScreen()) { roundT = setTimeout(playRound, 1200); return false; }   // the How to play, the film: the niche waits
        const r = latches(), notes = ROUNDS[r];
        playing = true;
        entered = [];
        paintEntered();
        render();
        const a = ensureAudio();
        const t0 = a ? a.ctx.currentTime + 0.1 : 0;
        echoFeedback(ROUND_WORDS[r], '', !!W);
        if (!saidThisVisit['round' + r]) { saidThisVisit['round' + r] = true; talk(ROUND_REACT[r]); }
        sceneTune(r);
        notes.forEach((b, k) => {
          if (a) bell(b, t0 + k * NOTE_S, 0.55);
          later(() => { glow(b); sceneBell(b, true); }, 100 + k * NOTE_S * 1000);
        });
        later(() => {
          playing = false;
          playEnd = performance.now();
          echoWait();
          echoFeedback(notes.length + ' notes from the east. Answer from here, on the bells beside Hermes.', '');
          render();
        }, 200 + notes.length * NOTE_S * 1000);
        return true;
      }
      // After the niche has played, its echo must die away in the stones before it will play again
      const waiting = () => playEnd > 0 && performance.now() - playEnd < ECHO_WAIT * 1000;
      function echoWait() {
        if (!el.again) return;
        clearTimeout(waitT);
        el.again.style.setProperty('--wait', ECHO_WAIT + 's');
        el.again.classList.remove('is-waiting'); void el.again.offsetWidth;
        if (!reduced()) el.again.classList.add('is-waiting');
        waitT = setTimeout(() => { if (el.again) el.again.classList.remove('is-waiting'); render(); }, ECHO_WAIT * 1000 + 30);
      }
      function hearAgain() {
        if (playing || act() !== 3 || isDone()) return false;
        if (waiting()) { echoFeedback('The echo is still dying away in the stones. Wait for the silence.', ''); return false; }
        return playRound();
      }
      function glow(b) {
        const btn = el.bells && el.bells.children[b];
        if (!btn) return;
        Array.prototype.forEach.call(el.bells.children, (o) => o.classList.remove('is-ringing'));   // one bell glows at a time, however late the timers run
        btn.classList.add('is-ringing');
        clearTimeout(btn.__ringT);
        btn.__ringT = setTimeout(() => btn.classList.remove('is-ringing'), Math.min(NOTE_S, SCALE_S + 0.1) * 1000 - 80);
      }
      // a bell struck by her: in Act II a place of the frame; in Act III the bell on that hook (they hang in order by then)
      function strike(b) {
        if (act() === 2) return tapSlot(b);
        if (playing || isDone() || act() !== 3 || !(b >= 0 && b < 5)) return false;
        bell(b, 0, 0);
        glow(b);
        sceneBell(b, false);
        const r = latches(), want = mirrorOf(r);
        entered.push(b);
        paintEntered();
        statusLine();
        if (entered.length < want.length) return true;
        const got = entered.join(',');
        entered = [];
        if (got === want.join(',')) { answered(r); return true; }
        // a wrong answer: the dots shake and empty; the round stays, and the latches drawn stay drawn
        if (el.played && !reduced()) { el.played.classList.remove('is-miss'); void el.played.offsetWidth; el.played.classList.add('is-miss'); }
        later(() => { if (el.played) el.played.classList.remove('is-miss'); paintEntered(); }, 700);
        later(() => cue('wrong'), 400);   // after her last bell has spoken
        const straight = got === ROUNDS[r].join(',');
        const n = num(KEYS.misses) + 1;
        set(KEYS.misses, String(n));
        if (n % 2 === 0) echoHints.fail();   // (the echo's notes climb at half the pace: a miss here is cheap, and she has four rounds)
        echoFeedback(straight ? 'Note for note, exactly as the niche played it. The niche stays shut, as it did for the raiders.'
          : 'The bells answer, but the niche stays shut. The latches already drawn stay drawn.', 'error');
        sceneMiss();
        talk(straight ? { who: 'Hermes', text: 'They tried exactly that, Silvia. The niche wants an answer, not an echo.' } : ECHO_MISS_REACT[n] || null);
        render();
        askPebbleSoon();
        return true;
      }
      // a round answered in mirror: her dots turn gold from the last to the first, and a latch of the niche slides back
      function answered(r) {
        playing = true;
        const quick = reduced();
        if (el.played && !quick) {
          const len = ROUNDS[r].length;
          Array.prototype.forEach.call(el.played.children, (d, k) => d.style.setProperty('--d', ((len - 1 - k) * 0.12).toFixed(2) + 's'));
          el.played.classList.add('is-win');
        }
        // (the answer counts at once: closing the room during the gold does not lose it)
        if (r >= ROUNDS.length - 1) { set(KEYS.latches, '4'); setTimeout(completeStation, quick ? 500 : 1300); return; }
        set(KEYS.latches, String(r + 1));
        later(() => {
          playing = false;
          if (el.played) el.played.classList.remove('is-win');
          if (!stageSound('pin_click', { volume: 0.5 })) cue('stone', { dur: 0.5 });
          cue('bell', { f: 523.25 * Math.pow(2, (4 + 3 * r) / 12), v: 0.06, len: 1.4 });
          sceneLatch(r);
          talk(LATCH_REACT[r]);
          echoFeedback('A latch of the niche slides back. ' + ['Three', 'Two', 'One'][r] + (r === 2 ? ' still holds' : ' still hold') + ' it shut. Listen: the far frame draws breath.', 'ok');
          paintLatches(true); paintEntered(); render();
          playEnd = 0;
          clearTimeout(roundT); roundT = setTimeout(playRound, (quick ? 2.5 : NEXT_ROUND) * 1000);
        }, quick ? 400 : 1100);
      }

      // ---- the satchel: Aurelia's tuning pebble (approved 4 Dec 2026; the relic is lent, not spent) ----
      // Struck on the bronze plate it rings one true note, the one her song begins on, and the bell of that note hums back:
      // the first bell of the answer to the whole tune, and nothing more (7-12: while the frame is in a muddle, Act II, the bell of
      // that note hums back wherever it hangs, the middle voice of the five). Optional: Hermes asks once after her first wrong frame or answer (once a
      // visit, twice at most), or she offers it with Use. If she gave it back to the Oracle in the Desert, it is not in the
      // satchel (RelicUse.has) and nothing appears.
      const RU = () => window.RelicUse;
      const PEBBLE_BELL = MIRROR[0];
      const pebbleUsed = () => get(KEYS.pebble) === 'used';
      const pebbleMoment = () => modal.style.display !== 'none' && atFocus() && !isDone() && !playing && lifted < 0
        && !(cine && cine.active) && !(reward && reward.isOpen());
      let pebbleAsks = 0, pebbleAskedVisit = false, pebbleAsking = false, pebbleAskT = 0, pebbleT = 0;
      function strikePebble() {
        if (!pebbleMoment()) return false;
        const again = pebbleUsed();
        set(KEYS.pebble, 'used');
        if (!cue('click') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();   // painted stone on bronze
        const a = ensureAudio();
        if (a) { const t = a.ctx.currentTime; bell(PEBBLE_BELL, t + 0.3, -0.25, 0.35); bell(PEBBLE_BELL, t + 1.1, 0, 0.8); }
        react('wonder');
        aureliaDoes('offer');
        clearTimeout(pebbleT);
        pebbleT = setTimeout(() => {
          if (modal.style.display === 'none' || isDone()) return;
          const slot = pebbleSlot();
          if (slot >= 0) glow(slot);
          if (W && W.west.bells[PEBBLE_BELL]) W.west.bells[PEBBLE_BELL].t = performance.now();
          paintPebble(true);
        }, reduced() ? 0 : 1100);
        const name = BELL_NAMES[PEBBLE_BELL];
        if (act() === 2) {
          // in the muddle of the frame: one bell hums back wherever it hangs, the middle voice of the five, and keeps her star
          subtitle('Aurelia taps her painted pebble on the bronze plate. It rings one clear, true note, and somewhere in the frame one bell hums back.', 5.5, 'act');
          echoFeedback('Aurelia’s pebble rang one true note, and the bell that hummed back now wears her star: the middle voice of the five.', '', !!W);
          say(again ? 'Once more, Silvia: the pebble’s note, and the bell with her star humming back. The middle voice of the five. The rest is yours.'
            : 'Aurelia struck her pebble on the plate, Silvia, the one she wedged in the pillar of Cairn IV, and it sang one true note. One bell of the frame hummed back. That is the middle voice of the five, she says. The other four are yours.');
        } else {
          subtitle('Aurelia taps her painted pebble on the bronze plate. It rings one clear, true note, and in the frame beside Hermes ' + name + ' hums back.', 5.5, 'act');
          echoFeedback('Aurelia’s pebble rang one true note, and bell ' + (PEBBLE_BELL + 1) + ', ' + name + ', answered it: the first note of the answer to the whole tune.', '', !!W);
          say(again ? 'Once more, Silvia: the pebble’s note, and ' + name + ' answering it. That is where the answer to the whole tune begins. The rest is yours.'
            : 'Aurelia struck her pebble on the plate, Silvia, the one she wedged in the pillar of Cairn IV, and it sang one true note. ' + name.charAt(0).toUpperCase() + name.slice(1) + ' answered it. Her song begins on that note, she says, and so does our answer to the whole tune. The other five notes are yours.');
        }
        render();
        return true;
      }
      // where the bell of the pebble's note is: in the muddle of Act II wherever it hangs (or lies); in Act III on its own hook
      const pebbleSlot = () => (act() === 2 ? frameOf().indexOf(PEBBLE_BELL) : PEBBLE_BELL);
      // the bell of the pebble's note keeps a little lapis star while the niche is shut (and after a reload)
      function paintPebble(fresh) {
        if (!el.bells) return;
        const on = pebbleUsed() && !isDone() && act() >= 2, slot = on ? pebbleSlot() : -1;
        Array.prototype.forEach.call(el.bells.children, (b, i) => {
          const me = i === slot;
          b.classList.toggle('is-pebble', me);
          if (!me) b.classList.remove('is-pebble-new');
          else if (fresh && !reduced()) { b.classList.remove('is-pebble-new'); void b.offsetWidth; b.classList.add('is-pebble-new'); }
        });
        labelBells();
      }
      function askPebbleSoon() {
        const ru = RU();
        if (pebbleUsed() || pebbleAskedVisit || pebbleAsks >= 2 || !ru || !ru.has('tuning_pebble')) return;
        clearTimeout(pebbleAskT);
        pebbleAskT = setTimeout(askPebble, 2400);   // after the dots have emptied and Hermes has said his word on the miss
      }
      function askPebble() {
        const ru = RU();
        if (!ru || ru.isOpen() || !pebbleMoment() || pebbleUsed() || pebbleAskedVisit || !ru.has('tuning_pebble')) return;
        if (entered.length) return;   // she is already ringing her next answer: the tray would fall over the bells mid-tune (the next miss may ask)
        pebbleAskedVisit = true; pebbleAsks++; pebbleAsking = true;
        ru.ask({
          who: 'Hermes asks',
          ask: 'Aurelia is humming under her breath, Silvia, trying to find where to begin. She says she once tuned a whole canyon with something small and painted. Is it still in the satchel?',
          want: 'tuning_pebble',
          wrong: {
            gilded_feather: 'A feather does not ring, Silvia. Something that sings when it is struck.',
            signal_mirror: 'The mirror catches light, not notes. Something of hers.',
            order_wax_seal: 'Wax only thuds. Something that rings.',
            servant_spectacles: 'His spectacles would only show me two of every bell.'
          },
          cancel: 'Not now',
          onRight: () => { pebbleAsking = false; strikePebble(); },
          onCancel: () => { pebbleAsking = false; }
        });
      }
      if (window.RelicUse) window.RelicUse.register('tuning_pebble', () => strikePebble());
      function paintEntered() {
        if (!el.played) return;
        el.played.textContent = '';
        const len = act() === 3 && !isDone() ? ROUNDS[latches()].length : 0;
        el.played.hidden = !len;
        for (let k = 0; k < len; k++) {
          const dot = document.createElement('span');
          dot.className = 'gallery-played-dot' + (k < entered.length ? ' is-on' : '');
          el.played.appendChild(dot);
        }
        el.played.setAttribute('aria-label', entered.length ? 'Played so far: ' + entered.map((b) => 'bell ' + (b + 1)).join(', ') : 'No bell played yet');
        // "Start my answer again" wakes with the first bell she rings (render alone would wait for the sixth)
        if (el.restart) el.restart.disabled = playing || !entered.length;
      }

      function completeStation() {
        playing = false;
        if (el.played) el.played.classList.remove('is-win');
        set(KEYS.latches, '4');
        set(KEYS.done, 'true');
        sceneLatch(3);
        cue('stone', { dur: 1.6 });   // the bronze plate sinks and the niche swings open
        if (!cue('win') && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        echoFeedback('The tune, mirrored. The bronze plate sinks a finger’s width and the niche in the wall swings open.', 'ok', !!W);
        sceneWin();
        hush();
        applyVictory();
        render();
        if (typeof window.updatePathTabsUI === 'function') window.updatePathTabsUI();
        if (modal.style.display !== 'none') {
          justSet = true;   // the mirror is refreshed once the modal closes, so its flash is seen
          if (el.done) setTimeout(() => el.done.focus({ preventScroll: true }), 60);
          // once the Ashes have slipped away and Aurelia has traced her three words, the reward rises by itself
          clearTimeout(rewardTimer);
          rewardTimer = setTimeout(showReward, W && !reduced() ? 15800 : 900);
        } else {
          showMirror();
        }
        justWon = true;
        say("It opened, Silvia. Backwards, the way a mirror would sing it. In the niche, on a bed of velvet gone grey with dust, lay Fragment III. In it there is an arch, and the edge of a balcony, and nothing in this tower looks like either. And scratched into the inside of the little door, in Aurelia's old hand, three words: ‘Listen, and answer.’ She traced them with her finger and did not say a word.");
      }
      let justSet = false;

      // ---- The reward (hub/js/reward-screen.js): the tune and its mirror, Fragment III, Aurelia's three words ----
      let justWon = false, rewardTimer = 0;
      const reward = window.EclipseReward ? window.EclipseReward.create({
        modal, label: 'Your reward for the Whispering Gallery', className: 'gallery-reward',
        back: () => el.done, onRelic: () => { justWon = false; },
        cue: () => { if (!cue('shimmer', { deg: 23 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime(); },
        onWire: () => leaveForWire()
      }) : null;
      // the six bells the raiders played, and under them the same six from the last to the first: what opened the niche
      // It plays itself: the raiders' six ring in from the left; then a mirror line, and from each of their bells a thread of gold
      // crosses it to its place in her row, the last of theirs to her first, and her bell rings there (rewardSound)
      const RW = { raiders: (i) => 1.0 + i * 0.3, mirror: 2.95, gold: (i) => 3.2 + i * 0.34 };
      function rewardTune() {
        const bx = (i) => 16 + i * 26, br = (b) => 10.5 - b * 1.2;
        const row = (list, y, gold, at) => list.map((b, i) => {
          const x = bx(i), r = br(b);
          return '<g style="--t:' + at(i).toFixed(2) + 's" class="gallery-rw-bell"><circle cx="' + x + '" cy="' + y + '" r="' + r.toFixed(1) + '" fill="' + (gold ? '#b7791f' : '#3b2a1a') + '" stroke="' + (gold ? '#fde68a' : '#a8987f') + '" stroke-width="1.2"/>'
            + '<text x="' + x + '" y="' + (y + 3.2) + '" text-anchor="middle" font-size="8.5" font-family="Cinzel, serif" fill="' + (gold ? '#2a1a0c' : '#e8dcc0') + '">' + (b + 1) + '</text></g>';
        }).join('');
        // her bell i is their bell 5 - i: every thread crosses the mirror at its middle
        const threads = MIRROR.map((b, i) => {
          const j = TUNE.length - 1 - i;
          return '<path class="gallery-rw-thread" pathLength="1" style="--t:' + (RW.gold(i) - 0.22).toFixed(2) + 's" d="M' + bx(j) + ' ' + (26 + br(TUNE[j])).toFixed(1) + ' L' + bx(i) + ' ' + (74 - br(b)).toFixed(1) + '"/>';
        }).join('');
        const mirror = '<g class="gallery-rw-mirror" style="--t:' + RW.mirror + 's"><line x1="8" y1="50" x2="154" y2="50"/><circle cx="81" cy="50" r="3.4"/></g>';
        // (it is drawn on the reward's paper card: the labels are ink, the raiders' in faded brown, hers in the Order's crimson)
        return '<svg class="gallery-rw-tune" viewBox="0 0 162 92" role="img" aria-label="The raiders played the bells ' + TUNE.map((b) => b + 1).join(', ')
          + '; played back from the last to the first, ' + MIRROR.map((b) => b + 1).join(', ') + ', they opened the niche">'
          + '<text x="4" y="10" font-size="7" fill="#6b5a48" font-family="Cinzel, serif" letter-spacing="0.8">THE RAIDERS, NOTE FOR NOTE</text>' + mirror + threads + row(TUNE, 26, false, RW.raiders)
          + '<text class="gallery-rw-label" x="4" y="58" font-size="7" fill="#8b1e2e" font-family="Cinzel, serif" font-weight="700" letter-spacing="0.8">SILVIA, IN THE MIRROR</text>' + row(MIRROR, 74, true, RW.gold) + '</svg>';
      }
      // the card's bells are heard as they appear, theirs dull and far, hers clear (nothing if the sound is off or motion reduced)
      let rwTimers = [];
      function rewardSound() {
        rwTimers.forEach(clearTimeout); rwTimers = [];
        if (reduced() || !soundOn()) return;
        const ring = (b, at, pan, vol) => rwTimers.push(setTimeout(() => { if (reward && reward.isOpen()) bell(b, 0, pan, vol); }, at * 1000));
        TUNE.forEach((b, i) => ring(b, RW.raiders(i), 0.4, 0.3));
        MIRROR.forEach((b, i) => ring(b, RW.gold(i), -0.2, 0.75));
      }
      function showReward() {
        clearTimeout(rewardTimer);
        if (!reward || !isDone() || modal.style.display === 'none') return;
        // (an old won save counted its wrong tunes on the echo's ladder; the new echo counts them on its own key)
        const pins = num('order_hint_s22-focus_fails'), frames = num('order_hint_s22-bells_fails'), tunes = num(KEYS.misses) || num('order_hint_s22-echo_fails'),
          notes = focusHints.level() + bellsHints.level() + echoHints.level();
        if (window.EclipseGlyphCard) window.EclipseGlyphCard.grant('S', 's22');
        reward.show({
          kicker: 'Station 22 · The Whispering Gallery', title: 'The Niche Is Open',
          sub: 'Silvia found where the pins had stood, heard every word the Ashes whispered, hung the bells again by ear, and answered the niche four times the way a mirror would.',
          mapLabel: 'The tune of the niche', map: rewardTune(),
          stats: [[pins, 'time he listened off the pin', 'times he listened off the pin'], [frames, 'frame that stumbled', 'frames that stumbled'], [tunes, 'tune that stayed shut', 'tunes that stayed shut'], [notes, 'note from Hermes', 'notes from Hermes']],
          flawless: pins === 0 && frames === 0 && tunes === 0 && notes === 0 ? '✦ The pin found, the bells hung and every echo turned at the first try ✦' : '',
          glyph: 'S',
          relics: [{ id: 'mirror_fragment_3', img: './assets/items/item_mirror_fragment_3.png', name: 'Fragment III', desc: 'Three ninths of the mirror of Tower III', isNew: justWon }],
          blocks: [
            { label: 'In the niche', lines: ['On a bed of velvet gone grey with dust, a piece of mirror with an arch in it, and the edge of a balcony.', 'Nothing in this tower looks like either.'] },
            { label: 'Inside the little door, in Aurelia’s old hand', paper: './assets/stage/aurelia_note.webp', lines: ['“Listen, and answer.”'] },
            { label: 'Her first letter', lines: ['It is waiting, sealed, in the Chronicles.'] }
          ].concat(pebbleUsed() ? [{ label: 'The satchel lent', lines: ['Aurelia’s tuning pebble: one true note, and the first bell of the answer rang with it. It is back in the satchel.'] }] : []),
          next: 'Next · Hermes on the Field Wire', stay: 'Stay in the gallery'
        });
        rewardSound();
      }
      function leaveForWire() {
        justSet = false;
        closeGalleryModal();
        const go = () => {
          if (typeof window.switchMapPath === 'function') window.switchMapPath('stage', true);
          else if (window.StageMirror && typeof window.StageMirror.refresh === 'function') window.StageMirror.refresh();
          const wireTab = document.querySelector('[data-view="view-field-wire"]');
          if (wireTab) wireTab.click();
          if (typeof window.showDesertToast === 'function') window.showDesertToast('✦ Fragment III is in the mirror of Tower III ✦ Hermes is waiting for you on the Field Wire.');
        };
        if (justWon && typeof window.openItemAcquiredModal === 'function') { justWon = false; setTimeout(() => window.openItemAcquiredModal({ id: 'mirror_fragment_3' }, go), 260); }
        else go();
      }
      function drawFragment() {
        const D = window.STAGE_MIRROR;
        if (!el.fragment || !D || el.fragment.childNodes.length) return;
        const pts = D.shards[2].points;
        const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
        const x0 = Math.min(...xs), y0 = Math.min(...ys), s = Math.max(Math.max(...xs) - x0, Math.max(...ys) - y0);
        el.fragment.setAttribute('viewBox', (x0 - 6) + ' ' + (y0 - 6) + ' ' + (s + 12) + ' ' + (s + 12));
        const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ') + ' Z';
        const defs = mk('defs', {}, el.fragment);
        mk('path', { d }, mk('clipPath', { id: 'gallery-frag-clip' }, defs));
        const grad = mk('linearGradient', { id: 'gallery-frag-glass', x1: '0', y1: '0', x2: '1', y2: '1' }, defs);
        mk('stop', { offset: '0', 'stop-color': '#4a2a18' }, grad);
        mk('stop', { offset: '0.6', 'stop-color': '#2a1430' }, grad);
        mk('stop', { offset: '1', 'stop-color': '#120a1c' }, grad);
        mk('path', { d, fill: 'url(#gallery-frag-glass)' }, el.fragment);
        const lines = mk('g', { 'clip-path': 'url(#gallery-frag-clip)', fill: 'none', stroke: '#f6e3b0', 'stroke-width': 2, 'stroke-linecap': 'round' }, el.fragment);
        D.facade.forEach((pl) => mk('path', { d: pl.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ') }, lines));
        mk('path', { d, fill: 'none', stroke: '#f7dc8c', 'stroke-width': 3 }, el.fragment);
      }
      function applyVictory() {
        if (el.victoryText) {
          el.victoryText.textContent = 'Silvia found on the page “The Whispering Gallery” where the pins of the gallery had stood, sent Hermes to the west one, and heard every word the raiders whispered at the east one. They had left the bells of the frame in a muddle; Silvia hung them again from the deepest to the highest. The niche played to her four times, each time longer, and four times she answered the way a mirror would, from the last bell to the first: four latches, and the third piece of the mirror of Tower III was hers.';
        }
        drawFragment();
        if (window.EclipseAureliaLetters && typeof window.EclipseAureliaLetters.render === 'function') { try { window.EclipseAureliaLetters.render(); } catch (e) {} }
      }

      function render() {
        const done = isDone(), focus = atFocus(), a = act();
        focusHints.refresh();
        echoHints.refresh();
        bellsHints.refresh();
        if (el.listen) { el.listen.disabled = focus; el.listen.style.display = focus ? 'none' : ''; }
        if (el.plan) el.plan.setAttribute('aria-disabled', focus ? 'true' : 'false');
        // (the frame's card stays "shown" in Act III: the calm panel folds a part behind her into its ✓ chip only while the
        // part after it shows, so hiding it would lock the echo's card too)
        if (el.frameCard) el.frameCard.style.display = a >= 2 && !done ? '' : 'none';
        if (el.bellsCard) el.bellsCard.style.display = a === 3 && !done ? '' : 'none';
        paintFrame();
        if (el.bells) Array.prototype.forEach.call(el.bells.children, (b) => { b.disabled = playing || done; });
        paintPebble();
        paintLatches();
        if (el.ring) { el.ring.hidden = a !== 2; el.ring.disabled = playing || a !== 2 || !allHung(frameOf()); }
        if (el.again) {
          const wait = a === 3 && waiting();
          el.again.hidden = a !== 3;
          el.again.disabled = playing || wait;
          el.again.textContent = wait ? '🔔 The echo is dying away…' : '🔔 Hear it again';
        }
        if (el.restart) { el.restart.hidden = a !== 3; el.restart.disabled = playing || !entered.length; }
        if (el.played) el.played.hidden = a !== 3 || done;
        if (el.sound) el.sound.textContent = soundOn() ? '🔊 Use headphones if you can: the whisper moves from one ear to the other as the horn moves.' : '🔇 The sound is off (speaker button): watch the rings of light round the horn. Every whisper is written below, and each bell glows as it rings; the deeper bells are a little bigger and duller.';
        if (el.hint) {
          const hint = done ? '' : !focus && focusHints.level() >= 2 ? '✦ Aurelia: the string never stretched. From the top of the short axis to a pin is half of it.'
            : a === 3 && echoHints.level() >= 2 ? '✦ Aurelia: a mirror gives everything back, but the last thing first.' : '';
          el.hint.style.display = hint ? '' : 'none';
          el.hint.textContent = hint;
        }
        if (el.victory) el.victory.style.display = done ? '' : 'none';
        // once the niche is open, the search is over: only the whisper, the victory and the voice stay in the panel
        [el.where, $('gallery-lead')].forEach((n) => { if (n) n.style.display = focus ? 'none' : ''; });
        [el.sound, el.focusFeedback].forEach((n) => { if (n) n.style.display = done ? 'none' : ''; });
        hearing();
        syncWorld();
        syncBells();
        if (typeof bellDockSync === 'function') bellDockSync();
      }

      // ---- the bells: five places on the frame (hooks, left to right) and, while the frame is in a muddle, the dust under it ----
      // A bell is drawn at its own size (the deepest the biggest) and shine (the highest the brightest): the way without sound.
      const BELL_SVG = '<svg viewBox="0 0 60 70" aria-hidden="true"><path d="M30 6 C18 6 14 18 14 32 C14 44 10 50 6 56 H54 C50 50 46 44 46 32 C46 18 42 6 30 6 Z"/><circle cx="30" cy="62" r="5"/></svg>';
      const bellSize = (b) => 1 - b * 0.065;
      if (el.bells) {
        for (let i = 0; i <= FLOOR; i++) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'gallery-bell' + (i === FLOOR ? ' is-floor' : '');
          b.innerHTML = BELL_SVG + '<span>' + (i === FLOOR ? 'dust' : i + 1) + '</span>';
          b.addEventListener('click', () => strike(i));
          el.bells.appendChild(b);
        }
      }
      // what each place holds now; the numbers are the hooks, counted from the left (they never name a bell's voice)
      function paintFrame() {
        if (!el.bells) return;
        const a = act(), f = a === 2 ? frameOf() : ORDERED;
        Array.prototype.forEach.call(el.bells.children, (btn, i) => {
          const b = f[i];
          btn.hidden = i === FLOOR && (a !== 2 || isDone());
          btn.classList.toggle('is-empty', b < 0);
          btn.classList.toggle('is-lifted', a === 2 && lifted === i);
          if (b >= 0) { btn.style.setProperty('--size', String(bellSize(b))); btn.style.setProperty('--shine', (0.14 + b * 0.11).toFixed(2)); }
        });
        labelBells();
      }
      function labelBells() {
        if (!el.bells) return;
        const a = act(), f = a === 2 ? frameOf() : ORDERED, star = pebbleUsed() && !isDone() && a >= 2 ? pebbleSlot() : -1;
        Array.prototype.forEach.call(el.bells.children, (btn, i) => {
          const place = i === FLOOR ? 'The dust under the frame' : 'Hook ' + (i + 1);
          const what = f[i] < 0 ? (i === FLOOR ? ', empty' : ', empty') : a === 2 ? (lifted === i ? ', its bell lifted' : ', a bell') : ', ' + BELL_NAMES[i];
          btn.setAttribute('aria-label', (a === 3 ? 'Bell ' + (i + 1) + what : place + what) + (star === i ? ', the note of Aurelia’s pebble' : ''));
        });
      }
      // the four latches of the niche, drawn one by one
      function paintLatches(fresh) {
        if (!el.latches) return;
        const n = latches();
        if (!el.latches.children.length) for (let k = 0; k < 4; k++) { const s = document.createElement('span'); s.className = 'gallery-latch'; el.latches.appendChild(s); }
        Array.prototype.forEach.call(el.latches.children, (s, k) => {
          s.classList.toggle('is-open', k < n);
          s.classList.toggle('is-new', !!fresh && k === n - 1 && !reduced());
        });
        el.latches.setAttribute('aria-label', n === 1 ? '1 of the 4 latches drawn' : n + ' of the 4 latches drawn');
      }
      // On a narrow screen, while he stands on the pin, the bells, the dots of her answer and the buttons stand in a bar at the foot
      // of the window (the same elements, moved), so she can watch the bells of the hall and ring them at once; they go back into
      // the card when the screen widens or the niche opens
      var bellDock = (() => {   // (var: render() may run before this line, and finds it simply not there yet)
        const win = modal.querySelector('.chasm3d-window');
        if (!win || !el.bells || !el.played) return null;
        const d = document.createElement('div');
        d.className = 'gallery-bell-dock';
        d.setAttribute('role', 'group');
        d.setAttribute('aria-label', 'The five bells beside Hermes');
        d.hidden = true;
        win.appendChild(d);
        return d;
      })();
      var bellMq = window.matchMedia ? window.matchMedia('(max-width: 980px)') : null;
      // the bells, the dots and the buttons live in the card of the act she is in (II the frame, III the echo), or in the dock
      const bellHome = () => (act() === 2 ? el.frameLead : el.latches || el.bellsLead) || null;
      function bellDockSync() {
        const home = bellHome();
        if (!bellDock || !home || !el.bells) return;
        const on = !!(bellMq && bellMq.matches) && atFocus() && !isDone() && modal.style.display !== 'none';
        bellDock.hidden = !on;
        const where = on ? bellDock : home.parentNode;
        if (el.bells.parentNode === where && (on || el.bells.previousElementSibling === home)) return;
        const had = el.bells.contains(document.activeElement) ? Array.prototype.indexOf.call(el.bells.children, document.activeElement) : -1;
        const moved = [el.bells, el.played, el.bellsActions].filter(Boolean);
        if (on) bellDock.append(...moved); else home.after(...moved);
        if (had >= 0 && el.bells.children[had]) el.bells.children[had].focus({ preventScroll: true });
      }
      if (bellMq) { if (bellMq.addEventListener) bellMq.addEventListener('change', bellDockSync); else if (bellMq.addListener) bellMq.addListener(bellDockSync); }
      if (el.listen) el.listen.addEventListener('click', listenHere);
      if (el.again) el.again.addEventListener('click', hearAgain);
      if (el.ring) el.ring.addEventListener('click', ringFrame);
      if (el.restart) el.restart.addEventListener('click', () => { entered = []; cue('tick', { f: 1800, v: 0.06 }); paintEntered(); echoFeedback('Start again from the first bell of your answer.', ''); render(); });

      // ---- The gallery in 3D. One vara is U metres; the plan's x (east) is the world's x, the plan's y (north) is -z ----
      const P = window.EclipsePaint, SC = window.EclipseScenery;
      const U = 1.15, WH = 4.3, NICHE_Y = 2.1, SCONCE_LIFT = 2.35;
      const AW = G.a * U, BW = G.b * U;                      // the half-axes of the floor, in metres
      const wx = (x) => x * U, wz = (y) => -y * U;
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const ease = (u) => u * u * (3 - 2 * u);
      const faceYaw = (dx, dz) => Math.atan2(-dx, -dz);
      // the two little shrines of bells: each a frame of five bells against the wall before a niche, one at each end, mirrored
      // (they stand by the wall on purpose: nothing in the hall points at the pins, which only the page can find)
      const HOOK_X = [-0.64, -0.32, 0, 0.32, 0.64];          // the five hooks of a frame, left to right as you face the niche
      const DUST = [0.96, 0, 0.06];                           // where the fallen bell lies, at the foot of the frame, past the high end
      const NICHE_T = Math.PI;                               // the niches sit at the two ends of the long axis, between two columns
      function shrineAt(side) {
        const f = side < 0 ? listenAt : raidersAt;
        const p = [side * Math.abs(G.a * Math.cos(NICHE_T)), G.b * Math.sin(NICHE_T)];   // the niche, on the wall (varas)
        const n = [p[0] / (G.a * G.a), p[1] / (G.b * G.b)], nl = Math.hypot(n[0], n[1]);     // the wall's normal there
        const inward = [-n[0] / nl, n[1] / nl], niche = [wx(p[0]), wz(p[1])];
        const frame = [niche[0] + inward[0] * 1.10, niche[1] + inward[1] * 1.10];              // the frame of bells, clear of flanking columns
        const focus = [wx(f[0]), wz(f[1])], tl = Math.hypot(frame[0] - focus[0], frame[1] - focus[1]);
        return { niche, inward, frame, focus, toFrame: [(frame[0] - focus[0]) / tl, (frame[1] - focus[1]) / tl] };
      }
      const WEST = shrineAt(-1), EAST = shrineAt(1);
      let W = null, raf = 0, lastT = 0, cine = null, howtoPage = 0;
      const view = { snapNext: true, phase: '', focusT: 0, tuneT: 0, winT: 0, endTimers: [], hits: [],
        grab: null, hover: false, settle: false, vel: [0, 0], heardC: -1, heardX: 0, ring: [0, 0], restT: 0, openT: 0, ghostT: -1, ghostRuns: 0, ghostOn: false, chipOn: false };
      // The listening horn (the room's own gesture): she takes hold of the brass ear-horn at Hermes's ear and slides it over the
      // floor of the gallery. It comes after her hand with the weight of a thing carried, runs on a little when she lets it go,
      // and drops into the nearest half-vara. The whisper and the rings of light follow it at every instant; it never says
      // "here": she decides where it rests, and listens there.
      const GRAB = 0.95;        // varas round Hermes's feet where a press takes hold of the horn (over 44 px across on a phone)
      const HORN_MAX = 6.5;     // metres a second: as fast as the horn will follow a hand that runs
      const HORN_LIP = [0.6, 1.95, 0.0];   // where its mouth is, from Hermes's feet, in his own frame (x: his right)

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
        scene.background = new T.Color(0x030305);
        scene.fog = new T.Fog(0x030305, 14, 30);
        const camera = new T.PerspectiveCamera(45, 16 / 10, 0.18, 60);
        const paint = SC.paint();
        if (SC.env) SC.env(renderer, scene, { mode: 'stage' });
        const glowTex = P.canvasTex(64, 64, (g, w) => {
          const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
          gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr; g.fillRect(0, 0, w, w);
        });
        const glow = (color, op) => new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op == null ? 0 : op, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        const solid = (geo, mat, x, y, z, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; (parent || scene).add(m); return m; };

        // ---- Night: a breath of blue from the high windows, the raiders' little fire, the lamps of the two of them ----
        scene.add(new T.HemisphereLight(0x46507a, 0x0c0808, 0.22));
        const moon = new T.DirectionalLight(0x8090c0, 0.28);
        moon.position.set(-4, 12, -6); moon.target.position.set(0, 0, 0);
        moon.castShadow = true; moon.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
        Object.assign(moon.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
        moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03;
        scene.add(moon); scene.add(moon.target);

        // ---- The hall, a room of Tower III: a paved oval with the two axes inlaid in brass and the Order's sign in the middle;
        // an oval wall of cut stone on a plinth, with pilasters, blind arches, two curtained boxes like a theatre's, a frieze and a
        // cornice; lunettes of moonlight under a coffered vault; seventeen fluted columns, as on the page, under a ring of
        // entablature. Nothing in the hall marks, lights or frames a pin: whatever stands at one end stands at the other too.
        // The faces that look into the room are drawn from inside only, so from above the door (where the camera stands while
        // she walks him) the near wall is cut away; every solid on the wall belongs to a slice of the oval, and a slice the camera
        // stands behind is not drawn (see cutaway), so nothing ever stands between her and the floor ----
        const TAU = Math.PI * 2, RA = AW + 0.35, RB = BW + 0.35, PLINTH = 1.0, ENT = 3.62;   // the wall's inner face, the top of its plinth, the foot of its entablature
        const CA = 4.65 * U, CB = 3.72 * U;                    // the oval the columns stand on (as on the page)
        const COOL = 0xb8c0ff;
        const rep = (t, rx, ry) => { const c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(rx, ry); return c; };
        // a point of an oval at angle t (x east, z south), `off` metres in from it, and the turn that faces into the room
        const ovalAt = (ra, rb, t, off) => {
          let nx = -Math.cos(t) / ra, nz = -Math.sin(t) / rb; const l = Math.hypot(nx, nz); nx /= l; nz /= l;
          return { x: ra * Math.cos(t) + nx * off, z: rb * Math.sin(t) + nz * off, nx, nz, yaw: Math.atan2(nx, nz) };
        };
        // the length of the wall from the east end, for textures that run round it without a seam
        const ARCS = 720, arcTab = new Float32Array(ARCS + 1);
        for (let i = 1; i <= ARCS; i++) { const t = (i - 0.5) * TAU / ARCS; arcTab[i] = arcTab[i - 1] + Math.hypot(RA * Math.sin(t), RB * Math.cos(t)) * TAU / ARCS; }
        const arcOf = (t) => { const u = (((t % TAU) + TAU) % TAU) / TAU * ARCS, i = Math.min(ARCS - 1, Math.floor(u)); return arcTab[i] + (arcTab[i + 1] - arcTab[i]) * (u - i) + Math.floor(t / TAU) * arcTab[ARCS]; };
        const geoOf = (pos, nor, uv, idx) => {
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
          g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
          return g;
        };
        const STEP_T = TAU / 192;
        // an upright band of an oval from t0 to t1, `off` in from it, facing into the room (out: facing away); `hole` [t, half, y0, y1]
        function band(ra, rb, off, y0, y1, t0, t1, tile, out, hole) {
          const ts = [t0, t1], ys = [y0, y1], pos = [], nor = [], uv = [], idx = [];
          for (let t = Math.ceil(t0 / STEP_T) * STEP_T; t < t1; t += STEP_T) ts.push(t);
          if (hole) { ts.push(hole[0] - hole[1], hole[0] + hole[1]); ys.push(hole[2], hole[3]); }
          const sT = [...new Set(ts.filter((t) => t >= t0 - 1e-6 && t <= t1 + 1e-6).map((t) => +t.toFixed(6)))].sort((a, b) => a - b);
          const sY = [...new Set(ys.filter((y) => y >= y0 - 1e-6 && y <= y1 + 1e-6))].sort((a, b) => a - b);
          sT.forEach((t) => { const p = ovalAt(ra, rb, t, off), s = arcOf(t) * (ra + rb) / (RA + RB); sY.forEach((y) => { pos.push(p.x, y, p.z); nor.push(out ? -p.nx : p.nx, 0, out ? -p.nz : p.nz); uv.push(s / tile[0], y / tile[1]); }); });
          for (let i = 0; i < sT.length - 1; i++) for (let j = 0; j < sY.length - 1; j++) {
            const tm = (sT[i] + sT[i + 1]) / 2, ym = (sY[j] + sY[j + 1]) / 2;
            if (hole && Math.abs(tm - hole[0]) < hole[1] && ym > hole[2] && ym < hole[3]) continue;
            const a = i * sY.length + j, b = a + sY.length;
            if (out) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, a + 1, b, b + 1);
          }
          return geoOf(pos, nor, uv, idx);
        }
        // a level ring of an oval between two offsets, facing up (or down), with its texture running round it
        function ledge(ra, rb, off0, off1, y, t0, t1, tile, down, hole) {
          const pos = [], nor = [], uv = [], idx = [], ts = [t0];
          for (let t = Math.ceil(t0 / STEP_T) * STEP_T; t < t1; t += STEP_T) if (t > t0 + 1e-6) ts.push(t);
          ts.push(t1);
          ts.forEach((t, i) => {
            const s = arcOf(t) * (ra + rb) / (RA + RB);
            [off0, off1].forEach((o, k) => { const p = ovalAt(ra, rb, t, o); pos.push(p.x, y, p.z); nor.push(0, down ? -1 : 1, 0); uv.push(s / tile[0], (o - off0) / tile[1]); });
            if (i < ts.length - 1) {
              if (hole && Math.abs((t + ts[i + 1]) / 2 - hole[0]) < hole[1]) return;
              const a = i * 2;
              if (down) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
            }
          });
          return geoOf(pos, nor, uv, idx);
        }
        // the slices of the oval: what stands on the wall is gathered by slice and by material into one mesh each
        const NSEC = 18, sectors = [];
        for (let k = 0; k < NSEC; k++) { const w = ovalAt(RA, RB, (k + 0.5) * TAU / NSEC, 0); sectors.push({ p: [w.x, w.z], n: [w.nx, w.nz], parts: new Map(), g: new T.Group() }); }
        const secOf = (t) => Math.floor((((t % TAU) + TAU) % TAU) / TAU * NSEC) % NSEC;
        const o3 = new T.Object3D();
        const frameAt = (ra, rb, t, off) => { const w = ovalAt(ra, rb, t, off || 0); o3.position.set(w.x, 0, w.z); o3.rotation.set(0, w.yaw, 0); o3.scale.set(1, 1, 1); o3.updateMatrix(); return o3.matrix.clone(); };
        const local = (x, y, z, rx, ry, rz, sx, sy, sz) => { o3.position.set(x, y, z); o3.rotation.set(rx || 0, ry || 0, rz || 0); o3.scale.set(sx || 1, sy || sx || 1, sz || sx || 1); o3.updateMatrix(); return o3.matrix.clone(); };
        const onSlice = (t, geo, mat, m, shadow) => {
          const sec = sectors[secOf(t)], key = mat.uuid + (shadow ? '+' : '');
          if (!sec.parts.has(key)) sec.parts.set(key, { mat, shadow, list: [] });
          sec.parts.get(key).list.push({ geo, m });
        };
        // on the wall at angle t: x along the wall, y up, z out into the room
        const onWall = (t, geo, mat, x, y, z, rx, ry, rz, sx, sy, sz, shadow) => onSlice(t, geo, mat, frameAt(RA, RB, t).multiply(local(x, y, z, rx, ry, rz, sx, sy, sz)), shadow);
        // a ring piece (an oval band or ledge) cut into the slices it crosses
        const ringPieces = (make, mat, shadow) => { for (let k = 0; k < NSEC; k++) { const t0 = k * TAU / NSEC, t1 = (k + 1) * TAU / NSEC; const g = make(t0, t1); if (g.index.count) onSlice((t0 + t1) / 2, g, mat, new T.Matrix4(), shadow); } };
        function mergeSlices() {
          sectors.forEach((sec) => {
            sec.parts.forEach(({ mat, shadow, list }) => {
              let n = 0;
              const gs = list.map(({ geo, m }) => { const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m); n += g.attributes.position.count; return g; });
              const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
              let o = 0;
              gs.forEach((g) => { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; g.dispose(); });
              const geo = new T.BufferGeometry();
              geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
              const mesh = new T.Mesh(geo, mat); mesh.castShadow = !!shadow; mesh.receiveShadow = true; sec.g.add(mesh);
            });
            sec.parts.clear();
            scene.add(sec.g);
          });
        }

        // ---- The stone: large blocks with fine joints (the kit's coursed masonry reads as brick at this size), a pale stone for the
        // carving, a fluted face for the pilasters, the paving ----
        const cutStone = (relief, seed, rows, per, base) => {
          const cv = document.createElement('canvas'); cv.width = cv.height = 512;
          const g = cv.getContext('2d'), r = P.rng(seed), bh = 512 / rows, bw = 512 / per;
          g.fillStyle = relief ? '#2c2c2c' : '#4c4654'; g.fillRect(0, 0, 512, 512);
          for (let row = 0; row < rows; row++) for (let k = -1; k <= per; k++) {
            const x = k * bw + (row & 1) * bw / 2, y = row * bh, tone = r();
            const draw = (dx) => {
              if (relief) { const v = 176 + Math.round(tone * 40); g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; }
              else g.fillStyle = 'rgb(' + Math.round(base[0] + tone * 34) + ',' + Math.round(base[1] + tone * 32) + ',' + Math.round(base[2] + tone * 30) + ')';
              g.fillRect(x + dx + 2, y + 2, bw - 4, bh - 4);
              g.fillStyle = relief ? 'rgba(255,255,255,0.35)' : 'rgba(255,250,240,0.14)'; g.fillRect(x + dx + 2, y + 2, bw - 4, 3);
              g.fillStyle = relief ? 'rgba(0,0,0,0.35)' : 'rgba(40,30,40,0.2)'; g.fillRect(x + dx + 2, y + bh - 6, bw - 4, 4);
            };
            draw(0); if (x + bw > 512) draw(-512);
          }
          for (let i = 0; i < 2600; i++) { g.fillStyle = (r() < 0.5 ? 'rgba(0,0,0,' : 'rgba(255,255,255,') + (0.03 + r() * 0.06) + ')'; g.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); }
          if (!relief) for (let i = 0; i < 9; i++) {   // damp has left its stains
            const x = r() * 512, y = r() * 512, rad = 40 + r() * 70, gr = g.createRadialGradient(x, y, 2, x, y, rad);
            gr.addColorStop(0, 'rgba(40,34,50,0.2)'); gr.addColorStop(1, 'rgba(40,34,50,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
          }
          const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
          if (!relief) t.encoding = T.sRGBEncoding;
          return t;
        };
        const ashlar = { map: cutStone(false, 2022, 4, 2, [178, 168, 160]), bumpMap: cutStone(true, 2022, 4, 2) };
        const plinthTex = { map: cutStone(false, 2023, 2, 2, [150, 140, 136]), bumpMap: cutStone(true, 2023, 2, 2) };
        const repTex = (t, rx, ry) => {
          const c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(rx, ry);
          if (t.userData && t.userData.__pbr) c.userData = { __pbr: t.userData.__pbr };
          return c;
        };
        const ashTex = SC.tex.ashlar(22, 4, 2, [182, 172, 168]);
        const marbleBase = SC.tex.marble(0xd6cdc4, 0x867c92, 22);
        const wallMat = paint({ map: repTex(ashTex, 1, 1), color: 0x625c6e, roughness: 0.84, envMapIntensity: 0.55 }, COOL, 0.06);
        const plinthMat = paint(Object.assign({ bumpScale: 1.0, color: 0x363242, roughness: 0.82 }, plinthTex), COOL, 0.06);
        const plinthOut = paint(Object.assign({ bumpScale: 1.0, color: 0x3a3646, side: T.BackSide, roughness: 0.85 }, plinthTex));
        const carveMat = paint({ map: repTex(marbleBase, 1, 1), color: 0x766e84, roughness: 0.56, envMapIntensity: 0.65 }, COOL, 0.1);
        const darkCarve = paint({ map: repTex(marbleBase, 1, 1), color: 0x4c455c, roughness: 0.62, envMapIntensity: 0.55 }, COOL, 0.08);
        const fluteTex = P.canvasTex(128, 64, (g, w, h) => {
          g.fillStyle = '#c8bfba'; g.fillRect(0, 0, w, h);
          for (let k = 0; k < 5; k++) {
            const x = (k + 0.5) * w / 5, gr = g.createLinearGradient(x - 10, 0, x + 10, 0);
            gr.addColorStop(0, 'rgba(30,24,40,0.5)'); gr.addColorStop(0.5, 'rgba(30,24,40,0.12)'); gr.addColorStop(1, 'rgba(255,250,240,0.3)');
            g.fillStyle = gr; g.fillRect(x - 10, 0, 20, h);
          }
        });
        const fluteMat = paint({ map: fluteTex, color: 0x625c70, roughness: 0.65 }, COOL, 0.1);
        const recessMat = paint({ color: 0x241f2c }, COOL, 0.06);
        const giltKit = SC.tex.metal('gilt', 22), brassKit = SC.tex.metal('brass', 22), ironKit = SC.tex.metal('iron', 22);
        const gilt = paint({ map: giltKit.map, color: 0xb08434, metalness: 0.86, roughness: 0.3, emissive: 0x120a02, envMapIntensity: 0.95 }, 0xffd890, 0.16);

        // the floor: big slabs laid on the diagonal in two stones, a dark border between the columns and the wall, the brass axes,
        // and in the middle the Order's sign (the middle is no pin)
        const paveTex = (relief) => P.canvasTex(512, 512, (g, w) => {
          const r = P.rng(relief ? 88 : 87), q = w / 2;
          g.fillStyle = relief ? '#202020' : '#3a3440'; g.fillRect(0, 0, w, w);
          for (let i = -1; i <= 2; i++) for (let j = -1; j <= 2; j++) {
            const cx = i * q + ((j & 1) ? q / 2 : 0), cy = j * q / 2, light = ((i + j) & 1) === 0, tone = r();
            g.beginPath(); g.moveTo(cx, cy - q / 2 + 3); g.lineTo(cx + q / 2 - 3, cy); g.lineTo(cx, cy + q / 2 - 3); g.lineTo(cx - q / 2 + 3, cy); g.closePath();
            if (relief) { const v = 170 + Math.round(tone * 50); g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; }
            else g.fillStyle = light ? 'rgb(' + Math.round(186 + tone * 22) + ',' + Math.round(178 + tone * 20) + ',' + Math.round(174 + tone * 18) + ')'
              : 'rgb(' + Math.round(136 + tone * 18) + ',' + Math.round(126 + tone * 16) + ',' + Math.round(140 + tone * 18) + ')';
            g.fill();
          }
          for (let i = 0; i < 3600; i++) { g.fillStyle = (r() < 0.5 ? 'rgba(0,0,0,' : 'rgba(255,255,255,') + (0.03 + r() * 0.07) + ')'; g.fillRect(r() * w, r() * w, 1 + r() * 3, 1 + r() * 2); }
          if (!relief) for (let i = 0; i < 12; i++) {   // the wear of feet, and old wax
            const x = r() * w, y = r() * w, rad = 30 + r() * 90, gr = g.createRadialGradient(x, y, 2, x, y, rad);
            gr.addColorStop(0, 'rgba(30,26,36,0.18)'); gr.addColorStop(1, 'rgba(30,26,36,0)'); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
          }
        });
        const SLAB = 1.6;   // the slabs are not laid by the vara: the floor does not measure for her
        const pave = { map: paveTex(false), bump: paveTex(true) };
        pave.bump.encoding = T.LinearEncoding;
        [pave.map, pave.bump].forEach((t) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2 * RA / SLAB, 2 * RB / SLAB); });
        const floor = new T.Mesh(new T.CircleGeometry(1, 96), paint({ map: pave.map, bumpMap: pave.bump, bumpScale: 0.35, color: 0x64606d, roughness: 0.36, metalness: 0.04, envMapIntensity: 0.6 }, COOL, 0.04));
        floor.scale.set(RA, RB, 1); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
        const borderMat = paint(Object.assign({ bumpScale: 0.8, color: 0x3c3646, roughness: 0.42, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, plinthTex), COOL, 0.05);
        const borderGeo = ledge(RA, RB, -0.02, 0.6, 0.003, 0, TAU, [1.6, 0.6]);
        const border = new T.Mesh(borderGeo, borderMat); border.receiveShadow = true; scene.add(border);
        const fillet = new T.Mesh(ledge(RA, RB, 0.6, 0.64, 0.005, 0, TAU, [1, 1]), paint({ map: repTex(brassKit.map, 12, 1), color: 0xb68a3e, metalness: 0.85, roughness: 0.28, emissive: 0x120a02, envMapIntensity: 0.9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 }, 0xffe0a0, 0.3));
        fillet.receiveShadow = true; scene.add(fillet);
        const brass = paint({ map: brassKit.map, color: 0xb68a3e, metalness: 0.85, roughness: 0.28, emissive: 0x120a02, envMapIntensity: 0.9 }, 0xffe0a0, 0.3);
        const axisBrass = brass.clone();
        axisBrass.polygonOffset = true; axisBrass.polygonOffsetFactor = -2; axisBrass.polygonOffsetUnits = -5;
        solid(new T.BoxGeometry(RA * 2 - 1.2, 0.006, 0.035), axisBrass, 0, 0.004, 0).castShadow = false;
        solid(new T.BoxGeometry(0.035, 0.006, RB * 2 - 1.2), axisBrass, 0, 0.0046, 0).castShadow = false;
        const sign = new T.Mesh(new T.CircleGeometry(0.42, 40), new T.MeshBasicMaterial({ map: SC.tex.eclipse(0xb8924a, 0x2a2434), color: 0x8c8890, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
        sign.rotation.x = -Math.PI / 2; sign.position.y = 0.014; sign.renderOrder = 2; scene.add(sign);
        // outside the oval, the landing of the tower in the dark (seen past the cut-away wall)
        const outer = new T.Mesh(new T.CircleGeometry(30, 32), paint({ color: 0x14121a }));
        outer.rotation.x = -Math.PI / 2; outer.position.y = -0.4;   // well below the floor: the depth behind the post look is coarse
        outer.receiveShadow = true; scene.add(outer);

        // the wall: the plinth (always drawn, inside and out, with its cap: the wall cut away above it), the stone above it
        // (drawn from inside only), a door in the middle of the south side onto the stair
        const DOOR_T = Math.PI / 2, DOOR_HW = 0.52 / RA, DOOR_H = 2.75;
        const dadoIn = new T.Mesh(band(RA, RB, 0, 0, PLINTH, 0, TAU, [2.4, 1.0], false, [DOOR_T, DOOR_HW, -1, 9]), plinthMat);
        const dadoOut = new T.Mesh(band(RA, RB, -0.32, -0.42, PLINTH, 0, TAU, [2.4, 1.0], false, [DOOR_T, (0.52 + 0.06) / (RA + 0.32), -1, 9]), plinthOut);
        const dadoCap = new T.Mesh(ledge(RA, RB, -0.36, 0.1, PLINTH, 0, TAU, [1.2, 0.46], false, [DOOR_T, DOOR_HW * 1.04, 0, 0]), darkCarve);
        const wall = new T.Mesh(band(RA, RB, 0, PLINTH, WH + 0.1, 0, TAU, [2.4, 1.6], false, [DOOR_T, DOOR_HW, 0, DOOR_H]), wallMat);
        [dadoIn, dadoOut, dadoCap, wall].forEach((m) => { m.receiveShadow = true; scene.add(m); });
        ringPieces((t0, t1) => band(RA, RB, 0.1, PLINTH - 0.12, PLINTH, t0, t1, [1.2, 0.5], false, [DOOR_T, DOOR_HW * 1.04, -1, 9]), darkCarve);
        ringPieces((t0, t1) => ledge(RA, RB, 0.1, 0, PLINTH - 0.12, t0, t1, [1.2, 0.5], true, [DOOR_T, DOOR_HW * 1.04, 0, 0]), darkCarve);

        // the entablature of the wall: architrave, a frieze of lozenges like a harlequin's coat, dentils, a cornice under the vault
        const friezeTex = (relief) => P.canvasTex(256, 64, (g, w, h) => {
          g.fillStyle = relief ? '#707070' : '#8a8296'; g.fillRect(0, 0, w, h);
          for (let i = -1; i <= 8; i++) {
            const cx = i * 32, up = (i & 1) === 0;
            g.beginPath(); g.moveTo(cx, 8); g.lineTo(cx + 32, 32); g.lineTo(cx, 56); g.lineTo(cx - 32, 32); g.closePath();
            g.fillStyle = relief ? (up ? '#d8d8d8' : '#3c3c3c') : (up ? '#b8b0c8' : '#5a3440'); g.fill();
            g.lineWidth = 3; g.strokeStyle = relief ? '#181818' : '#c9a24a'; g.stroke();
          }
          g.fillStyle = relief ? '#b0b0b0' : '#b49a5a'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6);
        });
        const frieze = { map: friezeTex(false), bumpMap: friezeTex(true) };
        frieze.bumpMap.encoding = T.LinearEncoding;
        [frieze.map, frieze.bumpMap].forEach((t) => { t.wrapS = t.wrapT = T.RepeatWrapping; });
        const friezeMat = paint(Object.assign({ bumpScale: 1.1, color: 0x9a92a8 }, frieze), COOL, 0.1);
        const E = [ENT, ENT + 0.24, ENT + 0.5, ENT + 0.68];   // architrave, frieze, cornice, top
        ringPieces((t0, t1) => ledge(RA, RB, 0, 0.12, E[0], t0, t1, [1, 1], true), carveMat);
        ringPieces((t0, t1) => band(RA, RB, 0.12, E[0], E[1], t0, t1, [1.4, 0.24]), carveMat);
        ringPieces((t0, t1) => ledge(RA, RB, 0.08, 0.12, E[1], t0, t1, [1, 1]), carveMat);
        ringPieces((t0, t1) => band(RA, RB, 0.08, E[1], E[2], t0, t1, [0.9, 0.26]), friezeMat);
        ringPieces((t0, t1) => ledge(RA, RB, 0.08, 0.34, E[2], t0, t1, [1, 1], true), carveMat);
        ringPieces((t0, t1) => band(RA, RB, 0.34, E[2], E[3], t0, t1, [1.4, 0.18]), carveMat, true);
        ringPieces((t0, t1) => ledge(RA, RB, -0.02, 0.34, E[3], t0, t1, [1, 1]), carveMat);
        const nDent = lowPower ? 110 : 168, dentGeo = new T.BoxGeometry(0.09, 0.1, 0.1);
        for (let i = 0; i < nDent; i++) { const t = (i + 0.5) * TAU / nDent; onWall(t, dentGeo, carveMat, 0, E[2] - 0.05, 0.13); }

        // the columns' slices of the oval, the pilasters behind them, and the bays between
        const colT = G.columns.map((c) => Math.atan2(wz(c[1]) / CB, wx(c[0]) / CA)).map((t) => (t + TAU) % TAU).sort((a, b) => a - b);
        const bays = colT.map((t, i) => { const t1 = i + 1 < colT.length ? colT[i + 1] : colT[0] + TAU; return { t: ((t + t1) / 2) % TAU, w: t1 - t }; });
        const near = (t, a) => Math.abs(Math.atan2(Math.sin(t - a), Math.cos(t - a))) < 0.08;
        const pilGeo = new T.BoxGeometry(0.4, ENT - PLINTH - 0.1, 0.09), pilBase = new T.BoxGeometry(0.5, 0.16, 0.15), pilCap = new T.BoxGeometry(0.52, 0.14, 0.16), pilNeck = new T.BoxGeometry(0.46, 0.05, 0.13);
        colT.forEach((t) => {
          onWall(t, pilGeo, fluteMat, 0, (ENT + PLINTH - 0.1) / 2 + 0.03, 0.045, 0, 0, 0, 1, 1, 1, true);
          onWall(t, pilBase, carveMat, 0, PLINTH + 0.08, 0.075);
          onWall(t, pilNeck, carveMat, 0, ENT - 0.2, 0.065);
          onWall(t, pilCap, carveMat, 0, ENT - 0.08, 0.08);
        });
        // a blind arch in each plain bay; in four of them (one in each quarter of the hall) an old urn on a pedestal
        const archShape = (w, h) => { const s = new T.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0); return new T.ShapeGeometry(s, 12); };
        const AR = 0.46, AH = 2.25, AY = PLINTH + 0.16;
        const archBack = archShape(AR * 2, AH), archHood = new T.TorusGeometry(AR + 0.05, 0.05, 6, 16, Math.PI).scale(1, 1, 1.5);
        const jamb = new T.BoxGeometry(0.09, AH - AR, 0.09), impost = new T.BoxGeometry(0.2, 0.08, 0.13), keystone = new T.BoxGeometry(0.13, 0.2, 0.13), sill = new T.BoxGeometry(AR * 2 + 0.24, 0.07, 0.2);
        const isDoor = (t) => near(t, DOOR_T), isNiche = (t) => near(t, 0) || near(t, Math.PI), isBox = (t) => Math.sin(t) < -0.9 && !near(t, Math.PI * 1.5);
        const urnBays = [];
        bays.forEach((b) => {
          if (isDoor(b.t) || isNiche(b.t) || isBox(b.t)) return;
          onWall(b.t, archBack, recessMat, 0, AY, 0.012);
          onWall(b.t, archHood, carveMat, 0, AY + AH - AR, 0.03);
          [-1, 1].forEach((sd) => { onWall(b.t, jamb, carveMat, sd * (AR + 0.045), AY + (AH - AR) / 2, 0.045); onWall(b.t, impost, carveMat, sd * (AR + 0.06), AY + AH - AR, 0.065); });
          onWall(b.t, keystone, carveMat, 0, AY + AH + 0.02, 0.065);
          onWall(b.t, sill, carveMat, 0, AY - 0.035, 0.1);
          if (Math.abs(Math.cos(b.t)) > 0.45 && Math.abs(Math.cos(b.t)) < 0.8) urnBays.push(b.t);
        });

        // two boxes in the north wall, as in a theatre: a tall arch on damask, a gilt rail, wine Venetian velvet curtains tied back
        const curtainTex = repTex(SC.tex.velvet(0x6e1422, 22), 2, 2);
        const curtainMat = paint({ map: curtainTex, color: 0xb03044, side: T.DoubleSide, roughness: 0.9 }, 0xffb0a0, 0.18);
        const boxBackMat = paint({ map: repTex(SC.tex.damask(0x46101c, 0xc8a050, 22), 2, 2), color: 0x62303c, roughness: 0.62 });
        const drape = (w, h, side) => {
          const geo = new T.PlaneGeometry(1, h, 14, 18), p = geo.attributes.position;
          for (let i = 0; i < p.count; i++) {
            const u = p.getX(i) + 0.5, v = (h / 2 - p.getY(i)) / h;   // u across from the edge of the opening, v down from the top
            const tie = Math.abs(v - 0.58), wv = w * (0.32 + 0.68 * Math.min(1, tie / 0.5) * (v < 0.58 ? 1 : 0.7));
            p.setX(i, side * (w - u * wv)); p.setZ(i, 0.05 + 0.035 * Math.sin(u * 7 * Math.PI) * (0.6 + 0.8 * (1 - Math.min(1, tie / 0.4))));
          }
          geo.computeVertexNormals();
          return geo;
        };
        const BW2 = 0.56, BH = 2.45, BY = PLINTH + 0.08;
        const boxBack = archShape(BW2 * 2, BH), boxHood = new T.TorusGeometry(BW2 + 0.06, 0.06, 6, 18, Math.PI).scale(1, 1, 1.5), boxJamb = new T.BoxGeometry(0.1, BH - BW2, 0.1);
        const rail = new T.BoxGeometry(BW2 * 2, 0.06, 0.08);
        const baluster = new T.LatheGeometry([[0.018, -0.21], [0.036, -0.15], [0.02, -0.04], [0.042, 0.04], [0.02, 0.14], [0.035, 0.21]].map((q) => new T.Vector2(q[0], q[1])), 12);
        const valance = new T.BoxGeometry(BW2 * 2 + 0.1, 0.22, 0.06);
        const dL = drape(BW2, BH - 0.2, -1), dR = drape(BW2, BH - 0.2, 1);
        bays.filter((b) => isBox(b.t)).forEach((b) => {
          onWall(b.t, boxBack, boxBackMat, 0, BY, 0.01);
          onWall(b.t, boxHood, carveMat, 0, BY + BH - BW2, 0.035);
          [-1, 1].forEach((sd) => onWall(b.t, boxJamb, carveMat, sd * (BW2 + 0.05), BY + (BH - BW2) / 2, 0.05));
          onWall(b.t, rail, gilt, 0, BY + 0.62, 0.1);
          for (let k = 0; k < 7; k++) onWall(b.t, baluster, carveMat, -BW2 + 0.1 + k * (BW2 * 2 - 0.2) / 6, BY + 0.38, 0.1);
          onWall(b.t, dL, curtainMat, 0, BY + (BH - 0.2) / 2, 0.02);
          onWall(b.t, dR, curtainMat, 0, BY + (BH - 0.2) / 2, 0.02);
          onWall(b.t, valance, curtainMat, 0, BY + BH - BW2 + 0.08, 0.06);
          onWall(b.t, sill, carveMat, 0, BY - 0.035, 0.1);
        });

        // the door onto the stair: a stone frame through the wall, a carved surround with a pediment, the first steps down in the dark
        const dt = DOOR_T, DW = 0.52;
        [-1, 1].forEach((sd) => {
          onWall(dt, new T.BoxGeometry(0.14, DOOR_H, 0.44), darkCarve, sd * (DW + 0.07), DOOR_H / 2, -0.16, 0, 0, 0, 1, 1, 1, true);
          onWall(dt, new T.BoxGeometry(0.12, DOOR_H + 0.12, 0.06), carveMat, sd * (DW + 0.2), (DOOR_H + 0.12) / 2, 0.03);
          onWall(dt, new T.BoxGeometry(0.06, 0.9, 0.5), recessMat, sd * (DW + 0.03), PLINTH + 0.0, -0.9);
        });
        onWall(dt, new T.BoxGeometry(DW * 2 + 0.28, 0.2, 0.44), darkCarve, 0, DOOR_H + 0.1, -0.16);
        onWall(dt, new T.BoxGeometry(DW * 2 + 0.52, 0.14, 0.08), carveMat, 0, DOOR_H + 0.19, 0.04);
        onWall(dt, new T.BoxGeometry(DW * 2 + 0.7, 0.1, 0.2), carveMat, 0, DOOR_H + 0.32, 0.08);
        const ped = new T.Shape(); ped.moveTo(-DW - 0.36, 0); ped.lineTo(DW + 0.36, 0); ped.lineTo(0, 0.42); ped.closePath();
        onWall(dt, new T.ExtrudeGeometry(ped, { depth: 0.12, bevelEnabled: false }), carveMat, 0, DOOR_H + 0.37, 0.0);
        const cart = new T.Mesh(new T.CircleGeometry(0.09, 20), new T.MeshBasicMaterial({ map: SC.tex.eclipse(0xc9a24a, 0x2a2434), color: 0x9a9090 }));
        for (let k = 0; k < 3; k++) onWall(dt, new T.BoxGeometry(DW * 2, 0.15, 0.32), plinthMat, 0, -0.075 - k * 0.15, -0.3 - k * 0.32);
        const stairVoid = new T.Mesh(new T.PlaneGeometry(DW * 2 + 0.2, DOOR_H + 0.6), new T.MeshBasicMaterial({ color: 0x070910 }));
        { const w = ovalAt(RA, RB, dt, -1.3); stairVoid.position.set(w.x, DOOR_H / 2 - 0.4, w.z); stairVoid.rotation.y = w.yaw; scene.add(stairVoid); }
        { const w = ovalAt(RA, RB, dt, 0.16); cart.position.set(w.x, DOOR_H + 0.55, w.z); cart.rotation.y = w.yaw; sectors[secOf(dt)].g.add(cart); }
        const doorGlow = glow(0x6a80c0, 0.16); doorGlow.scale.set(1.5, 2.6, 1);
        { const w = ovalAt(RA, RB, dt, -0.6); doorGlow.position.set(w.x, 1.2, w.z); scene.add(doorGlow); }

        // the lamps of the gallery: an iron bracket and an oil cup on most pilasters, burning low; three of them light the room
        const sconceT = colT.filter((t) => Math.abs(Math.atan2(Math.sin(t - DOOR_T), Math.cos(t - DOOR_T))) > 0.45 && Math.abs(Math.sin(t)) > 0.3);
        const bracket = new T.BoxGeometry(0.05, 0.05, 0.3), cup = new T.LatheGeometry([[0.001, 0], [0.06, 0.01], [0.09, 0.06], [0.08, 0.09], [0.001, 0.08]].map((q) => new T.Vector2(q[0], q[1])), 12);
        const iron = paint({ map: ironKit.map, color: 0x2c2832, metalness: 0.76, roughness: 0.44, envMapIntensity: 0.75 }, 0xffc890, 0.2);
        const SCONCE_Y = SCONCE_LIFT, flames = [];
        sconceT.forEach((t) => {
          onWall(t, bracket, iron, 0, SCONCE_Y - 0.06, 0.24, 0.35, 0, 0);
          onWall(t, cup, gilt, 0, SCONCE_Y, 0.4);
          const w = ovalAt(RA, RB, t, 0.4);
          flames.push({ x: w.x, z: w.z, sec: secOf(t), ph: flames.length * 1.7 });
        });
        const flameTex = SC.tex.flame ? SC.tex.flame() : glowTex;
        const nF = flames.length, flamePos = new Float32Array(nF * 3), glowPos = new Float32Array(nF * 3);
        const flamePts = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(flamePos, 3)),
          new T.PointsMaterial({ map: flameTex, color: 0xffb060, size: 0.16, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        const glowPts = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(glowPos, 3)),
          new T.PointsMaterial({ map: glowTex, color: 0xff9a40, size: 0.9, transparent: true, opacity: 0.32, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false }));
        [flamePts, glowPts].forEach((p) => { p.frustumCulled = false; scene.add(p); });
        const lampLights = [];
        [Math.PI * 1.5, 0.62, Math.PI - 0.62].forEach((ta) => {
          let best = sconceT[0];
          sconceT.forEach((t) => { if (Math.abs(Math.atan2(Math.sin(t - ta), Math.cos(t - ta))) < Math.abs(Math.atan2(Math.sin(best - ta), Math.cos(best - ta)))) best = t; });
          const w = ovalAt(RA, RB, best, 0.7), l = new T.PointLight(0xffa858, 0.85, 7.5, 1.6);
          l.position.set(w.x, SCONCE_Y + 0.25, w.z); scene.add(l); lampLights.push(l);
        });

        // the vault: plaster painted with coffers, gilt stars in them, lunettes of moonlight over the bays, and at the crown a
        // painted sky with a balustrade round it
        const VAULT_H = 2.6;
        const vaultArt = (glowOnly) => P.canvasTex(lowPower ? 1024 : 2048, lowPower ? 256 : 512, (g, w, h) => {
          const r = P.rng(1522), uOf = (t) => (((Math.PI - t) / TAU) % 1 + 1) % 1 * w, yOf = (v) => (1 - v) * h;   // v: 0 at the spring, 1 at the crown
          g.fillStyle = glowOnly ? '#000' : '#3a3448'; g.fillRect(0, 0, w, h);
          if (!glowOnly) for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(' + (r() < 0.55 ? '20,16,30' : '120,110,140') + ',' + (0.05 + r() * 0.1) + ')'; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 50, 6 + r() * 20, 0, 0, TAU); g.fill(); }
          // the lunettes: one over each bay but the door's, with mullions, the moonlit sky beyond
          bays.forEach((b) => {
            if (isDoor(b.t)) return;
            const cx = uOf(b.t), ww = w / 17 * 0.42, y0 = yOf(0.02), hh = h * 0.2;
            const draw = (dx) => {
              g.save(); g.translate(cx + dx, 0);
              g.beginPath(); g.moveTo(-ww, y0); g.lineTo(-ww, y0 - hh * 0.35); g.ellipse(0, y0 - hh * 0.35, ww, hh * 0.65, 0, Math.PI, 0); g.lineTo(ww, y0); g.closePath();
              if (glowOnly) { g.fillStyle = '#5a6aa0'; g.fill(); }
              else { const gr = g.createLinearGradient(0, y0 - hh, 0, y0); gr.addColorStop(0, '#5a6aa8'); gr.addColorStop(1, '#262c58'); g.fillStyle = gr; g.fill(); }
              g.strokeStyle = glowOnly ? '#000' : '#1c1824'; g.lineWidth = 5; g.stroke();
              g.lineWidth = 3; [-0.5, 0, 0.5].forEach((k) => { g.beginPath(); g.moveTo(k * ww, y0); g.lineTo(k * ww, y0 - hh * (k ? 0.85 : 0.98)); g.stroke(); });
              g.beginPath(); g.moveTo(-ww, y0 - hh * 0.35); g.lineTo(ww, y0 - hh * 0.35); g.stroke();
              if (!glowOnly) { g.strokeStyle = '#a8905a'; g.lineWidth = 4; g.beginPath(); g.ellipse(0, y0 - hh * 0.35, ww + 6, hh * 0.65 + 6, 0, Math.PI, 0); g.stroke(); }
              g.restore();
            };
            draw(0); draw(cx < w / 2 ? w : -w);
          });
          // the coffers: rows that grow smaller toward the crown, each with a gilt star
          const rows = [[0.27, 0.43, 34], [0.45, 0.59, 34], [0.61, 0.72, 17]];
          rows.forEach(([v0, v1, n]) => {
            for (let k = 0; k < n; k++) {
              const x0 = k * w / n + 4, x1 = (k + 1) * w / n - 4, ya = yOf(v1), yb = yOf(v0);
              if (!glowOnly) {
                g.fillStyle = '#26202e'; g.fillRect(x0, ya, x1 - x0, yb - ya);
                g.fillStyle = '#4a4258'; g.fillRect(x0 + 5, ya + 4, x1 - x0 - 10, yb - ya - 8);
                g.fillStyle = '#2e2838'; g.fillRect(x0 + 10, ya + 8, x1 - x0 - 20, yb - ya - 16);
                g.strokeStyle = '#8a7444'; g.lineWidth = 2; g.strokeRect(x0 + 1, ya + 1, x1 - x0 - 2, yb - ya - 2);
              }
              const cx = (x0 + x1) / 2, cy = (ya + yb) / 2, rad = Math.min(x1 - x0, yb - ya) * 0.16;
              g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rr = i % 2 ? rad * 0.4 : rad; g.lineTo(cx + Math.sin(a) * rr, cy - Math.cos(a) * rr); }
              g.closePath(); g.fillStyle = glowOnly ? '#6a5a30' : '#c9a24a'; g.fill();
            }
          });
          // a painted balustrade round a painted night sky at the crown
          const yb = yOf(0.76);
          if (!glowOnly) {
            const sky = g.createLinearGradient(0, 0, 0, yb); sky.addColorStop(0, '#0c1030'); sky.addColorStop(1, '#2a3060'); g.fillStyle = sky; g.fillRect(0, 0, w, yb);
            for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(230,236,255,' + (0.3 + r() * 0.6) + ')'; g.fillRect(r() * w, r() * yb * 0.8, 2, 2); }
            g.fillStyle = '#6a6478'; g.fillRect(0, yb, w, h * 0.03);
            for (let k = 0; k < 120; k++) { const x = (k + 0.5) * w / 120; g.fillStyle = '#5a5468'; g.fillRect(x - 3, yb - h * 0.05, 6, h * 0.05); g.fillStyle = '#7a7488'; g.fillRect(x - 5, yb - h * 0.055, 10, 4); }
            g.fillStyle = '#7a7488'; g.fillRect(0, yb - h * 0.07, w, h * 0.016);
          } else { g.fillStyle = '#10142e'; g.fillRect(0, 0, w, yb); }
          // a gilt band at the spring
          g.fillStyle = glowOnly ? '#3a2e18' : '#9a7c42'; g.fillRect(0, yOf(0.25), w, 4); g.fillRect(0, h - 5, w, 5);
        });
        const vaultGeo = new T.SphereGeometry(1, lowPower ? 48 : 72, 18, 0, TAU, 0, Math.PI / 2);
        const vault = new T.Mesh(vaultGeo, paint({ map: vaultArt(false), color: 0x9a96a6, side: T.BackSide, emissive: 0xffffff, emissiveMap: vaultArt(true), emissiveIntensity: 0.5 }));
        vault.scale.set(RA, VAULT_H, RB); vault.position.y = WH; scene.add(vault);
        // moonlight through two lunettes of the north side, slanting down and fading before the floor
        let shafts = null;
        try {
          shafts = SC.beams(scene, { count: 2, opacity: 0.07 });
          const mdir = new T.Vector3(4, -12, 6).normalize(), up = new T.Vector3(0, 1, 0);
          shafts.meshes.forEach((m, i) => {
            const w = ovalAt(RA, RB, Math.PI * 1.5 + (i ? 0.5 : -0.5), 0.5), L = 5.2;
            m.scale.set(0.7, L / 26, 1);
            m.quaternion.setFromUnitVectors(up, mdir.clone().negate());
            m.position.set(w.x + mdir.x * L * 0.5, WH + 0.6 + mdir.y * L * 0.5, w.z + mdir.z * L * 0.5);
            m.material.color.setHex(0x8ea4ff);
            const twin = m.clone(); twin.material = m.material; twin.rotateY(Math.PI / 2); scene.add(twin); shafts.meshes.push(twin);
          });
        } catch (e) { shafts = null; }

        // ---- The colonnade: seventeen fluted columns, as on the page, under a ring of entablature ----
        const COL_H = 3.36, colR = G.column_r * U;
        const shaftGeo = new T.CylinderGeometry(colR * 0.86, colR, COL_H, 32, 8);
        { const p = shaftGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + Math.cos(a * 16) * 0.045; p.setX(i, x * k); p.setZ(i, z * k); } shaftGeo.computeVertexNormals(); }
        const colStone = P.canvasTex(256, 256, (g, w) => {
          g.fillStyle = '#c4bcc0'; g.fillRect(0, 0, w, w);
          const r = P.rng(1530);
          for (let i = 0; i < 600; i++) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '60,50,70' : '255,250,245') + ',' + (0.03 + r() * 0.07) + ')'; g.fillRect(r() * w, r() * w, 1 + r() * 4, 4 + r() * 30); }
        }, [2, 1]);
        const colMat = paint({ map: colStone, color: 0x625c70 }, COOL, 0.12);
        const lathe = (pts, n) => new T.LatheGeometry(pts.map((q) => new T.Vector2(q[0], q[1])), n || 24);
        const parts = [
          [new T.BoxGeometry(colR * 2.7, 0.16, colR * 2.7), darkCarve, 0.08],
          [lathe([[colR * 1.22, 0], [colR * 1.25, 0.05], [colR * 1.12, 0.1], [colR * 1.05, 0.12], [colR * 1.12, 0.15], [colR, 0.2], [0.001, 0.2]]), carveMat, 0.16],
          [shaftGeo, colMat, 0.36 + COL_H / 2],
          [lathe([[colR * 0.88, 0], [colR * 0.95, 0.04], [colR * 0.88, 0.07], [colR * 0.9, 0.1], [colR * 1.25, 0.2], [colR * 1.3, 0.22], [0.001, 0.22]]), carveMat, 0.36 + COL_H],
          [new T.BoxGeometry(colR * 2.75, 0.1, colR * 2.75), darkCarve, 0.36 + COL_H + 0.27]
        ];
        const CTOP = 0.36 + COL_H + 0.32;
        parts.forEach(([geo, mat, y]) => {
          const m = new T.InstancedMesh(geo, mat, G.columns.length);
          G.columns.forEach((c, i) => { o3.position.set(wx(c[0]), y, wz(c[1])); o3.rotation.set(0, Math.atan2(wx(c[0]), wz(c[1])), 0); o3.scale.set(1, 1, 1); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); });
          m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
        });
        // the ring they carry: an architrave and a little cornice, cut into the same slices as the wall
        const RW = colR * 1.3;
        [[CA, CB]].forEach(([ra, rb]) => {
          ringPieces((t0, t1) => band(ra, rb, RW, CTOP, CTOP + 0.38, t0, t1, [1.4, 0.38]), carveMat, true);
          ringPieces((t0, t1) => band(ra, rb, -RW, CTOP, CTOP + 0.38, t0, t1, [1.4, 0.38], true), carveMat);
          ringPieces((t0, t1) => ledge(ra, rb, -RW, RW, CTOP, t0, t1, [1, 1], true), carveMat);
          ringPieces((t0, t1) => band(ra, rb, RW + 0.07, CTOP + 0.38, CTOP + 0.5, t0, t1, [1.4, 0.12]), darkCarve);
          ringPieces((t0, t1) => band(ra, rb, -RW - 0.07, CTOP + 0.38, CTOP + 0.5, t0, t1, [1.4, 0.12], true), darkCarve);
          ringPieces((t0, t1) => ledge(ra, rb, -RW - 0.07, RW + 0.07, CTOP + 0.38, t0, t1, [1, 1], true), darkCarve);
          ringPieces((t0, t1) => ledge(ra, rb, -RW - 0.07, RW + 0.07, CTOP + 0.5, t0, t1, [1.4, 0.3]), darkCarve);
        });

        // in the walk round the columns: old urns in four of the arches, a chest in each of the two boxes' quarters
        urnBays.forEach((t, i) => {
          onWall(t, new T.BoxGeometry(0.42, 0.5, 0.36), darkCarve, 0, 0.25, 0.25, 0, 0, 0, 1, 1, 1, true);
          try {
            const urn = SC.props.amphora(paint, { scale: 1.05, body: 0x5a5670, band: 0x2a2440, seed: 22 + i });
            const w = ovalAt(RA, RB, t, 0.25); urn.position.set(w.x, 0.5, w.z); urn.rotation.y = w.yaw + i; sectors[secOf(t)].g.add(urn);
          } catch (e) { /* the pedestal stays bare */ }
        });
        [Math.PI * 1.5 - 0.62, Math.PI * 1.5 + 0.62].forEach((t, i) => {
          try {
            const chest = SC.props.crate(paint, { w: 0.7, h: 0.42, d: 0.4 });
            const w = ovalAt(RA, RB, t, 0.3); chest.position.set(w.x, 0, w.z); chest.rotation.y = w.yaw + (i ? 0.12 : -0.12); sectors[secOf(t)].g.add(chest);
          } catch (e) { /* none */ }
        });
        mergeSlices();

        // ---- The two shrines: a frame of five bells, a bronze plate on the pin, a niche in the wall with a little door ----
        const bellMat = paint({ map: SC.tex.metal('bronze', 22).map, color: 0xc28e40, metalness: 0.85, roughness: 0.28, emissive: 0x140902, envMapIntensity: 1.0 }, 0xffd890, 0.38);
        const woodMat = paint({ map: SC.tex.wood(0x3a2418, 22), color: 0x5a3a26 });
        function shrine(S, west) {
          const g = new T.Group(); scene.add(g);
          // the frame stands across the line from the pin to the niche, its biggest bell on the left as you face the niche
          const fwd = [-S.inward[0], -S.inward[1]], right = [-fwd[1], fwd[0]];
          const frame = new T.Group(); frame.position.set(S.frame[0], 0, S.frame[1]); frame.rotation.y = faceYaw(fwd[0], fwd[1]); g.add(frame);
          [-1, 1].forEach((sd) => solid(new T.BoxGeometry(0.07, 1.72, 0.07), woodMat, sd * 0.86, 0.86, 0, frame));
          solid(new T.BoxGeometry(1.86, 0.08, 0.09), woodMat, 0, 1.70, 0, frame);
          [-1, 1].forEach((sd) => {   // feet, a brass finial on each post, a tight corner brace clear of the outer bells
            solid(new T.BoxGeometry(0.12, 0.07, 0.46), woodMat, sd * 0.86, 0.035, 0, frame);
            solid(new T.SphereGeometry(0.045, 10, 8), brass, sd * 0.86, 1.78, 0, frame).castShadow = false;
            solid(new T.BoxGeometry(0.11, 0.045, 0.055), woodMat, sd * 0.79, 1.62, 0, frame).rotation.z = sd * 0.65;
          });
          // five hooks, evenly spaced (7-12: a bell may hang on any hook while she sorts them); each bell keeps its own size and
          // shine, the deepest the biggest and dullest, so that the frame can be sorted by eye as well as by ear
          const bellXs = HOOK_X;
          bellXs.forEach((x) => {   // a little brass hook under the beam at each place, seen when it is empty
            const hk = solid(new T.TorusGeometry(0.022, 0.006, 6, 14, Math.PI * 1.5), brass, x, 1.63, 0, frame); hk.castShadow = false; hk.rotation.z = Math.PI * 0.25;
          });
          const bells = [0, 1, 2, 3, 4].map((i) => {
            const s = 1 - i * 0.065, k = s * 1.04, pivot = new T.Group();
            pivot.position.set(bellXs[i], 1.66, 0); frame.add(pivot);
            const mat = west ? bellMat.clone() : bellMat;
            if (west) { mat.color.multiplyScalar(0.8 + i * 0.07); mat.roughness = 0.36 - i * 0.04; }
            // Hollow cast-bronze bell profile ordered inner cavity -> lip -> ascending outer wall (correct outward normals)
            const shape = [
              [0.001, -0.195],
              [0.088, -0.205],
              [0.128, -0.248],
              [0.150, -0.255],
              [0.144, -0.222],
              [0.114, -0.150],
              [0.094, -0.064],
              [0.062, -0.016],
              [0.022,  0.000],
              [0.001,  0.000]
            ].map(([x, y]) => new T.Vector2(x * k, y * k));
            const bell = solid(new T.LatheGeometry(shape, 28), mat, 0, -0.045, 0, pivot);
            solid(new T.CylinderGeometry(0.009, 0.009, 0.06, 8), brass, 0, -0.02, 0, pivot).castShadow = false;
            solid(new T.CylinderGeometry(0.004, 0.004, 0.11 * k, 6), woodMat, 0, -0.045 - 0.21 * k, 0, pivot).castShadow = false;
            const tongue = solid(new T.SphereGeometry(0.024 * s + 0.009, 10, 8), brass, 0, -0.045 - 0.258 * k, 0, pivot); tongue.castShadow = false;
            const halo = glow(0xffd890); halo.scale.set(0.5 * s + 0.2, 0.5 * s + 0.2, 1); halo.position.y = -0.18 * s; pivot.add(halo);
            bell.userData.bell = west ? i : -1;
            return { pivot, bell, halo, swing: 0, t: -9, hum: -9, numT: -1e9, at: null };
          });
          // where a press takes hold of the frame (west only): a box round the body of the bell on each hook, and round the one in the
          // dust, so that a click lands on the bell itself and not on the air beside it (invisible; only the pointer meets them)
          const hits = [];
          if (west) {
            const hitMat = new T.MeshBasicMaterial({ visible: false });
            HOOK_X.forEach((x, h) => { const m = new T.Mesh(new T.BoxGeometry(0.3, 0.42, 0.34), hitMat); m.position.set(x, 1.66 - 0.18, 0); m.userData.slot = h; frame.add(m); hits.push(m); });
            const m = new T.Mesh(new T.BoxGeometry(0.46, 0.3, 0.42), hitMat); m.position.set(DUST[0], 0.15, DUST[2]); m.userData.slot = 5; frame.add(m); hits.push(m);
          }
          // the bronze plate on the pin
          const plate = solid(new T.CylinderGeometry(0.34, 0.36, 0.04, 40), paint({ map: SC.tex.metal('bronze', 23).map, color: 0xa67c3e, metalness: 0.82, roughness: 0.32, emissive: 0x0c0602 }, 0xffe0a0, 0.3), S.focus[0], 0.02, S.focus[1]);
          plate.castShadow = false; plate.visible = false;   // under the dust until a boot rings it hollow
          // the niche: a recess in the wall, a little door on a hinge, and (in the west one) Fragment III
          const niche = new T.Group(); niche.position.set(S.niche[0] + S.inward[0] * 0.05, NICHE_Y, S.niche[1] + S.inward[1] * 0.05);
          niche.rotation.y = faceYaw(-S.inward[0], -S.inward[1]); g.add(niche);
          // the recess: a dark back and four sides, open toward the hall
          const recess = paint({ color: 0x0c080e });
          solid(new T.PlaneGeometry(0.62, 0.78), recess, 0, 0, -0.22, niche).castShadow = false;
          [[0, 0.39, 0.62, 0.01, 0.24], [0, -0.39, 0.62, 0.01, 0.24], [-0.31, 0, 0.01, 0.78, 0.24], [0.31, 0, 0.01, 0.78, 0.24]].forEach(([x, y, bw, bh, bd]) => solid(new T.BoxGeometry(bw, bh, bd), recess, x, y, -0.1, niche).castShadow = false);
          [[0, 0.425, 0.76, 0.06], [0, -0.425, 0.76, 0.06], [-0.35, 0, 0.06, 0.91], [0.35, 0, 0.06, 0.91]].forEach(([x, y, bw, bh]) => solid(new T.BoxGeometry(bw, bh, 0.07), gilt, x, y, 0.02, niche).castShadow = false);
          // a little shrine of carved stone built out from the wall round it: pilasters, an entablature, a pediment, a sill
          const back = -(RA - Math.abs(S.niche[0]) + 0.05) / 2, deep = RA - Math.abs(S.niche[0]) + 0.05, foot = PLINTH - NICHE_Y;
          [[0, (0.4 + 0.95) / 2, 1.3, 0.55], [0, (foot - 0.4) / 2, 1.3, -0.4 - foot], [-0.485, 0, 0.33, 0.8], [0.485, 0, 0.33, 0.8]].forEach(([x, y, bw, bh]) => solid(new T.BoxGeometry(bw, bh, deep), wallMat, x, y, back, niche));
          [-1, 1].forEach((sd) => solid(new T.BoxGeometry(0.13, 1.55, 0.06), fluteMat, sd * 0.565, -0.13, 0.03, niche));
          solid(new T.BoxGeometry(0.82, 0.36, 0.03), darkCarve, 0, -0.72, 0.015, niche).castShadow = false;
          solid(new T.BoxGeometry(1.46, 0.13, 0.1), carveMat, 0, 0.71, 0.04, niche);
          solid(new T.BoxGeometry(1.58, 0.07, 0.17), carveMat, 0, 0.8, 0.06, niche);
          const ped = new T.Shape(); ped.moveTo(-0.79, 0); ped.lineTo(0.79, 0); ped.lineTo(0, 0.34); ped.closePath();
          solid(new T.ExtrudeGeometry(ped, { depth: 0.13, bevelEnabled: false }), carveMat, 0, 0.835, -0.07, niche);
          solid(new T.BoxGeometry(0.88, 0.06, 0.17), carveMat, 0, -0.48, 0.07, niche);
          const hinge = new T.Group(); hinge.position.set(-0.3, 0, 0.07); niche.add(hinge);
          const planks = (c, w, h) => {
            c.fillStyle = '#4a2c18'; c.fillRect(0, 0, w, h);
            c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 3;
            for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(k * w / 4, 0); c.lineTo(k * w / 4, h); c.stroke(); }
          };
          const outTex = P.canvasTex(256, 320, planks);
          const inTex = P.canvasTex(256, 320, (c, w, h) => {
            planks(c, w, h);
            if (west) {   // only on its inner side, scratched in Aurelia's old hand: her three words
              c.fillStyle = 'rgba(255,236,190,0.92)'; c.font = 'italic 600 30px Georgia, serif'; c.textAlign = 'center';
              c.fillText('Listen,', w / 2, h * 0.46); c.fillText('and answer.', w / 2, h * 0.56);
            }
          });
          const outMat = paint({ map: outTex, color: 0xffffff }), inMat = paint({ map: inTex, color: 0xffffff });
          const door = solid(new T.BoxGeometry(0.6, 0.76, 0.04), [outMat, outMat, outMat, outMat, outMat, inMat], 0.3, 0, 0, hinge);
          // the four latches of the niche (west): iron bolts across the edge of the little door, drawn back one by one by the echo
          const latchBolts = [];
          if (west) {
            const boltMat = () => paint({ color: 0x8a6a32, metalness: 0.8, roughness: 0.3, emissive: 0x000000 }, 0xffe0a0, 0.3);
            [-0.27, -0.09, 0.09, 0.27].forEach((y) => {
              const staple = solid(new T.BoxGeometry(0.05, 0.05, 0.05), gilt, 0.36, y, 0.06, niche); staple.castShadow = false;
              const bolt = solid(new T.CylinderGeometry(0.017, 0.017, 0.2, 10), boltMat(), 0.26, y, 0.045, door); bolt.rotation.z = Math.PI / 2; bolt.castShadow = false;
              const knob = solid(new T.SphereGeometry(0.026, 10, 8), brass, 0, 0.1, 0, bolt); knob.castShadow = false;
              latchBolts.push({ bolt, k: 0, flash: 0 });
            });
          }
          let shard = null;
          if (west) {
            const D = window.STAGE_MIRROR;
            if (D && D.shards && D.shards[2]) {
              const pts = D.shards[2].points, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
              const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, sc = 0.42 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
              const shape = new T.Shape(pts.map((p) => new T.Vector2((p[0] - cx) * sc, -(p[1] - cy) * sc)));
              const shardTex = P.canvasTex(256, 256, (c, w) => {
                const gr = c.createLinearGradient(0, 0, w, w); gr.addColorStop(0, '#4a2a18'); gr.addColorStop(0.6, '#2a1430'); gr.addColorStop(1, '#120a1c');
                c.fillStyle = gr; c.fillRect(0, 0, w, w);
                c.strokeStyle = '#f6e3b0'; c.lineWidth = 6;   // an arch, and the edge of a balcony
                c.beginPath(); c.moveTo(w * 0.28, w * 0.8); c.lineTo(w * 0.28, w * 0.42); c.arc(w * 0.5, w * 0.42, w * 0.22, Math.PI, 0); c.lineTo(w * 0.72, w * 0.8); c.stroke();
                c.beginPath(); c.moveTo(w * 0.12, w * 0.3); c.lineTo(w * 0.88, w * 0.3); c.stroke();
                for (let k = 0; k < 7; k++) { c.beginPath(); c.moveTo(w * (0.16 + k * 0.11), w * 0.3); c.lineTo(w * (0.16 + k * 0.11), w * 0.2); c.stroke(); }
              });
              const geo = new T.ShapeGeometry(shape);
              const pos = geo.attributes.position, uv = new Float32Array(pos.count * 2);
              for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i) / 0.42 + 0.5; uv[i * 2 + 1] = pos.getY(i) / 0.42 + 0.5; }
              geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
              shard = new T.Mesh(geo, new T.MeshStandardMaterial({ map: shardTex, roughness: 0.1, metalness: 0.3, emissive: 0xffffff, emissiveMap: shardTex, emissiveIntensity: 0.35, side: T.DoubleSide }));
              shard.position.z = -0.12; niche.add(shard);
              shard.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(shape.getPoints().map((v) => new T.Vector3(v.x, v.y, 0.002))), new T.LineBasicMaterial({ color: 0xf7dc8c, toneMapped: false })));
            }
          }
          const nicheGlow = glow(0xf7dc8c); nicheGlow.scale.set(0.9, 0.9, 1); nicheGlow.position.set(0, 0, -0.2); niche.add(nicheGlow);
          const nicheLight = new T.PointLight(0xffe0a0, 0, 3, 1.8); nicheLight.position.set(0, 0, 0.6); niche.add(nicheLight);
          return { g, frame, bells, hits, latches: latchBolts, plate, niche, hinge, door, shard, nicheGlow, nicheLight, fwd, right };
        }
        const west = shrine(WEST, true), east = shrine(EAST, false);

        // ---- The raiders: two of the Ashes, grey with ash, by a bowl of embers near the east pin ----
        const ember = new T.Group(); ember.position.set(EAST.focus[0] + 0.55, 0, EAST.focus[1] + 0.15); scene.add(ember);
        solid(new T.LatheGeometry([[0.001, 0], [0.11, 0], [0.14, 0.06], [0.22, 0.14], [0.23, 0.18], [0.19, 0.18], [0.17, 0.12], [0.001, 0.11]].map((p) => new T.Vector2(p[0], p[1])), 20), iron, 0, 0, 0, ember);
        const coals = glow(0xff6a2a, 0.9); coals.scale.set(0.55, 0.4, 1); coals.position.y = 0.2; ember.add(coals);
        const emberLight = new T.PointLight(0xff7a3a, 1.6, 6, 1.7); emberLight.position.set(0, 0.5, 0); ember.add(emberLight);
        const raiders = [[0.35, -0.75, 31], [0.85, 0.7, 37]].map(([dx, dz, seed], n) => {
          let body = null;
          try { body = SC.chars.raider(paint, { robe: n ? 0x4a4440 : 0x3a3634, wrap: 0x1c1a1a, sash: 0x5a1e14, seed }); } catch (e) { body = null; }
          const g = body || new T.Group();
          g.position.set(EAST.focus[0] + dx, 0.02, EAST.focus[1] + dz);
          g.rotation.y = faceYaw(ember.position.x - g.position.x, ember.position.z - g.position.z);
          g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          scene.add(g);
          return { g, home: [g.position.x, g.position.z], ph: n * 2.1 };
        });
        raiders.forEach((r) => r.g.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; } }));

        // ---- Hermes with his lantern, and Aurelia with her lamp shaded under her cloak ----
        let HM = null;
        try {
          HM = P.buildHermes(T, glowTex);
          HM.hermes.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          scene.add(HM.hermes);
        } catch (e) { HM = null; }
        const hermesLight = new T.PointLight(0xffc27a, 1.1, 5.5, 1.6); scene.add(hermesLight);
        let aurelia = null;
        const lampLight = new T.PointLight(0xffc27a, 0.7, 4.5, 1.6); scene.add(lampLight);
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

        // ---- What she hears, made visible: rings on the floor round Hermes; once on the pin, the whisper's paths ----
        const ringMat = () => new T.MeshBasicMaterial({ color: 0x9cc8e6, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide });
        const rings = [0, 1, 2].map(() => { const m = new T.Mesh(new T.RingGeometry(0.92, 1, 48), ringMat()); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; scene.add(m); return m; });
        // every path from one pin bounces once off the wall and runs to the other pin: that is why the gallery whispers
        const NR = lowPower ? 90 : 160;
        const rayPos = new Float32Array(NR * 3), rays = [];
        for (let i = 0; i < NR; i++) rays.push({ th: Math.random() * Math.PI * 2, u: Math.random(), sp: 0.22 + Math.random() * 0.12, y: 1.2 + Math.random() * 0.6 });
        const rayGeo = new T.BufferGeometry(); rayGeo.setAttribute('position', new T.BufferAttribute(rayPos, 3));
        // each mote's own brightness (additive, so a dim one is a faint one): while she searches they wake as they near the horn
        const rayCol = new Float32Array(NR * 3).fill(1); rayGeo.setAttribute('color', new T.BufferAttribute(rayCol, 3));
        const rayMat = new T.PointsMaterial({ map: glowTex, color: 0xbfe0ff, size: 0.07, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, vertexColors: true });
        const rayPts = new T.Points(rayGeo, rayMat); rayPts.frustumCulled = false; scene.add(rayPts);

        // ---- The listening horn: a brass ear-horn at Hermes's ear, its mouth turned up and out to the hall. On the floor round his
        // feet a thin ring of brass light shows where her hand takes hold of it, and a mote of light where her hand is leading it ----
        const hornBrass = paint({ color: 0x9c7632, metalness: 0.55, roughness: 0.3, emissive: 0x261a06, side: T.DoubleSide }, 0xffe0a0, 0.5);
        const lipBrass = paint({ color: 0xe6c070, metalness: 0.5, roughness: 0.25, emissive: 0x7a5612 }, 0xfff0c0, 0.6);
        const horn = new T.Group();
        const hornProfile = [[0.014, 0], [0.016, 0.1], [0.022, 0.22], [0.036, 0.36], [0.062, 0.47], [0.11, 0.56], [0.19, 0.625], [0.26, 0.655]].map(([r, y]) => new T.Vector2(r, y));
        const hornBody = new T.Mesh(new T.LatheGeometry(hornProfile, lowPower ? 18 : 28), hornBrass); hornBody.castShadow = true; horn.add(hornBody);
        const hornLip = new T.Mesh(new T.TorusGeometry(0.262, 0.016, 8, lowPower ? 24 : 36), lipBrass); hornLip.rotation.x = Math.PI / 2; hornLip.position.y = 0.655; horn.add(hornLip);
        [0.22, 0.47].forEach((y, i) => { const band = new T.Mesh(new T.TorusGeometry(i ? 0.066 : 0.025, 0.007, 6, 18), lipBrass); band.rotation.x = Math.PI / 2; band.position.y = y; horn.add(band); });
        horn.add(new T.Mesh(new T.SphereGeometry(0.03, 10, 8), hornBrass));
        const hornGlow = glow(0xffd890, 0); hornGlow.scale.set(1.1, 1.1, 1); hornGlow.position.y = 0.62; horn.add(hornGlow);
        // at his ear while she searches; lowered to his side once he stands on the pin, so that it never hides the bells
        const hornPose = { up: { p: new T.Vector3(0.14, 1.5, 0.02), q: new T.Quaternion().setFromEuler(new T.Euler(-0.2, 0, -0.82)) },
          down: { p: new T.Vector3(0.38, 1.0, 0.06), q: new T.Quaternion().setFromEuler(new T.Euler(0.12, 0, -2.85)) }, k: -1 };
        const handle = new T.Mesh(new T.RingGeometry(0.47, 0.52, 56), new T.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false, side: T.DoubleSide }));
        handle.rotation.x = -Math.PI / 2; handle.position.y = 0.035; scene.add(handle);
        const aimDot = glow(0xffe6b0, 0); aimDot.scale.set(0.42, 0.42, 1); aimDot.position.y = 0.08; scene.add(aimDot);

        let fx = null, dust = null;
        try {
          if (window.EclipseFX) {
            fx = window.EclipseFX.kit(renderer, scene, HM, {
              look: { bloom: 0.8, threshold: 0.8, knee: 0.2, vignette: 0.55, grain: 0.045, ca: 0.1, sat: 0.95, contrast: 1.06, gain: [0.98, 1.0, 1.04], shade: 0.38, shadeColor: [0.3, 0.32, 0.5] },
              sandColor: 0x5a5460, printsOn: false, scale: 1, wind: [0, 0, 0], ambient: null, sparkColor: 0xffe0a0
            });
            dust = window.EclipseFX.particles(scene, { max: lowPower ? 120 : 240, additive: true, wind: [0.01, 0, 0] });
          }
        } catch (e) { fx = null; }
        // and the slow motes that hang in the cold air of the hall
        let air = null;
        try {
          const n0 = scene.children.length;
          air = SC.air(scene, { dust: lowPower ? 40 : 70, sand: 1, birds: 0, seed: 22 });
          scene.children.slice(n0).forEach((o, i) => { if (!o.isPoints) return; if (i) { o.visible = false; return; } o.material.color.set(0xb4b0d8); o.material.opacity *= 0.4; o.scale.set(0.45, 1, 0.38); });
        } catch (e) { air = null; }

        // the horn goes to his ear once the kit has gathered his body into one (it would be baked into it otherwise);
        // should he fail to be built, it still stands where he would, on nothing, and plays the same
        let carrier = HM && HM.hermes;
        if (!carrier) { carrier = new T.Group(); scene.add(carrier); }
        carrier.add(horn);

        return { horn, hornPose, hornGlow, handle, aimDot, handleK: 0, hornFlash: 0, T, renderer, scene, camera, lowPower, west, east, sectors, flames, flamePos, glowPos, flamePts, glowPts, lampLights, shafts, air, raiders, ember, coals, emberLight, rings, rays, rayPos, rayCol, rayGeo, rayMat, rayK: 0, rayBurst: 0, rayDir: 1, rayGold: 0,
          H: HM, hermes: carrier, hermesLight, aurelia, lampLight, fx, dust, dustAcc: 0, aMove: null, aSpot: null, plateSink: 0, doorOpen: 0, gone: 0,
          cam: { p: null, l: null, dist: 1, tDist: 1 } };
      }

      // ---- Keeping the scene in step with the game ----
      function shortTurn(a, b) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
      const sinceWin = (now) => (view.winT && !reduced() ? ((now || performance.now()) - view.winT) / 1000 : (isDone() ? 99 : -1));
      // Aurelia: at the door with her lamp while he searches; beside him at the bells; at the niche when it opens
      function aureliaSpot(now) {
        const e = sinceWin(now);
        const d = WEST.toFrame;
        if (e >= 0 && e < 99 && e > 6.5 && e < 14) return [WEST.frame[0] + d[1] * 1.15 - d[0] * 0.05, WEST.frame[1] - d[0] * 1.15 - d[1] * 0.05];
        if (atFocus()) return [WEST.focus[0] + d[0] * 0.55 + d[1] * 1.0, WEST.focus[1] + d[1] * 0.55 - d[0] * 1.0];
        return [0.9, wz(START[1]) + 0.35];
      }
      function steerAurelia(snap, now) {
        if (!W || !W.aurelia) return;
        const s = aureliaSpot(now), key = s.join();
        if (!snap && W.aSpot === key) return;
        W.aSpot = key;
        const a = W.aurelia;
        if (snap || reduced()) { a.position.set(s[0], 0.02, s[1]); W.aMove = null; return; }
        const d = Math.hypot(s[0] - a.position.x, s[1] - a.position.z);
        W.aMove = d < 0.01 ? null : { fx: a.position.x, fz: a.position.z, tx: s[0], tz: s[1], t: 0, dur: Math.min(4, d / 1.3), ry0: a.rotation.y, ry1: faceYaw(s[0] - a.position.x, s[1] - a.position.z) };
      }
      function stepAurelia(dt) {
        const mv = W.aMove, a = W.aurelia;
        if (!mv) return;
        mv.t += dt;
        const u = Math.min(1, mv.t / mv.dur), e = ease(u);
        a.position.x = mv.fx + (mv.tx - mv.fx) * e; a.position.z = mv.fz + (mv.tz - mv.fz) * e;
        a.rotation.y = mv.ry0 + shortTurn(mv.ry0, mv.ry1) * Math.min(1, mv.t / 0.4);
        if (u >= 1) W.aMove = null;
      }
      function syncWorld() {
        if (!W) return;
        if (view.snapNext && W.hermes) {
          W.hermes.position.set(wx(pos[0]), 0.02, wz(pos[1]));
          W.hermes.rotation.y = atFocus() ? faceYaw(WEST.frame[0] - WEST.focus[0], WEST.frame[1] - WEST.focus[1]) : 0;
          W.plateSink = isDone() ? 1 : 0; W.doorOpen = isDone() ? 1 : 0; W.gone = isDone() ? 1 : 0;
        }
        steerAurelia(view.snapNext);
        syncBells(view.snapNext);
        view.snapNext = false;
      }
      // where each bell of the west frame should be: on its hook, lifted a little in Hermes's hand, or lying in the dust
      function syncBells(snap) {
        if (!W || !W.west) return;
        const f = act() === 2 ? frameOf() : ORDERED;
        W.west.bells.forEach((b, j) => {
          const slot = f.indexOf(j), up = act() === 2 && lifted === slot;
          b.to = slot === FLOOR ? [DUST[0], up ? 0.42 : 0.13, DUST[2], up ? 0.5 : 1.45] : [HOOK_X[slot], 1.66 + (up ? 0.08 : 0), 0, 0];
          b.up = up;
          if (snap || !b.at || reduced()) { b.at = b.to.slice(); b.pivot.position.set(b.at[0], b.at[1], b.at[2]); b.pivot.rotation.z = b.at[3]; }
        });
      }

      // ---- The camera: the whole gallery from above the door while she measures; the bells; the niche when it opens ----
      // (once the niche has opened: the little door; then across the hall after her mirrored tune, to the Ashes lifting their
      // heads and slipping away; then back to the niche, where Aurelia finds her three words)
      const EAST_SHOT = [3.3, 7.2];
      function cameraPhase(now) {
        const e = sinceWin(now);
        if (e >= EAST_SHOT[0] && e < EAST_SHOT[1]) return 'east';
        if (e >= 0.8 && e < 14) return 'niche';
        return atFocus() ? 'bells' : 'hall';
      }
      function shotFor(ph) {
        const asp = W.camera.aspect || 1.6, tv = Math.tan(W.camera.fov * Math.PI / 360);
        if (ph === 'hall') {
          // far enough that the whole oval fits, seen at about fifty degrees, leaning a little toward Hermes. On a tall narrow
          // screen the whole oval would be a thumbnail: there it frames two thirds of the length and follows Hermes along it,
          // and the pan holds still while she holds the horn, so the floor never slides away under her finger
          const narrow = asp < 0.95;
          const d = Math.max((narrow ? AW * 0.62 + 0.9 : AW + 1.0) / (tv * asp), (BW + 1.0) / tv * 0.9);
          const hx = W.hermes ? W.hermes.position.x : 0;
          const hz = W.hermes ? W.hermes.position.z : 0;
          if (!(view.grab && view.grab.live) || view.panX === undefined) {
            view.panX = narrow ? Math.max(-AW * 0.4, Math.min(AW * 0.4, hx * 0.6)) : hx * 0.1;
            view.panZ = narrow ? Math.max(-BW * 0.3, Math.min(BW * 0.3, hz * 0.35)) : 0;
          }
          const px = view.panX, pz = view.panZ;
          return { p: [px, d * 0.88, 0.4 + d * 0.48 + pz], l: [narrow ? px : px * 0.6, 0, 0.35 + pz] };
        }
        if (ph === 'east') {
          // from over Hermes's shoulder on the west pin, down the long axis to the far pin and the bowl of embers
          const f = WEST.focus, e = EAST.focus;
          return { p: [f[0] - 1.0, 3.1, f[1] + 1.5], l: [e[0] - 0.2, 0.8, e[1]] };
        }
        if (ph === 'niche') {
          const n = WEST.niche, k = WEST.inward;
          return { p: [n[0] + k[0] * 3.1 + k[1] * 0.9, 2.05, n[1] + k[1] * 3.1 - k[0] * 0.9], l: [n[0] + k[0] * 0.2, NICHE_Y - 0.1, n[1] + k[1] * 0.2] };
        }
        // the bells: from behind Hermes's shoulder, the frame and the niche ahead
        const f = WEST.focus, d = WEST.toFrame, sd = [-d[1], d[0]], back = 2.6 / Math.min(1.2, Math.max(0.75, asp * 0.75));
        return { p: [f[0] - d[0] * back + sd[0] * 0.7, 2.75, f[1] - d[1] * back + sd[1] * 0.7], l: [(f[0] + WEST.frame[0]) / 2 + d[0] * 0.5, 1.35, (f[1] + WEST.frame[1]) / 2 + d[1] * 0.5] };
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
          const s = shotFor(ph);
          p = s.p.slice(); l = s.l.slice();
          for (let i = 0; i < 3; i++) p[i] = l[i] + (p[i] - l[i]) * c.dist;
          if (!reduced()) { const t = now / 1000; p[0] += Math.sin(t * 0.19) * 0.05; p[1] += Math.sin(t * 0.23) * 0.03; }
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
        const dz = BW + 0.33;
        return [
          { from: { p: [-0.32, 2.48, dz - 0.25], l: [0, 1.65, -3] }, to: { p: [-0.15, 2.4, dz - 2.6], l: [0, 1.5, -3] }, dur: 5.5, kicker: 'STATION 22', title: 'THE WHISPERING GALLERY', line: 'The second stair ends in a hall with no corners: a long oval of columns, cold as a church.' },
          { from: { p: [0.8, 1.3, 1.4], l: [EAST.focus[0] + 0.6, 1.2, 0] }, to: { p: [1.8, 1.25, 0.9], l: [EAST.focus[0] + 0.6, 1.1, 0] }, dur: 5.5, line: 'At the far end, two of the Ashes whisper over a bowl of embers. From the door, not one word can be heard.' },
          { from: { p: [0, 13, 2.5], l: [0, 0, 0.2] }, to: { p: [0, 10, 7.5], l: [0, 0, 0.5] }, dur: 6, line: 'The Order laid this hall out with two pins and a string. A whisper at one pin is heard at the other, and nowhere else.' }
        ];
      }

      // ---- Pointing: the horn (she slides it), the floor (Hermes carries it there), or a bell once he stands on the pin ----
      const rayAt = (cx, cy) => {
        const T = W.T, r = el.stage3d.getBoundingClientRect();
        const ray = new T.Raycaster();
        ray.setFromCamera(new T.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), W.camera);
        return ray;
      };
      // the place of the west frame under the pointer (a hook 0..4, or the dust 5), or -1: by the boxes round the bodies of the bells
      function slotAt(cx, cy) {
        if (!W || !W.west || !W.west.hits) return -1;
        W.scene.updateMatrixWorld();
        const hits = W.west.hits.filter((m) => m.userData.slot < FLOOR || act() === 2);
        const found = rayAt(cx, cy).intersectObjects(hits, false)[0];
        return found ? found.object.userData.slot : -1;
      }
      // the point of the floor under the pointer, in varas
      function floorAt(cx, cy) {
        const ray = rayAt(cx, cy), o = ray.ray.origin, d = ray.ray.direction;
        if (Math.abs(d.y) < 1e-4) return null;
        const t = -o.y / d.y;
        return t > 0 ? [(o.x + d.x * t) / U, -(o.z + d.z * t) / U] : null;
      }
      // where a point of the hall (metres) lies on the stage, in its own pixels
      function stagePoint(x, y, z) {
        const v = new W.T.Vector3(x, y, z).project(W.camera), r = el.stage.getBoundingClientRect();
        return [(v.x + 1) / 2 * r.width, (1 - v.y) / 2 * r.height, r];
      }
      // the mouth of the horn, in the hall (metres)
      function lipAt() {
        const h = W.hermes, c = Math.cos(h.rotation.y), s = Math.sin(h.rotation.y);
        return [h.position.x + HORN_LIP[0] * c + HORN_LIP[2] * s, HORN_LIP[1], h.position.z - HORN_LIP[0] * s + HORN_LIP[2] * c];
      }
      // is the pointer on the horn: on the ring round Hermes's feet, or on him and the horn above it (as she sees them)
      function onHorn(cx, cy, p) {
        if (!W || !W.hermes) return false;
        if (p && dist(p, earAt()) <= GRAB) return true;
        const h = W.hermes.position, lip = lipAt(), a = stagePoint(h.x, 0, h.z), b = stagePoint(lip[0], lip[1], lip[2]);
        const x = cx - a[2].left, y = cy - a[2].top, vx = b[0] - a[0], vy = b[1] - a[1];
        const u = clamp(((x - a[0]) * vx + (y - a[1]) * vy) / Math.max(1, vx * vx + vy * vy), 0, 1);
        return Math.hypot(x - a[0] - vx * u, y - a[1] - vy * u) <= 28;
      }
      // the floor she may lead the horn over: inside the colonnade, and never onto the raiders
      function legal(p) {
        let x = p[0], y = p[1];
        const A = G.a - 0.5, B = G.b - 0.5, s = Math.hypot(x / A, y / B);
        if (s > 1) { x /= s; y /= s; }
        const keep = ASH + 0.42, dr = dist([x, y], raidersAt);
        if (dr < keep) {
          ashWarn();
          const k = keep / Math.max(dr, 1e-3);
          x = raidersAt[0] + (x - raidersAt[0]) * k; y = raidersAt[1] + (y - raidersAt[1]) * k;
        }
        return [x, y];
      }
      // the horn drops into its place: a small click, and its ring on the floor answers
      function detent() {
        if (!stageSound('pin_click', { volume: 0.2 })) cue('tick', { f: 1500, v: 0.035 });
        if (W) W.hornFlash = 1;
      }
      // she lets go: moving, it runs on a little (it has weight), then it is drawn into the nearest half-vara
      function releaseHorn() {
        const b = earAt();
        const g = reduced() ? b : legal([b[0] + view.vel[0] * 0.14, b[1] + view.vel[1] * 0.14]);
        view.settle = true;
        if (!moveTo(g[0], g[1])) moveTo(b[0], b[1]);
      }
      function dropGrab() {
        view.grab = null; view.hover = false;
        if (el.stage3d) el.stage3d.classList.remove('is-grab', 'is-held');
      }
      function bindPointer() {
        const c = el.stage3d;
        if (!c || c.__galleryPointer) return;
        c.__galleryPointer = true;
        c.addEventListener('pointerdown', (e) => {
          if (!W || (cine && cine.active) || (e.pointerType === 'mouse' && e.button !== 0)) return;
          if (atFocus()) {
            if (isDone() || playing) return;
            // a press on a bell of the frame (its body, or the one in the dust): the place it is in, which in Act III is its hook
            const slot = slotAt(e.clientX, e.clientY);
            if (slot >= 0) { e.preventDefault(); strike(slot); }
            return;
          }
          const p = floorAt(e.clientX, e.clientY);
          if (!p) return;
          e.preventDefault();
          try { c.setPointerCapture(e.pointerId); } catch (err) {}
          const ear = earAt(), held = onHorn(e.clientX, e.clientY, p);
          // on the horn: it stays under her hand as it was, and waits for the hand to move. Anywhere else: Hermes carries it there
          // (and if she keeps the press and moves, the horn comes to her hand and follows it)
          view.grab = { id: e.pointerId, live: false, held, off: held ? [ear[0] - p[0], ear[1] - p[1]] : [0, 0], aim: held ? ear.slice() : p.slice(), cx: e.clientX, cy: e.clientY, sx: e.clientX, sy: e.clientY, slid: 0 };
          if (!held) { view.settle = false; moveTo(p[0], p[1]); }
          c.classList.toggle('is-held', held);
          if (el.stage) el.stage.focus({ preventScroll: true });
        });
        c.addEventListener('pointermove', (e) => {
          if (!W) return;
          const g = view.grab;
          if (!g || g.id !== e.pointerId) {
            if (e.pointerType === 'mouse' && !atFocus() && !(cine && cine.active)) { view.hover = onHorn(e.clientX, e.clientY, floorAt(e.clientX, e.clientY)); c.classList.toggle('is-grab', view.hover); }
            return;
          }
          if (atFocus()) { dropGrab(); return; }
          if (e.pointerType === 'mouse' && !e.buttons) { end(e); return; }   // its release was lost with the capture: she has let go
          g.cx = e.clientX; g.cy = e.clientY;
          if (!g.live && Math.hypot(g.cx - g.sx, g.cy - g.sy) > 5) {
            g.live = true; view.settle = false; c.classList.add('is-held');
            if (!stageSound('lens_slide', { volume: 0.2, rate: 0.9 })) cue('tick', { f: 900, v: 0.03 });   // brass leaves its place
          }
        });
        const end = (e) => {
          const g = view.grab;
          if (!g || g.id !== e.pointerId) return;
          const live = g.live;
          dropGrab();
          if (live && !atFocus()) releaseHorn();
          if (e.pointerType === 'mouse' && e.type === 'pointerup' && !atFocus()) { view.hover = onHorn(e.clientX, e.clientY, floorAt(e.clientX, e.clientY)); c.classList.toggle('is-grab', view.hover); }
        };
        c.addEventListener('pointerup', end);
        c.addEventListener('pointercancel', end);
        c.addEventListener('lostpointercapture', end);   // an overlay, the system or a lost window took the pointer: she has let go
        c.addEventListener('pointerleave', (e) => { if (!view.grab) { view.hover = false; c.classList.remove('is-grab'); } });
        c.addEventListener('wheel', (e) => { if (!W || (el.howto && el.howto.contains(e.target))) return; e.preventDefault(); W.cam.tDist = clamp(W.cam.tDist * Math.exp(e.deltaY * 0.001), 0.7, 1.15); }, { passive: false });
      }

      // ---- On the scene, by the horn: the chip that listens where the horn rests and, the first time, a ghost hand that slides it once ----
      let chip = null, ghost = null, wordLayer = null, bellNums = null;
      // The whisper made visible: while the horn is within reach of it, the raiders' words come off the far walls and drift to its
      // mouth, in order, with as many of their letters as reach the ear there (the same letters as in the panel): pale and
      // lost far off, gold and whole on the pin. With reduced motion they stay away; the panel writes the whisper anyway.
      const WORDS = WHISPER.split(' '), flying = [];
      let wordIdx = 0, wordAcc = 0;
      const bellAt3 = { v: null };
      function spawnWord(c) {
        const whole = c >= 1 - CLEAR / HEAR;   // inside the clear ring the radio says "every word": so do the words
        const g = garble(c).split(' '), k = wordIdx++ % WORDS.length;
        const th = Math.PI + Math.random() * Math.PI;   // off the north half of the wall (the south half is cut away, by the camera)
        const n = document.createElement('span');
        n.className = 'gallery3d-word' + (whole ? ' is-clear' : '');
        n.textContent = whole ? WORDS[k] : (g[k] || WORDS[k]);
        wordLayer.appendChild(n);
        flying.push({ n, t0: performance.now(), dur: 1700 + Math.random() * 600, p: [AW * Math.cos(th), BW * Math.sin(th)], y: 1.5 + Math.random() * 1.1, o: 0.45 + 0.55 * c, arc: 0.25 + Math.random() * 0.3 });
      }
      function wordsFx(now, dt, rm, c) {
        if (!wordLayer || !W || !W.hermes) return;
        const hall = !atFocus() && !(cine && cine.active) && (!el.howto || el.howto.hidden) && !(reward && reward.isOpen());
        if (hall && !rm && c > 0) {
          wordAcc += dt * (0.8 + 1.8 * c);
          if (wordAcc >= 1) { wordAcc = 0; if (flying.length < 7) spawnWord(c); }
        } else wordAcc = 0;
        if (!flying.length) return;
        const lip = lipAt();
        for (let i = flying.length - 1; i >= 0; i--) {
          const f = flying[i], u = (now - f.t0) / f.dur;
          if (u >= 1 || !hall || rm) { f.n.remove(); flying.splice(i, 1); continue; }
          const e = ease(u);
          const s = stagePoint(f.p[0] + (lip[0] - f.p[0]) * e, f.y + (lip[1] - f.y) * e + Math.sin(u * Math.PI) * f.arc, f.p[1] + (lip[2] - f.p[1]) * e);
          f.n.style.transform = 'translate(' + s[0].toFixed(1) + 'px,' + s[1].toFixed(1) + 'px) translate(-50%,-50%) scale(' + (1.05 - 0.4 * e).toFixed(2) + ')';
          f.n.style.opacity = (Math.min(1, u / 0.15) * Math.min(1, (1 - u) / 0.22) * f.o).toFixed(2);
        }
      }
      // over each bell of the frame beside Hermes, its number rises as it rings (hers, and the tune's as it crosses the hall)
      function bellNumFx(now, rm) {
        if (!bellNums || !W || !W.west) return;
        const show = atFocus() && !(cine && cine.active) && !(reward && reward.isOpen());
        if (!bellAt3.v) bellAt3.v = new W.T.Vector3();
        W.west.bells.forEach((b, i) => {
          const n = bellNums.children[i], a = (now - (b.numT || -1e9)) / 1000;
          if (!n) return;
          if (!show || a < 0 || a >= 1.1) { if (n.style.opacity !== '0') n.style.opacity = '0'; return; }
          b.bell.getWorldPosition(bellAt3.v);
          const s = stagePoint(bellAt3.v.x, bellAt3.v.y + 0.3, bellAt3.v.z), rise = rm ? 0 : 22 * Math.min(1, a / 0.5);
          n.style.transform = 'translate(' + s[0].toFixed(1) + 'px,' + (s[1] - rise).toFixed(1) + 'px) translate(-50%,-100%)';
          n.style.opacity = (Math.min(1, a / 0.1) * Math.min(1, (1.1 - a) / 0.35)).toFixed(2);
        });
      }
      function buildHud() {
        const hud = el.stage && el.stage.querySelector('.chasm3d-hud');
        if (!hud || chip) return;
        chip = document.createElement('button');
        chip.type = 'button'; chip.id = 'btn-gallery-horn-listen'; chip.className = 'gallery3d-listen'; chip.hidden = true;
        chip.textContent = '👂 Listen here';
        chip.addEventListener('click', () => { listenHere(); if (el.stage && !atFocus()) el.stage.focus({ preventScroll: true }); });
        hud.appendChild(chip);
        ghost = document.createElement('div');
        ghost.className = 'gallery3d-ghost'; ghost.hidden = true; ghost.setAttribute('aria-hidden', 'true');
        ghost.innerHTML = '<i></i><svg viewBox="0 0 48 58"><path d="M19 31V9a4 4 0 0 1 8 0v14l2.2-.5a3.6 3.6 0 0 1 4.4 2.4l.4 1.2 1.7-.3a3.4 3.4 0 0 1 3.9 2.6l.3 1.5h1a3.2 3.2 0 0 1 3.1 3.5l-.6 9.1C42.9 49.500 37.800 54 30.800 54h-3c-4.400 0-7.600-1.600-10.400-5.200L8.500 37.200a3.400 3.400 0 0 1 5.200-4.300L19 38z"/></svg><b>Slide the horn</b>';
        hud.appendChild(ghost);
        // the whisper made visible (wordsFx): its words drift off the walls toward the horn; and the number of each bell as it rings
        wordLayer = document.createElement('div');
        wordLayer.className = 'gallery3d-words'; wordLayer.setAttribute('aria-hidden', 'true');
        hud.appendChild(wordLayer);
        bellNums = document.createElement('div');
        bellNums.className = 'gallery3d-bellnums'; bellNums.setAttribute('aria-hidden', 'true');
        BELLS.forEach((hz, i) => { const n = document.createElement('b'); n.textContent = String(i + 1); bellNums.appendChild(n); });
        hud.appendChild(bellNums);
        // one line in the How to play, on the page about walking and listening
        const page = el.howto && el.howto.querySelector('.chasm3d-howto-page[data-page="2"]');
        if (page && !page.querySelector('.gallery3d-howto-horn')) {
          const line = document.createElement('p');
          line.className = 'gallery3d-howto-horn';
          line.innerHTML = 'Hermes carries a <strong>brass ear-horn</strong>. Press on it and slide it over the floor: the nearer it comes to the spot, the clearer the whisper, and the tighter and brighter the rings of light round it.';
          page.insertBefore(line, page.querySelector('p'));
        }
      }
      const GHOST_S = 3.2;   // seconds for the ghost hand to press, slide and let go
      function placeHud(now, dt, rm) {
        if (!chip || !W || !W.hermes) return;
        const h = W.hermes.position;
        const hall = !atFocus() && !(cine && cine.active) && (!el.howto || el.howto.hidden) && !(reward && reward.isOpen());
        const still = !view.grab && Math.hypot(wx(pos[0]) - h.x, wz(pos[1]) - h.z) < 0.02;
        view.restT = hall && still ? view.restT + dt : 0;
        // the chip: above the horn once it has rested a moment (under his feet when there is no room above)
        const chipOn = view.restT > 0.35 && (pos[0] !== START[0] || pos[1] !== START[1]);   // at the door there is nothing to listen for yet
        if (chipOn) {
          const top = stagePoint(h.x, 2.45, h.z), foot = stagePoint(h.x, 0, h.z), w = top[2].width;
          const x = clamp(top[0], 84, Math.max(84, w - 84));
          const above = top[1] - 12 >= 118;
          chip.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (above ? top[1] - 12 : foot[1] + 20).toFixed(1) + 'px) translate(-50%,' + (above ? '-100%' : '0') + ')';
        }
        if (chipOn !== view.chipOn) { view.chipOn = chipOn; chip.hidden = !chipOn; }
        // the ghost hand: until she has slid the horn herself, it shows the motion on the scene (three times at most in a visit);
        // with reduced motion it only rests on the horn, with its three words
        let ghostOn = false;
        if (hall && still && get(GESTURE_KEY) !== 'true' && view.ghostRuns < 3 && now - view.openT > 3400) {
          if (view.ghostT < 0) view.ghostT = 0; else view.ghostT += dt;
          const u = view.ghostT / GHOST_S;
          if (u >= 1) { view.ghostT = -1; view.ghostRuns += rm ? 3 : 1; }
          else {
            ghostOn = true;
            // from the horn toward the middle of the hall (or north, from the middle): a way to move it, never the way to the pin
            const e = earAt(), l = Math.hypot(e[0], e[1]), dir = l > 0.6 ? [-e[0] / l, -e[1] / l] : [0, 1], reach = Math.min(2.3, Math.max(1.2, l));
            const a = stagePoint(h.x, 1.0, h.z), b = stagePoint(h.x + wx(dir[0] * reach), 1.0, h.z + wz(dir[1] * reach));
            const k = rm ? 0 : ease(clamp((u - 0.22) / 0.5, 0, 1));
            const o = rm ? 0.95 : clamp(u / 0.1, 0, 1) * clamp((1 - u) / 0.14, 0, 1);
            const press = rm ? 1 : clamp((u - 0.1) / 0.08, 0, 1) * clamp((0.8 - u) / 0.06, 0, 1);
            ghost.style.transform = 'translate(' + (a[0] + (b[0] - a[0]) * k).toFixed(1) + 'px,' + (a[1] + (b[1] - a[1]) * k).toFixed(1) + 'px)';
            ghost.style.opacity = o.toFixed(2);
            ghost.style.setProperty('--press', press.toFixed(2));
          }
        } else if (view.ghostT >= 0) view.ghostT = -1;
        if (ghostOn !== view.ghostOn) { view.ghostOn = ghostOn; ghost.hidden = !ghostOn; }
      }

      // ---- The frame ----
      function rayPoint(th, u, dir, out, toAt) {
        // from one pin to the wall at angle th and on to the other pin; dir 1 runs east to west, -1 west to east
        // (toAt: while she searches, the second leg runs to a point near the horn instead, see the paths of the whisper)
        const from = dir > 0 ? EAST.focus : WEST.focus, to = toAt || (dir > 0 ? WEST.focus : EAST.focus);
        const px = AW * Math.cos(th), pz = BW * Math.sin(th);
        const l1 = Math.hypot(px - from[0], pz - from[1]), l2 = Math.hypot(to[0] - px, to[1] - pz), s = u * (l1 + l2);
        if (s < l1) { out[0] = from[0] + (px - from[0]) * s / l1; out[1] = from[1] + (pz - from[1]) * s / l1; }
        else { const k = (s - l1) / l2; out[0] = px + (to[0] - px) * k; out[1] = pz + (to[1] - pz) * k; }
        return out;
      }
      // The slices of the wall the camera stands behind are not drawn (from above the door, the near wall is cut away down to
      // its plinth), and their lamps with them; the others flicker
      const CUT = 0.3;
      function cutaway(t, rm) {
        const cp = W.camera.position;
        W.sectors.forEach((s) => { s.g.visible = (cp.x - s.p[0]) * s.n[0] + (cp.z - s.p[1]) * s.n[1] > CUT; });
        W.flames.forEach((f, i) => {
          const on = W.sectors[f.sec].g.visible, k = rm ? 0 : 0.012 * Math.sin(t * 9 + f.ph) + 0.008 * Math.sin(t * 23 + f.ph * 2);
          W.flamePos[i * 3] = f.x; W.flamePos[i * 3 + 1] = on ? SCONCE_LIFT + 0.1 + k : -99; W.flamePos[i * 3 + 2] = f.z;
          W.glowPos[i * 3] = f.x; W.glowPos[i * 3 + 1] = on ? SCONCE_LIFT + 0.1 : -99; W.glowPos[i * 3 + 2] = f.z;
        });
        W.flamePts.geometry.attributes.position.needsUpdate = true; W.glowPts.geometry.attributes.position.needsUpdate = true;
        W.flamePts.material.size = rm ? 0.16 : 0.15 + 0.02 * Math.sin(t * 11);
        // the moonlight slanting from the lunettes is for the eye at a man's height: from above the hall it would streak the floor
        if (W.shafts) { const k = Math.max(0, Math.min(1, (6.5 - cp.y) / 2)); W.shafts.meshes.forEach((m) => { m.material.opacity *= k; m.visible = k > 0.01; }); }
        W.lampLights.forEach((l, i) => { l.intensity = 0.85 * (rm ? 1 : 0.9 + 0.07 * Math.sin(t * 7.3 + i * 2) + 0.05 * Math.sin(t * 17 + i)); });
      }
      function drawFrame(now, dt) {
        if (!W) return;
        const t = now / 1000, rm = reduced(), focus = atFocus(), done = isDone();
        // Hermes walks to where she sends him, half a vara at a time on the plan
        if (W.hermes) {
          const h = W.hermes, g = view.grab && view.grab.live && !focus ? view.grab : null;
          if (g) {
            // her hand leads the horn: where it is now on the floor (asked again each frame, for the camera drifts), kept on the floor she may use
            const p = floorAt(g.cx, g.cy);
            if (p) g.aim = legal([p[0] + g.off[0], p[1] + g.off[1]]);
          }
          const tx = wx(g ? g.aim[0] : pos[0]), tz = wz(g ? g.aim[1] : pos[1]);
          const dx = tx - h.position.x, dz = tz - h.position.z, d = Math.hypot(dx, dz), x0 = h.position.x, z0 = h.position.z;
          if (d > 0.01 && !rm) {
            // carried at a walk when she points at the floor; after her hand, with the weight of a thing carried, when she slides it;
            // drawn into its half-vara when she lets it go
            const sp = g ? Math.min(HORN_MAX, 0.5 + d * 9) : view.settle ? Math.min(HORN_MAX, 0.45 + d * 5) : 1.9;
            const stepLen = Math.min(d, dt * sp);
            h.position.x += dx / d * stepLen; h.position.z += dz / d * stepLen;
            if (d > 0.06 || !g) h.rotation.y += shortTurn(h.rotation.y, faceYaw(dx, dz)) * Math.min(1, dt * 9);
          } else {
            h.position.x = tx; h.position.z = tz;
            if (view.settle && !g) { view.settle = false; detent(); }
            // standing still he turns his ear to the whisper, or faces the bells
            const want = focus ? faceYaw(WEST.frame[0] - h.position.x, WEST.frame[1] - h.position.z) : clarity() > 0 ? faceYaw(EAST.focus[0] - h.position.x, EAST.focus[1] - h.position.z) : 0;
            h.rotation.y += shortTurn(h.rotation.y, want) * Math.min(1, dt * 3);
          }
          h.position.y = 0.02 - (focus ? 0.03 * W.plateSink : 0);
          const lp = new W.T.Vector3(0.35, 1.2, -0.25).applyMatrix4(h.matrixWorld);
          W.hermesLight.position.copy(lp);
          // how fast the horn is going (varas a second), for the little run it makes when she lets go
          if (dt > 0) {
            const kv = Math.min(1, dt * 14);
            view.vel[0] += ((h.position.x - x0) / U / dt - view.vel[0]) * kv; view.vel[1] += (-(h.position.z - z0) / U / dt - view.vel[1]) * kv;
          }
          if (g) {
            // the half-vara he is in follows the horn (his steps, the words in the panel, the little plan)
            const cx = snap(h.position.x / U), cy = snap(-h.position.z / U);
            if (cx !== pos[0] || cy !== pos[1]) moveTo(cx, cy);
            g.slid += Math.hypot(h.position.x - x0, h.position.z - z0) / U;
            if (g.slid > 0.75 && get(GESTURE_KEY) !== 'true') set(GESTURE_KEY, 'true');
          }
          // the horn's ring on the floor (her hold on it), the gleam of its mouth, and the mote her hand leads it by
          const hall = !focus && !(cine && cine.active);
          W.horn.visible = !(cine && cine.active);
          const hp = W.hornPose, hk = hp.k < 0 || rm ? (focus ? 1 : 0) : hp.k + ((focus ? 1 : 0) - hp.k) * Math.min(1, dt * 3.5);
          if (hk !== hp.k) { hp.k = hk; const e = ease(hk); W.horn.position.lerpVectors(hp.up.p, hp.down.p, e); W.horn.quaternion.slerpQuaternions(hp.up.q, hp.down.q, e); }
          W.hornFlash = Math.max(0, W.hornFlash - dt * 2.6);
          const wantK = !hall ? 0 : g ? 0.85 : view.hover || view.grab ? 0.7 : 0.3 + (rm ? 0 : 0.07 * Math.sin(t * 2.1));
          W.handleK += (wantK - W.handleK) * Math.min(1, dt * 8);
          W.handle.material.opacity = Math.min(1, W.handleK + 0.5 * W.hornFlash);
          W.handle.position.set(h.position.x, 0.035, h.position.z);
          W.handle.scale.setScalar(1 + (rm ? 0 : 0.1 * W.hornFlash));
          W.hornGlow.material.opacity = hall ? 0.1 + 0.5 * W.handleK * W.handleK : 0;
          const lead = g ? Math.min(1, d * 2.5) : 0;
          W.aimDot.material.opacity += (0.75 * lead - W.aimDot.material.opacity) * Math.min(1, dt * 12);
          W.aimDot.position.set(tx, 0.08, tz);
        }
        if (W.aurelia) {
          steerAurelia(false, now);
          stepAurelia(dt);
          if (!W.aMove) {
            const e = sinceWin(now);
            const look = e > 6.5 && e < 14 ? WEST.niche : focus ? WEST.frame : W.hermes ? [W.hermes.position.x, W.hermes.position.z] : [0, 0];
            W.aurelia.rotation.y += shortTurn(W.aurelia.rotation.y, faceYaw(look[0] - W.aurelia.position.x, look[1] - W.aurelia.position.z)) * Math.min(1, dt * 3);
          }
          W.aurelia.position.y = 0.02;
          if (W.aurelia.userData.update) W.aurelia.userData.update(t);
          if (W.aurelia.userData.lampAt) { W.aurelia.userData.lampAt.getWorldPosition(W.lampLight.position); }
          W.lampLight.intensity = focus ? 0.8 : 0.45;   // shaded under her cloak while the raiders might see it
        }
        // the rings: how much of the whisper reaches him
        // (the sound-off path of the horn: wide, slack and faint at the edge of the whisper; drawn tight and bright on the pin.
        // They are drawn in toward the horn, as the whisper is gathered by it; with reduced motion they stand still)
        const c = focus ? 0 : liveClarity();
        const RING_IN = 0.58, ringR = 2.3 - 1.3 * c, ringO = Math.pow(c, 0.8);
        view.ring[0] = c > 0 ? ringR : 0; view.ring[1] = ringO;
        W.rings.forEach((r, i) => {
          const k = rm ? (i + 0.5) / 3 : ((t * (0.28 + 0.8 * c) + i / 3) % 1);
          const s = ringR - (ringR - RING_IN) * k;
          r.scale.set(s, s, s);
          if (W.hermes) r.position.set(W.hermes.position.x, 0.03, W.hermes.position.z);
          r.material.opacity = ringO * (rm ? 0.4 + 0.5 * k : Math.min(1, k * 5) * Math.min(1, (1 - k) * 7) * (0.3 + 0.7 * k));
          r.material.color.setRGB(0.61 + 0.33 * c, 0.78 + 0.18 * c, 0.9 + 0.1 * c);
        });
        // what she hears follows the horn at every instant
        if (!focus && W.hermes) {
          const ex = W.hermes.position.x / U;
          if (Math.abs(c - view.heardC) > 0.004 || (c > 0 && Math.abs(ex - view.heardX) > 0.01)) { view.heardC = c; view.heardX = ex; whisperSound(c); }
        }
        // the paths of the whisper: once he stands on the pin, every path off the wall runs to him; a burst of gold for each bell.
        // While she searches and the whisper reaches him, the paths come off the wall to the horn, scattered round it far off and
        // gathering on it as it nears the pin: warmer and colder made visible, never the place itself
        W.rayBurst = Math.max(0, W.rayBurst - dt * 0.55);
        const seek = !focus && !done && c > 0 && !!W.hermes && !(cine && cine.active);
        const base = focus && !done ? 0.28 : seek ? 0.35 + 0.55 * c : 0;
        const want = rm ? 0 : Math.min(1, base + W.rayBurst);
        W.rayK += (want - W.rayK) * Math.min(1, dt * 3);
        W.rayMat.opacity = W.rayK;
        // from the camera high over the hall the motes are drawn larger, or the paths would be lost on the floor
        W.rayMat.size += ((seek ? 0.17 : 0.07) - W.rayMat.size) * Math.min(1, dt * 3);
        W.rayGold = Math.max(0, W.rayGold - dt * 0.6);
        W.rayMat.color.setRGB(0.75 + 0.25 * W.rayGold, 0.88 - 0.02 * W.rayGold, 1 - 0.45 * W.rayGold);
        if (W.rayK > 0.01) {
          const o = [0, 0], at = [0, 0], spread = (1 - c) * 1.7;
          W.rays.forEach((r, i) => {
            r.u += dt * r.sp;
            if (r.u > 1) { r.u -= 1; r.th = Math.random() * Math.PI * 2; r.ja = Math.random() * Math.PI * 2; r.jr = Math.sqrt(Math.random()); }
            if (seek) {
              if (r.ja === undefined) { r.ja = Math.random() * Math.PI * 2; r.jr = Math.sqrt(Math.random()); }
              at[0] = W.hermes.position.x + Math.cos(r.ja) * r.jr * spread;
              at[1] = W.hermes.position.z + Math.sin(r.ja) * r.jr * spread;
              // only the last leg, off the wall and in to the horn, so that the eye reads them gathering on him
              const wx0 = AW * Math.cos(r.th), wz0 = BW * Math.sin(r.th), k = r.u * r.u;
              o[0] = wx0 + (at[0] - wx0) * k; o[1] = wz0 + (at[1] - wz0) * k;
              W.rayCol[i * 3] = W.rayCol[i * 3 + 1] = W.rayCol[i * 3 + 2] = 0.08 + 0.92 * k * k;
            } else {
              rayPoint(r.th, r.u, W.rayDir, o);
              W.rayCol[i * 3] = W.rayCol[i * 3 + 1] = W.rayCol[i * 3 + 2] = 1;
            }
            W.rayPos[i * 3] = o[0]; W.rayPos[i * 3 + 1] = r.y; W.rayPos[i * 3 + 2] = o[1];
          });
          W.rayGeo.attributes.position.needsUpdate = true; W.rayGeo.attributes.color.needsUpdate = true;
        }
        // the bells swing when they ring
        // (the west ones also travel when she hangs them elsewhere, and hum, a halo without a swing, as the far frame plays their note)
        [W.west, W.east].forEach((sh) => sh.bells.forEach((b) => {
          const a = (now - b.t) / 1000, hm = (now - (b.hum || -1e9)) / 1000;
          b.pivot.rotation.x = a >= 0 && a < 1.6 && !rm ? Math.sin(a * 14) * 0.32 * Math.exp(-a * 2.6) : 0;
          b.halo.material.opacity = Math.max(a >= 0 && a < 1.2 ? 0.8 * Math.exp(-a * 3) : 0, hm >= 0 && hm < 0.9 ? 0.65 * Math.exp(-hm * 3.2) : 0, b.up ? 0.3 + (rm ? 0 : 0.1 * Math.sin(t * 5)) : 0);
          if (b.to && b.at) {
            const k = rm ? 1 : 1 - Math.exp(-dt * 9);
            for (let q = 0; q < 4; q++) b.at[q] += (b.to[q] - b.at[q]) * k;
            b.pivot.position.set(b.at[0], b.at[1], b.at[2]); b.pivot.rotation.z = b.at[3];
          }
        }));
        // the latches of the niche: each iron bolt slides back off the frame as a round is answered, with a glint
        if (W.west.latches) {
          const n = act() === 3 ? latches() : 0;
          W.west.latches.forEach((L, i) => {
            const want = i < n ? 1 : 0;
            L.k += (want - L.k) * (rm ? 1 : Math.min(1, dt * 5));
            L.flash = Math.max(0, L.flash - dt * 1.2);
            L.bolt.position.x = 0.26 - 0.14 * L.k;
            L.bolt.material.emissive.setRGB(0.5 * L.flash, 0.35 * L.flash, 0.1 * L.flash);
          });
        }
        // the win: the plate sinks, the little door swings open on Fragment III, the Ashes slip away
        const e = sinceWin(now);
        W.plateSink += ((done ? 1 : 0) - W.plateSink) * Math.min(1, dt * 2);
        W.west.plate.position.y = 0.02 - 0.03 * W.plateSink;
        W.west.plate.visible = focus;
        const open = done ? (e >= 99 ? 1 : clamp((e - 1.2) / 1.6, 0, 1)) : 0;
        W.doorOpen = open;
        W.west.hinge.rotation.y = -ease(open) * 1.9;
        const shine = done ? clamp((e - 1.8) / 1.4, 0, 1) : 0;
        W.west.nicheGlow.material.opacity = 0.4 * shine * (rm ? 1 : 0.85 + 0.15 * Math.sin(t * 2.2));
        W.west.nicheLight.intensity = 1.1 * shine;
        if (W.west.shard) W.west.shard.rotation.y = rm ? 0 : Math.sin(t * 0.8) * 0.22 * shine;
        const gone = done ? (e >= 99 ? 1 : clamp((e - 5) / 3, 0, 1)) : 0;
        W.raiders.forEach((r, i) => {
          const g = r.g;
          g.visible = gone < 0.999;
          if (!g.visible) return;
          if (gone > 0) {
            // they turn toward the sound, and walk off into the dark beyond the east columns
            const out = [AW + 0.6, (i ? 1.6 : -1.6)];
            g.position.x = r.home[0] + (out[0] - r.home[0]) * gone; g.position.z = r.home[1] + (out[1] - r.home[1]) * gone;
            g.rotation.y += shortTurn(g.rotation.y, faceYaw(out[0] - r.home[0], out[1] - r.home[1])) * Math.min(1, dt * 4);
            g.traverse((o) => { if (o.isMesh) o.material.opacity = 1 - gone; });
          } else if (done && e >= EAST_SHOT[0] + 0.3) {
            // her answer reaches them across the hall: they straighten and turn their heads toward the west pin
            g.rotation.z += (0 - g.rotation.z) * Math.min(1, dt * 4);
            g.rotation.y += shortTurn(g.rotation.y, faceYaw(WEST.focus[0] - g.position.x, WEST.focus[1] - g.position.z)) * Math.min(1, dt * 2.5);
          } else if (!rm) {
            g.rotation.z = Math.sin(t * 0.9 + r.ph) * 0.025;   // bent over the embers, murmuring
          }
        });
        W.coals.material.opacity = (0.75 + (rm ? 0 : 0.2 * Math.sin(t * 7) * Math.sin(t * 3.1))) * (1 - 0.8 * gone);
        W.emberLight.intensity = (1.5 + (rm ? 0 : 0.35 * Math.sin(t * 6.3))) * (1 - 0.8 * gone);
        // a little dust in the lamplight
        if (W.dust && !rm) {
          W.dustAcc += dt * (W.lowPower ? 5 : 10);
          const n = Math.floor(W.dustAcc); W.dustAcc -= n;
          for (let i = 0; i < n; i++) {
            const x = (Math.random() - 0.5) * AW * 1.6, z = (Math.random() - 0.5) * BW * 1.6;
            W.dust.emit({ x, y: 0.4 + Math.random() * 2.6, z }, 1, { color: 0xd8d0e0, size: [0.01, 0.025], speed: [0, 0.03], up: [-0.01, 0.02], gravity: 0, drag: 0.2, life: [3, 6], alpha: 0.3, fadeIn: 0.6, spread: 0.05 });
          }
        }
        if (W.air) W.air.update(t, dt, rm);
        if (W.shafts) W.shafts.update(rm ? 0 : t);
        if (W.fx) W.fx.frame(dt, W.camera);
        if (W.dust) W.dust.update(dt, W.camera, W.renderer);
        placeCamera(dt, now, false);
        placeHud(now, dt, rm);
        wordsFx(now, dt, rm, c);
        bellNumFx(now, rm);
        cutaway(t, rm);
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
      function sceneFocus() {
        view.focusT = performance.now();
        react('wonder');
        if (W) { W.rayDir = 1; W.rayBurst = 1.4; W.rayGold = 0; }
        aureliaDoes('nod');
        subtitle('Hermes stops on a bronze plate that rings hollow. From every wall at once, the raiders\' words arrive at his ear.', 5, 'act');
      }
      function sceneBell(i, fromEast) {
        if (!W) return;
        const b = (fromEast ? W.east : W.west).bells[i];
        if (b) b.t = performance.now();
        // as the far frame plays, the bell of the same voice beside Hermes hums (it glows, and only that: no number); her own
        // bells in the echo show their hook's number rising over them
        if (W.west.bells[i]) { if (fromEast) W.west.bells[i].hum = performance.now(); else if (act() === 3) W.west.bells[i].numT = performance.now(); }
        W.rayDir = fromEast ? 1 : -1;
        W.rayBurst = Math.min(1.2, W.rayBurst + 0.55);
        W.rayGold = 1;
      }
      function sceneTune(r) {
        const n = ['three notes', 'four notes', 'five notes', 'six notes'][r] || 'its notes';
        if (!view.tuneSaid || view.tuneSaid[r] !== true) {
          view.tuneSaid = view.tuneSaid || {}; view.tuneSaid[r] = true;
          subtitle('Across the hall the bells by the raiders ring by themselves: ' + n + ', and the gallery carries every one of them to Hermes.', 4.6, 'act');
        }
      }
      // the frame climbs true: a run of gold along the walls, and the far frame shivers awake
      function sceneFrameTrue() {
        react('wonder');
        aureliaDoes('nod');
        if (W) { W.rayDir = -1; W.rayBurst = 1.4; W.rayGold = 1; }
        subtitle('The frame climbs true from the deepest bell to the highest. Far across the hall, the other frame shivers, and wakes.', 5, 'act');
        if (W && !reduced()) [0, 1, 2, 3, 4].forEach((b) => later(() => { if (W) W.east.bells[b].t = performance.now(); }, 1800 + b * 160));
      }
      // a latch of the niche drawn back
      function sceneLatch(r) {
        if (!W || !W.west.latches || !W.west.latches[r]) return;
        W.west.latches[r].flash = 1;
        react('wonder');
        if (r < 3) subtitle('A bolt of the niche slides back with a soft iron click. ' + (r === 0 ? 'Three more hold the little door.' : r === 1 ? 'Two more hold the little door.' : 'One more holds the little door.'), 4, 'act');
        if (W.fx && !reduced()) { const n = WEST.niche; W.fx.triumph({ x: n[0] + WEST.inward[0] * 0.25, y: NICHE_Y - 0.27 + r * 0.18, z: n[1] + WEST.inward[1] * 0.25 }, 0.25); }
      }
      function sceneMiss() {
        react('worry');
        aureliaDoes('shake');
      }
      function sceneWin() {
        view.winT = performance.now();
        react('wonder');
        if (W) { W.rayDir = -1; W.rayBurst = 1.6; W.rayGold = 1; if (W.fx) W.fx.shake.add(0.02); }
        subtitle('The last bell fades. Under Hermes\'s boots the bronze plate sinks a finger\'s width, and the little door in the wall swings open.', 4.8, 'act');
        setTimeout(() => {
          if (!W || modal.style.display === 'none') return;
          const n = WEST.niche;
          if (W.fx) W.fx.triumph({ x: n[0] + WEST.inward[0] * 0.3, y: NICHE_Y, z: n[1] + WEST.inward[1] * 0.3 }, 0.7);
        }, reduced() ? 0 : 2200);
        view.endTimers.forEach(clearTimeout);
        view.endTimers = [
          // her answer crosses the hall: a run of gold along the walls, and the far frame of bells rings it back, small, from the east
          setTimeout(() => {
            if (!W || modal.style.display === 'none' || reduced()) return;
            W.rayDir = -1; W.rayBurst = 1.6; W.rayGold = 1;
            const a = ensureAudio(), t0 = a ? a.ctx.currentTime + 0.35 : 0;
            MIRROR.forEach((b, k) => {
              if (a) bell(b, t0 + k * 0.34, 0.6, 0.35);
              view.endTimers.push(setTimeout(() => { const eb = W && W.east.bells[b]; if (eb) eb.t = performance.now(); }, 350 + k * 340));
            });
          }, EAST_SHOT[0] * 1000),
          setTimeout(() => { if (modal.style.display !== 'none') subtitle('Far across the hall, the two Ashes lift their heads toward the sound, and slip away into the dark.', 4.6, 'act'); }, reduced() ? 4800 : 5000),
          setTimeout(() => { if (modal.style.display !== 'none') { aureliaDoes('offer'); subtitle('Inside the little door, in Aurelia\'s old hand, three words. She traces them with her finger and says nothing.', 5.5, 'act'); } }, reduced() ? 9800 : 9800)
        ];
      }


      // ---- Open / close ----
      const pause = () => (window.EclipseStagePause ? window.EclipseStagePause.remaining(NODE) : 0);
      const sealFace = () => (window.EclipseSheetSeals ? window.EclipseSheetSeals.missing(NODE) : '');
      const stageBefore = () => (window.EclipseStagePause && window.EclipseStagePause.before ? window.EclipseStagePause.before(NODE) : null);
      function canOpen() {
        if (isDone()) return true;
        if (typeof window.isAdminTester === 'function' && window.isAdminTester()) return true;
        return get('order_camera_obscura_completed') === 'true' && !stageBefore() && !pause() && !sealFace();
      }
      // ---- How to play ----
      function showHowto(page) {
        if (!el.howto) return;
        howtoPage = page || 0;
        el.howto.hidden = false;
        el.howto.querySelectorAll('.chasm3d-howto-page').forEach((p) => { p.hidden = Number(p.getAttribute('data-page')) !== howtoPage; });
        const count = $('gallery3d-howto-count'); if (count) count.textContent = (howtoPage + 1) + ' of 4';
        const dots = $('gallery3d-howto-dots'); if (dots) dots.querySelectorAll('i').forEach((d, n) => d.classList.toggle('is-on', n === howtoPage));
        const next = $('btn-gallery-howto-next'); if (next) next.textContent = howtoPage === 3 ? 'Begin' : 'Next →';
      }
      const focusTarget = () => (isDone() ? el.done : atFocus() ? (el.bells && el.bells.children[0]) : el.plan);
      function hideHowto() {
        if (el.howto) el.howto.hidden = true;
        set(HOWTO_KEY, 'seen');
        const target = focusTarget();
        if (target && modal.style.display !== 'none') target.focus({ preventScroll: true });
      }
      if (el.help) el.help.addEventListener('click', () => showHowto(0));
      const hb = $('btn-gallery-howto-back'), hn = $('btn-gallery-howto-next'), hs = $('btn-gallery-howto-skip');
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
        e.preventDefault();
      }
      function openGalleryModal() {
        if (!canOpen()) {
          const toast = typeof window.showDesertToast === 'function' ? window.showDesertToast : null;
          if (!toast) return;
          const wait = window.EclipseStagePause ? window.EclipseStagePause.opensIn(NODE) : '';
          if (get('order_camera_obscura_completed') !== 'true') toast('✦ THE DOOR IS SHUT ✦ The Whispering Gallery opens after the Camera Obscura (Station 21).');
          else if (wait) toast('The candles of Tower III are still burning down. The Whispering Gallery opens in ' + wait + '.');
          else toast('The door of the Whispering Gallery opens with the seal printed on ' + (window.EclipseSheetSeals && window.EclipseSheetSeals.page ? window.EclipseSheetSeals.page(NODE) : 'the page “The Whispering Gallery”') + ': scan it with your camera.');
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
        if (!W && el.stage3d) W = buildWorld();
        if (W) { bindPointer(); buildHud(); }
        dropGrab();
        Object.assign(view, { settle: false, heardC: -1, restT: 0, openT: performance.now(), ghostT: -1, ghostRuns: 0 });
        heardLevel = 0; ashSaid = false;
        pebbleAskedVisit = false;
        misses = []; paintMisses();
        view.vel[0] = view.vel[1] = 0;
        if (W && !cine && el.stage && P.cinema) {
          cine = P.cinema(el.stage, {
            reduced,
            onShot: (i, sh) => { if (sh.line) subtitle(sh.line, sh.dur - 0.4); if (i === 0) cue('whoosh', { dur: 1.8 }); }
          });
        }
        if (el.stage) el.stage.classList.toggle('is-flat', !W);
        if (W && 'ResizeObserver' in window && !el.stage.__galleryFit) { el.stage.__galleryFit = true; new ResizeObserver(fit).observe(el.stage); }
        fit();
        view.snapNext = true; view.phase = ''; view.focusT = 0; view.winT = 0;
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        if (W) { W.cam.p = null; W.cam.dist = W.cam.tDist = 1; W.aSpot = null; W.aMove = null; W.rayBurst = 0; }
        if (el.fade) el.fade.classList.remove('is-on');
        if (el.speaker && window.EclipseMirrorSpeaker) window.EclipseMirrorSpeaker.render(NODE, el.speaker);
        stopPlaying();
        entered = []; playEnd = 0; saidThisVisit = {}; view.tuneSaid = {};
        paintEntered();
        pos = atFocus() ? listenAt.slice() : START.slice();
        paintHermes();
        if (isDone()) { applyVictory(); say("We sleep tonight by the west pin, Silvia, wrapped in our coats on the cold floor. Every now and then Aurelia whispers something toward the east end, and it comes back to us, small and clear. She will not tell me what she says."); }
        else if (act() === 2) {
          say("I am still standing on the west pin, Silvia, and the frame beside me is still in a muddle: bells on the wrong hooks, one in the dust. Hang them again from the deepest voice to the highest, and the niche may speak.");
          actT = setTimeout(startFrame, reduced() ? 600 : 2600);
        }
        else if (atFocus()) {
          say("I am still on the west pin, Silvia, and the frame hangs true. " + (latches() ? (latches() === 1 ? 'One latch of the niche is drawn' : latches() + ' latches of the niche are drawn') + ', and the far frame is waiting to play again.' : 'The far frame is waiting to play to us.') + ' Answer it from the last chime to the first.');
          roundT = setTimeout(playRound, reduced() ? 900 : 2200);
        }
        else say("Silvia, the second stair ended in a hall with no corners at all: a long oval of columns, cold as a church. Somewhere in the dark at the far end two of the Ashes are whispering, and I cannot hear a word. Aurelia says the Order laid this gallery out with two pins and a string, and that a whisper at one pin is heard at the other. Open the page “The Whispering Gallery”, please. Tell me where to stand.");
        render();
        syncWorld();
        setTimeout(mood, 700);   // the bed starts on its next poll (600 ms) and resets the intensity to 0.5
        const finishOpen = () => {
          if (get(HOWTO_KEY) !== 'seen' && !isDone()) { showHowto(0); return; }
          const target = focusTarget();
          if (target) setTimeout(() => { if (modal.style.display !== 'none') target.focus({ preventScroll: true }); }, 60);
        };
        lastT = 0;
        cancelAnimationFrame(raf);
        if (W) raf = requestAnimationFrame(frame);
        if (W && cine && !reduced() && !isDone() && !atFocus() && get(CINE_INTRO) !== 'seen') {
          set(CINE_INTRO, 'seen');
          cine.start(openingShots(), finishOpen);
        } else finishOpen();
      }
      function closeGalleryModal() {
        if (modal.style.display === 'none') return;
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        if (cine && cine.active) cine.skip();
        hush();
        dropGrab();
        stopPlaying();
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        clearTimeout(rewardTimer);
        clearTimeout(pebbleAskT); clearTimeout(pebbleT);
        if (pebbleAsking && RU() && RU().isOpen()) RU().close();
        rwTimers.forEach(clearTimeout); rwTimers = [];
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
      // Path III on the Quest Map, with Fragment III flashing into its place
      function showMirror() {
        if (document.documentElement.dataset.mapPath !== 'stage' && typeof window.switchMapPath === 'function') window.switchMapPath('stage', true);
        else if (window.StageMirror && typeof window.StageMirror.refresh === 'function') window.StageMirror.refresh();
        const wrap = document.getElementById('stage-map-canvas-wrap');
        if (wrap && wrap.offsetParent) setTimeout(() => wrap.scrollIntoView({ behavior: 'smooth', block: 'center' }), 260);
      }
      window.openWhisperingGalleryModal = openGalleryModal;
      window.closeWhisperingGalleryModal = closeGalleryModal;
      window.STAGE_OPENERS = window.STAGE_OPENERS || {};
      window.STAGE_OPENERS[NODE] = openGalleryModal;
      if (el.close) el.close.addEventListener('click', closeGalleryModal);
      if (el.done) el.done.addEventListener('click', showReward);
      modal.addEventListener('click', (e) => { if (e.target === modal) closeGalleryModal(); });
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || modal.style.display === 'none') return;
        if (cine && cine.active) { e.stopImmediatePropagation(); e.preventDefault(); cine.skip(); return; }
        if (el.howto && !el.howto.hidden) { e.stopImmediatePropagation(); hideHowto(); return; }
        if (reward && reward.isOpen()) { if (reward.escape()) e.stopImmediatePropagation(); return; }
        closeGalleryModal();
      }, true);


      // ---- The card of the room on the Quest Map ----
      window.STAGE_CARDS = window.STAGE_CARDS || {};
      window.STAGE_CARDS[NODE] = () => {
        const thumb = './assets/thumbnails/whispering_gallery_preview.webp';
        if (isDone()) {
          return {
            badge: 'STATION 22 // FRAGMENT III',
            status: 'THE NICHE IS OPEN ✓',
            statusClass: 'status-done-badge',
            phase: 'done',
            title: 'The Whispering Gallery',
            thumb,
            lore: 'Silvia tracked the voices curving through the gallery and answered the bronze niche, unlocking the third shard of the mirror.',
            rewardsTitle: 'REWARDS EARNED',
            rewards: [
              { icon: '🪞', label: 'Fragment III', desc: 'Third piece of the mirror' },
              { icon: '🔔', label: 'Aurelia’s Whisper', desc: 'Carved inside the bronze niche' }
            ],
            btnText: 'Revisit the gallery ➔',
            action: openGalleryModal,
            hideReturnBtn: true
          };
        }
        return {
          badge: 'STATION 22 // STAGE PATH',
          status: 'THE GALLERY IS OPEN ✦',
          statusClass: 'status-live-badge',
          phase: 'open',
          title: 'The Whispering Gallery',
          thumb,
          lore: 'Beneath the curved marble arches of the rotunda, quiet echoes drift from the shadows across the hall. Enter softly and listen to what the stone carries.',
          rewards: [],
          btnText: '✦ ENTER THE GALLERY ➔',
          action: openGalleryModal,
          hideReturnBtn: true
        };
      };

      // For the smoke tests: where Hermes stands, a way to move him and to ring without the mouse, and the tune
      window.__gallery = {
        pos: () => pos.slice(), moveTo, listen: listenHere, strike, playing: () => playing, entered: () => entered.slice(),
        clarity, atFocus, tune: TUNE.slice(), mirror: MIRROR.slice(), listenAt: listenAt.slice(), raidersAt: raidersAt.slice(),
        // the acts (7-12): the frame (Act II) and the echo (Act III)
        act, frame: () => frameOf(), lifted: () => lifted, tap: tapSlot, ringFrame, allHung: () => allHung(frameOf()),
        setFrame: (f) => { set(KEYS.frame, JSON.stringify(f)); lifted = -1; render(); },
        solveFrame: () => { if (act() !== 2) return act(); stopPlaying(); set(KEYS.frame, JSON.stringify(ORDERED)); enterEcho(); return act(); },
        latches, round: () => latches(), rounds: ROUNDS.map((r) => r.slice()), answerOf: (r) => mirrorOf(r), playRound, hearAgain,
        waiting, skipWait: () => { playEnd = 0; clearTimeout(waitT); if (el.again) el.again.classList.remove('is-waiting'); render(); },
        solveRound: () => { if (act() !== 3 || isDone()) return false; stopPlaying(); mirrorOf(latches()).forEach((b) => strike(b)); return true; },
        // where the body of the bell in a place of the west frame is (metres), for a natural click on it
        slotPoint: (sl) => {
          if (!W) return null;
          const f = act() === 2 ? frameOf() : ORDERED, j = f[sl];
          const p = new W.T.Vector3();
          if (j < 0) { W.west.hits[sl].getWorldPosition(p); return [p.x, p.y, p.z]; }
          W.west.bells[j].bell.getWorldPosition(p);
          return [p.x, p.y - (sl === FLOOR ? 0 : 0.14), p.z];
        },
        gfx: () => W,
        camShots: () => ({ open: openingShots(), close: [], phases: { hall: shotFor('hall'), east: shotFor('east'), niche: shotFor('niche'), bells: shotFor('bells') } }),
        cine: () => !!(cine && cine.active), skipCine: () => { if (cine) cine.skip(); },
        showReward: () => showReward(), rewardOpen: () => !!(reward && reward.isOpen()),
        world: () => {
          if (!W) return { gl: false };
          const r2 = (v) => +v.toFixed(2);
          return {
            gl: true, phase: view.phase, post: !!(W.fx && W.fx.post),
            hermes: W.hermes ? [r2(W.hermes.position.x), r2(W.hermes.position.z)] : null,
            aurelia: W.aurelia ? [r2(W.aurelia.position.x), r2(W.aurelia.position.z)] : null,
            rays: r2(W.rayK), misses: misses.length, latches: W.west.latches ? W.west.latches.map((L) => +L.k.toFixed(2)) : [], bells: bellBufs ? 'recorded' : 'synth', plate: W.west.plate.visible, door: r2(W.doorOpen),
            raiders: W.raiders.filter((r) => r.g.visible).length, ghost: false,
            // the listening horn: where it is (varas), the size (metres) and light of its rings, her hold on it, the chip and the ghost hand
            horn: earAt().map(r2), ring: view.ring.map(r2), held: !!(view.grab && view.grab.live), chip: view.chipOn, hand: view.ghostOn
          };
        },
        // the listening horn, for the smoke: where its ring lies on the screen, what it hears there, and whether she has slid it herself
        hornAt: () => { if (!W || !W.hermes) return null; const p = stagePoint(W.hermes.position.x, 0, W.hermes.position.z); return [Math.round(p[2].left + p[0]), Math.round(p[2].top + p[1])]; },
        liveClarity, gestureSeen: () => get(GESTURE_KEY) === 'true',
        // where a 3D point of the hall lies on the screen (for the smoke to click the floor and the bells)
        screenOf: (x, y, z) => {
          if (!W) return null;
          W.camera.updateMatrixWorld();
          const v = new W.T.Vector3(x, y, z).project(W.camera), r = el.stage.getBoundingClientRect();
          return [Math.round(r.left + (v.x + 1) / 2 * r.width), Math.round(r.top + (1 - v.y) / 2 * r.height)];
        },
        bellAt: (i) => { if (!W) return null; const p = new W.T.Vector3(); W.west.bells[i].bell.getWorldPosition(p); return [p.x, p.y - 0.12, p.z]; },
        frames: (n) => { for (let i = 0; i < (n || 1); i++) drawFrame(performance.now() + i * 33, 1 / 30); },
        settle: () => { view.focusT = 0; view.winT = 0; view.snapNext = true; syncWorld(); if (W) { W.cam.p = null; W.aMove = null; } }
      };
    })();
