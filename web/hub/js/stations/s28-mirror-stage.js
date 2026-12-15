    // =========================================================================
    // STATION 28 · THE STAGE OF THE MIRROR SPEAKER (Tower III, Stage Path · node 48)
    // The last room of the Stage Path. On a stage of old boards, in a great gilt frame, stands the mirror of Tower III,
    // broken into nine. The printed page “The Stage of the Mirror Speaker” (26A) says eight fragments already rest in the
    // frame: here they rest on its velvet ledge, and Silvia lays each one back in its gap in the order the rooms gave them
    // (Gap I, top right, round the glass), guided by the small drawing each piece holds. A wrong piece slides back, with no
    // penalty; the Mirror Speaker's hints climb after three misses. Then the Speaker's reflection, in a mirror at the side of
    // the stage, lays the ninth piece on the velvet, and Silvia lays it last. The whole glass shows a house in the snow at
    // night, and far behind it a small light climbing a mountain road. The page asks her to count the five arches of its
    // loggia: on the fifth, the glass speaks the name of the house, first mirror-written, then plain. A last intercepted
    // message follows, with no word from Hermes. No typing, no marks on paper, no glyph. Geometry: web/assets/js/stage-mirror-data.js.
    // The name is kept reflected in this source and turned round only at run time (as web/assets/js/stage-mirror.js does).
    // The gesture of this room (GAME_MASTER_GUIDE A-61): she sets the mirror BY HAND. A piece is picked up from the velvet with the
    // mouse or a finger, it follows the hand with weight (it lifts, leans and catches the light), turns to fit over an open gap,
    // and sets with a thud when she lets it go over the gap that glows. The side panel falls away while she does it; the pieces
    // in the panel and the keyboard on the stage (arrows, Enter) still lay every piece. The pieces are the photograph of the
    // Living Mirror (StageMirror.photo): each shard its own glimpse, and one whole picture when the ninth is set.
    // Longer and harder (Proposal A, approved 7-12-2026; scratch/verifications/longer_games/s28/DESIGN.md), still a ceremony:
    //   I   the glowing gap no longer names its room: it shows that room's picture, and she lays the piece from memory;
    //   II  «only hands that honour symmetry» (web only): the Mirror Speaker lights roses of the frame one by one, and Silvia answers
    //       as her mirror (same height, the other side), in three rounds of 3, 5 and 7; each round fills a third of the ninth piece;
    //   III the five arches as before, the name, then the Meridian Dial set by hand to the True Bearing printed on 26A (354°).
    // =========================================================================
    (function initMirrorStage() {
      const modal = document.getElementById('modal-mirror-stage');
      const D = window.STAGE_MIRROR;
      if (!modal || !D) return;
      const sfx = window.sfx || null;
      const $ = (id) => document.getElementById(id);
      const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
      const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
      const cue = (kind, o) => { const a = window.EclipseAmbience; return !!(a && a.sfx && a.sfx(kind, o)); };
      const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      // a recorded effect of the Stage Path (hub/js/stage-frame.js); false while it is not loaded, so the room's synth cue plays instead
      const snd = (name, o) => { try { const f = window.StageFrame; return !!(f && typeof f.sound === 'function' && f.sound(name, o)); } catch (e) { return false; } };
      // where the photograph of the Living Mirror lies for fragment i (null until it has loaded: then the room keeps its drawings)
      const photoAt = (i, whole) => { try { const m = window.StageMirror; return (m && typeof m.photo === 'function' && m.photo(i, whole)) || null; } catch (e) { return null; } };
      const NODE = 48;
      const KEYS = {
        done: 'order_mirror_stage_completed',
        set: 'order_mirror_stage_set',          // how many pieces are in the frame (0 to 9), always I, II, III… in order
        arches: 'order_mirror_stage_arches',    // the arches of the loggia counted so far (JSON list of 0..4)
        misses: 'order_mirror_stage_misses',    // pieces that slid back
        start: 'order_mirror_stage_started',    // when she first stood on the stage
        seal: 'order_mirror_stage_wax_seal',    // the Order's seal shown to the side mirror: 'used'; or 'asked' / 'declined' after a "Not now"
        sealGap: 'order_mirror_stage_wax_seal_gap',   // the gap whose piece the Mirror Speaker warmed when she saw the seal (0..7)
        sym: 'order_mirror_stage_sym',          // Act II: the rounds of the Mirror Speaker answered ('0' to '3'); a third of the ninth each
        symMisses: 'order_mirror_stage_sym_misses',   // roses touched out of symmetry
        dial: 'order_mirror_stage_dial',        // Act III: where the needle of the Meridian Dial lies (degrees), so a reload finds it there
        dialMisses: 'order_mirror_stage_dial_misses'  // times the needle was left to rest off the true bearing
      };
      const TRUE_BEARING = 354;   // printed on 26A: «True Bearing: 354° North through the Alpine Pass»
      const DIAL_FROM = 41;       // the page draws the needle of its Meridian Dial pointing north-east: the loose needle starts there
      const HOWTO_KEY = 'order_mirror_stage_howto', CINE_INTRO = 'order_mirror_stage_cine_intro';
      const GESTURE_KEY = 'order_mirror_stage_gesture_seen';   // she has carried a piece to the glass by hand: the ghost hand rests
      // the name the glass speaks, kept reflected (read from its end to its start, it is the name of the house)
      const REFLECTED = 'ANNEIV · REPOSTAATS RENEIW';
      const spoken = () => (window.StageMirror && typeof window.StageMirror.reflectedName === 'function' && window.StageMirror.reflectedName()) || REFLECTED.split('').reverse().join('');

      // The nine pieces, in the order the rooms gave them; the drawing each holds
      const PIECES = [
        { n: 'I', room: 'The Gate of a Thousand Masks', station: 20, drawing: 'a moon that is not in the sky', short: 'A moon' },
        { n: 'II', room: 'The Camera Obscura', station: 21, drawing: 'a small window with a candle', short: 'A candle window' },
        { n: 'III', room: 'The Whispering Gallery', station: 22, drawing: 'an arch and the edge of a balcony', short: 'An arch, a balcony' },
        { n: 'IV', room: 'The Automaton Orchestra', station: 23, drawing: 'a winged horse in bronze', short: 'A winged horse' },
        { n: 'V', room: 'The Fly Tower', station: 24, drawing: 'a stair of white stone under a lamp', short: 'A white stair' },
        { n: 'VI', room: 'The Shadow Theatre', station: 25, drawing: 'a fountain with snow on its rim', short: 'A fountain in snow' },
        { n: 'VII', room: 'The Hall of Mirrors', station: 26, drawing: 'a green copper roof under snow', short: 'A green roof' },
        { n: 'VIII', room: 'The Kaleidoscope Lantern', station: 27, drawing: 'a lamp-post with two globes, in falling snow', short: 'A lamp-post' },
        { n: 'IX', room: 'The Stage of the Mirror Speaker', station: 28, drawing: 'a great door under the middle arch, open, with light inside', short: 'An open door' }
      ];
      // Act I, from memory: the glowing gap shows its room as the Quest Map painted it (the room's own name only with the last hint)
      const ROOM_PIC = [
        ['masks_gate', 'a dancer behind a red curtain, masks on the walls'],
        ['camera_obscura', 'a beam of light on a painted town'],
        ['whispering_gallery', 'a dancer at a curved balcony of arches'],
        ['automaton_orchestra', 'three wooden players on a small stage'],
        ['fly_tower', 'ropes and beams of light over a stage'],
        ['shadow_theatre', 'a dancer’s shadow on a lit screen'],
        ['hall_of_mirrors', 'a corridor of tall gilt mirrors'],
        ['kaleidoscope_lantern', 'a coloured lantern over a gallery']
      ].map(([f, alt]) => ({ src: './assets/thumbnails/' + f + '_preview.webp', alt }));
      const TRAY = [5, 2, 7, 0, 3, 6, 1, 4];   // where the eight lie on the velvet: never in the order they go back
      // The liturgy printed on the page, one line for each piece laid
      const LITURGY = [
        'You did not seek an echo, Silvia; you sought an awakening.',
        'The nine shards were scattered through the gloom',
        'so that only hands that honour symmetry',
        'could heal what fire tried to sever.',
        'Now look deep into the glass:',
        'across five hundred leagues of mountain and river,',
        'the grand hall of the imperial capital awaits,',
        'where the stone dances and the strings are tuned to your arrival.',
        'Walk into the snow with an untroubled heart. The mirror never forgets what it has once reflected.'
      ];
      const INTERCEPT = '…kssh… the glass has spoken, and the key has heard it… kssh… we go up now, before the snow shuts the pass… kssh… leave a lamp at every turn of the road. She will follow, and she must not climb in the dark.';
      // The arches of the house in the glass (data units): the loggia above, the doors below
      const LOGGIA = [[173, 211], [227, 265], [281, 319], [335, 373], [389, 427]].map(([a, b]) => ({ x0: a, x1: b, top: 467, bottom: 568 }));
      const DOORS = [[171, 213], [225, 267], [279, 321], [333, 375], [387, 429]].map(([a, b]) => ({ x0: a, x1: b, top: 591, bottom: 700 }));
      let ARCHES = LOGGIA.concat(DOORS);   // 0..4 the loggia, 5..9 the doors (of the drawn house; the photograph has its own, below)
      const ORD = ['first', 'second', 'third', 'fourth', 'fifth'];
      const ORD_ROOM = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
      // the road on the far mountain, and the light that climbs it
      const ROAD_DRAWN = [[118, 404], [150, 381], [124, 357], [155, 331], [129, 306], [158, 281], [149, 252]];
      let ROAD = ROAD_DRAWN;
      // the same things in the photograph of the house (mirror units: the picture lies at x 52.5, y 90, two of its pixels to a unit)
      const PHOTO_LOGGIA = [[162.5, 206.5], [220, 265], [277.5, 322.5], [335, 380], [392.5, 437.5]].map(([a, b]) => ({ x0: a, x1: b, top: 406, bottom: 501 }));
      const PHOTO_DOORS = [[163.5, 205], [221, 262.5], [278.5, 322.5], [336.5, 377.5], [394, 436.5]].map(([a, b]) => ({ x0: a, x1: b, top: 542.5, bottom: 619 }));
      const PHOTO_ROAD = [[95, 342], [114, 327], [96, 312], [115, 297], [100, 283], [113, 271], [107, 259]];
      // the far mountain behind the house in the photograph (the picture has only sky there): its ridge, and its snow
      const PHOTO_RIDGE = [[52, 384], [66, 338], [80, 312], [92, 282], [104, 256], [110, 244], [118, 258], [128, 280], [140, 296], [150, 284], [164, 306], [186, 330], [226, 356], [300, 384], [300, 430], [52, 430]];
      const PHOTO_SNOW = [[[97, 271], [104, 256], [110, 244], [118, 258], [124, 271], [117, 266], [112, 276], [107, 265], [102, 274]], [[143, 292], [150, 284], [158, 297], [152, 294], [148, 300]]];

      // the relics, with their cards for as long as the satchel does not know them yet
      const RELIC_FALLBACK = {
        mirror_fragment_9: { id: 'mirror_fragment_9', name: 'Fragment IX of the Mirror · The Stage of the Mirror Speaker', category: 'Mirror Fragment', image: 'assets/items/item_mirror_fragment_9.png', origin: 'Tower III · The Stage', lore: 'The last piece of the mirror of Tower III, laid on the velvet by a woman in grey who was only ever in the glass. In it, a great door under the middle arch, open, with light inside.' },
        meridian_dial: { id: 'meridian_dial', name: 'The Meridian Dial', category: 'Instrument of the Order', image: 'assets/items/item_meridian_dial.png', origin: 'Tower III · the crest of the great frame', lore: 'The brass sun on the crest of the great frame came loose in Aurelia’s hand. On its back, a little dial with one needle, set at 354°. It remembers a bearing, and waits to be held up somewhere it matters.' }
      };
      const relicItem = (id) => (typeof window.getRelicCard === 'function' && window.getRelicCard(id) ? { id } : RELIC_FALLBACK[id]);

      const el = {
        close: $('btn-close-mstage'), speaker: $('mstage-speaker'), dispatch: $('mstage-dispatch-text'),
        next: $('mstage-next'), pieces: $('mstage-pieces'), trayFeedback: $('mstage-tray-feedback'), trayStep: $('mstage-tray-step'),
        ninthStep: $('mstage-ninth-step'), ninthLead: $('mstage-ninth-lead'), ninth: $('btn-mstage-ninth'), ninthFeedback: $('mstage-ninth-feedback'),
        archStep: $('mstage-arches-step'), facade: $('mstage-facade'), count: $('mstage-count'), archFeedback: $('mstage-arches-feedback'),
        liturgy: $('mstage-liturgy-lines'), hint: $('mstage-hint'), victory: $('mstage-victory'), victoryText: $('mstage-victory-text'),
        name: $('mstage-name'), done: $('btn-mstage-reward'), help: $('btn-mstage-howto'),
        stage: $('mstage3d-stage'), canvas: $('mstage3d-canvas'), subtitle: $('mstage3d-subtitle'), fade: $('mstage3d-fade'),
        status: $('mstage3d-status'), howto: $('mstage3d-howto'), intercept: $('mstage-intercept'), interceptText: $('mstage-intercept-text'),
        roses: $('mstage-roses'), fill: $('mstage-ninth-fill'), again: $('btn-mstage-sym-again'), againScene: $('btn-mstage-sym-again-scene'), symFeedback: $('mstage-sym-feedback'),
        dialStep: $('mstage-dial-step'), dialFeedback: $('mstage-dial-feedback'), dial: $('mstage-dial'), dialFace: $('mstage-dial-face'),
        dialLeft: $('btn-mstage-dial-left'), dialRight: $('btn-mstage-dial-right'), dialSay: $('mstage-dial-say')
      };

      const isDone = () => get(KEYS.done) === 'true';
      const setCount = () => (isDone() ? 9 : Math.max(0, Math.min(9, parseInt(get(KEYS.set) || '0', 10) || 0)));
      const counted = () => { if (isDone()) return [0, 1, 2, 3, 4]; try { const a = JSON.parse(get(KEYS.arches) || '[]'); return Array.isArray(a) ? a.filter((v) => v >= 0 && v < 5) : []; } catch (e) { return []; } };
      const num = (k) => parseInt(get(k) || '0', 10) || 0;
      // the rounds of symmetry answered (Act II); all three once the ninth is in (old saves too)
      const symCount = () => (isDone() || setCount() >= 9 ? 3 : Math.max(0, Math.min(3, num(KEYS.sym))));
      const named = () => isDone() || (setCount() >= 9 && counted().length >= 5);   // the glass has spoken the name
      // 1 the eight pieces · 2 the symmetry and the ninth · 3 the arches · 4 the Meridian Dial · 5 won
      const part = () => (isDone() ? 5 : setCount() >= 9 ? (counted().length >= 5 ? 4 : 3) : setCount() === 8 ? 2 : 1);

      // ---- Hints (hub/js/hint-ladder.js): one ladder for each part (11-12, clear game: short, 1 nudge · 2 method · 3 near-answer) ----
      // (15-12, clear instructions) every ladder ends in a step that makes the next move certain, and none sends her out of the room
      const FRAME_HINT_TEXTS = [
          'The gaps go in the order you played the rooms. Lay the piece you won in the room the gap shows.',
          'From now on, the room’s name is written under its picture.',
          'From now on, the piece that room gave you glows on the velvet.'
        ], SYM_HINT_TEXTS = [
          'Each rose has a twin across the frame, at the same height. Touch the twins, in her order.',
          'She lights a rose on the left? Yours is on the right, at the same height. And the other way round.',
          'From now on, on your turn, the next rose to touch glows gold.'
        ], DIAL_HINT_TEXTS = [
          'Your page “The Stage of the Mirror Speaker” prints a True Bearing beside its little dial.',
          'The True Bearing is a little short of a whole turn, just left of N. The number under the dial shows the needle.',
          'Turn the needle until the number reads 354°, three small marks left of N. Then let go.'
        ], ARCH_HINT_TEXTS = [
          'Your page says: count the five arches of its loggia. The loggia is the open gallery high on the front.',
          'The loggia is the upper row of five arches, above the doors. Touch each once.',
          'From now on, the arches still to count are outlined in gold. Touch each one.'
        ];
      const frameHints = window.EclipseHints ? window.EclipseHints.define({
        id: 's28-frame', station: 'Station 28', title: 'the pieces of the mirror', group: 'stage',
        anchor: el.trayFeedback, solved: () => setCount() >= 8, active: () => setCount() < 8,
        texts: FRAME_HINT_TEXTS,
        onLevel: () => render()
      }) : null;
      const symHints = window.EclipseHints ? window.EclipseHints.define({
        id: 's28-symmetry', station: 'Station 28', title: 'the hands of the Mirror Speaker', group: 'stage',
        anchor: el.symFeedback, solved: () => symCount() >= 3, active: () => setCount() === 8 && symCount() < 3,
        texts: SYM_HINT_TEXTS,
        onLevel: () => render()
      }) : null;
      const dialHints = window.EclipseHints ? window.EclipseHints.define({
        id: 's28-dial', station: 'Station 28', title: 'the needle of the Meridian Dial', group: 'stage',
        anchor: el.dialFeedback, solved: isDone, active: () => part() === 4,
        texts: DIAL_HINT_TEXTS,
        onLevel: () => render()
      }) : null;
      const archHints = window.EclipseHints ? window.EclipseHints.define({
        id: 's28-arches', station: 'Station 28', title: 'the arches of the loggia', group: 'stage',
        anchor: el.archFeedback, solved: named, active: () => part() === 3,
        texts: ARCH_HINT_TEXTS,
        onLevel: () => render()
      }) : null;
      const hints = { fail: (h) => { if (h) h.fail(); }, refresh: () => { [frameHints, symHints, archHints, dialHints].forEach((h) => { if (h) h.refresh(); }); } };
      // Act I: Gap I teaches the rule on her own first piece (its room named, its piece glowing); after that the ladder brings them back
      const nameHint = () => !isDone() && (setCount() === 0 || (!!frameHints && frameHints.level() >= 2));   // the room's name under its picture
      const pieceHint = () => !isDone() && (setCount() === 0 || (!!frameHints && frameHints.level() >= 3));  // the piece it gave, named and glowing
      const twinHint = () => !!symHints && symHints.level() >= 3;     // Act II: on her turn the next rose to touch glows gold
      const archHint = () => !!archHints && archHints.level() >= 3;   // Act III: the arches still to count are outlined in gold
      // the lessons: a card the first time a rule of Acts II to IV is used (Act I is taught on Gap I itself); the game waits under it
      const LESSON_KEY = 'order_mirror_stage_lessons';
      let lessonEl = null, lessonId = '';
      const lessonsSeen = () => { try { const a = JSON.parse(get(LESSON_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
      const needLesson = (id) => !isDone() && lessonsSeen().indexOf(id) < 0;
      const lessonOpen = () => !!(lessonEl && !lessonEl.hidden);
      const covered = () => !!(el.howto && !el.howto.hidden) || lessonOpen();
      // the Order's seal, shown (not spent): the piece of the gap that was glowing then stays warm until it is laid
      const sealShown = () => get(KEYS.seal) === 'used';
      const sealWarm = () => sealShown() && !isDone() && setCount() < 8 && String(setCount()) === get(KEYS.sealGap);
      const pieceWarm = () => sealWarm() || (setCount() < 8 && pieceHint());   // the piece for the glowing gap glows on the velvet

      // ---- Painting: the drawings in the pieces, the glass as it is now, and the glass made whole ----
      const CREAM = '#f6e3b0';
      function darkGlass(g, w, h) {
        const gr = g.createLinearGradient(0, 0, w, h);
        gr.addColorStop(0, '#4a2a18'); gr.addColorStop(0.6, '#2a1430'); gr.addColorStop(1, '#120a1c');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
      }
      function flakes(g, w, n, seed) {
        let s = seed;
        const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
        g.fillStyle = 'rgba(255,255,255,0.85)';
        for (let i = 0; i < n; i++) { g.beginPath(); g.arc(r() * w, r() * w * 0.8, w * (0.008 + r() * 0.01), 0, Math.PI * 2); g.fill(); }
      }
      function glowAt(g, x, y, r, c) {
        const gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(255,200,120,0)');
        g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      function motif(g, w, i) {
        darkGlass(g, w, w);
        const X = (v) => v * w;
        const L = (pts, close) => { g.beginPath(); pts.forEach((p, k) => (k ? g.lineTo(X(p[0]), X(p[1])) : g.moveTo(X(p[0]), X(p[1])))); if (close) g.closePath(); g.stroke(); };
        const archPath = (x0, x1, top, bottom) => { const r = (x1 - x0) / 2; g.beginPath(); g.moveTo(X(x0), X(bottom)); g.lineTo(X(x0), X(top + r)); g.arc(X((x0 + x1) / 2), X(top + r), X(r), Math.PI, 0); g.lineTo(X(x1), X(bottom)); };
        g.strokeStyle = CREAM; g.fillStyle = CREAM; g.lineWidth = w * 0.028; g.lineCap = 'round'; g.lineJoin = 'round';
        if (i === 0) {   // a moon that is not in the sky
          g.beginPath(); g.arc(X(0.54), X(0.44), X(0.17), 0, Math.PI * 2); g.fill();
          g.fillStyle = '#2c1630'; g.beginPath(); g.arc(X(0.62), X(0.38), X(0.155), 0, Math.PI * 2); g.fill();
          g.fillStyle = CREAM; [[0.24, 0.3], [0.3, 0.7], [0.76, 0.72]].forEach(([x, y]) => { L([[x - 0.03, y], [x + 0.03, y]]); L([[x, y - 0.03], [x, y + 0.03]]); });
        } else if (i === 1) {   // a small window with a candle
          archPath(0.3, 0.7, 0.2, 0.8); g.closePath(); g.stroke();
          L([[0.5, 0.22], [0.5, 0.45]]); L([[0.31, 0.45], [0.69, 0.45]]);
          glowAt(g, X(0.5), X(0.56), X(0.2), 'rgba(255,210,120,0.75)');
          g.fillStyle = CREAM; g.fillRect(X(0.465), X(0.6), X(0.07), X(0.16));
          g.fillStyle = '#ffd27a'; g.beginPath(); g.moveTo(X(0.5), X(0.5)); g.quadraticCurveTo(X(0.54), X(0.57), X(0.5), X(0.59)); g.quadraticCurveTo(X(0.46), X(0.57), X(0.5), X(0.5)); g.fill();
          L([[0.26, 0.8], [0.74, 0.8]]);
        } else if (i === 2) {   // an arch, and the edge of a balcony
          archPath(0.28, 0.72, 0.36, 0.84); g.stroke();
          L([[0.1, 0.3], [0.9, 0.3]]); L([[0.1, 0.22], [0.9, 0.22]]);
          for (let k = 0; k < 8; k++) L([[0.14 + k * 0.1, 0.22], [0.14 + k * 0.1, 0.3]]);
        } else if (i === 3) {   // a winged horse in bronze
          g.beginPath(); g.ellipse(X(0.5), X(0.6), X(0.18), X(0.08), -0.15, 0, Math.PI * 2); g.stroke();
          L([[0.64, 0.55], [0.7, 0.4], [0.8, 0.36], [0.83, 0.42], [0.74, 0.46]]);
          L([[0.38, 0.65], [0.34, 0.8]]); L([[0.46, 0.67], [0.46, 0.82]]); L([[0.6, 0.64], [0.68, 0.74], [0.66, 0.82]]); L([[0.64, 0.6], [0.74, 0.66], [0.78, 0.6]]);
          L([[0.33, 0.58], [0.22, 0.62], [0.18, 0.72]]);
          [[0.26, 0.2], [0.34, 0.16], [0.43, 0.18]].forEach(([x, y]) => { g.beginPath(); g.moveTo(X(0.5), X(0.54)); g.quadraticCurveTo(X(x - 0.06), X(y + 0.22), X(x), X(y)); g.stroke(); });
          L([[0.24, 0.86], [0.8, 0.86]]);
        } else if (i === 4) {   // a stair of white stone under a lamp
          [[0.82, 0.14, 0.7], [0.74, 0.2, 0.64], [0.66, 0.26, 0.58], [0.58, 0.32, 0.52]].forEach(([y, a, b]) => L([[a, y], [b, y], [b, y - 0.08]]));
          L([[0.8, 0.86], [0.8, 0.26]]); L([[0.8, 0.28], [0.7, 0.28]]);
          glowAt(g, X(0.7), X(0.24), X(0.13), 'rgba(255,214,140,0.9)');
          g.fillStyle = CREAM; g.beginPath(); g.arc(X(0.7), X(0.24), X(0.04), 0, Math.PI * 2); g.fill();
        } else if (i === 5) {   // a fountain with snow on its rim
          g.beginPath(); g.ellipse(X(0.5), X(0.74), X(0.3), X(0.07), 0, 0, Math.PI * 2); g.stroke();
          L([[0.2, 0.74], [0.24, 0.86], [0.76, 0.86], [0.8, 0.74]]);
          L([[0.5, 0.72], [0.5, 0.48]]);
          g.beginPath(); g.ellipse(X(0.5), X(0.48), X(0.14), X(0.035), 0, 0, Math.PI * 2); g.stroke();
          [-1, 1].forEach((s) => { g.beginPath(); g.moveTo(X(0.5), X(0.36)); g.quadraticCurveTo(X(0.5 + s * 0.14), X(0.24), X(0.5 + s * 0.2), X(0.46)); g.stroke(); });
          g.fillStyle = '#ffffff';
          for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(X(0.22 + k * 0.07), X(0.69), X(0.035), X(0.016), 0, 0, Math.PI * 2); g.fill(); }
          flakes(g, w, 16, 7);
        } else if (i === 6) {   // a green copper roof under snow
          g.fillStyle = '#3f7f6d'; g.beginPath(); g.moveTo(X(0.14), X(0.74)); g.lineTo(X(0.32), X(0.4)); g.lineTo(X(0.68), X(0.4)); g.lineTo(X(0.86), X(0.74)); g.closePath(); g.fill(); g.stroke();
          g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(X(0.3), X(0.44)); g.lineTo(X(0.32), X(0.38)); g.lineTo(X(0.68), X(0.38)); g.lineTo(X(0.7), X(0.44)); g.quadraticCurveTo(X(0.5), X(0.5), X(0.3), X(0.44)); g.fill();
          L([[0.5, 0.38], [0.5, 0.24]]); L([[0.1, 0.78], [0.9, 0.78]]);
          flakes(g, w, 18, 13);
        } else if (i === 7) {   // a lamp-post with two globes, in falling snow
          L([[0.5, 0.88], [0.5, 0.34]]); L([[0.32, 0.36], [0.68, 0.36]]); L([[0.42, 0.88], [0.58, 0.88]]);
          [0.32, 0.68].forEach((x) => { glowAt(g, X(x), X(0.28), X(0.14), 'rgba(255,214,140,0.85)'); g.fillStyle = '#fff1c4'; g.beginPath(); g.arc(X(x), X(0.28), X(0.06), 0, Math.PI * 2); g.fill(); });
          flakes(g, w, 22, 29);
        } else {   // a great door under the middle arch, open, with light inside
          const r = 0.2;
          const gr = g.createLinearGradient(0, X(0.26), 0, X(0.84));
          gr.addColorStop(0, '#fff3c8'); gr.addColorStop(1, '#ffb35a');
          g.fillStyle = gr; archPath(0.3, 0.7, 0.26, 0.84); g.closePath(); g.fill();
          g.strokeStyle = CREAM; archPath(0.3, 0.7, 0.26, 0.84); g.stroke();
          g.fillStyle = '#5a3220'; g.beginPath(); g.moveTo(X(0.3), X(0.84)); g.lineTo(X(0.3), X(0.26 + r)); g.lineTo(X(0.2), X(0.5)); g.lineTo(X(0.2), X(0.9)); g.closePath(); g.fill(); g.stroke();
          L([[0.16, 0.9], [0.84, 0.9]]);
          glowAt(g, X(0.5), X(0.62), X(0.34), 'rgba(255,220,150,0.35)');
        }
        g.strokeStyle = 'rgba(255,255,255,0.13)'; g.lineWidth = w * 0.02;
        L([[0.12, 0.3], [0.32, 0.1]]); L([[0.66, 0.92], [0.9, 0.68]]);
      }
      const thumbs = PIECES.map((p, i) => {
        const c = document.createElement('canvas'); c.width = c.height = 96;
        try { motif(c.getContext('2d'), 96, i); return c.toDataURL('image/png'); } catch (e) { return ''; }
      });

      // The arch of the glass, in data units, for a canvas
      function archClip(g, k) {
        const A = D.arch;
        g.beginPath(); g.moveTo(A.left * k, A.bottom * k); g.lineTo(A.left * k, A.cy * k); g.arc(A.cx * k, A.cy * k, A.r * k, Math.PI, 0); g.lineTo(A.right * k, A.bottom * k); g.closePath();
      }
      const poly = (g, k, pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0] * k, p[1] * k) : g.moveTo(p[0] * k, p[1] * k))); };
      // the glass as it is before it is whole: dark glass and the reflection's lines in cream, as on the pieces of the map
      function paintSetGlass(g, w, h) {
        const k = w / 600;
        darkGlass(g, w, h);
        g.strokeStyle = CREAM; g.lineWidth = 2 * k; g.lineCap = 'round';
        D.facade.forEach((pl) => { poly(g, k, pl); g.stroke(); });
        g.strokeStyle = 'rgba(255,255,255,0.1)'; g.lineWidth = 10 * k;
        for (let i = 0; i < 9; i++) { const x = 60 + i * 66; g.beginPath(); g.moveTo(x * k, 120 * k); g.lineTo((x - 60) * k, 220 * k); g.stroke(); }
      }
      // the glass made whole: a great house in the snow, at night, its middle door open; peaks behind; a road on the far mountain
      function paintFacade(g, w, h) {
        const k = w / 600, X = (v) => v * k;
        const fillPoly = (pts, c) => { poly(g, k, pts); g.closePath(); g.fillStyle = c; g.fill(); };
        const sky = g.createLinearGradient(0, X(90), 0, X(520));
        sky.addColorStop(0, '#070a22'); sky.addColorStop(0.55, '#16204a'); sky.addColorStop(1, '#2e3a6c');
        g.fillStyle = sky; g.fillRect(0, 0, w, h);
        let s = 2028;
        const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
        for (let i = 0; i < 130; i++) { g.fillStyle = 'rgba(230,234,255,' + (0.3 + r() * 0.6).toFixed(2) + ')'; g.fillRect(X(70 + r() * 460), X(90 + r() * 260), X(0.6 + r() * 1.4), X(0.6 + r() * 1.4)); }
        // the moon (Fragment I)
        glowAt(g, X(467), X(172), X(70), 'rgba(220,226,255,0.35)');
        g.fillStyle = '#f3ead0'; g.beginPath(); g.arc(X(467), X(172), X(22), 0, Math.PI * 2); g.fill();
        g.fillStyle = '#0c1230'; g.beginPath(); g.arc(X(476), X(166), X(19.5), 0, Math.PI * 2); g.fill();
        // the peaks behind, with snow on their crests, and the road on the left one
        fillPoly([[60, 360], [96, 300], [150, 232], [178, 262], [205, 248], [250, 318], [290, 350], [290, 480], [60, 480]], '#2a3358');
        fillPoly([[310, 360], [372, 300], [418, 318], [470, 262], [505, 268], [540, 300], [540, 480], [310, 480]], '#262e52');
        fillPoly([[124, 262], [150, 232], [178, 262], [166, 258], [156, 272], [146, 258], [134, 268]], '#d6deef');
        fillPoly([[190, 255], [205, 248], [222, 272], [210, 268], [202, 276]], '#c8d2ea');
        fillPoly([[452, 282], [470, 262], [505, 268], [522, 286], [500, 280], [488, 292], [474, 282], [462, 292]], '#c8d2ea');
        fillPoly([[356, 316], [372, 300], [390, 312], [378, 312], [368, 322]], '#b8c4e2');
        g.strokeStyle = 'rgba(214,222,239,0.45)'; g.lineWidth = X(1.6); g.setLineDash([X(3), X(3)]);
        poly(g, k, ROAD_DRAWN); g.stroke(); g.setLineDash([]);
        // the snow of the square
        const snow = g.createLinearGradient(0, X(690), 0, X(750));
        snow.addColorStop(0, '#c9d3ea'); snow.addColorStop(1, '#8e9cc4');
        g.fillStyle = snow; g.fillRect(0, X(690), w, X(70));
        // the house: warm stone lit from below
        const stone = g.createLinearGradient(0, X(300), 0, X(700));
        stone.addColorStop(0, '#7a7068'); stone.addColorStop(0.55, '#c2ae8c'); stone.addColorStop(1, '#ead2a0');
        g.fillStyle = stone;
        g.fillRect(X(157), X(440), X(286), X(260));
        g.fillRect(X(95), X(450), X(58), X(250)); g.fillRect(X(447), X(450), X(58), X(250));
        fillPoly([[150, 418], [450, 418], [443, 440], [157, 440]], '#d8c4a0');
        g.fillStyle = '#efe2c4'; g.fillRect(X(157), X(568), X(286), X(7));
        // the green copper roofs under snow (Fragment VII)
        const cu = g.createLinearGradient(0, X(300), 0, X(418));
        cu.addColorStop(0, '#4f9a84'); cu.addColorStop(1, '#2f6a5a');
        fillPoly([[175, 418], [235, 360], [365, 360], [425, 418]], cu);
        fillPoly([[235, 360], [258, 300], [340, 300], [365, 360]], cu);
        fillPoly([[99, 450], [109, 424], [139, 424], [149, 450]], cu); fillPoly([[451, 450], [461, 424], [491, 424], [501, 450]], cu);
        fillPoly([[256, 304], [258, 298], [340, 298], [342, 304], [300, 312]], '#f4f6ff');
        fillPoly([[233, 364], [236, 357], [364, 357], [367, 364], [300, 372]], '#f4f6ff');
        fillPoly([[107, 429], [109, 422], [139, 422], [141, 429], [124, 433]], '#f4f6ff'); fillPoly([[459, 429], [461, 422], [491, 422], [493, 429], [476, 433]], '#f4f6ff');
        g.fillStyle = '#f4f6ff'; g.fillRect(X(150), X(414), X(300), X(5)); g.fillRect(X(155), X(565), X(290), X(4));
        // the bronze winged horses on the parapet (Fragment IV)
        [192, 246, 300, 354, 408].forEach((x) => {
          g.fillStyle = '#3a4a42'; g.beginPath(); g.ellipse(X(x), X(402), X(7), X(5), 0, 0, Math.PI * 2); g.fill();
          g.fillRect(X(x + 3), X(386), X(3), X(14)); g.fillRect(X(x - 7), X(404), X(3), X(14)); g.fillRect(X(x + 4), X(404), X(3), X(14));
          g.beginPath(); g.moveTo(X(x - 2), X(400)); g.quadraticCurveTo(X(x - 14), X(380), X(x - 4), X(376)); g.closePath(); g.fill();
          g.fillStyle = '#f4f6ff'; g.fillRect(X(x - 6), X(396), X(10), X(2));
        });
        // the arches of the loggia, lit within (Fragment III), and the doors below
        const archFill = (a, top, glow) => {
          const r = (a.x1 - a.x0) / 2, gr = g.createLinearGradient(0, X(top), 0, X(a.bottom));
          gr.addColorStop(0, glow ? '#ffe9b8' : '#2a1c18'); gr.addColorStop(1, glow ? '#ffae52' : '#6a4024');
          g.fillStyle = gr; g.beginPath(); g.moveTo(X(a.x0), X(a.bottom)); g.lineTo(X(a.x0), X(top + r)); g.arc(X((a.x0 + a.x1) / 2), X(top + r), X(r), Math.PI, 0); g.lineTo(X(a.x1), X(a.bottom)); g.closePath(); g.fill();
        };
        LOGGIA.forEach((a) => archFill(a, a.top, false));
        LOGGIA.forEach((a) => { g.fillStyle = 'rgba(255,190,110,0.35)'; g.fillRect(X(a.x0 + 4), X(a.bottom - 34), X(a.x1 - a.x0 - 8), X(30)); });
        DOORS.forEach((a, i) => archFill(a, a.top, i === 2));
        // the great door under the middle arch, open, with light inside (Fragment IX); the light runs down the white stair (Fragment V)
        glowAt(g, X(300), X(660), X(120), 'rgba(255,214,140,0.5)');
        g.fillStyle = '#5a3220'; poly(g, k, [[279, 700], [279, 612], [268, 622], [268, 706]]); g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,226,160,0.4)'; poly(g, k, [[279, 712], [321, 712], [360, 750], [240, 750]]); g.closePath(); g.fill();
        g.fillStyle = '#f2eee6'; [[700, 89, 511], [706, 83, 517]].forEach(([y, a, b]) => g.fillRect(X(a), X(y), X(b - a), X(6)));
        // the windows of the two towers, one with a candle (Fragment II)
        [[111, 491, 548], [111, 613, 662], [463, 491, 548], [463, 613, 662]].forEach(([x, t, b], i) => {
          g.fillStyle = i === 2 ? '#ffd890' : '#3a2820'; g.fillRect(X(x), X(t + 10), X(26), X(b - t - 10));
          g.beginPath(); g.arc(X(x + 13), X(t + 13), X(13), Math.PI, 0); g.fill();
          if (i === 2) { glowAt(g, X(x + 13), X(t + 30), X(30), 'rgba(255,200,120,0.6)'); g.fillStyle = '#fff6dc'; g.fillRect(X(x + 11), X(t + 34), X(4), X(14)); }
        });
        // two lamp-posts with two globes each (Fragment VIII), and two fountains with snow on their rims (Fragment VI)
        [165, 435].forEach((x) => {
          g.fillStyle = '#1c1a1e'; g.fillRect(X(x - 1.6), X(622), X(3.2), X(90)); g.fillRect(X(x - 12), X(620), X(24), X(2.6));
          [-11, 11].forEach((d) => { glowAt(g, X(x + d), X(614), X(22), 'rgba(255,220,150,0.8)'); g.fillStyle = '#fff4d0'; g.beginPath(); g.arc(X(x + d), X(614), X(5), 0, Math.PI * 2); g.fill(); });
        });
        [[112, 734], [488, 734]].forEach(([x, y]) => {
          g.fillStyle = '#6a7090'; g.beginPath(); g.ellipse(X(x), X(y), X(30), X(8), 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#5a6080'; g.fillRect(X(x - 30), X(y), X(60), X(10));
          g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(X(x), X(y - 2), X(30), X(4), 0, 0, Math.PI * 2); g.fill();
          g.fillStyle = '#6a7090'; g.fillRect(X(x - 3), X(y - 22), X(6), X(20)); g.fillStyle = '#ffffff'; g.fillRect(X(x - 8), X(y - 24), X(16), X(3));
        });
        // the lines of the drawing, engraved over it
        g.strokeStyle = 'rgba(48,30,18,0.55)'; g.lineWidth = X(1.2); g.lineCap = 'round';
        D.facade.forEach((pl, i) => { if (i < 87 || i > 102) { poly(g, k, pl); g.stroke(); } });
        // a soft dark round the edge of the glass
        const vg = g.createRadialGradient(X(300), X(460), X(160), X(300), X(460), X(430));
        vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(6,4,16,0.55)');
        g.fillStyle = vg; g.fillRect(0, 0, w, h);
      }
      // the turning colours that show where a piece is missing, as on the map: one pattern, turned in the scene
      function paintKaleido(g, w) {
        g.fillStyle = '#100818'; g.fillRect(0, 0, w, w);
        const cols = ['#c0478a', '#e8a33a', '#3aa6a0', '#6a4ac0', '#f0d37a', '#a03a4a'];
        let s = 48;
        const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
        const shapes = Array.from({ length: 14 }, () => ({ a: r() * 0.5, d: 0.1 + r() * 0.85, sz: 0.04 + r() * 0.1, c: cols[Math.floor(r() * cols.length)], tri: r() < 0.5 }));
        g.save(); g.translate(w / 2, w / 2);
        for (let k = 0; k < 12; k++) {
          g.save(); g.rotate(k * Math.PI / 6); if (k % 2) g.scale(1, -1);
          shapes.forEach((q) => {
            const x = Math.cos(q.a) * q.d * w * 0.5, y = Math.sin(q.a) * q.d * w * 0.5, z = q.sz * w * 0.5;
            g.globalAlpha = 0.75; g.fillStyle = q.c; g.beginPath();
            if (q.tri) { g.moveTo(x, y - z); g.lineTo(x + z, y + z); g.lineTo(x - z, y + z); g.closePath(); } else g.arc(x, y, z * 0.7, 0, Math.PI * 2);
            g.fill();
          });
          g.restore();
        }
        g.restore(); g.globalAlpha = 1;
      }
      // the small figure on the far road: a cloak, a raised torch, a round brass thing on his back
      function paintClimber(g, w, h) {
        g.clearRect(0, 0, w, h);
        g.fillStyle = '#0c0a10';
        g.beginPath(); g.moveTo(w * 0.5, h * 0.18); g.quadraticCurveTo(w * 0.66, h * 0.22, w * 0.64, h * 0.36); g.lineTo(w * 0.72, h * 0.92); g.lineTo(w * 0.3, h * 0.92); g.lineTo(w * 0.38, h * 0.36); g.quadraticCurveTo(w * 0.36, h * 0.2, w * 0.5, h * 0.18); g.fill();
        // the torch lights the side of the hood and the cloak, so the figure reads against the dark mountain
        g.strokeStyle = 'rgba(255, 190, 110, 0.85)'; g.lineWidth = w * 0.045; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(w * 0.5, h * 0.19); g.quadraticCurveTo(w * 0.65, h * 0.23, w * 0.63, h * 0.36); g.lineTo(w * 0.7, h * 0.9); g.stroke();
        g.strokeStyle = '#0c0a10'; g.lineWidth = w * 0.08; g.beginPath(); g.moveTo(w * 0.6, h * 0.4); g.lineTo(w * 0.82, h * 0.16); g.stroke();
        g.strokeStyle = '#d8a44a'; g.lineWidth = w * 0.05; g.beginPath(); g.arc(w * 0.4, h * 0.5, w * 0.14, 0, Math.PI * 2); g.stroke();
      }

      // ---- the panel ----
      // (11-12, clear game) Hermes's words go on the Wire over the scene; the panel's line says what to do now (guideTick)
      const clear = () => !!(window.ClearUI && window.ClearUI.on(modal));
      function say(text) {
        if (clear()) { talk({ who: 'Hermes', text }); return; }
        if (el.dispatch) el.dispatch.textContent = '"' + text + '"';
      }
      // a live line on the Field Wire while she plays (as in S27): once per key
      const saidLive = {};
      function talk(entry, key) {
        if (!entry || modal.style.display === 'none' || (key && saidLive[key])) return;
        if (key) saidLive[key] = true;
        try {
          if (key && window.EclipseRadio && window.EclipseRadio.beat) window.EclipseRadio.beat(key, entry, { force: true });
          else if (window.GameRadio && window.GameRadio.say) window.GameRadio.say(entry);
        } catch (e) {}
      }
      function feedbackTo(node, text, kind, quiet) {
        if (!node) return;
        if (quiet) node.dataset.calmQuiet = '1';   // the scene acts it out: the panel keeps the line, the scene does not show it twice
        node.textContent = text;
        node.classList.toggle('is-error', kind === 'error');
        node.classList.toggle('is-ok', kind === 'ok');
      }
      const trayFeedback = (t, k) => feedbackTo(el.trayFeedback, t, k);
      const archFeedback = (t, k) => feedbackTo(el.archFeedback, t, k);
      const symFeedback = (t, k, q) => feedbackTo(el.symFeedback, t, k, q);
      const dialFeedback = (t, k, q) => feedbackTo(el.dialFeedback, t, k, q);
      // The pieces in the panel: the same glimpse of the photograph each shard holds in the scene (the drawings until it has loaded)
      let photoImg = null, photoAsked = false;
      function photoThumb(i) {
        const at = photoAt(i, false);
        if (!at || !photoImg) return '';
        try {
          const pts = D.shards[i].points, xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
          const x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
          const c = document.createElement('canvas'); c.width = c.height = 144;
          const g = c.getContext('2d'), k = 132 / Math.max(x1 - x0, y1 - y0);
          g.translate(72 - (x0 + x1) / 2 * k, 72 - (y0 + y1) / 2 * k); g.scale(k, k);
          g.beginPath(); pts.forEach((q, n) => (n ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath();
          g.save(); g.clip(); g.drawImage(photoImg, at.x, at.y, at.width, at.height); g.restore();
          g.strokeStyle = 'rgba(255, 244, 214, 0.9)'; g.lineWidth = 1.6 / k; g.lineJoin = 'round'; g.stroke();
          return c.toDataURL('image/png');
        } catch (e) { return ''; }
      }
      function dressPieces() {
        if (!photoImg) return;
        pieceButtons.forEach((b, pi) => {
          const im = b && b.querySelector('img');
          if (!im || im.dataset.photo) return;
          const src = photoThumb(pi);
          if (src) { im.src = src; im.dataset.photo = '1'; }
        });
      }
      // the photograph, once the Living Mirror has it: asked for when the room opens, and given to the panel and to the scene
      function askPhoto() {
        if (photoImg) { dressPieces(); applyPhoto(); return; }
        const at = photoAt(0, true);
        if (!at || photoAsked) return;
        photoAsked = true;
        const im = new Image();
        im.onload = () => { photoImg = im; dressPieces(); applyPhoto(); };
        im.onerror = () => { photoAsked = false; };
        im.src = at.href;
      }
      { const fr = modal.querySelector('.mstage-fragment'); if (fr) { fr.loading = 'lazy'; fr.src = './assets/items/item_mirror_fragment_9.png'; } }
      // (15-12, clear instructions) the words of How to play and of the panel's steps, made concrete (the markup lives in index.html)
      {
        const HOWTO_TEXT = [
          'The glowing gap shows a room, in the order you played them. Find the piece you won in that room, pick it up and carry it to the gap.',
          'When the eight are in, she lights roses on the frame. Touch each one’s twin, across the frame at the same height, in her order.',
          'In the whole glass, count the five arches of the loggia, the upper row. Then turn the dial’s needle to your page’s True Bearing, and let go.'
        ];
        if (el.howto) el.howto.querySelectorAll('.chasm3d-howto-page').forEach((pg) => { const t = HOWTO_TEXT[Number(pg.getAttribute('data-page'))], q = pg.querySelector('p'); if (t && q) q.textContent = t; });
        const archLead = el.archStep && el.archStep.querySelector('.mstage-lead');
        if (archLead) archLead.textContent = 'Count the five arches of the loggia: the upper row on the front of the house, above the doors. Touch each once, in the glass or below.';
        const dialLead = $('mstage-dial-lead');
        if (dialLead) dialLead.textContent = 'Set the needle to the True Bearing printed on your page, beside its little dial. The number under the dial shows the needle. Then let go.';
      }
      const pieceButtons = [];
      if (el.pieces) {
        TRAY.forEach((pi) => {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'mstage-piece';
          b.setAttribute('aria-label', 'The piece with ' + PIECES[pi].drawing);
          b.innerHTML = '<img src="' + thumbs[pi] + '" alt="" width="56" height="56"><span>' + PIECES[pi].short + '</span>';
          b.addEventListener('click', () => attempt(pi));
          b.addEventListener('mouseenter', () => setHover({ kind: 'piece', i: pi }));
          b.addEventListener('mouseleave', () => setHover(null));
          b.addEventListener('focus', () => { let kb = true; try { kb = b.matches(':focus-visible'); } catch (e) {} if (kb) setHover({ kind: 'piece', i: pi }); });
          b.addEventListener('blur', () => setHover(null));
          el.pieces.appendChild(b);
          pieceButtons[pi] = b;
        });
      }
      const archButtons = [];
      if (el.facade) {
        ['upper', 'lower'].forEach((row, ri) => {
          const line = document.createElement('div');
          line.className = 'mstage-facade-row is-' + row;
          for (let k = 0; k < 5; k++) {
            const i = ri * 5 + k, b = document.createElement('button');
            b.type = 'button'; b.className = 'mstage-arch' + (ri ? ' is-door' : '');
            b.setAttribute('aria-label', (ri ? 'Door in the lower row, ' : 'Arch in the upper row, ') + ORD[k] + ' from the left');
            b.innerHTML = '<span aria-hidden="true"></span>';
            b.addEventListener('click', () => touchArch(i));
            b.addEventListener('mouseenter', () => setHover({ kind: 'arch', i }));
            b.addEventListener('mouseleave', () => setHover(null));
            line.appendChild(b);
            archButtons[i] = b;
          }
          el.facade.appendChild(line);
        });
      }
      // Act II in the panel: the eight roses of the frame (four a side, at the same heights), and the ninth piece filling in thirds
      const SIDE = ['highest', 'upper', 'lower', 'lowest'];
      const roseName = (i) => 'Rose on the ' + (i < 4 ? 'left' : 'right') + ' of the frame, ' + SIDE[i % 4];
      const roseButtons = [];
      if (el.roses) {
        ['left', 'right'].forEach((side, si) => {
          const col = document.createElement('div');
          col.className = 'mstage-rose-col is-' + side;
          for (let k = 0; k < 4; k++) {
            const i = si * 4 + k, b = document.createElement('button');
            b.type = 'button'; b.className = 'mstage-rose';
            b.setAttribute('aria-label', roseName(i));
            b.innerHTML = '<span aria-hidden="true">✿</span>';
            b.addEventListener('click', () => touchRose(i));
            b.addEventListener('mouseenter', () => setHover({ kind: 'rose', i }));
            b.addEventListener('mouseleave', () => setHover(null));
            col.appendChild(b);
            roseButtons[i] = b;
          }
          el.roses.appendChild(col);
        });
        const glass = document.createElement('div');
        glass.className = 'mstage-rose-glass'; glass.setAttribute('aria-hidden', 'true');
        el.roses.insertBefore(glass, el.roses.lastChild);
      }
      if (el.fill) {
        const pts = D.shards[8].points, xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
        const x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
        const poly = pts.map((q) => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' '), pad = 6;
        el.fill.innerHTML = '<svg viewBox="' + (x0 - pad) + ' ' + (y0 - pad) + ' ' + (x1 - x0 + pad * 2) + ' ' + (y1 - y0 + pad * 2) + '" aria-hidden="true">'
          + '<defs><clipPath id="mstage-fill-clip"><rect id="mstage-fill-rect" x="' + (x0 - pad) + '" y="' + y1 + '" width="' + (x1 - x0 + pad * 2) + '" height="0"/></clipPath></defs>'
          + '<polygon points="' + poly + '" fill="rgba(40,20,48,0.85)"/>'
          + '<polygon points="' + poly + '" fill="#f3e2b6" clip-path="url(#mstage-fill-clip)"/>'
          + '<polygon points="' + poly + '" fill="none" stroke="#e9d3ff" stroke-width="2.4" stroke-dasharray="5 4"/></svg>';
        el.fill.dataset.y0 = y0; el.fill.dataset.y1 = y1;
      }
      function paintFill() {
        if (!el.fill) return;
        const r = el.fill.querySelector('#mstage-fill-rect'), y0 = +el.fill.dataset.y0, y1 = +el.fill.dataset.y1, k = symCount() / 3;
        if (r) { r.setAttribute('y', (y1 - (y1 - y0) * k).toFixed(1)); r.setAttribute('height', ((y1 - y0) * k + 1).toFixed(1)); }
        el.fill.setAttribute('aria-label', k >= 1 ? 'The ninth piece is whole' : k > 0 ? 'The ninth piece: ' + ['', 'one third', 'two thirds'][symCount()] + ' made' : 'The ninth piece: an outline of light');
      }
      function paintRoses() {
        const now = performance.now(), turn = sym.phase === 'turn', want = twinWanted();
        roseButtons.forEach((b, i) => {
          if (!b) return;
          const f = sym.flash[i], fl = !!f && now - f.t < 900;
          b.classList.toggle('is-her', sym.her === i);
          b.classList.toggle('is-next', want === i);
          b.classList.toggle('is-you', fl && f.ok);
          b.classList.toggle('is-wrong', fl && !f.ok);
          b.disabled = !turn;
        });
        if (el.roses) el.roses.dataset.phase = sym.phase;
      }
      // The Meridian Dial on the stage: an engraved brass face (ticks every 2°, longer every 10°, N E S W and the thirties), one needle
      if (el.dialFace) {
        let s = '<svg viewBox="-112 -112 224 224" aria-hidden="true"><defs>'
          + '<radialGradient id="mstage-dial-brass" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stop-color="#f7e2a4"/><stop offset="0.55" stop-color="#c99a45"/><stop offset="1" stop-color="#7a5420"/></radialGradient>'
          + '<radialGradient id="mstage-dial-face" cx="0.5" cy="0.45" r="0.6"><stop offset="0" stop-color="#f6ead0"/><stop offset="1" stop-color="#d9c08c"/></radialGradient></defs>'
          + '<circle r="108" fill="url(#mstage-dial-brass)" stroke="#4a3010" stroke-width="2"/>'
          + '<circle r="97" fill="url(#mstage-dial-face)" stroke="#6b4a1c" stroke-width="1.5"/>'
          + '<circle r="62" fill="none" stroke="#8a6a35" stroke-width="0.8" stroke-dasharray="1.5 3"/>';
        for (let a = 0; a < 360; a += 2) {
          const long = a % 10 === 0, r0 = long ? 83 : 89, t = a * Math.PI / 180;
          s += '<line x1="' + (Math.sin(t) * r0).toFixed(2) + '" y1="' + (-Math.cos(t) * r0).toFixed(2) + '" x2="' + (Math.sin(t) * 96).toFixed(2) + '" y2="' + (-Math.cos(t) * 96).toFixed(2) + '" stroke="#3a2610" stroke-width="' + (long ? 1.6 : 0.9) + '"/>';
        }
        [['N', 0], ['E', 90], ['S', 180], ['W', 270]].forEach(([l, a]) => { const t = a * Math.PI / 180; s += '<text x="' + (Math.sin(t) * 70).toFixed(1) + '" y="' + (-Math.cos(t) * 70 + 7).toFixed(1) + '" text-anchor="middle" font-family="Cinzel, serif" font-size="20" font-weight="700" fill="#3a2610">' + l + '</text>'; });
        [30, 60, 120, 150, 210, 240, 300, 330].forEach((a) => { const t = a * Math.PI / 180; s += '<text x="' + (Math.sin(t) * 72).toFixed(1) + '" y="' + (-Math.cos(t) * 72 + 4).toFixed(1) + '" text-anchor="middle" font-family="Cinzel, serif" font-size="11" fill="#5a3c18">' + a + '</text>'; });
        s += '<path d="M 0 -30 L 5 -6 L 0 0 L -5 -6 Z" fill="#c3922f" opacity="0.5"/>'
          + '<g class="mstage-dial-needle" id="mstage-dial-needle"><path d="M 0 -88 L 6 -10 L 3 22 L -3 22 L -6 -10 Z" fill="#2a1a0c" stroke="#f3d98c" stroke-width="1"/><path d="M 0 -88 L 6 -10 L 0 -14 Z" fill="#8a1c1c"/></g>'
          + '<circle r="8" fill="url(#mstage-dial-brass)" stroke="#3a2610" stroke-width="1.2"/></svg>';
        el.dialFace.innerHTML = s;
      }
      let needleShown = null;   // the needle's drawn angle, unwound (so it never spins the long way round past N)
      function paintDial() {
        if (!el.dial) return;
        const show = (part() === 4 && dialReady()) || (isDone() && dial.state === 'home' && !!dial.lockT && performance.now() - dial.lockT < 3500 && !view.film);
        const hide = !show || !!covered() || !!(cine && cine.active);
        if (el.dial.hidden !== hide) el.dial.hidden = hide;
        if (hide) return;
        const nd = el.dialFace && el.dialFace.querySelector('#mstage-dial-needle');
        if (needleShown === null) needleShown = dial.ang;
        let d = norm(dial.ang) - norm(needleShown); if (d > 180) d -= 360; if (d < -180) d += 360;
        needleShown += d;
        if (nd) nd.setAttribute('transform', 'rotate(' + needleShown.toFixed(2) + ')');
        el.dial.dataset.state = dial.state || (dial.drag ? 'drag' : '');
        if (el.dialFace) el.dialFace.setAttribute('aria-valuenow', String(Math.round(norm(dial.ang)) % 360));
        // (15-12) the needle's bearing is written under the dial: nothing to count by eye
        if (el.dialSay) el.dialSay.textContent = dial.state === 'listen' ? 'Listening…' : dial.state === 'home' ? 'It holds at ' + TRUE_BEARING + '°' : dial.state === 'sag' ? 'It sinks, loose' : 'Needle at ' + (Math.round(norm(dial.ang)) % 360) + '°';
        const live = dialLive();
        [el.dialLeft, el.dialRight].forEach((b) => { if (b) b.disabled = !live; });
      }
      // the pointer's bearing round the centre of the dial (0 at the top, clockwise)
      const bearingOf = (e) => { const r = el.dialFace.getBoundingClientRect(); return Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) * 180 / Math.PI; };
      if (el.dialFace) {
        el.dialFace.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          if (!dialLive()) return;
          e.preventDefault();
          clearTimeout(dial.idleTimer); clearTimeout(dial.listenTimer); dial.state = '';
          dial.drag = { id: e.pointerId, last: bearingOf(e) };
          try { el.dialFace.setPointerCapture(e.pointerId); } catch (err) {}
          cue('click');
          paintDial();
        });
        el.dialFace.addEventListener('pointermove', (e) => {
          if (!dial.drag || e.pointerId !== dial.drag.id) return;
          e.stopPropagation();
          const a = bearingOf(e); let d = a - dial.drag.last; if (d > 180) d -= 360; if (d < -180) d += 360;
          dial.drag.last = a;
          const before = Math.floor(dial.ang / 2);
          dial.ang = norm(dial.ang + d);
          if (Math.floor(dial.ang / 2) !== before) cue('tick', { v: 0.02 });
          paintDial();
        });
        const up = (e) => {
          if (!dial.drag || (e && e.pointerId !== dial.drag.id)) return;
          dial.drag = null;
          set(KEYS.dial, dial.ang.toFixed(1));
          paintDial(); dialRest();
        };
        el.dialFace.addEventListener('pointerup', up);
        el.dialFace.addEventListener('pointercancel', up);
        el.dialFace.addEventListener('lostpointercapture', up);
        el.dialFace.addEventListener('keydown', (e) => {
          const k = e.key, big = e.shiftKey ? 10 : 1;
          const by = k === 'ArrowRight' || k === 'ArrowUp' ? big : k === 'ArrowLeft' || k === 'ArrowDown' ? -big : k === 'PageUp' ? 10 : k === 'PageDown' ? -10 : 0;
          if (!by) return;
          e.preventDefault(); e.stopPropagation();
          dialTurn(by);
        });
      }
      // ⟲ ⟳: one degree a touch; held, the needle runs on
      [[el.dialLeft, -1], [el.dialRight, 1]].forEach(([b, by]) => {
        if (!b) return;
        let hold = 0, run = 0;
        const stop = () => { clearTimeout(hold); clearInterval(run); hold = 0; run = 0; if (dial.repeat) { dial.repeat = 0; set(KEYS.dial, dial.ang.toFixed(1)); dialRest(); } };
        b.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          if (!dialLive()) return;
          dial.repeat = 1; dialTurn(by);
          hold = setTimeout(() => { run = setInterval(() => dialTurn(by), 70); }, 380);
        });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, stop));
        b.addEventListener('click', (e) => { e.stopPropagation(); if (e.detail === 0) dialTurn(by); });   // Enter or Space (the pointer has turned it already)
        b.addEventListener('keydown', (e) => e.stopPropagation());
      });
      [el.again, el.againScene].forEach((b) => { if (b) b.addEventListener('click', (e) => { e.stopPropagation(); symAgain(); }); });
      if (el.againScene) el.againScene.addEventListener('pointerdown', (e) => e.stopPropagation());
      if (el.liturgy) LITURGY.forEach(() => { const li = document.createElement('li'); el.liturgy.appendChild(li); });
      let litShown = -1;
      function paintLiturgy() {
        if (!el.liturgy) return;
        const n = setCount();
        Array.prototype.forEach.call(el.liturgy.children, (li, i) => {
          const on = i < n;
          li.textContent = on ? LITURGY[i] : '· · ·';
          li.classList.toggle('is-veiled', !on);
          li.classList.toggle('is-new', on && i === n - 1 && litShown >= 0 && litShown < n);
        });
        litShown = n;
      }
      function paintCount() {
        if (!el.count) return;
        const c = counted();
        Array.prototype.forEach.call(el.count.children, (d, i) => d.classList.toggle('is-on', i < c.length));
        el.count.setAttribute('aria-label', c.length ? c.length + ' of 5 arches counted' : 'No arch counted yet');
      }
      function statusLine() {
        if (!el.status) return;
        const n = setCount();
        el.status.textContent = isDone() ? '✦ The mirror is whole · 9 / 9'
          : part() === 4 ? 'The glass has spoken · the Meridian Dial'
          : n >= 9 ? 'The mirror is whole · ' + counted().length + ' of 5 arches counted'
          : n === 8 ? (symCount() >= 3 ? 'Eight in the frame · the ninth is whole on the velvet' : 'Her hands, and yours · round ' + (symCount() + 1) + ' of 3')
          : 'Gap ' + PIECES[n].n + ' of IX · the room in the gap';
      }
      // the glowing gap's room, as a picture; Gap I teaches the rule on her first piece (its room named, its piece glowing); after
      // that the hints of the frame bring back the room's name (2) and the piece it gave (3)
      function nextHtml(n) {
        const r = ROOM_PIC[n];
        const text = n === 0
          ? '<strong>Gap I</strong> shows your first room. It gave you the piece with ' + PIECES[0].short.toLowerCase() + ': it glows on the velvet. Lay it in Gap I.'
          : '<strong>Gap ' + PIECES[n].n + '</strong> shows the room you played ' + ORD_ROOM[n] + '. Lay the piece you won there.';
        return '<span class="mstage-next-pic"><img src="' + r.src + '" alt="' + r.alt + '" width="96" height="60"></span>'
          + '<span class="mstage-next-text">' + text
          + (nameHint() ? ' <em class="mstage-next-name">' + PIECES[n].room + '</em>' : '')
          + (pieceHint() && n > 0 ? ' <em class="mstage-next-piece">Its piece: ' + PIECES[n].short.toLowerCase() + ', glowing on the velvet.</em>' : '') + '</span>';
      }

      function render() {
        const n = setCount(), done = isDone(), p = part(), warm = pieceWarm();
        hints.refresh();
        if (el.trayStep) el.trayStep.classList.remove('is-locked');
        if (el.ninthStep) el.ninthStep.classList.toggle('is-locked', n < 8);
        if (el.archStep) el.archStep.classList.toggle('is-locked', n < 9);
        if (el.dialStep) el.dialStep.classList.toggle('is-locked', p < 4);
        if (el.next) { const h = n < 8 ? nextHtml(n) : ''; if (el.next.dataset.html !== h) { el.next.innerHTML = h; el.next.dataset.html = h; } }
        pieceButtons.forEach((b, pi) => {
          if (!b) return;
          const isSet = pi < n;
          b.disabled = isSet || busy() || p !== 1;
          b.classList.toggle('is-set', isSet);
          b.classList.toggle('is-warm', warm && pi === n);
          b.setAttribute('aria-label', (isSet ? 'In the frame: the piece with ' : 'The piece with ') + PIECES[pi].drawing);
        });
        const sc = symCount(), whole = sc >= 3;
        if (el.ninthLead) el.ninthLead.textContent = n === 8 ? (!ninthGiven() ? 'Eight are in. Watch the side mirror.'
          : whole ? 'The ninth piece is whole. Lay it in Gap IX.'
          : 'The woman in grey lights roses. Answer as her mirror: same height, other side, her order. Round ' + (sc + 1) + ' of 3.') : '';
        if (el.ninth) { el.ninth.disabled = n !== 8 || !whole || !ninthGiven() || busy(); el.ninth.style.display = n === 8 && whole ? '' : 'none'; }
        if (el.roses) el.roses.style.display = n === 8 && !whole ? '' : 'none';
        const canAgain = n === 8 && !whole && sym.phase === 'turn';
        if (el.again) { el.again.style.display = n === 8 && !whole ? '' : 'none'; el.again.disabled = !canAgain; }
        if (el.againScene) el.againScene.hidden = !canAgain || !!covered();
        paintRoses(); paintFill();
        const c = counted();
        archButtons.forEach((b, i) => { if (!b) return; b.disabled = p !== 3; b.classList.toggle('is-counted', i < 5 && c.indexOf(i) >= 0); b.classList.toggle('is-hinted', p === 3 && archHint() && i < 5 && c.indexOf(i) < 0); });
        paintCount();
        paintLiturgy();
        paintDial();
        if (el.hint) {
          const hint = done ? '' : p === 1 && frameHints && frameHints.level() >= 2 ? '✦ Aurelia: the gaps go round in the order you played the rooms. Gap I was your first.'
            : p === 2 && symHints && symHints.level() >= 2 ? '✦ Aurelia: her left is your right. Same height, the other side.'
            : p === 3 && archHints && archHints.level() >= 2 ? '✦ Aurelia: the loggia is the row of arches high on the front, above the doors.'
            : p === 4 && dialHints && dialHints.level() >= 2 ? '✦ Aurelia: the True Bearing is a little short of a whole turn, just left of N.' : '';
          el.hint.style.display = hint ? '' : 'none';
          el.hint.textContent = hint;
        }
        if (el.victory) el.victory.style.display = done ? '' : 'none';
        if (done) applyVictory();
        statusLine();
        syncWorld();
        guideKey = ''; guideTick();
      }

      // ---- The game ----
      const view = { snapNext: true, phase: '', speakT: 0, healT: 0, nameT: 0, endTimers: [], hover: null, film: '', shot: -1, ghost: 0, line: 0, archFlash: [], wrongT: 0,
        hands: false, panelKept: false, shift: [0, 0], kick: 0, openT: 0, idleT: 0, handT0: 0, handOn: false, gestureSeen: false, bloomT: 0, nameRung: false, faceGlass: 0, sealT: 0, sealAsked: false };
      let W = null, raf = 0, lastT = 0, cine = null, howtoPage = 0;
      let guideKey = '', idleSince = performance.now();   // (clear game) the line of what to do now, and her last touch
      // Act II: her path of light on the roses, then Silvia's answer (phase 'idle' · 'call' cut to the side mirror · 'show' · 'turn' · 'won')
      const sym = { phase: 'idle', her: -1, hand: -1, herT: 0, answered: 0, slow: false, timers: [], flash: [], step: 900 };
      // Act III: the loose needle of the Meridian Dial (degrees, 0 = N, clockwise), and whether it is resting / listening / home
      const dial = { ang: DIAL_FROM, drag: null, idleTimer: 0, listenTimer: 0, state: '', lockT: 0, sagT: 0, repeat: 0 };
      const busy = () => !!(W && W.pieces && W.pieces.some((q) => q.anim));
      // the ninth piece is on the velvet once the reflection has laid it (at once when she comes back to it later)
      const ninthGiven = () => setCount() >= 8 && (!view.speakT || reduced() || performance.now() - view.speakT > 3600);
      function attempt(pi, instant) {
        const n = setCount();
        if (isDone() || n >= 9 || busy() || (cine && cine.active)) return false;
        if (n === 8 && pi !== 8) return false;
        if (pi === 8 && (n !== 8 || !ninthGiven() || symCount() < 3)) return false;
        if (n < 8 && pi === 8) return false;
        const right = pi === n;
        const q = W && W.pieces[pi];
        if (hand.q) { const held = hand.q; letGo(); sendBack(held, true); }   // a piece in her hand goes back to the velvet first
        if (!q || instant || reduced()) { settle(pi, right); return right; }
        cue('whoosh', { dur: 0.7 });
        offer(q, right, () => settle(pi, right, !right));
        render();
        return right;
      }
      function settle(pi, right, quiet) {
        const n = setCount();
        if (right) {
          set(KEYS.set, String(n + 1));
          if (!get(KEYS.start)) set(KEYS.start, String(Date.now()));
          sceneSeat(pi);
          if (n + 1 === 8) beginNinth();
          else if (n + 1 === 9) beginHeal();
          else {
            trayFeedback(n === 0 ? 'Fragment I sets! Each gap shows a room, in the order you played them: lay the piece you won there.'
              : 'Fragment ' + PIECES[pi].n + ' sets. Gold seals the crack.', 'ok');
            if (n + 1 === 4) {
              say('Four in the frame, Silvia. Each one sighs as it goes in.');
              try { window.EclipseRadio && window.EclipseRadio.beat('s28-four', { who: 'Aurelia', text: 'Four in gold. Something moved behind the glass.' }); } catch (e) {}
            }
            if (n + 1 === 2) talk({ who: 'Aurelia', text: 'You knew the room by its picture alone!' }, 's28-act1-two');
            if (n + 1 === 6) talk({ who: 'Hermes', text: 'Six! The glass remembers every room you walked.' }, 's28-act1-six');
          }
          subtitle('“' + LITURGY[n] + '”', 5.5, 'act');
        } else {
          set(KEYS.misses, String(num(KEYS.misses) + 1));
          if (!quiet && !snd('glass_bump', { volume: 0.5 }) && !cue('wrong') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
          trayFeedback('Not the piece from this room. It slides back. Which piece did you win in the room the gap shows?', 'error');
          view.wrongT = performance.now();
          if (frameHints) frameHints.fail();
          react('worry');
          const m = num(KEYS.misses);
          if (m === 1) talk({ who: 'Hermes', text: 'Not that one. What did that room give you?' }, 's28-act1-miss1');
          if (m === 3) talk({ who: 'Aurelia', text: 'Slowly, child. Remember the room first.' }, 's28-act1-miss3');
          setTimeout(() => { if (setCount() === n) maybeAskSeal(); }, reduced() ? 900 : 1700);   // not once she has laid the right piece meanwhile
        }
        render();
      }

      // ---- The Order's scarlet seal (approved 4-12-2026): Hermes shows it to the Mirror Speaker as his credentials ----
      // It is shown, not used to open anything (it opens one door only, and this is not it), and it stays in the satchel.
      // The woman in grey, in the side mirror, knows the Order and bows; the piece for the glowing gap warms on the velvet.
      const SEAL = 'order_wax_seal';
      const RU = () => window.RelicUse || null;
      const sealMoment = () => modal.style.display !== 'none' && !isDone() && setCount() < 8 && !(cine && cine.active) && !busy();
      function showSeal() {
        if (!sealMoment()) return false;
        if (hand.q) putBack(true);
        const n = setCount();
        if (sealShown()) {
          say('She has seen the seal already. The rest is yours.');
          return true;
        }
        set(KEYS.seal, 'used'); set(KEYS.sealGap, String(n));
        view.sealT = performance.now();
        cue('paper');
        setTimeout(() => { if (modal.style.display !== 'none') cue('shimmer', { deg: 24 }); }, reduced() ? 0 : 1300);
        if (W && W.sparks && W.wing && !reduced()) {
          setTimeout(() => {
            if (modal.style.display === 'none' || !W) return;
            const c = W.wing.localToWorld(new W.T.Vector3(0, 1.35, 0.08));
            W.sparks.emit({ x: c.x, y: c.y, z: c.z }, W.lowPower ? 10 : 24, { color: 0xd23a3a, size: [0.01, 0.026], speed: [0.1, 0.45], up: [0.05, 0.25], spread: 0.3, gravity: 0.1, life: [0.7, 1.4], alpha: 0.9 });
          }, 1600);
        }
        react('wonder'); aureliaDoes('nod');
        subtitle('Hermes holds up the Order’s seal. In the side mirror, a woman in grey bows.', 5, 'act');
        say('She bowed to the seal, Silvia. One piece is warm now. The seal is back in your satchel.');
        trayFeedback('One piece glows for Gap ' + PIECES[n].n + '. Lay it yourself.', 'ok');
        render();
        return true;
      }
      function maybeAskSeal() {
        const ru = RU(), st = get(KEYS.seal);
        if (!ru || !ru.has || !ru.has(SEAL) || ru.isOpen() || view.sealAsked || st === 'used' || st === 'declined') return;
        if (!sealMoment() || hand.q || covered()) return;
        view.sealAsked = true;
        ru.ask({
          who: 'Hermes asks',
          ask: 'That mirror at the side of the stage, Silvia: for a breath I saw a woman in grey in it, and there is nobody here but us. She does not know who we are. Have we anything that speaks for the Order?',
          want: SEAL,
          wrong: {
            statue_seal: 'That is the keepers’ seal, from the desert. She would want the Order’s own.',
            raiders_survey: 'Their map? She would close the glass on us.',
            gilded_feather: 'A lovely feather. It says nothing of who sent us.',
            meridian_dial: 'Not that. Something with the Order’s mark on it.'
          },
          cancel: 'Not now',
          onRight: () => { showSeal(); },
          onCancel: () => {
            set(KEYS.seal, st === 'asked' ? 'declined' : 'asked');
            say('As you like. The seal stays in the satchel.');
          }
        });
      }
      if (window.RelicUse) window.RelicUse.register(SEAL, () => showSeal());

      function beginNinth() {
        view.speakT = performance.now();
        trayFeedback('Eight in! One gap left, at the top.', 'ok');
        say('Eight! Look at the side mirror: a woman in grey.');
        talk({ who: 'Aurelia', text: 'Watch her hands, little bird. Be her mirror.' }, 's28-act2-start');
        setTimeout(() => {
          if (modal.style.display === 'none') return;
          cue('shimmer', { deg: 28 });
          subtitle('The woman in grey lays an empty piece of light on the velvet.', 5, 'act');
          render();
        }, reduced() ? 0 : 2600);
        setTimeout(() => { if (modal.style.display !== 'none') render(); }, reduced() ? 50 : 3700);
        sym.phase = 'idle'; symClear();
        symLater(() => symShow(false, false), reduced() ? 1600 : 5800);
      }

      // ---- Act II: «only hands that honour symmetry» (web only) ----
      // Roses 0..3 on the left of the frame, top to bottom; 4..7 on the right, at the same heights. Her mirror of rose i is (i + 4) % 8.
      const SYM = [[1, 7, 0], [4, 6, 3, 1, 5], [2, 0, 5, 7, 3, 4, 1]];
      const mirrorOf = (i) => (i + 4) % 8;
      // with the last hint of Act II: the rose she must touch next, on her turn (-1 otherwise)
      const twinWanted = () => (twinHint() && sym.phase === 'turn' && setCount() === 8 && symCount() < 3 && SYM[symCount()][sym.answered] != null ? mirrorOf(SYM[symCount()][sym.answered]) : -1);
      const symLive = () => modal.style.display !== 'none' && setCount() === 8 && symCount() < 3 && !(cine && cine.active) && !covered();
      function symClear() { sym.timers.forEach(clearTimeout); sym.timers = []; }
      const symLater = (fn, ms) => { sym.timers.push(setTimeout(fn, ms)); };
      const roseNote = (i) => ({ f: [880, 740, 622, 523][i % 4], v: 0.08, len: 1.6 });   // twin roses ring the same note, higher roses higher: the ear hears the mirror too
      // she shows the round: (withCall) a cut to the side mirror first; slow: each rose held 1.6 times longer
      function symShow(slow, withCall) {
        symClear();
        if (symLive() && symCount() === 0 && needLesson('mirror')) { sym.phase = 'idle'; openLesson('mirror'); render(); return; }   // the rule first, on a card
        if (!symLive()) { sym.phase = 'idle'; render(); return; }
        const r = symCount(), seq = SYM[r], rm = reduced();
        sym.slow = !!slow; sym.answered = 0; sym.her = -1; sym.hand = -1;
        sym.step = Math.round((rm ? 1350 : [950, 850, 800][r]) * (slow ? 1.6 : 1));
        const lead = withCall ? (rm ? 1200 : 2600) : 650;
        sym.phase = withCall ? 'call' : 'show';
        if (withCall) view.symCallT = performance.now();
        if (withCall && r > 0) subtitle('She lifts her hand again.', 2.4, 'act');
        symLater(() => { sym.phase = 'show'; render(); }, withCall ? lead - 200 : 0);
        // her hand glides to the rose a breath before it lights (with reduced motion it is only there when it lights)
        const glide = rm ? 0 : Math.min(420, sym.step * 0.45);
        seq.forEach((ri, k) => symLater(() => { sym.hand = ri; }, Math.max(0, lead + k * sym.step - glide)));
        seq.forEach((ri, k) => symLater(() => {
          sym.her = ri; sym.herT = performance.now(); sym.hand = ri;
          cue('bell', roseNote(ri));
          paintRoses();
        }, lead + k * sym.step));
        symLater(() => {
          sym.her = -1; sym.hand = -1; sym.phase = 'turn';
          symFeedback(slow ? 'Slower now. Your turn: be her mirror.' : 'Your turn: be her mirror, in her order.', '', true);
          render();
        }, lead + seq.length * sym.step + 150);
        render();
      }
      function symResume() {
        if (sym.timers.length || sym.phase === 'turn' || !symLive()) return;
        symLater(() => symShow(false, true), reduced() ? 400 : 1200);
      }
      function symAgain() {
        if (sym.phase !== 'turn' || !symLive()) return;
        symShow(true, false);
      }
      function touchRose(i) {
        if (sym.phase !== 'turn' || !symLive() || i < 0 || i > 7) return false;
        const r = symCount(), seq = SYM[r], want = mirrorOf(seq[sym.answered]), now = performance.now();
        if (!get(KEYS.start)) set(KEYS.start, String(Date.now()));
        if (i === want) {
          sym.answered++;
          sym.flash[i] = { t: now, ok: true };
          setTimeout(paintRoses, 950);
          cue('bell', roseNote(i));
          roseSparks(i, 0xffd877);
          if (sym.answered >= seq.length) symWon(r);
          else paintRoses();
          return true;
        }
        sym.flash[i] = { t: now, ok: false };
        setTimeout(paintRoses, 950);
        sym.phase = 'idle'; sym.her = -1;
        set(KEYS.symMisses, String(num(KEYS.symMisses) + 1));
        view.wrongT = now;
        if (!snd('glass_bump', { volume: 0.45 }) && !cue('wrong') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        symFeedback('That rose is not her mirror. Her twin is across the frame, at the same height. Watch her again.', 'error');
        if (symHints) symHints.fail();
        react('worry');
        const m = num(KEYS.symMisses);
        if (m === 1) talk({ who: 'Hermes', text: 'She is a reflection. Her left is your right.' }, 's28-act2-miss1');
        if (m === 3) talk({ who: 'Aurelia', text: 'Same height, other side. Breathe, and follow her.' }, 's28-act2-miss3');
        render();
        symLater(() => symShow(true, false), reduced() ? 1000 : 1400);
        return false;
      }
      function symWon(r) {
        const won = r + 1;
        set(KEYS.sym, String(won));
        sym.phase = won >= 3 ? 'won' : 'idle'; sym.her = -1;
        view.symFillT = performance.now();
        if (!cue('reveal') && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        if (W && W.sparks && !reduced()) { const c = ninthCenter(); if (c) W.sparks.emit(c, W.lowPower ? 14 : 30, { color: 0xe9d3ff, size: [0.01, 0.03], speed: [0.2, 0.7], gravity: 0.1, life: [0.7, 1.4], alpha: 0.9 }); }
        react('wonder');
        if (won < 3) {
          symFeedback(['A third of the ninth piece!', 'Two thirds of the ninth piece!'][r] + ' Watch her again.', 'ok');
          talk(won === 1 ? { who: 'Aurelia', text: 'A third, from nothing! She smiled.' } : { who: 'Hermes', text: 'Two thirds! She goes faster now.' }, 's28-act2-round' + won);
          symLater(() => symShow(false, true), reduced() ? 1600 : 3000);
        } else {
          symFeedback('The ninth piece is whole! Lay it in Gap IX.', 'ok');
          subtitle('The ninth piece is glass now: an open door, with light inside.', 5, 'act');
          say('The ninth is whole, Silvia. Lay it. My hands shake.');
          talk({ who: 'Aurelia', text: 'She made it with your hands. Lay it!' }, 's28-act2-won');
        }
        render();
      }
      function beginHeal() {
        view.healT = performance.now(); view.bloomT = 0; view.healNotes = 0;
        // quiet: the glass heals on the scene itself, with the last words of the ceremony under it (a notice over the top of the glass would hide it)
        feedbackTo(el.ninthFeedback, 'The ninth goes in. The cracks fill with gold, then vanish.', 'ok', true);
        try { if (window.EclipseNotebook && window.EclipseNotebook.clue) window.EclipseNotebook.clue('s28-climb'); } catch (e) {}
        if (reduced() || !W) bloom();   // with the motion on, the nine glimpses give way one by one first (drawFrame), and the light comes after
        setTimeout(() => {
          if (modal.style.display === 'none') return;
          say('Whole! A house in the snow. Your page asks us to count the five arches of its loggia.');
          subtitle('The glass shows a house in the snow at night, and a small light on a mountain road.', 6.5, 'act');
        }, reduced() || !W ? 0 : (healEnd + 0.5) * 1000);
      }
      // the moment the nine pieces agree: one picture, and the light of it on the stage
      function bloom() {
        view.bloomT = performance.now();
        cue('reveal');
        if (!cue('win') && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        if (!W) return;
        W.seatLight.position.set(0, 3.0, 1.1); W.seatLight.intensity = 3.2;
        if (W.fx) W.fx.triumph({ x: 0, y: 3.0, z: 0.1 }, 0.8);
        if (W.sparks && !reduced()) W.sparks.emit({ x: 0, y: 3.0, z: 0.12 }, W.lowPower ? 30 : 70, { color: 0xfff0c0, size: [0.012, 0.035], speed: [0.4, 1.6], gravity: 0.25, life: [0.9, 1.9], alpha: 0.9 });
        react('wonder'); aureliaDoes('nod');
      }
      // one shard gives its glimpse up for its part of the whole picture (k: the how-manyth, so the notes climb)
      function healNote(i, k) {
        const pan = W && W.shards && W.shards[i] ? Math.max(-0.65, Math.min(0.65, W.shards[i].center[0] / 1.5)) : 0;
        if (!snd('fragment_set', { volume: 0.2 + k * 0.02, rate: 0.82 + k * 0.05, pan })) cue('bell', { deg: 10 + k * 2 });
        const s = W.shards[i];
        W.seatLight.position.set(s.center[0], s.center[1], 0.8); W.seatLight.intensity = 1.5;
        if (W.sparks && !W.lowPower) W.sparks.emit({ x: s.center[0], y: s.center[1], z: 0.1 }, 8, { color: 0xffe0a0, size: [0.01, 0.025], speed: [0.2, 0.6], gravity: 0.3, life: [0.5, 1.0], alpha: 0.8 });
        // the crack round it closes in gold: a few sparks along its edge
        if (W.sparks && !reduced()) {
          const pts = D.shards[i].points, step = Math.max(1, Math.floor(pts.length / (W.lowPower ? 6 : 12)));
          for (let k = 0; k < pts.length; k += step) {
            const a = pts[k], b = pts[(k + 1) % pts.length], u = Math.random();
            W.sparks.emit({ x: gx(a[0] + (b[0] - a[0]) * u), y: gy(a[1] + (b[1] - a[1]) * u), z: 0.06 }, 1, { color: 0xffd877, size: [0.008, 0.02], speed: [0.02, 0.12], up: [0.02, 0.12], spread: 0.02, gravity: 0.05, life: [0.5, 1.1], alpha: 0.95 });
          }
        }
      }
      function touchArch(i) {
        if (part() !== 3 || (cine && cine.active)) return;
        if (i >= 5) {
          if (!cue('wrong') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
          archFeedback('That is a door, in the lower row. The loggia is the upper row of five arches, above the doors.', 'error');
          view.archFlash[i] = performance.now();
          if (archHints) archHints.fail();
          render();
          return;
        }
        const c = counted();
        if (c.indexOf(i) >= 0) { archFeedback('Already counted: ' + c.length + ' of five.', ''); return; }
        c.push(i);
        set(KEYS.arches, JSON.stringify(c));
        view.archFlash[i] = performance.now();
        cue('bell', { deg: 12 + c.length * 2 });
        if (c.length < 5) { archFeedback(['One', 'Two', 'Three', 'Four'][c.length - 1] + ' of five!', 'ok'); render(); return; }
        speakName();
      }
      // the fifth arch: the glass speaks the name of the house; then the brass sun of the crest comes loose (the Meridian Dial)
      const NAME_READ = 7.2;   // seconds the name is read (it turns the right way round at 4 s) before the dial is given
      function speakName() {
        view.nameT = performance.now(); view.nameRung = false;
        archFeedback('Five! The glass speaks.', 'ok');
        cue('reveal');
        if (!cue('win') && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        react('wonder'); aureliaDoes('nod');
        subtitle('Letters of light rise under the house, backwards. Then they turn round.', 6, 'act');
        say('A name, in light! Aurelia reads it twice.');
        render();
        view.endTimers.push(setTimeout(giveDial, reduced() || !W ? 1200 : NAME_READ * 1000));
      }
      const dialReady = () => part() === 4 && (!view.nameT || reduced() || !W || performance.now() - view.nameT > NAME_READ * 1000 - 50);
      function giveDial() {
        if (modal.style.display === 'none' || part() !== 4) return;
        cue('paper');
        subtitle('The brass sun of the crest comes loose: a dial with one loose needle.', 5, 'act');
        say('The brass sun is a dial! Its needle is loose.');
        talk({ who: 'Aurelia', text: 'Set the True Bearing your page prints beside its little dial. Then let it rest.' }, 's28-dial-given');
        render();
        if (el.dialFace && !view.hands && !('ontouchstart' in window)) { try { el.dialFace.focus({ preventScroll: true }); } catch (e) {} }
      }

      // ---- Act III, the Meridian Dial: drag the needle round (relative), ⟲ ⟳ one degree (hold to run), or the arrow keys ----
      const norm = (a) => ((a % 360) + 360) % 360;
      const offBy = (a) => { const d = Math.abs(norm(a) - TRUE_BEARING); return Math.min(d, 360 - d); };
      function dialInit() {
        const v = parseFloat(get(KEYS.dial));
        dial.ang = isDone() ? TRUE_BEARING : isFinite(v) ? norm(v) : DIAL_FROM;
        dial.state = isDone() ? 'home' : '';
      }
      const dialLive = () => modal.style.display !== 'none' && part() === 4 && dialReady() && !(cine && cine.active) && dial.state !== 'home';
      function dialTurn(by) {
        if (!dialLive()) return;
        clearTimeout(dial.idleTimer); clearTimeout(dial.listenTimer);
        dial.state = ''; dial.sagT = 0;
        dial.ang = norm(dial.ang + by);
        set(KEYS.dial, dial.ang.toFixed(1));
        if (Math.abs(by) >= 1 && Math.round(dial.ang) % 2 === 0) cue('tick', { v: 0.03 });
        paintDial();
        if (!dial.drag && !dial.repeat) dialRest();
      }
      // she has let go: when it has lain still a breath, the dial listens (the same 1.4 s for every angle), then it settles or sags
      function dialRest() {
        clearTimeout(dial.idleTimer); clearTimeout(dial.listenTimer);
        if (!dialLive()) return;
        dial.idleTimer = setTimeout(() => {
          if (!dialLive() || dial.drag || dial.repeat) return;
          dial.state = 'listen'; paintDial();
          dial.listenTimer = setTimeout(() => {
            if (!dialLive() || dial.drag || dial.repeat || dial.state !== 'listen') return;
            if (offBy(dial.ang) <= 1) dialHome();
            else dialSag();
          }, 1400);
        }, 600);
      }
      function dialSag() {
        dial.state = 'sag';
        set(KEYS.dialMisses, String(num(KEYS.dialMisses) + 1));
        // the loose needle sinks a little towards the bottom of the dial, whichever way that is: it tells nothing of the bearing
        const a = norm(dial.ang), down = a < 180 ? 1 : -1;
        dial.ang = norm(a + down * Math.min(6, Math.abs(180 - a))); dial.sagT = performance.now();
        set(KEYS.dial, dial.ang.toFixed(1));
        if (!cue('wrong') && sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        dialFeedback('It sank: ' + (Math.round(norm(a)) % 360) + '° is not the True Bearing on your page. Turn the needle again, then let go.', 'error');
        view.wrongT = performance.now();
        if (dialHints) dialHints.fail();
        react('worry');
        const m = num(KEYS.dialMisses);
        if (m === 1) talk({ who: 'Hermes', text: 'Not there. Read the True Bearing beside the little dial on your page.' }, 's28-dial-miss1');
        if (m === 3) talk({ who: 'Aurelia', text: 'Watch the number under the dial. Each small mark is 2°.' }, 's28-dial-miss3');
        render();
        const t0 = dial.sagT;
        setTimeout(() => { if (dial.sagT === t0 && dial.state === 'sag') { dial.state = ''; paintDial(); } }, 1100);
      }
      function dialHome() {
        dial.ang = TRUE_BEARING; dial.state = 'home'; dial.lockT = performance.now();
        set(KEYS.dial, String(TRUE_BEARING));
        cue('bell', { f: 1046, v: 0.1, len: 2.2 });
        setTimeout(paintDial, 3600);
        completeStation();
      }

      function completeStation() {
        set(KEYS.done, 'true');
        if (typeof window.addRelicToInventory === 'function') { window.addRelicToInventory('mirror_fragment_9'); window.addRelicToInventory('meridian_dial'); }
        dialFeedback('It clicks home and holds. The dial is set!', 'ok');
        cue('reveal');
        if (!cue('win') && sfx && sfx.playCelestialChime) sfx.playCelestialChime();
        react('wonder'); aureliaDoes('nod');
        talk({ who: 'Hermes', text: 'It holds! And the light on the road has stopped.' }, 's28-dial-home');
        justWon = true;
        render();
        if (typeof window.updatePathTabsUI === 'function') window.updatePathTabsUI();
        subtitle('The needle clicks home. Far up the mountain road, the small light stands still.', 5, 'act');
        say('It points north through the mountains, as the page said.');
        if (modal.style.display === 'none') { showMirror(); return; }
        justSet = true;
        clearTimeout(rewardTimer);
        if (W && cine && !reduced()) {
          view.endTimers.push(setTimeout(() => {
            if (modal.style.display === 'none' || !isDone()) return;
            view.film = 'close'; paintDial();
            cine.start(closingShots(), () => { view.film = ''; showIntercept(false); showReward(); });
          }, 3600));   // the needle holds for a breath, then the film
        } else {
          showIntercept(true);
          rewardTimer = setTimeout(showReward, 2600);
        }
      }
      function showIntercept(on) {
        if (!el.intercept) return;
        if (on) { if (el.interceptText) el.interceptText.textContent = INTERCEPT; el.intercept.hidden = false; void el.intercept.offsetWidth; el.intercept.classList.add('is-on'); cue('crack', { v: 0.04 }); }
        else { el.intercept.classList.remove('is-on'); el.intercept.hidden = true; }
      }
      let justSet = false, justWon = false, rewardTimer = 0;

      // ---- The reward ----
      const reward = window.EclipseReward ? window.EclipseReward.create({
        modal, label: 'Your reward for the Stage of the Mirror Speaker', className: 'mstage-reward',
        back: () => el.done, onRelic: () => { justWon = false; },
        cue: () => { if (!cue('shimmer', { deg: 28 }) && sfx && sfx.playCelestialChime) sfx.playCelestialChime(); },
        onWire: () => leaveForWire()
      }) : null;
      function rewardMap() {
        const pts = (list) => list.map((p) => p[0].toFixed(0) + ',' + p[1].toFixed(0)).join(' ');
        let s = '<svg viewBox="50 70 500 700" style="width:100%;max-width:240px;display:block;margin:0 auto" role="img" aria-label="The mirror of Tower III, whole: nine pieces, from Gap I at the top right round to Gap IX">'
          + '<defs><linearGradient id="mstage-rw-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a2a18"/><stop offset="0.6" stop-color="#2a1430"/><stop offset="1" stop-color="#120a1c"/></linearGradient></defs>';
        const at = photoAt(0, true), A = D.arch;
        if (at) {   // the photograph of the whole glass, under the nine outlines
          s += '<clipPath id="mstage-rw-arch"><path d="M ' + A.left + ' ' + A.cy + ' A ' + A.r + ' ' + A.r + ' 0 0 1 ' + A.right + ' ' + A.cy + ' L ' + A.right + ' ' + A.bottom + ' L ' + A.left + ' ' + A.bottom + ' Z"/></clipPath>'
            + '<image href="' + at.href + '" x="' + at.x + '" y="' + at.y + '" width="' + at.width + '" height="' + at.height + '" preserveAspectRatio="none" clip-path="url(#mstage-rw-arch)"/>';
        }
        D.shards.forEach((sh, i) => { s += '<polygon class="mstage-rw-shard" style="--t:' + (1.0 + i * 0.16).toFixed(2) + 's" points="' + pts(sh.points) + '" fill="' + (at ? 'none' : 'url(#mstage-rw-glass)') + '" stroke="#f7dc8c" stroke-width="2.5"/>'; });
        if (!at) D.facade.forEach((pl) => { s += '<polyline points="' + pts(pl) + '" fill="none" stroke="#f6e3b0" stroke-width="1.6" stroke-linecap="round"/>'; });
        D.shards.forEach((sh) => { s += '<text x="' + sh.center[0].toFixed(0) + '" y="' + (sh.center[1] + 8).toFixed(0) + '" text-anchor="middle" font-family="Cinzel, serif" font-size="24" fill="#fde68a" opacity="0.9">' + sh.roman + '</text>'; });
        return s + '</svg>';
      }
      function showReward() {
        clearTimeout(rewardTimer);
        if (!reward || !isDone() || modal.style.display === 'none') return;
        const misses = num(KEYS.misses), arches = num('order_hint_s28-arches_fails'), roses = num(KEYS.symMisses), sags = num(KEYS.dialMisses);
        const notes = [frameHints, symHints, archHints, dialHints].reduce((a, h) => a + (h ? h.level() : 0), 0);
        const started = num(KEYS.start);
        const mins = started ? Math.max(1, Math.round((Date.now() - started) / 60000)) : 0;
        reward.show({
          kicker: 'Station 28 · The Stage of the Mirror Speaker', title: 'The Mirror Is Whole',
          sub: 'Silvia laid the eight pieces back from memory, answered the Mirror Speaker as her mirror until the ninth was whole, counted the five arches of the loggia, and set the Meridian Dial to the bearing of her page.',
          mapLabel: 'The mirror of Tower III', map: rewardMap(), word: spoken(),
          stats: [[misses, 'piece that slid back', 'pieces that slid back'], [roses, 'rose out of symmetry', 'roses out of symmetry'], [arches, 'door counted by mistake', 'doors counted by mistake'], [sags, 'time the needle sank', 'times the needle sank'], [notes, 'note from Hermes', 'notes from Hermes']].concat(mins ? [[mins, 'minute on the stage', 'minutes on the stage']] : []),
          flawless: misses === 0 && roses === 0 && arches === 0 && sags === 0 && notes === 0 ? '✦ Nine pieces, three rounds, five arches, one bearing: not one mistake ✦' : '',
          relics: [
            { id: 'mirror_fragment_9', img: './assets/items/item_mirror_fragment_9.png', name: 'Fragment IX', desc: 'The last ninth of the mirror of Tower III', isNew: justWon },
            { id: 'meridian_dial', img: './assets/items/item_meridian_dial.png', name: 'The Meridian Dial', desc: 'From the crest of the frame · its needle at 354°', isNew: justWon }
          ],
          blocks: [
            { label: 'In the glass', lines: ['A great house in the snow, at night, its middle door open and full of light.', 'Far behind it, on a mountain road, a small light, climbing.'] },
            { label: 'On the line, from nobody', lines: ['“…the glass has spoken, and the key has heard it… leave a lamp at every turn of the road.”'] },
            { label: 'On the crest of the frame', lines: ['The brass sun came loose in Aurelia’s hand: a dial, its needle set by your hand to 354°.'] }
          ].concat(sealShown() ? [{ label: 'The satchel lent', lines: ['The Order’s scarlet seal, shown to the woman in the side mirror. She bowed to it, and it went back into the satchel.'] }] : []),
          next: 'Next · Hermes on the Field Wire', stay: 'Stay on the stage'
        });
      }
      function leaveForWire() {
        justSet = false;
        closeModal();
        const go = () => {
          if (typeof window.switchMapPath === 'function') window.switchMapPath('stage', true);
          else if (window.StageMirror && typeof window.StageMirror.refresh === 'function') window.StageMirror.refresh();
          const wireTab = document.querySelector('[data-view="view-field-wire"]');
          if (wireTab) wireTab.click();
          if (typeof window.showDesertToast === 'function') window.showDesertToast('✦ The mirror of Tower III is whole ✦ Hermes is waiting for you on the Field Wire.');
        };
        if (justWon && typeof window.openItemAcquiredModal === 'function') {
          justWon = false;
          setTimeout(() => window.openItemAcquiredModal(relicItem('mirror_fragment_9'), () => setTimeout(() => window.openItemAcquiredModal(relicItem('meridian_dial'), go), 200)), 260);
        } else go();
      }
      function applyVictory() {
        if (el.name && !el.name.textContent) el.name.textContent = spoken();
        if (el.victoryText) el.victoryText.textContent = 'Silvia laid the eight pieces she had carried back into the great frame, each in the gap of the room that gave it, and the ninth, which she made with the Mirror Speaker, hand answering hand, last of all. The whole glass showed a house in the snow. She counted the five arches of its loggia, the glass spoke its name, and she set the needle of the Meridian Dial to the bearing of her page.';
      }

      // ---- The stage in 3D. The glass: one data unit is S metres; the frame stands at z = 0, the glass's foot at GY ----
      const P = window.EclipsePaint, SC = window.EclipseScenery;
      const S = 0.0052, GY = 1.35;
      const gx = (x) => (x - 300) * S, gy = (y) => GY + (750 - y) * S;
      const R = D.arch.r * S, CY = gy(D.arch.cy);
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      const ease = (u) => u * u * (3 - 2 * u);
      const faceYaw = (dx, dz) => Math.atan2(dx, dz);
      const LEDGE = { y: 0.55, z: 0.84, tilt: -0.62 };
      const SLOT = { w: 0.6, h: 0.52 };   // the room each piece has on the velvet
      const LAY = [0.7, -0.95, 1.2, -0.5, 0.85, -1.25, 0.45, -0.75, 0.55];   // how each piece lies turned on the velvet (it turns to fit over a gap)
      const MIRROR_R = { x: 3.3, z: 0.3, yaw: -0.55 };
      const HERMES_AT = [-1.95, 2.75], AURELIA_AT = [1.95, 2.85];
      // where a piece lies on the velvet (ledge space): two rows of four, and the ninth in the middle
      const slotOf = (pi) => { const k = TRAY.indexOf(pi); return k < 0 ? [0, 0] : [-1.035 + (k % 4) * 0.69, k < 4 ? 0.3 : -0.3]; };
      const climbAt = (now) => {
        const h = healAmount(now);
        const u = isDone() && !view.nameT ? 0.62 : clamp(0.05 + (view.healT && !reduced() ? (now - view.healT) / 1000 / 70 : 0.55), 0, 0.82);
        const segs = ROAD.length - 1, f = u * segs, i = Math.min(segs - 1, Math.floor(f)), t = f - i;
        return { x: ROAD[i][0] + (ROAD[i + 1][0] - ROAD[i][0]) * t, y: ROAD[i][1] + (ROAD[i + 1][1] - ROAD[i][1]) * t, h, f };
      };
      // The healing takes its time: after the ninth piece sets, gold runs along the nine cracks from the impact out to the frame, and
      // the whole picture follows the gold out (a masked sweep: under a thin line of gold each glimpse gives way to its part of the
      // one picture, never both at once); then the cracks fade (healAmount: 0 until the sweep reaches the frame, 1 when they are gone).
      // (reach: the front's radius between the cracks, where it is slowest; it has filled the arch to its corners when it gets there)
      const HEAL = { gold0: 0.35, gold: 2.8, goldReach: 360, sweep0: 1.0, sweep: 4.0, reach: 510, bloom: 1.0 };
      const healEnd = HEAL.sweep0 + HEAL.sweep;
      function healAmount(now) {
        if (setCount() < 9) return 0;
        if (!view.healT || reduced()) return 1;
        return clamp((((now || performance.now()) - view.healT) / 1000 - healEnd) / HEAL.bloom, 0, 1);
      }
      // how far from the impact (data units) the gold has run along the cracks, and the whole picture has come through
      function healFront(now) {
        if (setCount() < 9) return { gold: 0, pic: 0, e: 0 };
        if (!view.healT || reduced()) return { gold: 1e4, pic: 1e4, e: 99 };
        const e = (now - view.healT) / 1000;
        return { gold: HEAL.goldReach * ease(clamp((e - HEAL.gold0) / HEAL.gold, 0, 1)), pic: HEAL.reach * ease(clamp((e - HEAL.sweep0) / HEAL.sweep, 0, 1)), e };
      }
      // her hand: how large a piece is while she carries it, how high over the velvet, how far before the glass
      const K_HAND = 0.6, K_FIT = 0.94, CARRY_LIFT = 0.2, GLASS_Z = 0.24, TOUCH_UP = 58;
      const lerp = (a, b, u) => a + (b - a) * u;
      const smooth = (a, b, v) => ease(clamp((v - a) / (b - a), 0, 1));
      const hand = { q: null, sticky: false, id: null, touch: false, tapDrop: false, x: 0, y: 0, downX: 0, downY: 0, downT: 0, moved: false, lift: 0, fit: 0, gap: -1, tx: 0, ty: 0, tvx: 0, tvy: 0, grab: null, target: null, prev: null, vel: null };
      // a finger carries the piece a little above itself, so she sees it; but a piece set down with a second tap goes where she taps
      const handUp = () => (hand.touch && !hand.tapDrop ? TOUCH_UP : 0);

      // ---- Lines of gold that keep their width on the page (a plain WebGL line is one pixel wide, too thin to read as gold) ----
      // fatLine(T, pts, closed, o): a ribbon along the points (local space), o.px wide in CSS pixels whatever the camera does, with a
      // soft halo (o.glow, additive) as a child. o.dist: a value per point (the cracks: how far from the impact) for a front of light
      // that travels along it (uFront: lit up to there, uDim: the share of light beyond it, uHot: a white-hot head at the front).
      // material.color and material.opacity work as on a LineBasicMaterial. RES: the size of the canvas in CSS pixels.
      const RES = { value: null };
      const LINE_VERT = 'attribute vec3 aPrev; attribute vec3 aNext; attribute float aSide; attribute float aDist; uniform float uPx; uniform vec2 uRes; varying float vSide; varying float vDist;\n'
        + 'vec2 scr(vec4 c) { return c.xy / c.w * uRes * 0.5; }\n'
        + 'void main() { mat4 m = projectionMatrix * modelViewMatrix; vec4 c = m * vec4(position, 1.0);\n'
        + '  vec2 a = scr(m * vec4(aPrev, 1.0)), b = scr(c), d = scr(m * vec4(aNext, 1.0)), t1 = b - a, t2 = d - b;\n'
        + '  vec2 s1 = length(t1) > 1e-4 ? normalize(t1) : vec2(0.0), s2 = length(t2) > 1e-4 ? normalize(t2) : vec2(0.0);\n'
        + '  vec2 t = s1 + s2; t = length(t) > 1e-4 ? normalize(t) : (length(s1) > 0.0 ? s1 : vec2(1.0, 0.0));\n'
        + '  vec2 n = vec2(-t.y, t.x), sn = length(s1) > 0.0 ? vec2(-s1.y, s1.x) : n;\n'
        + '  float mi = 1.0 / max(0.55, abs(dot(n, sn)));\n'
        + '  c.xy += n * aSide * uPx * mi * 2.0 / uRes * c.w; vSide = aSide; vDist = aDist; gl_Position = c; }';
      const LINE_FRAG = 'uniform vec3 uColor; uniform float uOpacity; uniform float uSoft; uniform float uFront; uniform float uDim; uniform float uHot; varying float vSide; varying float vDist;\n'
        + 'void main() { float x = abs(vSide);\n'
        + '  float a = uSoft > 0.5 ? (1.0 - x) * (1.0 - x) : 1.0 - smoothstep(0.45, 1.0, x);\n'
        + '  float lit = mix(uDim, 1.0, smoothstep(uFront + 5.0, uFront - 5.0, vDist));\n'
        + '  float head = uHot * exp(-pow((uFront - vDist) / 12.0, 2.0));\n'
        + '  gl_FragColor = vec4(mix(uColor, vec3(1.0, 0.97, 0.88), clamp(head, 0.0, 1.0)), a * uOpacity * clamp(lit + head, 0.0, 1.0));\n'
        + '  #include <encodings_fragment>\n}';
      function lineMat(T, color, opacity, px, soft) {
        const u = { uColor: { value: new T.Color(color) }, uOpacity: { value: opacity }, uPx: { value: px }, uRes: RES, uSoft: { value: soft ? 1 : 0 }, uFront: { value: 1e6 }, uDim: { value: 1 }, uHot: { value: 0 } };
        const m = new T.ShaderMaterial({ uniforms: u, vertexShader: LINE_VERT, fragmentShader: LINE_FRAG, transparent: true, depthWrite: false, side: T.DoubleSide, blending: soft ? T.AdditiveBlending : T.NormalBlending });
        m.color = u.uColor.value;
        Object.defineProperty(m, 'opacity', { get: () => u.uOpacity.value, set: (v) => { u.uOpacity.value = v; }, configurable: true });
        return m;
      }
      function fatLine(T, pts, closed, o) {
        const n = pts.length, segs = closed ? n : n - 1;
        const pos = new Float32Array(n * 6), prv = new Float32Array(n * 6), nxt = new Float32Array(n * 6), side = new Float32Array(n * 2), dist = new Float32Array(n * 2), idx = [];
        for (let i = 0; i < n; i++) {
          const p = pts[i], a = pts[i > 0 ? i - 1 : closed ? n - 1 : i], b = pts[i < n - 1 ? i + 1 : closed ? 0 : i];
          for (let s = 0; s < 2; s++) {
            const k = i * 2 + s;
            pos.set([p.x, p.y, p.z], k * 3); prv.set([a.x, a.y, a.z], k * 3); nxt.set([b.x, b.y, b.z], k * 3);
            side[k] = s ? 1 : -1; dist[k] = o.dist ? o.dist[i] : 0;
          }
        }
        for (let k = 0; k < segs; k++) { const a = k * 2, b = ((k + 1) % n) * 2; idx.push(a, a + 1, b, a + 1, b + 1, b); }
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('aPrev', new T.BufferAttribute(prv, 3)); geo.setAttribute('aNext', new T.BufferAttribute(nxt, 3));
        geo.setAttribute('aSide', new T.BufferAttribute(side, 1)); geo.setAttribute('aDist', new T.BufferAttribute(dist, 1)); geo.setIndex(idx);
        const core = new T.Mesh(geo, o.mat || lineMat(T, o.color, o.opacity == null ? 1 : o.opacity, o.px || 2.4, false));
        core.frustumCulled = false;
        if (o.glow !== false) { const g = new T.Mesh(geo, o.glowMat || lineMat(T, o.glowColor || 0xffb84a, 0, o.glowPx || 7, true)); g.frustumCulled = false; core.add(g); core.userData.glow = g; }
        return core;
      }

      // ---- The Mirror Speaker kneels to lay the ninth piece: one bend for every part of her, and for her depth-only copy ----
      // In her own space (feet at 0, facing -z) she sinks at the hip, her robe gathering on the floor, and bows over her hands.
      const KNEEL = { hip: 0.95, drop: 0.36, bow: 0.9, spine: 0.35 };
      const KNEEL_GLSL = 'uniform float uKneel; uniform mat4 uToRoot; uniform mat4 uFromRoot;\n'
        + 'vec3 kneelBend(vec3 p) { float k = uKneel; if (k <= 0.0) return p; float h0 = ' + KNEEL.hip.toFixed(3) + ';\n'
        + '  if (p.y < h0) { float u = clamp(p.y / h0, 0.0, 1.0), pool = 1.0 + 0.2 * k * (1.0 - u); return vec3(p.x * pool, p.y - ' + KNEEL.drop.toFixed(3) + ' * k * u, p.z * pool); }\n'
        + '  float a = -' + KNEEL.bow.toFixed(3) + ' * k * smoothstep(h0, h0 + ' + KNEEL.spine.toFixed(3) + ', p.y), dy = p.y - h0;\n'
        + '  return vec3(p.x, h0 - ' + KNEEL.drop.toFixed(3) + ' * k + dy * cos(a) - p.z * sin(a), dy * sin(a) + p.z * cos(a)); }\n';
      function kneelPoint(v, k) {   // the same bend, for a point (the piece in her hands)
        if (k <= 0) return v;
        const h0 = KNEEL.hip;
        if (v.y < h0) { const u = clamp(v.y / h0, 0, 1), pool = 1 + 0.2 * k * (1 - u); v.x *= pool; v.z *= pool; v.y -= KNEEL.drop * k * u; return v; }
        const a = -KNEEL.bow * k * smooth(h0, h0 + KNEEL.spine, v.y), dy = v.y - h0, z = v.z;
        v.y = h0 - KNEEL.drop * k + dy * Math.cos(a) - z * Math.sin(a); v.z = dy * Math.sin(a) + z * Math.cos(a);
        return v;
      }
      // her gesture in the side mirror, seconds after the eighth piece set: she stands, kneels, lays the piece, rises
      const kneelAt = (e) => (e < 1.3 ? 0 : e < 2.6 ? ease((e - 1.3) / 1.3) : e < 3.4 ? 1 : e < 4.7 ? 1 - ease((e - 3.4) / 1.3) : 0);
      const LAID_AT = 2.95;   // the moment the piece leaves her hands for the floor of the glass
      const SPEAK_CALM = 4.0;   // with reduced motion: how long the side mirror is shown (a cut there and back), her pose still

      function buildWorld() {
        const T = window.THREE;
        if (!T || !P || !SC || !el.canvas) return null;
        RES.value = new T.Vector2(el.canvas.clientWidth || 800, el.canvas.clientHeight || 450);
        let renderer;
        try { renderer = new T.WebGLRenderer({ canvas: el.canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return null; }
        const lowPower = (navigator.hardwareConcurrency || 4) <= 4;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.75));
        renderer.outputEncoding = T.sRGBEncoding;
        if (T.ReinhardToneMapping) { renderer.toneMapping = T.ReinhardToneMapping; renderer.toneMappingExposure = 1.1; }
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        renderer.localClippingEnabled = true;
        const scene = new T.Scene();
        scene.background = new T.Color(0x040308);
        scene.fog = new T.Fog(0x040308, 15, 42);
        const camera = new T.PerspectiveCamera(42, 16 / 10, 0.03, 120);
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
        const flameMap = SC.tex.flame();
        const flames = [];
        const flame = (x, y, z, s, parent) => { const f = new T.Sprite(new T.SpriteMaterial({ map: flameMap, color: 0xffc070, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); f.scale.set(0.07 * s, 0.14 * s, 1); f.position.set(x, y, z); (parent || scene).add(f); flames.push({ f, s, ph: flames.length * 1.7 }); return f; };
        const put = new T.Object3D();
        const many = (geo, mat, list, shadow) => {   // list of [x, y, z, yaw]
          const m = new T.InstancedMesh(geo, mat, list.length);
          list.forEach((q, i) => { put.position.set(q[0], q[1], q[2]); put.rotation.set(0, q[3] || 0, 0); put.updateMatrix(); m.setMatrixAt(i, put.matrix); });
          m.instanceMatrix.needsUpdate = true; m.castShadow = !!shadow; m.receiveShadow = true; scene.add(m);
          return m;
        };
        const giltKit = SC.tex.metal('gilt', 28), brassKit = SC.tex.metal('brass', 28);
        const gilt = paint({ map: giltKit.map, color: 0xe0b254, metalness: 0.88, roughness: 0.24, emissive: 0x1a0e02, envMapIntensity: 1.0 }, 0xffe0a0, 0.5);
        const giltDark = paint({ map: brassKit.map, color: 0x946822, metalness: 0.84, roughness: 0.34, emissive: 0x0c0602, envMapIntensity: 0.9 }, 0xffd890, 0.3);
        const velvet = paint({ map: rep(SC.tex.velvet(0x7c1424, 28), 2, 4), color: 0xb4283c, side: T.DoubleSide, roughness: 0.9 }, 0xff9a80, 0.22);
        const damaskBoxMat = paint({ map: rep(SC.tex.damask(0x46101c, 0xc8a050, 28), 2, 1), color: 0x823c46, roughness: 0.66 });
        const darkWood = paint({ map: rep(SC.tex.wood(0x2a140c, 28), 2, 1), color: 0x361d14, roughness: 0.66 });

        // ---- Light: a warm spot from the flies on the frame, the footlights, a cold breath from the back of the stage ----
        scene.add(new T.HemisphereLight(0x50527e, 0x140a08, 0.3));
        const spot = new T.SpotLight(0xffe2b4, 2.1, 24, 0.46, 0.6, 1.3);
        spot.position.set(0.8, 9.6, 7.2); spot.target.position.set(0, 2.4, 0.4);
        spot.castShadow = true; spot.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048); spot.shadow.bias = -0.0004;
        spot.shadow.camera.near = 4; spot.shadow.camera.far = 22;
        scene.add(spot); scene.add(spot.target);
        const back = new T.DirectionalLight(0x6a78d0, 0.32); back.position.set(-5, 7, -6); scene.add(back);
        const footLights = (lowPower ? [0] : [-1.7, 1.7]).map((x) => { const l = new T.PointLight(0xffb060, 0.85, 7.5, 1.6); l.position.set(x, 0.35, 3.25); scene.add(l); return l; });
        const seatLight = new T.PointLight(0xffe6a0, 0, 4.5, 1.6); seatLight.position.set(0, 3, 0.8); scene.add(seatLight);

        // ---- The boards, the apron and the footlights ----
        const wood = rep(SC.tex.wood(0x5a3a26, 28), 4, 3);
        const boards = new T.Mesh(new T.PlaneGeometry(13.6, 8.2), paint({ map: wood, color: 0x6a4630 }));
        boards.rotation.x = -Math.PI / 2; boards.position.set(0, 0, -0.5); boards.receiveShadow = true; scene.add(boards);
        solid(new T.BoxGeometry(13.6, 0.14, 0.16), darkWood, 0, -0.06, 3.62);
        solid(new T.BoxGeometry(13.6, 1.2, 0.1), paint({ color: 0x2a0e12 }), 0, -0.66, 3.66).castShadow = false;
        solid(new T.BoxGeometry(13.6, 0.06, 0.12), gilt, 0, -0.12, 3.7).castShadow = false;
        const pit = new T.Mesh(new T.PlaneGeometry(16, 12), new T.MeshBasicMaterial({ color: 0x050306 }));
        pit.rotation.x = -Math.PI / 2; pit.position.set(0, -1.25, 9.6); scene.add(pit);
        const hoodGeo = new T.CylinderGeometry(0.1, 0.13, 0.12, 12, 1, true, 0, Math.PI);
        const hoods = [];
        for (let x = -4.5; x <= 4.51; x += 0.75) { hoods.push([x, 0.06, 3.46, Math.PI]); flame(x, 0.1, 3.42, 0.8); }
        many(hoodGeo, giltDark, hoods, false);

        // ---- The proscenium: ashlar stone & Corinthian columns, gilded entablature, Venetian velvet drapes ----
        const stoneMat = paint({ map: rep(SC.tex.ashlar(28, 6, 3, [142, 126, 122]), 2, 2), color: 0x806e6c, roughness: 0.8, envMapIntensity: 0.55 }, 0xffd8a0, 0.12);
        [-1, 1].forEach((sd) => {
          try {
            const col = SC.props.column(paint, stoneMat, { height: 6.4, seed: 28 + sd });
            col.position.set(sd * 5.35, 0, 3.15); col.scale.set(1.15, 1, 1.15);
            col.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
            scene.add(col);
          } catch (e) { solid(new T.CylinderGeometry(0.36, 0.42, 6.6, 20), stoneMat, sd * 5.35, 3.3, 3.15); }
          solid(new T.BoxGeometry(1.05, 0.36, 1.05), gilt, sd * 5.35, 6.78, 3.15);
          const vol = solid(new T.TorusGeometry(0.2, 0.06, 8, 16), gilt, sd * 5.35, 6.6, 3.7); vol.castShadow = false;
          // a side drape, hanging in deep folds
          const geo = new T.PlaneGeometry(1.5, 7.0, 30, 2), pa = geo.attributes.position;
          for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i); pa.setZ(i, Math.sin((x + 0.75) * Math.PI * 4.5) * 0.11 * (0.8 + 0.2 * Math.sin(y))); }
          geo.computeVertexNormals();
          const drape = solid(geo, velvet, sd * 4.15, 3.5, 2.85); drape.castShadow = true;
          const tie = solid(new T.TorusGeometry(0.18, 0.04, 8, 16), gilt, sd * 3.5, 2.2, 2.95); tie.castShadow = false;
          const tassel = solid(new T.ConeGeometry(0.06, 0.22, 10), gilt, sd * 3.5, 1.95, 3.0); tassel.castShadow = false;
        });
        solid(new T.BoxGeometry(12.2, 0.95, 0.75), stoneMat, 0, 7.4, 3.15);
        solid(new T.BoxGeometry(12.4, 0.12, 0.85), gilt, 0, 6.93, 3.15).castShadow = false;
        solid(new T.BoxGeometry(12.6, 1.8, 0.5), paint({ color: 0x2a0c12 }), 0, 8.75, 3.2);
        const valance = new T.Mesh(new T.PlaneGeometry(9.0, 0.9, 40, 1), velvet);
        { const pa = valance.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(pa.getX(i) * 7) * 0.04); valance.geometry.computeVertexNormals(); }
        valance.position.set(0, 6.0, 2.95); scene.add(valance);
        const swagGeo = new T.TorusGeometry(0.9, 0.17, 10, 28, Math.PI);
        [-2.7, -0.9, 0.9, 2.7].forEach((x) => { const s = solid(swagGeo, velvet, x, 5.98, 3.0); s.rotation.z = Math.PI; s.scale.set(1, 0.62, 0.7); });
        [-3.6, -1.8, 0, 1.8, 3.6].forEach((x) => { solid(new T.SphereGeometry(0.07, 10, 8), gilt, x, 5.66, 3.08).castShadow = false; solid(new T.ConeGeometry(0.06, 0.26, 10), gilt, x, 5.48, 3.08).castShadow = false; });
        // the walls of the house round the opening
        [-1, 1].forEach((sd) => solid(new T.BoxGeometry(4, 10, 0.4), paint({ color: 0x1c0a0e }), sd * 7.9, 4, 3.4).castShadow = false);

        // ---- The back of the stage: a painted night drop, wing flats, fly ropes with their sandbags, two candelabra ----
        const drop = new T.Mesh(new T.PlaneGeometry(14, 10), paint({ map: P.canvasTex(512, 384, (g, w, h) => {
          const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0a0c22'); gr.addColorStop(0.7, '#1a1c3a'); gr.addColorStop(1, '#2a2238');
          g.fillStyle = gr; g.fillRect(0, 0, w, h);
          let s = 9; const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
          for (let i = 0; i < 26; i++) { const x = r() * w, y = h * (0.15 + r() * 0.5), rr = 30 + r() * 60, c = g.createRadialGradient(x, y, 2, x, y, rr); c.addColorStop(0, 'rgba(90,96,150,0.18)'); c.addColorStop(1, 'rgba(90,96,150,0)'); g.fillStyle = c; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
          for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(230,230,255,' + (0.2 + r() * 0.5).toFixed(2) + ')'; g.fillRect(r() * w, r() * h * 0.7, 1.5, 1.5); }
        }), color: 0xffffff }));
        drop.position.set(0, 4.6, -3.7); drop.receiveShadow = true; scene.add(drop);
        const flatMat = paint({ map: rep(SC.tex.cloth(0x2a2234, 0x241c2e, 1, 31), 1, 2), color: 0x6a6070, side: T.DoubleSide });
        [-1, 1].forEach((sd) => [-2.6, -0.7].forEach((z, j) => { const f = solid(new T.BoxGeometry(1.7, 6.2, 0.06), flatMat, sd * (4.55 - j * 0.15), 3.1, z); f.rotation.y = sd * 0.25; }));
        const ropeMat = paint({ color: 0x8a7a5a });
        const sackMat = paint({ map: SC.tex.cloth(0x6a5a40, 0x5a4a34, 1, 33), color: 0x9a8a6a });
        const ropes = [];
        [[-3.95, -1.6], [-4.15, -2.9], [3.95, -1.6], [4.15, -2.9]].forEach(([x, z], i) => {
          try { const rp = SC.rope(ropeMat, [x, 10.5, z], [x, 1.35 + (i % 2) * 0.5, z], { segments: 8, radius: 0.013, slack: 1.0 }); scene.add(rp); ropes.push(rp); } catch (e) { /* no rope */ }
          const sack = solid(new T.SphereGeometry(0.2, 12, 10), sackMat, x, 1.2 + (i % 2) * 0.5, z); sack.scale.set(1, 1.3, 1);
        });
        // Turned Venetian baroque 3-branch candelabra flanking the frame
        const candStem = new T.LatheGeometry([[0.001, 0], [0.22, 0], [0.2, 0.05], [0.12, 0.09], [0.06, 0.18], [0.036, 0.55], [0.08, 0.72], [0.036, 0.92], [0.048, 1.25], [0.09, 1.38], [0.035, 1.46], [0.001, 1.47]].map((q) => new T.Vector2(q[0], q[1])), 18);
        const candBob = new T.LatheGeometry([[0.001, 0], [0.055, 0], [0.068, 0.025], [0.04, 0.035], [0.001, 0.03]].map((q) => new T.Vector2(q[0], q[1])), 14);
        const candArm = (sd) => new T.TubeGeometry(new T.CatmullRomCurve3([
          new T.Vector3(0, 1.24, 0),
          new T.Vector3(sd * 0.16, 1.18, 0),
          new T.Vector3(sd * 0.26, 1.32, 0),
          new T.Vector3(sd * 0.32, 1.45, 0)
        ]), 14, 0.016, 8, false);
        [-1, 1].forEach((sd) => {
          const c = new T.Group(); c.position.set(sd * 2.2, 0, -0.55); scene.add(c);   // beside the frame, behind the plane of the side mirrors
          solid(candStem, gilt, 0, 0, 0, c);
          solid(candArm(-1), gilt, 0, 0, 0, c);
          solid(candArm(1), gilt, 0, 0, 0, c);
          [-0.32, 0, 0.32].forEach((x) => {
            solid(candBob, gilt, x, 1.45, 0, c);
            solid(new T.CylinderGeometry(0.024, 0.026, 0.2, 10), paint({ color: 0xf4ead4, roughness: 0.7 }), x, 1.57, 0, c).castShadow = false;
            flame(x, 1.72, 0, 1, c);
          });
          const l = new T.PointLight(0xffaa55, 0.55, 5.5, 1.8); l.position.set(sd * 2.2, 1.9, -0.45); scene.add(l);
          footLights.push(l);
        });

        // ---- The house beyond the footlights, for the first shot of the film: tiers of boxes, a chandelier, the royal box ----
        const parapet = new T.BoxGeometry(1.25, 0.85, 0.16), railGeo = new T.CylinderGeometry(0.04, 0.04, 1.3, 8);
        const boxes = [], rails = [];
        [-1, 1].forEach((sd) => [1.9, 4.3].forEach((y) => { for (let k = 0; k < 6; k++) { const z = 4.6 + k * 1.35; boxes.push([sd * 7.0, y, z, Math.PI / 2]); rails.push([sd * 7.0, y + 0.47, z, Math.PI / 2]); } }));
        many(parapet, damaskBoxMat, boxes, false);
        const railM = new T.InstancedMesh(railGeo, gilt, rails.length);
        rails.forEach((q, i) => { put.position.set(q[0], q[1], q[2]); put.rotation.set(Math.PI / 2, 0, 0); put.updateMatrix(); railM.setMatrixAt(i, put.matrix); });
        railM.instanceMatrix.needsUpdate = true; scene.add(railM);
        [-1, 1].forEach((sd) => { solid(new T.BoxGeometry(0.3, 7, 9), paint({ color: 0x1a080c }), sd * 7.6, 3.2, 8.0).castShadow = false; for (let k = 0; k < 5; k++) { const sc = glow(0xffc070, 0.55); sc.scale.set(0.35, 0.35, 1); sc.position.set(sd * 6.85, 3.3, 5.25 + k * 1.35); scene.add(sc); } });
        solid(new T.BoxGeometry(3.6, 0.9, 0.18), velvet, 0, 3.45, 12.4).castShadow = false;
        const royalRail = solid(new T.CylinderGeometry(0.05, 0.05, 3.7, 10), gilt, 0, 3.94, 12.4); royalRail.rotation.z = Math.PI / 2; royalRail.castShadow = false;
        const chand = new T.Group(); chand.position.set(0, 8.4, 7.6); scene.add(chand);
        solid(new T.TorusGeometry(0.9, 0.05, 10, 36), gilt, 0, 0, 0, chand).rotation.x = Math.PI / 2;
        solid(new T.TorusGeometry(0.46, 0.035, 8, 28), gilt, 0, 0.36, 0, chand).rotation.x = Math.PI / 2;
        solid(new T.LatheGeometry([[0.005, -0.45], [0.12, -0.22], [0.06, 0.0], [0.18, 0.25], [0.05, 0.52], [0.005, 0.62]].map((q) => new T.Vector2(q[0], q[1])), 16), gilt, 0, 0.1, 0, chand);
        solid(new T.CylinderGeometry(0.012, 0.012, 3, 6), gilt, 0, 1.5, 0, chand).castShadow = false;
        for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; flame(Math.cos(a) * 0.9, 0.12, Math.sin(a) * 0.9, 1.1, chand); }
        const chandGlow = glow(0xffd090, 0.35); chandGlow.scale.set(3, 3, 1); chand.add(chandGlow);

        // ---- The great frame: polished emerald marble plinth, Venetian gilt frame with etched border, crest, two masks ----
        const marbleTex = rep(SC.tex.marble(0x1f2e28, 0x98afa2, 28), 2, 1);
        const marble = paint({ map: marbleTex, color: 0xa2b6aa, roughness: 0.28, metalness: 0.04, envMapIntensity: 0.85 }, 0xd8e0ff, 0.15);
        solid(new T.BoxGeometry(2.9, 0.86, 0.56), marble, 0, 0.55, -0.02);
        solid(new T.BoxGeometry(3.1, 0.14, 0.7), marble, 0, 0.07, -0.02);
        solid(new T.BoxGeometry(3.05, 0.12, 0.66), gilt, 0, 1.0, -0.02);
        const archOutline = (off) => {
          const s = new T.Shape(), r = R + off;
          s.moveTo(-r, GY - off); s.lineTo(r, GY - off); s.lineTo(r, CY); s.absarc(0, CY, r, 0, Math.PI, false); s.lineTo(-r, GY - off);
          return s;
        };
        const ring = (offIn, offOut, depth, mat, z) => {
          const s = archOutline(offOut); s.holes.push(archOutline(offIn));
          const geo = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 2, curveSegments: 40 });
          const m = solid(geo, mat, 0, 0, z); return m;
        };
        ring(0.0, 0.07, 0.07, gilt, -0.02);
        const etched = new T.MeshStandardMaterial({ color: 0xb8b4bc, roughness: 0.12, metalness: 0.8, emissive: 0x0c0a10, map: P.canvasTex(128, 128, (g, w) => {
          g.fillStyle = '#4a4650'; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(240,220,170,0.45)'; g.lineWidth = 2;
          for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(w / 2, w / 2, 12 + i * 14, 0, Math.PI * 2); g.stroke(); }
        }, [6, 6]) });
        ring(0.07, 0.25, 0.03, etched, -0.03);
        ring(0.25, 0.36, 0.1, gilt, -0.04);
        // rosettes on the outer moulding
        const roses = [];
        for (let k = 0; k <= 16; k++) { const a = Math.PI * k / 16; roses.push([Math.cos(a) * (R + 0.305), CY + Math.sin(a) * (R + 0.305), 0.08]); }
        for (let k = 1; k <= 5; k++) { const y = GY + (CY - GY) * k / 6; roses.push([-(R + 0.305), y, 0.08], [R + 0.305, y, 0.08]); }
        many(new T.SphereGeometry(0.045, 10, 8), gilt, roses, false);
        // Act II: eight great roses on the outer moulding, four a side at the same heights; her light is lilac, Silvia's answer gold
        const RR = R + 0.305, ROSE_L = [[-0.75, CY + 1.30], [-1.452, CY + 0.39], [-RR, CY - 0.75], [-RR, GY + 0.25]];
        const petalGeo = new T.TorusGeometry(0.068, 0.024, 8, 22), heartGeo = new T.SphereGeometry(0.042, 14, 10), hitGeo = new T.CircleGeometry(0.16, 18);
        const hitMat = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
        const enamelGeo = new T.CircleGeometry(0.098, 28), enamel = new T.MeshStandardMaterial({ color: 0x4a1220, roughness: 0.45, metalness: 0.25 });   // a ground of red enamel, so the gilt rose reads on the gilt frame
        const bigRoses = ROSE_L.concat(ROSE_L.map(([x, y]) => [-x, y])).map(([x, y], i) => {
          const g = new T.Group(); g.position.set(x, y, 0.1); scene.add(g);
          const ground = new T.Mesh(enamelGeo, enamel); ground.position.z = -0.014; g.add(ground);
          const petals = solid(petalGeo, gilt, 0, 0, 0, g); petals.castShadow = false;
          for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, p = solid(heartGeo, gilt, Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0.004, g); p.scale.set(0.62, 0.62, 0.4); p.castShadow = false; }
          const heartMat = new T.MeshStandardMaterial({ color: 0xd7b25a, roughness: 0.3, metalness: 0.85, emissive: 0x000000 });
          const heart = solid(heartGeo, heartMat, 0, 0, 0.02, g); heart.castShadow = false;
          const her = glow(0xc9a8ff, 0); her.scale.set(0.62, 0.62, 1); her.position.z = 0.05; g.add(her);
          const you = glow(0xffd877, 0); you.scale.set(0.6, 0.6, 1); you.position.z = 0.055; g.add(you);
          const hit = new T.Mesh(hitGeo, hitMat); hit.position.z = 0.06; hit.userData.rose = i; g.add(hit);
          return { i, g, heart, heartMat, her, you, hit, at: [x, y, 0.1], lit: 0, ok: 0, bad: 0 };
        });
        // the crest: a brass sun with its rays and a crescent beside it (the sun is the dial she takes away)
        const crest = new T.Group(); crest.position.set(0, CY + R + 0.42, 0.05); scene.add(crest);
        const sunDisc = solid(new T.CylinderGeometry(0.16, 0.16, 0.05, 32), gilt, 0, 0, 0, crest); sunDisc.rotation.x = Math.PI / 2;
        const rayGeo = new T.ConeGeometry(0.035, 0.16, 6);
        for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, ray = solid(rayGeo, gilt, Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0, crest); ray.rotation.z = a - Math.PI / 2; ray.castShadow = false; }
        const moonArc = solid(new T.TorusGeometry(0.13, 0.03, 8, 20, Math.PI * 1.2), gilt, 0.46, -0.02, 0, crest); moonArc.rotation.z = 1.9; moonArc.castShadow = false;
        const sunGlint = glow(0xfff0c0, 0); sunGlint.scale.set(0.7, 0.7, 1); sunGlint.position.z = 0.06; crest.add(sunGlint);
        // two masks at the foot of the frame, one smiling and one weeping
        [-1, 1].forEach((sd) => {
          const m = new T.Group(); m.position.set(sd * (R + 0.3), GY - 0.12, 0.1); scene.add(m);
          const face = solid(new T.SphereGeometry(0.12, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), gilt, 0, 0, 0, m); face.rotation.x = Math.PI / 2; face.scale.set(1, 0.55, 1.25);
          const hole = new T.MeshBasicMaterial({ color: 0x120804 });
          [-0.045, 0.045].forEach((x) => { const e = new T.Mesh(new T.CircleGeometry(0.022, 10), hole); e.position.set(x, 0.03, 0.07); e.scale.y = sd < 0 ? 0.6 : 1; m.add(e); });
          const mouth = new T.Mesh(new T.TorusGeometry(0.04, 0.01, 6, 12, Math.PI), hole); mouth.position.set(0, -0.045, 0.068); mouth.rotation.z = sd < 0 ? Math.PI : 0; m.add(mouth);
        });

        // ---- The glass: a dark backing, the nine pieces (missing ones show the turning colours), the cracks, the whole picture ----
        const toUV = (geo) => {
          const pa = geo.attributes.position, uv = new Float32Array(pa.count * 2);
          for (let i = 0; i < pa.count; i++) { uv[i * 2] = (pa.getX(i) / S + 300) / 600; uv[i * 2 + 1] = 1 - (750 - (pa.getY(i) - GY) / S) / 800; }
          geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
          return geo;
        };
        const backing = new T.Mesh(new T.ShapeGeometry(archOutline(0.01), 40), new T.MeshBasicMaterial({ color: 0x07050b }));
        backing.position.z = -0.006; scene.add(backing);
        const kalCanvas = document.createElement('canvas'); kalCanvas.width = kalCanvas.height = 512; paintKaleido(kalCanvas.getContext('2d'), 512);
        const kal = new T.CanvasTexture(kalCanvas); kal.encoding = T.sRGBEncoding; kal.center.set(0.48, 0.46);
        const setTex = P.canvasTex(768, 1024, paintSetGlass);
        const healTex = P.canvasTex(1200, 1600, paintFacade);
        healTex.anisotropy = 8;
        // Every shard is cut once, round the middle of its own box. The gap in the frame, the piece set in it, the piece healed and
        // the piece she carries from the velvet share that outline, and differ only in what they show (their uv).
        const shardGeo = (base, bx, uvOf) => {
          const geo = new T.BufferGeometry(), pa = base.attributes.position, uv = new Float32Array(pa.count * 2);
          geo.setIndex(base.index); geo.setAttribute('position', pa); geo.setAttribute('normal', base.attributes.normal);
          for (let k = 0; k < pa.count; k++) { const q = uvOf(bx.cx + pa.getX(k) / S, bx.cy - pa.getY(k) / S); uv[k * 2] = q[0]; uv[k * 2 + 1] = q[1]; }
          geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
          return geo;
        };
        const uvMirror = (X, Y) => [X / 600, 1 - Y / 800];
        const shards = D.shards.map((sh, i) => {
          const xs = sh.points.map((q) => q[0]), ys = sh.points.map((q) => q[1]);
          const x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
          const bx = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
          const shape = new T.Shape(sh.points.map((q) => new T.Vector2((q[0] - bx.cx) * S, (bx.cy - q[1]) * S)));
          const base = new T.ShapeGeometry(shape);
          const geo = shardGeo(base, bx, uvMirror), at = [gx(bx.cx), gy(bx.cy)];
          const gapMat = new T.MeshBasicMaterial({ map: kal, color: 0x9a8ab0, toneMapped: false });
          const setMat = new T.MeshStandardMaterial({ map: setTex, roughness: 0.12, metalness: 0.3, emissive: 0xffffff, emissiveMap: setTex, emissiveIntensity: 0.35 });
          const mesh = new T.Mesh(geo, gapMat); mesh.position.set(at[0], at[1], 0.004); mesh.userData.gap = i; scene.add(mesh);
          const outline = new T.BufferGeometry().setFromPoints(shape.getPoints().map((v) => new T.Vector3(v.x, v.y, 0)));
          // its edge: a line of gold a few pixels wide, with a soft glow when the piece has just set or the gap is the next
          const edge = fatLine(T, shape.getPoints().map((v) => new T.Vector3(v.x, v.y, 0)), true, { color: 0xf7dc8c, opacity: 0.35, px: 2.1, glowPx: 7 });
          edge.position.set(at[0], at[1], 0.012); scene.add(edge);
          const d0 = Math.hypot(sh.center[0] - D.impact[0], sh.center[1] - D.impact[1]);   // how far its middle is from the impact
          return { mesh, gapMat, setMat, edge, base, bx, outline, gapGeo: geo, setGeo: geo, at, flash: 0, isSet: null, d0, center: [gx(sh.center[0]), gy(sh.center[1])] };
        });
        // The cracks, from the impact out to the frame, in gold that the healing runs along: each point knows how far it is from the
        // impact (data units), so a front of light can travel out along all nine at once and the whole picture follow it
        const IMP = [gx(D.impact[0]), gy(D.impact[1])];
        const crackCore = lineMat(T, 0xffd877, 0, 1.4, false), crackGlow = lineMat(T, 0xffb040, 0, 9, true);
        const cracks = D.cracks.map((pl) => {
          const dist = pl.map((q) => Math.hypot(q[0] - D.impact[0], q[1] - D.impact[1]));
          const m = fatLine(T, pl.map((q) => new T.Vector3(gx(q[0]) - IMP[0], gy(q[1]) - IMP[1], 0)), false, { mat: crackCore, glowMat: crackGlow, dist });
          m.position.set(IMP[0], IMP[1], 0.0185); scene.add(m);   // over the whole picture, which comes through under it
          return { pts: pl.map((q) => [gx(q[0]), gy(q[1])]), dist, end: dist[dist.length - 1], t: 0 };
        });
        // The whole picture, laid over the nine glimpses and shown inside a circle that grows from the impact (a masked sweep: the
        // glimpse and the picture never show at once). A thin band of gold rides its edge, just behind the front on the cracks.
        // The front is not a plain circle: along each crack it runs ahead (the picture pours out along the cracks, then fills between).
        const crackDirs = D.cracks.map((pl) => { const e = pl[pl.length - 1]; return new T.Vector2(e[0] - D.impact[0], D.impact[1] - e[1]).normalize(); });
        const mask = { uMaskC: { value: new T.Vector2(IMP[0], IMP[1]) }, uMaskR: { value: 100 }, uMaskSoft: { value: 0.03 }, uRim: { value: 0 }, uRimC: { value: new T.Color(0xffd27a) }, uDirs: { value: crackDirs } };
        const wholeMat = new T.MeshBasicMaterial({ map: healTex, transparent: true, opacity: 0, toneMapped: false, depthWrite: false });
        wholeMat.onBeforeCompile = (sh) => {
          Object.assign(sh.uniforms, mask);
          sh.vertexShader = 'varying vec2 vMaskP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vMaskP = (modelMatrix * vec4(transformed, 1.0)).xy;');
          sh.fragmentShader = 'uniform vec2 uMaskC; uniform float uMaskR; uniform float uMaskSoft; uniform float uRim; uniform vec3 uRimC; uniform vec2 uDirs[' + crackDirs.length + ']; varying vec2 vMaskP;\n'
            + sh.fragmentShader.replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\n'
            + '  { vec2 mv = vMaskP - uMaskC; float md = length(mv), mc = 0.0; vec2 mdv = mv / max(md, 1e-5);\n'
            + '    for (int i = 0; i < ' + crackDirs.length + '; i++) mc = max(mc, pow(max(dot(mdv, uDirs[i]), 0.0), 60.0));\n'
            + '    float mR = uMaskR * (0.8 + 0.4 * mc);\n'
            + '    float mIn = 1.0 - smoothstep(mR - uMaskSoft, mR, md);\n'
            + '    float mRim = uRim * 0.22 * exp(-pow((md - mR + uMaskSoft * 0.5) / (uMaskSoft * 0.9), 2.0));\n'
            + '    float ma = clamp(mIn + mRim, 0.0, 1.0);\n'
            + '    diffuseColor.rgb = (diffuseColor.rgb * mIn + uRimC * mRim) / max(ma, 1e-3); diffuseColor.a *= ma; }');
        };
        wholeMat.customProgramCacheKey = () => 's28-sweep';
        const whole = new T.Mesh(toUV(new T.ShapeGeometry(archOutline(0), 40)), wholeMat);
        whole.position.z = 0.016; scene.add(whole);
        // the arches of the house in the glass: a warm light when counted, an outline under the pointer
        const archGroup = new T.Group(); scene.add(archGroup);
        // a counted arch is lit from within, like a window at night: warm at its foot, fading under the curve (the stone still shows)
        const archLight = P.canvasTex(16, 128, (g, w, h) => {
          const gr = g.createLinearGradient(0, h, 0, 0);
          gr.addColorStop(0, 'rgba(255,214,140,1)'); gr.addColorStop(0.45, 'rgba(255,186,96,0.62)'); gr.addColorStop(1, 'rgba(255,160,80,0.22)');
          g.clearRect(0, 0, w, h); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        });
        const makeArches = (list) => {
          while (archGroup.children.length) { const o = archGroup.children[0]; archGroup.remove(o); o.geometry.dispose(); o.material.dispose(); }
          return list.map((a, i) => {
            const r = (a.x1 - a.x0) / 2, s = new T.Shape();
            s.moveTo(gx(a.x0), gy(a.bottom)); s.lineTo(gx(a.x1), gy(a.bottom)); s.lineTo(gx(a.x1), gy(a.top + r));
            s.absarc(gx((a.x0 + a.x1) / 2), gy(a.top + r), r * S, 0, Math.PI, false); s.lineTo(gx(a.x0), gy(a.bottom));
            const geo = new T.ShapeGeometry(s, 16), pa = geo.attributes.position, uv = geo.attributes.uv;
            for (let k = 0; k < pa.count; k++) uv.setXY(k, (pa.getX(k) - gx(a.x0)) / ((a.x1 - a.x0) * S), (pa.getY(k) - gy(a.bottom)) / ((a.bottom - a.top) * S));
            const fill = new T.Mesh(geo, new T.MeshBasicMaterial({ map: archLight, color: i < 5 ? 0xffffff : 0xff9a7a, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
            fill.position.z = 0.02; archGroup.add(fill);
            const line = new T.LineLoop(new T.BufferGeometry().setFromPoints(s.getPoints().map((v) => new T.Vector3(v.x, v.y, 0.022))), new T.LineBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0, toneMapped: false }));
            archGroup.add(line);
            return { fill, line, center: [gx((a.x0 + a.x1) / 2), gy((a.top + a.bottom) / 2)] };
          });
        };
        const archMeshes = makeArches(ARCHES);
        // snow falling in the glass, kept inside the arch
        const NS = lowPower ? 140 : 280;
        const snowPos = new Float32Array(NS * 3), flakesD = [];
        const inArch = (x, y) => x > 74 && x < 526 && y < 746 && (y > D.arch.cy || Math.hypot(x - D.arch.cx, y - D.arch.cy) < D.arch.r - 4);
        for (let i = 0; i < NS; i++) { let x, y; do { x = 74 + Math.random() * 452; y = 92 + Math.random() * 650; } while (!inArch(x, y)); flakesD.push({ x, y, v: 13 + Math.random() * 23, ph: Math.random() * 6, amp: 4 + Math.random() * 8, freq: 0.6 + Math.random() * 0.8 }); }
        const snowGeo = new T.BufferGeometry(); snowGeo.setAttribute('position', new T.BufferAttribute(snowPos, 3));
        const snowMat = new T.PointsMaterial({ map: glowTex, color: 0xffffff, size: 0.028, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
        const snow = new T.Points(snowGeo, snowMat); snow.frustumCulled = false; snow.position.z = 0.03; scene.add(snow);
        // the light on the far road: a cloaked figure, a torch, a glint of brass
        const climbTex = P.canvasTex(64, 128, paintClimber);
        const climber = new T.Sprite(new T.SpriteMaterial({ map: climbTex, transparent: true, opacity: 0, depthWrite: false }));
        climber.scale.set(0.05, 0.1, 1); scene.add(climber);
        const torch = glow(0xffb050, 0); torch.scale.set(0.13, 0.13, 1); scene.add(torch);
        const glint = glow(0xfff4d0, 0); glint.scale.set(0.05, 0.05, 1); scene.add(glint);
        // “leave a lamp at every turn of the road”: a small lamp is left burning at each turn the light has passed
        const roadLamps = [1, 2, 3, 4, 5].map(() => { const s = glow(0xffc878, 0); s.scale.set(0.04, 0.04, 1); scene.add(s); return s; });
        // the name, in letters of light under the house: drawn plain, first seen from behind (mirror-written), then turned round
        const nameTex = P.canvasTex(1024, 96, (g, w, h) => {
          g.clearRect(0, 0, w, h);
          g.font = '600 52px Cinzel, Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.shadowColor = 'rgba(255,200,110,0.9)'; g.shadowBlur = 16; g.fillStyle = '#fff1c4';
          g.fillText(spoken(), w / 2, h / 2 + 2);
        });
        const namePlate = new T.Mesh(new T.PlaneGeometry(2.2, 0.21), new T.MeshBasicMaterial({ map: nameTex, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, toneMapped: false }));
        namePlate.position.set(0, gy(729), 0.06); namePlate.scale.x = -1; namePlate.renderOrder = 20; scene.add(namePlate);   // seen mirror-written

        // ---- The velvet ledge of the frame, with the pieces on it: deep, and leaning toward her, so every piece can be taken up ----
        const ledge = new T.Group(); ledge.position.set(0, LEDGE.y, LEDGE.z); ledge.rotation.x = LEDGE.tilt; scene.add(ledge);
        solid(new T.BoxGeometry(2.94, 1.26, 0.05), paint({ map: rep(SC.tex.velvet(0x52101e, 28), 3, 1), color: 0x982438, roughness: 0.92 }, 0xff9a80, 0.2), 0, 0, 0, ledge);
        solid(new T.BoxGeometry(3.06, 0.07, 0.1), gilt, 0, -0.65, 0.03, ledge);
        solid(new T.BoxGeometry(3.06, 0.05, 0.07), gilt, 0, 0.65, 0.02, ledge).castShadow = false;
        solid(new T.BoxGeometry(0.07, 1.34, 0.08), gilt, -1.5, 0, 0.02, ledge); solid(new T.BoxGeometry(0.07, 1.34, 0.08), gilt, 1.5, 0, 0.02, ledge);
        [-1.2, 1.2].forEach((x) => { const b = solid(new T.BoxGeometry(0.1, 0.62, 0.1), gilt, x, 0.3, 0.62); b.rotation.x = 0.3; });
        scene.updateMatrixWorld(true);
        const lq = new T.Quaternion(); ledge.getWorldQuaternion(lq);
        const ledgeN = new T.Vector3(0, 0, 1).applyQuaternion(lq), Z = new T.Vector3(0, 0, 1);
        const pieces = PIECES.map((pc, i) => {
          const s = shards[i], lay = LAY[i], m = Math.max(s.bx.w, s.bx.h);
          const tex = P.canvasTex(256, 256, (g, w) => motif(g, w, i));
          const drawn = shardGeo(s.base, s.bx, (X, Y) => [0.5 + (X - s.bx.cx) / m, 0.5 - (Y - s.bx.cy) / m]);
          const g = new T.Group(); scene.add(g);
          const mesh = new T.Mesh(drawn, new T.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.2, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.42, side: T.DoubleSide }));
          mesh.castShadow = true; mesh.userData.piece = i; g.add(mesh);
          const edge = new T.LineLoop(s.outline, new T.LineBasicMaterial({ color: 0xf7dc8c, transparent: true, opacity: 0.55, toneMapped: false }));
          edge.position.z = 0.004; g.add(edge);
          const halo = glow(0xffc070, 0); halo.scale.set(s.bx.w * S * 1.5, s.bx.h * S * 1.5, 1); halo.position.z = -0.02; g.add(halo);
          const glint = glow(0xfff6dc, 0); glint.scale.set(m * S * 0.9, m * S * 0.9, 1); glint.position.z = 0.03; g.add(glint);
          // how large it lies on the velvet: turned by its lay, it must keep to its own place
          const co = Math.cos(lay), si = Math.sin(lay);
          let ax = 1e9, bx = -1e9, ay = 1e9, by = -1e9;
          D.shards[i].points.forEach((q) => { const x = (q[0] - s.bx.cx) * S, y = (s.bx.cy - q[1]) * S, xr = x * co - y * si, yr = x * si + y * co; ax = Math.min(ax, xr); bx = Math.max(bx, xr); ay = Math.min(ay, yr); by = Math.max(by, yr); });
          const k = Math.min(SLOT.w / (bx - ax), SLOT.h / (by - ay));
          const sl = slotOf(i);
          const home = new T.Vector3(sl[0] - (ax + bx) / 2 * k, sl[1] - (ay + by) / 2 * k, 0.04); ledge.localToWorld(home);
          const homeQ = lq.clone().multiply(new T.Quaternion().setFromAxisAngle(Z, lay));
          // a point that is surely on the piece (the middle of its box may not be)
          const inside = new T.Vector3((D.shards[i].center[0] - s.bx.cx) * S, (s.bx.cy - D.shards[i].center[1]) * S, 0);
          const q = { i, g, mesh, edge, halo, glint, home, homeQ, k, lay, inside, anim: null, held: false, lift: 0, seen: 0, shine: 0, gloss: 0 };
          g.position.copy(home); g.quaternion.copy(homeQ); g.scale.setScalar(k);
          return q;
        });
        // Act II: the ninth fills from the foot of its outline up, a third for each round answered (a clipping plane in its own space)
        const ninthCut = new T.Plane(new T.Vector3(0, -1, 0), 1e3);
        const ninthSpan = (() => { const s = shards[8], ys = D.shards[8].points.map((q) => (s.bx.cy - q[1]) * S); return [Math.min.apply(null, ys), Math.max.apply(null, ys)]; })();
        pieces[8].mesh.material.clippingPlanes = [ninthCut];
        // the plane her hand carries a piece on: a hand's breadth over the velvet, and then just before the glass
        const carry0 = new T.Vector3(0, LEDGE.y, LEDGE.z).addScaledVector(ledgeN, 0.04 + CARRY_LIFT);
        const carryJoin = carry0.y + (carry0.z - GLASS_Z) * ledgeN.z / ledgeN.y;
        const handLight = new T.PointLight(0xfff0d0, 0, 2.6, 1.8); scene.add(handLight);
        const ghostFrom = ledge.localToWorld(new T.Vector3(0, 0, 0.14));   // the middle of the velvet, where the ghost hand begins

        // ---- A cheval mirror at the side of the stage: the only place the Mirror Speaker is ever seen ----
        const glassTex = P.canvasTex(128, 256, (g, w, h) => {
          const gr = g.createLinearGradient(0, 0, w, h);
          gr.addColorStop(0, '#3a2c48'); gr.addColorStop(0.42, '#1c1426'); gr.addColorStop(0.5, '#5a4a6a'); gr.addColorStop(0.58, '#1c1426'); gr.addColorStop(1, '#2a1e34');
          g.fillStyle = gr; g.fillRect(0, 0, w, h);
        });
        const glassMat = new T.MeshStandardMaterial({ color: 0x8a7a9a, map: glassTex, roughness: 0.08, metalness: 0.2, emissive: 0xffffff, emissiveMap: glassTex, emissiveIntensity: 0.22 });
        function cheval(x, z, yaw) {
          const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; scene.add(g);
          solid(new T.PlaneGeometry(0.95, 1.9), glassMat, 0, 1.35, 0, g).castShadow = false;
          [[0, 2.33, 1.1, 0.08], [0, 0.37, 1.1, 0.08], [-0.51, 1.35, 0.08, 2.0], [0.51, 1.35, 0.08, 2.0]].forEach(([px, py, bw, bh]) => solid(new T.BoxGeometry(bw, bh, 0.07), gilt, px, py, 0.02, g));
          [-0.62, 0.62].forEach((px) => {
            solid(new T.LatheGeometry([[0.036, 0], [0.044, 0.18], [0.028, 0.45], [0.042, 0.95], [0.026, 1.5], [0.042, 1.92], [0.05, 2.02], [0.001, 2.06]].map((q) => new T.Vector2(q[0], q[1])), 12), gilt, px, 0, -0.02, g);
            solid(new T.BoxGeometry(0.08, 0.04, 0.62), gilt, px, 0.02, 0, g);
          });
          const cr = solid(new T.SphereGeometry(0.08, 12, 8), gilt, 0, 2.47, 0.02, g); cr.scale.set(1.6, 1, 0.5);
          return g;
        }
        cheval(-MIRROR_R.x, MIRROR_R.z, -MIRROR_R.yaw);
        const wing = cheval(MIRROR_R.x, MIRROR_R.z, MIRROR_R.yaw);
        wing.updateMatrixWorld(true);
        const inGlass = [new T.Plane(new T.Vector3(1, 0, 0), 0.47), new T.Plane(new T.Vector3(-1, 0, 0), 0.47), new T.Plane(new T.Vector3(0, 1, 0), -0.42), new T.Plane(new T.Vector3(0, -1, 0), 2.28)].map((p) => p.applyMatrix4(wing.matrixWorld));
        let speaker = null;
        // her kneel: every material of hers is bent in her own space (uToRoot / uFromRoot: the world to her space and back)
        const kneelU = { uKneel: { value: 0 }, uToRoot: { value: new T.Matrix4() }, uFromRoot: { value: new T.Matrix4() } };
        const kneelPatch = (sh) => {
          Object.assign(sh.uniforms, kneelU);
          sh.vertexShader = KNEEL_GLSL + sh.vertexShader.replace('#include <project_vertex>',
            'vec4 kneelW = uFromRoot * vec4(kneelBend((uToRoot * modelMatrix * vec4(transformed, 1.0)).xyz), 1.0);\n  vec4 mvPosition = viewMatrix * kneelW;\n  gl_Position = projectionMatrix * mvPosition;');
        };
        const kneelKey = () => 's28-kneel';
        try {
          speaker = SC.chars.oracle(paint, { robe: 0x8a8a94, trim: 0xc8c8d0, mantle: 0x6a6a76, scale: 0.6 });
          speaker.userData.lift(1);
          speaker.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0; o.material.depthWrite = false; o.material.clippingPlanes = inGlass; o.castShadow = false; o.material.onBeforeCompile = kneelPatch; o.material.customProgramCacheKey = kneelKey; } });
          // a ghost is see-through, but only her front: a depth-only copy of every part keeps the back of her hood from showing through her face
          const front = new T.MeshBasicMaterial({ colorWrite: false, clippingPlanes: inGlass });
          front.onBeforeCompile = kneelPatch; front.customProgramCacheKey = kneelKey;   // the copy kneels with her
          const parts = []; speaker.traverse((o) => { if (o.isMesh) parts.push(o); });
          parts.forEach((o) => { const d = new T.Mesh(o.geometry, front); d.userData.depthOnly = true; o.add(d); });
          speaker.scale.z *= 0.3; speaker.position.set(0.08, 0.44, 0.05); speaker.rotation.y = Math.PI + 0.35; speaker.visible = false; wing.add(speaker);   // she faces out of the glass, at the stage
        } catch (e) { speaker = null; }
        const signLine = new T.Mesh(new T.BoxGeometry(0.62, 0.012, 0.01), new T.MeshBasicMaterial({ color: 0xe9d5ff, transparent: true, opacity: 0, toneMapped: false }));
        signLine.position.set(0, 1.95, 0.03); wing.add(signLine);
        const wingGlow = glow(0xc8c0e8, 0); wingGlow.scale.set(1.2, 2.2, 1); wingGlow.position.set(0, 1.35, 0.06); wing.add(wingGlow);
        // the ninth piece in her hands (the shape of Gap IX, a pale glass with a light in it): she lays it on the floor of the glass
        const giftShape = (() => { const sh = D.shards[8], c = sh.center, k = 0.075 / 170; return new T.Shape(sh.points.map((q) => new T.Vector2((q[0] - c[0]) * k, (c[1] - q[1]) * k))); })();
        const gift = new T.Mesh(new T.ShapeGeometry(giftShape), new T.MeshBasicMaterial({ color: 0x8ea2d6, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, clippingPlanes: inGlass, toneMapped: false }));
        gift.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(giftShape.getPoints().map((v) => new T.Vector3(v.x, v.y, 0.002))), new T.LineBasicMaterial({ color: 0xf7dc8c, transparent: true, opacity: 0, clippingPlanes: inGlass, toneMapped: false })));
        gift.visible = false; scene.add(gift);
        const giftGlow = glow(0xffe6b0, 0); giftGlow.material.clippingPlanes = inGlass; giftGlow.scale.set(0.22, 0.22, 1); giftGlow.visible = false; scene.add(giftGlow);
        const giftHold = new T.Vector3(0, 1.2, -0.52), giftFloor = kneelPoint(giftHold.clone(), 1); giftFloor.y = 0.4;   // in her own space

        // ---- Hermes with his lantern, Aurelia with her lamp ----
        let HM = null;
        try { HM = P.buildHermes(T, glowTex); HM.hermes.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(HM.hermes); } catch (e) { HM = null; }
        const hermesLight = new T.PointLight(0xffc27a, 0.9, 5, 1.6); scene.add(hermesLight);
        if (HM) { HM.hermes.position.set(HERMES_AT[0], 0.0, HERMES_AT[1]); HM.hermes.rotation.y = faceYaw(-HERMES_AT[0] * 0.6, -HERMES_AT[1]); }
        let aurelia = null;
        const lampLight = new T.PointLight(0xffc27a, 0.6, 4.5, 1.6); scene.add(lampLight);
        try {
          aurelia = SC.chars.oracle(paint, { scale: 1.12 });
          aurelia.userData.lift(1);
          aurelia.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
          const lamp = new T.Group();
          solid(new T.CylinderGeometry(0.05, 0.07, 0.1, 12), gilt, 0, 0, 0, lamp);
          const lf = glow(0xffc070, 0.7); lf.scale.set(0.3, 0.3, 1); lf.position.y = 0.09; lamp.add(lf);
          lamp.position.set(0, -0.02, 0.06);
          if (aurelia.userData.hold) aurelia.userData.hold.add(lamp);
          aurelia.userData.lampAt = lf;
          aurelia.position.set(AURELIA_AT[0], 0.02, AURELIA_AT[1]); aurelia.rotation.y = faceYaw(-AURELIA_AT[0] * 0.6, -AURELIA_AT[1]);
          scene.add(aurelia);
        } catch (e) { aurelia = null; }

        // ---- Air: dust in the beam of the spot, shafts of light from the flies ----
        let beams = null, air = null, fx = null, sparks = null;
        try { beams = SC.beams(scene, { count: 3, opacity: 0.08, x0: -2.6, dx: 2.4, y: 7.5, z: 0.6, tilt: -0.18, seed: 28 }); } catch (e) { beams = null; }
        try { air = SC.air(scene, { cz: 1, dust: lowPower ? 40 : 80, sand: 0, birds: 0, seed: 28 }); } catch (e) { air = null; }
        try {
          if (window.EclipseFX) {
            fx = window.EclipseFX.kit(renderer, scene, HM, {
              look: { bloom: 0.85, threshold: 0.78, knee: 0.22, vignette: 0.58, grain: 0.04, ca: 0.08, sat: 1.0, contrast: 1.06, gain: [1.03, 1.0, 0.97], shade: 0.32, shadeColor: [0.32, 0.26, 0.42] },
              sandColor: 0x6a4a40, printsOn: false, scale: 1, wind: [0, 0, 0], ambient: null, sparkColor: 0xffe0a0
            });
            sparks = window.EclipseFX.particles(scene, { max: 160, additive: true, wind: [0, 0, 0] });
          }
        } catch (e) { fx = null; }

        return { T, renderer, scene, camera, lowPower, shards, cracks, crackCore, crackGlow, mask, whole, kal, kneelU, gift, giftGlow, giftHold, giftFloor, archMeshes, makeArches, shardGeo, photo: false, far: null,
          ledgeN, lq, Z, carry0, carryJoin, handLight, ghostFrom, qI: new T.Quaternion(), q1: new T.Quaternion(), q2: new T.Quaternion(), e1: new T.Euler(),
          t1: new T.Vector3(), t2: new T.Vector3(), t3: new T.Vector3(), v2: new T.Vector2(), ray: new T.Raycaster(), snow, snowPos, snowGeo, snowMat, flakes: flakesD, inArch,
          climber, torch, glint, roadLamps, namePlate, ledge, pieces, speaker, signLine, wingGlow, wing, H: HM, hermes: HM && HM.hermes, hermesLight, aurelia, lampLight,
          flames, ropes, beams, air, fx, sparks, seatLight, sunDisc, sunGlint, crest, chandGlow, footLights, bigRoses,
          ninthCut, ninthSpan,
          cam: { p: null, l: null, dist: 1, tDist: 1 } };
      }

      // ---- The photograph: every shard shows its own glimpse (on the velvet and in the frame), and the whole glass one picture ----
      function applyPhoto() {
        if (!W || W.photo || !photoImg) return;
        const T = W.T, whole = photoAt(0, true);
        if (!whole) return;
        const tex = new T.Texture(photoImg);
        tex.encoding = T.sRGBEncoding; tex.anisotropy = 8; tex.needsUpdate = true;
        const inWhole = (X, Y) => [(X - whole.x) / whole.width, 1 - (Y - whole.y) / whole.height];
        W.shards.forEach((s, i) => {
          const at = photoAt(i, false);
          s.setGeo = W.shardGeo(s.base, s.bx, (X, Y) => [(X - at.x) / at.width, 1 - (Y - at.y) / at.height]);
          s.setMat.map = tex; s.setMat.emissiveMap = tex; s.setMat.needsUpdate = true;
          if (s.isSet) s.mesh.geometry = s.setGeo;
          const q = W.pieces[i];
          q.mesh.geometry = s.setGeo; q.mesh.material.map = tex; q.mesh.material.emissiveMap = tex; q.mesh.material.needsUpdate = true;
        });
        const pa = W.whole.geometry.attributes.position, uv = W.whole.geometry.attributes.uv;
        for (let k = 0; k < pa.count; k++) { const q = inWhole(pa.getX(k) / S + 300, 750 - (pa.getY(k) - GY) / S); uv.setXY(k, q[0], q[1]); }
        uv.needsUpdate = true;
        W.whole.material.map = tex; W.whole.material.needsUpdate = true;
        // the house in the photograph has its arches elsewhere, and only sky behind it: the far mountain is painted into that sky
        ARCHES = PHOTO_LOGGIA.concat(PHOTO_DOORS);
        W.archMeshes = W.makeArches(ARCHES);
        ROAD = PHOTO_ROAD;
        try {
          const far = paintFar(whole);
          if (far) {
            const ft = new T.CanvasTexture(far.canvas); ft.encoding = T.sRGBEncoding; ft.anisotropy = 8;
            W.far = new T.Mesh(new T.PlaneGeometry(far.w * S, far.h * S), new T.MeshBasicMaterial({ map: ft, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
            W.far.position.set(gx(far.x + far.w / 2), gy(far.y + far.h / 2), 0.0168); W.far.visible = false; W.scene.add(W.far);
          }
        } catch (e) { W.far = null; }
        W.photo = true; W.setGlow = 0.6; W.pieceGlow = 0.62;
      }
      // A far mountain with its road, for the sky at the left of the photographed house. The picture is read column by column to
      // find where the sky ends (the roofs, the bronze horse), and the mountain is cut away below that line: it stands BEHIND the house.
      function paintFar(whole) {
        const R = { x: 52, y: 200, w: 248, h: 232 }, K = 4;   // mirror units, and canvas pixels to a unit
        const c = document.createElement('canvas'); c.width = R.w * K; c.height = R.h * K;
        const g = c.getContext('2d'), X = (v) => (v - R.x) * K, Y = (v) => (v - R.y) * K;
        const path = (pts) => { g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1])))); };
        // far, and at night: a little paler than the sky, its foot lost in haze, the moon on its right flank
        const body = g.createLinearGradient(0, Y(244), 0, Y(396));
        body.addColorStop(0, 'rgba(76, 84, 140, 0.96)'); body.addColorStop(0.55, 'rgba(62, 68, 122, 0.9)'); body.addColorStop(1, 'rgba(52, 56, 104, 0.2)');
        path(PHOTO_RIDGE); g.closePath(); g.fillStyle = body; g.fill();
        const lit = g.createLinearGradient(X(110), 0, X(150), 0);
        lit.addColorStop(0, 'rgba(120, 130, 188, 0.5)'); lit.addColorStop(1, 'rgba(120, 130, 188, 0)');
        path([[110, 244], [118, 258], [128, 280], [140, 296], [136, 330], [120, 342], [112, 300]]); g.closePath(); g.fillStyle = lit; g.fill();
        g.fillStyle = 'rgba(34, 38, 84, 0.3)'; path([[110, 244], [104, 256], [92, 282], [80, 312], [66, 338], [98, 330], [106, 290]]); g.closePath(); g.fill();
        g.fillStyle = 'rgba(160, 170, 212, 0.9)'; PHOTO_SNOW.forEach((pl) => { path(pl); g.closePath(); g.fill(); });
        g.strokeStyle = 'rgba(196, 206, 240, 0.4)'; g.lineWidth = K * 0.55; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([K * 1.2, K * 1.5]);
        path(PHOTO_ROAD); g.stroke(); g.setLineDash([]);
        // the sky line of the house, from the photograph itself
        const fx = photoImg.naturalWidth / whole.width, fy = photoImg.naturalHeight / whole.height;
        const sw = Math.round(R.w * 2), sh = Math.round(R.h * 2);
        const t = document.createElement('canvas'); t.width = sw; t.height = sh;
        const tg = t.getContext('2d');
        tg.drawImage(photoImg, (R.x - whole.x) * fx, (R.y - whole.y) * fy, R.w * fx, R.h * fy, 0, 0, sw, sh);
        const px = tg.getImageData(0, 0, sw, sh).data;
        g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
        const kx = c.width / sw, ky = c.height / sh;
        for (let x = 0; x < sw; x++) {
          let run = 0, line = sh;
          for (let y = 0; y < sh; y++) {
            const o = (y * sw + x) * 4, r = px[o], gg = px[o + 1], b = px[o + 2];
            if (b > r * 1.3 && b > gg * 1.25 && b > 40) run = 0;   // sky
            else if (++run >= 8) { line = y - 7; break; }
          }
          g.fillRect(x * kx, line * ky, kx + 0.5, c.height);
        }
        g.globalCompositeOperation = 'source-over';
        return { canvas: c, x: R.x, y: R.y, w: R.w, h: R.h };
      }

      // ---- The pieces in the air: carried by her hand, offered to the gap that glows, or sliding back to the velvet ----
      const inPoly = (pts, x, y) => {
        let c = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }
        return c;
      };
      // the shard of the glass under a point of the stage (world x, y), or -1
      function gapUnder(wx, wy) {
        if (wy < GY + 0.02) return -1;
        const X = wx / S + 300, Y = 750 - (wy - GY) / S;
        for (let i = 0; i < 9; i++) if (inPoly(D.shards[i].points, X, Y)) return i;
        return -1;
      }
      // where her hand is in the room: on a plane a hand's breadth over the velvet and, higher up, on one just before the glass
      function carryPoint(cx, cy, out) {
        const r = el.canvas.getBoundingClientRect();
        W.ray.setFromCamera(W.v2.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), W.camera);
        const o = W.ray.ray.origin, d = W.ray.ray.direction, n = W.ledgeN;
        let ok = false;
        const dn = d.dot(n);
        if (Math.abs(dn) > 1e-5) { const t = W.t3.copy(W.carry0).sub(o).dot(n) / dn; if (t > 0) { out.copy(d).multiplyScalar(t).add(o); ok = out.y <= W.carryJoin; } }
        if (!ok) {
          if (Math.abs(d.z) < 1e-5) return null;
          const t = (GLASS_Z - o.z) / d.z;
          if (t <= 0) return null;
          out.copy(d).multiplyScalar(t).add(o);
        }
        out.x = clamp(out.x, -1.9, 1.9); out.y = clamp(out.y, 0.14, 5.3);
        out.z = out.y <= W.carryJoin ? W.carry0.z - (out.y - W.carry0.y) * n.y / n.z : GLASS_Z;
        return out;
      }
      function poseRest(q) { q.g.position.copy(q.home); q.g.quaternion.copy(q.homeQ); q.g.scale.setScalar(q.k); }
      // one frame of a piece in her hand: it follows 1:1, leans against the way it is moved, turns upright over an open gap
      function carry(q, dt, rm) {
        const h = hand, tp = carryPoint(h.x, h.y - handUp(), W.t1);
        if (tp) h.target.copy(tp);
        const tg = h.target, n = setCount();
        h.lift = Math.min(1, h.lift + dt / 0.18);
        W.t2.copy(tg).sub(h.prev).multiplyScalar(1 / Math.max(dt, 0.004)); h.prev.copy(tg);
        h.vel.lerp(W.t2, 1 - Math.exp(-dt * 10));
        const g = gapUnder(tg.x, tg.y);
        h.gap = g >= n ? g : -1;
        h.fit += ((h.gap >= 0 ? 1 : 0) - h.fit) * (rm ? 1 : 1 - Math.exp(-dt * 8));
        const up = smooth(1.15, 1.8, tg.y) * h.lift;
        const sc = lerp(lerp(q.k, K_HAND, smooth(0.9, 1.85, tg.y) * h.lift), K_FIT, h.fit);
        const txT = clamp(h.vel.y * 0.07, -0.34, 0.34), tyT = clamp(h.vel.x * 0.09, -0.42, 0.42);
        if (rm) {   // no swinging back with reduced motion: a small lean that eases toward the way she moves (an uneven hand does not flicker it)
          const a = 1 - Math.exp(-dt * 6);
          h.tx += (txT * 0.4 - h.tx) * a; h.ty += (tyT * 0.4 - h.ty) * a; h.tvx = h.tvy = 0;
        }
        else {
          for (let k = Math.ceil(dt / 0.016), s = dt / k; k > 0; k--) {
            h.tvx += ((txT - h.tx) * 140 - h.tvx * 13) * s; h.tx += h.tvx * s;
            h.tvy += ((tyT - h.ty) * 140 - h.tvy * 13) * s; h.ty += h.tvy * s;
          }
        }
        const qt = W.q1.copy(W.lq).slerp(W.qI, up);
        qt.multiply(W.q2.setFromAxisAngle(W.Z, q.lay * (1 - 0.4 * up) * (1 - h.fit)));
        qt.multiply(W.q2.setFromEuler(W.e1.set(h.tx, h.ty, 0)));
        q.g.quaternion.slerp(qt, rm ? 1 : 1 - Math.exp(-dt * 18));
        const s0 = q.g.scale.x, s1 = s0 + (sc - s0) * (rm ? 1 : 1 - Math.exp(-dt * 10));
        q.g.scale.setScalar(s1);
        // the point she took it by stays under her hand
        W.t2.copy(h.grab).multiplyScalar(s1).applyQuaternion(q.g.quaternion);
        W.t3.copy(tg).sub(W.t2);
        q.g.position.lerp(W.t3, rm ? 1 : 1 - Math.exp(-dt * 26));
      }
      function sendBack(q, quiet) {
        if (!W || !q) return;
        if (reduced()) { q.anim = null; poseRest(q); return; }
        q.anim = { kind: 'back', t: 0, dur: 0.72, fp: q.g.position.clone(), fq: q.g.quaternion.clone(), fs: q.g.scale.x };
        if (!quiet && !snd('linen_roll', { volume: 0.3, rate: 1.35 })) cue('paper');
      }
      // to the gap that glows: the piece it wants turns to fit and sets with its weight; another touches the glass and is not taken
      function offer(q, right, onEnd) {
        const s = W.shards[setCount()];
        const dist = Math.hypot(q.g.position.x - s.at[0], q.g.position.y - s.at[1]);
        q.anim = { kind: 'offer', right, t: 0, a: clamp(0.2 + dist * 0.18, 0.24, 0.7), arc: clamp(dist - 0.6, 0, 1), fp: q.g.position.clone(), fq: q.g.quaternion.clone(), fs: q.g.scale.x,
          to: new W.T.Vector3(s.at[0], s.at[1], 0.22), ts: right ? 1 : K_FIT, onEnd, bumped: false, turned: false };
      }
      function stepAnim(q, dt) {
        const f = q.anim;
        f.t += dt;
        if (f.kind === 'back') {
          const u = Math.min(1, f.t / f.dur), e = ease(u);
          q.g.position.lerpVectors(f.fp, q.home, e).addScaledVector(W.ledgeN, Math.sin(u * Math.PI) * 0.16);
          q.g.quaternion.copy(f.fq).slerp(q.homeQ, e);
          q.g.scale.setScalar(lerp(f.fs, q.k, e));
          if (u >= 1) { q.anim = null; render(); }
          return;
        }
        if (f.t <= f.a) {   // it comes before the gap, turning upright
          const u = f.t / f.a, e = 1 - Math.pow(1 - u, 3);
          q.g.position.lerpVectors(f.fp, f.to, e); q.g.position.z += Math.sin(u * Math.PI) * 0.4 * f.arc;
          q.g.quaternion.copy(f.fq).slerp(W.qI, e);
          q.g.scale.setScalar(lerp(f.fs, f.ts, e));
          if (!f.turned && u > 0.25) { f.turned = true; snd('mirror_turn', { volume: 0.22, rate: 1.4 }); }
          return;
        }
        const t2 = f.t - f.a;
        q.g.quaternion.copy(W.qI); q.g.scale.setScalar(f.ts);
        if (f.right) {   // and goes in, faster and faster: glass has weight
          const u = Math.min(1, t2 / 0.2);
          q.g.position.set(f.to.x, f.to.y, lerp(0.22, 0.006, u * u));
          if (u >= 1) { q.anim = null; if (f.onEnd) f.onEnd(); render(); }
          return;
        }
        if (t2 < 0.16) { const u = t2 / 0.16; q.g.position.set(f.to.x, f.to.y, lerp(0.22, 0.1, u * u)); return; }
        if (!f.bumped) { f.bumped = true; if (!snd('glass_bump', { volume: 0.5 })) cue('click'); }
        const u = Math.min(1, (t2 - 0.16) / 0.42);
        q.g.position.set(f.to.x + Math.sin(u * Math.PI * 3) * 0.03 * (1 - u), f.to.y, lerp(0.1, 0.2, ease(u)));
        if (u >= 1) { q.anim = null; if (f.onEnd) f.onEnd(); sendBack(q); }
      }
      // ---- Her hand on the scene: take a piece up, carry it, let it go ----
      function grabPiece(pi, e, local) {
        const q = W.pieces[pi], h = hand;
        if (h.q && h.q !== q) { const old = h.q; letGo(); sendBack(old, true); }
        if (!h.grab) { const T = W.T; h.grab = new T.Vector3(); h.target = new T.Vector3(); h.prev = new T.Vector3(); h.vel = new T.Vector3(); }
        q.anim = null; q.held = true;
        h.q = q; h.sticky = false; h.tapDrop = false; h.id = e.pointerId; h.touch = e.pointerType === 'touch';
        h.x = h.downX = e.clientX; h.y = h.downY = e.clientY; h.downT = e.timeStamp || performance.now(); h.moved = false;
        if (local) h.grab.copy(local); else h.grab.set(0, 0, 0);
        h.lift = 0; h.fit = 0; h.gap = -1; h.tx = h.ty = h.tvx = h.tvy = 0; h.vel.set(0, 0, 0);
        const tp = carryPoint(h.x, h.y - handUp(), W.t1);
        h.target.copy(tp || q.g.position); h.prev.copy(h.target);
        try { el.canvas.setPointerCapture(e.pointerId); } catch (err) {}
        if (!snd('pin_click', { volume: 0.3, rate: 1.3 })) cue('click');
        view.idleT = performance.now();
        setHover(null);
        if (el.stage) el.stage.classList.add('is-holding');
        if (!view.panelKept) setHands(true);
      }
      function letGo() {
        const h = hand, q = h.q;
        if (!q) return null;
        q.held = false; h.q = null; h.sticky = false; h.gap = -1;
        if (h.id != null) { try { el.canvas.releasePointerCapture(h.id); } catch (err) {} }
        h.id = null;
        view.idleT = performance.now();
        if (el.stage) el.stage.classList.remove('is-holding');
        return q;
      }
      function putBack(quiet) { const q = letGo(); if (q) sendBack(q, quiet); }
      // she lets the piece go: over the gap that glows it is offered; over another open gap it is not its time; anywhere else it goes home
      function dropPiece() {
        const h = hand, q = h.q;
        if (!q) return;
        const tp = carryPoint(h.x, h.y - handUp(), W.t1);
        if (tp) h.target.copy(tp);
        const n = setCount(), g = gapUnder(h.target.x, h.target.y);
        letGo();
        if (g < n || n >= 9 || isDone()) { sendBack(q); return; }
        if (!view.gestureSeen) { view.gestureSeen = true; set(GESTURE_KEY, 'seen'); }   // she has done it herself: the ghost hand rests
        if (g !== n) {
          trayFeedback('Not that gap yet. The glowing gap comes first.', '');
          sendBack(q);
          return;
        }
        if (W.pieces.some((o) => o.anim && o.anim.kind === 'offer')) { sendBack(q); return; }
        const right = q.i === n;
        if (reduced()) { settle(q.i, right); if (!right) poseRest(q); return; }
        offer(q, right, () => settle(q.i, right, !right));
        render();
      }

      // ---- Keeping the scene in step with the game ----
      function syncWorld() {
        if (!W) return;
        const n = setCount();
        W.shards.forEach((s, i) => {
          const on = i < n;
          if (s.isSet !== on) { s.isSet = on; s.mesh.material = on ? s.setMat : s.gapMat; s.mesh.geometry = on ? s.setGeo : s.gapGeo; }
        });
        if (view.snapNext) {
          W.pieces.forEach((q) => { if (!q.anim && !q.held) poseRest(q); });
          W.cam.p = null;
        }
        view.snapNext = false;
      }
      // Act I: the picture of room i, cut to the shape of its gap (cover: the middle of the picture fills the gap), loaded when needed
      function gapPic(i) {
        W.pics = W.pics || [];
        if (W.pics[i]) return W.pics[i];
        const T = W.T, s = W.shards[i], bx = s.bx, ps = Math.max(bx.w / 760, bx.h / 480) * 0.92;
        const geo = W.shardGeo(s.base, bx, (X, Y) => [0.5 + (X - bx.cx) / (760 * ps), 0.5 - (Y - bx.cy) / (480 * ps)]);
        const tex = new T.TextureLoader().load(ROOM_PIC[i].src);
        tex.encoding = T.sRGBEncoding;
        return (W.pics[i] = { geo, mat: new T.MeshBasicMaterial({ map: tex, color: 0xffffff, toneMapped: false }) });
      }
      function roseSparks(i, color) {
        if (!W || !W.sparks || !W.bigRoses || reduced()) return;
        const a = W.bigRoses[i].at;
        W.sparks.emit({ x: a[0], y: a[1], z: a[2] + 0.06 }, W.lowPower ? 6 : 14, { color, size: [0.008, 0.022], speed: [0.1, 0.45], up: [0.02, 0.2], spread: 0.08, gravity: 0.15, life: [0.5, 1.0], alpha: 0.95 });
      }
      const ninthCenter = () => { if (!W) return null; const q = W.pieces[8]; return { x: q.g.position.x, y: q.g.position.y, z: q.g.position.z + 0.05 }; };
      function cameraPhase(now) {
        if (view.speakT && setCount() === 8 && (now - view.speakT) / 1000 < (reduced() ? SPEAK_CALM : 5.6)) return 'speaker';
        if (view.sealT && setCount() < 8 && (now - view.sealT) / 1000 < (reduced() ? SPEAK_CALM : 4.8)) return 'speaker';   // she sees the Order's seal
        if (view.symCallT && setCount() === 8 && (now - view.symCallT) / 1000 < (reduced() ? 1.0 : 2.3)) return 'speaker';   // she lifts her hand to the glass
        if (setCount() >= 9) return 'glass';
        return 'frame';
      }
      // The lens of each phase. The whole glass is framed with a wider lens, nearer: Hermes and Aurelia stand some 2.7 m before it
      // and 1.95 m to either side, and from further back a wide window (the Mac, the panel away) shows their heads in its lower
      // corners; from nearer, the slice of the room at their depth is narrow enough to leave them out, and the glass is framed the same.
      const FOV0 = 42;
      function fovFor(ph) {
        if (ph !== 'glass') return FOV0;
        const asp = W.camera.aspect || 1.6, tv0 = Math.tan(FOV0 * Math.PI / 360);
        const need = Math.max(2.25, 1.55 / asp) * asp;   // half the width of the view at the glass
        const tv = Math.max(tv0, (need - 1.4) / (2.55 * asp));   // half the width at their depth is then under 1.4 m
        return clamp(Math.atan(tv) * 360 / Math.PI, FOV0, 58);
      }
      function shotFor(ph) {
        const asp = W.camera.aspect || 1.6, tv = Math.tan(fovFor(ph) * Math.PI / 360);
        // square on to the side mirror, Aurelia behind the camera; low enough to see the floor of the glass, where she lays the piece
        if (ph === 'speaker') return { p: [2.2, 1.42, 2.1], l: [MIRROR_R.x - 0.05, 1.1, MIRROR_R.z] };
        if (ph === 'glass') {
          // the whole glass, a little low in the view, so the name under the house stays clear of the subtitles at the foot
          const d = Math.max(2.25 / tv, 1.55 / (tv * asp));
          return { p: [0, 2.68 + d * 0.0512, d], l: [0, 2.68, 0] };
        }
        // the frame and the velvet at its foot, as large as the window allows: her hand needs room on the pieces
        // (a strip is kept free under the velvet for the words that come up at the foot of the scene)
        const d = Math.max(3.35 / tv, 1.78 / (tv * asp));
        // a tall window (a phone) has height to spare: the scene sits a little higher still, clear of the status line and the tab
        const cy = 2.35 - Math.min(0.7, Math.max(0, d * tv - 3.35)) * 0.6;
        return { p: [0, cy + d * 0.07, 0.5 + d], l: [0, cy, 0.5] };
      }
      function placeCamera(dt, now, snap) {
        const cam = W.camera, c = W.cam;
        let p, l;
        const cf = cine && cine.active ? cine.frame(dt) : null;
        if (cf) { p = cf.p; l = cf.l; snap = true; }
        else {
          const ph = cameraPhase(now);
          // the side mirror is a cut, in and out: a glide there would pass through Aurelia, who stands between
          if (c.ph && ph !== c.ph && (ph === 'speaker' || c.ph === 'speaker')) snap = true;
          if (ph === 'glass' && c.ph !== 'glass') c.glassAt = now;
          c.ph = ph;
          if (view.phase !== ph && el.stage) el.stage.classList.toggle('is-glass', ph === 'glass');   // the glass fills the window: the notices stand further aside
          view.phase = ph;
          c.dist += (c.tDist - c.dist) * Math.min(1, dt * 4);
          const s = shotFor(ph);
          p = s.p.slice(); l = s.l.slice();
          if (ph !== 'speaker') for (let i = 0; i < 3; i++) p[i] = l[i] + (p[i] - l[i]) * c.dist;
          if (!reduced()) { const t = now / 1000; p[0] += Math.sin(t * 0.17) * 0.06; p[1] += Math.sin(t * 0.21) * 0.03; }
        }
        const fv = cf ? FOV0 : fovFor(c.ph);
        if (!c.p || snap) { c.p = p.slice(); c.l = l.slice(); c.fov = fv; }
        else {
          // into the glass the camera pushes in quickly, so Hermes and Aurelia leave the corners as the gold begins to run
          const push = c.ph === 'glass' && c.glassAt && now - c.glassAt < 2500;
          const k = 1 - Math.exp(-dt * (push ? 5.0 : 2.0));
          for (let i = 0; i < 3; i++) { c.p[i] += (p[i] - c.p[i]) * k; c.l[i] += (l[i] - c.l[i]) * k; }
          c.fov += (fv - c.fov) * k;   // the lens widens as the camera comes in to the glass, at the same pace
        }
        if (Math.abs(cam.fov - c.fov) > 0.01) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
        cam.position.set(c.p[0], c.p[1], c.p[2]);
        cam.lookAt(c.l[0], c.l[1], c.l[2]);
        // a piece that sets is felt: the room gives a little, once
        if (view.kick > 0.002 && !cf && !reduced()) { cam.position.z -= 0.07 * view.kick; cam.position.y += Math.sin(now * 0.055) * 0.012 * view.kick; view.kick *= Math.exp(-dt * 7); } else view.kick = 0;
        // the panel fell away or came back, and the canvas changed its size at once: the picture stays where it was, and slides to
        // its new middle only when her hand is empty (the room never moves under a piece she is carrying)
        const sh = view.shift;
        if (Math.abs(sh[0]) > 0.5 || Math.abs(sh[1]) > 0.5) {
          const k = hand.q ? 1 : reduced() ? 0 : Math.exp(-dt * 3.2), w = el.canvas.clientWidth, h = el.canvas.clientHeight;
          sh[0] *= k; sh[1] *= k;
          cam.setViewOffset(w, h, -sh[0], -sh[1], w, h);
        } else if (cam.view && cam.view.enabled) { sh[0] = sh[1] = 0; cam.clearViewOffset(); }
      }
      function climbWorld(ahead) { const c = climbAt(performance.now() + (ahead || 0)); return [gx(c.x), gy(c.y)]; }
      function openingShots() {
        return [
          { from: { p: [0, 4.7, 13.4], l: [0, 2.6, 0] }, to: { p: [0, 3.5, 10.6], l: [0, 2.8, 0] }, dur: 6, kicker: 'STATION 28', title: 'THE STAGE OF THE MIRROR SPEAKER', line: 'The last stair ends on a stage. The house is dark and empty; only the footlights burn.' },
          { from: { p: [1.0, 2.5, 4.4], l: [0, 3.0, 0] }, to: { p: [-0.5, 3.0, 3.3], l: [0, 3.1, 0] }, dur: 5.5, line: 'In the middle of the boards, in a great gilt frame, a mirror broken into nine. Where the pieces are missing, colours turn and turn.' },
          { from: { p: [1.95, 1.7, 2.55], l: [MIRROR_R.x - 0.05, 1.4, MIRROR_R.z] }, to: { p: [2.35, 1.62, 1.85], l: [MIRROR_R.x - 0.05, 1.42, MIRROR_R.z] }, dur: 6, line: 'In a mirror at the side of the stage, a woman in grey who is not on the stage. She draws a straight line on the glass, and is gone.' }
        ];
      }
      function closingShots() {
        const asp = W.camera.aspect || 1.6, tv = Math.tan(FOV0 * Math.PI / 360);   // the films are shot with the room's own lens
        // The light on the far road sits close to the left of the gilt frame, and the intercepted line comes up at the top of the
        // picture: the camera keeps the light on the left third and under the middle, the frame at the edge, and pushes in slowly.
        // It aims where the light will be half-way through the two shots (it climbs on while they play).
        const c = climbWorld(7000);
        const z = clamp(0.3 / (tv * asp), W.photo ? 1.1 : 0.95, W.photo ? 1.7 : 1.25), hh = z * tv, hw = hh * asp;
        const l = [c[0] + 0.34 * hw, c[1] + 0.3 * hh, 0];
        const near = { p: [l[0] + 0.05, l[1] + 0.03, z], l }, far = { p: [l[0] + 0.1, l[1] + 0.06, z * 1.3], l: [l[0], l[1] + 0.01, 0] };
        // the last shot: from behind Hermes and Aurelia, who stand either side of the glass, and back until both are in the picture
        // (a narrow window goes further back, as far as the royal box)
        const zEnd = clamp(2.8 + 2.45 / (tv * asp), 10, 12.1), zStart = Math.min(zEnd - 2.2, 2.8 + Math.max(3.6, 2.1 / (tv * asp)));
        return [
          // (it opens a step further back and a little lower, so the name in letters of light under the house sits inside the
          // picture, above the bar and the line of the film)
          { from: { p: [0, 2.95, 7.0], l: [0, 2.72, 0] }, to: far, dur: 6, line: 'Far behind the house in the glass, on a mountain road, a small light is climbing.' },
          { from: far, to: near, dur: 8, linear: true, line: '' },
          { from: { p: [1.95, 1.72, 2.55], l: [MIRROR_R.x - 0.05, 1.42, MIRROR_R.z] }, to: { p: [2.35, 1.64, 1.85], l: [MIRROR_R.x - 0.05, 1.45, MIRROR_R.z] }, dur: 6, line: '“The glass is whole. Go where it has shown you.” The woman in grey draws her line, and the side mirror is only a mirror again.' },
          // (on a tall window the picture looks a little lower, so the two of them stand above the words of the film)
          { from: { p: [0, 1.75, zStart], l: [0, 2.45, 0] }, to: { p: [0, asp < 1 ? 2.7 : 3.3, zEnd], l: [0, asp < 1 ? 2.0 : 2.75, 0] }, dur: 6.5, line: 'Hermes and Aurelia stand before the whole mirror for a long time, and neither of them says a word.' }
        ];
      }

      // ---- Pointing: the pieces on the velvet, the arches in the whole glass ----
      function pick(e) {
        const T = W.T, c = el.canvas, r = c.getBoundingClientRect();
        const ray = W.ray;
        ray.setFromCamera(W.v2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), W.camera);
        const p = part();
        if (p === 2 && symCount() < 3) {   // the roses of the frame: the nearest within reach of the touch (never under 44 px to the hand)
          const hit = ray.intersectObjects(W.bigRoses.map((b) => b.hit), false)[0];
          if (hit) return { kind: 'rose', i: hit.object.userData.rose };
          const reach = e.pointerType === 'touch' ? 36 : 24;
          let best = -1, bd = reach;
          W.bigRoses.forEach((b) => {
            const v = W.t3.set(b.at[0], b.at[1], b.at[2]).project(W.camera);
            const d = Math.hypot(r.left + (v.x + 1) / 2 * r.width - e.clientX, r.top + (1 - v.y) / 2 * r.height - e.clientY);
            if (d < bd) { bd = d; best = b.i; }
          });
          return best >= 0 ? { kind: 'rose', i: best } : null;
        }
        if (p === 1 || p === 2) {
          const free = W.pieces.filter((q) => q.g.visible && !q.held && (!q.anim || q.anim.kind === 'back') && (p === 1 ? q.i < 8 && q.i >= setCount() : q.i === 8 && ninthGiven() && symCount() >= 3));
          const hit = ray.intersectObjects(free.map((q) => q.mesh), false)[0];
          if (hit) { const q = W.pieces[hit.object.userData.piece]; return { kind: 'piece', i: q.i, local: q.g.worldToLocal(hit.point.clone()) }; }
          // a finger is not a needle: the nearest piece within reach of the touch counts (a piece is never smaller than 44 px to the hand)
          const reach = e.pointerType === 'touch' ? 34 : 22;
          let best = null, bd = reach;
          free.forEach((q) => {
            const v = W.t3.copy(q.inside).applyMatrix4(q.g.matrixWorld).project(W.camera);
            const d = Math.hypot(r.left + (v.x + 1) / 2 * r.width - e.clientX, r.top + (1 - v.y) / 2 * r.height - e.clientY);
            if (d < bd) { bd = d; best = q; }
          });
          return best ? { kind: 'piece', i: best.i, local: best.inside.clone() } : null;
        }
        if (p === 3) {
          const o = ray.ray.origin, d = ray.ray.direction;
          if (Math.abs(d.z) < 1e-5) return null;
          const t = (0.02 - o.z) / d.z;
          if (t <= 0) return null;
          const x = (o.x + d.x * t) / S + 300, y = 750 - (o.y + d.y * t - GY) / S;
          const i = ARCHES.findIndex((a) => x >= a.x0 - 2 && x <= a.x1 + 2 && y >= a.top - 2 && y <= a.bottom + 2);
          if (i >= 0) return { kind: 'arch', i };
          return x > 70 && x < 530 && y > 90 && y < 750 ? { kind: 'glass' } : null;
        }
        return null;
      }
      function setHover(h) {
        view.hover = h && (h.kind === 'piece' || h.kind === 'arch' || h.kind === 'rose') ? h : null;
        if (view.hover && view.hover.kind === 'piece') view.idleT = performance.now();   // her hand is at a piece: the ghost hand keeps out of the way
        if (el.canvas) el.canvas.style.cursor = !view.hover ? '' : view.hover.kind === 'piece' ? 'grab' : 'pointer';
      }
      function bindPointer() {
        const c = el.canvas;
        if (!c || c.__mstagePointer) return;
        c.__mstagePointer = true;
        c.addEventListener('pointermove', (e) => {
          if (!W || (cine && cine.active)) return;
          const h = hand;
          if (h.q && (h.sticky || e.pointerId === h.id)) {
            h.x = e.clientX; h.y = e.clientY;
            if (!h.moved && Math.hypot(h.x - h.downX, h.y - h.downY) > 8) h.moved = true;
            if (h.tapDrop && Math.hypot(h.x - h.downX, h.y - h.downY) > 12) h.tapDrop = false;   // the second press became a drag
            return;
          }
          if (!h.q) setHover(pick(e));
        });
        c.addEventListener('pointerleave', () => { if (!hand.q) setHover(null); });
        c.addEventListener('pointerdown', (e) => {
          if (!W || (cine && cine.active)) return;
          const h = hand;
          if (h.q && h.sticky) {
            // she took it up with a tap, and it stayed in her hand: this press carries it on (or takes up another piece instead)
            const other = pick(e);
            e.preventDefault();
            if (other && other.kind === 'piece' && other.i !== h.q.i) { grabPiece(other.i, e, other.local); return; }
            h.sticky = false; h.id = e.pointerId; h.touch = e.pointerType === 'touch'; h.x = h.downX = e.clientX; h.y = h.downY = e.clientY; h.moved = true;
            h.tapDrop = true;   // until the finger moves, the piece goes where she taps (not a finger's breadth above it)
            try { c.setPointerCapture(e.pointerId); } catch (err) {}
            return;
          }
          if (h.q) return;
          const hit = pick(e);
          if (!hit) return;
          e.preventDefault();
          if (hit.kind === 'piece') grabPiece(hit.i, e, hit.local);
          else if (hit.kind === 'arch') touchArch(hit.i);
          else if (hit.kind === 'rose') touchRose(hit.i);
          else if (hit.kind === 'glass' && part() === 3) archFeedback('Snow and stone. Find the arches of the loggia.', '');
          if (el.stage) el.stage.focus({ preventScroll: true });
        });
        c.addEventListener('pointerup', (e) => {
          const h = hand;
          if (!W || !h.q || e.pointerId !== h.id) return;
          h.x = e.clientX; h.y = e.clientY;
          try { c.releasePointerCapture(e.pointerId); } catch (err) {}
          // a short tap that did not move: the piece stays in her hand, lifted, and the next press sets it down (timed by the
          // events themselves, so a busy frame on a slow machine does not make a tap a drop)
          if (!h.moved && (e.timeStamp || performance.now()) - h.downT < 450) { h.sticky = true; h.id = null; return; }
          dropPiece();
        });
        c.addEventListener('pointercancel', (e) => { if (hand.q && e.pointerId === hand.id) putBack(); });
        c.addEventListener('wheel', (e) => { if (!W || (el.howto && el.howto.contains(e.target)) || (lessonEl && lessonEl.contains(e.target))) return; e.preventDefault(); W.cam.tDist = clamp(W.cam.tDist * Math.exp(e.deltaY * 0.001), 0.7, 1.15); }, { passive: false });
      }
      // the keyboard on the stage: the arrows walk over the pieces (or the arches), Enter lays (or counts)
      if (el.stage) el.stage.addEventListener('keydown', (e) => {
        if (e.target !== el.stage || (cine && cine.active)) return;
        const p = part(), roses = p === 2 && symCount() < 3;
        if (p === 4 && el.dialFace && !el.dial.hidden && /^Arrow|^Page/.test(e.key)) { e.preventDefault(); dialTurn(/Right|Up/.test(e.key) ? (e.shiftKey || e.key === 'PageUp' ? 10 : 1) : (e.shiftKey || e.key === 'PageDown' ? -10 : -1)); return; }
        const list = p === 1 ? TRAY.filter((pi) => pi >= setCount()) : roses ? [0, 1, 2, 3, 4, 5, 6, 7] : p === 2 ? [8] : p === 3 ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [];
        if (!list.length) return;
        const kind = p === 3 ? 'arch' : roses ? 'rose' : 'piece';
        const at = view.hover && view.hover.kind === kind ? list.indexOf(view.hover.i) : -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
          setHover({ kind, i: list[(at + step + list.length) % list.length] });
        } else if ((e.key === 'Enter' || e.key === ' ') && at >= 0) {
          e.preventDefault();
          if (kind === 'piece') attempt(view.hover.i); else if (kind === 'rose') touchRose(view.hover.i); else touchArch(view.hover.i);
        }
      });

      // ---- Labels over the scene that follow the camera: the gaps, the piece under the pointer, the counted arches ----
      let marks = null;
      function buildMarks() {
        if (marks || !el.stage) return marks;
        const hud = el.stage.querySelector('.chasm3d-hud') || el.stage;
        const box = document.createElement('div');
        box.className = 'mstage-marks'; box.setAttribute('aria-hidden', 'true');
        const mk = (cls, html) => { const s = document.createElement('span'); s.className = cls; s.innerHTML = html; box.appendChild(s); return s; };
        const gaps = PIECES.map((p) => mk('ms-n', p.n));
        const next = mk('ms-next', '');
        const hover = mk('ms-hover', '');
        const arch = [0, 1, 2, 3, 4].map(() => mk('ms-arch', ''));
        // the ghost hand: it shows, once, on the scene itself, how a piece is carried from the velvet to the gap that glows
        const dots = [0, 1, 2, 3, 4, 5].map(() => mk('ms-dot', ''));
        const ghost = mk('ms-ghost', '<svg viewBox="0 0 48 60" width="46" height="58" aria-hidden="true"><path class="gh-piece" d="M6 40 L20 30 L42 36 L36 54 L14 56 Z"/>'
          + '<g class="gh-hand"><rect x="10" y="10" width="7" height="24" rx="3.5"/><rect x="18" y="4" width="7" height="28" rx="3.5"/><rect x="26" y="7" width="7" height="26" rx="3.5"/><rect x="34" y="13" width="6.5" height="22" rx="3.2"/>'
          + '<path d="M10 27 L40.5 27 L40.5 38 Q40.5 50 27 50 L22 50 Q14 50 9 43 L3 33 Q1 29 4.5 27.5 Q7.5 26.5 10 30 Z"/></g></svg>');
        const cap = mk('ms-ghost-cap', 'Pick up a piece and carry it to the gap that glows');
        // Act II: her pale hand that glides from rose to rose, and a ring on the rose under the keyboard
        const her = mk('ms-her-hand', '<svg viewBox="0 0 48 60" width="44" height="55" aria-hidden="true"><g><rect x="10" y="10" width="7" height="24" rx="3.5"/><rect x="18" y="4" width="7" height="28" rx="3.5"/><rect x="26" y="7" width="7" height="26" rx="3.5"/><rect x="34" y="13" width="6.5" height="22" rx="3.2"/>'
          + '<path d="M10 27 L40.5 27 L40.5 38 Q40.5 50 27 50 L22 50 Q14 50 9 43 L3 33 Q1 29 4.5 27.5 Q7.5 26.5 10 30 Z"/></g></svg>');
        const roseRing = mk('ms-rose-ring', '');
        [ghost, cap, her, roseRing].concat(dots).forEach((n) => { n.style.display = 'none'; });
        hud.insertBefore(box, hud.firstChild);
        marks = { box, gaps, next, hover, arch, ghost, cap, dots, her, roseRing, on: null, v: null, nextKey: '', hoverKey: '' };
        return marks;
      }
      function placeMarks(on) {
        const m = buildMarks();
        if (!m) return;
        if (on !== m.on) { m.on = on; m.box.classList.toggle('is-on', on); }
        if (!on) return;
        const c = el.canvas, w = c.clientWidth, h = c.clientHeight, ox = c.offsetLeft, oy = c.offsetTop;
        const v = m.v || (m.v = new W.T.Vector3());
        const at = (x, y, z) => { v.set(x, y, z).project(W.camera); return { x: ox + (v.x + 1) / 2 * w, y: oy + (1 - v.y) / 2 * h, ok: v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02 }; };
        const putAt = (node, p, shift) => { node.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) ' + (shift || 'translate(-50%,-50%)'); node.style.visibility = p.ok ? '' : 'hidden'; };
        const n = setCount(), healed = n >= 9;
        W.shards.forEach((s, i) => {
          const show = !healed && i > n;
          m.gaps[i].style.display = show ? '' : 'none';
          if (show) putAt(m.gaps[i], at(s.center[0], s.center[1], 0.05));
        });
        const showNext = !healed && (n < 8 || (ninthGiven() && symCount() >= 3));
        m.next.style.display = showNext ? '' : 'none';
        if (showNext) {
          const nm = n < 8 && nameHint(), pc = n < 8 && pieceHint(), key = n + (nm ? 'n' : '') + (pc ? 'p' : '');
          if (key !== m.nextKey) {
            m.nextKey = key;
            m.next.classList.toggle('has-pic', n < 8);
            m.next.classList.toggle('has-piece', pc);
            m.next.innerHTML = '<b>Gap ' + PIECES[n].n + '</b>' + (n < 8 ? '<img src="' + ROOM_PIC[n].src + '" alt="" width="64" height="40">' + (nm ? '<i>' + PIECES[n].room + '</i>' : '')
              + (pc ? '<i class="ms-next-piece">Its piece: ' + PIECES[n].short.toLowerCase() + '</i>' : '') : '<i>the last piece</i>');
          }
          putAt(m.next, at(W.shards[n].center[0], W.shards[n].center[1], 0.05));
        }
        const hv = view.hover;
        if (hv && hv.kind === 'piece' && !hand.q && W.pieces[hv.i] && !W.pieces[hv.i].anim && hv.i >= n) {
          const key = 'p' + hv.i;
          if (key !== m.hoverKey) { m.hoverKey = key; m.hover.innerHTML = '<b>' + PIECES[hv.i].drawing.charAt(0).toUpperCase() + PIECES[hv.i].drawing.slice(1) + '</b><i>' + (hv.i === 8 ? 'the piece the Mirror Speaker gave' : 'try it in Gap ' + PIECES[n].n) + '</i>'; }
          const g = W.pieces[hv.i].g.position;
          m.hover.style.display = '';
          // kept whole inside the window: the pieces at the ends of the velvet sit near its edges on a phone
          const hp = at(g.x, g.y + 0.3, g.z + 0.05), hw = m.hover.offsetWidth / 2 + 6;
          hp.x = Math.max(ox + hw, Math.min(ox + w - hw, hp.x));
          putAt(m.hover, hp, 'translate(-50%,-100%)');
        } else m.hover.style.display = 'none';
        // her pale hand, gliding from rose to rose while she shows the round
        const tnow = performance.now(), herOn = n === 8 && sym.phase === 'show' && sym.hand >= 0;
        m.her.style.display = herOn ? '' : 'none';
        if (herOn) {
          const b = W.bigRoses[sym.hand], p = at(b.at[0], b.at[1], b.at[2]);
          const k = reduced() || !m.herP || tnow - (m.herT || 0) > 400 ? 1 : 1 - Math.exp(-(tnow - m.herT) / 1000 * 13);
          m.herP = m.herP ? { x: m.herP.x + (p.x - m.herP.x) * k, y: m.herP.y + (p.y - m.herP.y) * k, ok: p.ok } : p;
          putAt(m.her, m.herP, 'translate(-30%,-8%)');
        } else m.herP = null;
        m.herT = tnow;
        const rh = view.hover && view.hover.kind === 'rose' && n === 8 && sym.phase === 'turn' ? W.bigRoses[view.hover.i] : null;
        m.roseRing.style.display = rh ? '' : 'none';
        if (rh) putAt(m.roseRing, at(rh.at[0], rh.at[1], rh.at[2]));
        placeGhost(m, at);
        const cc = counted();
        m.arch.forEach((node, k) => {
          const i = cc[k];
          const show = healed && i !== undefined && !(view.nameT && named() && performance.now() - view.nameT > 8000);
          node.style.display = show ? '' : 'none';
          if (show) { node.textContent = String(k + 1); const a = W.archMeshes[i].center; putAt(node, at(a[0], a[1], 0.05)); }
        });
      }

      // The ghost hand shows the motion twice, rests, and comes back while she has not done it herself; it never starts from a piece
      // of the eight (that would choose for her): it rises from the middle of the velvet, where only the ninth ever lies.
      function ghostWanted(now) {
        if (view.gestureSeen || hand.q || !W || isDone() || busy() || view.phase !== 'frame') return false;
        const n = setCount();
        if (n >= 9 || (n === 8 && (!ninthGiven() || symCount() < 3))) return false;
        return now - view.openT > 3600 && now - view.idleT > 1800;
      }
      function placeGhost(m, at) {
        const now = performance.now(), want = ghostWanted(now), rm = reduced();
        if (want && !view.handOn) view.handT0 = now;
        view.handOn = want;
        const CYCLE = 4.6, e = (now - view.handT0) / 1000, pass = Math.floor(e / CYCLE), tt = e - pass * CYCLE;
        const show = want && (rm || pass % 5 < 2);
        const disp = show ? '' : 'none';
        if (m.ghost.style.display !== disp) { m.ghost.style.display = disp; m.cap.style.display = disp; m.dots.forEach((d) => { d.style.display = disp; }); }
        if (!show) return;
        const s = W.shards[setCount()], f = W.ghostFrom;
        const a = at(f.x, f.y, f.z), b = at(s.center[0], s.center[1], 0.2);
        let u = 0.62, op = 0.92, press = 1;   // with reduced motion the hand does not move: it rests on the way, the trail lit
        if (!rm) {
          if (tt < 0.5) { u = 0; op = tt / 0.5; press = 0; }
          else if (tt < 0.9) { u = 0; op = 1; press = (tt - 0.5) / 0.4; }
          else if (tt < 2.9) { u = ease((tt - 0.9) / 2.0); op = 1; press = 1; }
          else if (tt < 3.3) { u = 1; op = 1; press = 1 - (tt - 2.9) / 0.4; }
          else if (tt < 3.9) { u = 1; op = 1 - (tt - 3.3) / 0.6; press = 0; }
          else { u = 1; op = 0; press = 0; }
        }
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, bow = 0.14 * len;
        const on = (v) => ({ x: a.x + dx * v + (-dy / len) * Math.sin(v * Math.PI) * bow, y: a.y + dy * v + (dx / len) * Math.sin(v * Math.PI) * bow });
        const hp = on(u);
        m.ghost.style.transform = 'translate(' + hp.x.toFixed(1) + 'px,' + hp.y.toFixed(1) + 'px) translate(-50%,-62%) scale(' + (1 - 0.1 * press).toFixed(3) + ')';
        m.ghost.style.opacity = (op * 0.95).toFixed(2);
        m.ghost.classList.toggle('is-press', press > 0.5);
        m.dots.forEach((d, k) => {
          const v = (k + 1) / 7, q = on(v);
          d.style.transform = 'translate(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px) translate(-50%,-50%)';
          d.style.opacity = (rm ? 0.85 : op * (u >= v ? 0.9 : 0.22)).toFixed(2);
        });
        const cp = at(0, 1.2, 0.46);   // its one line sits on the foot of the frame, clear of the pieces
        m.cap.style.transform = 'translate(' + cp.x.toFixed(1) + 'px,' + cp.y.toFixed(1) + 'px) translate(-50%,-50%)';
        // the name of a piece under her pointer takes the place of the line (they sit at the same height)
        m.cap.style.opacity = m.hover.style.display !== 'none' ? '0' : (rm ? 1 : Math.min(1, op * 1.4)).toFixed(2);
      }

      // ---- The scene is the interface: while she sets the mirror by hand, the side panel falls away ----
      const bodyEl = modal.querySelector('.chasm3d-body');
      let panelTab = null;
      function midOnPage() {   // where the middle of the glass is on the page, as it is drawn now
        const r = el.canvas.getBoundingClientRect();
        W.camera.updateMatrixWorld();
        const v = W.t3.set(0, 2.7, 0).project(W.camera);
        return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height];
      }
      function setHands(on) {
        if (!W || !bodyEl || view.hands === on) return;
        const a = midOnPage();
        view.hands = on;
        bodyEl.classList.toggle('is-hands', on);
        if (on) bodyEl.scrollTop = 0;
        W.camera.clearViewOffset();
        fit();
        const b = midOnPage();
        // the canvas changed its size at once; the picture stays where it was and slides to its new middle (placeCamera) once her
        // hand is empty (with reduced motion it goes there in one step then: never while she holds a piece)
        view.shift[0] = a[0] - b[0]; view.shift[1] = a[1] - b[1];
        if (!panelTab && el.stage) {
          panelTab = document.createElement('button');
          panelTab.type = 'button'; panelTab.className = 'mstage-panel-tab';
          panelTab.innerHTML = '<span aria-hidden="true">◧</span> Panel';
          panelTab.setAttribute('aria-label', 'Show the side panel again'); panelTab.title = 'Show the panel';
          panelTab.addEventListener('click', () => {
            view.panelKept = true;   // she asked for it: it stays for the rest of this visit
            setHands(false);
            const target = focusTarget();
            if (target) target.focus({ preventScroll: true });
          });
          el.stage.appendChild(panelTab);
        }
        if (panelTab) panelTab.hidden = !on;
      }

      function drawFrame(now, dt) {
        if (!W) return;
        const t = now / 1000, rm = reduced(), n = setCount(), done = isDone();
        // the gaps: the turning colours, the next one glowing gold
        if (!rm) { W.kal.rotation += dt * 0.12; }
        const pulse = rm ? 0.8 : 0.55 + 0.45 * Math.sin(t * 3.2);
        const heal = healAmount(now);
        RES.value.set(Math.max(1, el.canvas.clientWidth), Math.max(1, el.canvas.clientHeight));
        W.shards.forEach((s, i) => {
          // once the nine are in, the cracks carry the gold (below): the edges of the pieces step aside
          s.edge.visible = n < 9;
          const eg = s.edge.userData.glow;
          if (s.isSet) {
            s.flash = Math.max(0, s.flash - dt * 0.7);
            s.setMat.emissiveIntensity = (W.setGlow || 0.35) + s.flash * 1.4;
            s.edge.material.opacity = 0.62 + s.flash * 0.38;
            s.edge.material.color.setHex(0xf7dc8c);
            if (eg) eg.material.opacity = 0.16 + s.flash * 0.84;   // mended in gold: it glows as it sets, and keeps a little of it
          } else {
            const next = i === n && (n < 8 || (ninthGiven() && symCount() >= 3));
            const under = !!hand.q && hand.gap === i;   // the gap her piece is over
            const hue = (t * 0.05 + i * 0.11) % 1;
            // Act I: the glowing gap shows its room (the Quest Map's picture of it), warm, breathing with the gold of its edge
            const pm = next && n < 8 ? gapPic(i) : null, mat = pm ? pm.mat : s.gapMat;
            if (s.mesh.material !== mat) { s.mesh.material = mat; s.mesh.geometry = pm ? pm.geo : s.gapGeo; }
            if (pm) pm.mat.color.setRGB(1, 0.93, 0.82).multiplyScalar(under ? 1 : 0.8 + 0.2 * pulse);
            s.gapMat.color.setHSL(hue, 0.35, under ? 0.64 : next ? 0.5 + 0.18 * pulse : 0.36);
            s.edge.material.opacity = under ? 1 : next ? 0.45 + 0.55 * pulse : 0.3;
            s.edge.material.color.setHex(under ? 0xfff6d8 : next ? 0xffe07a : 0xb89a60);
            if (eg) eg.material.opacity = under ? 0.9 : next ? 0.2 + 0.45 * pulse : 0;
          }
        });
        W.seatLight.intensity = Math.max(0, W.seatLight.intensity - dt * 2.2);
        // the healing: the cracks run with gold, then the whole picture comes through
        // the healing: the cracks run with gold; one by one, I to IX, the glimpses give way to their part of the whole picture and
        // the cracks close under them; then the nine are one glass
        const h = heal, he = view.healT ? (now - view.healT) / 1000 : 99, fr = healFront(now), sweeping = n >= 9 && !!view.healT && !rm && he < healEnd;
        // the cracks: faint while the frame fills; when the ninth sets, gold runs out along them from the impact (a white-hot head
        // at its front), they stay gold while the picture comes through, and fade once it is whole
        const cc0 = W.crackCore.uniforms, cg0 = W.crackGlow.uniforms;
        if (n < 9) { W.crackCore.opacity = 0.22; cc0.uPx.value = 1.4; cc0.uFront.value = 1e6; cc0.uDim.value = 1; cc0.uHot.value = 0; W.crackGlow.opacity = 0; }
        else {
          const on = h < 1 ? (1 - ease(h)) * clamp(he / 0.35, 0, 1) : 0;
          // 2-3 px of gold on any screen; the halo is kept in proportion to the window (a phone's glass is a third of a Mac's)
          const fw = clamp(Math.min(RES.value.x, RES.value.y) / 800, 0.55, 1);
          W.crackCore.opacity = 0.95 * on; W.crackGlow.opacity = 0.6 * on;
          cc0.uPx.value = 1.4 + (0.6 + 0.6 * fw) * clamp(he / 0.35, 0, 1); cg0.uPx.value = 7 * fw;
          cc0.uFront.value = cg0.uFront.value = fr.gold; cc0.uDim.value = 0.3; cg0.uDim.value = 0.08;
          cc0.uHot.value = cg0.uHot.value = sweeping && fr.gold < HEAL.goldReach - 4 ? 1 : 0;
        }
        // the whole picture comes through behind the gold, inside a circle that grows from the impact; a thin gold band on its edge
        W.whole.material.opacity = n >= 9 ? 1 : 0;
        W.whole.visible = n >= 9 && fr.pic > 0.5;
        W.mask.uMaskR.value = fr.pic * S;
        W.mask.uRim.value = sweeping && fr.pic < HEAL.reach - 2 ? 1 : 0;
        if (sweeping) {
          // each glimpse rings as the picture reaches its middle; sparks ride the gold where it runs
          W.shards.forEach((s, i) => { if (s.healStep !== view.healT && fr.pic * 0.8 >= s.d0) { s.healStep = view.healT; healNote(i, view.healNotes = (view.healNotes || 0) + 1); } });
          if (W.sparks && !W.lowPower) W.cracks.forEach((c) => {
            if (fr.gold <= 2 || fr.gold >= c.end || now - c.t < 110) return;
            c.t = now;
            let k = 1; while (k < c.dist.length - 1 && c.dist[k] < fr.gold) k++;
            const u = clamp((fr.gold - c.dist[k - 1]) / Math.max(1e-3, c.dist[k] - c.dist[k - 1]), 0, 1), a = c.pts[k - 1], b = c.pts[k];
            W.sparks.emit({ x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, z: 0.05 }, 1, { color: 0xffe08a, size: [0.008, 0.02], speed: [0.03, 0.15], up: [0.02, 0.1], spread: 0.02, gravity: 0.05, life: [0.4, 0.8], alpha: 0.95 });
          });
        }
        if (n >= 9 && view.healT && !view.bloomT && !rm && he >= healEnd) bloom();
        if (W.far) { W.far.visible = h > 0.001; W.far.material.opacity = ease(h); }
        // the snow in the glass
        W.snowMat.opacity = h * 0.85;
        if (h > 0.01) {
          const gust = Math.sin(t * 0.28) * 7;
          W.flakes.forEach((f, i) => {
            if (!rm) { f.y += f.v * dt; f.x += (gust + Math.sin(t * (f.freq || 0.8) + f.ph) * (f.amp || 6)) * dt; }
            if (f.y > 744 || !W.inArch(f.x, f.y)) { let tries = 0; do { f.x = 76 + Math.random() * 448; f.y = 94 + Math.random() * 40; tries++; } while (!W.inArch(f.x, f.y) && tries < 20); }
            W.snowPos[i * 3] = gx(f.x); W.snowPos[i * 3 + 1] = gy(f.y); W.snowPos[i * 3 + 2] = 0;
          });
          W.snowGeo.attributes.position.needsUpdate = true;
        }
        // the small light on the far road
        const cl = climbAt(now), cvis = clamp((h - 0.5) * 2, 0, 1);
        const cx = gx(cl.x), cy = gy(cl.y);
        W.climber.position.set(cx, cy + 0.035, 0.026); W.climber.material.opacity = cvis * 0.95;
        W.torch.position.set(cx + 0.028, cy + 0.075, 0.03); W.torch.material.opacity = cvis * (rm ? 0.85 : 0.7 + 0.25 * Math.sin(t * 9) * Math.sin(t * 3.3));
        const blink = rm ? 0 : Math.max(0, Math.sin(t * 1.3) - 0.92) * 12;
        W.glint.position.set(cx - 0.008, cy + 0.03, 0.032); W.glint.material.opacity = cvis * blink;
        W.roadLamps.forEach((s, k) => {
          const v = ROAD[k + 1], on = v ? clamp((cl.f - (k + 1)) * 3, 0, 1) : 0;
          s.visible = on * cvis > 0.01;
          if (!s.visible) return;
          s.position.set(gx(v[0]), gy(v[1]) + 0.012, 0.027);
          const pulseL = rm ? 1 : 0.92 + 0.16 * Math.sin(t * 4.7 + k * 1.9);
          s.scale.setScalar(0.04 * pulseL);
          s.material.opacity = cvis * on * (rm ? 0.7 : 0.64 + 0.14 * Math.sin(t * 5.3 + k * 1.9));
        });
        // the arches: counted ones lit, the one under the pointer outlined, a door touched by mistake flushes
        const cc = counted();
        W.archMeshes.forEach((a, i) => {
          const isCounted = i < 5 && cc.indexOf(i) >= 0;
          const fl = view.archFlash[i] ? clamp(1 - (now - view.archFlash[i]) / 900, 0, 1) : 0;
          a.fill.material.opacity = n >= 9 ? (isCounted ? 0.5 + 0.45 * fl : i >= 5 ? 0.6 * fl : 0) : 0;
          const hv = view.hover && view.hover.kind === 'arch' && view.hover.i === i && n >= 9 && !done;
          const hinted = n >= 9 && !done && part() === 3 && i < 5 && !isCounted && archHint() ? (rm ? 0.8 : 0.6 + 0.3 * Math.sin(t * 3 + i)) : 0;   // the last hint
          a.line.material.opacity = hv ? 0.95 : isCounted ? 0.5 : hinted;
        });
        // Act II: the roses of the frame; her light lilac (fading through each step), Silvia's answer a gold bloom, a wrong one red
        const rmHover = view.hover && view.hover.kind === 'rose' && sym.phase === 'turn' ? view.hover.i : -1, twinNext = twinWanted();
        W.bigRoses.forEach((b) => {
          const herLit = n === 8 && sym.her === b.i ? clamp(1 - (now - sym.herT) / (sym.step * 1.1), 0.3, 1) : 0;
          b.lit += (herLit - b.lit) * (rm ? 1 : Math.min(1, dt * 14));
          const f = sym.flash[b.i], fe = f ? (now - f.t) / 1000 : 9;
          const ok = f && f.ok ? clamp(1 - fe / 0.9, 0, 1) : 0, bad = f && !f.ok ? clamp(1 - fe / 0.9, 0, 1) : 0;
          const turn = n === 8 && sym.phase === 'turn' && !rm ? 0.08 + 0.06 * Math.sin(t * 2.4 + b.i) : 0;   // her turn: the roses breathe
          b.her.material.opacity = 0.95 * b.lit + turn;
          const tw = twinNext === b.i ? (rm ? 0.5 : 0.4 + 0.2 * Math.sin(t * 3.2)) : 0;   // the last hint: the next twin glows gold
          b.you.material.opacity = Math.max(0.95 * ok, tw);
          b.her.visible = b.her.material.opacity > 0.005; b.you.visible = b.you.material.opacity > 0.005;   // no blending cost for a glow nobody sees
          b.heartMat.emissive.setRGB(0.5 * b.lit + 0.95 * ok + 0.85 * bad, 0.36 * b.lit + 0.72 * ok + 0.08 * bad, 0.85 * b.lit + 0.25 * ok + 0.08 * bad);
          b.g.scale.setScalar(1.45 * (1 + 0.28 * ok + 0.14 * b.lit + (rmHover === b.i ? 0.14 : 0) - 0.1 * bad));
        });
        // the brass sun of the crest is the Meridian Dial: once it is in Aurelia's hand, it is gone from the frame
        W.sunDisc.visible = !(named() && (isDone() || dialReady()));
        // the name: first seen from behind, as in a mirror, then turned round
        if (named()) {
          const e = view.nameT && !rm ? (now - view.nameT) / 1000 : 99;
          W.namePlate.material.opacity = clamp(e / 1.2, 0, 1);
          // it turns round like a card held up in the glass: it narrows to its middle and opens again the right way round, with only a
          // little turn in depth, so no half of it ever swings behind the glass or out of the window (a phone has no width to spare)
          const tu = ease(clamp((e - 2.4) / 1.6, 0, 1)), sx = -Math.cos(tu * Math.PI);
          W.namePlate.scale.x = Math.abs(sx) < 0.02 ? (tu < 0.5 ? -0.02 : 0.02) : sx;
          W.namePlate.rotation.y = 0.32 * Math.sin(tu * Math.PI);
          W.namePlate.position.z = 0.06 + 1.1 * Math.abs(Math.sin(W.namePlate.rotation.y) * W.namePlate.scale.x);
          // the moment it reads the right way round: a bell, and the letters shed light
          if (e >= 4.0 && e < 99 && !view.nameRung) {
            view.nameRung = true;
            if (!snd('fragment_set', { volume: 0.5, rate: 0.7 })) cue('bell', { deg: 30 });
            cue('shimmer', { deg: 34 });
            const ny = W.namePlate.position.y;
            W.seatLight.position.set(0, ny + 0.1, 0.7); W.seatLight.intensity = 2.6;
            if (W.fx) W.fx.triumph({ x: 0, y: ny, z: 0.1 }, 0.5);
            if (W.sparks) for (let k = -4; k <= 4; k++) W.sparks.emit({ x: k * 0.24, y: ny, z: 0.08 }, W.lowPower ? 3 : 6, { color: 0xfff0c0, size: [0.01, 0.028], speed: [0.05, 0.3], up: [0.05, 0.35], spread: 0.22, gravity: 0.12, life: [0.9, 1.8], alpha: 0.9 });
            aureliaDoes('nod');
          }
          W.sunGlint.material.opacity = e > 4 && e < 99 ? 0.6 * clamp(1 - (e - 4) / 3, 0, 1) : 0;
          W.crest.rotation.z = e > 4 && e < 99 ? Math.sin(clamp((e - 4) / 1.5, 0, 1) * Math.PI * 2) * 0.12 : 0;
        } else W.namePlate.material.opacity = 0;
        // the pieces on the velvet: lifted under the pointer, warm when the hints say so; the ninth appears when it is given
        const warm = pieceWarm();
        let held = null;
        // Act II: the ninth fills from its foot, a third a round (it lies on the velvet as an outline of light until then)
        const fillTo = n >= 9 ? 1 : symCount() / 3;
        view.fill = rm || view.fill === undefined ? fillTo : view.fill + (fillTo - view.fill) * Math.min(1, dt * 1.6);
        W.pieces.forEach((q) => {
          const onTray = q.i >= n && (q.i < 8 || ninthGiven());
          const visible = !!q.anim || q.held || onTray;
          q.g.visible = visible;
          if (!visible) return;
          const hv = !q.held && !hand.q && view.hover && view.hover.kind === 'piece' && view.hover.i === q.i;
          q.lift += ((hv ? 1 : 0) - q.lift) * Math.min(1, dt * 10);
          let shine = 0;
          if (q.held) { carry(q, dt, rm); held = q; shine = clamp(Math.hypot(hand.tx, hand.ty) / 0.16, 0, 1); }
          else if (q.anim) { const offered = q.anim.kind === 'offer'; stepAnim(q, dt); shine = offered ? 0.6 : 0; }
          else {
            if (q.i === 8) q.seen = Math.min(1, q.seen + dt * 0.8);
            q.g.position.copy(q.home).addScaledVector(W.ledgeN, q.lift * 0.07);
            q.g.quaternion.copy(q.homeQ);
            q.g.scale.setScalar(q.k * (q.i === 8 && !rm ? 0.6 + 0.4 * ease(q.seen) : 1));
          }
          // it catches the light as it leans: the glass brightens, and a glint runs across it
          q.shine += (shine - q.shine) * Math.min(1, dt * 9);
          // lying on the velvet it is dull, so its picture can be read; in her hand it is glass again, and the spot runs over it
          q.gloss += ((q.held || q.anim ? 1 : 0) - q.gloss) * Math.min(1, dt * 6); q.mesh.material.roughness = lerp(0.85, 0.42, q.gloss);
          q.edge.material.opacity = hv || q.held ? 1 : 0.55;
          q.mesh.material.emissiveIntensity = (W.pieceGlow || 0.42) + q.lift * 0.3 + (q.held ? 0.16 : 0) + q.shine * 0.6;
          q.glint.material.opacity = q.shine * 0.42;
          if (q.held) { const sb = W.shards[q.i].bx; q.glint.position.set(clamp(hand.ty * 2.6, -1, 1) * sb.w * S * 0.32, clamp(-hand.tx * 2.6, -1, 1) * sb.h * S * 0.32, 0.03); }
          const glowOn = !q.held && !q.anim && ((warm && q.i === n) || (q.i === 8 && ninthGiven() && n === 8));
          q.halo.material.opacity = glowOn ? (rm ? 0.5 : 0.35 + 0.2 * Math.sin(t * 2.6)) : hv ? 0.25 : 0;
          if (q.i === 8) {
            const f = view.fill, outline = f < 0.999;
            q.edge.material.color.setHex(outline ? 0xe9d3ff : 0xf7dc8c);
            if (outline) q.edge.material.opacity = rm ? 0.95 : 0.75 + 0.25 * Math.sin(t * 2.2);
            const sp = W.ninthSpan;
            q.g.updateMatrixWorld(true);
            W.ninthCut.normal.set(0, -1, 0); W.ninthCut.constant = outline ? sp[0] + (sp[1] - sp[0]) * f : 1e3;
            W.ninthCut.applyMatrix4(q.mesh.matrixWorld);
          }
        });
        // the light her hand carries: the velvet and the frame brighten where the piece passes
        const hl = W.handLight;
        hl.intensity += ((held && !W.lowPower ? 0.85 : 0) - hl.intensity) * Math.min(1, dt * 8);
        if (held) hl.position.copy(held.g.position).addScaledVector(W.Z, 0.45);
        // the mirror whole (or the room won): the panel comes back
        if (view.hands && (done || (n >= 9 && (!view.healT || rm || he > healEnd + HEAL.bloom + 0.8)))) setHands(false);
        // the Mirror Speaker, in the side mirror only
        let ghost = 0, kneel = 0, se = -1;
        const inOpen = view.film === 'open' && view.shot === 2, inClose = view.film === 'close' && view.shot === 2;
        if (inOpen || inClose) ghost = 1;
        else if (view.symCallT && n === 8 && (now - view.symCallT) / 1000 < 3.2) {
          // a new round: she comes into the side mirror and lifts her hand to the glass, and goes
          const ca = (now - view.symCallT) / 1000;
          if (rm) ghost = ca < 1.0 ? 1 : 0;
          else ghost = ca < 1.9 ? clamp(ca / 0.6, 0, 1) : clamp(1 - (ca - 1.9) / 0.9, 0, 1);
        } else if (view.speakT && n === 8) {
          // she kneels to lay the ninth piece on the floor of the glass, and rises; with reduced motion she is seen once, kneeling, still
          se = (now - view.speakT) / 1000;
          if (rm) { ghost = se < SPEAK_CALM ? 1 : 0; kneel = 1; }
          else { ghost = se < 6.5 ? clamp(se / 1.2, 0, 1) : clamp(1 - (se - 6.5) / 2, 0, 1); kneel = kneelAt(se); }
        } else if (view.sealT && n < 8) {
          // she sees the Order's seal: she comes into the glass, bows a little, and goes (with reduced motion: seen once, still)
          const sa = (now - view.sealT) / 1000;
          if (rm) ghost = sa < SPEAK_CALM ? 1 : 0;
          else { ghost = sa < 3.6 ? clamp(sa / 1.0, 0, 1) : clamp(1 - (sa - 3.6) / 1.2, 0, 1); kneel = 0.3 * Math.sin(Math.PI * clamp((sa - 1.2) / 1.8, 0, 1)); }
        }
        if (rm) view.ghost = ghost; else view.ghost += (ghost - view.ghost) * Math.min(1, dt * 2.5);
        if (W.speaker) {
          W.speaker.visible = view.ghost > 0.01;
          if (W.speaker.visible) {
            W.speaker.traverse((o) => { if (o.isMesh && !o.userData.depthOnly) o.material.opacity = 0.5 * view.ghost; });
            if (W.speaker.userData.update) W.speaker.userData.update(t);
            W.kneelU.uKneel.value = kneel;
            W.speaker.updateMatrixWorld(true);
            W.kneelU.uFromRoot.value.copy(W.speaker.matrixWorld); W.kneelU.uToRoot.value.copy(W.speaker.matrixWorld).invert();
          }
          // the piece: in her hands as she goes down, laid on the floor of the glass, left there glowing as she rises and fades
          const gv = W.speaker.visible && se >= 0;
          W.gift.visible = W.giftGlow.visible = gv;
          if (gv) {
            const p = W.t1;
            if (rm || se >= LAID_AT) p.copy(W.giftFloor);
            else if (se > 2.6) p.copy(kneelPoint(W.t2.copy(W.giftHold), 1)).lerp(W.giftFloor, ease((se - 2.6) / (LAID_AT - 2.6)));
            else kneelPoint(p.copy(W.giftHold), kneel);
            W.speaker.localToWorld(p);
            W.gift.position.copy(p); W.giftGlow.position.copy(p);
            W.wing.getWorldQuaternion(W.gift.quaternion);
            const laid = rm || se >= LAID_AT ? 1 : 0, flash = rm ? 0 : clamp(1 - Math.abs(se - LAID_AT - 0.15) / 0.5, 0, 1);
            W.gift.material.opacity = 0.5 * view.ghost; W.gift.children[0].material.opacity = 0.9 * view.ghost;
            W.giftGlow.material.opacity = view.ghost * (0.22 + 0.18 * laid + 0.5 * flash);
            if (flash > 0.9 && !W.giftRung) { W.giftRung = true; cue('bell', { deg: 26 }); }
            if (se < LAID_AT) W.giftRung = false;
          }
        }
        if (rm) view.line = view.ghost > 0.6 ? 1 : 0;
        else view.line += ((view.ghost > 0.6 ? 1 : view.ghost < 0.05 ? 0 : view.line) - view.line) * Math.min(1, dt * 0.9);
        W.signLine.scale.x = Math.max(0.001, ease(view.line));
        W.signLine.material.opacity = 0.9 * Math.min(1, view.line * 2) * Math.max(0.2, view.ghost);
        W.wingGlow.material.opacity = 0.25 * view.ghost;
        // Hermes and Aurelia look at the glass; their lights follow their lamps. Once the glass has spoken they turn to it, their
        // backs to us (in the last shot of the closing film, “they stand before the whole mirror”), and stay so on the stage
        const fg = isDone() && (view.film !== 'close' || view.shot >= 3) ? 1 : 0;
        view.faceGlass += (fg - view.faceGlass) * (rm ? 1 : Math.min(1, dt * 1.4));
        const turnTo = (o, at) => {
          if (!o) return;
          const a = faceYaw(-at[0] * 0.6, -at[1]), b = Math.atan2(at[0], at[1]);
          let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d));
          o.rotation.y = a + d * ease(clamp(view.faceGlass, 0, 1));
        };
        turnTo(W.hermes, HERMES_AT); turnTo(W.aurelia, AURELIA_AT);
        if (W.hermes) {
          const lp = new W.T.Vector3(0.35, 1.2, -0.25).applyMatrix4(W.hermes.matrixWorld);
          W.hermesLight.position.copy(lp);
        }
        if (W.aurelia) {
          if (W.aurelia.userData.update) W.aurelia.userData.update(t);
          if (W.aurelia.userData.lampAt) W.aurelia.userData.lampAt.getWorldPosition(W.lampLight.position);
        }
        // flames, ropes, dust and light
        W.flames.forEach((f) => { const k = rm ? 1 : 0.85 + 0.15 * Math.sin(t * 9 + f.ph) * Math.sin(t * 3.7 + f.ph); f.f.scale.set(0.07 * f.s * k, 0.14 * f.s * (0.9 + 0.2 * k), 1); });
        W.footLights.forEach((l, i) => { l.intensity = (l.userData.base || (l.userData.base = l.intensity)) * (rm ? 1 : 0.92 + 0.08 * Math.sin(t * 7 + i * 2)); });
        if (!rm) W.ropes.forEach((r) => { if (r.userData.update) r.userData.update(t); });
        if (W.beams) W.beams.update(t);
        if (W.air) W.air.update(t, dt, rm);
        if (W.fx) W.fx.frame(dt, W.camera);
        if (W.sparks) W.sparks.update(dt, W.camera, W.renderer);
        placeCamera(dt, now, false);
        placeMarks(!(cine && cine.active) && !covered() && !(reward && reward.isOpen()));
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
      function sceneSeat(pi) {
        if (!snd('fragment_set', { volume: 0.85 })) cue('lens');
        cue('shimmer', { deg: 14 + pi * 2 });
        if (!W) return;
        view.kick = 1;
        const s = W.shards[pi];
        if (s) { s.flash = 1; W.seatLight.position.set(s.center[0], s.center[1], 0.8); W.seatLight.intensity = 2.2; }
        if (W.fx && s) W.fx.triumph({ x: s.center[0], y: s.center[1], z: 0.1 }, 0.45);
        if (W.sparks && s && !reduced()) W.sparks.emit({ x: s.center[0], y: s.center[1], z: 0.1 }, 24, { color: 0xffe0a0, size: [0.01, 0.03], speed: [0.3, 0.9], gravity: 0.4, life: [0.6, 1.2], alpha: 0.9 });
        react('wonder');
        aureliaDoes('nod');
      }

      // ---- (11-12, clear game: clear-ui.js) what to do now: one line in the panel and in Notes, and a coach mark on the real
      //      thing to touch while that is what she has to do (or after a while without a touch) ----
      const GOAL = 'Mend the mirror: lay the eight pieces, be her mirror for the ninth, count the five arches of the loggia, set the dial.';
      function nowLine() {
        const n = setCount(), p = part();
        if (isDone()) return 'Done! The mirror is whole.';
        if (p === 1) return hand.q ? 'Carry it to Gap ' + PIECES[n].n + ', the one that glows, and let go.'
          : n === 0 ? 'Gap I shows your first room. Its piece, ' + PIECES[0].short.toLowerCase() + ', glows on the velvet: carry it to Gap I.'
          : 'Gap ' + PIECES[n].n + ' shows the room you played ' + ORD_ROOM[n] + '. Lay the piece you won there.';
        if (p === 2) {
          if (symCount() >= 3) return 'Lay the ninth piece in Gap IX.';
          if (!ninthGiven()) return 'Look at the side mirror.';
          if (sym.phase === 'turn') return 'Your turn: touch the twin of each rose she lit, across the frame at the same height, in her order. Round ' + (symCount() + 1) + ' of 3.';
          if (sym.phase === 'call' || sym.phase === 'show') return 'Watch her hand light the roses. Round ' + (symCount() + 1) + ' of 3.';
          return 'Wait: she lifts her hand again.';
        }
        if (p === 3) return 'Count the loggia: touch each arch of the upper row once, above the doors. ' + counted().length + ' of 5.';
        if (!dialReady()) return 'The glass speaks. Read the name.';
        if (dial.state === 'listen') return 'Let it rest…';
        return 'Turn the needle to the True Bearing on your page, then let go.';
      }
      const toPage = (x, y, z) => {
        if (!W || !el.canvas) return null;
        W.camera.updateMatrixWorld();
        const v = new W.T.Vector3(x, y, z).project(W.camera), b = el.canvas.getBoundingClientRect();
        return { x: b.left + (v.x + 1) / 2 * b.width, y: b.top + (1 - v.y) / 2 * b.height };
      };
      const boxOf = (pts) => {
        if (!pts.length || pts.some((q) => !q)) return null;
        const xs = pts.map((q) => q.x), ys = pts.map((q) => q.y);
        const x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
        return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
      };
      const rosesBox = () => W && W.bigRoses ? (b => b && { x: b.x, y: b.y, w: b.w + 40, h: b.h + 40 })(boxOf(W.bigRoses.map((r) => toPage(r.at[0], r.at[1], r.at[2])))) : el.roses;
      // (12-12) the Wire strip lies at the top centre of the scene (on a phone, edge to edge but the corners): a coach mark never
      //      lays its words over it (they go below the thing to touch), and a tall ring that reaches up under it starts below it
      function clearOfWire(c) {
        const f = c && el.stage && el.stage.querySelector(':scope > .cu-wire');
        const fb = f && f.getBoundingClientRect();
        if (!fb || !fb.width) return c;
        const zl = fb.left, zr = fb.right, zb = Math.max(fb.bottom, fb.top + 66) + 10;
        const rectOf = (t) => {
          if (t && t.getBoundingClientRect) { const b = t.getBoundingClientRect(); return b.width ? { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height } : null; }
          return t && t.x != null ? { x: t.x, y: t.y, w: t.w || (t.r || 30) * 2, h: t.h || (t.r || 30) * 2 } : null;
        };
        const raw = c.target;
        const box = () => {
          const t = typeof raw === 'function' ? raw() : raw, r = rectOf(t);
          if (!r) return t;
          const top = r.y - r.h / 2, bot = r.y + r.h / 2;
          if (top < zb && bot > zb + 40 && r.x + r.w / 2 > zl && r.x - r.w / 2 < zr) { const t0 = zb + 6 + 0.04 * (bot - zb); return { x: r.x, y: (t0 + bot) / 2, w: r.w, h: bot - t0 }; }   // the ring breathes 6 % wider
          return t;
        };
        const r = rectOf(box());
        if (!r) return c;
        const want = c.side || 'top';
        const side = want === 'top' && r.y - r.h / 2 - 8 - 16 - 64 < zb ? 'bottom' : want;
        return Object.assign({}, c, { id: side === want ? c.id : c.id + '@' + side, side, target: box });
      }
      function guideTick() {
        const CU = window.ClearUI;
        if (!CU || !CU.on(modal) || modal.style.display === 'none') return;
        const line = nowLine(), p = part();
        if (line !== guideKey) {
          guideKey = line;
          if (el.dispatch) el.dispatch.textContent = line;
          const lad = [null, frameHints, symHints, archHints, dialHints][p], texts = [null, FRAME_HINT_TEXTS, SYM_HINT_TEXTS, ARCH_HINT_TEXTS, DIAL_HINT_TEXTS][p];
          CU.notes(modal, { goal: GOAL, now: line, hints: lad && texts ? texts.slice(0, lad.level()) : [] });
        }
        const now = performance.now(), idle = now - idleSince > 12000, n = setCount();
        let c = null;
        if (isDone() || (cine && cine.active) || view.film || covered() || busy()) c = null;
        else if (p === 1) {
          // the ghost hand shows the gesture itself while she has not done it; after that, a ring on the glowing gap if she stalls
          if (!hand.q && idle && !ghostWanted(now) && W && W.shards[n]) c = { id: 'gap' + n, text: 'Gap ' + PIECES[n].n + ': lay its room’s piece', side: 'bottom', target: () => { const s = W.shards[n], a = toPage(s.center[0], s.center[1], 0.05); return a && { x: a.x, y: a.y, r: 46 }; } };
        } else if (p === 2) {
          if (symCount() >= 3) {
            if (!hand.q && ninthGiven()) c = W && W.pieces[8] && !view.hands && el.ninth && el.ninth.offsetParent
              ? { id: 'ninth-btn', text: 'Lay the ninth piece', side: 'top', target: el.ninth }
              : W && W.pieces[8] ? { id: 'ninth', text: 'Carry it to the last gap', side: 'top', target: () => { const q = W.pieces[8]; q.g.updateMatrixWorld(true); const v = q.inside.clone().applyMatrix4(q.g.matrixWorld), a = toPage(v.x, v.y, v.z); return a && { x: a.x, y: a.y, r: 40 }; } } : null;
          } else if (ninthGiven() && (sym.phase === 'call' || sym.phase === 'show') && symCount() === 0 && !num(KEYS.symMisses)) c = { id: 'watch', text: 'Watch her hand', side: 'top', target: rosesBox };
          else if (sym.phase === 'turn' && sym.answered === 0 && (symCount() === 0 || idle)) c = { id: 'turn', text: 'Your turn: her mirror, rose by rose', side: 'top', target: rosesBox };
        } else if (p === 3) {
          if ((!counted().length || idle) && (!W || healAmount() >= 1) && W && W.archMeshes) c = { id: 'count', text: 'Count the arches of the loggia', side: 'bottom', target: () => (b => b && { x: b.x, y: b.y, w: b.w + 70, h: b.h + 60 })(boxOf(W.archMeshes.map((m) => toPage(m.center[0], m.center[1], 0.02)))) };
        } else if (p === 4) {
          if (dialReady() && el.dial && !el.dial.hidden && !dial.drag && dial.state !== 'listen' && (!view.dialTouched || idle)) c = { id: 'dial', text: 'Drag the needle, then let go', side: 'left', target: el.dialFace };
        }
        if (c) CU.coach(modal, clearOfWire(c)); else if (CU.coachId(modal)) CU.uncoach(modal);
      }
      ['pointerdown', 'keydown'].forEach((ev) => modal.addEventListener(ev, (e) => {
        idleSince = performance.now();
        if (el.dial && e.target && el.dial.contains(e.target)) view.dialTouched = true;
      }, { passive: true }));
      setInterval(() => { if (modal.style.display !== 'none') { lessonTick(); guideTick(); } }, 300);


      // ---- (15-12, clear instructions) The lessons: the first time a rule of Acts II, III and IV is used, the game waits under a card
      //      that shows her own situation, labelled, in numbered steps, with one button to go on (as the Polaris lesson of Station 29).
      //      The panel's line and the Wire keep the rule on screen while it applies. Act I is taught on Gap I itself (nextHtml). ----
      const touchy = () => ('ontouchstart' in window) || !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      const ROSE_Y = [52, 84, 116, 148];
      function lessonMirrorSvg() {
        const seq = SYM[0], X = (i) => (i < 4 ? 120 : 200), Y = (i) => ROSE_Y[i % 4];
        let g = '<svg class="mstage-les-art" viewBox="0 0 320 196" role="img" aria-label="The frame with four roses on each side. She lights three roses, numbered 1 to 3; you touch each one’s twin across the frame, at the same height, in the same order.">'
          + '<path d="M104 176 V52 Q104 18 160 18 Q216 18 216 52 V176 Z" fill="#1a1420" stroke="#d4a853" stroke-width="3"/>'
          + '<line x1="160" y1="24" x2="160" y2="172" stroke="rgba(233,211,255,0.25)" stroke-width="1" stroke-dasharray="3 4"/>';
        for (let i = 0; i < 8; i++) g += '<circle cx="' + X(i) + '" cy="' + Y(i) + '" r="8" fill="#5a3a20" stroke="#c9a25a" stroke-width="1.2"/>';
        seq.forEach((h, k) => {
          const t = mirrorOf(h), y = Y(h);
          g += '<line x1="' + (X(h) + (X(h) < 160 ? 11 : -11)) + '" y1="' + y + '" x2="' + (X(t) + (X(t) < 160 ? 11 : -11)) + '" y2="' + y + '" stroke="#fde68a" stroke-width="1.6" stroke-dasharray="4 3"/>'
            + '<circle cx="' + X(h) + '" cy="' + y + '" r="9" fill="#c8b0f4" stroke="#fff" stroke-width="1.2"/>'
            + '<text x="' + X(h) + '" y="' + (y + 4) + '" text-anchor="middle" font-family="Cinzel, serif" font-size="11" font-weight="700" fill="#2a1840">' + (k + 1) + '</text>'
            + '<circle cx="' + X(t) + '" cy="' + y + '" r="9" fill="#f2c460" stroke="#fff6d0" stroke-width="1.2"/>'
            + '<text x="' + X(t) + '" y="' + (y + 4) + '" text-anchor="middle" font-family="Cinzel, serif" font-size="11" font-weight="700" fill="#3a240c">' + (k + 1) + '</text>';
        });
        g += '<circle cx="30" cy="70" r="7" fill="#c8b0f4"/><text x="42" y="74" font-family="Cinzel, serif" font-size="10" font-weight="700" fill="#e9d3ff">SHE</text><text x="42" y="86" font-family="Cinzel, serif" font-size="10" font-weight="700" fill="#e9d3ff">LIGHTS</text>'
          + '<circle cx="236" cy="70" r="7" fill="#f2c460"/><text x="248" y="74" font-family="Cinzel, serif" font-size="10" font-weight="700" fill="#fde68a">YOU</text><text x="248" y="86" font-family="Cinzel, serif" font-size="10" font-weight="700" fill="#fde68a">TOUCH</text>'
          + '<text x="160" y="192" text-anchor="middle" font-family="Cinzel, serif" font-size="10" font-weight="700" fill="#d4a853">TWINS: OTHER SIDE · SAME HEIGHT · HER ORDER</text></svg>';
        return g;
      }
      function lessonArchesSvg() {
        let g = '<svg class="mstage-les-art" viewBox="0 0 320 196" role="img" aria-label="The front of the house: the upper row of five arches is the loggia, numbered 1 to 5, to count; the doors in the lower row are not counted.">'
          + '<g transform="translate(-30 0)"><path d="M60 58 L160 26 L260 58 Z" fill="#3f7f6d" stroke="#d4a853" stroke-width="1.5"/>'
          + '<rect x="60" y="58" width="200" height="116" fill="#c2ae8c" stroke="#6b4a1c" stroke-width="1.5"/>'
          + '<line x1="60" y1="118" x2="260" y2="118" stroke="#efe2c4" stroke-width="3"/>';
        for (let k = 0; k < 5; k++) {
          const x = 72 + k * 38;
          g += '<path d="M' + x + ' 110 V82 A13 13 0 0 1 ' + (x + 26) + ' 82 V110 Z" fill="#3a2418" stroke="#fde68a" stroke-width="2.6"/>'
            + '<circle cx="' + (x + 13) + '" cy="96" r="8" fill="#fde68a"/><text x="' + (x + 13) + '" y="100" text-anchor="middle" font-family="Cinzel, serif" font-size="10" font-weight="700" fill="#3a240c">' + (k + 1) + '</text>'
            + '<path d="M' + (x + 1) + ' 174 V142 A12 12 0 0 1 ' + (x + 25) + ' 142 V174 Z" fill="' + (k === 2 ? '#ffcf7a' : '#2a1c18') + '" stroke="#8a7a6a" stroke-width="1.2"/>';
        }
        g += '</g><text x="244" y="92" font-family="Cinzel, serif" font-size="10" font-weight="700" fill="#fde68a">THE</text><text x="244" y="104" font-family="Cinzel, serif" font-size="10" font-weight="700" fill="#fde68a">LOGGIA</text>'
          + '<text x="244" y="150" font-family="Cinzel, serif" font-size="10" font-weight="700" fill="#b8a890">DOORS</text><text x="244" y="162" font-family="Cinzel, serif" font-size="10" font-weight="700" fill="#b8a890">NOT THESE</text>'
          + '<text x="160" y="192" text-anchor="middle" font-family="Cinzel, serif" font-size="10" font-weight="700" fill="#d4a853">TOUCH THE FIVE ARCHES OF THE UPPER ROW</text></svg>';
        return g;
      }
      function lessonDialSvg() {
        const a = norm(dial.ang), r = (d) => d * Math.PI / 180;
        let g = '<svg class="mstage-les-art" viewBox="0 0 320 196" role="img" aria-label="The Meridian Dial: N at the top, a small mark every 2 degrees; the number under it shows where the needle points; turn it, then let go.">'
          + '<g transform="translate(110 92)"><circle r="74" fill="#c99a45" stroke="#4a3010" stroke-width="2"/><circle r="66" fill="#efe0bc" stroke="#6b4a1c" stroke-width="1.2"/>';
        for (let d = 0; d < 360; d += 2) { const long = d % 10 === 0, r0 = long ? 56 : 60; g += '<line x1="' + (Math.sin(r(d)) * r0).toFixed(1) + '" y1="' + (-Math.cos(r(d)) * r0).toFixed(1) + '" x2="' + (Math.sin(r(d)) * 65).toFixed(1) + '" y2="' + (-Math.cos(r(d)) * 65).toFixed(1) + '" stroke="#3a2610" stroke-width="' + (long ? 1.2 : 0.6) + '"/>'; }
        g += '<text y="-38" text-anchor="middle" font-family="Cinzel, serif" font-size="16" font-weight="700" fill="#3a2610">N</text>'
          + '<g transform="rotate(' + a.toFixed(1) + ')"><path d="M0 -58 L4 -6 L2 14 L-2 14 L-4 -6 Z" fill="#2a1a0c" stroke="#f3d98c" stroke-width="0.8"/><path d="M0 -58 L4 -6 L0 -9 Z" fill="#8a1c1c"/></g>'
          + '<circle r="5" fill="#c99a45" stroke="#3a2610"/></g>'
          + '<rect x="62" y="174" width="96" height="18" rx="9" fill="rgba(10,7,12,0.85)"/><text x="110" y="187" text-anchor="middle" font-family="Georgia, serif" font-size="11" fill="#fff3d8">Needle at ' + (Math.round(a) % 360) + '°</text>'
          + '<path d="M140 22 Q200 8 226 34" fill="none" stroke="#fde68a" stroke-width="1.2"/><text x="230" y="40" font-family="Cinzel, serif" font-size="10" font-weight="700" fill="#fde68a">N = 0° = 360°</text>'
          + '<path d="M178 70 L226 70" stroke="#fde68a" stroke-width="1.2"/><text x="230" y="74" font-family="Cinzel, serif" font-size="10" font-weight="700" fill="#fde68a">EACH SMALL</text><text x="230" y="86" font-family="Cinzel, serif" font-size="10" font-weight="700" fill="#fde68a">MARK = 2°</text>'
          + '<path d="M160 183 L226 150" stroke="#fde68a" stroke-width="1.2"/><text x="230" y="146" font-family="Cinzel, serif" font-size="10" font-weight="700" fill="#fde68a">WHERE IT</text><text x="230" y="158" font-family="Cinzel, serif" font-size="10" font-weight="700" fill="#fde68a">POINTS NOW</text>'
          + '</svg>';
        return g;
      }
      const LESSONS = {
        mirror: () => ({
          kicker: 'Act II · the ninth piece', title: 'Be her mirror', art: lessonMirrorSvg(),
          steps: [
            ['Watch her hand', 'The woman in grey lights roses on the frame, one by one. This round, three.'],
            ['Find each twin', 'Every rose has a twin across the frame, at the same height. The picture shows this round.'],
            ['Touch the twins in her order', touchy() ? 'Tap the twin of her first rose, then of her second, then of her third.' : 'Click the twin of her first rose, then of her second, then of her third.'],
            ['Three rounds: 3, 5, then 7 roses', 'A wrong rose costs nothing: she shows the round again, slower. ↻ Watch her again replays it.']
          ]
        }),
        arches: () => ({
          kicker: 'Act III · the house in the glass', title: 'Count the loggia', art: lessonArchesSvg(),
          steps: [
            ['Your page asks for five arches', 'Your page “The Stage of the Mirror Speaker” says: count the five arches of its loggia.'],
            ['The loggia is the upper row', 'An open gallery high on the front of the house: five arches in a row, above the doors.'],
            ['Touch each arch once', 'In the glass, or on the little house in the panel. Each one lights up. The fifth makes the glass speak.']
          ]
        }),
        dial: () => ({
          kicker: 'Act IV · the Meridian Dial', title: 'Set the True Bearing', art: lessonDialSvg(),
          steps: [
            ['Read the True Bearing on your page', 'On “The Stage of the Mirror Speaker”, beside its little dial, read the line “True Bearing”.'],
            ['Turn the needle to it', (touchy() ? 'Drag the needle round, or tap ⟲ ⟳ (one degree a tap; hold to run).' : 'Drag the needle round, use ⟲ ⟳, or the arrow keys.') + ' The number under the dial shows where it points.'],
            ['Let go', 'The dial listens for a breath. On the True Bearing it clicks home. If not, it sinks a little: turn it again.']
          ]
        })
      };
      function openLesson(id) {
        if (!LESSONS[id] || lessonOpen() || modal.style.display === 'none') return false;
        if (!lessonEl) {
          const host = (el.howto && el.howto.parentNode) || modal;
          lessonEl = document.createElement('div');
          lessonEl.className = 'chasm3d-howto mstage-lesson'; lessonEl.hidden = true;
          lessonEl.setAttribute('role', 'dialog'); lessonEl.setAttribute('aria-modal', 'true'); lessonEl.setAttribute('aria-labelledby', 'mstage-les-title');
          host.appendChild(lessonEl);
          lessonEl.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('.mstage-les-go')) closeLesson(); });
          lessonEl.addEventListener('pointerdown', (e) => e.stopPropagation());
          lessonEl.addEventListener('keydown', (e) => e.stopPropagation());
        }
        const d = LESSONS[id]();
        lessonId = id;
        if (hand.q) putBack(true);
        lessonEl.innerHTML = '<div class="chasm3d-howto-card cu-guide mstage-les-card" data-lesson="' + id + '">'
          + '<div class="mstage-les-kicker">' + d.kicker + '</div><h3 id="mstage-les-title">' + d.title + '</h3>'
          + '<div class="mstage-les-pic">' + d.art + '</div>'
          + '<ol class="mstage-les-steps">' + d.steps.map((t, i) => '<li style="--i:' + i + '"><b><span>' + (i + 1) + '</span>' + t[0] + '</b><em>' + t[1] + '</em></li>').join('') + '</ol>'
          + '<button type="button" class="chasm3d-btn chasm3d-howto-next mstage-les-go">' + (touchy() ? 'Got it' : 'Got it (Enter)') + '</button></div>';
        lessonEl.hidden = false;
        lessonEl.scrollTop = 0;
        if (window.ClearUI && window.ClearUI.coachId && window.ClearUI.coachId(modal)) window.ClearUI.uncoach(modal);
        cue('paper');
        paintDial(); render();
        const go = lessonEl.querySelector('.mstage-les-go');
        if (go) setTimeout(() => { if (lessonOpen()) go.focus({ preventScroll: true }); }, 60);
        return true;
      }
      function closeLesson() {
        if (!lessonOpen()) return;
        const id = lessonId, seen = lessonsSeen();
        if (seen.indexOf(id) < 0) { seen.push(id); set(LESSON_KEY, JSON.stringify(seen)); }
        lessonEl.hidden = true; lessonId = '';
        idleSince = performance.now();
        render();
        if (id === 'mirror') symResume();
        const target = focusTarget();
        if (target && modal.style.display !== 'none' && !(id === 'dial' && touchy())) target.focus({ preventScroll: true });
      }
      // the cards of Acts III and IV come when their rule is first needed, once the scene has finished showing what happened
      function lessonTick() {
        if (lessonOpen() || covered() || modal.style.display === 'none' || (cine && cine.active) || view.film || busy() || (reward && reward.isOpen())) return;
        const p = part();
        if (p === 3 && !counted().length && needLesson('arches') && (!W || (healAmount() >= 1 && !view.hands))) openLesson('arches');
        else if (p === 4 && dialReady() && dial.state !== 'home' && needLesson('dial')) openLesson('dial');
      }

      // ---- Open / close ----
      const pause = () => (window.EclipseStagePause ? window.EclipseStagePause.remaining(NODE) : 0);
      const sealFace = () => (window.EclipseSheetSeals ? window.EclipseSheetSeals.missing(NODE) : '');
      const stageBefore = () => (window.EclipseStagePause && window.EclipseStagePause.before ? window.EclipseStagePause.before(NODE) : null);
      function canOpen() {
        if (isDone()) return true;
        if (typeof window.isAdminTester === 'function' && window.isAdminTester()) return true;
        return get('order_kaleidoscope_lantern_completed') === 'true' && !stageBefore() && !pause() && !sealFace();
      }
      function showHowto(page) {
        if (!el.howto) return;
        howtoPage = page || 0;
        el.howto.hidden = false;
        if (sym.phase !== 'turn' && sym.phase !== 'won') { symClear(); sym.phase = 'idle'; sym.her = -1; }   // she shows the round again once the page is closed
        paintDial(); if (el.againScene) el.againScene.hidden = true;
        el.howto.querySelectorAll('.chasm3d-howto-page').forEach((p) => { p.hidden = Number(p.getAttribute('data-page')) !== howtoPage; });
        const pages = el.howto.querySelectorAll('.chasm3d-howto-page').length;
        const count = $('mstage3d-howto-count'); if (count) count.textContent = (howtoPage + 1) + ' of ' + pages;
        const dots = $('mstage3d-howto-dots'); if (dots) dots.querySelectorAll('i').forEach((d, k) => d.classList.toggle('is-on', k === howtoPage));
        const next = $('btn-mstage-howto-next'); if (next) next.textContent = howtoPage === pages - 1 ? 'Begin' : 'Next →';
      }
      const focusTarget = () => (view.hands ? el.stage : isDone() ? el.done : part() === 4 ? (el.dialFace && dialReady() ? el.dialFace : el.stage) : part() === 3 ? archButtons[0]
        : part() === 2 ? (symCount() >= 3 ? el.ninth : roseButtons[0] && !roseButtons[0].disabled ? roseButtons[0] : el.stage) : (el.pieces && el.pieces.querySelector('.mstage-piece:not(:disabled)')) || el.stage);   // the first on the velvet in the panel's order, never the right one
      function hideHowto() {
        if (el.howto) el.howto.hidden = true;
        set(HOWTO_KEY, 'seen');
        const target = focusTarget();
        if (target && modal.style.display !== 'none') target.focus({ preventScroll: true });
        render(); symResume();
      }
      if (el.help) el.help.addEventListener('click', () => showHowto(0));
      const hb = $('btn-mstage-howto-back'), hn = $('btn-mstage-howto-next'), hs = $('btn-mstage-howto-skip');
      if (hb) hb.addEventListener('click', () => { if (howtoPage === 0) hideHowto(); else showHowto(howtoPage - 1); });
      if (hn) hn.addEventListener('click', () => { if (howtoPage >= el.howto.querySelectorAll('.chasm3d-howto-page').length - 1) hideHowto(); else showHowto(howtoPage + 1); });
      if (hs) hs.addEventListener('click', hideHowto);
      if (el.ninth) el.ninth.addEventListener('click', () => attempt(8));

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
        if (lessonEl && lessonEl.contains(e.target)) return;
        e.preventDefault();
      }
      function mood() {
        const amb = window.EclipseAmbience;
        if (amb && amb.intensity) amb.intensity(isDone() ? 0.6 : 0.3 + 0.04 * setCount());
      }
      function openModal() {
        if (!canOpen()) {
          const toast = typeof window.showDesertToast === 'function' ? window.showDesertToast : null;
          if (!toast) return;
          const wait = window.EclipseStagePause ? window.EclipseStagePause.opensIn(NODE) : '';
          if (get('order_kaleidoscope_lantern_completed') !== 'true') toast('✦ THE DOOR IS SHUT ✦ The Stage of the Mirror Speaker opens after the Kaleidoscope Lantern (Station 27).');
          else if (wait) toast('The candles of Tower III are still burning down. The Stage of the Mirror Speaker opens in ' + wait + '.');
          else toast('The door of the stage opens with the seal printed on ' + (window.EclipseSheetSeals && window.EclipseSheetSeals.page ? window.EclipseSheetSeals.page(NODE) : 'the page “The Stage of the Mirror Speaker”') + ': scan it with your camera.');
          return;
        }
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        if (!get(KEYS.start)) set(KEYS.start, String(Date.now()));
        modal.style.display = 'flex';
        modal.classList.remove('closing');
        lockHubScroll(true);
        modal.addEventListener('wheel', stopHubScroll, { passive: false });
        modal.addEventListener('touchmove', stopHubScroll, { passive: false });
        returnFocusTo = document.activeElement;
        if (!W && el.canvas) W = buildWorld();
        if (W) bindPointer();
        if (W && !cine && el.stage && P.cinema) {
          cine = P.cinema(el.stage, {
            reduced,
            onShot: (i, sh) => {
              view.shot = i;
              if (sh.line) subtitle(sh.line, sh.dur + 30);
              if (i === 0) cue('whoosh', { dur: 1.8 });
              if (view.film === 'close') showIntercept(i === 1);
              if (view.film === 'open' && i === 2) cue('shimmer', { deg: 30 });
            }
          });
        }
        if (el.stage) el.stage.classList.toggle('is-flat', !W);
        if (W && 'ResizeObserver' in window && !el.stage.__mstageFit) { el.stage.__mstageFit = true; new ResizeObserver(fit).observe(el.stage); }
        fit();
        view.snapNext = true; view.phase = ''; view.speakT = 0; view.sealT = 0; view.sealAsked = false; view.healT = 0; view.nameT = 0; view.nameRung = false; view.faceGlass = isDone() ? 1 : 0; view.ghost = 0; view.line = 0; view.film = ''; view.shot = -1; view.archFlash = [];
        view.symCallT = 0; view.fill = undefined; view.dialTouched = false; idleSince = performance.now(); guideKey = '';
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        symClear(); sym.phase = symCount() >= 3 && setCount() === 8 ? 'won' : 'idle'; sym.her = -1; sym.flash = [];
        dialInit(); needleShown = null; dial.lockT = 0;
        if (W) { W.cam.p = null; W.cam.dist = W.cam.tDist = 1; letGo(); W.pieces.forEach((q) => { q.anim = null; q.held = false; q.seen = 1; }); }
        view.openT = view.idleT = performance.now(); view.handOn = false; view.panelKept = false; view.kick = 0; view.bloomT = 0; view.gestureSeen = get(GESTURE_KEY) === 'seen';
        askPhoto();
        showIntercept(false);
        if (el.fade) el.fade.classList.remove('is-on');
        if (el.speaker && window.EclipseMirrorSpeaker) window.EclipseMirrorSpeaker.render(NODE, el.speaker);
        const n = setCount();
        if (clear()) { /* the greeting of the room (game-radio.js OPEN) says where she is */ }
        else if (isDone()) say('We are still on the stage, Silvia. The mirror still shows the house in the snow, and the little light on the mountain road. Aurelia has not taken her eyes off it.');
        else if (part() === 4) say('The glass has spoken, Silvia, and the brass sun of the crest is in Aurelia’s hand: the Meridian Dial, its needle loose. Set it to the bearing your page gives, and let it rest.');
        else if (n >= 9) say('The mirror is whole, Silvia, and it shows a great house in the snow. Your page says to count the arches of its loggia. Count them with me.');
        else if (n === 8 && symCount() >= 3) say('Eight pieces are in the frame, Silvia, and the ninth lies whole on the velvet, made by her hands and yours. Lay it, please.');
        else if (n === 8) say('Eight pieces are in the frame, Silvia, and on the velvet lies the outline of the ninth, made of light. The woman in the side mirror is waiting for your hands. Watch hers.');
        else if (n > 0) say('The frame is waiting where you left it, Silvia: ' + n + ' of the pieces are in. The next gap is glowing, and it shows a room.');
        else say('Silvia, the last stair ended on a stage. A real one: boards, footlights, velvet gathered up into the dark. In the middle, in a gilt frame taller than me, stands the mirror of Tower III, broken into nine. The eight pieces you won rest on the velvet ledge of the frame. Aurelia says they must go back in the order they came to us. Will you lay them?');
        if (n === 0 && !isDone() && !clear()) setTimeout(() => talk({ who: 'Aurelia', text: 'Each gap shows the room that kept its piece. Remember what each room gave you.' }, 's28-act1-start'), 1500);
        render();
        syncWorld();
        setTimeout(mood, 700);
        const finishOpen = () => {
          view.film = '';
          if (get(HOWTO_KEY) !== 'seen' && !isDone()) { showHowto(0); return; }
          const target = focusTarget();
          if (target) setTimeout(() => { if (modal.style.display !== 'none') target.focus({ preventScroll: true }); }, 60);
          render(); symResume();
        };
        lastT = 0;
        cancelAnimationFrame(raf);
        if (W) raf = requestAnimationFrame(frame);
        if (W && cine && !reduced() && !isDone() && setCount() === 0 && get(CINE_INTRO) !== 'seen') {
          set(CINE_INTRO, 'seen');
          view.film = 'open';
          cine.start(openingShots(), finishOpen);
        } else finishOpen();
      }
      function closeModal() {
        if (modal.style.display === 'none') return;
        if (sfx && sfx.playMechanicalClick) sfx.playMechanicalClick();
        if (cine && cine.active) cine.skip();
        view.endTimers.forEach(clearTimeout); view.endTimers = [];
        symClear(); sym.phase = 'idle'; sym.her = -1;
        clearTimeout(dial.idleTimer); clearTimeout(dial.listenTimer); dial.drag = null; dial.repeat = 0; if (dial.state === 'listen') dial.state = '';
        clearTimeout(rewardTimer);
        if (reward) reward.hide(true);
        showIntercept(false);
        if (lessonEl) { lessonEl.hidden = true; lessonId = ''; }   // not seen yet: it comes again next time
        if (el.fade) el.fade.classList.remove('is-on');
        modal.classList.add('closing');
        modal.removeEventListener('wheel', stopHubScroll);
        modal.removeEventListener('touchmove', stopHubScroll);
        cancelAnimationFrame(raf);
        if (W) { letGo(); W.pieces.forEach((q) => { const f = q.anim; q.anim = null; q.held = false; if (f && f.kind === 'offer' && f.onEnd) f.onEnd(); }); setHands(false); view.shift[0] = view.shift[1] = 0; W.camera.clearViewOffset(); }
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
      window.openMirrorStageModal = openModal;
      window.closeMirrorStageModal = closeModal;
      window.STAGE_OPENERS = window.STAGE_OPENERS || {};
      window.STAGE_OPENERS[NODE] = openModal;
      // (12-12) Escape with nothing open over the scene leaves the room alone; a11y.js then clicks the ✕ for any window still open
      //      after an Escape, so that one click, made by the page and not by her hand, is let pass
      let escKeptAt = -1e9;
      if (el.close) el.close.addEventListener('click', (e) => { if (e && !e.isTrusted && performance.now() - escKeptAt < 400) return; closeModal(); });
      if (el.done) el.done.addEventListener('click', showReward);
      modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || modal.style.display === 'none') return;
        if (cine && cine.active) { e.stopImmediatePropagation(); e.preventDefault(); cine.skip(); return; }
        if (lessonOpen()) { e.stopImmediatePropagation(); e.preventDefault(); closeLesson(); return; }
        if (el.howto && !el.howto.hidden) { e.stopImmediatePropagation(); hideHowto(); return; }
        if (reward && reward.isOpen()) { if (reward.escape()) e.stopImmediatePropagation(); return; }
        if (hand.q) { e.stopImmediatePropagation(); e.preventDefault(); putBack(); return; }   // a piece in her hand goes back to the velvet first
        // (12-12) nothing open to close: Escape does nothing in the scene (as in Station 30); the ✕ closes the room
        escKeptAt = performance.now();
      }, true);

      // ---- The card of the room on the Quest Map ----
      window.STAGE_CARDS = window.STAGE_CARDS || {};
      window.STAGE_CARDS[NODE] = () => {
        const thumb = './assets/thumbnails/mirror_stage_preview.webp';
        if (isDone()) {
          return {
            badge: 'STATION 28 // FRAGMENT IX', status: 'THE MIRROR IS WHOLE ✓', statusClass: 'status-done-badge', phase: 'done',
            title: 'The Stage of the Mirror Speaker', thumb,
            lore: 'Silvia mended the great gilt mirror of Tower III, uncovering the destination hidden in its reflection and claiming the Meridian Dial.',
            rewardsTitle: 'REWARDS EARNED',
            rewards: [
              { icon: '🪞', label: 'Fragment IX', desc: 'The mirror of Tower III, whole' },
              { icon: '🧭', label: 'The Meridian Dial', desc: 'Set at 354° from the crest' }
            ],
            btnText: 'Return to the stage ➔', action: openModal, hideReturnBtn: true
          };
        }
        return {
          badge: 'STATION 28 // STAGE PATH', status: 'THE STAGE IS OPEN ✦', statusClass: 'status-live-badge', phase: 'open',
          title: 'The Stage of the Mirror Speaker', thumb,
          lore: 'At the summit of Tower III, crimson curtains frame an empty stage and a monumental gilt frame awaiting its shattered glass. Step into the footlights for the final act.',
          rewards: [],
          btnText: '✦ STEP ONTO THE STAGE ➔', action: openModal, hideReturnBtn: true
        };
      };

      // For the smoke tests and the probe
      window.__mirrorstage = {
        state: () => ({ set: setCount(), part: part(), arches: counted(), done: isDone(), misses: num(KEYS.misses), ninth: ninthGiven(), busy: busy(),
          sym: symCount(), symPhase: sym.phase, symMisses: num(KEYS.symMisses), named: named(), dial: +norm(dial.ang).toFixed(1), dialState: dial.state, dialReady: part() === 4 && dialReady(), dialMisses: num(KEYS.dialMisses) }),
        // Act II: where she is in the round; the screen point of a rose; a touch; her round again, slowly
        sym: () => ({ round: symCount(), phase: sym.phase, her: sym.her, answered: sym.answered, slow: sym.slow, seq: symCount() < 3 ? SYM[symCount()].slice() : [] }),
        roseAt: (i) => { if (!W) return null; const a = W.bigRoses[i].at; return window.__mirrorstage.screenOf(a[0], a[1], a[2]); },
        touchRose: (i) => touchRose(i), replay: () => symAgain(),
        // Act III: the dial (its centre and radius on the page), the needle, and a turn
        dialAt: () => { if (!el.dialFace || el.dial.hidden) return null; const r = el.dialFace.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }; },
        needle: () => norm(dial.ang), turnDial: (by) => dialTurn(by),
        tray: TRAY.slice(), next: () => setCount(),
        lay: (pi, instant) => attempt(pi, instant !== false), touchArch, attempt,
        hover: (h) => setHover(h), name: () => (named() ? spoken() : null),
        gfx: () => W,
        cine: () => !!(cine && cine.active), skipCine: () => { if (cine) cine.skip(); },
        // play one of the two films again (for screenshots of every shot): 'open' or 'close'
        film: (which) => { if (!cine) return false; view.film = which === 'close' ? 'close' : 'open'; cine.start(view.film === 'close' ? closingShots() : openingShots(), () => { if (view.film === 'close') showIntercept(false); view.film = ''; }); return true; },
        showReward: () => showReward(), rewardOpen: () => !!(reward && reward.isOpen()),
        world: () => {
          if (!W) return { gl: false };
          const r2 = (v) => +v.toFixed(2);
          return { gl: true, phase: view.phase, post: !!(W.fx && W.fx.post), heal: r2(healAmount()), ghost: r2(view.ghost), set: W.shards.filter((s) => s.isSet).length,
            onTray: W.pieces.filter((q) => q.g.visible && !q.anim && !q.held).length, photo: !!W.photo, name: r2(W.namePlate.material.opacity), turned: r2(W.namePlate.scale.x), kneel: r2(W.kneelU.uKneel.value), fov: r2(W.camera.fov) };
        },
        screenOf: (x, y, z) => {
          if (!W) return null;
          W.camera.updateMatrixWorld();
          const v = new W.T.Vector3(x, y, z).project(W.camera), r = el.canvas.getBoundingClientRect();
          return [Math.round(r.left + (v.x + 1) / 2 * r.width), Math.round(r.top + (1 - v.y) / 2 * r.height)];
        },
        pieceAt: (pi) => { if (!W) return null; const p = W.pieces[pi].g.position; return [p.x, p.y, p.z]; },
        archAt: (i) => { if (!W) return null; const a = W.archMeshes[i].center; return [a[0], a[1], 0.02]; },
        climbAt: () => climbWorld(),
        frames: (n) => { for (let i = 0; i < (n || 1); i++) drawFrame(performance.now() + i * 33, 1 / 30); },
        settle: () => { view.speakT = 0; view.sealT = 0; view.symCallT = 0; view.healT = 0; view.nameT = 0; view.snapNext = true; if (W) { letGo(); W.cam.p = null; W.pieces.forEach((q) => { q.anim = null; q.held = false; }); } syncWorld(); render(); },
        // the gesture: what her hand holds, and where things are on the page for a real pointer
        hand: () => ({ held: hand.q ? hand.q.i : -1, sticky: hand.sticky, gap: hand.gap, seen: get(GESTURE_KEY) === 'seen', away: view.hands, ghost: !!(marks && marks.ghost.style.display !== 'none') }),
        grabAt: (pi) => { if (!W) return null; const q = W.pieces[pi]; q.g.updateMatrixWorld(true); const v = q.inside.clone().applyMatrix4(q.g.matrixWorld); return window.__mirrorstage.screenOf(v.x, v.y, v.z); },
        gapAt: (i) => { if (!W) return null; const c = W.shards[i].center; return window.__mirrorstage.screenOf(c[0], c[1], GLASS_Z); },
        heldAt: () => { if (!W || !hand.q) return null; const g = hand.q.g; return { pos: [g.position.x, g.position.y, g.position.z], scale: g.scale.x, tilt: [hand.tx, hand.ty], fit: hand.fit, target: [hand.target.x, hand.target.y, hand.target.z] }; },
        arches: () => ARCHES.map((a) => [a.x0, a.x1, a.top, a.bottom])
      };
    })();
